// Contrast of the color tokens (phase 5, plan.md «Fase 5: contraste de los tokens»).
// Reads the Figma variables that sds/ already has exported (tokens.json), resolves aliases
// and modes, checks that theme.css says the same and computes the WCAG contrast of every
// «on-X» pair. Deterministic: no Figma, no browser, no severity.

import { execFile } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { NO_DATA, PROJECT } from './intent.ts';

const TOKENS_FILE = 'sds/scripts/tokens/tokens.json';
const CSS_FILE = 'sds/src/theme.css';
const REPORT_FILE = 'report/tokens/contrast.md';
const EXTENSION = 'com.figma.sds';
const CSS_PREFIX = '--sds-color-';

/** Figma modes that app.mjs writes to theme.css, and how they read in the report. */
export const CSS_MODES = { sds_light: 'claro', sds_dark: 'oscuro' } as const;
type CssMode = keyof typeof CSS_MODES;

export const MIN_TEXT = 4.5; // WCAG 1.4.3, normal text: a token does not know its font size.
export const MIN_ICON = 3; // WCAG 1.4.11

// ---------- Color math ----------

/** Red, green and blue from 0 to 255; alpha from 0 to 1. */
export type Rgba = [number, number, number, number];

export function parseHex(hex: string): Rgba {
  const m = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(hex.trim());
  if (!m) throw new Error(`Color «${hex}» no reconocido: se esperaba #rgb, #rrggbb o #rrggbbaa`);
  const h = m[1].length === 3 ? [...m[1]].map((c) => c + c).join('') : m[1];
  const byte = (i: number) => parseInt(h.slice(i, i + 2), 16);
  return [byte(0), byte(2), byte(4), h.length === 8 ? byte(6) / 255 : 1];
}

/** What is seen when `top` is painted over an opaque `bottom`. */
export function over(top: Rgba, bottom: Rgba): Rgba {
  const mix = (i: 0 | 1 | 2) => top[i] * top[3] + bottom[i] * (1 - top[3]);
  return [mix(0), mix(1), mix(2), 1];
}

/** WCAG relative luminance: each channel made linear, then weighted by how bright the eye sees it. */
export function luminance([r, g, b]: Rgba): number {
  const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
}

/** WCAG contrast, from 1 to 21. Transparent colors are mixed first: background over page, foreground over that. */
export function contrast(foreground: Rgba, background: Rgba, page: Rgba): number {
  const bg = over(background, page);
  const [hi, lo] = [luminance(over(foreground, bg)), luminance(bg)].sort((a, b) => b - a);
  return (hi + 0.05) / (lo + 0.05);
}

/** Two decimals, always cut: 4.499 is shown as 4,49, never as a passing 4,50. */
export const ratioText = (n: number) => (Math.floor(n * 100 + 1e-9) / 100).toFixed(2).replace('.', ',');

// ---------- Tokens ----------

export interface TokenColor {
  /** #rrggbb or #rrggbbaa; null if the alias does not resolve. */
  hex: string | null;
  /** The primitive it points to («Red.500»), or the literal color. */
  alias: string;
}
/** Semantic tokens by CSS-like name («text-danger-on-danger»), each with its color per mode. */
export type Tokens = Map<string, Record<string, TokenColor>>;

interface RawToken {
  $value: string;
  $extensions?: Record<string, { modes?: Record<string, string> }>;
}
type RawGroup = { [key: string]: RawGroup | RawToken };

const isToken = (n: unknown): n is RawToken => typeof n === 'object' && n !== null && '$value' in n;
/** How sds/ writes a group name as a key: «Brand B» → «brand-b». */
const safeKey = (name: string) => name.split(/[^\da-zA-Z]+/).join('-').toLowerCase();

/** «{@color_primitives.Brand B.100}» → its token. Aliases keep Figma's spelling; keys are lower case. */
function lookup(data: RawGroup, ref: string): RawToken | null {
  let node: unknown = data;
  for (const part of ref.slice(1, -1).split('.')) {
    const group = node as RawGroup | undefined;
    node = group?.[part] ?? group?.[safeKey(part)];
  }
  return isToken(node) ? node : null;
}

function resolve(data: RawGroup, value: string): TokenColor {
  const alias = value.replace(/^\{@color_primitives\.(.+)\}$/, '$1');
  const seen = new Set<string>();
  let current = value;
  while (current.startsWith('{')) {
    if (seen.has(current)) return { hex: null, alias };
    seen.add(current);
    const next = lookup(data, current);
    if (!next) return { hex: null, alias };
    current = next.$value;
  }
  return { hex: current.toLowerCase(), alias };
}

export function readTokens(data: unknown): Tokens {
  const root = (data as RawGroup)['@color'];
  if (!root || isToken(root)) throw new Error(`${TOKENS_FILE}: no encuentro la colección «@color»`);
  const tokens: Tokens = new Map();
  const walk = (group: RawGroup, path: string[]) => {
    for (const [key, node] of Object.entries(group)) {
      if (key.startsWith('$')) continue;
      if (!isToken(node)) { walk(node, [...path, key]); continue; }
      const modes = node.$extensions?.[EXTENSION]?.modes ?? {};
      tokens.set(
        [...path, key].join('-').replace(/_/g, '-'),
        Object.fromEntries(Object.entries(modes).map(([mode, value]) => [mode, resolve(data as RawGroup, value)])),
      );
    }
  };
  walk(root, []);
  return tokens;
}

export const modesOf = (tokens: Tokens) => [...new Set([...tokens.values()].flatMap((t) => Object.keys(t)))];

// ---------- Figma against theme.css ----------

/** Declarations of theme.css per mode. Dark inherits what it does not redefine. */
function cssColors(css: string): Record<CssMode, Map<string, string>> {
  const start = css.indexOf('@media (prefers-color-scheme: dark)');
  if (start < 0) throw new Error(`${CSS_FILE}: no encuentro el bloque del modo oscuro`);
  let end = css.indexOf('{', start) + 1;
  for (let depth = 1; depth > 0 && end < css.length; end++) depth += css[end] === '{' ? 1 : css[end] === '}' ? -1 : 0;
  const declared = (text: string) =>
    [...text.matchAll(/(--sds-color-[\w-]+)\s*:\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()] as const);
  const light = new Map(declared(css.slice(0, start) + css.slice(end)));
  return { sds_light: light, sds_dark: new Map([...light, ...declared(css.slice(start, end))]) };
}

export interface CssDifference {
  token: string;
  mode: CssMode;
  figma: string;
  css: string;
}

export function compareWithCss(tokens: Tokens, css: string): CssDifference[] {
  const byMode = cssColors(css);
  const out: CssDifference[] = [];
  for (const mode of Object.keys(CSS_MODES) as CssMode[]) {
    const vars = byMode[mode];
    const valueOf = (name: string) => {
      let value = vars.get(name);
      for (let hops = 0; value?.startsWith('var(') && hops < 10; hops++) value = vars.get(value.slice(4, -1).trim());
      return value?.toLowerCase();
    };
    for (const [token, colors] of tokens) {
      const figma = colors[mode]?.hex ?? null;
      const inCss = valueOf(CSS_PREFIX + token);
      const same = figma && inCss?.startsWith('#') && parseHex(figma).join() === parseHex(inCss).join();
      if (!same) out.push({ token, mode, figma: figma ?? NO_DATA, css: inCss ?? NO_DATA });
    }
  }
  return out;
}

// ---------- Pairs ----------

export interface Pair {
  foreground: string;
  background: string;
  min: number;
}

export interface PairResult extends Pair {
  mode: string;
  fg: TokenColor;
  bg: TokenColor;
  /** null when a color does not resolve. */
  ratio: number | null;
}

/** «text-danger-on-danger-secondary» goes on «background-danger-secondary» and its hover. */
export function onPairs(tokens: Tokens): Pair[] {
  const pairs: Pair[] = [];
  for (const foreground of tokens.keys()) {
    const m = /^(text|icon)-([a-z]+)-on-\2(-secondary|-tertiary)?$/.exec(foreground);
    if (!m || m[2] === 'disabled') continue; // WCAG exempts inactive controls.
    const [, kind, family, level] = m;
    for (const end of level ? [level, `${level}-hover`] : ['-default', '-hover']) {
      const background = `background-${family}${end}`;
      if (tokens.has(background)) pairs.push({ foreground, background, min: kind === 'text' ? MIN_TEXT : MIN_ICON });
    }
  }
  return pairs;
}

const SURFACES = ['background-default-default', 'background-default-secondary', 'background-default-tertiary'];

/** Text whose name does not say its background, on each generic surface. Information, not failures. */
export function surfacePairs(tokens: Tokens): Pair[] {
  return [...tokens.keys()]
    .filter((t) => /^text-(?!disabled|utilities)[a-z]+-(default|secondary|tertiary)$/.test(t))
    .flatMap((foreground) => SURFACES.map((background) => ({ foreground, background, min: MIN_TEXT })));
}

export function measure(tokens: Tokens, pairs: Pair[], mode: string): PairResult[] {
  const missing: TokenColor = { hex: null, alias: NO_DATA };
  const colorOf = (name: string) => tokens.get(name)?.[mode] ?? missing;
  const page = colorOf('background-default-default').hex;
  return pairs.map((p) => {
    const [fg, bg] = [colorOf(p.foreground), colorOf(p.background)];
    const ratio = fg.hex && bg.hex && page ? contrast(parseHex(fg.hex), parseHex(bg.hex), parseHex(page)) : null;
    return { ...p, mode, fg, bg, ratio };
  });
}

export const fails = (r: PairResult) => r.ratio !== null && r.ratio < r.min;

// ---------- Command ----------

const modeName = (mode: string) => (mode in CSS_MODES ? CSS_MODES[mode as CssMode] : mode);
const colorText = (c: TokenColor) => (c.hex ? `${c.hex} (${c.alias})` : `${NO_DATA}: ${c.alias} no existe`);
const minText = (n: number) => String(n).replace('.', ',');

async function sdsVersion(): Promise<string> {
  const git = async (...args: string[]) =>
    (await promisify(execFile)('git', ['-C', `${PROJECT}sds`, ...args])).stdout.trim();
  try {
    return `rama \`${await git('rev-parse', '--abbrev-ref', 'HEAD')}\`, commit \`${await git('rev-parse', '--short', 'HEAD')}\``;
  } catch {
    return NO_DATA;
  }
}

function report(tokens: Tokens, differences: CssDifference[], version: string): string {
  const pairs = onPairs(tokens);
  const inCss = Object.keys(CSS_MODES);
  const table = (rows: PairResult[]) => [
    '| Modo | Texto o icono | Fondo | Real | Mínimo |',
    '| --- | --- | --- | --- | --- |',
    ...rows.map((r) => `| ${modeName(r.mode)} | \`${r.foreground}\` ${colorText(r.fg)} | \`${r.background}\` ${colorText(r.bg)} | ${r.ratio === null ? NO_DATA : ratioText(r.ratio)} | ${minText(r.min)} |`),
  ];
  const onX = inCss.flatMap((mode) => measure(tokens, pairs, mode));
  const lines = [
    '# Contraste de los tokens de color', '',
    `- **Generado:** ${new Date().toISOString().slice(0, 10)} con \`npm run tokens -- --write\` · \`sds/\`: ${version}`,
    `- **Fuente:** \`${TOKENS_FILE}\` (variables de Figma). Todo es determinista (D) y sin severidad.`,
    '- **Mínimos:** 4,5 para texto y 3 para iconos. El token no sabe el tamaño de la letra: con texto grande bastaría 3.',
    '- **Cifras** recortadas a dos decimales, nunca redondeadas hacia arriba.', '',
    '## Parejas `on-X` que no llegan', '',
    `${onX.filter(fails).length} de ${onX.length} (${pairs.length} parejas en ${inCss.length} modos).`, '',
    ...table(onX.filter(fails)), '',
    '## Figma frente a `theme.css`', '',
    ...(differences.length
      ? ['| Token | Modo | Figma | CSS |', '| --- | --- | --- | --- |', ...differences.map((d) => `| \`${d.token}\` | ${modeName(d.mode)} | ${d.figma} | ${d.css} |`)]
      : [`Sin diferencias: ${tokens.size} tokens en ${inCss.length} modos.`]), '',
  ];
  for (const mode of modesOf(tokens).filter((m) => !inCss.includes(m))) {
    const rows = measure(tokens, pairs, mode);
    lines.push(`## Modo \`${mode}\`: no llega al CSS`, '',
      `No suma a los fallos. ${rows.filter(fails).length} no llegan y ${rows.filter((r) => r.ratio === null).length} sin datos, de ${rows.length}.`, '',
      ...table(rows.filter((r) => fails(r) || r.ratio === null)), '');
  }
  lines.push('## Qué texto se lee sobre cada superficie', '',
    'Informa, no son fallos: el nombre del token no dice sobre qué fondo va. **No** marca lo que no llega a 4,5.', '');
  for (const mode of inCss) {
    const rows = measure(tokens, surfacePairs(tokens), mode);
    lines.push(`### Modo ${modeName(mode)}`, '', `| Texto | ${SURFACES.map((s) => `\`${s}\``).join(' | ')} |`, `| --- |${' --- |'.repeat(SURFACES.length)}`);
    for (const text of new Set(rows.map((r) => r.foreground))) {
      const cells = rows.filter((r) => r.foreground === text)
        .map((r) => (r.ratio === null ? NO_DATA : fails(r) ? `**No** · ${ratioText(r.ratio)}` : ratioText(r.ratio)));
      lines.push(`| \`${text}\` | ${cells.join(' | ')} |`);
    }
    lines.push('');
  }
  lines.push('## Sin comprobar', '',
    '- Tokens `disabled`: WCAG exime a los controles inactivos. Usarlos en algo activo sí es un fallo, y eso solo se ve en el navegador.',
    '- Bordes: si hacen falta para identificar el control es juicio (J).',
    '- Tokens `utilities`: el nombre no dice con qué van.');
  return lines.join('\n') + '\n';
}

export async function tokenContrast(opts: { write?: boolean } = {}): Promise<string> {
  const read = async (file: string) => {
    try {
      return await readFile(`${PROJECT}${file}`, 'utf8');
    } catch {
      throw new Error(`No puedo leer ${file}. ¿Está el clon de sds/?`);
    }
  };
  const tokens = readTokens(JSON.parse(await read(TOKENS_FILE)));
  const differences = compareWithCss(tokens, await read(CSS_FILE));
  const pairs = onPairs(tokens);

  const lines = [
    `${tokens.size} tokens de color · modos: ${modesOf(tokens).join(', ')}`,
    `Figma frente a theme.css: ${differences.length ? `${differences.length} diferencias` : 'sin diferencias'}`,
    ...differences.slice(0, 10).map((d) => `- ${d.token} · ${modeName(d.mode)} · Figma ${d.figma} | CSS ${d.css}`),
  ];
  if (differences.length > 10) lines.push(`- … y ${differences.length - 10} más`);
  for (const mode of modesOf(tokens)) {
    const rows = measure(tokens, pairs, mode);
    const bad = rows.filter(fails);
    const noData = rows.filter((r) => r.ratio === null);
    const known = mode in CSS_MODES;
    lines.push('', `${modeName(mode)}${known ? '' : ' (no llega al CSS, no suma)'}: ${bad.length} de ${rows.length} parejas on-X no llegan${noData.length ? ` · ${noData.length} sin datos` : ''}`);
    if (known) for (const r of bad) lines.push(`- ${r.foreground} ${colorText(r.fg)} sobre ${r.background} ${colorText(r.bg)}: ${ratioText(r.ratio!)}, mínimo ${minText(r.min)}`);
  }
  if (opts.write) {
    await mkdir(`${PROJECT}report/tokens`, { recursive: true });
    await writeFile(`${PROJECT}${REPORT_FILE}`, report(tokens, differences, await sdsVersion()));
    lines.push('', `Guardado en ${REPORT_FILE}`);
  }
  return lines.join('\n');
}
