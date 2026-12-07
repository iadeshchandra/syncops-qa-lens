/*
 * QA Lens by SyncOps — snapshot analyser (v1.0.0).
 *
 * Pure functions over the snapshot object from collector.js: turns it
 * into the report model the report page and format.js render. No DOM,
 * no chrome API, no network — runs in Node tests as well as in the
 * extension. One IIFE, a SyncOpsQaSnapshot global, module.exports.
 *
 * Honesty rules held here:
 *   - Vitals are graded ONLY against the published web.dev thresholds
 *     (LCP 2.5s / CLS 0.1 / INP 200ms good; FCP 1.8s, TTFB 0.8s). A
 *     vital the browser had not observed is "not-measured" — never
 *     estimated, never filled in.
 *   - A request is "failed" only when the browser exposed a status of
 *     400 or more, or the console hook observed the failure. Requests
 *     whose status was not exposed are counted as not-checked, never
 *     guessed either way.
 *   - Console findings cover the period from hook injection onward.
 *     If the hook was not installed, console is "unknown", not "clean".
 *   - There is NO overall score in the model — no number, no grade,
 *     no percentage. Findings are pass / warning / fail / info /
 *     not-checked, with the evidence attached.
 */
(function (global) {
  'use strict';

  /* web.dev Core Web Vitals bands: good / needs-improvement ceiling. */
  var VITAL_DEFS = [
    { id: 'lcp',  label: 'Largest Contentful Paint (LCP)', unit: 'ms',    good: 2500, warn: 4000 },
    { id: 'cls',  label: 'Cumulative Layout Shift (CLS)',  unit: 'ratio', good: 0.1,  warn: 0.25 },
    { id: 'inp',  label: 'Interaction to Next Paint (INP)', unit: 'ms',   good: 200,  warn: 500 },
    { id: 'fcp',  label: 'First Contentful Paint (FCP)',   unit: 'ms',    good: 1800, warn: 3000 },
    { id: 'ttfb', label: 'Time to First Byte (TTFB)',      unit: 'ms',    good: 800,  warn: 1800 }
  ];

  function gradeVital(def, value) {
    if (value === null || value === undefined || typeof value !== 'number' || isNaN(value)) {
      return 'not-measured';
    }
    if (value <= def.good) return 'pass';
    if (value <= def.warn) return 'warn';
    return 'fail';
  }

  function vitalStatusToCheck(status) {
    if (status === 'pass') return 'pass';
    if (status === 'warn') return 'warning';
    if (status === 'fail') return 'fail';
    return 'unknown';
  }

  function analyze(snapshot) {
    var snap = snapshot && typeof snapshot === 'object' ? snapshot : {};
    var checks = [];
    function add(id, section, status, title, detail) {
      checks.push({ id: id, section: section, status: status, title: title, detail: detail || '' });
    }

    var meta = snap.meta || {};
    var tracking = snap.tracking || {};
    var viewport = snap.viewport || {};

    /* ---------- SEO basics ---------- */
    var title = typeof snap.title === 'string' ? snap.title : '';
    var titleLength = title.length;
    if (!title) add('title', 'SEO basics', 'fail', 'Page title is missing',
      'The page has no <title> text. Search results and browser tabs will show the URL instead.');
    else if (titleLength > 60) add('title', 'SEO basics', 'warning', 'Page title may be cut off in search results',
      'Title is ' + titleLength + ' characters: "' + title + '". Around 50–60 characters usually fits.');
    else add('title', 'SEO basics', 'pass', 'Page title present', '"' + title + '" (' + titleLength + ' characters).');

    var description = typeof meta.description === 'string' ? meta.description : null;
    if (!description) add('meta-description', 'SEO basics', 'warning', 'Meta description is missing',
      'Search engines will pick their own snippet text for this page.');
    else add('meta-description', 'SEO basics', 'pass', 'Meta description present',
      description.length + ' characters: "' + description.slice(0, 200) + '"');

    if (!meta.canonical) add('canonical', 'SEO basics', 'warning', 'No canonical URL declared',
      'Without a canonical, search engines choose which URL version represents this page.');
    else add('canonical', 'SEO basics', 'pass', 'Canonical URL declared', meta.canonical);

    if (meta.robots && /noindex/i.test(meta.robots)) {
      add('robots-meta', 'SEO basics', 'fail', 'Page tells search engines NOT to index it',
        'Robots meta: "' + meta.robots + '".');
    } else if (meta.robots) {
      add('robots-meta', 'SEO basics', 'info', 'Robots meta present', '"' + meta.robots + '" — no noindex seen.');
    } else {
      add('robots-meta', 'SEO basics', 'info', 'No robots meta tag', 'The page sets no robots meta; default indexing rules apply.');
    }

    var headings = Array.isArray(snap.headings) ? snap.headings : [];
    var h1Count = headings.filter(function (h) { return h.level === 1; }).length;
    if (h1Count === 0) add('h1', 'SEO basics', 'warning', 'No H1 heading', 'The page has no <h1>. One clear H1 states what the page is about.');
    else if (h1Count > 1) add('h1', 'SEO basics', 'warning', 'More than one H1 heading (' + h1Count + ')',
      'Multiple H1s dilute the page\u2019s main topic: ' +
      headings.filter(function (h) { return h.level === 1; }).map(function (h) { return '"' + h.text + '"'; }).join(', ') + '.');
    else add('h1', 'SEO basics', 'pass', 'Exactly one H1 heading',
      '"' + (headings.filter(function (h) { return h.level === 1; })[0] || {}).text + '"');

    var images = snap.images || {};
    var imgTotal = typeof images.total === 'number' ? images.total
      : (Array.isArray(images) ? images.length : 0);
    var imgMissing = typeof images.missingAlt === 'number' ? images.missingAlt
      : (Array.isArray(images) ? images.filter(function (i) { return !('alt' in i); }).length : 0);
    var imgWithAlt = typeof images.withAlt === 'number' ? images.withAlt
      : Math.max(0, imgTotal - imgMissing);
    if (imgTotal === 0) add('images-alt', 'SEO basics', 'info', 'No images on this page', 'Nothing to check for alt text.');
    else if (imgMissing > 0) add('images-alt', 'SEO basics', 'warning', imgMissing + ' of ' + imgTotal + ' images have no alt attribute',
      'Screen readers and search engines get no description for those images. (An empty alt="" is counted separately as decorative and is not flagged here.)');
    else add('images-alt', 'SEO basics', 'pass', 'Every image has an alt attribute',
      imgWithAlt + ' of ' + imgTotal + ' images carry alt text.');

    var seo = {
      title: title, titleLength: titleLength,
      description: description, descriptionLength: description ? description.length : 0,
      canonical: meta.canonical || null, robots: meta.robots || null,
      h1Count: h1Count, headings: headings,
      images: { total: imgTotal, withAlt: imgWithAlt, missingAlt: imgMissing, emptyAlt: images.emptyAlt || 0 }
    };

    /* ---------- vitals ---------- */
    var rawVitals = snap.vitals || {};
    var vitals = VITAL_DEFS.map(function (def) {
      var value = (typeof rawVitals[def.id] === 'number') ? rawVitals[def.id] : null;
      var status = gradeVital(def, value);
      return {
        id: def.id, label: def.label, unit: def.unit, value: value, status: status,
        thresholdText: 'Good is ' + (def.unit === 'ms' ? (def.good + ' ms or less') : (def.good + ' or less')) +
          ' (published web.dev threshold).'
      };
    });
    vitals.forEach(function (v) {
      var detail;
      if (v.status === 'not-measured') {
        detail = 'The browser had not observed this metric when the snapshot was taken. It is reported as not measured — never estimated.';
      } else {
        detail = 'Measured ' + (v.unit === 'ms' ? (v.value + ' ms') : v.value) + ' on this load. ' + v.thresholdText;
      }
      add('vitals-' + v.id, 'Core Web Vitals', vitalStatusToCheck(v.status), v.label, detail);
    });

    /* ---------- console ---------- */
    var consoleInfo = snap.console || {};
    var consoleEntries = Array.isArray(consoleInfo.entries) ? consoleInfo.entries : [];
    var errorCount = consoleEntries.filter(function (e) { return e.level === 'error'; }).length;
    var warnCount = consoleEntries.filter(function (e) { return e.level === 'warn' || e.level === 'warning'; }).length;
    if (consoleInfo.capturedFromInjection !== true) {
      add('console', 'Console', 'unknown', 'Console was not captured for this snapshot',
        'The capture hook was not installed, so console errors before or during this snapshot are not known — not "none".');
    } else if (errorCount > 0) {
      add('console', 'Console', 'fail', errorCount + ' console error' + (errorCount === 1 ? '' : 's') + ' captured',
        'Captured from the moment QA Lens was opened on this page. First: "' +
        (consoleEntries.filter(function (e) { return e.level === 'error'; })[0] || {}).text + '"');
    } else if (warnCount > 0) {
      add('console', 'Console', 'warning', warnCount + ' console warning' + (warnCount === 1 ? '' : 's') + ' captured',
        'Captured from the moment QA Lens was opened on this page. No errors were captured in that window.');
    } else {
      add('console', 'Console', 'pass', 'No console errors or warnings captured',
        'True only for the window from when QA Lens was opened on this page — earlier console history cannot be recovered.');
    }

    /* ---------- failed requests ---------- */
    var resources = Array.isArray(snap.resources) ? snap.resources : [];
    var failedRequests = [];
    var unexposedCount = 0;
    resources.forEach(function (r) {
      var name = typeof r === 'string' ? r : (r && r.name) || '';
      var status = (r && typeof r.responseStatus === 'number') ? r.responseStatus : null;
      if (!name) return;
      if (status !== null && status >= 400) failedRequests.push({ url: name, status: status, source: 'resource log' });
      else if (status === null) unexposedCount++;
    });
    (Array.isArray(snap.networkFailures) ? snap.networkFailures : []).forEach(function (f) {
      if (f && f.url) failedRequests.push({ url: f.url, status: null, detail: f.detail || '', source: 'observed by hook' });
    });
    if (failedRequests.length > 0) {
      add('failed-requests', 'Requests', 'fail',
        failedRequests.length + ' failed request' + (failedRequests.length === 1 ? '' : 's'),
        'First: ' + failedRequests[0].url + (failedRequests[0].status ? ' (HTTP ' + failedRequests[0].status + ')' : '') +
        (unexposedCount ? '. ' + unexposedCount + ' other requests exposed no status and were not judged.' : ''));
    } else if (resources.length === 0) {
      add('failed-requests', 'Requests', 'unknown', 'No resource log entries to check',
        'The page\u2019s Performance resource log was empty at capture time, so failed requests could not be judged.');
    } else {
      add('failed-requests', 'Requests', 'pass', 'No failed requests in the resource log',
        resources.length + ' resources were logged. ' + unexposedCount +
        ' exposed no status to the page and were not judged — a request is only called failed when the browser showed a status of 400 or more.');
    }

    /* ---------- tags / pixels ---------- */
    var metaTag = tracking.meta || {};
    var tiktok = tracking.tiktok || {};
    var pinterest = tracking.pinterest || {};
    var tags = {
      gtmContainers: tracking.gtmContainers || [],
      gtmLoadCount: tracking.gtmLoadCount || 0,
      ga4Ids: tracking.ga4Ids || [],
      ga4Fired: tracking.ga4Fired === true,
      adsIds: tracking.adsIds || [],
      metaIds: metaTag.ids || [],
      metaInitCount: metaTag.initCount || 0,
      metaEvents: metaTag.events || [],
      metaFired: metaTag.fired === true,
      tiktokIds: tiktok.ids || [],
      tiktokFired: tiktok.fired === true,
      pinterestIds: pinterest.ids || [],
      pinterestFired: pinterest.fired === true,
      dataLayerPresent: tracking.dataLayerPresent === true,
      dataLayerEvents: tracking.dataLayerEvents || [],
      consentState: (tracking.consent && tracking.consent.state) || 'unknown',
      consentDetail: (tracking.consent && tracking.consent.detail) || ''
    };

    if (tags.gtmContainers.length) {
      add('gtm', 'Tags & pixels', 'pass', 'Google Tag Manager found',
        'Container' + (tags.gtmContainers.length === 1 ? '' : 's') + ': ' + tags.gtmContainers.join(', ') + '.');
    } else {
      add('gtm', 'Tags & pixels', 'info', 'Google Tag Manager not found', 'No GTM container was seen on this page.');
    }
    if (tags.gtmLoadCount > 1 || tags.gtmContainers.length > 1) {
      add('gtm-duplicate', 'Tags & pixels', 'warning', 'GTM appears to be installed more than once',
        'gtm.js script loads seen: ' + tags.gtmLoadCount + '; containers seen: ' + tags.gtmContainers.join(', ') +
        '. A duplicate install can double-count conversions.');
    }
    if (tags.ga4Ids.length) {
      if (tags.ga4Fired) add('ga4', 'Tags & pixels', 'pass', 'GA4 found and firing',
        'Measurement ID: ' + tags.ga4Ids.join(', ') + ', and a GA4 collect request was seen.');
      else add('ga4', 'Tags & pixels', 'warning', 'GA4 found but no collect request seen',
        'Measurement ID: ' + tags.ga4Ids.join(', ') + '. Installed is not the same as firing — consent, timing or a blocker may be holding it.');
    } else {
      add('ga4', 'Tags & pixels', 'info', 'GA4 not found', 'No GA4 measurement ID was seen on this page.');
    }
    if (tags.metaIds.length) {
      if (tags.metaFired) add('meta-pixel', 'Tags & pixels', 'pass', 'Meta pixel found and firing',
        'Pixel ID: ' + tags.metaIds.join(', ') + ', and a Meta request was seen.');
      else add('meta-pixel', 'Tags & pixels', 'warning', 'Meta pixel found but no request seen',
        'Pixel ID: ' + tags.metaIds.join(', ') + '. Installed is not the same as firing.');
      if (tags.metaInitCount > 1) add('meta-duplicate', 'Tags & pixels', 'warning',
        'Meta pixel initialised ' + tags.metaInitCount + ' times', 'Repeated init can double-count events.');
    } else {
      add('meta-pixel', 'Tags & pixels', 'info', 'Meta pixel not found', 'No Meta pixel ID was seen on this page.');
    }
    if (tiktok.ids && tags.tiktokIds.length) {
      add('tiktok-pixel', 'Tags & pixels', tags.tiktokFired ? 'pass' : 'warning',
        tags.tiktokFired ? 'TikTok pixel found and firing' : 'TikTok pixel found but no request seen',
        'Pixel ID: ' + tags.tiktokIds.join(', ') + '.');
    }
    if (tags.pinterestIds.length) {
      add('pinterest-tag', 'Tags & pixels', tags.pinterestFired ? 'pass' : 'warning',
        tags.pinterestFired ? 'Pinterest tag found and firing' : 'Pinterest tag found but no request seen',
        'Tag ID: ' + tags.pinterestIds.join(', ') + '.');
    }
    add('consent', 'Tags & pixels', 'info', 'Consent Mode state: ' + tags.consentState,
      (tags.consentDetail || 'No Consent Mode values were seen in the dataLayer.') +
      ' Reported exactly as seen — consent is never judged here.');

    /* ---------- counts / limits ---------- */
    var counts = { pass: 0, warning: 0, fail: 0, info: 0, unknown: 0 };
    checks.forEach(function (c) { if (counts[c.status] !== undefined) counts[c.status]++; });

    var captureLimits = [];
    if (consoleInfo.capturedFromInjection !== true) {
      captureLimits.push('Console capture was not armed for this snapshot, so console findings are unknown — not "no errors".');
    } else {
      captureLimits.push('Console entries cover the period from when QA Lens was opened on this page. Earlier console history cannot be recovered and was never reconstructed.');
    }
    if (unexposedCount > 0) {
      captureLimits.push(unexposedCount + ' resource(s) exposed no HTTP status to the page, so they were not judged as passed or failed.');
    }
    captureLimits.push('Vitals are this load, on this device and network — a field snapshot, not lab data and not CrUX field data.');

    var limitations = [
      'Screenshot stitching can misalign on infinite-scroll, lazy-loading, fixed or sticky elements and heavy single-page apps. The report states which capture mode was used (full-page stitched or viewport only).',
      'Console capture covers the period from injection onward. Earlier console history cannot be recovered and is never reconstructed.',
      'Failed-request status depends on what the browser exposes to the page. Requests with no exposed status are listed as not checked, never guessed.',
      'Vitals are this load, this device, this network — a field snapshot, not lab data and not CrUX field data.',
      'Server-side tracking, server logs and the inside of cross-origin iframes cannot be seen from a page, and this report does not pretend to see them.',
      'Pages Chrome forbids extensions on (chrome:// pages, the Chrome Web Store, file:// without access) cannot be captured at all.'
    ];

    return {
      url: snap.url || '',
      title: title,
      capturedAt: snap.capturedAt || '',
      userAgent: snap.userAgent || '',
      viewport: viewport,
      checks: checks,
      counts: counts,
      vitals: vitals,
      tags: tags,
      seo: seo,
      failedRequests: failedRequests,
      unexposedRequestCount: unexposedCount,
      resourceCount: resources.length,
      consoleEntries: consoleEntries,
      consoleCounts: { error: errorCount, warning: warnCount, total: consoleEntries.length },
      captureLimits: captureLimits,
      limitations: limitations
    };
  }

  var api = { analyze: analyze, gradeVital: gradeVital, VITAL_DEFS: VITAL_DEFS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SyncOpsQaSnapshot = api;
})(typeof window !== 'undefined' ? window : this);
