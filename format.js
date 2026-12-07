/*
 * QA Lens by SyncOps — report formatter (v1.0.0).
 *
 * Pure functions over the report model from snapshot.js plus the
 * stored report's pins: a plain-text report a client or developer can
 * read anywhere. No DOM, no chrome API, no network — runs in Node
 * tests as well as in the extension.
 *
 * The text report carries the honesty block: what this report can and
 * cannot see, and which capture mode was used. It never contains a
 * numeric score — findings are words, with the evidence attached.
 */
(function (global) {
  'use strict';

  var STATUS_LABEL = { pass: 'PASS', warning: 'CHECK', fail: 'FIX', info: 'NOTE', unknown: 'NOT CHECKED' };
  var VITAL_LABEL = { pass: 'GOOD', warn: 'NEEDS WORK', fail: 'POOR', 'not-measured': 'NOT MEASURED' };

  function summaryLine(model) {
    var c = (model && model.counts) || {};
    return 'QA Lens report — ' + ((model && model.url) || '') + ' — ' +
      (c.fail || 0) + ' to fix, ' + (c.warning || 0) + ' to check, ' +
      (c.pass || 0) + ' passing, ' + (c.unknown || 0) + ' not checked.';
  }

  function buildTextReport(report) {
    var model = (report && (report.reportModel || report.model)) || report || {};
    var pins = (report && report.pins) || [];
    var lines = [];
    lines.push('QA LENS — CLIENT QA REPORT');
    lines.push('Generated with QA Lens by SyncOps — ' + (model.capturedAt || (report && report.createdAt) || ''));
    lines.push('Page: ' + (model.url || ''));
    lines.push('Title: ' + (model.title || '(no title)'));
    lines.push('Capture mode: ' + ((report && report.captureMode) || 'full-page'));
    var vp = model.viewport || {};
    lines.push('Viewport: ' + (vp.innerWidth || '?') + ' x ' + (vp.innerHeight || '?') +
      ' (device pixel ratio ' + (vp.devicePixelRatio || '?') + '), page ' +
      (vp.scrollWidth || '?') + ' x ' + (vp.scrollHeight || '?'));
    if (model.userAgent) lines.push('Browser: ' + model.userAgent);
    lines.push('');
    lines.push(summaryLine(model));
    lines.push('');

    lines.push('PINNED COMMENTS');
    if (pins.length) {
      pins.forEach(function (p, i) {
        lines.push((i + 1) + '. ' + (p.text || '(no comment written)') +
          '  [at ' + Math.round((p.x || 0) * 10) / 10 + '%, ' + Math.round((p.y || 0) * 10) / 10 + '% of the screenshot]');
      });
    } else {
      lines.push('No pins were added to this screenshot.');
    }
    lines.push('');

    lines.push('CORE WEB VITALS — THIS LOAD ONLY');
    (model.vitals || []).forEach(function (v) {
      var shown = v.status === 'not-measured' ? 'not measured'
        : (v.unit === 'ms' ? v.value + ' ms' : String(v.value));
      lines.push('[' + (VITAL_LABEL[v.status] || v.status.toUpperCase()) + '] ' + v.label + ': ' + shown + '. ' + v.thresholdText);
    });
    lines.push('');

    var sections = {};
    (model.checks || []).forEach(function (c) {
      (sections[c.section] = sections[c.section] || []).push(c);
    });
    Object.keys(sections).forEach(function (section) {
      lines.push(section.toUpperCase());
      sections[section].forEach(function (c) {
        lines.push('[' + (STATUS_LABEL[c.status] || c.status.toUpperCase()) + '] ' + c.title);
        if (c.detail) lines.push('    ' + c.detail);
      });
      lines.push('');
    });

    if (model.failedRequests && model.failedRequests.length) {
      lines.push('FAILED REQUESTS');
      model.failedRequests.forEach(function (r) {
        lines.push('- ' + r.url + (r.status ? ' (HTTP ' + r.status + ')' : '') + (r.detail ? ' — ' + r.detail : ''));
      });
      lines.push('');
    }

    if (model.consoleEntries && model.consoleEntries.length) {
      lines.push('CONSOLE ENTRIES (from when QA Lens was opened on this page)');
      model.consoleEntries.forEach(function (e) {
        lines.push('- [' + String(e.level || 'log').toUpperCase() + '] ' + e.text);
      });
      lines.push('');
    }

    var t = model.tags || {};
    lines.push('TAGS & PIXELS — AT A GLANCE');
    lines.push('GTM: ' + (t.gtmContainers && t.gtmContainers.length ? t.gtmContainers.join(', ') : 'not found'));
    lines.push('GA4: ' + (t.ga4Ids && t.ga4Ids.length ? t.ga4Ids.join(', ') + (t.ga4Fired ? ' (firing)' : ' (no collect request seen)') : 'not found'));
    lines.push('Meta pixel: ' + (t.metaIds && t.metaIds.length ? t.metaIds.join(', ') : 'not found'));
    lines.push('TikTok pixel: ' + (t.tiktokIds && t.tiktokIds.length ? t.tiktokIds.join(', ') : 'not found'));
    lines.push('Pinterest tag: ' + (t.pinterestIds && t.pinterestIds.length ? t.pinterestIds.join(', ') : 'not found'));
    lines.push('Consent Mode: ' + (t.consentState || 'unknown'));
    lines.push('');

    lines.push('WHAT THIS REPORT CAN AND CANNOT SEE');
    (model.limitations || []).forEach(function (l) { lines.push('- ' + l); });
    (model.captureLimits || []).forEach(function (l) { lines.push('- ' + l); });
    lines.push('');
    lines.push('This report was made entirely in the reporter\u2019s browser. Nothing was sent to any server, and no account was needed to make it or to read it.');
    lines.push('Need the tracking behind this page verified and fixed? SyncOps Studio Deep Test — from $490.');
    return lines.join('\n');
  }

  var api = { buildTextReport: buildTextReport, summaryLine: summaryLine };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SyncOpsQaReport = api;
})(typeof window !== 'undefined' ? window : this);
