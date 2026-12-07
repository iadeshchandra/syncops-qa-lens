# QA Lens — Page Content Pack for `/extensions/qa-lens`

**Handoff pack for the SyncOps chat — prepared only, NOT applied.** Pour into the
console's `extensions` record for `qa-lens` (see `qa-lens-seed-record.json` in this
folder) and build `/extensions/qa-lens` from it. Nothing here has been pushed,
uploaded or applied anywhere.

**⚠ Hold (read first):** the GitHub repo and the v1.0.0 release are **not live yet** —
the push waits on the owner's approval. The local ZIP is built and test-green
(115/115): `syncops-qa-lens-v1.0.0.zip`, 35,537 B, sha256
`1bbb621a999250b56ec4b590e674e852a71f5fadea394cd232f8adaa8e4dfcbe`. In the seed,
`distribution.zip_url` is **null** and `distribution.github_repo_url` is marked
PENDING. **Do not publish this page's download button until the release ships** —
when it does, fill `zip_url` verbatim from the verified live asset in one console
save (see `SEED-RECORD-NOTES.md` §2/§4).

**Sources (no copy invented):** `store/STORE-LISTING.md` (v1.0.0),
`store/PRIVACY-POLICY.md` (2026-12-07), `QA-LENS-FEATURE-PLAN-2026-12-07.md`,
`manifest.json`, `features.js`. Every claim below is traceable to shipped code.

---

## 0. Page facts

- **Canonical:** `/extensions/qa-lens`
- **SEO title:** QA Lens — Client QA Report Pack | SyncOps Studio
- **Meta description:** Free Chrome extension: one click makes a client-ready QA
  report — pinned screenshot, console, failed requests, tags, SEO basics & vitals.
  Nothing sent.
- **Hub position:** third extension in the hub (Pixel Lens first, SEO Lens second).
  Order 3, not featured.
- **Price:** Free. No account, no sign-up, no feature locked behind a payment.
- **Icon:** `icons/icon128.png` — Lens family, deep navy + emerald, QA motif.
  Reuse as the page's product icon and the hub card icon.

## 1. Hero

**Headline:** One click turns the page you're looking at into a QA report a client can actually read.

**Subline:** QA Lens captures the page you are viewing, in your own browser: a
full-page screenshot you can pin numbered comments on, auto-attached with the page
facts, console errors and warnings, failed requests, the tags and pixels present,
SEO basics, and Core Web Vitals for that load — graded only against the published
thresholds, never an invented score. Print it or save it as a PDF and send it. No
site snippet to install, and no account needed to read the report.

**Coverage summary (one line under the hero):** One capture, one page: screenshot
(full-page stitched, viewport fallback stated on the report) · pins (numbered
comments on the screenshot, printed with the report) · page facts (URL, title, time,
viewport, browser, page size) · console (errors and warnings from capture onward) ·
failed requests (browser resource log, status shown or not-checked) · tags & pixels
(GTM, GA4, Google Ads, Meta, TikTok, Pinterest, duplicates, dataLayer, consent) ·
SEO basics (title, description, canonical, headings, alt coverage) · Core Web Vitals
(this load only, published thresholds, no score). Free · Chrome · No account to make
a report, no account to read one, nothing sent.

## 2. Install

**While `store_status` is `pre-store`:** the page leads with the direct-download route
below. The words "Add to Chrome" appear nowhere until the Store listing is live.
When it flips to `live`, the store button leads and the ZIP demotes to the secondary
"direct download" route.

### 2.1 Direct download (the only route today — button stays unpublished until `zip_url` is filled, see the hold above)

**Button:** Download the extension (.zip) → `distribution.zip_url`
**Chip under the button (non-clickable):** Store listing in preparation

**Steps:**

1. **Download the ZIP and unzip it.** You get one folder. Keep it somewhere it can
   stay — Chrome loads the extension from this folder, so don't delete or move it
   afterwards. *(Screenshot I-1)*
2. **Open chrome://extensions.** Type or paste chrome://extensions into Chrome's
   address bar and press Enter. *(Screenshot I-2)*
3. **Turn on Developer mode (top-right).** Use the Developer mode toggle at the top
   right of that page. *(Screenshot I-3)*
4. **Click "Load unpacked" and select the folder that contains manifest.json.** The
   Load unpacked button appears once Developer mode is on. In the folder picker,
   select the unzipped folder — the one that contains manifest.json. *(Screenshot I-4)*
5. **Pin the icon.** Click the puzzle-piece icon on Chrome's toolbar, then the pin
   next to QA Lens, so it's always one click away. *(Screenshot I-5)*

## 3. How to use it

1. **Open any page.** A client's site, a staging page, a launch candidate — any page
   you are reviewing.
2. **Capture it.** Click the QA Lens icon (or the right-click entry "Capture QA
   report with QA Lens") and click Capture. QA Lens scrolls and stitches a full-page
   screenshot, reads the technical snapshot, and opens the report.
3. **Pin comments & share the report.** Click anywhere on the screenshot to drop a
   numbered pin and write what is wrong or what should change. Then print the report
   or save it as a PDF and send it — the pins, the comment list and the whole
   snapshot travel with it. No account needed to make it, and no account needed to
   read it.

## 4. Updates

How updates reach you depends on how you installed. From the Chrome Web Store:
nothing to do — Chrome updates the extension automatically. From the direct download:
direct installs don't auto-update. When a new version is released, updating takes a
minute: (1) download the new ZIP (the button in the Install section always serves the
current version) and unzip it; (2) open chrome://extensions and remove the old install
— click Remove on the QA Lens card (your saved reports are removed with it, so export
any report you need first); (3) click Load unpacked and select the new folder — the
one that contains manifest.json.

**To remove QA Lens:** open chrome://extensions, find QA Lens, and click Remove.
Your reports live only in the extension's local storage, so removing the extension
removes them too — nothing was ever sent anywhere, so there is nothing elsewhere to
clean up.

## 5. Troubleshooting

| Problem | Fix |
|---|---|
| "This page cannot be captured" | Some pages can't be captured at all: Chrome's own pages (chrome://…), the Chrome Web Store, and file:// pages without access. Open a normal website (http/https) and try again. |
| The screenshot is viewport-only, not full-page | Stitching couldn't complete on this page — infinite scroll, lazy loading, fixed elements and heavy single-page apps can defeat it. The report says so on its face and carries a viewport screenshot instead, labelled with the capture mode used. Scroll the page fully once so lazy content loads, then capture again. |
| The console section shows nothing from before I opened QA Lens | Console capture starts the moment you open QA Lens on the page — it cannot recover console history from before that, and it never reconstructs it. If you need the errors from page load, reload the page with QA Lens open, reproduce the problem, then capture. |
| A very tall page looks scaled down or cut off | Very tall pages are scaled to fit the browser's canvas limit, and beyond the tile cap the capture is truncated — the report states which happened. Capture the page in sections (top, then scroll and capture again) if you need full resolution throughout. |
| The folder won't select — or Chrome says the folder is invalid | You picked the wrong folder. Load unpacked needs the folder that contains manifest.json — not the .zip file itself, and not a folder one level above or below it. Unzip the download first, open the unzipped folder, and check you can see manifest.json inside it; then select that folder. |
| Chrome shows a Developer-mode extension warning when it starts | That's normal for direct installs. Chrome reminds you that an extension loaded through Developer mode is installed — it is not an error, and nothing is wrong with the extension. You can dismiss it. The Chrome Web Store version doesn't show this warning. |
| There is no Developer mode toggle | You're not on desktop Chrome. The toggle exists only in Chrome on a computer — it isn't there on a phone or tablet, and on a managed work computer your IT admin may have switched Developer mode off entirely. Use a personal computer, or — once its listing is live — install from the Chrome Web Store instead, which needs no Developer mode. |

## 6. Honesty — what it can and cannot see

**Limits:**

- Screenshot stitching can misalign on infinite-scroll, lazy-loading, fixed/sticky-element
  and heavy single-page-app pages. The report states which capture mode was used
  (full-page stitched or viewport); when stitching cannot complete, it carries a
  viewport screenshot and says so on its face.
- Console capture covers the period from injection onward — from the moment you open
  QA Lens on the page. Earlier console history cannot be recovered and is never
  reconstructed.
- A request is only called failed when the browser exposes a status for it. Where the
  status is not exposed, the entry is listed as not-checked, never guessed.
- Core Web Vitals are this load, this device, this network — a snapshot of one page
  load, not lab data and not field data. A vital the browser had not observed is shown
  as not measured, never estimated. There is no overall score.
- Pages Chrome forbids extensions on (chrome:// pages, the Chrome Web Store, file://
  pages without access) cannot be captured — the extension says so plainly instead of
  failing silently.
- Server-side tracking, server logs and the inside of cross-origin iframes cannot be
  seen from a page, and the report does not pretend to see them.

**Privacy:**

- Everything runs locally in your browser, only when you click Capture. The extension
  makes no network calls and has no server — nothing is transmitted, ever.
- Reports (screenshot, snapshot and your pins) are stored only in your browser's local
  extension storage — at most 10, oldest dropped first — and you can delete any report
  at any time from the side panel.
- The extension reads no page you have not asked it to capture, and never browses or
  records your browsing history — the only URL it reads is the page you ask it to capture.

Full text: `/privacy/qa-lens` (see `PRIVACY-POLICY.md` in this folder).

## 7. Deep Test door

**Headline:** Want the tracking behind this page verified properly?

**Body:** QA Lens shows you the page and its browser-side tracking, honestly and for
free. Whether that tracking is actually right — events, consent, deduplication, the
server-side half no browser can see — is a verification job: checked inside each
platform's own test tools, as a structured audit, with the findings in writing. That
is the Deep Test.

**CTA:** Get the tracking behind this page verified → Deep Test — `/services/deep-test`

**Price note:** Deep Test from $490 (Essentials $490 / Full $1,490 / Fix & Verify $2,900).

## 8. FAQ (mirror into `FAQPage` JSON-LD with identical wording if the FAQ renders)

1. **Is QA Lens free?** — Yes. It is a free extension from SyncOps Studio, with no
   account and no sign-up, and no feature locked behind a payment.
2. **Does the person I send a report to need an account to read it?** — No. A report
   is a printable page you save as a PDF (or copy as text) — whoever receives the file
   can read it with no account, no extension and no sign-in. Hosted share links are a
   future continuity feature, not part of v1.
3. **What does a QA Lens report capture?** — A stitched full-page screenshot
   (viewport-only if stitching can't complete — the report says which), your numbered
   pin comments, the page facts (URL, title, time, viewport, browser, page size),
   console errors and warnings from the moment you opened it on the page, failed
   requests from the browser's own resource log, the tags and pixels present (GTM,
   GA4, Google Ads, Meta, TikTok, Pinterest), SEO basics, and Core Web Vitals for that
   load graded against the published thresholds.
4. **What can't it see?** — Server-side tracking, server logs and the inside of
   cross-origin iframes — none of that is visible from a page. Stitching can misalign
   on infinite-scroll and heavy app-like pages, console history from before you opened
   QA Lens can't be recovered, and vitals are one load on your device and network, not
   a lab score. Every report prints its limits on its face.
5. **Where do my reports live?** — Only in your browser. Reports are kept in the
   extension's local storage on your device — at most 10, oldest dropped first — and
   nothing is transmitted to any server. Delete any report from the side panel, or
   remove the extension and they are gone.
6. **How is this different from a bug tracker like BugHerd or Jam?** — Bug trackers
   manage a backlog — boards, assignees, integrations, seats. QA Lens makes one thing:
   the report itself, a client-ready artefact that travels to the client and carries
   the evidence a developer needs to act. There are no boards, no team accounts and
   no integrations in v1, by design.

## 9. JSON-LD derivation notes

SoftwareApplication JSON-LD derived from the console record at build time:
operatingSystem "Chrome", applicationCategory "DeveloperApplication",
softwareVersion read from `distribution.current_version` (never hard-coded),
downloadUrl = `distribution.zip_url` (**omit the field entirely while `zip_url` is
null** — never emit a null or constructed URL), url = the canonical,
offers.price "0" / priceCurrency "USD" (it is free — a fact). No aggregateRating,
no review, no interactionCount or any invented ratings/numbers — none exist. While
`distribution.store_status` is not 'live', no store URL appears anywhere in the
JSON-LD — there is none; when it flips to 'live', `store_url` may be added as the
install URL per current schema guidance at that time. BreadcrumbList: Home →
Extensions → QA Lens.

## 10. Screenshots (all pending the owner's Chrome sitting)

Sections ship **without** any shot that doesn't exist yet — no placeholders, no
fabricated images. Flip each entry's status as its real capture lands.

| Ref | Filename | Subject | Status |
|---|---|---|---|
| H-1 | qa-lens-hero-capture.webp | Hero capture — the popup on a real page, before capture | pending-owner-chrome-capture |
| H-2 | qa-lens-hero-pinned-comments.webp | Pinned comments on the screenshot, with the numbered comment list | pending-owner-chrome-capture |
| U-1 | qa-lens-use-tech-snapshot-vitals.webp | Technical snapshot + Core Web Vitals sections of a report | pending-owner-chrome-capture |
| U-2 | qa-lens-use-console-failed-requests.webp | Console + failed requests sections of a report | pending-owner-chrome-capture |
| U-3 | qa-lens-use-printable-report.webp | Printable report — saved as PDF | pending-owner-chrome-capture |
| U-4 | qa-lens-use-side-panel-history.webp | Side-panel workspace with local report history | pending-owner-chrome-capture |

Screenshot rules (from `store/STORE-LISTING.md` §6): taken from the owner's Chrome
with the submitted build loaded; sample/fixture data wherever a real client's data
would otherwise show; no real client data on screen.

## 11. What the page must NOT say

- It must not show a score of any kind — no QA score, no health percentage, no
  Lighthouse number. QA Lens has none, by design.
- It must not claim hosted share links exist in v1 — sharing a v1 report means
  sending the printed/PDF or copied file. Hosted links are a `future` registry
  feature, not a shipped one.
- It must not promise the other future continuity feature (branded reports) either —
  both `future` entries are in the console feature registry for planning only.
- It must not show a rating, review count, install count or accuracy percentage —
  none exist.
- It must not say "Add to Chrome" while `store_status` is not `live`.
- It must not position QA Lens as a bug tracker, issue tracker or project tool —
  no boards, assignees, integrations or team accounts exist in v1. It makes the
  report; it does not manage a backlog.
- It must not present the local ZIP as a working download until the release ships
  and `zip_url` is filled from the verified live asset (see the hold at the top).
