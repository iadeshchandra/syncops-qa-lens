/*
 * QA Lens by SyncOps — shared capture flow (v1.0.0).
 *
 * Used by popup.js and panel.js. One user click does the whole job:
 *   1. Inject collector.js into the active tab (MAIN world) and arm
 *      the console hook.
 *   2. Read the technical snapshot (before scrolling, so vitals and
 *      layout are the page as the user saw it).
 *   3. Scroll-and-stitch a full-page screenshot with
 *      captureVisibleTab, planned by capture.js, with a pause between
 *      captures to respect Chrome's capture quota.
 *   4. Save the report to chrome.storage.local (this device only).
 *
 * Failure honesty: if stitching fails part-way, the flow falls back
 * to a single viewport screenshot and records captureMode
 * "viewport" plus the reason in the report's limits — a partial
 * capture is never presented as a full-page one. If the plan had to
 * be truncated at the tile cap, that is recorded too.
 *
 * No network calls from this file. Nothing is sent anywhere; the
 * screenshot and snapshot live in local storage on this device.
 */
'use strict';

var QA_MAX_CANVAS_PX = 16384; /* canvas height cap; taller pages are scaled, and the report says so */

function qaDelay(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

function qaLoadImage(dataUrl) {
  return new Promise(function (resolve, reject) {
    var img = new Image();
    img.onload = function () { resolve(img); };
    img.onerror = function () { reject(new Error('A captured tile could not be read back.')); };
    img.src = dataUrl;
  });
}

async function qaInject(tabId, func, args) {
  var res = await chrome.scripting.executeScript({
    target: { tabId: tabId }, world: 'MAIN', func: func, args: args || []
  });
  return res && res[0] ? res[0].result : undefined;
}

async function qaCaptureActiveTab(onProgress) {
  function progress(msg) { if (typeof onProgress === 'function') onProgress(msg); }

  var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  var tab = tabs && tabs[0];
  if (!tab || typeof tab.id !== 'number') throw new Error('No active tab to capture.');
  if (!tab.url || !/^https?:\/\//.test(tab.url)) {
    throw new Error('This page cannot be captured — Chrome does not allow extensions on browser pages (chrome://), the Chrome Web Store, or local files without access. Open a real website (http or https) and try again.');
  }

  progress('Reading the page snapshot…');
  await chrome.scripting.executeScript({
    target: { tabId: tab.id }, world: 'MAIN', files: ['collector.js']
  });
  await qaInject(tab.id, function () { return window.qaLensInstallHook ? window.qaLensInstallHook() : false; });
  var snapshot = await qaInject(tab.id, function () { return window.collectQaSnapshot ? window.collectQaSnapshot() : null; });
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('The snapshot came back empty — the page may have blocked it. Try reloading the page, then capture again.');
  }
  var metrics = await qaInject(tab.id, function () { return window.qaLensPageMetrics ? window.qaLensPageMetrics() : null; });
  if (!metrics || !metrics.pageHeight || !metrics.viewportHeight) {
    throw new Error('The page size could not be read, so a full-page capture cannot be planned.');
  }

  var plan = window.SyncOpsQaCapture.planCapture(metrics.pageHeight, metrics.viewportHeight);
  var notes = [];
  var captureMode = 'full-page';
  var screenshotDataUrl = null;

  try {
    progress('Capturing the full page (' + plan.tiles.length + ' section' + (plan.tiles.length === 1 ? '' : 's') + ')…');
    var tiles = [];
    for (var i = 0; i < plan.tiles.length; i++) {
      var actualY = await qaInject(tab.id, function (y) { return window.qaLensScrollTo ? window.qaLensScrollTo(y) : y; }, [plan.tiles[i]]);
      await qaDelay(350); /* settle + capture-quota guard */
      var shot = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 72 });
      tiles.push({ y: (typeof actualY === 'number' ? actualY : plan.tiles[i]), dataUrl: shot });
    }
    await qaInject(tab.id, function (y) { return window.qaLensScrollTo ? window.qaLensScrollTo(y) : y; }, [metrics.scrollY || 0]);

    var first = await qaLoadImage(tiles[0].dataUrl);
    var scale = first.width / (metrics.viewportWidth || first.width);
    var fullH = Math.round(metrics.pageHeight * scale);
    var f = fullH > QA_MAX_CANVAS_PX ? QA_MAX_CANVAS_PX / fullH : 1;
    if (f < 1) notes.push('The page is very tall, so the stitched screenshot was scaled down to fit the browser canvas limit. Pin positions stay proportional.');
    var canvas = document.createElement('canvas');
    canvas.width = Math.round(first.width * f);
    canvas.height = Math.round(fullH * f);
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    for (var t = 0; t < tiles.length; t++) {
      var img = await qaLoadImage(tiles[t].dataUrl);
      var destY = window.SyncOpsQaCapture.tileDestY(tiles[t].y, metrics.pageHeight, metrics.viewportHeight) * scale * f;
      ctx.drawImage(img, 0, destY, Math.round(img.width * f), Math.round(img.height * f));
    }
    screenshotDataUrl = canvas.toDataURL('image/jpeg', 0.72);
    if (plan.truncated) {
      captureMode = 'full-page-truncated';
      notes.push('This page is taller than the ' + window.SyncOpsQaCapture.MAX_TILES +
        '-section capture cap, so the screenshot stops before the page bottom. It is a partial full-page capture, labelled as such.');
    }
  } catch (e) {
    /* Honest fallback: one viewport shot, labelled as viewport-only. */
    try {
      screenshotDataUrl = await chrome.tabs.captureVisibleTab(tab.windowId, { format: 'jpeg', quality: 72 });
      captureMode = 'viewport';
      notes.push('Full-page stitching could not complete (' + (e && e.message ? e.message : 'capture error') +
        '), so this report carries a viewport-only screenshot — only what was visible on screen.');
      try { await qaInject(tab.id, function (y) { return window.qaLensScrollTo ? window.qaLensScrollTo(y) : y; }, [metrics.scrollY || 0]); } catch (e2) { /* ignore */ }
    } catch (e3) {
      throw new Error('Screenshot capture failed: ' + (e3 && e3.message ? e3.message : 'unknown error'));
    }
  }

  var model = window.SyncOpsQaSnapshot.analyze(snapshot);
  if (notes.length) model.captureLimits = notes.concat(model.captureLimits || []);
  if (captureMode === 'viewport') {
    model.captureLimits = ['Capture mode: viewport only — the screenshot shows what was visible on screen, not the full page.'].concat(model.captureLimits);
  }

  var report = {
    id: 'qa-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7),
    createdAt: new Date().toISOString(),
    snapshot: snapshot,
    reportModel: model,
    screenshotDataUrl: screenshotDataUrl,
    captureMode: captureMode,
    pins: []
  };
  await qaSaveReport(report);
  return report;
}

async function qaSaveReport(report) {
  var res = await chrome.storage.local.get('qaLensReports');
  var list = Array.isArray(res.qaLensReports) ? res.qaLensReports : [];
  list = list.filter(function (r) { return r && r.id !== report.id; });
  list.unshift(report);
  list = list.slice(0, 10); /* local history cap — oldest dropped, stated in the panel */
  await chrome.storage.local.set({ qaLensReports: list });
  return list;
}

async function qaLoadReports() {
  var res = await chrome.storage.local.get('qaLensReports');
  return Array.isArray(res.qaLensReports) ? res.qaLensReports : [];
}

async function qaDeleteReport(id) {
  var list = await qaLoadReports();
  list = list.filter(function (r) { return r && r.id !== id; });
  await chrome.storage.local.set({ qaLensReports: list });
  return list;
}
