// Probes: interaction sequences derived from the intent rules. Each one that changes
// state starts from a fresh load plus the story's "open" steps.

import type { Session } from '../reality/browser.ts';
import { activeStop, axOf, prepare, type Ctx } from '../reality/capture.ts';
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
    const hit = await s.page.evaluate(([x, y]) => {
      const e = document.elementFromPoint(x, y);
      return e ? e.tagName.toLowerCase() + (e.classList.length ? '.' + [...e.classList].join('.') : '') : 'nada';
    }, pt);
    await s.page.mouse.click(pt[0], pt[1]);
    how = `clic en (${pt[0]}, ${pt[1]}), sobre ${hit}`;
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

export async function runProbes(s: Session, ctx: Ctx, r: Reality): Promise<Record<string, ProbeResult>> {
  const rules = ctx.intent.rules;
  const out = focusProbes(r, rules);
  const dismiss = asList(rules.dismiss);
  for (const way of dismiss.filter((w) => w !== 'buttons')) out[`dismiss:${way}`] = await probeDismiss(s, ctx, way);
  if (dismiss.includes('buttons') || 'dismiss.visibleButton' in rules || 'focus.return' in rules) Object.assign(out, await probeButtons(s, ctx));
  for (const key of asList(rules['keys.activate'])) out[`keys.activate:${key}`] = await probeActivate(s, ctx, key);
  if (['keys.move', 'keys.wrap', 'activation.default', 'panel.focus'].some((k) => k in rules)) Object.assign(out, await probeTabs(s, ctx, rules));
  return out;
}
