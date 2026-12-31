// Story URLs and component props. Props come from the Storybook MCP (docs-show) over
// plain JSON-RPC: in dev the manifest JSON is not served while docgenServer is on.

export const STORYBOOK = process.env.STORYBOOK_URL ?? 'http://localhost:6006';

/** First line of compare, axe and reality: a STORYBOOK_URL left over in the terminal is not visible in the figures. */
export const measuredLine = `Storybook: ${STORYBOOK}`;

export const storyUrl = (story: string) => `${STORYBOOK}/iframe.html?id=${encodeURIComponent(story)}&viewMode=story`;

/** Storybook docs id of a story: "sds-primitives-dialog--story-dialog" → "sds-primitives-dialog". */
export const docOf = (story: string) => story.split('--')[0];

export async function assertStorybook() {
  try {
    const res = await fetch(`${STORYBOOK}/index.json`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
  } catch (e) {
    // With the variable set, starting the local Storybook would not help: it is not the one being measured.
    const hint = process.env.STORYBOOK_URL === undefined
      ? 'Arráncalo con «npm run storybook» dentro de sds/, o pon la dirección de otro en STORYBOOK_URL'
      : 'La dirección sale de STORYBOOK_URL: corrígela, o quítala con «unset STORYBOOK_URL» para medir el local';
    throw new Error(`Storybook no responde en ${STORYBOOK} (${(e as Error).message}). ${hint}`);
  }
}

async function mcpCall(tool: string, args: Record<string, unknown>): Promise<string> {
  const res = await fetch(`${STORYBOOK}/mcp`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: args } }),
    signal: AbortSignal.timeout(10000),
  });
  const body = await res.text();
  // Streamable HTTP may answer with SSE ("data: {…}") or with plain JSON.
  const json = body.includes('data: ')
    ? body.split('\n').filter((l) => l.startsWith('data: ')).map((l) => l.slice(6)).at(-1)!
    : body;
  const msg = JSON.parse(json);
  if (msg.error || msg.result?.isError) throw new Error(JSON.stringify(msg.error ?? msg.result.content).slice(0, 200));
  return msg.result.content.map((c: { text?: string }) => c.text ?? '').join('\n');
}

const propsCache = new Map<string, Promise<string[] | null>>();

/** Prop names of a docs entry, or null if the Storybook MCP does not answer. */
export function docProps(doc: string): Promise<string[] | null> {
  if (!propsCache.has(doc)) {
    propsCache.set(
      doc,
      mcpCall('docs-show', { id: doc })
        .then((text) => {
          const start = text.indexOf('## Props');
          if (start < 0) return [];
          const end = text.indexOf('\n## ', start + 1);
          const section = text.slice(start, end < 0 ? undefined : end);
          return [...section.matchAll(/^\s+([A-Za-z_][\w-]*)\??:/gm)].map((m) => m[1]);
        })
        .catch(() => null),
    );
  }
  return propsCache.get(doc)!;
}
