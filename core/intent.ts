// Reads intent/<component>.json (format a11y-intent/1).

import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import type { Intent, IntentInstance } from './types.ts';

export const PROJECT = fileURLToPath(new URL('..', import.meta.url));
export const NO_DATA = 'sin datos';

/** "Input field" → "input-field": the file name used in intent/ and links/. */
export const slug = (component: string) => component.trim().toLowerCase().replace(/\s+/g, '-');

/** "sds-primitives-dialog--story-dialog" → "story-dialog". */
export const shortStory = (story: string) => story.split('--')[1] ?? story;

export async function loadIntent(component: string): Promise<Intent> {
  const file = `${PROJECT}intent/${slug(component)}.json`;
  let intent: Intent;
  try {
    intent = JSON.parse(await readFile(file, 'utf8'));
  } catch {
    const known = (await listComponents()).join(', ');
    throw new Error(`No encuentro la intención de «${component}» (${file}). Hay: ${known}`);
  }
  if (intent.format !== 'a11y-intent/1') throw new Error(`${file}: formato «${intent.format}», se esperaba a11y-intent/1`);
  return intent;
}

export async function listComponents(): Promise<string[]> {
  return (await readdir(`${PROJECT}intent`)).filter((f) => f.endsWith('.json')).map((f) => f.slice(0, -5));
}

export async function findByStory(story: string): Promise<{ intent: Intent; instance: IntentInstance }> {
  for (const name of await listComponents()) {
    const intent = await loadIntent(name);
    const instance = intent.instances.find((i) => i.story === story);
    if (instance) return { intent, instance };
  }
  throw new Error(`Ninguna intención tiene la story «${story}»`);
}

/** Every instance of the component, or just the asked story (full or short id). */
export function pickInstances(intent: Intent, story?: string): IntentInstance[] {
  const found = intent.instances.filter((i) => !story || i.story === story || shortStory(i.story) === story);
  if (!found.length) throw new Error(`«${story}» no es una story de ${intent.component}: ${intent.instances.map((i) => i.story).join(', ')}`);
  return found;
}

export const isNoData = (v: unknown) => v === undefined || v === null || v === NO_DATA;

/** Compact view for get_intent: component rules and, if asked, one instance's values. */
export function compactIntent(intent: Intent, story?: string) {
  const out: Record<string, unknown> = { component: intent.component, rules: intent.rules };
  if (story) {
    const inst = intent.instances.find((i) => i.story === story || shortStory(i.story) === story);
    out.instance = inst
      ? { story: inst.story, values: Object.keys(inst.values).length ? inst.values : NO_DATA }
      : NO_DATA;
  } else {
    out.stories = intent.instances.map((i) => i.story);
  }
  if (intent.warnings.length) out.warnings = intent.warnings;
  return out;
}
