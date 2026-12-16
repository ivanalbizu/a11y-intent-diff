// Terminal entry point.
//   node core/cli.ts intent  <component> [story]
//   node core/cli.ts reality <story> [--write] [--steps '<yaml list of steps>']
//   node core/cli.ts compare <component> [story] [--json] [--write]

import { mkdir, writeFile } from 'node:fs/promises';
import { parse, stringify } from 'yaml';
import { compare } from './compare/index.ts';
import { elementOf } from './compare/checks.ts';
import { describeStop } from './compare/probes.ts';
import { compactIntent, findByStory, loadIntent, PROJECT, shortStory } from './intent.ts';
import { loadLinks } from './links.ts';
import { launch } from './reality/browser.ts';
import { captureStory } from './reality/capture.ts';
import { assertStorybook } from './storybook.ts';
import type { Reality, Result, Status, Step } from './types.ts';

const argv = process.argv.slice(2);
const flag = (f: string) => argv.includes(f);
const option = (f: string) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : undefined);
const positional = argv.filter((a, i) => !a.startsWith('--') && argv[i - 1] !== '--steps');
const [cmd, ...args] = positional;

/** Compact, YAML-friendly view of a capture: empty fields dropped, stops as text. */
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
    background: r.background,
    inertInside: r.inertInside || undefined,
    trigger: r.trigger ?? undefined,
    items: r.items.length ? r.items.map((i) => `${i.role} «${i.name}»${i.selected ? ' [selected]' : ''}`) : undefined,
    links: r.links.length
      ? r.links.map((l) => `${l.kind}[${l.index}] ${l.label} → ${l.via ? `${l.role} «${l.name}» (${l.via})` : `sin datos: ${l.note}`}`)
      : undefined,
    focus: r.focus ? { initial: describeStop(r.focus.initial), sequence: r.focus.sequence.map((f) => describeStop(f) + (f.inRoot ? '' : ' (fuera)')) } : undefined,
    probes: Object.keys(r.probes).length
      ? Object.fromEntries(Object.entries(r.probes).map(([k, p]) => [k, `${p.ok === null ? p.actual : p.ok ? 'cumple' : 'falla'}: ${p.ok === null ? '' : p.actual + ' · '}${p.evidence}`]))
      : undefined,
    errors: r.errors.length ? r.errors : undefined,
  };
  return JSON.parse(JSON.stringify(view));
}

async function writeReality(r: Reality) {
  await mkdir(`${PROJECT}reality`, { recursive: true });
  const file = `${PROJECT}reality/${r.story}.yaml`;
  await writeFile(file, `# Captured by get_reality from ${r.url}\n` + stringify(realityView(r), { lineWidth: 0 }));
  return file;
}

const LABEL: Record<Status, string> = { falla: 'FALLAN', juicio: 'JUICIO', 'sin datos': 'SIN DATOS', cumple: 'CUMPLEN', 'no aplica': 'NO APLICAN' };

function printComparison(component: string, stories: string[], results: Result[], realities: Reality[]) {
  const count = (s: Status) => results.filter((r) => r.status === s).length;
  console.log(`${component} · ${stories.length} ${stories.length === 1 ? "story" : "stories"}: ${stories.map(shortStory).join(', ')}`);
  console.log(`${results.length} resultados: ${count('falla')} fallan · ${count('juicio')} de juicio · ${count('sin datos')} sin datos · ${count('cumple')} cumplen · ${count('no aplica')} no aplican`);
  for (const r of realities) for (const e of r.errors) console.log(`AVISO ${shortStory(r.story)}: ${e}`);
  for (const status of ['falla', 'juicio', 'sin datos'] as Status[]) {
    const group = results.filter((r) => r.status === status);
    if (!group.length) continue;
    console.log(`\n${LABEL[status]}`);
    for (const r of group) {
      console.log(`- ${r.key} · ${r.level}${r.story === 'todas' ? '' : ` (${r.story})`} · ${r.type} · ${r.element}`);
      console.log(`  esperado: ${r.expected} | real: ${r.actual}`);
      console.log(`  evidencia: ${r.evidence}`);
    }
  }
  for (const status of ['cumple', 'no aplica'] as Status[]) {
    const group = results.filter((r) => r.status === status);
    if (group.length) console.log(`\n${LABEL[status]} (${group.length}): ${group.map((r) => r.key + (r.story === 'todas' ? '' : ` [${r.story}]`)).join(', ')}`);
  }
}

async function main() {
  switch (cmd) {
    case 'intent': {
      if (!args[0]) throw new Error('Uso: npm run intent -- <componente> [story]');
      console.log(stringify(compactIntent(await loadIntent(args[0]), args[1]), { lineWidth: 0 }).trimEnd());
      break;
    }
    case 'reality': {
      if (!args[0]) throw new Error("Uso: npm run reality -- <story> [--write] [--steps '<yaml>']");
      const { intent, instance } = await findByStory(args[0]);
      const links = await loadLinks(intent.component);
      const steps = option('--steps') ? (parse(option('--steps')!) as Step[]) : undefined;
      await assertStorybook();
      const browser = await launch();
      try {
        const r = await captureStory(browser, { intent, instance, links, story: instance.story }, { steps });
        console.log(stringify(realityView(r), { lineWidth: 0 }).trimEnd());
        if (flag('--write')) console.log(`# guardado en ${await writeReality(r)}`);
      } finally {
        await browser.close();
      }
      break;
    }
    case 'compare': {
      if (!args[0]) throw new Error('Uso: npm run compare -- <componente> [story] [--json] [--write]');
      const c = await compare(args[0], args[1]);
      if (flag('--write')) for (const r of c.realities) await writeReality(r);
      if (flag('--json')) console.log(JSON.stringify(c.results, null, 1));
      else printComparison(c.component, c.stories, c.results, c.realities);
      break;
    }
    default:
      throw new Error('Comandos: intent <componente> [story] · reality <story> · compare <componente> [story]');
  }
}

main().catch((e) => {
  console.error(`Error: ${(e as Error).message}`);
  process.exit(1);
});
