// The three operations of the core, as compact text. The terminal (cli.ts) and the
// MCP server (mcp/server.ts) are thin wrappers around these functions.

import { mkdir, writeFile } from 'node:fs/promises';
import { stringify } from 'yaml';
import { compare } from './compare/index.ts';
import { comparisonText, realityView } from './format.ts';
import { compactIntent, findByStory, loadIntent, PROJECT } from './intent.ts';
import { checkSteps, loadLinks } from './links.ts';
import { launch } from './reality/browser.ts';
import { captureStory } from './reality/capture.ts';
import { assertStorybook } from './storybook.ts';
import type { Reality } from './types.ts';

const yaml = (v: unknown) => stringify(v, { lineWidth: 0 }).trimEnd();

async function writeReality(r: Reality): Promise<string> {
  await mkdir(`${PROJECT}reality`, { recursive: true });
  const file = `reality/${r.story}.yaml`;
  await writeFile(`${PROJECT}${file}`, `# Captured by get_reality from ${r.url}\n` + yaml(realityView(r)) + '\n');
  return file;
}

export async function getIntent(component: string, story?: string): Promise<string> {
  return yaml(compactIntent(await loadIntent(component), story));
}

/** Without steps: the story's own state plus the probes of its rules. With steps: the state after them, no probes. */
export async function getReality(story: string, steps?: unknown, opts: { write?: boolean } = {}): Promise<string> {
  const { intent, instance } = await findByStory(story);
  const links = await loadLinks(intent.component);
  const checked = steps === undefined ? undefined : checkSteps(steps, 'steps');
  await assertStorybook();
  const browser = await launch();
  try {
    const r = await captureStory(browser, { intent, instance, links, story: instance.story }, { steps: checked });
    let text = yaml(realityView(r));
    if (opts.write) text += `\n# guardado en ${await writeReality(r)}`;
    return text;
  } finally {
    await browser.close();
  }
}

export async function compareComponent(component: string, story?: string, opts: { json?: boolean; write?: boolean } = {}): Promise<string> {
  const c = await compare(component, story);
  if (opts.write) for (const r of c.realities) await writeReality(r);
  return opts.json ? JSON.stringify(c.results, null, 1) : comparisonText(c.component, c.stories, c.results, c.realities);
}
