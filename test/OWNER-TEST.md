# QA Lens v1.0.0 — Owner test sheet

For the owner, in his own Chrome. Nothing here needs a terminal.

## 1. Load the extension (2 minutes)

1. Open Chrome → `chrome://extensions` → turn on **Developer mode**
   (top right).
2. Click **Load unpacked** and choose the `syncops-qa-lens` folder
   (the one with `manifest.json` at its root).
3. Pin QA Lens to the toolbar if it is not already there.

## 2. Capture a real page (3 minutes)

1. Open a real site with a long page (a blog post or a shop page).
2. Click the QA Lens icon → **Capture this page**.
3. Expect: the status counts through the capture sections, then the
   report opens in a new tab with a full-page screenshot.
4. Check the screenshot: does the whole page appear, top to bottom?
   Note any place where the stitching misaligns (sticky headers and
   lazy-loading images are the known hard cases — the report should
   still be usable, and the limits section should be honest).

## 3. Pin a comment (2 minutes)

1. In the report, click the screenshot where a problem is.
2. Expect: a numbered green pin appears, and a matching numbered
   comment box appears in the list below, ready to type in.
3. Write a comment. Click a second spot — pin 2 should appear.
4. Delete pin 1 — the remaining pin should renumber.
5. Close the report tab, then reopen the report from the side panel
   history (step 5) — your pins should still be there.

## 4. Print to PDF (2 minutes)

1. In the report, click **Print / save as PDF**.
2. In the print dialog, choose "Save as PDF".
3. Check the PDF: screenshot + pins visible, pinned comments listed,
   vitals / tags / console sections present, and the limits section
   ("What this report can and cannot see") on the page.
4. Also try **Copy as plain text** — paste it into a note and check it
   reads like a report a client would understand.

## 5. Side panel + history (2 minutes)

1. Right-click any page → **Capture QA report with QA Lens by SyncOps**.
2. Expect: the side panel opens. Capture from there too.
3. Expect: both reports listed under "Reports on this device", newest
   first, with Open and Delete working.
4. Capture a `chrome://` page (e.g. `chrome://extensions`) — expect a
   plain message that Chrome does not allow capturing it, not a crash.

## 6. Honest limits checklist

- [ ] A metric the page had not produced shows as **Not measured**,
      never as a made-up number.
- [ ] There is **no overall score** anywhere — no 0–100, no percentage
      grade.
- [ ] The console section only claims the window from when QA Lens
      was opened on the page.
- [ ] If a capture falls back to viewport-only, the report **says so**
      on its face.
- [ ] The footer line about the Deep Test is present, quiet, and the
      report is complete without it.

## 7. What to tell Muse

- Anything that looks wrong, fake, or confusing — exact words from
  the screen, plus the page you captured.
- A screenshot of any stitching misalignment.
- If everything looks right: "QA Lens V1 looks good" — repo, release
  ZIP and the store listing are the next steps after this test.

## What the automated tests already proved

- Manifest: MV3, v1.0.0, exactly the 5 permissions, real PNG icons.
- Features: fail-open — everything free with no console config.
- Capture-plan maths: gap-free tile coverage, clamped last tile,
  truncation flagged at the cap.
- The analyser against two fixture pages: a healthy page (vitals
  pass, tags firing, nothing flagged) and a broken page (LCP and CLS
  fail, failed 404/500 requests listed, console errors counted,
  duplicate GTM flagged, missing description flagged, two H1s flagged,
  missing alt flagged, unmeasured INP reported as not measured).
- The text report: honesty block + footer line present, no score.
- Secret/honesty greps: no keys, no network calls in any shipped file,
  no eval, no accuracy percentage, no fake score.

What the tests do NOT prove: the real Chrome permission prompt,
content-script injection, and real screenshot stitching — that is
what this sheet is for.
