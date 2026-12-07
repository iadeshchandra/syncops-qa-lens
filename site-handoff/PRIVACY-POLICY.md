# Privacy Policy — QA Lens by SyncOps

Last updated: 7 December 2026

QA Lens by SyncOps is a Chrome extension built by SyncOps Studio. It
makes a client-ready QA report of the page you are viewing: a full-page
screenshot you can pin comments on, plus the page's technical snapshot
(console entries, failed requests, tags and pixels, SEO basics, and
Core Web Vitals for that load). This policy explains exactly what the
extension reads, what it stores, and what it never does.

## What the extension reads

When you click "Capture this page", the extension reads the page you
are viewing — its URL, title, meta tags, headings, images, scripts,
the page globals its tracking libraries set, the entries in the page's
own Performance resource log, and its buffered Web Vitals entries —
and it captures screenshots of the page by scrolling it, so the
report can carry a full-page image.

From the moment the capture starts, a small hook in the page also
notes console errors and warnings, uncaught errors, and failed network
requests the page itself makes, so they can be attached to the report.
The hook only observes; it changes nothing about how the page behaves,
and it sees nothing from before it was installed.

All of this reading happens **locally, in your browser, at the moment
you ask for it**. The extension reads no page you have not asked it to
capture, and it makes no network requests of its own — none.

## What the extension stores — on your device only

- **Your reports.** Captured reports (screenshot, snapshot and your
  pinned comments) are kept in your browser's local extension storage
  (`chrome.storage.local`) so you can reopen them from the workspace.
  At most 10 reports are kept; the oldest is dropped when the cap is
  reached. You can delete any report at any time from the side panel.
- **Nothing else.** There is no account, no sign-in, and no settings
  stored by this extension in v1.0.0.

## What the extension never does

- It **transmits nothing to any server**. The extension has no server,
  makes no network calls, and contains no analytics or tracking of its
  own.
- It **never sells** user data, and never shares it with any third
  party — there is no transfer of any kind.
- It never uses data for purposes unrelated to making the report you
  asked for, and never for creditworthiness or lending purposes.
- It never browses or records your browsing history — the only URL it
  reads is the page you ask it to capture, and that URL is part of
  that report. It never reads your identity, your cookies, or your
  passwords.

## Contact

SyncOps Studio — https://syncopsstudio.web.app

---

## Limited Use statement (for the Chrome Web Store dashboard)

QA Lens by SyncOps reads and screenshots the page the user asks it to
capture, locally in the user's browser, and transmits nothing to any
server. Reports are stored only in the user's local browser storage.
User data is not sold, not shared with any third party, not used for
purposes unrelated to the extension's single purpose (making a QA
report of the page the user is viewing), and not used to determine
creditworthiness or for lending purposes.
