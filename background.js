/*
 * QA Lens by SyncOps — background service worker (v1.0.0).
 *
 * Two jobs, both user-initiated:
 *   1. A right-click menu entry, "Capture QA report with QA Lens",
 *      which opens the side panel on the clicked tab.
 *   2. The toolbar icon keeps opening the popup (the quick capture) —
 *      the side panel is opened explicitly, never hijacked.
 *
 * No network calls, no listeners on page content, nothing collected.
 * Every chrome.* call is guarded.
 */
'use strict';

try {
  if (chrome.sidePanel && chrome.sidePanel.setPanelBehavior) {
    chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: false })
      .catch(function () { /* older Chrome — popup stays default anyway */ });
  }
} catch (e) { /* sidePanel API unavailable */ }

try {
  chrome.runtime.onInstalled.addListener(function () {
    try {
      chrome.contextMenus.removeAll(function () {
        void chrome.runtime.lastError;
        try {
          chrome.contextMenus.create({
            id: 'qa-capture-page',
            title: 'Capture QA report with QA Lens by SyncOps',
            contexts: ['page']
          }, function () { void chrome.runtime.lastError; });
        } catch (e) { /* contextMenus unavailable */ }
      });
    } catch (e) { /* contextMenus unavailable */ }
  });
} catch (e) { /* runtime API unavailable */ }

try {
  chrome.contextMenus.onClicked.addListener(function (info, tab) {
    if (!info || info.menuItemId !== 'qa-capture-page') return;
    if (!tab || typeof tab.id !== 'number') return;
    try {
      if (chrome.sidePanel && chrome.sidePanel.open) {
        var p = chrome.sidePanel.open({ tabId: tab.id });
        if (p && typeof p.catch === 'function') p.catch(function () { /* ignore */ });
      }
    } catch (e) { /* sidePanel API unavailable */ }
  });
} catch (e) { /* contextMenus API unavailable */ }
