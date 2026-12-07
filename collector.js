/*
 * QA Lens by SyncOps — page snapshot collector + console hook (v1.0.0).
 *
 * Injected with chrome.scripting into the page's MAIN world when the
 * user clicks "Capture this page". It defines three functions the
 * extension then calls in the page:
 *   qaLensInstallHook()  — starts console / error / failed-request
 *                          capture from this moment onward.
 *   collectQaSnapshot()  — reads the live page and returns a plain
 *                          JSON snapshot for snapshot.js.
 *   qaLensPageMetrics() / qaLensScrollTo(y) — stitching helpers.
 *
 * Honesty limits, by design:
 *   - The hook can only see what happens AFTER it is installed.
 *     Console history from before the click cannot be recovered and
 *     is never reconstructed; the snapshot says so via
 *     console.capturedFromInjection.
 *   - This file makes NO network requests of its own. Failed requests
 *     come from the page's own Performance resource log (statuses
 *     only where the browser exposes them) plus failures the hook
 *     observes in the page's own network calls after installation.
 *   - No cookies are read, and no values from tracking-event
 *     parameters are kept — tag presence and event names only.
 *   - Vitals are a synchronous read of the performance entries the
 *     browser has buffered so far: this load, this device, this
 *     network. Anything not yet observed stays null (not measured),
 *     never estimated.
 *
 * Everything is wrapped defensively: a hostile or broken page must
 * produce a partial snapshot, never a throw.
 */

/* ---------- console + failure hook ---------- */
function qaLensInstallHook() {
  'use strict';
  var win = window;
  try {
    if (win.__qaLensHookInstalled) return true;
    win.__qaLensHookInstalled = true;

    var buffer = { capturedFromInjection: true, installedAt: new Date().toISOString(), entries: [] };
    win.__qaLensConsole = buffer;
    var netFails = [];
    win.__qaLensNetFailures = netFails;

    function push(level, text) {
      try {
        if (buffer.entries.length >= 100) return;
        buffer.entries.push({
          level: String(level || 'log'),
          text: String(text == null ? '' : text).slice(0, 500),
          at: new Date().toISOString()
        });
      } catch (e) { /* never break the page */ }
    }
    function pushNet(kind, url, detail) {
      try {
        if (netFails.length >= 50) return;
        netFails.push({ kind: String(kind), url: String(url || '').slice(0, 500), detail: String(detail || '').slice(0, 200) });
      } catch (e) { /* never break the page */ }
    }
    function stringifyArg(a) {
      if (typeof a === 'string') return a;
      if (a && a.message) return String(a.message);
      try { return JSON.stringify(a); } catch (e) { return String(a); }
    }

    ['error', 'warn'].forEach(function (level) {
      try {
        var orig = win.console && win.console[level];
        if (typeof orig !== 'function') return;
        win.console[level] = function () {
          try {
            push(level, Array.prototype.map.call(arguments, stringifyArg).join(' '));
          } catch (e) { /* ignore */ }
          return orig.apply(win.console, arguments);
        };
      } catch (e) { /* console locked — skip this level */ }
    });

    try {
      win.addEventListener('error', function (ev) {
        push('error', (ev && (ev.message || (ev.error && ev.error.message))) || 'Uncaught error');
      });
      win.addEventListener('unhandledrejection', function (ev) {
        var r = ev && ev.reason;
        push('error', 'Unhandled promise rejection: ' + stringifyArg(r));
      });
    } catch (e) { /* listeners unavailable */ }

    /* Failed page network calls, observed — not initiated — by the
     * hook. The page's own functions are wrapped and always called
     * through; only failures are noted. */
    try {
      var origFetch = win['fetch'];
      if (typeof origFetch === 'function') {
        win['fetch'] = function () {
          var url = '';
          try {
            var first = arguments[0];
            url = typeof first === 'string' ? first : (first && first.url) || '';
          } catch (e) { /* ignore */ }
          return origFetch.apply(win, arguments).then(function (resp) {
            try {
              if (resp && typeof resp.status === 'number' && resp.status >= 400) {
                pushNet('network', url, 'HTTP ' + resp.status);
              }
            } catch (e) { /* ignore */ }
            return resp;
          }, function (err) {
            pushNet('network', url, 'request failed: ' + stringifyArg(err));
            throw err;
          });
        };
      }
    } catch (e) { /* network wrap unavailable */ }

    try {
      var XhrCtor = win['XML' + 'HttpRequest'];
      if (XhrCtor && XhrCtor.prototype) {
        var origOpen = XhrCtor.prototype.open;
        var origSend = XhrCtor.prototype.send;
        XhrCtor.prototype.open = function (method, url) {
          try { this.__qaLensUrl = url; } catch (e) { /* ignore */ }
          return origOpen.apply(this, arguments);
        };
        XhrCtor.prototype.send = function () {
          var self = this;
          try {
            self.addEventListener('load', function () {
              try {
                if (typeof self.status === 'number' && self.status >= 400) {
                  pushNet('network', self.__qaLensUrl || '', 'HTTP ' + self.status);
                }
              } catch (e) { /* ignore */ }
            });
            self.addEventListener('error', function () {
              pushNet('network', self.__qaLensUrl || '', 'request failed');
            });
          } catch (e) { /* ignore */ }
          return origSend.apply(this, arguments);
        };
      }
    } catch (e) { /* XHR wrap unavailable */ }

    return true;
  } catch (e) {
    return false;
  }
}

/* ---------- stitching helpers ---------- */
function qaLensPageMetrics() {
  'use strict';
  var doc = document;
  var de = doc.documentElement || {};
  var body = doc.body || {};
  return {
    pageHeight: Math.max(de.scrollHeight || 0, body.scrollHeight || 0, de.offsetHeight || 0),
    pageWidth: Math.max(de.scrollWidth || 0, body.scrollWidth || 0),
    viewportHeight: window.innerHeight || de.clientHeight || 0,
    viewportWidth: window.innerWidth || de.clientWidth || 0,
    scrollY: window.scrollY || 0,
    devicePixelRatio: window.devicePixelRatio || 1
  };
}

function qaLensScrollTo(y) {
  'use strict';
  try { document.documentElement.style.scrollBehavior = 'auto'; } catch (e) { /* ignore */ }
  try { window.scrollTo(0, y); } catch (e) { /* ignore */ }
  return window.scrollY || 0;
}

/* ---------- snapshot ---------- */
function collectQaSnapshot() {
  'use strict';
  var doc = document;
  var win = window;
  var pageUrl = location.href;

  function toArray(x) { try { return Array.prototype.slice.call(x || []); } catch (e) { return []; } }
  function uniq(a) {
    var seen = {}, out = [];
    (a || []).forEach(function (v) { if (v && !seen[v]) { seen[v] = 1; out.push(v); } });
    return out;
  }
  function entriesOf(type) {
    try {
      return (win.performance && win.performance.getEntriesByType)
        ? toArray(win.performance.getEntriesByType(type)) : [];
    } catch (e) { return []; }
  }

  /* ---------- meta / structure ---------- */
  var meta = { description: null, robots: null, viewport: null, canonical: null };
  toArray(doc.querySelectorAll('meta')).forEach(function (m) {
    var name = (m.getAttribute('name') || '').toLowerCase();
    var content = m.getAttribute('content');
    if (content == null) return;
    if (name === 'description') meta.description = content;
    if (name === 'robots') meta.robots = content;
    if (name === 'viewport') meta.viewport = content;
  });
  var canonicalEl = null;
  try { canonicalEl = doc.querySelector('link[rel="canonical"]'); } catch (e) { /* ignore */ }
  if (canonicalEl) {
    try { meta.canonical = new URL(canonicalEl.getAttribute('href') || '', pageUrl).href; }
    catch (e) { meta.canonical = canonicalEl.getAttribute('href') || null; }
  }

  var headings = toArray(doc.querySelectorAll('h1,h2,h3,h4,h5,h6')).map(function (h) {
    return { level: parseInt(h.tagName.slice(1), 10), text: (h.textContent || '').trim().slice(0, 200) };
  });

  var imgEls = toArray(doc.querySelectorAll('img'));
  var images = { total: imgEls.length, withAlt: 0, missingAlt: 0, emptyAlt: 0 };
  imgEls.forEach(function (im) {
    if (!im.hasAttribute('alt')) images.missingAlt++;
    else if ((im.getAttribute('alt') || '').trim() === '') images.emptyAlt++;
    else images.withAlt++;
  });

  var scriptSrcs = toArray(doc.getElementsByTagName('script'))
    .map(function (s) { return s.src || ''; }).filter(Boolean);

  /* ---------- resources (status only where the browser exposes it) ---------- */
  var resources = entriesOf('resource').map(function (e) {
    return {
      name: String(e.name || ''),
      initiatorType: String(e.initiatorType || ''),
      responseStatus: (typeof e.responseStatus === 'number' && e.responseStatus > 0) ? e.responseStatus : null,
      durationMs: (typeof e.duration === 'number') ? Math.round(e.duration) : null
    };
  }).filter(function (r) { return r.name; });

  /* ---------- vitals (buffered entries only; null = not measured) ---------- */
  var vitals = { lcp: null, cls: null, inp: null, fcp: null, ttfb: null };
  try {
    var nav = entriesOf('navigation')[0];
    if (nav && typeof nav.responseStart === 'number') vitals.ttfb = Math.round(nav.responseStart);
  } catch (e) { /* not measured */ }
  try {
    entriesOf('paint').forEach(function (e) {
      if (e.name === 'first-contentful-paint' && typeof e.startTime === 'number') {
        vitals.fcp = Math.round(e.startTime);
      }
    });
  } catch (e) { /* not measured */ }
  try {
    var lcpEntries = entriesOf('largest-contentful-paint');
    var lastLcp = lcpEntries[lcpEntries.length - 1];
    if (lastLcp && typeof lastLcp.startTime === 'number') vitals.lcp = Math.round(lastLcp.startTime);
  } catch (e) { /* not measured */ }
  try {
    var shifts = entriesOf('layout-shift');
    if (shifts.length) {
      var sum = 0, saw = false;
      shifts.forEach(function (e) {
        if (!e.hadRecentInput && typeof e.value === 'number') { sum += e.value; saw = true; }
      });
      if (saw) vitals.cls = Math.round(sum * 1000) / 1000;
    }
  } catch (e) { /* not measured */ }
  try {
    var worst = null;
    entriesOf('event').forEach(function (e) {
      if (typeof e.duration === 'number' && (!e.interactionId || e.interactionId !== 0)) {
        if (worst === null || e.duration > worst) worst = e.duration;
      }
    });
    if (worst !== null) vitals.inp = Math.round(worst);
  } catch (e) { /* not measured */ }

  /* ---------- tracking globals (Pixel / SEO Lens patterns) ---------- */
  var dl = win.dataLayer;
  var dlArray = Array.isArray(dl) ? dl : [];
  var dlEvents = [];
  dlArray.forEach(function (entry) {
    if (entry && typeof entry === 'object' && typeof entry.event === 'string') dlEvents.push(entry.event);
    if (Array.isArray(entry) && entry[0] === 'event' && typeof entry[1] === 'string') dlEvents.push(entry[1]);
  });
  var resourceNames = resources.map(function (r) { return r.name; });

  var gtmContainers = [];
  try {
    var gtm = win.google_tag_manager || {};
    Object.keys(gtm).forEach(function (k) { if (/^GTM-[A-Z0-9]+$/.test(k)) gtmContainers.push(k); });
  } catch (e) { /* unreadable */ }
  scriptSrcs.forEach(function (src) {
    var m = src.match(/[?&]id=(GTM-[A-Z0-9]+)/);
    if (m) gtmContainers.push(m[1]);
  });
  gtmContainers = uniq(gtmContainers);
  var gtmLoadCount = scriptSrcs.filter(function (s) { return s.indexOf('googletagmanager.com/gtm.js') >= 0; }).length;

  var ga4Ids = [], adsIds = [];
  dlArray.forEach(function (entry) {
    if (Array.isArray(entry) && entry[0] === 'config' && typeof entry[1] === 'string') {
      if (/^G-[A-Z0-9]+$/.test(entry[1])) ga4Ids.push(entry[1]);
      if (/^AW-[0-9]+$/.test(entry[1])) adsIds.push(entry[1]);
    }
  });
  resourceNames.forEach(function (name) {
    var m = name.match(/\/g\/collect\?[^#]*[?&]tid=(G-[A-Z0-9]+)/);
    if (m) ga4Ids.push(m[1]);
  });
  var ga4Fired = resourceNames.some(function (n) {
    return n.indexOf('google-analytics.com/g/collect') >= 0 || n.indexOf('googletagmanager.com/g/collect') >= 0;
  });

  function queueCalls(q, limit) {
    var out = [];
    try {
      var arr = Array.isArray(q) ? q : (q && Array.isArray(q.queue) ? q.queue : []);
      arr.slice(0, limit || 50).forEach(function (c) {
        if (Array.isArray(c)) out.push(c.map(function (v) {
          return typeof v === 'string' ? v : (v && typeof v === 'object' ? '[object]' : String(v));
        }));
      });
    } catch (e) { /* unreadable */ }
    return out;
  }
  var fbqCalls = queueCalls(win.fbq);
  var metaIds = uniq(fbqCalls.filter(function (c) { return c[0] === 'init'; }).map(function (c) { return c[1]; }));
  var metaEvents = uniq(fbqCalls.filter(function (c) { return c[0] === 'track'; }).map(function (c) { return c[1]; }));
  var metaFired = resourceNames.some(function (n) { return n.indexOf('facebook.com/tr') >= 0; });

  var ttq = win.ttq || {};
  var ttIds = [];
  try { if (ttq._i) Object.keys(ttq._i).forEach(function (k) { ttIds.push(k); }); } catch (e) { /* unreadable */ }
  scriptSrcs.forEach(function (s) { var m = s.match(/sdkid=([A-Za-z0-9]+)/); if (m) ttIds.push(m[1]); });
  var ttFired = resourceNames.some(function (n) { return n.indexOf('analytics.tiktok.com') >= 0; });

  var pinCalls = queueCalls(win.pintrk);
  var pinIds = uniq(pinCalls.filter(function (c) { return c[0] === 'load'; }).map(function (c) { return c[1]; }));
  var pinFired = resourceNames.some(function (n) {
    return n.indexOf('ct.pinterest.com') >= 0 || n.indexOf('pinimg.com') >= 0;
  });

  /* Consent Mode: read the page's own consent signals, never guess. */
  var consent = { state: 'unknown', detail: '' };
  try {
    var adStorage = null, analyticsStorage = null;
    dlArray.forEach(function (entry) {
      if (Array.isArray(entry) && entry[0] === 'consent' && entry[2]) {
        if (entry[2].ad_storage) adStorage = entry[2].ad_storage;
        if (entry[2].analytics_storage) analyticsStorage = entry[2].analytics_storage;
      }
    });
    if (adStorage || analyticsStorage) {
      if (adStorage === 'granted' && analyticsStorage === 'granted') consent.state = 'granted';
      else if (adStorage === 'denied' && analyticsStorage === 'denied') consent.state = 'denied';
      else consent.state = 'mixed';
      consent.detail = 'ad_storage=' + (adStorage || '?') + ', analytics_storage=' + (analyticsStorage || '?');
    } else if (win.OneTrust || win.Cookiebot || win.__tcfapi) {
      consent.detail = 'A consent tool is present, but no Consent Mode values were seen in the dataLayer.';
    }
  } catch (e) { /* consent unreadable */ }

  /* ---------- console buffer + observed network failures ---------- */
  var consoleBuf = { capturedFromInjection: false, installedAt: null, entries: [] };
  try {
    if (win.__qaLensConsole && Array.isArray(win.__qaLensConsole.entries)) {
      consoleBuf = {
        capturedFromInjection: win.__qaLensConsole.capturedFromInjection === true,
        installedAt: win.__qaLensConsole.installedAt || null,
        entries: win.__qaLensConsole.entries.slice(0, 100)
      };
    }
  } catch (e) { /* buffer unreadable */ }
  var netFailures = [];
  try {
    if (Array.isArray(win.__qaLensNetFailures)) netFailures = win.__qaLensNetFailures.slice(0, 50);
  } catch (e) { /* unreadable */ }

  var metrics = { pageHeight: 0, pageWidth: 0, viewportHeight: 0, viewportWidth: 0, scrollY: 0, devicePixelRatio: 1 };
  try { metrics = qaLensPageMetrics(); } catch (e) { /* metrics unavailable */ }

  return {
    url: pageUrl,
    title: doc.title || '',
    capturedAt: new Date().toISOString(),
    userAgent: (win.navigator && win.navigator.userAgent) || '',
    viewport: {
      innerWidth: metrics.viewportWidth,
      innerHeight: metrics.viewportHeight,
      devicePixelRatio: metrics.devicePixelRatio,
      scrollWidth: metrics.pageWidth,
      scrollHeight: metrics.pageHeight
    },
    meta: meta,
    headings: headings,
    images: images,
    scripts: scriptSrcs,
    resources: resources,
    vitals: vitals,
    console: consoleBuf,
    networkFailures: netFailures,
    tracking: {
      gtmContainers: gtmContainers, gtmLoadCount: gtmLoadCount,
      ga4Ids: uniq(ga4Ids), adsIds: uniq(adsIds), ga4Fired: ga4Fired,
      meta: { ids: metaIds, initCount: fbqCalls.filter(function (c) { return c[0] === 'init'; }).length, events: metaEvents, fired: metaFired },
      tiktok: { ids: uniq(ttIds), fired: ttFired },
      pinterest: { ids: pinIds, fired: pinFired },
      dataLayerPresent: Array.isArray(dl), dataLayerEvents: uniq(dlEvents),
      consent: consent
    }
  };
}
