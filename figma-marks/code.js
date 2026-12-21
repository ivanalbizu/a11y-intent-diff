// a11y-diff-marks: marks the discrepancies of the a11y-intent-diff reports on the canvas
// (phase 5, specs/plan.md «Fase 5: marcar discrepancias en el canvas»).
// It takes marks/<ref>.json (format a11y-diff-marks/1, built by `npm run marks`), checks file,
// frame and page, and announces what it would write. It only changes the document when a button
// is pressed («Escribir <Componente>», «Borrar N nodos»), and then only nodes named a11y-diff/…
// (principle 8). Every call that changes the document is in the block «WRITES» below.
// Conservative syntax on purpose, as in figma-plugin/ (no optional chaining, no object spread).

var FORMAT = 'a11y-diff-marks/1';
var PREFIX = 'a11y-diff/';
var GAP = 80;
var WIDTH = 360;
var NO_DATA = 'sin datos';
// Sibling layers of a component frame (phase 3, plan.md «De dónde sale»).
var INCLUDE_SUFFIX = ' | Accessibility Layer | Web';
var SPEC_SUFFIX = ' | A11y intent';

var FONT = { family: 'Inter', style: 'Regular' };
var FONT_BOLD = { family: 'Inter', style: 'Bold' };
var FONT_SIZE = 12;
// Background reinforces the severity, which the text always states (plan.md, b).
// Text #1A1A1A on every background: contrast above 12:1 (AA asks 4.5:1).
var COLOR = {
  text: '#1A1A1A',
  stroke: '#5C5C5C',
  high: '#FDE0DE',
  medium: '#FFE6C7',
  low: '#FFF4BF',
  gap: '#EBEBEB',
  plain: '#FFFFFF'
};

function sanitizeName(name) {
  return name.replace(/[|]/g, ' ');
}

function isMark(node) {
  return typeof node.name === 'string' && node.name.indexOf(PREFIX) === 0;
}

/** «report/input-field.md» → «input-field»: the name used after the prefix. */
function slugOf(component) {
  return component.report.replace(/^report\//, '').replace(/\.md$/, '');
}

/** Layer name of a row: discrepancies by «#<n>», gaps and candidates by their id (H1, C1). */
function rowLayerName(slug, row) {
  return PREFIX + slug + '/' + (row.kind === 'discrepancy' ? '#' + row.id : row.id);
}

/** Every layer (frame) the marks of a component add: container, header and one card per row. Each but the container holds one text, «<layer>/texto». */
function plannedLayers(component) {
  var slug = slugOf(component);
  var names = [PREFIX + slug, PREFIX + slug + '/cabecera'];
  component.rows.forEach(function (r) { names.push(rowLayerName(slug, r)); });
  return names;
}

/** Nodes a component's marks add: every layer plus one text per layer but the container. */
function plannedNodes(component) {
  return plannedLayers(component).length * 2 - 1;
}

function pageOf(node) {
  var n = node;
  while (n && n.type !== 'PAGE') n = n.parent;
  return n;
}

function currentFileKey() {
  try { return figma.fileKey || NO_DATA; } catch (e) { return NO_DATA; }
}

/** Shape of marks/<ref>.json: what the checks below rely on. Returns a problem or null. */
function shapeProblem(marks) {
  if (!marks || typeof marks !== 'object') return 'No es un objeto JSON.';
  if (marks.format !== FORMAT) return 'Formato «' + marks.format + '»; se esperaba ' + FORMAT + '. Genéralo con npm run marks.';
  if (!Array.isArray(marks.components) || !marks.components.length) return 'No tiene componentes.';
  for (var i = 0; i < marks.components.length; i++) {
    var c = marks.components[i];
    var ok = c && typeof c.component === 'string' && typeof c.report === 'string' &&
      c.figma && typeof c.figma.file === 'string' && c.figma.frame &&
      typeof c.figma.frame.id === 'string' && typeof c.figma.frame.name === 'string' &&
      Array.isArray(c.rows) && Array.isArray(c.pending) && c.header && c.header.counts;
    if (!ok) return 'El componente ' + (i + 1) + ' no tiene la forma de ' + FORMAT + '.';
  }
  return null;
}

/** This component's marks on the frame's parent: each container plus its prefixed descendants. */
function ownMarks(parent, slug) {
  var own = PREFIX + slug;
  var tops = parent.children.filter(function (n) { return n.name === own || n.name.indexOf(own + '/') === 0; });
  var count = 0;
  tops.forEach(function (n) {
    count += 1;
    if (typeof n.findAll === 'function') count += n.findAll(isMark).length;
  });
  return { tops: tops, count: count };
}

/** Every a11y-diff/ node of the page. Only those whose parent is the page or a section are the plugin's containers; any other is reported and left alone. */
function pageMarks(page) {
  var all = page.findAll(isMark);
  var tops = [];
  var nested = [];
  all.forEach(function (n) {
    var p = n.parent;
    if (p && (p.type === 'PAGE' || p.type === 'SECTION')) tops.push(n);
    else if (p && !isMark(p)) nested.push(n);
  });
  return { total: all.length, tops: tops, nested: nested };
}

/** Fingerprint of the page without the marks: id, name, type, x, y, width and height of every other node. It covers each frame, its subtree and its sibling layers (plan.md, c). */
function fingerprint(page) {
  var lines = [];
  function r(v) { return Math.round(v * 100) / 100; }
  function walk(n) {
    if (isMark(n)) return;
    lines.push([n.id, n.name, n.type, r(n.x), r(n.y), r(n.width), r(n.height)].join('\t'));
    if ('children' in n) n.children.forEach(walk);
  }
  page.children.forEach(walk);
  var h = 0x811c9dc5;
  var text = lines.join('\n');
  for (var i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return { nodes: lines.length, hash: ('0000000' + h.toString(16)).slice(-8), lines: lines };
}

function comparePrints(before, after) {
  var same = before.hash === after.hash && before.nodes === after.nodes;
  var diffs = [];
  if (!same) {
    var a = {};
    before.lines.forEach(function (l) { a[l] = (a[l] || 0) + 1; });
    var b = {};
    after.lines.forEach(function (l) { b[l] = (b[l] || 0) + 1; });
    before.lines.forEach(function (l) { if (!b[l]) diffs.push('antes: ' + l); });
    after.lines.forEach(function (l) { if (!a[l]) diffs.push('después: ' + l); });
  }
  return { same: same, before: before.hash, after: after.hash, nodes: after.nodes, diffs: diffs.slice(0, 6) };
}

function publicPrint(p) {
  return { nodes: p.nodes, hash: p.hash };
}

/** Right edge of a component's group: the frame and its two sibling layers. */
function groupOf(frame) {
  var siblings = frame.parent.children.filter(function (n) {
    return n.name === frame.name + SPEC_SUFFIX || n.name === sanitizeName(frame.name) + INCLUDE_SUFFIX;
  });
  var right = frame.x + frame.width;
  siblings.forEach(function (n) { right = Math.max(right, n.x + n.width); });
  return { right: right, siblings: siblings.map(function (n) { return n.name; }) };
}

/** Left edge of the marks strip: GAP px right of the rightmost node of the parent that is not a mark (plan.md, b, «Franja de marcas»). */
function stripEdge(parent) {
  var right = null;
  parent.children.forEach(function (n) {
    if (!isMark(n)) right = right === null ? n.x + n.width : Math.max(right, n.x + n.width);
  });
  return right === null ? 0 : right;
}

/** Nodes of the parent, not marks, whose horizontal band crosses the column's. */
function crossing(parent, x) {
  return parent.children.filter(function (n) {
    return !isMark(n) && n.x < x + WIDTH && n.x + n.width > x;
  }).map(function (n) { return n.name; });
}

function plural(n, one, many) {
  return n + ' ' + (n === 1 ? one : many);
}

/** The announcement for one component: what would be written, where, and why it cannot be yet. Position is filled in by check(). */
async function announce(component, fileKey) {
  var slug = slugOf(component);
  var kinds = { discrepancy: 0, gap: 0, candidate: 0 };
  component.rows.forEach(function (r) { kinds[r.kind] = (kinds[r.kind] || 0) + 1; });
  var a = {
    component: component.component,
    slug: slug,
    report: component.report,
    frame: component.figma.frame,
    page: figma.currentPage.name,
    parent: null,
    position: null,
    layers: plannedLayers(component),
    nodes: plannedNodes(component),
    kinds: kinds,
    pending: component.pending.length,
    replaces: 0,
    problems: [],
    node: null
  };

  if (fileKey === NO_DATA) a.problems.push('No puedo leer la clave de este archivo (figma.fileKey): no sé si es la copia de SDS de los borradores.');
  else if (fileKey !== component.figma.file) a.problems.push('Este archivo no es el de la intención (la clave no coincide): solo se marca la copia de SDS de los borradores.');

  var node = await figma.getNodeByIdAsync(component.figma.frame.id);
  if (!node) {
    a.problems.push('No encuentro el frame ' + component.figma.frame.id + ' («' + component.figma.frame.name + '») en este archivo.');
    return a;
  }
  if (node.type !== 'FRAME') a.problems.push('El nodo ' + node.id + ' es ' + node.type + ', no un frame.');
  if (node.name !== component.figma.frame.name) a.problems.push('El nodo ' + node.id + ' se llama «' + node.name + '», no «' + component.figma.frame.name + '».');
  var page = pageOf(node);
  if (!page || page.id !== figma.currentPage.id) a.problems.push('El frame está en la página «' + (page ? page.name : NO_DATA) + '»: abre esa página.');
  var top = node.parent && (node.parent.type === 'PAGE' || node.parent.type === 'SECTION');
  if (!top) {
    a.problems.push('El frame no es de primer nivel (está dentro de «' + (node.parent ? node.parent.name : NO_DATA) + '»).');
    return a;
  }
  a.node = node;
  a.parent = node.parent.type === 'SECTION' ? 'la sección «' + node.parent.name + '»' : 'la página';
  a.replaces = ownMarks(node.parent, slug).count;
  return a;
}

/** Slots of the strip: per parent, components ordered by the right edge of their group, right to left, ties by name. */
function placeColumns(items) {
  var byParent = {};
  items.forEach(function (a) {
    if (!a.node) return;
    var key = a.node.parent.id;
    if (!byParent[key]) byParent[key] = [];
    a.group = groupOf(a.node);
    byParent[key].push(a);
  });
  Object.keys(byParent).forEach(function (key) {
    var list = byParent[key];
    var parent = list[0].node.parent;
    var edge = stripEdge(parent);
    list.sort(function (p, q) {
      if (q.group.right !== p.group.right) return q.group.right - p.group.right;
      return p.component < q.component ? -1 : p.component > q.component ? 1 : 0;
    });
    list.forEach(function (a, i) {
      var x = Math.round(edge + GAP + i * (WIDTH + GAP));
      a.position = { x: x, y: Math.round(a.node.y), slot: i + 1, slots: list.length, edge: Math.round(edge), siblings: a.group.siblings };
      var hits = crossing(parent, x);
      if (hits.length) a.problems.push('La columna (x de ' + x + ' a ' + (x + WIDTH) + ') se cruzaría con: ' + hits.join(', ') + '.');
    });
  });
}

async function check(marks) {
  var problem = shapeProblem(marks);
  if (problem) throw new Error(problem);
  var fileKey = currentFileKey();
  var items = [];
  for (var i = 0; i < marks.components.length; i++) items.push(await announce(marks.components[i], fileKey));
  placeColumns(items);
  return { ref: marks.ref, commit: marks.commit, generatedAt: marks.generatedAt, file: fileKey, page: figma.currentPage.name, print: publicPrint(fingerprint(figma.currentPage)), items: items };
}

/** What goes to the UI: the announcement without the node. */
function forUi(res) {
  return {
    ref: res.ref, commit: res.commit, generatedAt: res.generatedAt, file: res.file, page: res.page, print: res.print,
    items: res.items.map(function (a) {
      return {
        component: a.component, slug: a.slug, report: a.report, frame: a.frame, page: a.page, parent: a.parent,
        position: a.position, layers: a.layers, nodes: a.nodes, kinds: a.kinds, pending: a.pending, replaces: a.replaces, problems: a.problems
      };
    })
  };
}

// ---- Texts of the marks (plan.md, b and d). They copy the report; nothing is judged here. ----

function severityColor(row) {
  if (row.kind === 'gap') return COLOR.gap;
  if (row.kind === 'candidate') return COLOR.plain;
  if (/^Alta/.test(row.severity)) return COLOR.high;
  if (/^Media/.test(row.severity)) return COLOR.medium;
  if (/^Baja/.test(row.severity)) return COLOR.low;
  return COLOR.plain;
}

function cardLines(row) {
  var first;
  if (row.kind === 'gap') first = row.id + ' · Hueco · sin severidad · ' + row.level;
  else if (row.kind === 'candidate') first = row.id + ' · Candidata (J) · sin intención · ' + row.level;
  else first = '#' + row.id + ' · ' + row.severity + ' · ' + row.level;
  var lines = [first, 'Story: ' + row.story, 'Elemento: ' + row.element, 'Esperado: ' + row.expected, 'Real: ' + row.real];
  if (row.kind === 'candidate') lines.push('Severidad si se confirma: ' + row.severity);
  lines.push('Evidencia: ' + row.evidence, 'Claves: ' + row.keys);
  if (row.kind === 'candidate' && row.question) lines.push('Pregunta abierta: ' + row.question);
  lines.push('Fuente: ' + row.source);
  return lines;
}

function headerLines(component, marks) {
  var h = component.header;
  var lines = [
    component.component + ' · marcas a11y-diff',
    'Informe: ' + component.report + ' @ ' + marks.ref + ' (' + marks.commit + '), generado ' + h.generated + ' · sds/: ' + h.sdsBranch,
    h.summary,
    'Sin datos: ' + h.noData + ' · Cumple: ' + h.passed + ' · No aplica: ' + h.notApplicable
  ];
  if (!component.pending.length) lines.push('J pendientes: ninguno.');
  component.pending.forEach(function (p) {
    lines.push('J pendiente · ' + p.key + ' · ' + p.element + ': ' + p.verdict + '. ' + p.why + ' (Fuente: ' + p.source + ')');
  });
  lines.push('(D) lo decide el código · (J) lo decide el juicio de la skill.');
  return lines;
}

function rgb(hex) {
  return { r: parseInt(hex.slice(1, 3), 16) / 255, g: parseInt(hex.slice(3, 5), 16) / 255, b: parseInt(hex.slice(5, 7), 16) / 255 };
}

function solid(hex) {
  return { type: 'SOLID', color: rgb(hex) };
}

// ---- WRITES: the only code that changes the document (plan.md, fase 5, c). ----
// createFrame and createText make new nodes, named with the prefix before anything else;
// every assignment below is on a node made in the same function; appendChild only moves
// those new nodes; remove() only runs on nodes named a11y-diff/… (removeMark).

/** A new auto-layout frame inside `parent`. The column has fixed width and a position; a card fills the column. */
function newFrame(parent, name, style) {
  var f = figma.createFrame();
  f.name = name;
  parent.appendChild(f);
  f.layoutMode = 'VERTICAL';
  f.itemSpacing = style.spacing;
  f.paddingTop = style.padding;
  f.paddingBottom = style.padding;
  f.paddingLeft = style.padding;
  f.paddingRight = style.padding;
  f.fills = style.fill ? [solid(style.fill)] : [];
  f.strokes = style.stroke ? [solid(COLOR.stroke)] : [];
  if (style.stroke) {
    f.strokeWeight = 1;
    f.dashPattern = style.dashed ? [6, 4] : [];
  }
  f.cornerRadius = style.radius || 0;
  f.clipsContent = false;
  if (style.column) {
    f.resize(WIDTH, 10);
    f.primaryAxisSizingMode = 'AUTO';
    f.counterAxisSizingMode = 'FIXED';
    f.x = style.column.x;
    f.y = style.column.y;
  } else {
    f.layoutSizingHorizontal = 'FILL';
    f.layoutSizingVertical = 'HUG';
  }
  return f;
}

/** A new text inside a card: the first line in bold, the width of the card, the height of its text. */
function newText(parent, name, lines) {
  var t = figma.createText();
  t.name = name;
  parent.appendChild(t);
  t.fontName = FONT;
  t.fontSize = FONT_SIZE;
  t.characters = lines.join('\n');
  t.setRangeFontName(0, lines[0].length, FONT_BOLD);
  t.fills = [solid(COLOR.text)];
  t.layoutSizingHorizontal = 'FILL';
  t.textAutoResize = 'HEIGHT';
  return t;
}

function removeMark(node) {
  if (!isMark(node)) throw new Error('Me niego a quitar «' + node.name + '»: no lleva el prefijo ' + PREFIX + '.');
  node.remove();
}

// ---- Actions ----

async function loadFonts() {
  try {
    await figma.loadFontAsync(FONT);
    await figma.loadFontAsync(FONT_BOLD);
  } catch (e) {
    throw new Error('No puedo cargar la fuente Inter (' + String(e && e.message ? e.message : e) + '). No he escrito nada.');
  }
}

/** Builds the column of one component. If anything fails half way, the new column is removed. */
function buildColumn(parent, component, marks, position) {
  var slug = slugOf(component);
  var base = PREFIX + slug;
  var column = newFrame(parent, base, { spacing: 12, padding: 0, column: position });
  try {
    var header = newFrame(column, base + '/cabecera', { spacing: 0, padding: 12, fill: COLOR.plain, stroke: true, radius: 6 });
    newText(header, base + '/cabecera/texto', headerLines(component, marks));
    component.rows.forEach(function (row) {
      var name = rowLayerName(slug, row);
      var card = newFrame(column, name, { spacing: 0, padding: 12, fill: severityColor(row), stroke: row.kind === 'candidate', dashed: true, radius: 6 });
      newText(card, name + '/texto', cardLines(row));
    });
  } catch (e) {
    removeMark(column);
    // A node made but not yet moved into the column stays where createFrame/createText put it: the current page.
    figma.currentPage.children.filter(function (n) { return n.name.indexOf(base + '/') === 0; }).forEach(removeMark);
    throw new Error('Falló a mitad (' + String(e && e.message ? e.message : e) + '): he quitado la columna a medias.');
  }
  return column;
}

/** «Escribir <Componente>»: checks again, and writes only if the announcement has not changed. */
async function write(marks, index, expect) {
  var res = await check(marks);
  var a = res.items[index];
  if (!a) throw new Error('No hay componente ' + index + ' en el JSON.');
  if (a.problems.length) throw new Error('No escribo ' + a.component + ': ' + a.problems.join(' '));
  if (!expect || a.position.x !== expect.x || a.position.y !== expect.y || a.layers.length !== expect.layers || a.nodes !== expect.nodes || a.replaces !== expect.replaces) {
    throw new Error('Lo que escribiría ya no coincide con el anuncio (posición, capas o capas que quitar). No he escrito nada: vuelve a comprobar y anúncialo otra vez.');
  }
  var component = marks.components[index];
  var parent = a.node.parent;
  var before = fingerprint(figma.currentPage);
  await loadFonts();
  var removed = 0;
  ownMarks(parent, a.slug).tops.forEach(function (n) {
    removed += 1 + (typeof n.findAll === 'function' ? n.findAll(isMark).length : 0);
    removeMark(n);
  });
  var column = buildColumn(parent, component, marks, a.position);
  var written = ownMarks(parent, a.slug).count;
  var cmp = comparePrints(before, fingerprint(figma.currentPage));
  try { figma.viewport.scrollAndZoomIntoView([a.node, column]); } catch (e) { /* only the view */ }
  return {
    component: a.component, slug: a.slug, removed: removed, written: written, expected: a.nodes, layers: a.layers.length,
    position: { x: column.x, y: column.y }, print: cmp
  };
}

/** «Borrar marcas…»: what would be removed. */
function count() {
  var page = figma.currentPage;
  var m = pageMarks(page);
  return {
    page: page.name, total: m.total,
    containers: m.tops.map(function (n) { return n.name; }),
    nested: m.nested.map(function (n) { return n.name; }),
    print: publicPrint(fingerprint(page))
  };
}

/** «Borrar N nodos»: removes the containers, only if the count is still the announced one; then counts again. */
function clear(expect) {
  var page = figma.currentPage;
  var m = pageMarks(page);
  if (m.total !== expect) throw new Error('Ahora hay ' + m.total + ' nodos ' + PREFIX + ', no ' + expect + ' como se anunció. No he borrado nada: vuelve a contar.');
  var before = fingerprint(page);
  m.tops.forEach(removeMark);
  var after = pageMarks(page);
  return {
    page: page.name, removed: m.total - after.total, remaining: after.total,
    nested: after.nested.map(function (n) { return n.name; }),
    print: comparePrints(before, fingerprint(page))
  };
}

function postPage() {
  figma.ui.postMessage({ type: 'page', page: figma.currentPage.name, file: currentFileKey() });
}

function fail(err) {
  figma.ui.postMessage({ type: 'error', message: String(err && err.message ? err.message : err) });
}

if (typeof figma !== 'undefined') {
  figma.showUI(__html__, { width: 420, height: 640, themeColors: true });
  postPage();
  figma.on('currentpagechange', postPage);
  figma.ui.onmessage = function (msg) {
    if (msg.type === 'check') {
      check(msg.marks).then(function (res) { figma.ui.postMessage({ type: 'announce', result: forUi(res) }); }, fail);
    } else if (msg.type === 'write') {
      write(msg.marks, msg.index, msg.expect).then(function (res) { figma.ui.postMessage({ type: 'written', result: res }); }, fail);
    } else if (msg.type === 'count') {
      try { figma.ui.postMessage({ type: 'counted', result: count() }); } catch (e) { fail(e); }
    } else if (msg.type === 'clear') {
      try { figma.ui.postMessage({ type: 'cleared', result: clear(msg.expect) }); } catch (e) { fail(e); }
    } else if (msg.type === 'close') {
      figma.closePlugin();
    }
  };
}

