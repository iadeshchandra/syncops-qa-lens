# QA Lens — Chrome Web Store listing pack (v1.0.0, submission-ready draft)

Prepared for the owner's store submission. **Not submitted.** Publishing
needs the owner's one-time Chrome Web Store developer registration on
his own Google account (one registration covers all SyncOps extensions)
— that step is his, and nothing in this pack has been uploaded anywhere.

## 1. Title (dashboard "Title" field)

> **QA Lens — Client QA Report Pack**

## 2. Summary (dashboard "Summary" field — also the manifest description)

> One click captures a full-page screenshot you can pin comments on, with console, requests, tags and vitals attached — all local.

(128 of 132 characters.)

## 3. Detailed description (dashboard "Description" field)

> One click turns the page you are looking at into a QA report a client can actually read.
>
> QA Lens by SyncOps does one job: it captures the page you are viewing
> and attaches everything a developer needs to act on it. Click Capture
> and it takes a full-page screenshot, reads the page's technical
> snapshot, and opens one report you can pin comments on and print or
> save as a PDF. No site snippet to install. No account needed to make
> a report, and no account needed to read one.
>
> WHAT THE REPORT CARRIES
>
> The screenshot, with your pins. A stitched full-page screenshot of
> the page as you saw it. Click anywhere on it to drop a numbered pin
> and write the comment — what is wrong, what should change. The pins
> and the numbered comment list print with the report.
>
> The page facts, automatically. URL, page title, capture time,
> viewport and device pixel ratio, browser, and page size — the
> context every bug report usually forgets.
>
> Console entries. Errors and warnings the page produced, captured
> from the moment you opened QA Lens on the page, plus uncaught errors
> and unhandled promise rejections.
>
> Failed requests. Requests the browser's own resource log shows with
> an error status, plus failures observed while the report was being
> made. A request is only called failed when the browser showed a
> status — never guessed.
>
> Tags and pixels present. Google Tag Manager, GA4, Google Ads, Meta,
> TikTok and Pinterest — which are installed, which actually fired,
> duplicate installs, the dataLayer, and the Consent Mode state,
> reported exactly as seen and never judged.
>
> SEO basics. Title and its length, meta description, canonical,
> robots meta, heading outline and H1 count, and image alt coverage —
> a snapshot, not a full SEO audit.
>
> Core Web Vitals, honestly graded. LCP, CLS, INP, FCP and TTFB from
> this page load, graded only against the published web.dev
> thresholds. A metric the browser had not observed is shown as "not
> measured" — never estimated. There is no invented overall score.
>
> WHAT IT HONESTLY CANNOT DO
>
> Screenshot stitching can misalign on infinite-scroll, lazy-loading,
> fixed-element and heavy single-page-app pages. When stitching cannot
> complete, the report carries a viewport screenshot and says so on
> its face, including which capture mode was used. Console capture
> covers the period from when you opened QA Lens on the page; earlier
> console history cannot be recovered and is never reconstructed.
> Server-side tracking, server logs and the inside of cross-origin
> iframes cannot be seen from a page, and the report does not pretend
> to see them. Pages Chrome forbids extensions on cannot be captured.
>
> PRIVATE BY DESIGN
>
> Everything runs locally in your browser. The extension makes no
> network calls and has no server. Reports — screenshot, snapshot and
> your pins — are stored only in your browser's local storage (up to
> 10, oldest dropped first) and can be deleted at any time. Nothing
> about your browsing is collected or sent anywhere.
>
> Every report carries a quiet line at the end: if you want the
> tracking behind a page verified and fixed by a person, SyncOps
> Studio offers a separate paid Deep Test service on its website. The
> extension is complete and fully functional without it. There are no
> referral codes and no affiliate links anywhere in this extension.

## 4. Category / language

- Category: Developer Tools (fallback: Productivity).
- Language: English.

## 5. Permissions justification (dashboard "Privacy practices")

- **activeTab** — capture and read only the tab the user clicked on,
  only when they click.
- **scripting** — inject the snapshot collector and console hook into
  that tab, on click only.
- **storage** — keep the user's reports (screenshot, snapshot, pins)
  in local browser storage so they can reopen them. Nothing leaves
  the device.
- **sidePanel** — the workspace panel with the capture button and the
  local report history.
- **contextMenus** — the right-click entry "Capture QA report with
  QA Lens by SyncOps", which opens the workspace.
- **Optional host permissions (http/https)** — requested only so the
  capture can run on the site the user is viewing when they click;
  there is no standing host access and no background reading.

## 6. Screenshots to capture at submission (owner-hand)

1. The popup on a real page, before capture.
2. A report page: stitched screenshot with two pins and the comment list.
3. The report's vitals + tags sections.
4. The side-panel workspace with history.
5. The printed/PDF view of a report.
