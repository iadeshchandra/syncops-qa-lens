# QA Lens — Seed Record: Integrator Notes

**Companion to:** `qa-lens-seed-record.json` (same folder)
**For:** SyncOps Studio chat (site owner / integrator) — pour the JSON straight into the
console's `extensions` record for QA Lens. **Content + data only — not a site push,
not a console write.**
**Sources (no copy was invented for the seed):** `store/STORE-LISTING.md` (store mirror,
v1.0.0), `store/PRIVACY-POLICY.md` (privacy text, 2026-12-07),
`QA-LENS-FEATURE-PLAN-2026-12-07.md` (position, fenced V1 scope, honest limits),
`manifest.json` (name, version 1.0.0, description 128 chars, permissions),
`features.js` (13-feature registry, shipped labels). Modelled on SEO Lens
`site-handoff/SEED-RECORD-NOTES.md`.

---

## 0. ⚠ Hold — read before pouring anything in

The seed's `distribution.zip_url` is **null** and `distribution.github_repo_url` is
marked PENDING: the GitHub repo `syncops-qa-lens` and the v1.0.0 release are **not live
yet** — the push waits on the owner's approval. The local ZIP is built and test-green
(115/115): `syncops-qa-lens-v1.0.0.zip`, 35,537 B, sha256
`1bbb621a999250b56ec4b590e674e852a71f5fadea394cd232f8adaa8e4dfcbe`.

**Do not publish the page's download button until the release ships.** The console
record itself can be poured now (it is data, and its `handoff.audit_hold` says so),
but the page must not serve a download until `zip_url` holds the verified live asset
URL. When the release ships, follow §2: one console save sets `zip_url` (and confirms
`current_version` + changelog), and only then does the download button go live.

## 1. How the seed maps to the record blocks (+ mirror + features)

| Seed block | Console block | What it holds |
|---|---|---|
| `identity` | Identity | slug, name, tagline, short description (manifest, 128 chars), store title, icon ref, version, browsers, price label, category. The hub card and page hero read from here. |
| `visibility` | Visibility | The owner's own controls: `visible` (bool), `archived` (bool), `order` (number), plus `featured`. Nothing else in the record should duplicate these — hide/archive/reorder touches this block only. Order 3: Pixel Lens is order 1, SEO Lens order 2. |
| `distribution` | Distribution | The install switch and its state: `store_status` (`pre-store` / `in-review` / `live`), `store_url`, `current_version`, `zip_url`, `github_repo_url`, download label, store chip text — **and the `changelog` array (see §3)**. The four HQ switch fields live here and nowhere else; hub, page and feeds all read them from here. |
| `features` | `ext_features` seed | The 13-feature registry from `features.js`, with the shipped labels. 11 `shipped`, 2 `future` (branded_reports, hosted_links — planning only, never promised on the page). Fail-open, enforcement OFF. |
| `pageContent` | Page content | Everything the single page at `/extensions/qa-lens` renders, in HQ's section order: hero, 5 install steps, 3 use steps, update note, remove line, 7 troubleshooting entries, honesty (limits + privacy), order door, and the 6-entry screenshots array. |
| `seo` | SEO | Title, meta description, canonical (`/extensions/qa-lens`), JSON-LD derivation notes, and the 6-question FAQ (mirror into `FAQPage` JSON-LD with identical wording if the FAQ renders). |
| `storeListingMirror` | Store-listing mirror (6th block) | A field-for-field mirror of `store/STORE-LISTING.md`: listing name, short + long description, category (+ fallback), audience, single-purpose statement, privacy declarations, and per-permission justifications. Its one job is drift control — the console record and the eventual Chrome Web Store submission are edited from the same text. If the store listing copy ever changes, change it here and in `STORE-LISTING.md` in the same sitting. |
| `handoff` | (meta, not a console block) | Provenance + the hold. Do not pour this block into the console record; it is for the integrator reading the file. |

Field-name note: the seed uses snake_case for the four console switch fields
(`store_status`, `store_url`, `current_version`, `zip_url`) exactly as HQ named them;
the integrator maps the rest onto the console schema as built. These four are the
source of truth for install state — one edit flips every surface (page, hub card,
`services.json`, `llms.txt`).

## 2. The version-publish flow (how a new version ships)

1. **Extension chat ships the release** (QA Lens chat's side): build → test battery
   green → GitHub Release for the new version, with the canonical ZIP
   (`manifest.json` at the ZIP root) as the release asset. The GitHub Release and the
   website download are always the **same file**.
2. **One console save** (owner, or a prepared brief item): in the Extensions tab,
   update `distribution` in a single save — `current_version` → the new version,
   `zip_url` → the **verified live** Release asset URL (copied verbatim, never
   constructed), and append one `changelog` entry (`{version, date, title, notes}`).
   Also bump `identity.version` in the same save so hero/hub/JSON-LD agree.
   **First application of this flow is v1.0.0 itself:** the save that fills `zip_url`
   from the live v1.0.0 asset is what lifts the hold in §0.
3. **Nothing else changes.** No page edit, no code push for the version itself:
   hero, install, update section, hub card, JSON-LD (`softwareVersion`,
   `downloadUrl`) and the feeds all derive from these fields. While `zip_url` is
   null, JSON-LD omits `downloadUrl` entirely.
4. The store flip is the same shape, later: when the Web Store listing is approved,
   one save sets `store_status: "live"` + `store_url` — the page then leads with
   Add to Chrome and demotes the ZIP to the secondary "beta / direct" route.
   While `store_status` is not `live`, the words "Add to Chrome" appear nowhere,
   and the store route shows the non-clickable chip from
   `distribution.store_chip_text`.

## 3. Changelog proposal — it lives in `distribution`

**Decision: `changelog: [{version, date, title, notes}]` sits inside `distribution`,**
seeded with one entry for 1.0.0 (its `date` is the release date, 2026-12-07).

Why distribution and not identity:

- **A version publish is a distribution event.** The changelog entry is written in
  the exact same console save as `current_version` and `zip_url` (§2) — keeping all
  three in one block means the publish is one block, one save, no cross-block
  hunting, and no way to bump the version and forget the entry.
- **Identity should stay slow-moving.** Name, slug, icon and category change almost
  never; a per-release append-only log would turn the identity block into the
  most-edited block in the record for no benefit.
- **Consumers line up:** the Update section, the updates-list email and the release
  notes all read distribution state; the changelog travels with the fields it
  explains.

## 4. Null-pending fields — who fills them, and when

| Field | Value today | Filled by | When |
|---|---|---|---|
| `distribution.zip_url` | `null` (+ `zip_url_note`) | Integrator, from the QA Lens chat's verified release | When the v1.0.0 GitHub Release is live (push pending owner approval): copy the asset URL **verbatim** from the verified live release — never construct it. Local ZIP for reference: `syncops-qa-lens-v1.0.0.zip`, 35,537 B, sha256 `1bbb621a999250b56ec4b590e674e852a71f5fadea394cd232f8adaa8e4dfcbe`. The download button must not ship before this is filled. In the same save, clear the PENDING wording in `github_repo_url_note` once the repo is confirmed public. |
| `distribution.store_url` | `null` (+ `store_url_note`) | Owner / integrator | Only when the Chrome Web Store listing is actually public — in the same save that flips `store_status` to `"live"`. Owner-hand gates before it: his in-Chrome load test, his one-time developer registration (one registration covers all SyncOps extensions), submission and Google's review. |
| `pageContent.screenshots[*]` (6 entries) | All present as metadata; every entry `status: "pending-owner-chrome-capture"`, no image URLs | Owner's Chrome → integrator uploads | After the owner's load test: real captures only (WebP for the page, PNG masters kept for the store). Sections ship **without** any shot that doesn't exist yet — no placeholders, no fabricated images. Flip each entry's status as its real capture lands. |

Everything else in the seed is final copy, traceable to the sources named above.
Three things are deliberately **not** in the record: ratings/review/install counts
(none exist — never invent them, including in JSON-LD), any live store URL while
`store_status` is `pre-store`, and any download URL while the release is not yet live
(`zip_url` stays null rather than guessed).

*End of notes.*
