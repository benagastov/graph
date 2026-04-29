/**
 * cscript_api.js  —  mxGraph CScript Helper API
 * ===============================================
 * Place in:  grapheditor/www/js/cscript_api.js
 * Load in index.html RIGHT AFTER addCscript.js:
 *
 *   <script src="js/addCscript.js"></script>
 *   <script src="js/cscript_api.js"></script>
 *
 * Exposes a global object:  window.cell  (also accessible as just  cell )
 *
 *  SELECTION
 *    cell.selected()          → ID of the currently selected cell (or null)
 *    cell.selectedAll()       → array of all selected cell IDs
 *    cell.hovered()           → ID of the cell under the mouse cursor (or null)
 *    cell.onSelect(fn)        → fire fn(id) every time selection changes
 *
 *  READ
 *    cell.get(id)             → { id, x, y, width, height, rotation, value, style }
 *    cell.getValue(id)        → current label string
 *    cell.getProp(id, key)    → one style property value (or null)
 *
 *  MANIPULATE  (all return true on success, false on failure)
 *    cell.move(id, x, y)          → move to absolute graph coords
 *    cell.resize(id, w, h)        → change width/height
 *    cell.transform(id, opts)     → x/y/width/height/rotation in one call
 *    cell.rotate(id, angleDeg)    → set absolute rotation (0 = reset)
 *    cell.style(id, styleStr)     → replace entire style string
 *    cell.setProp(id, key, val)   → update one style property safely
 *    cell.setValue(id, text)      → replace label (plain text or HTML)
 *
 *  DELETE
 *    cell.remove(id)          → remove cell + its connected edges
 *    cell.removeSelected()    → remove all selected cells + their edges
 */

/* ── top-level declaration so `cell` is accessible as a bare name
       in DevTools console regardless of strict-mode IIFE wrapping ── */
var cell = (function () {

  /* ── internal: safe graph accessor (silent – callers handle null) ── */
  function _graph() {
    var ui = window.editorUi;
    return (ui && ui.editor && ui.editor.graph) ? ui.editor.graph : null;
  }

  /* ── internal helpers ─────────────────────────────────────────── */
  function _getRotation(style) {
    var m = (style || '').match(/(?:^|;)rotation=([^;]+)/);
    return m ? parseFloat(m[1]) : 0;
  }
  function _setRotation(style, angle) {
    var s = (style || '').replace(/(?:^|;)rotation=[^;]*/g, '').replace(/^;+|;+$/g, '');
    return s + ';rotation=' + angle;
  }
  function _err(fn, id) {
    console.warn('[cscript_api] ' + fn + ': cell "' + id + '" not found.');
  }
  function _noGraph(fn) {
    console.warn('[cscript_api] ' + fn + ': graph not ready yet.');
  }

  /* ── the API object ───────────────────────────────────────────── */
  var api = {};

  /* ── internal state ───────────────────────────────────────────── */
  api._hoveredId = null;
  api._graph     = _graph;   /* expose for debugging */


  /* ═══════════════════════════════════════════════════════════════
     1.  SELECTION
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.selected()
   * ID of the first currently selected cell, or null.
   * Inside a CScript block this is the ID of the cell that was clicked.
   */
  api.selected = function () {
    var g = _graph();
    if (!g) return null;
    var cells = g.getSelectionCells();
    return cells.length > 0 ? cells[0].getId() : null;
  };

  /**
   * cell.selectedAll()
   * Array of IDs for every currently selected cell.
   */
  api.selectedAll = function () {
    var g = _graph();
    if (!g) return [];
    return g.getSelectionCells().map(function (c) { return c.getId(); });
  };

  /**
   * cell.hovered()
   * ID of the cell directly under the mouse cursor, or null.
   * Updated by the mouse-move listener installed in init.
   */
  api.hovered = function () {
    return api._hoveredId || null;
  };

  /**
   * cell.onSelect(fn)
   * fn(id) is called every time the selection changes.
   * id = first selected cell ID, or null when deselected.
   */
  api.onSelect = function (fn) {
    if (typeof fn !== 'function') return;
    var g = _graph();
    if (!g) {
      /* Queue until graph is ready via a one-shot init hook */
      api._pendingOnSelect = api._pendingOnSelect || [];
      api._pendingOnSelect.push(fn);
      return;
    }
    g.getSelectionModel().addListener(mxEvent.CHANGE, function () {
      try { fn(api.selected()); } catch (e) { console.error('[cscript_api] onSelect:', e); }
    });
  };


  /* ═══════════════════════════════════════════════════════════════
     2.  READ
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.get(id)
   * All key properties in one object.
   * Returns { id, x, y, width, height, rotation, value, style } or null.
   */
  api.get = function (id) {
    var g = _graph();
    if (!g) { _noGraph('get'); return null; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('get', id); return null; }
    var geo   = model.getGeometry(c);
    var style = model.getStyle(c) || '';
    return {
      id       : id,
      x        : geo ? geo.x      : 0,
      y        : geo ? geo.y      : 0,
      width    : geo ? geo.width  : 0,
      height   : geo ? geo.height : 0,
      rotation : _getRotation(style),
      value    : g.convertValueToString(c) || '',
      style    : style
    };
  };

  /**
   * cell.getValue(id)
   * Current label as a plain string.
   */
  api.getValue = function (id) {
    var g = _graph();
    if (!g) return '';
    var c = g.getModel().getCell(id);
    if (!c) return '';
    return g.convertValueToString(c) || '';
  };

  /**
   * cell.getProp(id, property)
   * Read one style property. Returns null if not found.
   * e.g.  cell.getProp('box1', 'fillColor')
   */
  api.getProp = function (id, property) {
    var g = _graph();
    if (!g) return null;
    var c = g.getModel().getCell(id);
    if (!c) return null;
    var pairs = (g.getModel().getStyle(c) || '').split(';');
    for (var i = 0; i < pairs.length; i++) {
      var kv = pairs[i].split('=');
      if (kv[0].trim() === property) return kv[1] ? kv[1].trim() : '';
    }
    return null;
  };


  /* ═══════════════════════════════════════════════════════════════
     3.  POSITION & SIZE
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.move(id, x, y)
   * Move to an absolute position in graph coordinates.
   */
  api.move = function (id, x, y) {
    var g = _graph();
    if (!g) { _noGraph('move'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('move', id); return false; }
    var geo = model.getGeometry(c);
    if (!geo) return false;
    model.beginUpdate();
    try { var ng = geo.clone(); ng.x = x; ng.y = y; model.setGeometry(c, ng); }
    finally { model.endUpdate(); }
    return true;
  };

  /**
   * cell.resize(id, width, height)
   * Change width and height without moving.
   */
  api.resize = function (id, width, height) {
    var g = _graph();
    if (!g) { _noGraph('resize'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('resize', id); return false; }
    var geo = model.getGeometry(c);
    if (!geo) return false;
    model.beginUpdate();
    try { var ng = geo.clone(); ng.width = width; ng.height = height; model.setGeometry(c, ng); }
    finally { model.endUpdate(); }
    return true;
  };

  /**
   * cell.transform(id, options)
   * Update x, y, width, height, and/or rotation in one atomic call.
   * Only the fields you pass are changed; the rest are preserved.
   * options: { x?, y?, width?, height?, rotation? }
   */
  api.transform = function (id, options) {
    var g = _graph();
    if (!g) { _noGraph('transform'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('transform', id); return false; }
    var geo = model.getGeometry(c);
    if (!geo) return false;
    options = options || {};
    model.beginUpdate();
    try {
      var ng = geo.clone();
      if (options.x      !== undefined) ng.x      = options.x;
      if (options.y      !== undefined) ng.y      = options.y;
      if (options.width  !== undefined) ng.width  = options.width;
      if (options.height !== undefined) ng.height = options.height;
      model.setGeometry(c, ng);
      if (options.rotation !== undefined)
        model.setStyle(c, _setRotation(model.getStyle(c) || '', options.rotation));
    } finally { model.endUpdate(); }
    return true;
  };


  /* ═══════════════════════════════════════════════════════════════
     4.  ROTATION
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.rotate(id, angle)
   * Absolute rotation in degrees (clockwise). 0 removes rotation.
   */
  api.rotate = function (id, angle) {
    var g = _graph();
    if (!g) { _noGraph('rotate'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('rotate', id); return false; }
    model.beginUpdate();
    try { model.setStyle(c, _setRotation(model.getStyle(c) || '', angle)); }
    finally { model.endUpdate(); }
    return true;
  };


  /* ═══════════════════════════════════════════════════════════════
     5.  STYLE
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.style(id, styleString)
   * Replace the entire style string.
   */
  api.style = function (id, styleString) {
    var g = _graph();
    if (!g) { _noGraph('style'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('style', id); return false; }
    model.beginUpdate();
    try { model.setStyle(c, styleString); }
    finally { model.endUpdate(); }
    return true;
  };

  /**
   * cell.setProp(id, property, value)
   * Set one style property safely; all other properties are preserved.
   * Common keys: fillColor  strokeColor  fontColor  fontSize
   *              fontStyle  shape  rounded  dashed  html  opacity
   */
  api.setProp = function (id, property, value) {
    var g = _graph();
    if (!g) { _noGraph('setProp'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('setProp', id); return false; }
    model.beginUpdate();
    try { model.setStyle(c, mxUtils.setStyle(model.getStyle(c) || '', property, value)); }
    finally { model.endUpdate(); }
    return true;
  };


  /* ═══════════════════════════════════════════════════════════════
     6.  VALUE / LABEL
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.setValue(id, text)
   * Replace the label (plain text or HTML).
   * For HTML, ensure html=1 is in the style:  cell.setProp(id, 'html', '1')
   * Preserves XML attributes already on the cell (e.g. cscriptId).
   */
  api.setValue = function (id, text) {
    var g = _graph();
    if (!g) { _noGraph('setValue'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('setValue', id); return false; }
    model.beginUpdate();
    try {
      var current = model.getValue(c);
      if (current && typeof current === 'object' && current.cloneNode) {
        var clone = current.cloneNode(true);
        clone.setAttribute('label', text);
        model.setValue(c, clone);
      } else {
        model.setValue(c, text);
      }
    } finally { model.endUpdate(); }
    return true;
  };


  /* ═══════════════════════════════════════════════════════════════
     7.  DELETE
     (named "remove" to avoid confusion with the JS delete keyword)
     ═══════════════════════════════════════════════════════════════ */

  /**
   * cell.remove(id)
   * Delete a cell and all its directly connected edges.
   * Undoable with Ctrl+Z.
   */
  api.remove = function (id) {
    var g = _graph();
    if (!g) { _noGraph('remove'); return false; }
    var model = g.getModel();
    var c = model.getCell(id);
    if (!c) { _err('remove', id); return false; }
    var toRemove = [c];
    var n = model.getEdgeCount(c);
    for (var i = 0; i < n; i++) toRemove.push(model.getEdgeAt(c, i));
    model.beginUpdate();
    try { toRemove.forEach(function (item) { model.remove(item); }); }
    finally { model.endUpdate(); }
    return true;
  };

  /**
   * cell.removeSelected()
   * Delete all currently selected cells (and their edges).
   * Returns the count of cells removed.
   */
  api.removeSelected = function () {
    var ids = api.selectedAll();
    ids.forEach(function (id) { api.remove(id); });
    return ids.length;
  };

  /* Back-compat aliases so old code using .delete still works */
  api['delete']         = api.remove;
  api['deleteSelected'] = api.removeSelected;


  /* ═══════════════════════════════════════════════════════════════
     EditorUi.prototype.init hook
     Installs hover tracker + inspector panel AFTER the graph exists.
     Mirrors the pattern used by addCscript.js.
     ═══════════════════════════════════════════════════════════════ */
  var _origInit = EditorUi.prototype.init;
  EditorUi.prototype.init = function () {
    _origInit.apply(this, arguments);
    var g = this.editor.graph;

    /* ── hover tracker ── */
    g.addMouseListener({
      mouseDown : function () {},
      mouseUp   : function () {},
      mouseMove : function (sender, me) {
        var s = me.getState();
        api._hoveredId = (s && s.cell) ? s.cell.getId() : null;
      }
    });

    /* ── flush any onSelect callbacks registered before graph was ready ── */
    if (api._pendingOnSelect) {
      api._pendingOnSelect.forEach(function (fn) {
        g.getSelectionModel().addListener(mxEvent.CHANGE, function () {
          try { fn(api.selected()); } catch (e) { console.error('[cscript_api] onSelect:', e); }
        });
      });
      api._pendingOnSelect = null;
    }

    /* ── live selection inspector overlay (bottom-left) ── */
    var panel = document.createElement('div');
    panel.id = 'cscriptInspector';
    panel.style.cssText = [
      'position:fixed', 'bottom:10px', 'left:10px',
      'background:rgba(15,15,25,0.87)', 'color:#c8d8f0',
      'font:12px/1.65 "Courier New",monospace',
      'padding:9px 14px', 'border-radius:7px',
      'pointer-events:none', 'z-index:9999',
      'max-width:360px', 'display:none', 'white-space:pre',
      'border:1px solid rgba(100,160,255,0.3)',
      'box-shadow:0 2px 12px rgba(0,0,0,0.4)'
    ].join(';');
    document.body.appendChild(panel);

    g.getSelectionModel().addListener(mxEvent.CHANGE, function () {
      var ids = api.selectedAll();
      if (!ids.length) { panel.style.display = 'none'; return; }
      panel.textContent = ids.map(function (id) {
        var info = api.get(id);
        if (!info) return '▸ ' + id + '\n  (no geometry)';
        return '▸ ' + id + '\n' +
          '  x:'   + info.x.toFixed(1)     + '  y:' + info.y.toFixed(1) + '\n' +
          '  w:'   + info.width.toFixed(1)  + '  h:' + info.height.toFixed(1) + '\n' +
          '  rot:' + info.rotation + '\xb0\n' +
          '  "' + info.value.substring(0, 30) + '"';
      }).join('\n\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\n');
      panel.style.display = 'block';
    });

    console.log('[cscript_api] Graph attached. cell.selected / cell.hovered now live.');
  };

  return api;

}());

/* Make absolutely sure window.cell is set (guard against any edge-case) */
window.cell = cell;

console.log('[cscript_api] Loaded — cell object ready in this window context.\n' +
  'If "cell is not defined" in DevTools, switch the console frame to the\n' +
  'grapheditor frame (the dropdown left of the console prompt).\n' +
  'Functions: selected | selectedAll | hovered | onSelect | get | getValue |\n' +
  '           getProp | move | resize | transform | rotate | style | setProp |\n' +
  '           setValue | remove | removeSelected');