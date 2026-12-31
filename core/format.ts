// Compact text views shared by the terminal and the MCP server.

import { stringify } from 'yaml';
import { elementOf } from './compare/checks.ts';
import { describeStop } from './compare/probes.ts';
import { shortStory } from './intent.ts';
import { measuredLine } from './storybook.ts';
import type { Reality, Result, Status } from './types.ts';

export const yaml = (v: unknown) => stringify(v, { lineWidth: 0 }).trimEnd();

/** YAML-friendly view of a capture: empty fields dropped, focus stops as text. */
export function realityView(r: Reality) {
  const n = r.named;
  const attrs = n ? Object.fromEntries(Object.entries(n.attrs).filter(([, v]) => v !== null)) : {};
  const view: Record<string, unknown> = {
    story: r.story,
    state: r.state,
    named: n && {
      node: elementOf(n),
      nameFrom: n.nameFrom,
      nameTargets: n.nameTargets.length ? n.nameTargets : undefined,
      description: n.description || 'sin datos',
      describedBy: n.describedBy.length ? n.describedBy : undefined,
      labels: n.labels.length ? n.labels : undefined,
      attrs: Object.keys(attrs).length ? attrs : undefined,
      states: n.states.length ? n.states : undefined,
    },
    tree: r.tree,
    background: r.background ?? (r.backgroundNote && `sin datos: ${r.backgroundNote}`) ?? null,
    inertInside: r.inertInside || undefined,
    trigger: r.trigger ?? undefined,
    items: r.items.length ? r.items.map((i) => `${i.role} «${i.name}»${i.selected ? ' [selected]' : ''}`) : undefined,
    links: r.links.length
      ? r.links.map((l) => `${l.kind}[${l.index}] ${l.label} → ${l.via ? `${l.role} «${l.name}» (${l.via})` : `sin datos: ${l.note}`}`)
      : undefined,
    focus: r.focus
      ? { initial: describeStop(r.focus.initial), sequence: r.focus.sequence.map((f) => describeStop(f) + (f.inRoot ? '' : ' (fuera)')) }
      : undefined,
    probes: Object.keys(r.probes).length
      ? Object.fromEntries(Object.entries(r.probes).map(([k, p]) =>
          [k, `${p.ok === null ? p.actual : p.ok ? 'cumple' : 'falla'}: ${p.ok === null ? '' : p.actual + ' · '}${p.evidence}`]))
      : undefined,
    errors: r.errors.length ? r.errors : undefined,
  };
  return JSON.parse(JSON.stringify(view));
}

/** What reality prints. The measured Storybook goes in a comment, so the YAML keeps the same data. */
export const realityText = (r: Reality) => `# ${measuredLine}\n${yaml(realityView(r))}`;

const LABEL: Record<Status, string> = { falla: 'FALLAN', juicio: 'JUICIO', 'sin datos': 'SIN DATOS', cumple: 'CUMPLEN', 'no aplica': 'NO APLICAN' };

/** Failures, judgement and missing data in full; what passes or does not apply, as keys only. */
export function comparisonText(component: string, stories: string[], results: Result[], realities: Reality[]): string {
  const lines: string[] = [measuredLine];
  const count = (s: Status) => results.filter((r) => r.status === s).length;
  lines.push(`${component} · ${stories.length} ${stories.length === 1 ? 'story' : 'stories'}: ${stories.map(shortStory).join(', ')}`);
  lines.push(`${results.length} resultados: ${count('falla')} fallan · ${count('juicio')} de juicio · ${count('sin datos')} sin datos · ${count('cumple')} cumplen · ${count('no aplica')} no aplican`);
  for (const r of realities) for (const e of r.errors) lines.push(`AVISO ${shortStory(r.story)}: ${e}`);
  for (const status of ['falla', 'juicio', 'sin datos'] as Status[]) {
    const group = results.filter((r) => r.status === status);
    if (!group.length) continue;
    lines.push('', LABEL[status]);
    for (const r of group) {
      const level = r.provisional ? `${r.level} (provisional: ${r.provisional})` : r.level;
      lines.push(`- ${r.key} · ${level}${r.story === 'todas' ? '' : ` [${r.story}]`} · ${r.type} · ${r.element}`);
      lines.push(`  esperado: ${r.expected} | real: ${r.actual}`);
      lines.push(`  evidencia: ${r.evidence}`);
    }
  }
  for (const status of ['cumple', 'no aplica'] as Status[]) {
    const group = results.filter((r) => r.status === status);
    if (group.length) lines.push('', `${LABEL[status]} (${group.length}): ${group.map((r) => r.key + (r.story === 'todas' ? '' : ` [${r.story}]`)).join(', ')}`);
  }
  return lines.join('\n');
}
