/*
 * QA Lens by SyncOps — full-page capture plan (v1.0.0).
 *
 * The pure stitching maths behind scroll-and-stitch capture, kept
 * separate from the browser glue (capture-ui.js) so Node tests can
 * prove it: given a page height and a viewport height, planTiles()
 * returns the scroll positions to capture so every part of the page
 * is covered exactly once or with a small, deliberate overlap — the
 * last tile is clamped so the page bottom is captured, never a
 * scroll past the end.
 *
 * Honesty limits held here:
 *   - The plan is capped at MAX_TILES tiles. A page taller than the
 *     cap covers is reported as truncated by planCapture() — the
 *     caller must say so on the report, never silently stitch a
 *     partial page and call it full-page.
 *   - The maths assumes the page height does not change while
 *     scrolling. Infinite-scroll and lazy-loading pages can grow
 *     mid-capture; the report carries that limit on its face.
 *
 * One IIFE, a SyncOpsQaCapture global, and module.exports for Node —
 * the same house style as the other Lens modules.
 */
(function (global) {
  'use strict';

  var MAX_TILES = 12;
  var DEFAULT_OVERLAP = 80; /* px of deliberate overlap between tiles */

  function clampScroll(scrollY, pageHeight, viewportHeight) {
    var maxScroll = Math.max(0, pageHeight - viewportHeight);
    if (typeof scrollY !== 'number' || isNaN(scrollY) || scrollY < 0) return 0;
    return Math.min(scrollY, maxScroll);
  }

  function planTiles(pageHeight, viewportHeight, overlap) {
    var plan = planCapture(pageHeight, viewportHeight, overlap);
    return plan.tiles;
  }

  function planCapture(pageHeight, viewportHeight, overlap) {
    var ph = Math.max(0, Math.floor(pageHeight) || 0);
    var vh = Math.max(1, Math.floor(viewportHeight) || 1);
    var ov = (typeof overlap === 'number' && overlap >= 0) ? Math.min(overlap, Math.floor(vh / 2)) : DEFAULT_OVERLAP;
    if (ph <= vh) return { tiles: [0], truncated: false, pageHeight: ph, viewportHeight: vh };

    var step = vh - ov;
    if (step < 1) step = 1;
    var tiles = [];
    var y = 0;
    while (true) {
      var clamped = clampScroll(y, ph, vh);
      if (tiles.length === 0 || tiles[tiles.length - 1] !== clamped) tiles.push(clamped);
      if (clamped >= ph - vh) break;
      if (tiles.length >= MAX_TILES) break;
      y += step;
    }
    var last = tiles[tiles.length - 1];
    var truncated = (last + vh) < ph;
    return { tiles: tiles.slice(0, MAX_TILES), truncated: truncated, pageHeight: ph, viewportHeight: vh };
  }

  /* Where a captured tile lands on the stitched canvas (CSS px,
   * before device-pixel scaling): the tile's clamped scroll position.
   * The final tile is drawn at maxScroll, so its bottom edge is the
   * page bottom — overlap with the previous tile is drawn over, which
   * is why tiles are painted in scroll order. */
  function tileDestY(scrollY, pageHeight, viewportHeight) {
    return clampScroll(scrollY, pageHeight, viewportHeight);
  }

  /* How many CSS pixels of a tile are new content (not overlap with
   * the previous tile). Used by tests to prove gap-free coverage. */
  function tileCoverage(tiles, pageHeight, viewportHeight) {
    var covered = 0;
    var cursor = 0;
    (tiles || []).forEach(function (y) {
      var top = clampScroll(y, pageHeight, viewportHeight);
      var bottom = Math.min(top + viewportHeight, pageHeight);
      if (bottom > cursor) { covered += bottom - Math.max(top, cursor); cursor = bottom; }
    });
    return covered;
  }

  var api = {
    MAX_TILES: MAX_TILES,
    DEFAULT_OVERLAP: DEFAULT_OVERLAP,
    planTiles: planTiles,
    planCapture: planCapture,
    clampScroll: clampScroll,
    tileDestY: tileDestY,
    tileCoverage: tileCoverage
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.SyncOpsQaCapture = api;
})(typeof window !== 'undefined' ? window : this);
