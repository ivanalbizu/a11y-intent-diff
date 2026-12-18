// compare(component, story?): captures each story, runs the checks and decides the level.
// A component rule that fails in every story where it applies (two or more) is reported
// once, at component level. Manifest rules are component level by nature.
// The level of a failure or a J is provisional when the stories cannot settle it: a rule
// seen in a single story, or a J with the same status everywhere but a different actual
// value per story. The judgement skill may then name another level, next to this one.

import { loadIntent, shortStory } from '../intent.ts';
import { loadLinks } from '../links.ts';
import { launch } from '../reality/browser.ts';
import { captureStory } from '../reality/capture.ts';
import { assertStorybook } from '../storybook.ts';
import type { Reality, Result, Status } from '../types.ts';
import { checkManifest, checkRules, checkValues, type Check } from './checks.ts';

export interface Comparison {
  component: string;
  stories: string[];
  results: Result[];
  realities: Reality[];
}

const ORDER: Status[] = ['falla', 'juicio', 'sin datos', 'cumple', 'no aplica'];
/** Statuses whose level matters to the report. */
const DECISIVE = new Set<Status>(['falla', 'juicio']);

function aggregate(perStory: { story: string; checks: Check[] }[]): Result[] {
  const keys = [...new Set(perStory.flatMap((s) => s.checks.map((c) => c.key)))];
  const out: Result[] = [];
  for (const key of keys) {
    const group = perStory.flatMap((s) => s.checks.filter((c) => c.key === key).map((c) => ({ story: s.story, c })));
    const first = group[0].c.status;
    const uniq = (f: (c: Check) => string) => [...new Set(group.map((g) => f(g.c)))];
    if (group.length >= 2 && group.every((g) => g.c.status === first)) {
      const perStoryText = (f: (c: Check) => string) =>
        uniq(f).length === 1 ? uniq(f)[0] : group.map((g) => `${g.story}: ${f(g.c)}`).join('; ');
      out.push({
        ...group[0].c,
        level: 'componente',
        story: 'todas',
        element: uniq((c) => c.element).join(' / '),
        actual: perStoryText((c) => c.actual),
        evidence: perStoryText((c) => c.evidence),
        ...(first === 'juicio' && uniq((c) => c.actual).length > 1 ? { provisional: 'J con un real por story' } : {}),
      });
    } else {
      const single = group.length === 1 && DECISIVE.has(first);
      for (const g of group) out.push({ ...g.c, level: 'instancia', story: g.story, ...(single ? { provisional: 'una sola story' } : {}) });
    }
  }
  return out;
}

export async function compare(component: string, story?: string): Promise<Comparison> {
  const intent = await loadIntent(component);
  const links = await loadLinks(component);
  await assertStorybook();
  const instances = intent.instances.filter((i) => !story || i.story === story || shortStory(i.story) === story);
  if (!instances.length) throw new Error(`«${story}» no es una story de ${intent.component}: ${intent.instances.map((i) => i.story).join(', ')}`);

  const browser = await launch();
  const realities: Reality[] = [];
  try {
    for (const instance of instances) realities.push(await captureStory(browser, { intent, instance, links, story: instance.story }));
  } finally {
    await browser.close();
  }

  const rules = aggregate(realities.map((r) => ({ story: shortStory(r.story), checks: checkRules(intent, r) })));
  const values: Result[] = realities.flatMap((r, i) =>
    checkValues(instances[i], r).map((c) => ({ ...c, level: 'instancia' as const, story: shortStory(r.story) })));
  const manifest: Result[] = (await checkManifest(intent, links)).map((c) => ({ ...c, level: 'componente' as const, story: 'todas' }));

  const results = [...manifest, ...rules, ...values].sort(
    (a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.level === b.level ? 0 : a.level === 'componente' ? -1 : 1),
  );
  return { component: intent.component, stories: instances.map((i) => i.story), results, realities };
}
