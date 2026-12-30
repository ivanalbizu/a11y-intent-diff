// sds-tokens-export: reads the local variables of the open file and hands them to its window
// as JSON, in the format of sds/scripts/tokens/tokens.json.
// Read-only: nothing in this file changes the document.
//
// Adapted from figma/sds, scripts/tokens/figma-plugin-token-json/code.js
// (MIT License, Copyright (c) 2024 Figma; see LICENSE). What changes, and why:
//   - It does not read styles. The original does, and the «Blur» ones have no color:
//     it fails there, before opening its window (seen in its code and in a simulated Figma,
//     never run in the real one).
//   - An alias to a variable that is gone does not stop it: it is exported and listed.
//   - Namespace com.figma.sds, the one tokens.json and app.mjs use (the original writes org.sds).
//   - Async variables API, and a window with a summary, a fingerprint and a download button.
// Conservative syntax on purpose (no optional chaining, no object spread).

var NAMESPACE = 'com.figma.sds';
var PREFIX = '@';
var FILE_NAME = 'tokens-figma.json';
var EXPECTED_FILE = 'FMe5iWsIxSfRnhgJNjcCXw';
var TYPES = ['COLOR', 'FLOAT', 'STRING'];

// ---------- As in figma/sds ----------

function sanitizeName(name) {
  return name
    .replace(/[^a-zA-Z0-9 ]/g, '')
    .replace(/^ +/, '')
    .replace(/ +$/, '')
    .replace(/ +/g, '_')
    .toLowerCase();
}

function uniqueKeyIdMaps(nodes, idKey, prefix) {
  var idToKey = {};
  var keyToId = {};
  nodes.forEach(function (node) {
    var key = sanitizeName(node.name);
    var int = 2;
    var uniqueKey = prefix + key;
    while (keyToId[uniqueKey]) {
      uniqueKey = prefix + key + '_' + int;
      int++;
    }
    keyToId[uniqueKey] = node[idKey];
    idToKey[node[idKey]] = uniqueKey;
  });
  return { idToKey: idToKey, keyToId: keyToId };
}

function rgbToHex(color) {
  var toHex = function (value) {
    var hex = Math.round(value * 255).toString(16);
    return hex.length === 1 ? '0' + hex : hex;
  };
  var hex = [toHex(color.r), toHex(color.g), toHex(color.b)];
  if (color.a !== undefined && color.a !== 1) hex.push(toHex(color.a));
  return '#' + hex.join('');
}

function typeOf(name, resolvedType) {
  if (resolvedType === 'COLOR') return 'color';
  if (resolvedType === 'FLOAT') return /\/?weight/i.test(name) ? 'fontWeight' : 'number';
  return /\/?family/i.test(name) ? 'fontFamily' : 'unknown';
}

// ---------- Export ----------

function isAlias(value) {
  return Boolean(value) && value.type === 'VARIABLE_ALIAS';
}

/** Every variable an alias points to, by id. `local` says if it is still in this file; null if it is gone. */
async function readTargets(variables) {
  var targets = {};
  variables.forEach(function (v) {
    targets[v.id] = { name: v.name, collection: v.variableCollectionId, local: true };
  });
  for (var i = 0; i < variables.length; i++) {
    var values = variables[i].valuesByMode;
    var modeIds = Object.keys(values);
    for (var j = 0; j < modeIds.length; j++) {
      var value = values[modeIds[j]];
      if (!isAlias(value) || targets[value.id] !== undefined) continue;
      var found = null;
      try { found = await figma.variables.getVariableByIdAsync(value.id); } catch (e) { found = null; }
      targets[value.id] = found ? { name: found.name, collection: found.variableCollectionId, local: false } : null;
    }
  }
  return targets;
}

function valueToJSON(value, resolvedType, idToKey, targets) {
  if (value === undefined) return '{sin datos}';
  if (isAlias(value)) {
    var target = targets[value.id];
    if (!target) return '{sin datos.' + value.id + '}';
    return '{' + (idToKey[target.collection] || PREFIX + 'otra coleccion') + '.' + target.name.replace(/\//g, '.') + '}';
  }
  return resolvedType === 'COLOR' ? rgbToHex(value) : value;
}

function collectionAsJSON(collection, byId, idToKey, targets) {
  var modes = uniqueKeyIdMaps(collection.modes, 'modeId', '');
  var modeKeys = Object.keys(modes.keyToId);
  var out = {};
  out.$extensions = {};
  out.$extensions[NAMESPACE] = { figmaId: collection.id, modes: modeKeys };
  collection.variableIds.forEach(function (id) {
    var v = byId[id];
    if (!v || TYPES.indexOf(v.resolvedType) < 0) return;
    var node = out;
    v.name.split('/').forEach(function (group) {
      var key = group.split(/[^\da-zA-Z]+/).join('-').toLowerCase();
      node[key] = node[key] || {};
      node = node[key];
    });
    var perMode = {};
    modeKeys.forEach(function (key) {
      perMode[key] = valueToJSON(v.valuesByMode[modes.keyToId[key]], v.resolvedType, idToKey, targets);
    });
    node.$type = typeOf(v.name, v.resolvedType);
    node.$value = perMode[modeKeys[0]];
    node.$description = v.description || '';
    node.$extensions = {};
    node.$extensions[NAMESPACE] = { figmaId: id, modes: perMode };
  });
  return out;
}

/** Aliases whose variable is no longer in this file: «Background/Brand/Default · Brand B Light → Brand B/800». */
function lostAliases(variables, collections, targets) {
  var lost = [];
  variables.forEach(function (v) {
    var collection = collections.filter(function (c) { return c.id === v.variableCollectionId; })[0];
    if (!collection) return;
    collection.modes.forEach(function (mode) {
      var value = v.valuesByMode[mode.modeId];
      if (!isAlias(value)) return;
      var target = targets[value.id];
      if (target && target.local) return;
      lost.push(v.name + ' · ' + mode.name + ' → ' + (target ? target.name : value.id + ' (Figma no la encuentra)'));
    });
  });
  return lost;
}

/** Short FNV-1a hash of the exported text: equal text, equal fingerprint. */
function fingerprint(text) {
  var hash = 0x811c9dc5;
  for (var i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return ('0000000' + hash.toString(16)).slice(-8);
}

async function exportVariables() {
  var collections = await figma.variables.getLocalVariableCollectionsAsync();
  var variables = await figma.variables.getLocalVariablesAsync();
  if (!collections.length) throw new Error('Este archivo no tiene variables propias.');
  var byId = {};
  variables.forEach(function (v) { byId[v.id] = v; });
  var targets = await readTargets(variables);
  var idToKey = uniqueKeyIdMaps(collections, 'id', PREFIX).idToKey;

  var json = {};
  collections.forEach(function (c) { json[idToKey[c.id]] = collectionAsJSON(c, byId, idToKey, targets); });
  var text = JSON.stringify(json, null, 2);

  var fileKey = null;
  try { fileKey = figma.fileKey || null; } catch (e) { fileKey = null; }
  return {
    type: 'result',
    fileName: FILE_NAME,
    text: text,
    fingerprint: fingerprint(text),
    file: figma.root.name,
    fileCheck: fileKey === null ? 'unknown' : fileKey === EXPECTED_FILE ? 'expected' : 'other',
    total: variables.length,
    collections: collections.map(function (c) {
      return { name: c.name, count: c.variableIds.length, modes: c.modes.map(function (m) { return m.name; }) };
    }),
    lost: lostAliases(variables, collections, targets)
  };
}

function run() {
  exportVariables().then(
    function (result) { figma.ui.postMessage(result); },
    function (err) { figma.ui.postMessage({ type: 'error', message: String(err && err.message ? err.message : err) }); }
  );
}

if (typeof figma !== 'undefined') {
  figma.showUI(__html__, { width: 440, height: 600, themeColors: true });
  figma.ui.onmessage = function (msg) { if (msg.type === 'read') run(); };
  run();
}
