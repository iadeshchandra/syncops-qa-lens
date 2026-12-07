/*
 * QA Lens by SyncOps — feature registry + entitlement reader (v1.0.0).
 *
 * Same contract as Pixel Lens and SEO Lens
 * (CONSOLE-SYSTEM-SPEC-2026-12-05.md): the console is the only source
 * of truth for plans, prices and feature control; this file knows
 * NOTHING about plans. It carries only the stable IDs of the features
 * the product ships, plus a reader that answers one question —
 * has(id) — by resolving, in order: the local license entitlement,
 * the console config cache, DEFAULT TRUE.
 *
 * Fail-open is absolute: no config, a malformed config, enforcement
 * absent or off, an unknown feature id — every one of those answers
 * TRUE. Nothing in this file can lock the free product. There is no
 * network code, no storage and no chrome API here.
 *
 * Future continuity features (branded reports, hosted links) are
 * registered here so the console can see them; a re-check diff
 * feature is planned on the same continuity line and will be
 * registered when it ships, not before. Enforcement stays OFF until
 * the owner says so.
 *
 * One IIFE, a SyncOpsFeatures global, and module.exports for Node —
 * the same house style as SEO Lens features.js.
 */
(function (global) {
  'use strict';

  var FEATURES = [
    { id: 'capture_fullpage', label: 'Full-page screenshot capture (scroll-and-stitch)' },
    { id: 'annotate_pins',    label: 'Pin comments on the screenshot' },
    { id: 'tech_snapshot',    label: 'Technical snapshot (URL, viewport, browser, page size)' },
    { id: 'console_capture',  label: 'Console errors and warnings, captured from injection onward' },
    { id: 'failed_requests',  label: 'Failed requests from the page resource log' },
    { id: 'tags_snapshot',    label: 'Tags and pixels present (GTM, GA4, Meta, TikTok, Pinterest)' },
    { id: 'seo_basics',       label: 'SEO basics snapshot (title, description, canonical, headings, alt)' },
    { id: 'web_vitals',       label: 'Core Web Vitals from this page load, graded on published thresholds' },
    { id: 'report_export',    label: 'Printable report / copy-as-text / screenshot download' },
    { id: 'side_panel',       label: 'Side-panel workspace' },
    { id: 'local_history',    label: 'Local report history on this device' },
    { id: 'branded_reports',  label: 'Branded reports (future — continuity)' },
    { id: 'hosted_links',     label: 'Hosted share links (future — continuity)' }
  ];

  var byId = {};
  FEATURES.forEach(function (f) { byId[f.id] = f; });

  var config = null;
  var entitlement = null;

  function configIsUsable() {
    if (!config || typeof config !== 'object' || Array.isArray(config)) return false;
    if (config.enforcement !== true) return true;
    if (!config.plans || typeof config.plans !== 'object' || Array.isArray(config.plans)) return false;
    if (typeof config.defaultPlan !== 'string') return false;
    var dp = config.plans[config.defaultPlan];
    if (!dp || !Array.isArray(dp.features)) return false;
    return true;
  }

  function planIncludes(planName, id) {
    if (!configIsUsable() || typeof planName !== 'string') return false;
    var plan = config.plans[planName];
    if (!plan || !Array.isArray(plan.features)) return false;
    return plan.features.indexOf(id) >= 0;
  }

  function has(id) {
    if (!byId[id]) return true;
    if (!configIsUsable()) return true;
    if (config.enforcement !== true) return true;
    if (planIncludes(config.defaultPlan, id)) return true;
    if (entitlement && typeof entitlement === 'object' &&
        planIncludes(entitlement.plan, id)) return true;
    return false;
  }

  function isEnforced() {
    return configIsUsable() && config.enforcement === true;
  }

  function list() {
    return FEATURES.map(function (f) { return { id: f.id, label: f.label }; });
  }

  function _setConfig(obj) { config = obj; }
  function _setEntitlement(obj) { entitlement = obj; }
  function _reset() { config = null; entitlement = null; }

  var api = {
    has: has, list: list, isEnforced: isEnforced,
    _setConfig: _setConfig, _setEntitlement: _setEntitlement, _reset: _reset
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SyncOpsFeatures = api;
})(typeof window !== 'undefined' ? window : this);
