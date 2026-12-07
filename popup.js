/*
 * QA Lens by SyncOps — popup (v1.0.0).
 *
 * The quick capture: one click runs the shared capture flow
 * (capture-ui.js) on the active tab, saves the report to local
 * storage, and opens the report page where pins are added. The
 * workspace button opens the side panel explicitly.
 *
 * No network calls from this file. No browsing data is collected or
 * sent anywhere — reports live in chrome.storage.local on this
 * device only.
 */
'use strict';

function $(id) { return document.getElementById(id); }
function setStatus(msg, isError) {
  var s = $('status');
  s.textContent = msg || '';
  s.classList.toggle('error', !!isError);
}

async function runCapture() {
  var btn = $('captureBtn');
  btn.disabled = true;
  try {
    var report = await qaCaptureActiveTab(function (msg) { setStatus(msg); });
    setStatus('Captured. Opening your report — click the screenshot to pin comments.');
    chrome.tabs.create({ url: chrome.runtime.getURL('report.html') + '?id=' + encodeURIComponent(report.id) });
  } catch (e) {
    setStatus('Capture failed: ' + (e && e.message ? e.message : 'unknown error'), true);
  } finally {
    btn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', function () {
  try {
    var manifest = chrome.runtime.getManifest();
    $('versionText').textContent = 'v' + manifest.version;
  } catch (e) { /* manifest unreadable */ }
  chrome.tabs.query({ active: true, currentWindow: true }, function (tabs) {
    if (tabs && tabs[0] && tabs[0].url) $('hostLine').textContent = tabs[0].url;
  });
  $('captureBtn').addEventListener('click', runCapture);
  $('workspaceBtn').addEventListener('click', async function () {
    try {
      var tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      var tab = tabs && tabs[0];
      if (tab && typeof tab.id === 'number' && chrome.sidePanel && chrome.sidePanel.open) {
        await chrome.sidePanel.open({ tabId: tab.id });
      }
    } catch (e) { setStatus('The workspace could not be opened from here.', true); }
  });
});
