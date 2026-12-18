// Probes: interaction sequences derived from the intent rules. Each one that changes
// state starts from a fresh load plus the story's "open" steps.

import type { Session } from '../reality/browser.ts';
import { activeStop, axOf, prepare, TABBABLE, type Ctx } from '../reality/capture.ts';
import { mark, marked } from '../reality/steps.ts';
import type { AXNode, FocusStop, ProbeResult, Reality } from '../types.ts';

export const asList = (v: unknown): string[] => (Array.isArray(v) ? v.map(String) : v === undefined || v === null ? [] : [String(v)]);

export const describeStop = (f: FocusStop) => (f.name ? `${f.role} «${f.name}»` : f.role);
const describeAx = (n: AXNode | null) => {
  const r = String(n?.role?.value ?? '?');
  const nm = String(n?.name?.value ?? '').trim();
  return nm ? `${r} «${nm}»` : `${r} (sin nombre)`;
};

const gone = (s: Session) =>
  s.page.locator(marked('root')).waitFor({ state: 'hidden', timeout: 1200 }).then(() => true, () => false);

function focusProbes(r: Reality, rules: Record<string, unknown>): Record<string, ProbeResult> {
  const out: Record<string, ProbeResult> = {};
  if (!r.focus) return out;
  const { initial, sequence } = r.focus;
  const seq = [initial, ...sequence].map(describeStop).join(' → ');
  if ('focus.initial' in rules) {
    out['focus.initial'] = {
      ok: initial.isRoot,
      actual: initial.isRoot ? 'en la raíz' : `en ${describeStop(initial)}`,
      evidence: `foco tras abrir: ${describeStop(initial)}`,
    };
  }
  if ('focus.trap' in rules) {
    const outside = sequence.filter((f) => !f.inRoot);
    out['focus.trap'] = {
      ok: sequence.length ? outside.length === 0 : null,
      actual: !sequence.length ? 'sin datos' : outside.length ? `sale a ${describeStop(outside[0])}` : 'no sale',
      evidence: `Tab × ${sequence.length}: ${seq}`,
    };
  }
  return out;
}

async function probeDismiss(s: Session, ctx: Ctx, way: string): Promise<ProbeResult> {
  await prepare(s, ctx);
  let how = way;
  if (way === 'Escape') {
    await s.page.keyboard.press('Escape');
  } else if (way === 'outside-click') {
    const box = await s.page.locator(marked('root')).boundingBox();
    const vp = s.page.viewportSize()!;
    const pt = ([[5, 5], [vp.width - 5, 5], [5, vp.height - 5], [vp.width - 5, vp.height - 5]] as const).find(
      ([x, y]) => !box || x < box.x || x > box.x + box.width || y < box.y || y > box.y + box.height,
    );
    if (!pt) return { ok: null, actual: 'sin datos', evidence: 'la raíz ocupa toda la ventana: no hay «fuera»' };
    const hit = await s.page.evaluate(([x, y, rootSel]) => {
      const e = document.elementFromPoint(x, y);
      if (!e) return 'nada';
      const root = document.querySelector(rootSel);
      const r = e.getBoundingClientRect();
      const size = `${Math.round(r.width)}×${Math.round(r.height)}` +
        (r.left <= 0 && r.top <= 0 && r.right >= innerWidth && r.bottom >= innerHeight ? ', toda la ventana' : '');
      // Where the element sits with respect to root: a click on any of them is outside the panel.
      const relation = !root ? 'sin raíz'
        : e.contains(root) ? 'contiene la raíz'
        : root.contains(e) ? 'dentro de la raíz'
        : e.parentElement?.contains(root) ? 'fondo: hermano de la raíz o de un ancestro'
        : 'otro';
      return `${e.tagName.toLowerCase()}${e.classList.length ? '.' + [...e.classList].join('.') : ''} (${size}; ${relation})`;
    }, [pt[0], pt[1], marked('root')] as const);
    await s.page.mouse.click(pt[0], pt[1]);
    how = `clic en (${pt[0]}, ${pt[1]}), ${box ? 'fuera de la raíz' : 'sin caja de la raíz'}, sobre ${hit}`;
  } else {
    return { ok: null, actual: 'sin datos', evidence: `vía «${way}» fuera del vocabulario v1` };
  }
  const closed = await gone(s);
  return { ok: closed, actual: closed ? 'se cierra' : 'sigue abierto', evidence: `${how} → ${closed ? 'la raíz desaparece' : 'la raíz sigue en el árbol'}` };
}

/** Clicks each button of root from a fresh open: which ones close, whether they are visible, where focus goes. */
async function probeButtons(s: Session, ctx: Ctx): Promise<Record<string, ProbeResult>> {
  await prepare(s, ctx);
  const count = await s.page.locator(marked('root')).getByRole('button').count();
  const closers: { label: string; visible: boolean }[] = [];
  const tried: string[] = [];
  let focusReturn: ProbeResult | null = null;
  for (let i = 0; i < count; i++) {
    if (i > 0) await prepare(s, ctx);
    const button = s.page.locator(marked('root')).getByRole('button').nth(i);
    await mark(button, 'probe');
    const label = describeAx(await axOf(s, marked('probe')));
    const visible = await button.evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth &&
        el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
    });
    await button.click();
    const closed = await gone(s);
    tried.push(`${label}: ${closed ? 'cierra' : 'no cierra'}`);
    if (!closed) continue;
    closers.push({ label, visible });
    if (!focusReturn) {
      const hasTrigger = await s.page.locator(marked('trigger')).count();
      const onTrigger = hasTrigger
        ? await s.page.waitForFunction((sel) => !!document.activeElement?.matches(sel), marked('trigger'), { timeout: 1000 }).then(() => true, () => false)
        : null;
      const now = await activeStop(s);
      focusReturn = {
        ok: onTrigger,
        actual: onTrigger === null ? 'sin datos' : onTrigger ? 'vuelve al disparador' : `va a ${describeStop(now)}`,
        evidence: onTrigger === null ? 'links/ no define «trigger»' : `tras cerrar con ${label}, foco en ${describeStop(now)}`,
      };
    }
  }
  const visibles = closers.filter((c) => c.visible).map((c) => c.label);
  return {
    'dismiss:buttons': {
      ok: closers.length > 0,
      actual: closers.length ? `cierran: ${closers.map((c) => c.label).join(', ')}` : 'ningún botón cierra',
      evidence: tried.join('; ') || 'sin botones en la raíz',
    },
    'dismiss.visibleButton': {
      ok: visibles.length > 0,
      actual: visibles.length ? `visibles y cierran: ${visibles.join(', ')}` : 'ningún botón visible cierra',
      evidence: tried.join('; ') || 'sin botones en la raíz',
    },
    'focus.return': focusReturn ?? { ok: null, actual: 'sin datos', evidence: 'ningún botón cierra' },
  };
}

/** Focus named, press the key: any of Storybook action, data-pressed (React Aria), click event or navigation counts. */
async function probeActivate(s: Session, ctx: Ctx, key: string): Promise<ProbeResult> {
  await prepare(s, ctx);
  const named = s.page.locator(marked('named'));
  await named.evaluate((el) => {
    window.__a11yDiffSignals = [];
    new MutationObserver(() => { if (el.hasAttribute('data-pressed')) window.__a11yDiffSignals!.push('data-pressed'); })
      .observe(el, { attributes: true, attributeFilter: ['data-pressed'] });
    el.addEventListener('click', () => window.__a11yDiffSignals!.push('click'), { capture: true });
  });
  let navigated = false;
  const onNav = (f: unknown) => { if (f === s.page.mainFrame()) navigated = true; };
  s.page.on('framenavigated', onNav);
  await named.focus();
  await s.page.keyboard.press(key);
  await s.page.waitForTimeout(250);
  s.page.off('framenavigated', onNav);
  const signals = navigated
    ? ['navegación']
    : await s.page.evaluate(() => [...new Set([
        ...(window.__a11yDiffSignals ?? []),
        ...(window.__a11yDiff?.actions ?? []).map((a) => `acción ${a}`),
      ])]);
  return {
    ok: signals.length > 0,
    actual: signals.length ? 'activa' : 'no activa',
    evidence: `${key} con el foco en el elemento → ${signals.length ? signals.join(', ') : 'ninguna señal (acción, data-pressed, click ni navegación)'}`,
  };
}

/** One sequence on the tablist: arrows, End, Home, wrap, automatic activation, then Tab to the panel. */
async function probeTabs(s: Session, ctx: Ctx, rules: Record<string, unknown>): Promise<Record<string, ProbeResult>> {
  await prepare(s, ctx);
  const list = s.page.locator(marked('named'));
  const info = () => list.evaluate((el) => {
    const tabs = [...el.querySelectorAll('[role=tab]')];
    return {
      n: tabs.length,
      active: tabs.indexOf(document.activeElement as Element),
      selected: tabs.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
      vertical: el.getAttribute('aria-orientation') === 'vertical',
    };
  });
  const start = await info();
  const sel0 = Math.max(start.selected, 0);
  const [next, prev] = start.vertical ? ['ArrowDown', 'ArrowUp'] : ['ArrowRight', 'ArrowLeft'];
  await list.locator('[role=tab]').nth(sel0).focus();
  const press = async (k: string) => { await s.page.keyboard.press(k); await s.page.waitForTimeout(60); return info(); };
  const a1 = await press(next);
  const a2 = await press(prev);
  const a3 = await press('End');
  const a4 = await press('Home');
  await press('End');
  const a6 = await press(next);
  const pos = (i: number) => (i < 0 ? 'fuera de las pestañas' : `pestaña ${i + 1}`);
  const trail = `desde ${pos(sel0)}: ${next} → ${pos(a1.active)}, ${prev} → ${pos(a2.active)}, End → ${pos(a3.active)}, Home → ${pos(a4.active)}, End y ${next} → ${pos(a6.active)} (de ${start.n})`;
  const out: Record<string, ProbeResult> = {};
  const moves = asList(rules['keys.move']);
  if (moves.includes('Arrows')) {
    const ok = a1.active === (sel0 + 1) % start.n && a2.active === sel0;
    out['keys.move:Arrows'] = { ok, actual: `${next} → ${pos(a1.active)}, ${prev} → ${pos(a2.active)}`, evidence: trail };
  }
  if (moves.includes('End')) out['keys.move:End'] = { ok: a3.active === start.n - 1, actual: `End → ${pos(a3.active)}`, evidence: trail };
  if (moves.includes('Home')) out['keys.move:Home'] = { ok: a4.active === 0, actual: `Home → ${pos(a4.active)}`, evidence: trail };
  if ('keys.wrap' in rules) out['keys.wrap'] = { ok: a6.active === 0, actual: `desde la última, ${next} → ${pos(a6.active)}`, evidence: trail };
  if ('activation.default' in rules) {
    const automatic = a1.selected === a1.active;
    out['activation.default'] = {
      ok: rules['activation.default'] === 'automatic' ? automatic : !automatic,
      actual: automatic ? 'automatic (la flecha selecciona)' : 'manual (la flecha solo mueve el foco)',
      evidence: `tras ${next}: foco en ${pos(a1.active)}, seleccionada ${pos(a1.selected)}`,
    };
  }
  if ('panel.focus' in rules) {
    const panel = await list.evaluate((el) => {
      const tab = el.querySelector('[role=tab][aria-selected=true]') as HTMLElement | null;
      tab?.focus();
      const p = tab && document.getElementById(tab.getAttribute('aria-controls') ?? '');
      if (!p) return { found: false, interactive: 0 };
      p.setAttribute('data-a11y-diff-panel', '');
      const interactive = [...p.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')].filter((e) => e.getAttribute('tabindex') !== '-1').length;
      return { found: true, interactive };
    });
    if (!panel.found) out['panel.focus'] = { ok: null, actual: 'sin datos', evidence: 'la pestaña seleccionada no apunta a ningún panel (aria-controls)' };
    else if (panel.interactive) out['panel.focus'] = { ok: null, actual: 'no aplica', evidence: `el panel tiene ${panel.interactive} enfocables` };
    else {
      await s.page.keyboard.press('Tab');
      const onPanel = await s.page.evaluate(() => !!document.activeElement?.hasAttribute('data-a11y-diff-panel'));
      const now = await activeStop(s);
      out['panel.focus'] = { ok: onPanel, actual: onPanel ? 'Tab lleva al panel' : `Tab lleva a ${describeStop(now)}`, evidence: 'panel sin enfocables; Tab desde la pestaña seleccionada' };
    }
  }
  return out;
}

// ---------- Focus visible (WCAG 2.4.7): a rule in code, with no intent key ----------

/** Properties that can draw a focus indicator, read on the stop, its ::before and ::after, and its ancestors up to root. */
const FOCUS_PROPS = [
  'outline-style', 'outline-width', 'outline-color', 'outline-offset', 'box-shadow',
  'border-top-color', 'border-right-color', 'border-bottom-color', 'border-left-color',
  'border-top-width', 'border-right-width', 'border-bottom-width', 'border-left-width',
  'background-color', 'background-image', 'color', 'text-decoration-line', 'text-decoration-color',
  'opacity', 'filter', 'transform',
];
const MARGIN = 8;

interface Shot { png: Buffer; css: Record<string, string>; box: { x: number; y: number } }

/** Crop of the stop with a margin (the whole root if the stop is visually hidden) and its focus-related styles. */
async function shotOf(s: Session, i: number): Promise<Shot | null> {
  const el = s.page.locator(`[data-a11y-diff-fv="${i}"]`);
  const b = await el.boundingBox();
  if (!b) return null;
  const area = b.width < 4 || b.height < 4 ? ((await s.page.locator(marked('root')).boundingBox()) ?? b) : b;
  const vp = s.page.viewportSize()!;
  const x = Math.max(0, area.x - MARGIN), y = Math.max(0, area.y - MARGIN);
  const width = Math.min(vp.width, area.x + area.width + MARGIN) - x, height = Math.min(vp.height, area.y + area.height + MARGIN) - y;
  if (width <= 0 || height <= 0) return null;
  const png = await s.page.screenshot({ clip: { x, y, width, height }, animations: 'disabled', caret: 'hide' });
  const css = await el.evaluate((e, [props, rootSel]) => {
    const out: Record<string, string> = {};
    const read = (label: string, node: Element, pseudo?: string) => {
      const cs = getComputedStyle(node, pseudo);
      for (const p of props) out[`${label} ${p}`] = cs.getPropertyValue(p);
    };
    read('elemento', e);
    read('::before', e, '::before');
    read('::after', e, '::after');
    const root = document.querySelector(rootSel);
    let depth = 0;
    for (let a = e.parentElement; a && root?.contains(a); a = a.parentElement) read(`ancestro ${++depth}`, a);
    return out;
  }, [FOCUS_PROPS, marked('root')] as const);
  return { png, css, box: { x: b.x, y: b.y } };
}

/**
 * Each Tab stop inside root, unfocused (state after opening) and focused with Tab.
 * Fails only if the crop is pixel-identical and no focus-related style changes: a missed
 * failure is better than a false one. Crop identical but styles changed: no data.
 */
async function probeFocusVisible(s: Session, ctx: Ctx): Promise<ProbeResult> {
  await prepare(s, ctx);
  const root = s.page.locator(marked('root'));
  const rbox = await root.boundingBox();
  const vp = s.page.viewportSize()!;
  // Pointer away from root, so a hover style is not taken for a focus style.
  const away = ([[1, 1], [vp.width - 1, 1], [1, vp.height - 1], [vp.width - 1, vp.height - 1]] as const).find(
    ([x, y]) => !rbox || x < rbox.x || x > rbox.x + rbox.width || y < rbox.y || y > rbox.y + rbox.height,
  ) ?? [1, 1];
  await s.page.mouse.move(away[0], away[1]);
  const { n, active: first } = await root.evaluate((r, sel) => {
    const stops = [r, ...r.querySelectorAll(sel)].filter((e) =>
      e.matches(sel) && !(e as HTMLButtonElement).disabled && e.getAttribute('tabindex') !== '-1' && e.checkVisibility());
    stops.forEach((e, i) => e.setAttribute('data-a11y-diff-fv', String(i)));
    return { n: stops.length, active: stops.indexOf(document.activeElement as Element) };
  }, TABBABLE);
  if (!n) return { ok: null, actual: 'no aplica', evidence: 'ninguna parada de Tab dentro del componente' };
  // A stop focused on open has no unfocused crop: blur it, unless the component takes focus back (modal containment).
  let active = first;
  if (active >= 0) {
    await s.page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
    await s.page.waitForTimeout(100);
    active = await s.page.evaluate(() => Number(document.activeElement?.getAttribute('data-a11y-diff-fv') ?? -1));
  }

  const base: (Shot | null)[] = [];
  for (let i = 0; i < n; i++) base.push(i === active ? null : await shotOf(s, i));

  const seen = new Map<number, { label: string; verdict: 'cumple' | 'falla' | 'sin datos'; note?: string }>();
  for (let k = 0; k < n + 2 && seen.size < n; k++) {
    await s.page.keyboard.press('Tab');
    await s.page.waitForTimeout(40);
    const i = await s.page.evaluate(() => Number(document.activeElement?.getAttribute('data-a11y-diff-fv') ?? -1));
    if (i < 0 || seen.has(i)) continue;
    const label = describeStop(await activeStop(s));
    const before = base[i];
    if (!before) { seen.set(i, { label, verdict: 'sin datos', note: i === active ? 'ya tenía el foco al abrir' : 'fuera de la ventana' }); continue; }
    const now = await shotOf(s, i);
    if (!now) { seen.set(i, { label, verdict: 'sin datos', note: 'fuera de la ventana' }); continue; }
    if (Math.abs(now.box.x - before.box.x) > 1 || Math.abs(now.box.y - before.box.y) > 1) {
      seen.set(i, { label, verdict: 'sin datos', note: 'se movió al recibir el foco' });
      continue;
    }
    const changed = Object.keys(now.css).filter((key) => now.css[key] !== before.css[key]);
    if (!now.png.equals(before.png)) seen.set(i, { label, verdict: 'cumple' });
    else if (changed.length) seen.set(i, { label, verdict: 'sin datos', note: `captura idéntica, pero cambia ${changed.slice(0, 3).join(', ')}` });
    else seen.set(i, { label, verdict: 'falla' });
  }

  const all = [...seen.values()];
  const fails = all.filter((v) => v.verdict === 'falla').map((v) => v.label);
  const unknown = all.filter((v) => v.verdict === 'sin datos').map((v) => `${v.label} (${v.note})`);
  if (!all.length) return { ok: null, actual: 'sin datos', evidence: `Tab × ${n + 2} no llega a ninguna de las ${n} paradas` };
  return {
    ok: fails.length ? false : unknown.length ? null : true,
    actual: fails.length ? `sin cambio visible: ${fails.join(', ')}` : unknown.length ? 'sin datos' : 'el foco se ve en todas',
    evidence: `Tab por ${all.length} de ${n} paradas` +
      (fails.length ? `; en las que fallan, captura (±${MARGIN} px) idéntica y estilos de foco iguales` : '') +
      (unknown.length ? `; sin datos: ${unknown.join('; ')}` : ''),
    ...(fails.length ? { element: fails.join(', ') } : {}),
  };
}

export async function runProbes(s: Session, ctx: Ctx, r: Reality): Promise<Record<string, ProbeResult>> {
  const rules = ctx.intent.rules;
  const out = focusProbes(r, rules);
  const dismiss = asList(rules.dismiss);
  for (const way of dismiss.filter((w) => w !== 'buttons')) out[`dismiss:${way}`] = await probeDismiss(s, ctx, way);
  if (dismiss.includes('buttons') || 'dismiss.visibleButton' in rules || 'focus.return' in rules) Object.assign(out, await probeButtons(s, ctx));
  for (const key of asList(rules['keys.activate'])) out[`keys.activate:${key}`] = await probeActivate(s, ctx, key);
  if (['keys.move', 'keys.wrap', 'activation.default', 'panel.focus'].some((k) => k in rules)) Object.assign(out, await probeTabs(s, ctx, rules));
  out['focus.visible'] = await probeFocusVisible(s, ctx);
  return out;
}
