/*
 * QA Lens by SyncOps — automated checks (node, no dependencies).
 *
 * What this proves, from disk:
 *   1. manifest.json: MV3, version 1.0.0, exactly the 5 permissions,
 *      description within the store limit, real PNG icons.
 *   2. features.js: fail-open — everything allowed with no config,
 *      with enforcement off, with a malformed config, and for an
 *      unknown id; enforcement on only ever gates via the console
 *      config; no prices or plan names in the file.
 *   3. capture.js: stitching maths — single tile for a short page,
 *      gap-free coverage with a clamped last tile, truncation flagged
 *      at the tile cap.
 *   4. snapshot.js against the two fixture pages: the fixtures'
 *      embedded JSON blocks are SIMULATED runtime data (labelled as
 *      such in the fixtures) standing in for what collector.js would
 *      observe; the HTML parse cross-checks title and headings.
 *   5. format.js: the text report carries the honesty block and the
 *      exact footer door line, and contains no numeric score.
 *   6. collector.js in a stubbed page (vm): hook installs, console
 *      capture works, snapshot returns without throwing.
 *   7. Secret / honesty greps over all shipped code: no network calls
 *      anywhere, no eval, no remote URLs beyond detection-string
 *      hosts and the studio's own site, no accuracy claim, no score.
 *
 * What this does NOT prove: loading the extension in a real Chrome,
 * the permission prompt, or real captureVisibleTab stitching. That is
 * owner-hand — see test/OWNER-TEST.md.
 *
 * Run: node test/run-checks.mjs   (exit code 0 = all checks passed)
 */
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
let passed = 0, failed = 0;
function check(name, cond, detail) {
  if (cond) { passed++; console.log('  PASS  ' + name); }
  else { failed++; console.log('  FAIL  ' + name + (detail ? ' — ' + detail : '')); }
}
function section(t) { console.log('\n' + t); }
function hasCheck(report, id, status) {
  return (report.checks || []).some(c => c.id === id && c.status === status);
}
function vital(report, id) {
  return (report.vitals || []).find(v => v.id === id) || {};
}

/* ---------- 1. manifest ---------- */
section('manifest.json');
const manifest = JSON.parse(readFileSync(join(root, 'manifest.json'), 'utf8'));
check('manifest_version is 3', manifest.manifest_version === 3);
check('name is "QA Lens"', manifest.name === 'QA Lens');
check('version is 1.0.0', manifest.version === '1.0.0');
check('description ≤ 132 chars (store limit)',
  typeof manifest.description === 'string' && manifest.description.length <= 132,
  'length = ' + (manifest.description || '').length);
check('permissions are exactly [activeTab, scripting, storage, sidePanel, contextMenus]',
  JSON.stringify([...(manifest.permissions || [])].sort()) ===
  JSON.stringify(['activeTab', 'contextMenus', 'scripting', 'sidePanel', 'storage']),
  JSON.stringify(manifest.permissions));
check('no host_permissions (no standing host access)', !('host_permissions' in manifest));
check('optional_host_permissions is http/https only',
  JSON.stringify(manifest.optional_host_permissions || []) ===
  JSON.stringify(['http://*/*', 'https://*/*']));
check('action.default_popup is popup.html', manifest.action && manifest.action.default_popup === 'popup.html');
check('side_panel default is panel.html', manifest.side_panel && manifest.side_panel.default_path === 'panel.html');
check('background service worker is background.js', manifest.background && manifest.background.service_worker === 'background.js');
for (const size of [16, 32, 48, 128]) {
  const p = join(root, 'icons', `icon${size}.png`);
  const ok = existsSync(p) && readFileSync(p).subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
  check(`icons/icon${size}.png exists and is a PNG`, ok);
}
for (const f of ['collector.js', 'snapshot.js', 'capture.js', 'format.js', 'features.js',
  'capture-ui.js', 'popup.js', 'panel.js', 'report.js', 'background.js',
  'popup.html', 'panel.html', 'report.html']) {
  check('shipped file exists: ' + f, existsSync(join(root, f)));
}

/* ---------- 2. features.js fail-open ---------- */
section('features.js — console-sovereign registry, fail-open');
const F = require(join(root, 'features.js'));
check('registry loads and lists 13 features', F.list().length === 13, 'count = ' + F.list().length);
check('feature ids are unique', new Set(F.list().map(f => f.id)).size === F.list().length);
check('every feature has an id and a label', F.list().every(f => f.id && f.label));
check('core V1 ids present',
  ['capture_fullpage', 'annotate_pins', 'tech_snapshot', 'console_capture', 'failed_requests',
   'tags_snapshot', 'seo_basics', 'web_vitals', 'report_export', 'side_panel', 'local_history']
    .every(id => F.list().some(f => f.id === id)));
check('future continuity ids present (branded_reports, hosted_links)',
  ['branded_reports', 'hosted_links'].every(id => F.list().some(f => f.id === id)));
check('not enforced with no config', F.isEnforced() === false);
check('has() is true for every feature with no config', F.list().every(f => F.has(f.id)));
check('has() is true for an unknown id (a typo can never lock the product)', F.has('does-not-exist') === true);
F._setConfig({ enforcement: false, plans: {}, defaultPlan: 'free' });
check('enforcement off in config -> everything allowed', F.list().every(f => F.has(f.id)) && F.isEnforced() === false);
F._setConfig({ enforcement: true }); /* malformed: no plans/defaultPlan */
check('malformed enforcing config -> fail-open', F.list().every(f => F.has(f.id)));
F._setConfig({ enforcement: true, defaultPlan: 'free', plans: { free: { features: ['capture_fullpage'] }, pro: { features: ['capture_fullpage', 'hosted_links'] } } });
check('enforcing config: default plan feature allowed', F.has('capture_fullpage') === true);
check('enforcing config: non-default feature denied without entitlement', F.has('hosted_links') === false);
F._setEntitlement({ plan: 'pro' });
check('enforcing config: entitlement plan feature allowed', F.has('hosted_links') === true);
F._reset();
check('reset returns to fail-open', F.has('hosted_links') === true && F.isEnforced() === false);
const featuresSrc = readFileSync(join(root, 'features.js'), 'utf8');
check('features.js carries no prices or plan names (no dollar amounts, no named plans)',
  !/\$\s?\d|USD|£|€|\b490\b|\b1490\b|\b2900\b/.test(featuresSrc) &&
  !/['"]free['"]|['"]pro['"]|['"]premium['"]/.test(featuresSrc));
check('features.js makes no network calls and uses no storage',
  !/fetch\s*\(|XMLHttpRequest|WebSocket|chrome\.|localStorage/.test(featuresSrc));

/* ---------- 3. capture.js stitching maths ---------- */
section('capture.js — stitching plan maths');
const Cap = require(join(root, 'capture.js'));
check('short page (500px in a 900px viewport) plans exactly one tile at 0',
  JSON.stringify(Cap.planTiles(500, 900)) === '[0]');
check('page exactly one viewport tall plans one tile',
  JSON.stringify(Cap.planTiles(900, 900)) === '[0]');
{
  const tiles = Cap.planTiles(3000, 900);
  check('3000px page: tiles are ascending and within scroll range',
    tiles.length > 1 && tiles.every((y, i) => y >= 0 && y <= 2100 && (i === 0 || y > tiles[i - 1])),
    JSON.stringify(tiles));
  check('3000px page: last tile is clamped to pageHeight - viewportHeight (2100)',
    tiles[tiles.length - 1] === 2100, 'last = ' + tiles[tiles.length - 1]);
  check('3000px page: coverage is gap-free (every pixel covered)',
    Cap.tileCoverage(tiles, 3000, 900) === 3000,
    'covered = ' + Cap.tileCoverage(tiles, 3000, 900));
}
{
  const plan = Cap.planCapture(20000, 900);
  check('very tall page: plan stops at the MAX_TILES cap',
    plan.tiles.length === Cap.MAX_TILES, 'tiles = ' + plan.tiles.length);
  check('very tall page: truncation is flagged, never silent', plan.truncated === true);
  const plan2 = Cap.planCapture(3000, 900);
  check('normal page: truncation is false', plan2.truncated === false);
}
check('tileDestY clamps past-the-end scroll to the last tile position',
  Cap.tileDestY(99999, 3000, 900) === 2100);
check('tileDestY clamps negative scroll to 0', Cap.tileDestY(-50, 3000, 900) === 0);
check('clampScroll on a short page is always 0', Cap.clampScroll(400, 500, 900) === 0);

/* ---------- 4. snapshot.js against fixtures ---------- */
section('fixture harness');
const Snap = require(join(root, 'snapshot.js'));

function parseFixture(file) {
  const html = readFileSync(join(root, 'test', file), 'utf8');
  const m = html.match(/<script type="application\/json" id="fixture-snapshot">([\s\S]*?)<\/script>/);
  if (!m) throw new Error(file + ' has no fixture-snapshot block');
  const snap = JSON.parse(m[1]);
  const titleM = html.match(/<title[^>]*>([^<]*)<\/title>/i);
  const headings = [...html.matchAll(/<h([1-6])[^>]*>([^<]*)<\/h\1>/gi)]
    .map(x => ({ level: parseInt(x[1], 10), text: x[2].trim() }));
  return { snap, htmlTitle: titleM ? titleM[1].trim() : '', htmlHeadings: headings };
}

const goodFx = parseFixture('fixture-good.html');
check('good fixture: HTML title matches the snapshot title (harness is honest)',
  goodFx.htmlTitle === goodFx.snap.title);
check('good fixture: HTML headings match the snapshot headings',
  JSON.stringify(goodFx.htmlHeadings) === JSON.stringify(goodFx.snap.headings));
const good = Snap.analyze(goodFx.snap);
section('fixture-good.html — a healthy page');
check('good page: LCP passes (1800ms ≤ 2500ms)', vital(good, 'lcp').status === 'pass', 'lcp = ' + vital(good, 'lcp').status);
check('good page: CLS passes (0.04 ≤ 0.1)', vital(good, 'cls').status === 'pass');
check('good page: INP passes (120ms ≤ 200ms)', vital(good, 'inp').status === 'pass');
check('good page: FCP and TTFB pass', vital(good, 'fcp').status === 'pass' && vital(good, 'ttfb').status === 'pass');
check('good page: no failed requests', good.failedRequests.length === 0 && hasCheck(good, 'failed-requests', 'pass'));
check('good page: console check passes (hook armed, nothing captured)', hasCheck(good, 'console', 'pass'));
check('good page: GTM passes, no duplicate flagged',
  hasCheck(good, 'gtm', 'pass') && !(good.checks || []).some(c => c.id === 'gtm-duplicate'));
check('good page: GA4 firing passes', hasCheck(good, 'ga4', 'pass'));
check('good page: title, description, H1 and alt all pass',
  hasCheck(good, 'title', 'pass') && hasCheck(good, 'meta-description', 'pass') &&
  hasCheck(good, 'h1', 'pass') && hasCheck(good, 'images-alt', 'pass'));
check('good page: consent granted is reported, not judged', hasCheck(good, 'consent', 'info'));
check('good page: no invented score field anywhere in the model',
  !('score' in good) && !/"score"/.test(JSON.stringify(good)));

const badFx = parseFixture('fixture-bad.html');
check('bad fixture: HTML title matches the snapshot title', badFx.htmlTitle === badFx.snap.title);
check('bad fixture: HTML headings match the snapshot headings',
  JSON.stringify(badFx.htmlHeadings) === JSON.stringify(badFx.snap.headings));
const bad = Snap.analyze(badFx.snap);
section('fixture-bad.html — every core failure');
check('bad page: LCP fails (4200ms > 4000ms)', vital(bad, 'lcp').status === 'fail', 'lcp = ' + vital(bad, 'lcp').status);
check('bad page: CLS fails (0.34 > 0.25)', vital(bad, 'cls').status === 'fail');
check('bad page: INP is not-measured (never estimated)', vital(bad, 'inp').status === 'not-measured');
check('bad page: FCP warns (2600ms in the needs-work band)', vital(bad, 'fcp').status === 'warn');
check('bad page: TTFB warns (1500ms in the needs-work band)', vital(bad, 'ttfb').status === 'warn');
check('bad page: failed requests listed with their statuses (404 + 500)',
  bad.failedRequests.length === 2 &&
  bad.failedRequests.some(r => r.status === 404) && bad.failedRequests.some(r => r.status === 500) &&
  hasCheck(bad, 'failed-requests', 'fail'),
  JSON.stringify(bad.failedRequests));
check('bad page: the status-less resource is counted not-checked, not failed',
  bad.unexposedRequestCount === 1, 'unexposed = ' + bad.unexposedRequestCount);
check('bad page: console errors counted (2 errors, 1 warning)',
  bad.consoleCounts.error === 2 && bad.consoleCounts.warning === 1 && hasCheck(bad, 'console', 'fail'),
  JSON.stringify(bad.consoleCounts));
check('bad page: duplicate GTM flagged (loaded twice)', hasCheck(bad, 'gtm-duplicate', 'warning'));
check('bad page: GA4 installed but not firing is a warning', hasCheck(bad, 'ga4', 'warning'));
check('bad page: missing meta description flagged', hasCheck(bad, 'meta-description', 'warning'));
check('bad page: two H1s flagged', hasCheck(bad, 'h1', 'warning') && bad.seo.h1Count === 2);
check('bad page: missing alt flagged (2 of 3)', hasCheck(bad, 'images-alt', 'warning'));
check('bad page: over-long title flagged', hasCheck(bad, 'title', 'warning'));
check('bad page: no invented score field anywhere in the model',
  !('score' in bad) && !/"score"/.test(JSON.stringify(bad)));

section('snapshot.js — empty snapshot honesty');
const empty = Snap.analyze({});
check('empty snapshot: every vital is not-measured',
  empty.vitals.every(v => v.status === 'not-measured'));
check('empty snapshot: console is unknown, not "clean"', hasCheck(empty, 'console', 'unknown'));
check('empty snapshot: failed requests are unknown, not "none"', hasCheck(empty, 'failed-requests', 'unknown'));
check('empty snapshot: analyser never throws and returns checks', Array.isArray(empty.checks) && empty.checks.length > 0);
check('gradeVital: boundary values grade on the published thresholds',
  Snap.gradeVital({ good: 2500, warn: 4000 }, 2500) === 'pass' &&
  Snap.gradeVital({ good: 2500, warn: 4000 }, 2501) === 'warn' &&
  Snap.gradeVital({ good: 2500, warn: 4000 }, 4001) === 'fail' &&
  Snap.gradeVital({ good: 2500, warn: 4000 }, null) === 'not-measured');

/* ---------- 5. format.js ---------- */
section('format.js — plain-text report');
const Fmt = require(join(root, 'format.js'));
const storedBad = { id: 'qa-test', createdAt: bad.capturedAt, captureMode: 'full-page', pins: [{ x: 12.5, y: 40, text: 'Hero image is broken' }], reportModel: bad, snapshot: badFx.snap };
const text = Fmt.buildTextReport(storedBad);
check('text report carries the page URL', text.includes('https://example.com/landing'));
check('text report carries the honesty block', text.includes('WHAT THIS REPORT CAN AND CANNOT SEE'));
check('text report carries the capture limits (console window, not-measured vitals)',
  text.includes('Earlier console history cannot be recovered') && text.includes('not lab data'));
check('text report lists the pinned comment', text.includes('Hero image is broken'));
check('text report ends at the exact Deep Test door line',
  text.includes('Need the tracking behind this page verified and fixed? SyncOps Studio Deep Test — from $490.'));
check('text report contains no numeric score',
  !/\b\d{1,3}\s?\/\s?100\b/.test(text) && !/score[:\s]+\d/i.test(text));
const textGood = Fmt.buildTextReport({ captureMode: 'viewport', pins: [], reportModel: good });
check('text report states a viewport capture mode plainly', textGood.includes('Capture mode: viewport'));

/* ---------- 6. collector.js — vm smoke test ---------- */
section('collector.js — runs in a stubbed page');
{
  const vm = await import('node:vm');
  const fakeConsole = { error: function () {}, warn: function () {}, log: function () {} };
  const listeners = {};
  const sandbox = {
    console: fakeConsole, URL, JSON, Math, Date, Promise, RegExp, Object, Array, String, Number, Boolean, Error, TypeError,
    setTimeout, clearTimeout,
    document: {
      title: 'Stub Page',
      querySelectorAll: () => [],
      querySelector: () => null,
      getElementsByTagName: () => [],
      documentElement: { scrollHeight: 1200, scrollWidth: 800, offsetHeight: 1200, clientHeight: 600, clientWidth: 800, style: {} },
      body: { scrollHeight: 1200, scrollWidth: 800 }
    },
    location: { href: 'https://example.com/stub', hostname: 'example.com' },
    navigator: { userAgent: 'stub-agent' },
    performance: { getEntriesByType: () => [] },
    innerWidth: 800, innerHeight: 600, devicePixelRatio: 1, scrollY: 0
  };
  sandbox.window = sandbox;
  sandbox.addEventListener = function (name, fn) { listeners[name] = fn; };
  sandbox.scrollTo = function () {};
  vm.createContext(sandbox);
  vm.runInContext(readFileSync(join(root, 'collector.js'), 'utf8'), sandbox, { filename: 'collector.js' });
  check('collector defines collectQaSnapshot, qaLensInstallHook, qaLensPageMetrics, qaLensScrollTo',
    ['collectQaSnapshot', 'qaLensInstallHook', 'qaLensPageMetrics', 'qaLensScrollTo']
      .every(n => vm.runInContext('typeof ' + n, sandbox) === 'function'));
  const hookOk = vm.runInContext('qaLensInstallHook()', sandbox);
  check('hook installs and returns true', hookOk === true);
  vm.runInContext("console.error('boom from the stub page')", sandbox);
  const snap = vm.runInContext('collectQaSnapshot()', sandbox);
  check('snapshot returns an object with the page URL', !!snap && snap.url === 'https://example.com/stub');
  check('snapshot carries viewport, vitals and tracking objects',
    !!snap.viewport && !!snap.vitals && !!snap.tracking && Array.isArray(snap.tracking.gtmContainers));
  check('hook captured the console error after injection',
    snap.console.capturedFromInjection === true &&
    snap.console.entries.some(e => e.level === 'error' && e.text.includes('boom')),
    JSON.stringify(snap.console));
  check('snapshot is JSON-serializable (what executeScript returns)',
    JSON.parse(JSON.stringify(snap)).url === snap.url);
  const analysed = Snap.analyze(snap);
  check('the stub snapshot analyses without error',
    !!analysed && Array.isArray(analysed.checks) && analysed.checks.length > 0);
  const metrics = vm.runInContext('qaLensPageMetrics()', sandbox);
  check('page metrics read the stub page size', metrics.pageHeight === 1200 && metrics.viewportHeight === 600);
}

/* ---------- 7. honesty + secret greps over shipped code ---------- */
section('shipped code — honesty and secret-clean greps');
const shippedJs = ['collector.js', 'snapshot.js', 'capture.js', 'format.js', 'features.js',
  'background.js', 'capture-ui.js', 'popup.js', 'panel.js', 'report.js'];
const shippedSrc = shippedJs.map(f => readFileSync(join(root, f), 'utf8')).join('\n');
check('no network calls in ANY shipped JS file',
  !/fetch\s*\(|XMLHttpRequest|WebSocket/.test(shippedSrc));
check('no eval or remote code in shipped JS', !/\beval\s*\(|new Function\s*\(/.test(shippedSrc));
check('no numeric score in shipped code', !/score\s*[:=]\s*\d|out of 100|\/100/.test(shippedSrc));
check('no accuracy-percentage claim in shipped code',
  !/accuracy[^.\n]{0,40}\d+\s*%|\d+\s*%\s*accura/i.test(shippedSrc));
check('no fake Lighthouse / speed score in shipped code',
  !/lighthouse score|PageSpeed score|performance score/i.test(shippedSrc));
check('no API keys, tokens or passwords in shipped code',
  !/api[_-]?key\s*[:=]\s*['"][^'"]+|Bearer\s+[A-Za-z0-9]|password\s*[:=]\s*['"][^'"]+|sk-[A-Za-z0-9]/i.test(shippedSrc));
check('collector reads no cookies', !/document\.cookie/.test(readFileSync(join(root, 'collector.js'), 'utf8')));
{
  const allowedHosts = ['googletagmanager.com', 'google-analytics.com', 'facebook.com',
    'tiktok.com', 'pinterest.com', 'pinimg.com', 'syncopsstudio.web.app'];
  const urls = shippedSrc.match(/https?:\/\/[^\s'"`)\]]+/g) || [];
  const badUrls = urls.filter(u => !allowedHosts.some(h => u.includes(h)));
  check('no remote URLs beyond detection-string hosts and the studio site',
    badUrls.length === 0, badUrls.join(', '));
}
check('background registers the exact context-menu id and title',
  shippedSrc.includes("id: 'qa-capture-page'") &&
  shippedSrc.includes('Capture QA report with QA Lens by SyncOps'));
check('popup honesty block names server-side tracking and no score',
  readFileSync(join(root, 'popup.html'), 'utf8').includes('It cannot see server-side tracking') &&
  readFileSync(join(root, 'popup.html'), 'utf8').includes('There is no score here'));
check('report page carries the exact Deep Test footer line',
  readFileSync(join(root, 'report.html'), 'utf8')
    .includes('Need the tracking behind this page verified and fixed? SyncOps Studio Deep Test — from $490.'));

/* ---------- summary ---------- */
console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed === 0 ? 0 : 1);
