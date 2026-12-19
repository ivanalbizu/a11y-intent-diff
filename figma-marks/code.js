// a11y-diff-marks: marks the discrepancies of the a11y-intent-diff reports on the canvas
// (phase 5, specs/plan.md «Fase 5: marcar discrepancias en el canvas»).
// This version (subtask 3) is READ-ONLY: it takes marks/<ref>.json (format a11y-diff-marks/1,
// built by `npm run marks`), checks file, frame and page, and builds the announcement of what
// it would write. Nothing in this file changes the document.
// Conservative syntax on purpose, as in figma-plugin/ (no optional chaining, no object spread).

var FORMAT = 'a11y-diff-marks/1';
var PREFIX = 'a11y-diff/';
var GAP = 80;
var NO_DATA = 'sin datos';
// Sibling layers of a component frame (phase 3, plan.md «De dónde sale»).
var INCLUDE_SUFFIX = ' | Accessibility Layer | Web';
var SPEC_SUFFIX = ' | A11y intent';

function sanitizeName(name) {
  return name.replace(/[|]/g, ' ');
}

/** «report/input-field.md» → «input-field»: the name used after the prefix. */
function slugOf(component) {
  return component.report.replace(/^report\//, '').replace(/\.md$/, '');
}

/** Layer name of a row: discrepancies by «#<n>», gaps and candidates by their id (H1, C1). */
function rowLayerName(slug, row) {
  return PREFIX + slug + '/' + (row.kind === 'discrepancy' ? '#' + row.id : row.id);
}

/** Every layer the marks of a component would add: container, header and one card per row. */
function plannedLayers(component) {
  var slug = slugOf(component);
  var names = [PREFIX + slug, PREFIX + slug + '/cabecera'];
  component.rows.forEach(function (r) { names.push(rowLayerName(slug, r)); });
  return names;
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

/** Marks of this component already on the frame's parent: each container plus its prefixed descendants. */
function existingMarks(parent, slug) {
  var own = PREFIX + slug;
  var count = 0;
  parent.children.forEach(function (n) {
    if (n.name !== own && n.name.indexOf(own + '/') !== 0) return;
    count += 1;
    if (typeof n.findAll === 'function') {
      count += n.findAll(function (d) { return d.name.indexOf(PREFIX) === 0; }).length;
    }
  });
  return count;
}

/** Where the column would go: GAP px right of the rightmost of the frame and its two sibling layers, top-aligned. */
function columnPosition(frame) {
  var siblings = frame.parent.children.filter(function (n) {
    return n.name === frame.name + SPEC_SUFFIX || n.name === sanitizeName(frame.name) + INCLUDE_SUFFIX;
  });
  var right = frame.x + frame.width;
  siblings.forEach(function (n) { right = Math.max(right, n.x + n.width); });
  return { x: Math.round(right + GAP), y: Math.round(frame.y), siblings: siblings.map(function (n) { return n.name; }) };
}

/** The announcement for one component: what would be written, where, and why it cannot be yet. */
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
    kinds: kinds,
    pending: component.pending.length,
    replaces: 0,
    problems: []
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
  a.parent = node.parent.type === 'SECTION' ? 'la sección «' + node.parent.name + '»' : 'la página';
  a.position = columnPosition(node);
  a.replaces = existingMarks(node.parent, slug);
  return a;
}

async function check(marks) {
  var problem = shapeProblem(marks);
  if (problem) throw new Error(problem);
  var fileKey = currentFileKey();
  var items = [];
  for (var i = 0; i < marks.components.length; i++) items.push(await announce(marks.components[i], fileKey));
  return { ref: marks.ref, commit: marks.commit, generatedAt: marks.generatedAt, file: fileKey, page: figma.currentPage.name, items: items };
}

function postPage() {
  figma.ui.postMessage({ type: 'page', page: figma.currentPage.name, file: currentFileKey() });
}

if (typeof figma !== 'undefined') {
  figma.showUI(__html__, { width: 420, height: 600, themeColors: true });
  postPage();
  figma.on('currentpagechange', postPage);
  figma.ui.onmessage = function (msg) {
    if (msg.type === 'check') {
      check(msg.marks).then(
        function (res) { figma.ui.postMessage({ type: 'announce', result: res }); },
        function (err) { figma.ui.postMessage({ type: 'error', message: String(err && err.message ? err.message : err) }); }
      );
    } else if (msg.type === 'close') {
      figma.closePlugin();
    }
  };
}
