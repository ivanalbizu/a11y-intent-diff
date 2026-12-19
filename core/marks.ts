// Builds marks/<ref>.json (format a11y-diff-marks/1) for the figma-marks plugin
// (phase 5, plan.md «Fase 5: marcar discrepancias en el canvas»).
// Reads report/<c>.md and intent/<c>.json from a git ref with `git show`, without
// checking it out. Deterministic: it copies what the reports say, checks their
// counts against «Resumen» and adds no judgement. If anything fails, it writes nothing.

import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { promisify } from 'node:util';
import { PROJECT } from './intent.ts';

const FORMAT = 'a11y-diff-marks/1';
const EVIDENCE_MAX = 140;
const TAIL_MIN = 30;
const NO_DATA = 'sin datos';

export type MarkKind = 'discrepancy' | 'gap' | 'candidate';

export interface MarkRow {
  id: string;
  kind: MarkKind;
  level: string;
  story: string;
  element: string;
  expected: string;
  real: string;
  severity: string;
  /** The report's Evidencia, shortened (see shorten). The full text is in `source`. */
  evidence: string;
  /** The report's «Claves (tipo)», as is: each key with its type, D or J. */
  keys: string;
  /** Candidates only: the open question the report leaves under the table. */
  question?: string;
  source: string;
}

export interface PendingJudgement {
  key: string;
  story: string;
  element: string;
  real: string;
  verdict: string;
  why: string;
  source: string;
}

export interface ComponentMarks {
  component: string;
  report: string;
  figma: { file: string; frame: { id: string; name: string } };
  header: {
    generated: string;
    sdsBranch: string;
    summary: string;
    counts: { discrepancies: number; high: number; medium: number; low: number; gaps: number; candidates: number; pending: number };
    noData: number;
    passed: number;
    notApplicable: number;
  };
  rows: MarkRow[];
  pending: PendingJudgement[];
}

export interface MarksFile {
  format: typeof FORMAT;
  ref: string;
  commit: string;
  generatedAt: string;
  components: ComponentMarks[];
}

const SECTIONS = {
  summary: 'Resumen',
  discrepancies: 'Discrepancias',
  gaps: 'Huecos entre intención y sistema',
  candidates: 'Candidatas sin intención',
  judgement: 'Juicio',
  noData: 'Sin datos',
  passed: 'Cumple o no aplica',
} as const;

const SECTION_OF: Record<MarkKind, string> = {
  discrepancy: SECTIONS.discrepancies,
  gap: SECTIONS.gaps,
  candidate: SECTIONS.candidates,
};

const ROW_COLUMNS =['#', 'Nivel', 'Story', 'Elemento', 'Esperado', 'Real', 'Severidad', 'Evidencia', 'Claves (tipo)'];
const JUDGEMENT_COLUMNS = ['Clave', 'Story', 'Elemento', 'Esperado', 'Real', 'Veredicto', 'Por qué'];
const SEVERITY_RANK: Record<string, number> = { Alta: 3, Media: 2, Baja: 1 };

const run = promisify(execFile);

async function git(...args: string[]): Promise<string> {
  return (await run('git', args, { cwd: PROJECT, maxBuffer: 16 << 20 })).stdout;
}

/** Any field for the canvas: no Markdown backticks (they would show as is), spaces collapsed. */
export const plain = (text: string) => text.replace(/`/g, '').replace(/\s+/g, ' ').trim();

/**
 * Evidence for a card: plain, at most `max` characters, cut between words, with «…».
 * A last sentence fragment (after «. » or «; ») shorter than TAIL_MIN, such as «docs-show:»
 * or «Nivel J», says nothing on its own and is dropped. No punctuation is left before «…».
 */
export function shorten(text: string, max = EVIDENCE_MAX): string {
  const p = plain(text);
  if (p.length <= max) return p;
  const cut = p.slice(0, max - 1);
  const space = cut.lastIndexOf(' ');
  let kept = space > 0 ? cut.slice(0, space) : cut;
  const end = Math.max(kept.lastIndexOf('. '), kept.lastIndexOf('; '));
  if (end >= 0 && kept.length - (end + 2) < TAIL_MIN) kept = kept.slice(0, end + 1);
  return kept.replace(/[\s,;:·.]+$/, '') + '…';
}

/** Lines of each «## » section; the lines before the first one go under ''. */
function sections(md: string): Map<string, string[]> {
  const map = new Map<string, string[]>([['', []]]);
  let current = '';
  for (const line of md.split('\n')) {
    const h = /^## (.+)$/.exec(line);
    if (h) map.set((current = h[1].trim()), []);
    else map.get(current)!.push(line);
  }
  return map;
}

/** Cells of a Markdown table row; «\|» is a literal pipe. */
function cells(line: string): string[] {
  const inner = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return inner.split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
}

/** Data rows of the section's table, checked against its header. «Ninguno.» means no rows. */
function table(lines: string[], columns: string[], where: string, problems: string[]): string[][] {
  const rows = lines.filter((l) => l.trim().startsWith('|'));
  if (!rows.length) {
    if (!lines.some((l) => /^Ninguno\.?$/.test(l.trim()))) problems.push(`${where}: ni tabla ni «Ninguno»`);
    return [];
  }
  const header = cells(rows[0]);
  if (header.join('|') !== columns.join('|')) {
    problems.push(`${where}: cabecera «${header.join(' | ')}», se esperaba «${columns.join(' | ')}»`);
    return [];
  }
  const data: string[][] = [];
  for (const row of rows.slice(2)) {
    const c = cells(row);
    if (c.length !== columns.length) problems.push(`${where}: fila «${c[0]}» con ${c.length} columnas, se esperaban ${columns.length}`);
    else data.push(c);
  }
  return data;
}

const listCount = (lines: string[]) => lines.filter((l) => /^- /.test(l)).length;

function parseReport(md: string, slug: string, ref: string, problems: string[]) {
  const report = `report/${slug}.md`;
  const where = (s: string) => `${report} @ ${ref}, «${s}»`;
  const secs = sections(md);
  for (const name of Object.values(SECTIONS)) if (!secs.has(name)) problems.push(`${report} @ ${ref}: falta la sección «${name}»`);
  const sec = (name: string) => secs.get(name) ?? [];

  const generated = /\*\*Generado:\*\*\s*(\d{4}-\d{2}-\d{2}).*en la rama `([^`]+)`/.exec(sec('').join('\n'));
  if (!generated) problems.push(`${report} @ ${ref}: no encuentro la línea «Generado» con fecha y rama de sds/`);

  const summary = sec(SECTIONS.summary).find((l) => l.trim()) ?? '';
  const m = /(\d+) discrepancias? por causa: (\d+) Alta · (\d+) Media · (\d+) Baja\. Además: (\d+) huecos? sin severidad · (\d+) candidatas? · (\d+) J pendientes?/.exec(summary);
  if (!m) problems.push(`${where(SECTIONS.summary)}: no reconozco «${summary.slice(0, 80)}»`);
  const [discrepancies, high, medium, low, gaps, candidates, pending] = m ? m.slice(1).map(Number) : [0, 0, 0, 0, 0, 0, 0];

  const source = (id: string) => `${report} #${id} @ ${ref}`;
  const toRow = (kind: MarkKind) => (raw: string[]): MarkRow => {
    const c = raw.map(plain);
    return {
      id: c[0], kind, level: c[1], story: c[2], element: c[3], expected: c[4], real: c[5], severity: c[6],
      evidence: shorten(c[7]), keys: c[8], source: source(c[0]),
    };
  };
  const rows = [
    ...table(sec(SECTIONS.discrepancies), ROW_COLUMNS, where(SECTIONS.discrepancies), problems).map(toRow('discrepancy')),
    ...table(sec(SECTIONS.gaps), ROW_COLUMNS, where(SECTIONS.gaps), problems).map(toRow('gap')),
    ...table(sec(SECTIONS.candidates), ROW_COLUMNS, where(SECTIONS.candidates), problems).map(toRow('candidate')),
  ];

  // Open questions under the candidates' table: «**Pregunta abierta:** C1: …».
  for (const line of sec(SECTIONS.candidates)) {
    if (line.trim().startsWith('|')) continue;
    const q = /(C\d+):\s*(.+)$/.exec(line.replace(/\*\*Preguntas? abiertas?:\*\*/, '').trim());
    const row = q && rows.find((r) => r.kind === 'candidate' && r.id === q[1]);
    if (row) row.question = plain(q[2]);
  }
  for (const r of rows) if (r.kind === 'candidate' && !r.question) r.question = NO_DATA;

  const judgement = table(sec(SECTIONS.judgement), JUDGEMENT_COLUMNS, where(SECTIONS.judgement), problems);
  const pendingRows: PendingJudgement[] = judgement
    .map((raw) => raw.map(plain))
    .filter((c) => /^Pendiente/i.test(c[5]))
    .map((c) => ({ key: c[0], story: c[1], element: c[2], real: c[4], verdict: c[5], why: c[6], source: `${report} «Juicio» ${c[0]} @ ${ref}` }));

  // Checks against «Resumen». Discrepancies count by cause (1a and 1b are cause 1),
  // each cause with the highest severity of its rows.
  const seen = new Set<string>();
  const causes = new Map<string, number>();
  for (const r of rows) {
    if (seen.has(r.id)) problems.push(`${where(SECTION_OF[r.kind])}: el # «${r.id}» se repite`);
    seen.add(r.id);
    if (r.kind === 'discrepancy') {
      const cause = /^(\d+)[a-z]?$/.exec(r.id)?.[1];
      const rank = SEVERITY_RANK[r.severity.split(/[\s·]/)[0]];
      if (!cause) problems.push(`${where(SECTIONS.discrepancies)}: «${r.id}» no es un # de discrepancia (número y letra opcional)`);
      if (!rank) problems.push(`${where(SECTIONS.discrepancies)}: #${r.id} con severidad «${r.severity}», fuera de Alta, Media y Baja`);
      if (cause && rank) causes.set(cause, Math.max(causes.get(cause) ?? 0, rank));
    }
    if (r.kind === 'gap' && !/^H\d+$/.test(r.id)) problems.push(`${where(SECTIONS.gaps)}: «${r.id}» no es un # de hueco (H<n>)`);
    if (r.kind === 'gap' && !r.severity.startsWith('Sin severidad')) problems.push(`${where(SECTIONS.gaps)}: #${r.id} con severidad «${r.severity}»`);
    if (r.kind === 'candidate' && !/^C\d+$/.test(r.id)) problems.push(`${where(SECTIONS.candidates)}: «${r.id}» no es un # de candidata (C<n>)`);
  }
  const ranks = [...causes.values()];
  const count = (kind: MarkKind) => rows.filter((r) => r.kind === kind).length;
  const expect = (label: string, real: number, wanted: number) => {
    if (m && real !== wanted) problems.push(`${report} @ ${ref}: ${label}: ${real} en las tablas, ${wanted} en «Resumen»`);
  };
  expect('causas de discrepancia', causes.size, discrepancies);
  expect('causas Alta', ranks.filter((r) => r === 3).length, high);
  expect('causas Media', ranks.filter((r) => r === 2).length, medium);
  expect('causas Baja', ranks.filter((r) => r === 1).length, low);
  expect('huecos', count('gap'), gaps);
  expect('candidatas', count('candidate'), candidates);
  expect('J pendientes', pendingRows.length, pending);

  const passedText = sec(SECTIONS.passed).join('\n');
  return {
    header: {
      generated: generated?.[1] ?? NO_DATA,
      sdsBranch: generated?.[2] ?? NO_DATA,
      summary: plain(summary),
      counts: { discrepancies, high, medium, low, gaps, candidates, pending },
      noData: listCount(sec(SECTIONS.noData)),
      passed: Number(/\*\*Cumplen \((\d+)\)/.exec(passedText)?.[1] ?? 0),
      notApplicable: Number(/\*\*No aplican \((\d+)\)/.exec(passedText)?.[1] ?? 0),
    },
    rows,
    pending: pendingRows,
  };
}

/** The Figma frame and file the marks go next to, from intent/<c>.json of the same ref. */
function figmaOf(json: string, slug: string, ref: string, problems: string[]) {
  const where = `intent/${slug}.json @ ${ref}`;
  let intent: { format?: string; component?: string; figma?: { file?: string; frame?: { id?: string; name?: string } } };
  try {
    intent = JSON.parse(json);
  } catch {
    problems.push(`${where}: no es JSON`);
    return null;
  }
  if (intent.format !== 'a11y-intent/1') problems.push(`${where}: formato «${intent.format}», se esperaba a11y-intent/1`);
  const file = intent.figma?.file;
  const frame = intent.figma?.frame;
  if (!file || file === NO_DATA) problems.push(`${where}: sin la clave del archivo de Figma (figma.file)`);
  if (!frame?.id || !frame.name) problems.push(`${where}: sin el frame (figma.frame.id y name)`);
  if (!file || !frame?.id || !frame.name || !intent.component) return null;
  return { component: intent.component, figma: { file, frame: { id: frame.id, name: frame.name } } };
}

/** Writes marks/<ref>.json and returns a compact summary. Throws, writing nothing, on any problem. */
export async function buildMarks(ref: string): Promise<string> {
  if (!/^[A-Za-z0-9._/-]+$/.test(ref) || ref.startsWith('-')) throw new Error(`Rama «${ref}» no válida`);
  let commit: string;
  try {
    commit = (await git('rev-parse', '--verify', '--short', `${ref}^{commit}`)).trim();
  } catch {
    throw new Error(`No existe la rama o commit «${ref}»`);
  }
  const slugs = (await git('ls-tree', '--name-only', ref, '--', 'report/'))
    .split('\n')
    .filter((f) => /^report\/[^/]+\.md$/.test(f))
    .map((f) => f.slice('report/'.length, -'.md'.length));
  if (!slugs.length) throw new Error(`«${ref}» no tiene informes en report/`);

  const problems: string[] = [];
  const components: ComponentMarks[] = [];
  for (const slug of slugs) {
    const md = await git('show', `${ref}:report/${slug}.md`);
    let intentJson = '';
    try {
      intentJson = await git('show', `${ref}:intent/${slug}.json`);
    } catch {
      problems.push(`intent/${slug}.json @ ${ref}: no existe`);
    }
    const figma = intentJson ? figmaOf(intentJson, slug, ref, problems) : null;
    const parsed = parseReport(md, slug, ref, problems);
    if (figma) components.push({ component: figma.component, report: `report/${slug}.md`, figma: figma.figma, ...parsed });
  }
  if (problems.length) throw new Error(`no escribo nada; ${problems.length} problema(s):\n- ${problems.join('\n- ')}`);

  const marks: MarksFile = { format: FORMAT, ref, commit, generatedAt: new Date().toISOString(), components };
  const file = `marks/${ref.replace(/\//g, '-')}.json`;
  await mkdir(`${PROJECT}marks`, { recursive: true });
  await writeFile(`${PROJECT}${file}`, JSON.stringify(marks, null, 2) + '\n');

  const lines = components.map((c) => {
    const n = (k: MarkKind) => c.rows.filter((r) => r.kind === k).length;
    const k = c.header.counts;
    return `- ${c.component} (frame ${c.figma.frame.id}): ${k.discrepancies} causas en ${n('discrepancy')} filas (${k.high} Alta · ${k.medium} Media · ${k.low} Baja) · ${n('gap')} H · ${n('candidate')} C · ${c.pending.length} J pendientes`;
  });
  return [`${file} (${FORMAT}, ${ref} @ ${commit})`, ...lines].join('\n');
}
