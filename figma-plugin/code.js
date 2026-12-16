// a11y-intent-export: reads the accessibility intent of the selected frame
// and hands it to the UI as JSON (format a11y-intent/1, see specs/plan.md).
// Read-only: nothing in this file changes the document.
// Conservative syntax on purpose (no optional chaining, no object spread).

var EXPORTER = 'a11y-intent-export 0.1.0';
var FORMAT = 'a11y-intent/1';
var NO_DATA = 'sin datos';
var INCLUDE_SUFFIX = ' | Accessibility Layer | Web';
var SPEC_SUFFIX = ' | A11y intent';

// Closed vocabulary (plan.md, «Vocabulario v1»): key -> value type.
var RULE_KEYS = {
  'name.from': 'text',
  'name.iconOnly': 'text',
  'name.notFrom': 'list',
  'name.required': 'bool',
  'label.visible': 'bool',
  'description.linked': 'bool',
  'description.announced': 'bool',
  'error': 'list',
  'required': 'list',
  'states': 'list',
  'keys.activate': 'list',
  'type': 'text',
  'focus.initial': 'text',
  'focus.trap': 'bool',
  'focus.return': 'text',
  'dismiss': 'list',
  'dismiss.visibleButton': 'bool',
  'heading.level': 'text',
  'keys.move': 'list',
  'keys.wrap': 'bool',
  'activation.default': 'text',
  'activation.configurable': 'bool',
  'panel.focus': 'text'
};

// "include" is a control key: it says which instance Include's layers describe.
var INSTANCE_KEYS = {
  'include': 'bool',
  'name': 'text',
  'items': 'list',
  'selected': 'text',
  'type': 'text',
  'autocomplete': 'text'
};

// ---------------------------------------------------------------------------
// Pure helpers (no figma global): also run under Node for a quick check.
// ---------------------------------------------------------------------------

// Same rule Include uses to name its layer after the frame.
function sanitizeName(name) {
  return name.replace(/[|]/g, ' ');
}

function slug(name) {
  return name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function parseValue(type, raw) {
  var value = raw.trim();
  if (value === NO_DATA) return { ok: true, value: NO_DATA };
  if (type === 'bool') {
    if (value === 'yes') return { ok: true, value: true };
    if (value === 'no') return { ok: true, value: false };
    return { ok: false };
  }
  if (type === 'list') {
    var items = value.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    return items.length ? { ok: true, value: items } : { ok: false };
  }
  return value ? { ok: true, value: value } : { ok: false };
}

// Parses the text of "<Frame> | A11y intent" into rules and instances.
function parseSpec(text) {
  var rules = {};
  var instances = [];
  var warnings = [];
  var section = null;
  var lines = text.split(new RegExp('\\r\\n|[\\n\\r\\u2028]'));

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    var where = 'Línea ' + (i + 1) + ': «' + line + '»';
    if (!line || line.charAt(0) === '#') continue;

    var header = line.match(/^\[(component|instance)(?:\s+(\S+))?\]$/);
    if (header) {
      if (header[1] === 'component') {
        section = { kind: 'component' };
      } else if (!header[2]) {
        warnings.push(where + ' sin id de story');
        section = null;
      } else {
        section = { kind: 'instance', story: header[2], values: {}, include: false };
        instances.push(section);
      }
      continue;
    }

    var field = line.match(/^([A-Za-z][\w.]*)\s*:\s*(.*)$/);
    if (!field || !section) {
      warnings.push(where + ' fuera de una sección o sin la forma «clave: valor»');
      continue;
    }

    var key = field[1];
    var vocab = section.kind === 'component' ? RULE_KEYS : INSTANCE_KEYS;
    if (!Object.prototype.hasOwnProperty.call(vocab, key)) {
      warnings.push(where + ' clave fuera del vocabulario');
      continue;
    }
    var parsed = parseValue(vocab[key], field[2]);
    if (!parsed.ok) {
      warnings.push(where + ' valor no válido para «' + key + '»');
      continue;
    }
    if (section.kind === 'component') rules[key] = parsed.value;
    else if (key === 'include') section.include = parsed.value === true;
    else section.values[key] = parsed.value;
  }

  return { rules: rules, instances: instances, warnings: warnings };
}

// "Heading: h3 | Refund | I192:1;2:3" -> { level, title, nodeId }
function parseHeadingName(name) {
  var parts = name.split('|');
  if (parts.length < 3) return null;
  var level = parseInt(parts[0].replace(/\D+/g, ''), 10);
  return {
    level: isNaN(level) ? NO_DATA : level,
    title: parts.slice(1, -1).join('|').trim(),
    nodeId: parts[parts.length - 1].trim()
  };
}

if (typeof module !== 'undefined') {
  module.exports = { parseSpec: parseSpec, parseHeadingName: parseHeadingName, sanitizeName: sanitizeName, slug: slug };
}

// ---------------------------------------------------------------------------
// Figma side
// ---------------------------------------------------------------------------

function box(node) {
  return node.absoluteBoundingBox;
}

function contains(b, x, y) {
  return b && x >= b.x && x <= b.x + b.width && y >= b.y && y <= b.y + b.height;
}

function isVisibleWithin(node, root) {
  var n = node;
  while (n && n !== root) {
    if (n.visible === false) return false;
    n = n.parent;
  }
  return true;
}

function firstText(node) {
  if (node.type === 'TEXT') return node.characters.trim();
  if (!('findOne' in node)) return null;
  var t = node.findOne(function (n) { return n.type === 'TEXT' && n.visible !== false; });
  return t ? t.characters.trim() : null;
}

function pathFrom(root, node) {
  var names = [];
  var n = node;
  while (n && n !== root) {
    names.unshift(n.name);
    n = n.parent;
  }
  return names.join(' / ');
}

// Element under an Include focus marker: the deepest visible instance that
// contains the marker's centre. An instance with no text whose parent instance
// has no other child (an icon inside an icon button) gives way to the parent.
function targetUnder(frame, marker) {
  var b = box(marker);
  if (!b) return null;
  var cx = b.x + b.width / 2;
  var cy = b.y + b.height / 2;
  var candidates = frame.findAll(function (n) {
    return n.type === 'INSTANCE' && contains(box(n), cx, cy) && isVisibleWithin(n, frame);
  });
  if (!candidates.length) return null;

  candidates.sort(function (a, c) {
    return box(a).width * box(a).height - box(c).width * box(c).height;
  });
  var target = candidates[0];
  while (
    !firstText(target) &&
    target.parent && target.parent.type === 'INSTANCE' &&
    target.parent.children.length === 1
  ) {
    target = target.parent;
  }
  return target;
}

async function readInclude(frame, includeLayer, warnings) {
  var result = { headings: [], headingNodes: [], focusOrder: [], focusStops: [] };

  var headingsLayer = includeLayer.findChild(function (n) { return n.name.indexOf('Headings Layer') === 0; });
  if (headingsLayer) {
    var found = [];
    for (var i = 0; i < headingsLayer.children.length; i++) {
      var g = headingsLayer.children[i];
      if (g.type !== 'GROUP') continue;
      var h = parseHeadingName(g.name);
      if (!h) continue;
      var textNode = await figma.getNodeByIdAsync(h.nodeId);
      var text = h.title;
      if (textNode && textNode.type === 'TEXT') {
        text = textNode.characters.replace(/\s+/g, ' ').trim();
        if (text !== h.title) warnings.push('Encabezado: Include guardó «' + h.title + '», el texto actual es «' + text + '»');
      } else {
        warnings.push('Encabezado «' + h.title + '»: el nodo ' + h.nodeId + ' ya no existe');
      }
      var b = textNode ? box(textNode) : box(g);
      found.push({ text: text, level: h.level, node: h.nodeId, resolved: !!textNode, y: b ? b.y : 0, x: b ? b.x : 0 });
    }
    found.sort(function (a, c) { return a.y - c.y || a.x - c.x; });
    found.forEach(function (f) {
      result.headings.push({ text: f.text, level: f.level });
      result.headingNodes.push({ node: f.node, resolved: f.resolved });
    });
  }

  var focusLayer = includeLayer.findChild(function (n) { return n.name.indexOf('Focus order Layer') === 0; });
  if (focusLayer) {
    var stops = [];
    focusLayer.children.forEach(function (m) {
      if (m.type !== 'FRAME') return;
      var type = (m.name.split('|')[1] || '').trim();
      if (type !== 'tabs' && type !== 'arrows') return;
      var label = m.findChild(function (n) { return n.name === 'Label group'; });
      var num = label && label.findChild(function (n) { return n.name === 'Number'; });
      var n = num ? parseFloat(num.characters) : NaN;
      var target = targetUnder(frame, m);
      stops.push({
        n: isNaN(n) ? NO_DATA : n,
        type: type,
        target: target ? (firstText(target) || target.name) : NO_DATA,
        node: target ? target.id : NO_DATA,
        path: target ? pathFrom(frame, target) : NO_DATA
      });
    });
    stops.sort(function (a, c) { return a.n - c.n; });
    result.focusStops = stops;
    result.focusOrder = stops.filter(function (s) { return s.type === 'tabs'; }).map(function (s) { return s.target; });
  }

  return result;
}

async function mainComponentOf(frame, warnings) {
  var tops = frame.children.filter(function (n) { return n.type === 'INSTANCE'; });
  if (!tops.length) {
    warnings.push('El frame no tiene ninguna instancia de primer nivel');
    return NO_DATA;
  }
  var infos = [];
  for (var i = 0; i < tops.length; i++) {
    var mc = await tops[i].getMainComponentAsync();
    if (!mc) continue;
    var set = mc.parent && mc.parent.type === 'COMPONENT_SET' ? mc.parent : null;
    var b = box(tops[i]);
    infos.push({
      id: set ? set.id : mc.id,
      name: set ? set.name : mc.name,
      variantId: set ? mc.id : null,
      area: b ? b.width * b.height : 0
    });
  }
  if (!infos.length) return NO_DATA;
  var wanted = frame.name.trim().toLowerCase();
  var match = infos.filter(function (c) { return c.name.trim().toLowerCase() === wanted; })[0];
  if (!match) {
    infos.sort(function (a, c) { return c.area - a.area; });
    match = infos[0];
    warnings.push('Ninguna instancia se llama como el frame; uso la mayor: «' + match.name + '»');
  }
  var out = { id: match.id, name: match.name };
  if (match.variantId) out.variantId = match.variantId;
  return out;
}

async function exportSelection() {
  var sel = figma.currentPage.selection;
  if (sel.length !== 1) throw new Error('Selecciona un solo frame en Layers.');
  var frame = sel[0];
  var top = frame.parent && (frame.parent.type === 'PAGE' || frame.parent.type === 'SECTION');
  if (frame.type !== 'FRAME' || !top) throw new Error('Selecciona un frame de primer nivel (icono #), no una instancia ni una capa interior.');
  if (frame.name.indexOf('| Accessibility Layer') !== -1) throw new Error('Has seleccionado la capa de Include. Selecciona el frame del componente.');

  var warnings = [];
  var siblings = frame.parent.children;
  var specLayer = siblings.filter(function (n) { return n.name === frame.name + SPEC_SUFFIX; })[0];
  var includeLayer = siblings.filter(function (n) { return n.name === sanitizeName(frame.name) + INCLUDE_SUFFIX; })[0];

  var spec = { rules: {}, instances: [], warnings: [] };
  if (!specLayer) {
    warnings.push('No existe la capa «' + frame.name + SPEC_SUFFIX + '»: reglas y valores, sin datos');
  } else {
    var textNode = specLayer.type === 'TEXT' ? specLayer : specLayer.findOne(function (n) { return n.type === 'TEXT'; });
    if (!textNode) warnings.push('La capa «' + specLayer.name + '» no tiene texto');
    else spec = parseSpec(textNode.characters);
  }
  warnings = warnings.concat(spec.warnings);

  var includeTargets = spec.instances.filter(function (s) { return s.include; });
  if (includeTargets.length > 1) warnings.push('Más de una instancia con «include: yes»; uso la primera');
  if (includeLayer && !includeTargets.length) warnings.push('Hay capa de Include, pero ninguna instancia dice «include: yes»: no se exporta');
  if (!includeLayer && includeTargets.length) warnings.push('«include: yes» sin capa de Include: encabezados y orden de foco, sin datos');

  var include = null;
  if (includeLayer && includeTargets.length) include = await readInclude(frame, includeLayer, warnings);

  var instances = spec.instances.map(function (s) {
    var out = { story: s.story, values: s.values };
    if (s.include && s === includeTargets[0] && include) {
      var evidence = {};
      if (include.headings.length) {
        out.values.headings = include.headings;
        evidence.headings = include.headingNodes;
      }
      if (include.focusStops.length) {
        out.values.focusOrder = include.focusOrder;
        evidence.focusOrder = include.focusStops;
      }
      out.evidence = evidence;
    }
    return out;
  });

  var fileKey = NO_DATA;
  try { if (figma.fileKey) fileKey = figma.fileKey; } catch (e) { /* private API not available */ }

  var json = {
    format: FORMAT,
    component: frame.name,
    figma: {
      file: fileKey,
      frame: { id: frame.id, name: frame.name },
      mainComponent: await mainComponentOf(frame, warnings),
      exporter: EXPORTER,
      exportedAt: new Date().toISOString()
    },
    rules: spec.rules,
    instances: instances,
    warnings: warnings
  };

  return { fileName: slug(frame.name) + '.json', json: json };
}

function postSelection() {
  var sel = figma.currentPage.selection;
  figma.ui.postMessage({ type: 'selection', name: sel.length === 1 ? sel[0].name : null, count: sel.length });
}

if (typeof figma !== 'undefined') {
  figma.showUI(__html__, { width: 380, height: 520, themeColors: true });
  postSelection();
  figma.on('selectionchange', postSelection);
  figma.ui.onmessage = function (msg) {
    if (msg.type === 'export') {
      exportSelection().then(
        function (res) { figma.ui.postMessage({ type: 'result', fileName: res.fileName, json: res.json }); },
        function (err) { figma.ui.postMessage({ type: 'error', message: String(err && err.message ? err.message : err) }); }
      );
    } else if (msg.type === 'close') {
      figma.closePlugin();
    }
  };
}
