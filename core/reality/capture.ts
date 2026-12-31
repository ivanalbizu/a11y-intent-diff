// Captures what the Playwright MCP snapshot does not give: name source, description,
// inert and the focus sequence. Tree, names and states come from CDP; inert comes from
// the DOM, because Chromium prunes inert nodes from the CDP tree.

import type { Browser } from 'playwright';
import { storyLinks } from '../links.ts';
import { storyUrl } from '../storybook.ts';
import { runProbes } from '../compare/probes.ts';
import type {
  AXNode, AXValueSource, Background, FocusStop, Intent, IntentInstance, LinkResult, Links,
  NamedInfo, NameTarget, Reality, Step,
} from '../types.ts';
import { loadStory, newSession, type Session } from './browser.ts';
import { ATTR, findAroundRoot, findLocator, locate, mark, marked, runSteps } from './steps.ts';

export interface Ctx {
  intent: Intent;
  instance: IntentInstance;
  links: Links;
  story: string;
}

const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();

// ---------- CDP helpers ----------

async function objectIdOf(s: Session, selector: string): Promise<string | null> {
  const { result } = await s.cdp.send('Runtime.evaluate', { expression: `document.querySelector(${JSON.stringify(selector)})` });
  return result.objectId ?? null;
}

async function axOfObject(s: Session, objectId: string): Promise<AXNode | null> {
  const { nodes } = (await s.cdp.send('Accessibility.getPartialAXTree', { objectId, fetchRelatives: false })) as { nodes: AXNode[] };
  return nodes.find((n) => !n.ignored) ?? nodes[0] ?? null;
}

export async function axOf(s: Session, selector: string): Promise<AXNode | null> {
  const id = await objectIdOf(s, selector);
  return id ? axOfObject(s, id) : null;
}

const role = (n: AXNode | null) => String(n?.role?.value ?? '');
const name = (n: AXNode | null) => norm(n?.name?.value);

/** Winning name source: the first non-superseded source with a value. */
export function nameFrom(n: AXNode | null): string {
  const src: AXValueSource | undefined = n?.name?.sources?.find((s) => !s.superseded && norm(s.value?.value) !== '');
  if (!src) return 'none';
  if (src.attribute === 'aria-labelledby') return 'aria-labelledby';
  if (src.attribute === 'aria-label') return 'aria-label';
  if (src.type === 'contents') return 'content';
  if (src.type === 'placeholder' || src.attribute === 'placeholder' || src.attribute === 'aria-placeholder') return 'placeholder';
  if (src.nativeSource === 'labelfor' || src.nativeSource === 'labelwrapped') return 'label';
  if (src.attribute === 'title' || src.nativeSource === 'title') return 'title-attr';
  return [src.type, src.attribute, src.nativeSource].filter(Boolean).join(':');
}

const KEEP_STATES = ['focused', 'disabled', 'pressed', 'expanded', 'selected', 'checked', 'level', 'invalid', 'required', 'readonly', 'orientation', 'hasPopup'];

export function states(n: AXNode | null): string[] {
  const out: string[] = [];
  for (const p of n?.properties ?? []) {
    const v = p.value.value;
    if (p.name === 'modal' && role(n) === 'dialog') out.push(`modal=${v}`);
    if (!KEEP_STATES.includes(p.name)) continue;
    if (v === true) out.push(p.name);
    else if (v !== false && v !== undefined && v !== 'false' && v !== 'none' && v !== '') out.push(`${p.name}=${v}`);
  }
  return out;
}

const SKIP_ROLES = new Set(['StaticText', 'InlineTextBox', 'LineBreak']);
const FLAT_ROLES = new Set(['generic', 'none', 'GenericContainer', 'LabelText', 'Section']);

interface Subtree {
  start: AXNode | undefined;
  byId: Map<string, AXNode>;
  /** Every node under the start, ignored ones included, in tree order. */
  list: AXNode[];
}

async function subtreeOf(s: Session, token: string): Promise<Subtree> {
  const id = await objectIdOf(s, marked(token));
  if (!id) return { start: undefined, byId: new Map(), list: [] };
  const { node } = await s.cdp.send('DOM.describeNode', { objectId: id });
  const { nodes } = (await s.cdp.send('Accessibility.getFullAXTree')) as { nodes: AXNode[] };
  const byId = new Map(nodes.map((n) => [n.nodeId, n]));
  const start = nodes.find((n) => n.backendDOMNodeId === node.backendNodeId);
  const list: AXNode[] = [];
  const collect = (n: AXNode) => { list.push(n); (n.childIds ?? []).forEach((c) => byId.has(c) && collect(byId.get(c)!)); };
  if (start) collect(start);
  return { start, byId, list };
}

const ITEM_ROLES = new Set(['tab', 'option', 'menuitem']);
const itemsOf = (sub: Subtree) =>
  sub.list.filter((n) => !n.ignored && ITEM_ROLES.has(role(n))).map((n) => ({
    role: role(n),
    name: name(n),
    selected: !!n.properties?.some((p) => p.name === 'selected' && p.value.value === true),
  }));

/** Accessibility tree cropped to root, in a compact YAML-friendly form. */
function croppedTree({ start, byId }: Subtree): unknown[] {
  if (!start) return [];

  const textOf = (n: AXNode): string =>
    (n.childIds ?? []).map((c) => byId.get(c)).filter((c): c is AXNode => !!c && role(c) === 'StaticText').map(name).join(' ');

  const walk = (n: AXNode): unknown[] => {
    const kids = (n.childIds ?? []).flatMap((c) => (byId.has(c) ? walk(byId.get(c)!) : []));
    const r = role(n);
    if (n.ignored || SKIP_ROLES.has(r)) return kids;
    const nm = name(n);
    const st = states(n);
    if (FLAT_ROLES.has(r) && !nm && !st.length) return kids;
    let label = r + (nm ? ` "${nm}"` : '') + (st.length ? ` [${st.join(', ')}]` : '');
    if (nm) label += ` (nombre: ${nameFrom(n)})`;
    const desc = norm(n.description?.value);
    if (desc) label += ` (descripción: "${desc}")`;
    const text = nm ? '' : textOf(n);
    if (text) label += `: ${text.length > 70 ? text.slice(0, 70) + '…' : text}`;
    return [kids.length ? { [label]: kids } : label];
  };
  return walk(start);
}

// ---------- DOM helpers ----------

async function namedInfo(s: Session): Promise<NamedInfo | null> {
  const ax = await axOf(s, marked('named'));
  if (!ax) return null;
  const from = nameFrom(ax);
  const dom = await s.page.locator(marked('named')).evaluate(
    (el, [from, rootSel]) => {
      const root = document.querySelector(rootSel);
      const firstHeading = root?.querySelector('h1,h2,h3,h4,h5,h6,[role=heading]') ?? null;
      const visible = (e: Element) => e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      const text = (e: Element | null) => (e?.textContent ?? '').replace(/\s+/g, ' ').trim();
      const info = (e: Element) => ({
        tag: e.tagName.toLowerCase(),
        role: e.getAttribute('role'),
        text: e.getAttribute('aria-label') || text(e),
        inRoot: !!root?.contains(e),
        visible: visible(e),
        firstHeadingInRoot: e === firstHeading,
      });
      const ids = (attr: string) => (el.getAttribute(attr) ?? '').split(/\s+/).filter(Boolean);
      const labels = 'labels' in el ? [...((el as HTMLInputElement).labels ?? [])] : [];
      let targets: Element[] = [];
      if (from === 'aria-labelledby') targets = ids('aria-labelledby').map((i) => document.getElementById(i)).filter((e): e is HTMLElement => !!e);
      if (from === 'label') targets = labels;
      const attrs: Record<string, string | null> = {};
      for (const a of ['aria-label', 'aria-labelledby', 'aria-describedby', 'aria-modal', 'aria-invalid', 'aria-required', 'required', 'type', 'autocomplete', 'href', 'data-invalid']) {
        attrs[a] = el.getAttribute(a);
      }
      attrs['root[data-invalid]'] = root?.getAttribute('data-invalid') ?? null;
      return {
        nameTargets: targets.map(info),
        describedBy: ids('aria-describedby').map((i) => {
          const d = document.getElementById(i);
          return { id: i, exists: !!d, text: text(d), inRoot: !!(d && root?.contains(d)) };
        }),
        labels: labels.map((l) => ({ text: text(l), visible: visible(l) })),
        visibleText: (el as HTMLElement).innerText?.replace(/\s+/g, ' ').trim() ?? '',
        attrs,
      };
    },
    [from, marked('root')] as const,
  );
  return { role: role(ax), name: name(ax), nameFrom: from, description: norm(ax.description?.value), states: states(ax), ...dom } as NamedInfo;
}

const MAX_EXPOSED = 5;
const MAX_TEXT = 60;

/** Topmost nodes that say something: named ones and texts; an unnamed node only if nothing inside does. */
function topNodes({ start, byId }: Subtree): string[] {
  const walk = (n: AXNode): string[] => {
    const r = role(n);
    const nm = name(n);
    const flat = n.ignored || SKIP_ROLES.has(r) || FLAT_ROLES.has(r);
    if (!n.ignored && nm && (!flat || r === 'StaticText')) {
      return [`${r === 'StaticText' ? 'texto' : r} «${nm.length > MAX_TEXT ? nm.slice(0, MAX_TEXT) + '…' : nm}»`];
    }
    const kids = (n.childIds ?? []).flatMap((c) => (byId.has(c) ? walk(byId.get(c)!) : []));
    return kids.length || flat ? kids : [`${r} (sin nombre)`];
  };
  return start ? walk(start) : [];
}

/** What the elements marked exposed-0, exposed-1… show in the tree: «a, b y 2 más». */
async function exposedText(s: Session, count: number): Promise<string> {
  const all: string[] = [];
  for (let i = 0; i < count; i++) {
    const nodes = topNodes(await subtreeOf(s, `exposed-${i}`));
    if (nodes.length) all.push(...nodes);
    else all.push(await s.page.locator(marked(`exposed-${i}`)).evaluate((e) => `<${e.tagName.toLowerCase()}> sin nada en el árbol`));
  }
  const more = all.length - MAX_EXPOSED;
  return all.slice(0, MAX_EXPOSED).join(', ') + (more > 0 ? ` y ${more} más` : '');
}

/**
 * Siblings of root and of each ancestor up to <body>: how many are rendered, inert or
 * aria-hidden. With `modal` in links/ it starts from that box, so what the modal carries
 * next to the dialog (React Aria's hidden dismiss button) is not taken for the page.
 */
export async function background(s: Session, links: Links, withText: boolean): Promise<Pick<Reality, 'background' | 'backgroundNote'>> {
  const box = links.modal && findAroundRoot(s.page, links.modal);
  if (box && !(await box.count())) {
    return { background: null, backgroundNote: `links/: modal ${JSON.stringify(links.modal)} no encuentra nada que contenga la raíz` };
  }
  const counts = await (box ?? s.page.locator(marked('root'))).evaluate((from, [attr, rootSel, namedSel]) => {
    let elements = 0, inert = 0, ariaHidden = 0, exposed = 0;
    for (let node: Element = from; node.parentElement && node !== document.body; node = node.parentElement) {
      for (const sib of node.parentElement.children) {
        if (sib === node || ['SCRIPT', 'STYLE', 'LINK', 'META', 'TEMPLATE', 'NOSCRIPT'].includes(sib.tagName)) continue;
        if (!sib.checkVisibility()) continue;
        elements++;
        const isInert = (sib as HTMLElement).inert || !!sib.closest('[inert]');
        const isHidden = !!sib.closest('[aria-hidden="true"]');
        if (isInert) inert++;
        if (isHidden) ariaHidden++;
        if (!isInert && !isHidden) sib.setAttribute(attr, `${sib.getAttribute(attr) ?? ''} exposed-${exposed++}`.trim());
      }
    }
    const ariaModal = [rootSel, namedSel].some((sel) => document.querySelector(sel)?.getAttribute('aria-modal') === 'true');
    return { elements, inert, ariaHidden, exposed, ariaModal };
  }, [ATTR, marked('root'), marked('named')] as const);
  return {
    background: {
      ...(box ? { fromBox: true as const } : {}),
      ...counts,
      ...(withText && counts.exposed ? { exposedText: await exposedText(s, counts.exposed) } : {}),
    },
  };
}

/** The focused element, as role and name, and whether it is inside root. */
export async function activeStop(s: Session): Promise<FocusStop> {
  const { result } = await s.cdp.send('Runtime.evaluate', {
    expression: 'document.activeElement && document.activeElement !== document.body ? document.activeElement : null',
  });
  if (!result.objectId) return { role: '(body)', name: '', inRoot: false, isRoot: false, stop: null };
  const ax = await axOfObject(s, result.objectId);
  const { result: dom } = await s.cdp.send('Runtime.callFunctionOn', {
    objectId: result.objectId,
    functionDeclaration: `function (attr, rootSel) {
      const root = document.querySelector(rootSel);
      const tokens = (this.getAttribute(attr) || '').split(' ');
      const stop = tokens.find((t) => t.startsWith('stop-'));
      return { inRoot: !!root && root.contains(this), isRoot: tokens.includes('root'), stop: stop ? this.getAttribute('data-a11y-diff-label') : null };
    }`,
    arguments: [{ value: ATTR }, { value: marked('root') }],
    returnByValue: true,
  });
  return { role: role(ax), name: name(ax), ...(dom.value as { inRoot: boolean; isRoot: boolean; stop: string | null }) };
}

export async function focusSequence(s: Session, presses: number) {
  const initial = await activeStop(s);
  const sequence: FocusStop[] = [];
  for (let i = 0; i < presses; i++) {
    await s.page.keyboard.press('Tab');
    await s.page.waitForTimeout(40);
    sequence.push(await activeStop(s));
  }
  return { initial, sequence };
}

/** Candidates for a Tab stop; callers drop disabled, tabindex=-1 and hidden ones. */
export const TABBABLE = 'a[href], button, input:not([type=hidden]), select, textarea, [tabindex]';

const tabbableCount = (s: Session) =>
  s.page.locator(marked('root')).evaluate((root, sel) =>
    [...root.querySelectorAll(sel)].filter(
      (e) => !(e as HTMLButtonElement).disabled && e.getAttribute('tabindex') !== '-1' && e.checkVisibility(),
    ).length,
    TABBABLE,
  );

// ---------- Linking intent elements to tree nodes (links/ first, then accessible name) ----------

async function markByBackendId(s: Session, backendNodeId: number, token: string, label: string) {
  const { object } = await s.cdp.send('DOM.resolveNode', { backendNodeId });
  await s.cdp.send('Runtime.callFunctionOn', {
    objectId: object.objectId!,
    functionDeclaration: `function (attr, tok, label) {
      const t = new Set((this.getAttribute(attr) || '').split(' ').filter(Boolean)); t.add(tok);
      this.setAttribute(attr, [...t].join(' ')); this.setAttribute('data-a11y-diff-label', label);
    }`,
    arguments: [{ value: ATTR }, { value: token }, { value: label }],
  });
}

async function linkOne(
  s: Session, ctx: Ctx, kind: LinkResult['kind'], index: number, figma: string | null, label: string, subtree: AXNode[],
): Promise<LinkResult> {
  const token = kind === 'focusOrder' ? `stop-${index}` : `heading-${index}`;
  const base: LinkResult = { kind, index, figma, label, via: null };
  const entry = figma ? storyLinks(ctx.links, ctx.story).elements?.find((e) => e.figma === figma) : undefined;
  if (entry) {
    const loc = findLocator(s.page.locator(marked('root')), entry.find);
    if (!(await loc.count())) return { ...base, note: `links/: ${JSON.stringify(entry.find)} no encuentra nada` };
    await mark(loc, token);
    await loc.evaluate((el, l) => el.setAttribute('data-a11y-diff-label', l), label);
  } else {
    const want = norm(label);
    const candidates = subtree.filter((n) =>
      !n.ignored && name(n) === want &&
      (kind === 'heading' ? role(n) === 'heading' : n.properties?.some((p) => p.name === 'focusable' && p.value.value === true)));
    if (candidates.length !== 1) {
      return { ...base, note: candidates.length ? `ambiguo: ${candidates.length} nodos se llaman «${want}»` : `ningún nodo se llama «${want}»` };
    }
    await markByBackendId(s, candidates[0].backendDOMNodeId!, token, label);
  }
  const ax = await axOf(s, marked(token));
  const level = ax?.properties?.find((p) => p.name === 'level')?.value.value ?? null;
  return { ...base, via: entry ? 'links' : 'nombre', role: role(ax), name: name(ax), level };
}

async function linkElements(s: Session, ctx: Ctx, sub: Subtree): Promise<LinkResult[]> {
  const v = ctx.instance.values;
  const ev = ctx.instance.evidence ?? {};
  const stops = Array.isArray(v.focusOrder) ? (v.focusOrder as string[]) : [];
  const heads = Array.isArray(v.headings) ? (v.headings as { text: string }[]) : [];
  const subtree = sub.list;
  const out: LinkResult[] = [];
  // Only "tabs" stops reach values.focusOrder; evidence keeps them in the same order.
  const stopEv = (ev.focusOrder ?? []).filter((e) => e.type === 'tabs').sort((a, b) => a.n - b.n);
  for (const [i, label] of stops.entries()) out.push(await linkOne(s, ctx, 'focusOrder', i, stopEv[i]?.node ?? null, label, subtree));
  for (const [i, h] of heads.entries()) out.push(await linkOne(s, ctx, 'heading', i, ev.headings?.[i]?.node ?? null, h.text, subtree));
  return out;
}

// ---------- Story preparation and capture ----------

/** Fresh load, trigger marked, open steps run, root and named marked. */
export async function prepare(s: Session, ctx: Ctx, extra: Step[] = []) {
  await loadStory(s, ctx.story);
  const { links } = ctx;
  let trigger: { role: string; name: string } | null = null;
  if (links.trigger) {
    const t = findLocator(s.page, links.trigger);
    if (await t.count()) {
      await mark(t, 'trigger');
      const ax = await axOf(s, marked('trigger'));
      trigger = { role: role(ax), name: name(ax) };
    }
  }
  await runSteps(s.page, links, [...(storyLinks(links, ctx.story).open ?? []), ...extra]);
  const root = await locate(s.page, links, 'root');
  await root.waitFor({ state: 'attached', timeout: 5000 });
  await mark(root, 'root');
  await mark(links.named ? findLocator(root, links.named) : root, 'named');
  await s.page.evaluate(() => { if (window.__a11yDiff) window.__a11yDiff.actions = []; });
  return { trigger };
}

export async function captureStory(browser: Browser, ctx: Ctx, opts: { steps?: Step[] } = {}): Promise<Reality> {
  const s = await newSession(browser);
  const reality: Reality = {
    story: ctx.story, component: ctx.intent.component, url: storyUrl(ctx.story),
    state: opts.steps ? 'tras los pasos' : storyLinks(ctx.links, ctx.story).open?.length ? 'abierto' : 'inicial',
    named: null, tree: [], background: null, inertInside: 0, trigger: null, items: [], links: [], focus: null, probes: {}, errors: [],
  };
  try {
    const { trigger } = await prepare(s, ctx, opts.steps);
    reality.named = await namedInfo(s);
    const sub = await subtreeOf(s, 'root');
    reality.tree = croppedTree(sub);
    reality.items = itemsOf(sub);
    Object.assign(reality, await background(s, ctx.links, 'type' in ctx.intent.rules));
    reality.inertInside = await s.page.locator(marked('root')).evaluate((r) => r.querySelectorAll('[inert]').length);
    if (trigger) {
      const inert = await s.page.locator(marked('trigger')).evaluate((el) => !!el.closest('[inert]'));
      reality.trigger = { ...trigger, inert };
    }
    if (!opts.steps) {
      reality.links = await linkElements(s, ctx, sub);
      reality.focus = await focusSequence(s, (await tabbableCount(s)) + 2);
      reality.probes = await runProbes(s, ctx, reality);
    }
  } catch (e) {
    reality.errors.push((e as Error).message.split('\n')[0]);
  } finally {
    await s.page.context().close();
  }
  return reality;
}
