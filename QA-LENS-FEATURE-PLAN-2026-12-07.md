# QA Lens — Feature Plan (COMMISSIONED, build #1)
**Date commissioned:** 2026-12-07, owner pick in main chat (from extension-market deep research, idea #1).
**Status:** COMMISSIONED. This chat owns the extension: code, repo, ZIP, page content. The SyncOps chat owns site integration only.
**Source research:** `~/workspace/research_notes/chrome-extension-market-demand-ideas-20261207-1516/report.md` (idea #1, Client QA Report Pack).

## Final name — settled here
**QA Lens** — store title: **QA Lens — Client QA Report Pack**.
Follows the Lens family (Pixel Lens, SEO Lens). Short, searchable ("QA"), and it names the job, not a bug tracker. Working name confirmed as final; no rename debt like Pixel Auditor → Pixel Lens.

## Position
One click on any page → a client-ready QA report a client can actually read: a full-page screenshot you can pin comments on, auto-attached with everything a dev needs to act — in plain words.
For agencies, freelancers and QA reviewers doing client review rounds and launch checks — not a dev bug-tracking suite (that is Jam's funded depth; we do not chase it).

## Why the opening is real (research, 7 Dec 2026)
- Jam: 200K users, 4.3★ — proves capture-with-context is a real daily job.
- BugHerd: 80K users, 4.2★ (verified live 7 Dec) — $41–50/mo, **no free plan**, integrations locked to $150/mo Premium, dated UI. The gap is "free for the reporter, paid for the agency's continuity."
- GoFullPage: 11M users, ~4.9★ — capture is loved; annotation/export is its paywall pain.
- Loom: 8M users, 2.7★ — client-facing capture demand at scale, badly served.
- Nobody owns the *report itself* as the artefact that travels to the client. BugHerd/Jam monetise seats and boards; QA Lens monetises the branded, hosted, historical report.

## V1 — free core, no account, client-side only (FENCED SCOPE)
Ships in v1.0.0, all free, nothing transmitted, ever:
1. **Full-page capture** — `captureVisibleTab` + scroll-and-stitch on a canvas (GoFullPage-proven pattern). Viewport-only capture as the honest fallback when stitching cannot complete. Screenshot stored locally only.
2. **Pin comments** — click the screenshot in the report to drop a numbered pin, write the comment, edit/delete pins. Pins render on the printable report with a numbered comment list.
3. **Technical snapshot (auto-attached)** — URL, page title, capture time, viewport + device pixel ratio, user agent, page dimensions.
4. **Console capture** — errors/warnings captured by an injected page hook from injection onward, plus `window.onerror` / unhandled rejections; a "Reload & capture from the start" action in the report flow where feasible. Pre-injection errors are labelled not-captured, never invented.
5. **Failed requests** — from the page's Performance resource log: resources with `responseStatus >= 400` where the browser exposes it, plus failed fetches observed by the hook. Where status is not exposed, the entry is listed as not-checked, never guessed.
6. **Tags / pixels present** — reuse of the Pixel/SEO Lens detection patterns (GTM, GA4, Google Ads, Meta, TikTok, Pinterest, dataLayer, Consent Mode state reported, never judged). Presence/fired only, no event-parameter values kept.
7. **SEO basics** — title + length, meta description + length, canonical, robots meta, H1 count + heading outline (first levels), image alt coverage count. A snapshot, not a full SEO audit (that is SEO Lens).
8. **Core Web Vitals** — LCP, CLS, INP (where observed), FCP, TTFB from the page's own Performance entries/observers, graded only against the published web.dev thresholds (LCP ≤2.5s, CLS ≤0.1, INP ≤200ms). A vital not yet observed is "not measured", never estimated. **No invented 0–100 score.**
9. **Report export** — one report page: screenshot + pins, snapshot, console, failed requests, tags, SEO basics, vitals. Printable (browser Print → PDF), copy-as-text, download screenshot PNG. No account needed to receive or read a report (the report is a local file/printout in v1).
10. **Local history** — reports stored locally (`chrome.storage.local`), list + reopen + delete in the side panel. Nothing leaves the browser.
11. **Surfaces** — popup (quick capture), side panel (workspace + history), right-click entry "Capture QA report with QA Lens", same as the sibling Lens extensions.

## Deliberately NOT in V1
- No hosted share links, no backend, no accounts, no team boards, no Jira/Linear integrations (Jam/BugHerd depth — explicitly not chased).
- No video recording (that is the separate recorder idea).
- No server-side anything: CAPI, server logs and cross-origin iframe internals are invisible from a page and the report says so.
- No fake scores: no QA score, no health percentage, no Lighthouse number.

## Honest limits — printed on the report's face
- Stitching can misalign on infinite-scroll, lazy-loading, fixed/sticky-element and heavy SPA pages; the report states which capture mode was used (full-page stitched / viewport) and warns where stitching is known-hard.
- Console capture covers the period from injection onward unless the page was reloaded with capture armed; earlier console history cannot be recovered and is never reconstructed.
- Failed-request status depends on what the browser exposes to the page (timing-allow-origin etc.); unexposed entries are not-checked.
- Vitals are this load, this device, this network — a field snapshot, not lab data and not CrUX field data.
- Pages Chrome forbids extensions on (`chrome://`, Web Store, `file://` without access) cannot be captured; the UI says so plainly.

## Free vs paid (future — enforcement OFF at launch)
- Free: unlimited local captures, annotation, snapshot, printable/PDF + text export. The first successful use is never paywalled (the store's #1 complaint pattern).
- Paid is continuity only, via the EXISTING console licensing system (same `ext-config` pattern as Pixel/SEO Lens, feature registry fail-open, keys SHA-256 only): branded reports, hosted share links, report history beyond local, team folders, re-check diff. Research pricing: $9–15/user/mo or $49–79 one-time for freelancers. No prices or plan names in extension code.
- Every shared/printed report carries a quiet footer door: "Need the tracking behind this page verified and fixed? SyncOps Studio Deep Test — from $490." That funnel is the business point; the extension is complete without it.

## Build discipline (house pattern, same as Pixel/SEO Lens)
- MV3, vanilla JS, no build step, $0. Same 5 permissions as the siblings: `activeTab, scripting, storage, sidePanel, contextMenus` + optional http/https host permissions. No `host_permissions`, no remote code, no network calls except none at all in the free core (capture + analysis are local; detection reuses Lens patterns without fetching).
- Feature registry `features.js`: console-sovereign, fail-open, no prices/plan names — identical contract to Pixel/SEO Lens.
- Test battery with fail-first discipline: manifest, registry fail-open, snapshot analyser against fixtures, capture-plan stitching maths, format/honesty greps (no score, no network, no secrets). ALL checks green, verified from disk, before any push is proposed.
- Icons: Lens family — deep navy (#020617) + emerald (#34d399), QA motif (checklist / check-in-frame).

## Build order
1. This plan. ✅
2. Core: collector (snapshot + console hook) → snapshot analyser → capture-plan + stitching → report + annotation → popup/panel/history.
3. Test battery green + verified from disk.
4. Public GitHub repo `syncops-qa-lens` + release v1.0.0 with canonical installable ZIP (manifest at zip root), release route = browser on github.com, verified via GitHub API.
5. Content pack for the SyncOps chat: console record (five blocks + store-listing mirror) — record-driven site page, hub card, mega-menu entry; zero code for the owner.
6. Owner-hand gates stay his: in-Chrome load test, then store submission. The $5 Chrome Web Store developer registration is ONE-TIME per developer account — it covers Pixel Lens, SEO Lens and QA Lens, not $5 each.

## Standing laws
- Quality law: best user experience, nothing fake or inaccurate — a tool that cannot be honest about what it does does not ship.
- Positioning law: SyncOps sells expert services, never infrastructure.
- Privacy: client-side only in the free core; nothing transmitted, ever; privacy page content written from actual behaviour, in the pack before submission.
