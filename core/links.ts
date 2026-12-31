// Reads and validates links/<component>.yaml (format a11y-links/1).
// A link says WHERE to look in the tree, never WHAT should be there: any key outside
// the whitelist below is rejected, so an expected value cannot sneak in.

import { readFile } from 'node:fs/promises';
import { parse } from 'yaml';
import { PROJECT, slug } from './intent.ts';
import type { Links, Step, StoryLinks } from './types.ts';

const TOP = ['format', 'component', 'root', 'named', 'modal', 'trigger', 'props', 'stories'];
const STORY = ['open', 'elements'];
const ELEMENT = ['figma', 'find'];
const FIND = ['role', 'name', 'nth', 'css'];
const STEP = ['click', 'clickAt', 'press', 'tab', 'focus', 'waitFor', 'waitGone'];
const PROP = ['doc', 'prop'];

function only(obj: unknown, allowed: string[], where: string) {
  if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) throw new Error(`links: ${where} debe ser un objeto`);
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new Error(`links: clave «${key}» no permitida en ${where}. Los enlaces dicen dónde mirar, no qué esperar`);
    }
  }
}

function checkTarget(t: unknown, where: string) {
  if (t === 'root' || t === 'trigger') return;
  only(t, FIND, where);
}

export async function loadLinks(component: string): Promise<Links> {
  const file = `${PROJECT}links/${slug(component)}.yaml`;
  let links: Links;
  try {
    links = parse(await readFile(file, 'utf8'));
  } catch (e) {
    throw new Error(`No puedo leer ${file}: ${(e as Error).message}`);
  }
  checkLinks(links, file);
  return links;
}

/** Rejects anything that is not a place to look. `file` is only for the messages. */
export function checkLinks(links: Links, file: string) {
  only(links, TOP, file);
  if (links.format !== 'a11y-links/1') throw new Error(`${file}: formato «${links.format}», se esperaba a11y-links/1`);
  checkTarget(links.root, 'root');
  if (links.named) checkTarget(links.named, 'named');
  if (links.modal !== undefined) only(links.modal, FIND, 'modal');
  if (links.trigger) checkTarget(links.trigger, 'trigger');
  for (const [key, ref] of Object.entries(links.props ?? {})) only(ref, PROP, `props.${key}`);
  for (const [story, s] of Object.entries(links.stories ?? {})) {
    only(s, STORY, `stories.${story}`);
    if (s.open) checkSteps(s.open, `stories.${story}.open`);
    for (const el of s.elements ?? []) {
      only(el, ELEMENT, `stories.${story}.elements`);
      only(el.find, FIND, `stories.${story}.elements.find`);
    }
  }
}

/** Validates a list of steps (from links/ or from a get_reality call). One action per step. */
export function checkSteps(steps: unknown, where: string): Step[] {
  if (!Array.isArray(steps)) throw new Error(`${where}: debe ser una lista de pasos`);
  for (const step of steps) {
    only(step, STEP, where);
    const entries = Object.entries(step);
    if (entries.length !== 1) throw new Error(`${where}: cada paso lleva una sola acción (${STEP.join(', ')})`);
    const [kind, arg] = entries[0];
    if (['click', 'focus', 'waitFor', 'waitGone'].includes(kind)) checkTarget(arg, `${where}.${kind}`);
    if (kind === 'clickAt' && !(Array.isArray(arg) && arg.length === 2 && arg.every((n) => typeof n === 'number'))) throw new Error(`${where}.clickAt: [x, y]`);
    if (kind === 'press' && typeof arg !== 'string') throw new Error(`${where}.press: nombre de tecla`);
    if (kind === 'tab' && !(Number.isInteger(arg) && (arg as number) > 0 && (arg as number) <= 50)) throw new Error(`${where}.tab: entero entre 1 y 50`);
  }
  return steps as Step[];
}

export const storyLinks = (links: Links, story: string): StoryLinks => links.stories?.[story] ?? {};
