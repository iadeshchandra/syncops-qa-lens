/*
 * QA Lens by SyncOps — report page (v1.0.0).
 *
 * The client artefact: screenshot with pinnable comments, plus the
 * technical snapshot sections, rendered from the report stored in
 * chrome.storage.local by the capture flow. Pins are added by
 * clicking the screenshot, edited in the list beside it, and saved
 * back to local storage on this device only — nothing is sent
 * anywhere. All page-derived text is set with textContent, never
 * innerHTML: a page's title or console text must never become markup
 * in the extension.
 *
 * The report's limits are printed on its face (the "What this report
 * can and cannot see" section), including which capture mode was
 * used — full-page stitched, truncated, or viewport only.
 */
'use strict';

function $(id) { return document.getElementById(id); }
function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}
var STATUS_WORD = { pass: 'Pass', warning: 'Check', fail: 'Fix', info: 'Note', unknown: 'Not checked' };
var VITAL_WORD = { pass: 'Good', warn: 'Needs work', fail: 'Poor', 'not-measured': 'Not measured' };

var current = null;
var pinsVisible = true;

function statusChip(status) { return el('span', 'chip chip-' + status, STATUS_WORD[status] || status); }

async function persist() {
  if (!current) return;
  try { await qaSaveReport(current); } catch (e) { $('status').textContent = 'Pin changes could not be saved on this device.'; }
}

function renderPins(shotWrap, img) {
  shotWrap.querySelectorAll('.pin-dot').forEach(function (n) { n.remove(); });
  if (!pinsVisible) return;
  (current.pins || []).forEach(function (pin, i) {
    var dot = el('button', 'pin-dot', String(i + 1));
    dot.type = 'button';
    dot.style.left = (pin.x || 0) + '%';
    dot.style.top = (pin.y || 0) + '%';
    dot.title = pin.text || '(no comment written)';
    shotWrap.appendChild(dot);
  });
  renderPinList(img);
}

function renderPinList() {
  var list = $('pinList');
  if (!list) return;
  list.innerHTML = '';
  (current.pins || []).forEach(function (pin, i) {
    var li = el('li', 'pin-item');
    li.appendChild(el('div', 'pin-meta', 'Pin ' + (i + 1) + ' — at ' +
      (Math.round((pin.x || 0) * 10) / 10) + '%, ' + (Math.round((pin.y || 0) * 10) / 10) + '% of the screenshot'));
    var ta = document.createElement('textarea');
    ta.value = pin.text || '';
    ta.placeholder = 'Write what is wrong or what should change here…';
    ta.setAttribute('aria-label', 'Comment for pin ' + (i + 1));
    ta.addEventListener('change', function () { pin.text = ta.value; persist(); });
    li.appendChild(ta);
    var del = el('button', 'btn small no-print', 'Delete pin ' + (i + 1));
    del.type = 'button';
    del.addEventListener('click', function () {
      current.pins.splice(i, 1);
      persist();
      renderAll();
    });
    li.appendChild(del);
    list.appendChild(li);
  });
  if (!(current.pins || []).length) {
    list.appendChild(el('li', 'q-note', 'No pins yet — click the screenshot where the problem is.'));
  }
}

function kvRow(parent, k, v) {
  var d = el('div', 'kv');
  d.appendChild(el('span', 'kv-k', k));
  d.appendChild(el('span', 'kv-v', v));
  parent.appendChild(d);
}

function renderAll() {
  var root = $('reportRoot');
  root.innerHTML = '';
  if (!current) return;
  var model = current.reportModel || {};

  /* Screenshot + pins */
  var shotSec = el('section', null);
  shotSec.appendChild(el('h2', 'group-title', 'Screenshot — ' +
    (current.captureMode === 'viewport' ? 'viewport only (stitching could not complete)'
      : current.captureMode === 'full-page-truncated' ? 'full page, truncated at the capture cap'
      : 'full page, stitched')));
  var wrap = el('div', 'shot-wrap');
  wrap.id = 'shotWrap';
  var img = document.createElement('img');
  img.className = 'shot';
  img.alt = 'Screenshot of ' + (model.url || 'the captured page');
  img.src = current.screenshotDataUrl || '';
  img.addEventListener('click', function (ev) {
    var rect = img.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var x = Math.min(100, Math.max(0, (ev.clientX - rect.left) / rect.width * 100));
    var y = Math.min(100, Math.max(0, (ev.clientY - rect.top) / rect.height * 100));
    current.pins = current.pins || [];
    current.pins.push({ x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, text: '' });
    persist();
    renderAll();
    var tas = document.querySelectorAll('.pin-item textarea');
    if (tas.length) tas[tas.length - 1].focus();
  });
  wrap.appendChild(img);
  shotSec.appendChild(wrap);
  shotSec.appendChild(el('p', 'q-note no-print', 'Click the screenshot to drop a numbered pin, then write the comment in the list below. Pins print with the report.'));
  shotSec.appendChild(el('h3', null, 'Pinned comments'));
  var ol = el('ol', 'pin-list');
  ol.id = 'pinList';
  shotSec.appendChild(ol);
  root.appendChild(shotSec);
  img.addEventListener('load', function () { renderPins(wrap, img); });
  if (img.complete) renderPins(wrap, img);
  renderPinList();

  /* Snapshot facts */
  var snapSec = el('section', null);
  snapSec.appendChild(el('h2', 'group-title', 'Page snapshot'));
  var vp = model.viewport || {};
  kvRow(snapSec, 'URL', model.url || '');
  kvRow(snapSec, 'Captured', model.capturedAt || current.createdAt || '');
  kvRow(snapSec, 'Viewport', (vp.innerWidth || '?') + ' x ' + (vp.innerHeight || '?') + ' (ratio ' + (vp.devicePixelRatio || '?') + ')');
  kvRow(snapSec, 'Page size', (vp.scrollWidth || '?') + ' x ' + (vp.scrollHeight || '?'));
  kvRow(snapSec, 'Browser', model.userAgent || '');
  kvRow(snapSec, 'Findings', (model.counts.fail || 0) + ' to fix · ' + (model.counts.warning || 0) + ' to check · ' +
    (model.counts.pass || 0) + ' passing · ' + (model.counts.unknown || 0) + ' not checked');
  root.appendChild(snapSec);

  /* Vitals */
  var vitSec = el('section', null);
  vitSec.appendChild(el('h2', 'group-title', 'Core Web Vitals — this load only'));
  var table = el('table', 'vitals');
  var head = el('tr', null);
  ['Metric', 'Value', 'Verdict'].forEach(function (h) { head.appendChild(el('th', null, h)); });
  table.appendChild(head);
  (model.vitals || []).forEach(function (v) {
    var tr = el('tr', null);
    tr.appendChild(el('td', null, v.label));
    tr.appendChild(el('td', null, v.status === 'not-measured' ? 'Not measured' : (v.unit === 'ms' ? v.value + ' ms' : String(v.value))));
    tr.appendChild(el('td', null, (VITAL_WORD[v.status] || v.status) + ' — ' + v.thresholdText));
    table.appendChild(tr);
  });
  vitSec.appendChild(table);
  vitSec.appendChild(el('p', 'q-note', 'Vitals are this load, on this device and network — a field snapshot, not lab data and not CrUX field data. A metric the browser had not observed is shown as not measured, never estimated.'));
  root.appendChild(vitSec);

  /* Checks by section */
  var bySection = {};
  (model.checks || []).forEach(function (c) { (bySection[c.section] = bySection[c.section] || []).push(c); });
  Object.keys(bySection).forEach(function (section) {
    var sec = el('section', null);
    sec.appendChild(el('h2', 'group-title', section));
    bySection[section].forEach(function (c) {
      var row = el('div', 'row');
      var headRow = el('div', 'row-head');
      headRow.appendChild(statusChip(c.status));
      headRow.appendChild(el('span', 'row-title', c.title));
      row.appendChild(headRow);
      if (c.detail) row.appendChild(el('p', 'row-detail', c.detail));
      sec.appendChild(row);
    });
    root.appendChild(sec);
  });

  /* Failed requests (full list) */
  if (model.failedRequests && model.failedRequests.length) {
    var frSec = el('section', null);
    frSec.appendChild(el('h2', 'group-title', 'Failed requests'));
    model.failedRequests.forEach(function (r) {
      frSec.appendChild(el('p', 'mono', r.url + (r.status ? ' — HTTP ' + r.status : '') + (r.detail ? ' — ' + r.detail : '')));
    });
    root.appendChild(frSec);
  }

  /* Console entries (full list) */
  var conSec = el('section', null);
  conSec.appendChild(el('h2', 'group-title', 'Console entries'));
  if (model.consoleEntries && model.consoleEntries.length) {
    model.consoleEntries.forEach(function (e) {
      conSec.appendChild(el('p', 'mono', '[' + String(e.level || 'log').toUpperCase() + '] ' + (e.text || '')));
    });
  } else {
    conSec.appendChild(el('p', 'q-note', 'No console entries were captured in the window from when QA Lens was opened on this page. Earlier console history cannot be recovered.'));
  }
  root.appendChild(conSec);

  /* Limits on the face */
  var lim = el('section', 'honesty');
  lim.appendChild(el('h2', null, 'What this report can and cannot see'));
  (model.limitations || []).forEach(function (l) { lim.appendChild(el('p', null, l)); });
  (model.captureLimits || []).forEach(function (l) { lim.appendChild(el('p', null, l)); });
  root.appendChild(lim);
}

document.addEventListener('DOMContentLoaded', async function () {
  $('printBtn').addEventListener('click', function () { window.print(); });
  $('copyBtn').addEventListener('click', async function () {
    if (!current) return;
    try {
      await navigator.clipboard.writeText(window.SyncOpsQaReport.buildTextReport(current));
      $('status').textContent = 'Report copied — paste it anywhere.';
    } catch (e) { $('status').textContent = 'Copy failed in this browser — use Print / save as PDF instead.'; }
  });
  $('downloadBtn').addEventListener('click', function () {
    if (!current || !current.screenshotDataUrl) return;
    var a = document.createElement('a');
    a.href = current.screenshotDataUrl;
    a.download = 'qa-lens-screenshot.jpg';
    a.click();
  });
  $('pinsToggleBtn').addEventListener('click', function () {
    pinsVisible = !pinsVisible;
    $('pinsToggleBtn').textContent = pinsVisible ? 'Hide pins' : 'Show pins';
    renderAll();
  });

  var id = null;
  try { id = new URLSearchParams(location.search).get('id'); } catch (e) { /* no query */ }
  try {
    var list = await qaLoadReports();
    current = list.filter(function (r) { return r && r.id === id; })[0] || list[0] || null;
    if (!current) {
      $('status').textContent = 'No report found on this device yet. Open QA Lens on a web page and click "Capture this page" first.';
      return;
    }
    var model = current.reportModel || {};
    $('reportTitle').textContent = 'QA Lens report — ' + (model.title || '(no title)');
    $('metaLine').textContent = (model.url || '') + ' — captured ' + (model.capturedAt || current.createdAt || '');
    renderAll();
  } catch (e) {
    $('status').textContent = 'Local storage is unavailable, so the report cannot be loaded here.';
  }
});
