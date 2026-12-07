/*
 * QA Lens by SyncOps — side panel (v1.0.0).
 *
 * The workspace: the same capture as the popup (capture-ui.js), plus
 * the local report history — reopen or delete reports stored in
 * chrome.storage.local on this device. Nothing is monitored in the
 * background and nothing is sent anywhere.
 */
'use strict';

function $(id) { return document.getElementById(id); }
function setStatus(msg, isError) {
  var s = $('status');
  s.textContent = msg || '';
  s.classList.toggle('error', !!isError);
}
function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.textContent = text;
  return e;
}

async function renderHistory() {
  var wrap = $('history');
  wrap.innerHTML = '';
  var list = [];
  try { list = await qaLoadReports(); } catch (e) { list = []; }
  if (!list.length) {
    wrap.appendChild(el('p', 'q-note', 'No reports yet. Capture this page to make the first one.'));
    return;
  }
  list.forEach(function (r) {
    var item = el('div', 'history-item');
    var model = r.reportModel || {};
    item.appendChild(el('div', 'h-title', model.title || r.snapshot && r.snapshot.title || '(no title)'));
    item.appendChild(el('div', 'h-meta', (model.url || '') + ' — ' + (r.createdAt || '') +
      ' — ' + (r.captureMode || 'full-page') + ' — ' + ((r.pins || []).length) + ' pin(s)'));
    var actions = el('div', 'h-actions');
    var open = el('button', 'btn secondary small', 'Open report');
    open.type = 'button';
    open.addEventListener('click', function () {
      chrome.tabs.create({ url: chrome.runtime.getURL('report.html') + '?id=' + encodeURIComponent(r.id) });
    });
    var del = el('button', 'btn small', 'Delete');
    del.type = 'button';
    del.addEventListener('click', async function () {
      try { await qaDeleteReport(r.id); renderHistory(); setStatus('Report deleted from this device.'); }
      catch (e) { setStatus('Delete failed.', true); }
    });
    actions.appendChild(open);
    actions.appendChild(del);
    item.appendChild(actions);
    wrap.appendChild(item);
  });
}

async function runCapture() {
  var btn = $('captureBtn');
  btn.disabled = true;
  try {
    var report = await qaCaptureActiveTab(function (msg) { setStatus(msg); });
    setStatus('Captured. Opening your report — click the screenshot to pin comments.');
    await renderHistory();
    chrome.tabs.create({ url: chrome.runtime.getURL('report.html') + '?id=' + encodeURIComponent(report.id) });
  } catch (e) {
    setStatus('Capture failed: ' + (e && e.message ? e.message : 'unknown error'), true);
  } finally {
    btn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', function () {
  $('captureBtn').addEventListener('click', runCapture);
  renderHistory();
});
