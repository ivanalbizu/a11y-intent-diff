// axe on every story of a component: as it loads and, when links/ has "open" steps, after them.
// Deterministic, and blind to the intent: it only takes the list of stories from it.
// Same setup as the Storybook a11y addon: axe's default rules minus "region", on <body>,
// without the elements Storybook adds to the page.

import axe from 'axe-core';
import type { Page } from 'playwright';
import { loadIntent, pickInstances, shortStory } from './intent.ts';
import { loadLinks, storyLinks } from './links.ts';
import { launch, loadStory, newSession } from './reality/browser.ts';
import { runSteps } from './reality/steps.ts';
import { assertStorybook, measuredLine } from './storybook.ts';

const STORYBOOK_OWN = ['.sb-wrapper', '#storybook-docs', '#storybook-highlights-root'];

export interface AxeRule {
  id: string;
  impact: string;
  tags: string[];
  help: string;
  /** Opening HTML of each element the rule points at. */
  elements: string[];
}

export interface AxeRun {
  state: 'al cargar' | 'abierto';
  violations: AxeRule[];
  /** Ids of the rules axe cannot settle and leaves to a person ("incomplete"). */
  review: string[];
  /** Ids of the rules that some element meets. The same rule can also be in violations or review, for other elements. */
  passes: string[];
}

export interface AxeStory {
  story: string;
  runs: AxeRun[];
  error?: string;
}

declare global {
  interface Window {
    __a11yDiffAxe?: typeof axe;
  }
}

/**
 * Adds our own copy of axe, once per page load, and leaves the global as it was: the addon
 * may be running its copy right then, and one copy cannot run twice at the same time.
 */
async function addAxe(page: Page) {
  if (await page.evaluate(() => !!window.__a11yDiffAxe)) return;
  await page.evaluate(`(() => { const theirs = window.axe; ${axe.source}; window.__a11yDiffAxe = window.axe; window.axe = theirs; })()`);
}

/** Like the addon, waits for transitions to end: contrast is not reliable before. Endless animations are not waited for. */
async function animationsDone(page: Page) {
  await page.evaluate(async () => {
    const running = document.getAnimations().filter((a) => a.playState === 'running' && a.effect?.getComputedTiming().endTime !== Infinity);
    const timeout = new Promise((done) => setTimeout(done, 5000));
    await Promise.race([Promise.allSettled(running.map((a) => a.finished)), timeout]);
  });
}

/** Runs axe on the page as it is now. */
export async function runAxe(page: Page, state: AxeRun['state']): Promise<AxeRun> {
  await addAxe(page);
  await animationsDone(page);
  const found = await page.evaluate(async (exclude) => {
    const r = await window.__a11yDiffAxe!.run({ include: document.body, exclude }, { rules: { region: { enabled: false } } });
    return {
      violations: r.violations.map((v) => ({ id: v.id, impact: v.impact ?? '', tags: v.tags as string[], help: v.help, elements: v.nodes.map((n) => n.html) })),
      review: r.incomplete.map((v) => v.id),
      passes: r.passes.map((v) => v.id),
    };
  }, STORYBOOK_OWN);
  return { state, ...found };
}

export async function axeComponent(component: string, story?: string): Promise<string> {
  const intent = await loadIntent(component);
  const links = await loadLinks(component);
  await assertStorybook();
  const instances = pickInstances(intent, story);

  const browser = await launch();
  const stories: AxeStory[] = [];
  try {
    for (const { story: id } of instances) {
      const result: AxeStory = { story: shortStory(id), runs: [] };
      stories.push(result);
      const s = await newSession(browser);
      try {
        await loadStory(s, id);
        result.runs.push(await runAxe(s.page, 'al cargar'));
        const { open } = storyLinks(links, id);
        if (open?.length) {
          await runSteps(s.page, links, open);
          result.runs.push(await runAxe(s.page, 'abierto'));
        }
      } catch (e) {
        result.error = (e as Error).message.split('\n')[0];
      } finally {
        await s.page.context().close();
      }
    }
  } finally {
    await browser.close();
  }
  return axeText(intent.component, axe.version, stories);
}

const cut = (html: string, max = 160) => (html.length > max ? `${html.slice(0, max)}…` : html);
/** WCAG criteria of a rule, or "best-practice" when it is not a WCAG requirement. */
const standard = (tags: string[]) => tags.filter((t) => t.startsWith('wcag') || t === 'best-practice').join(', ');

/** One line per story, then each violated rule once: where it fails, where it passes and on which elements. */
export function axeText(component: string, version: string, stories: AxeStory[]): string {
  const lines = [
    measuredLine,
    `${component} · ${stories.length} ${stories.length === 1 ? 'story' : 'stories'} · axe-core ${version}, con las reglas del addon de Storybook (las de serie menos region)`,
    'Reglas que fallan en cada story:',
  ];
  for (const { story, runs, error } of stories) {
    const counts = runs.map((r) =>
      `${r.violations.length} ${r.state}${r.review.length ? ` (por revisar: ${r.review.join(', ')})` : ''}`);
    lines.push(`- ${story}: ${[...counts, ...(error ? [`sin datos: ${error}`] : [])].join(' · ')}`);
  }

  const all = stories.flatMap(({ story, runs }) => runs.map((run) => ({ where: `${story} (${run.state})`, run })));
  const rules = new Map(all.flatMap(({ run }) => run.violations.map((v) => [v.id, v] as const)));
  if (rules.size) lines.push('', 'FALLAN');
  for (const rule of rules.values()) {
    const fails = all.flatMap(({ where, run }) => run.violations.filter((v) => v.id === rule.id).map((v) => ({ where, elements: v.elements })));
    const broken = (run: AxeRun) => run.violations.some((v) => v.id === rule.id) || run.review.includes(rule.id);
    const passes = all.filter(({ run }) => run.passes.includes(rule.id) && !broken(run)).map(({ where }) => where);
    lines.push(`- ${rule.id} · ${rule.impact} · ${standard(rule.tags)} · ${rule.help}`);
    lines.push(`  falla: ${fails.map((f) => f.where).join(', ')}${passes.length ? ` | pasa: ${passes.join(', ')}` : ''}`);
    for (const html of new Set(fails.flatMap((f) => f.elements))) lines.push(`  elemento: ${cut(html)}`);
  }
  return lines.join('\n');
}
