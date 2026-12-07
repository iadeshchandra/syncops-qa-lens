# QA Lens by SyncOps — Chrome extension (v1.0.0)

**Client QA reports in one click.** QA Lens captures the page you are
viewing as a full-page screenshot you can pin comments on, and
auto-attaches everything a developer needs to act: URL, viewport and
browser, console errors and warnings, failed requests, tags and pixels
present, SEO basics, and Core Web Vitals for that load — exported as
one report you can print / save as PDF, copy as text, or keep in the
local history. No site snippet installed, and no account needed to
make or read a report.

There is **no score** here: no 0–100 number, no health percentage, no
Lighthouse figure. Vitals are graded only against the published
web.dev thresholds, and anything not observed is reported as not
measured or not checked — never guessed.

## Status

**Pushed to GitHub; v1.0.0 released 2026-12-07 —
https://github.com/iadeshchandra/syncops-qa-lens/releases/tag/v1.0.0
(ZIP 35,537 B, verified via the GitHub API). NOT submitted to the
Chrome Web Store yet.** The public repo is
https://github.com/iadeshchandra/syncops-qa-lens (source on main at
commit 3db94de6; the four PNG icons travel inside the release ZIP).
Store submission is an owner-hand step — see
`QA-LENS-FEATURE-PLAN-2026-12-07.md` and `test/OWNER-TEST.md`.

## What V1 does

- **Full-page capture:** `captureVisibleTab` + scroll-and-stitch on a
  canvas, planned by `capture.js` (tile cap 12). Viewport-only capture
  is the honest fallback when stitching cannot complete — the report
  states which mode was used.
- **Pin comments:** click the screenshot in the report to drop a
  numbered pin, write/edit/delete comments; pins print with the report.
- **Technical snapshot:** URL, title, capture time, viewport + device
  pixel ratio, user agent, page dimensions.
- **Console capture:** errors/warnings from an injected page hook,
  from injection onward, plus `window.onerror` / unhandled rejections.
  Pre-injection history is labelled not captured, never invented.
- **Failed requests:** Performance resource-log entries with an
  exposed status of 400+, plus failures the hook observes. Unexposed
  statuses are not-checked, never guessed.
- **Tags / pixels:** GTM, GA4, Google Ads, Meta, TikTok, Pinterest,
  dataLayer, Consent Mode state (reported, never judged) — the Pixel /
  SEO Lens detection patterns. Presence/fired only; no event-parameter
  values are kept.
- **SEO basics:** title + length, meta description + length,
  canonical, robots meta, H1 count + heading outline, image alt
  coverage. A snapshot, not a full SEO audit (that is SEO Lens).
- **Core Web Vitals:** LCP, CLS, INP, FCP, TTFB from the page's own
  buffered Performance entries, graded against web.dev thresholds.
- **Local history:** reports in `chrome.storage.local`, max 10,
  reopen/delete in the side panel. Nothing leaves the browser.
- **Surfaces:** popup (quick capture), side panel (workspace +
  history), right-click entry "Capture QA report with QA Lens".

## Deliberately NOT in V1

No hosted share links, no backend, no accounts, no team boards, no
bug-tracker integrations, no video recording, no server-side anything,
and no fake scores. Paid continuity (branded reports, hosted links,
re-check diff) comes later via the existing SyncOps console licensing
system; `features.js` is the same fail-open registry contract as
Pixel Lens / SEO Lens and enforcement is OFF.

## How it works

- `collector.js` is injected into the page's MAIN world on click. It
  installs the console hook (`qaLensInstallHook`) and returns a plain
  JSON snapshot (`collectQaSnapshot`). It makes **no network requests
  of its own** — failed requests come from the page's own resource log
  and from failures the hook observes in the page's own calls.
- `capture.js` is the pure stitching maths (tile plan, clamping,
  coverage) — Node-testable.
- `capture-ui.js` is the browser glue shared by popup and panel:
  snapshot first, then scroll + `captureVisibleTab` with a settle
  pause between captures (quota guard), stitch on canvas, save.
- `snapshot.js` is the pure analyser: snapshot → report model
  (checks, vitals, tags, SEO, failed requests, limits).
- `format.js` renders the model + pins as a plain-text report with
  the honesty block and the Deep Test footer line.
- `report.html` / `report.js` is the report viewer/editor: screenshot
  + pins, all sections, print/PDF, copy-as-text, screenshot download.

## Permissions

Exactly five, same as the sibling Lens extensions: `activeTab`,
`scripting`, `storage`, `sidePanel`, `contextMenus`, plus optional
http/https host permissions. No standing host access.

## Tests

```
node test/run-checks.mjs
```

Manifest exactness, the features.js fail-open battery, capture-plan
maths, the analyser against two fixture pages (healthy / broken), the
text report, and honesty/secret greps over all shipped code. The
fixtures' embedded JSON blocks are **simulated runtime data** standing
in for what the collector would observe — labelled as such in the
fixtures themselves.

What the tests do NOT prove: loading in a real Chrome, the permission
prompt, real `captureVisibleTab` stitching — that is owner-hand, see
`test/OWNER-TEST.md`.

## Icons

`python3 icons/generate-icons.py` (Pillow) — deep navy rounded square,
emerald capture-frame corners with a check, the Lens family colours.
