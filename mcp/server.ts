// Thin MCP server over the core (layer 2 in plan.md). stdio transport: stdout carries
// JSON-RPC only, so nothing here or in the core may write to it.

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import * as z from 'zod';
import { compareComponent, getIntent, getReality } from '../core/api.ts';
import { STORYBOOK } from '../core/storybook.ts';

const server = new McpServer({ name: 'a11y-intent-diff', version: '0.1.0' });

/** Every tool answers with one compact text block; failures come back as tool errors, not crashes. */
const run = async (work: () => Promise<string>) => {
  try {
    return { content: [{ type: 'text' as const, text: await work() }] };
  } catch (e) {
    return { content: [{ type: 'text' as const, text: `Error: ${(e as Error).message}` }], isError: true };
  }
};

const component = z.string().describe('Component as in intent/: button, input-field, dialog or tabs (case and spaces are ignored).');

server.registerTool(
  'get_intent',
  {
    title: 'Accessibility intent',
    description:
      'Accessibility intent exported from Figma for a component: its rules and, if a story is given, the values for that story. ' +
      'Missing data is reported as «sin datos». Reads local files only; no Figma call.',
    inputSchema: {
      component,
      story: z.string().optional().describe('Story id, full (sds-primitives-dialog--story-dialog) or short (story-dialog).'),
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  ({ component, story }) => run(() => getIntent(component, story)),
);

server.registerTool(
  'get_reality',
  {
    title: 'Accessibility reality of a story',
    description:
      'Accessibility tree of a Storybook story, cropped to the component, in a real browser: role, name, name source, description, ' +
      'states, inert background and focus sequence. Without steps it opens the story as links/ says (e.g. opens the dialog) and runs ' +
      'the probes derived from the intent rules (dismissal, focus, keys), plus focus.visible (WCAG 2.4.7) on every Tab stop. With steps it runs them after opening and returns that state, ' +
      `without probes. Needs Storybook running on ${STORYBOOK}`,
    inputSchema: {
      story: z.string().describe('Full story id, e.g. sds-primitives-dialog--story-dialog.'),
      steps: z
        .array(z.record(z.string(), z.unknown()))
        .optional()
        .describe(
          'One action per step: {click: T}, {clickAt: [x, y]}, {press: "Escape"}, {tab: n}, {focus: T}, {waitFor: T}, {waitGone: T}. ' +
            'T is "root", "trigger" or {role, name?, nth?} / {css, nth?}.',
        ),
      write: z.boolean().optional().describe('Also save the capture to reality/<story>.yaml.'),
    },
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
  },
  ({ story, steps, write }) => run(() => getReality(story, steps, { write })),
);

server.registerTool(
  'compare',
  {
    title: 'Compare intent and reality',
    description:
      'Deterministic comparison of a component\'s intent with the reality of its stories. Failures, judgement items and missing data ' +
      'come with element, expected, actual and evidence; what passes or does not apply is listed by key only. Component rules that fail ' +
      'in every story are reported once, at component level. A level the stories cannot settle (a single story, or a J whose actual ' +
      'value differs per story) is marked provisional, with the reason. focus.visible (WCAG 2.4.7) is checked on every story with no ' +
      `intent key. No severity: that is judgement. Needs Storybook running on ${STORYBOOK}`,
    inputSchema: {
      component,
      story: z.string().optional().describe('Limit to one story (full or short id). Default: every story in the intent.'),
      write: z.boolean().optional().describe('Also save each capture to reality/<story>.yaml.'),
    },
    annotations: { readOnlyHint: false, idempotentHint: true, openWorldHint: false },
  },
  ({ component, story, write }) => run(() => compareComponent(component, story, { write })),
);

await server.connect(new StdioServerTransport());
