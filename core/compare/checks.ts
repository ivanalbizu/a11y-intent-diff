// One check per key of Vocabulary v1 (plan.md). D: the code decides. J: the code only
// gathers evidence and leaves the decision to the judgement skill (or a screen reader).

import { isNoData } from '../intent.ts';
import { docOf, docProps } from '../storybook.ts';
import type { Intent, IntentInstance, Kind, Links, NamedInfo, ProbeResult, Reality, Result, Status } from '../types.ts';
import { asList, describeStop } from './probes.ts';

export type Check = Omit<Result, 'level' | 'story'>;

const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim();
const q = (s: unknown) => (norm(s) ? `«${norm(s)}»` : 'vacío');
const status = (ok: boolean | null): Status => (ok === null ? 'sin datos' : ok ? 'cumple' : 'falla');

export const elementOf = (n: NamedInfo | null) => (!n ? 'sin datos' : n.name ? `${n.role} «${n.name}»` : `${n.role} (sin nombre)`);

function nameSource(n: NamedInfo): string {
  if (n.nameFrom === 'none') return 'sin nombre';
  if (!n.nameTargets.length) return n.nameFrom;
  const targets = n.nameTargets.map((t) =>
    `${t.role ?? t.tag} «${t.text}»${t.inRoot ? '' : ' (fuera del componente)'}${t.firstHeadingInRoot ? ' (primer encabezado)' : ''}`);
  return `${n.nameFrom} → ${targets.join(', ')}`;
}

function check(key: string, type: Kind, element: string, expected: string, ok: boolean | null, actual: string, evidence: string, st?: Status): Check {
  return { key, type, element, expected, actual, evidence, status: st ?? status(ok) };
}

const noData = (key: string, element: string, expected: string, evidence: string): Check =>
  check(key, 'D', element, expected, null, 'sin datos', evidence);

function fromProbe(key: string, element: string, expected: string, p: ProbeResult | undefined, r: Reality): Check {
  if (!p) return noData(key, element, expected, r.errors[0] ?? 'la sonda no se ejecutó');
  const st: Status = p.ok === null ? (p.actual === 'no aplica' ? 'no aplica' : 'sin datos') : p.ok ? 'cumple' : 'falla';
  return check(key, 'D', p.element ?? element, expected, p.ok, p.actual, p.evidence, st);
}

// ---------- Component rules, per story ----------

const SOURCE_ALIAS: Record<string, string> = { placeholder: 'placeholder', title: 'title-attr', content: 'content', label: 'label' };
const MANIFEST_KEYS = new Set(['states', 'heading.level', 'activation.configurable']);

export function checkRules(intent: Intent, r: Reality): Check[] {
  const out: Check[] = [];
  const n = r.named;
  const el = elementOf(n);
  const p = r.probes;

  for (const [key, v] of Object.entries(intent.rules)) {
    if (MANIFEST_KEYS.has(key)) continue;
    if (isNoData(v)) { out.push(noData(key, el, 'sin datos', 'la intención dice «sin datos»')); continue; }
    if (!n && !key.startsWith('dismiss') && !key.startsWith('keys')) { out.push(noData(key, el, String(v), r.errors[0] ?? 'no encuentro el nodo con nombre')); continue; }

    switch (key) {
      case 'name.from': {
        const expected = { content: 'nombre desde su texto', label: 'nombre desde la etiqueta visible enlazada', title: 'nombre desde el título (primer encabezado del componente) vía aria-labelledby' }[String(v)] ?? String(v);
        if (v === 'content' && !n!.visibleText) { out.push(check(key, 'D', el, expected, null, 'sin texto visible', 'lo cubre name.iconOnly', 'no aplica')); break; }
        const t = n!.nameTargets;
        const ok =
          v === 'content' ? n!.nameFrom === 'content'
          : v === 'label' ? ['label', 'aria-labelledby'].includes(n!.nameFrom) && t.length > 0 && t.every((x) => x.visible && x.inRoot)
          : v === 'title' ? n!.nameFrom === 'aria-labelledby' && t.length > 0 && t[0].firstHeadingInRoot && t.every((x) => x.inRoot)
          : null;
        out.push(check(key, 'D', el, expected, ok, nameSource(n!), `CDP name.sources: ${n!.nameFrom}; aria-labelledby=${n!.attrs['aria-labelledby'] ?? 'ausente'}`));
        break;
      }
      case 'name.iconOnly': {
        const expected = 'sin texto visible: aria-label no vacío';
        if (n!.visibleText) { out.push(check(key, 'D', el, expected, null, `texto visible ${q(n!.visibleText)}`, 'tiene texto: lo cubre name.from', 'no aplica')); break; }
        const label = norm(n!.attrs['aria-label']);
        out.push(check(key, 'D', el, expected, !!label && !!n!.name, `aria-label ${label ? q(label) : 'ausente'}; nombre ${q(n!.name)}`, `texto visible: ninguno; árbol: ${el}`));
        break;
      }
      case 'name.notFrom': {
        const banned = asList(v).map((x) => SOURCE_ALIAS[x] ?? x);
        out.push(check(key, 'D', el, `nombre que no sale de: ${asList(v).join(', ')}`, !banned.includes(n!.nameFrom), nameSource(n!), `CDP name.sources: ${n!.nameFrom}`));
        break;
      }
      case 'name.required':
        out.push(check(key, 'D', el, 'tiene nombre', !!n!.name, n!.name ? q(n!.name) : 'sin nombre', `árbol: ${el}; aria-label=${n!.attrs['aria-label'] ?? 'ausente'}, aria-labelledby=${n!.attrs['aria-labelledby'] ?? 'ausente'}`));
        break;
      case 'label.visible': {
        const ok = n!.labels.some((l) => l.visible) || (n!.nameFrom === 'aria-labelledby' && n!.nameTargets.some((t) => t.visible));
        const actual = n!.labels.length ? n!.labels.map((l) => `<label> ${q(l.text)}${l.visible ? '' : ' (oculta)'}`).join(', ') : 'sin <label> asociado';
        out.push(check(key, 'D', el, 'etiqueta visible enlazada', ok, actual, `labels.length = ${n!.labels.length}; aria-labelledby=${n!.attrs['aria-labelledby'] ?? 'ausente'}`));
        break;
      }
      case 'description.linked': {
        const d = n!.describedBy;
        const ok = d.length > 0 && d.every((x) => x.exists && x.text) && d.some((x) => x.inRoot) && !!n!.description;
        const actual = d.length ? d.map((x) => (x.exists ? q(x.text) : `#${x.id} no existe`)).join(', ') : 'aria-describedby ausente';
        out.push(check(key, 'D', el, 'aria-describedby → texto de descripción del componente', ok, actual, `CDP description: ${q(n!.description)}`));
        break;
      }
      case 'description.announced':
        out.push(n!.description
          ? check(key, 'J', el, 'la descripción se oye al entrar', null, `descripción en el árbol: ${q(n!.description)}`, 'si se oye lo decide un lector (Orca)', 'juicio')
          : check(key, 'D', el, 'la descripción se oye al entrar', false, 'sin descripción en el árbol', 'sin descripción no hay nada que anunciar'));
        break;
      case 'error': {
        const a = n!.attrs;
        const invalid = a['aria-invalid'] === 'true' || a['data-invalid'] !== null || a['root[data-invalid]'] !== null;
        if (!invalid) { out.push(check(key, 'D', el, asList(v).join(', '), null, 'sin error', 'la story no muestra un error', 'no aplica')); break; }
        const ok = (!asList(v).includes('aria-invalid') || a['aria-invalid'] === 'true') &&
          (!asList(v).includes('linked-message') || n!.describedBy.some((x) => x.exists && x.text));
        out.push(check(key, 'D', el, asList(v).join(', '), ok, `aria-invalid=${a['aria-invalid'] ?? 'ausente'}; describedby: ${n!.describedBy.map((x) => q(x.text)).join(', ') || 'ninguno'}`, 'campo inválido'));
        break;
      }
      case 'required': {
        const a = n!.attrs;
        const attr = a.required !== null || a['aria-required'] === 'true';
        const visible = n!.labels.some((l) => /\*|required|obligatori/i.test(l.text));
        if (!attr && !visible) { out.push(check(key, 'D', el, asList(v).join(', '), null, 'no obligatorio', 'la story no muestra el campo obligatorio', 'no aplica')); break; }
        const ok = (!asList(v).includes('attribute') || attr) && (!asList(v).includes('visible-text') || visible);
        out.push(check(key, 'D', el, asList(v).join(', '), ok, `atributo: ${attr ? 'sí' : 'no'}; texto visible: ${visible ? 'sí' : 'no'}`, `required=${a.required ?? 'ausente'}, aria-required=${a['aria-required'] ?? 'ausente'}`));
        break;
      }
      case 'keys.activate':
        for (const k of asList(v)) out.push(fromProbe(`keys.activate:${k}`, el, `${k} activa`, p[`keys.activate:${k}`], r));
        if (n?.role === 'link') {
          out.push(check('keys.activate:rol', 'J', el, 'botón (Enter y Espacio)', null, 'se expone como link: solo Enter', `href=${n.attrs.href}; ¿botón o enlace? lo decide la skill`, 'juicio'));
        }
        break;
      case 'type': {
        const bg = r.background;
        if (!bg) { out.push(noData(key, el, String(v), r.backgroundNote ?? r.errors[0] ?? 'no se pudo mirar el fondo')); break; }
        const hiddenAll = bg.elements > 0 && bg.exposed === 0;
        const isModal = n!.role === 'dialog' && (hiddenAll || bg.ariaModal);
        const ok = v === 'modal' ? isModal : v === 'non-modal' ? n!.role === 'dialog' && !isModal : v === 'alert' ? n!.role === 'alertdialog' : null;
        out.push(check(key, 'D', el, String(v), ok,
          `rol ${n!.role}; fondo expuesto: ${bg.exposed} de ${bg.elements}; aria-modal ${bg.ariaModal ? 'sí' : 'no'}`,
          `DOM, hermanos de la ${bg.fromBox ? 'caja' : 'raíz'} y de sus ancestros: ${bg.inert} inert, ${bg.ariaHidden} aria-hidden${v === 'modal' && !ok && bg.exposedText ? `; expuesto: ${bg.exposedText}` : ''}`));
        break;
      }
      case 'focus.initial':
        out.push(fromProbe(key, el, 'al abrir, foco en la raíz', p[key], r));
        break;
      case 'focus.trap':
        out.push(fromProbe(key, el, 'Tab no sale del componente', p[key], r));
        break;
      case 'focus.return':
        out.push(fromProbe(key, el, 'al cerrar, foco en el disparador', p[key], r));
        break;
      case 'dismiss':
        for (const way of asList(v)) out.push(fromProbe(`dismiss:${way}`, el, `se cierra con ${way}`, p[`dismiss:${way}`], r));
        break;
      case 'dismiss.visibleButton': {
        const probe = p[key];
        out.push(fromProbe(key, el, 'un botón visible cierra', probe, r));
        if (probe?.ok) {
          out.push(check(`${key}:acción`, 'J', el, 'cierra sin ejecutar la acción', null, probe.actual, 'qué botón cierra sin ejecutar la acción lo decide la skill a partir de los nombres', 'juicio'));
        }
        break;
      }
      case 'keys.move':
        for (const k of asList(v)) out.push(fromProbe(`keys.move:${k}`, el, `${k} mueve el foco entre pestañas`, p[`keys.move:${k}`], r));
        break;
      case 'keys.wrap':
        out.push(fromProbe(key, el, 'desde la última, la flecha va a la primera', p[key], r));
        break;
      case 'activation.default':
        out.push(fromProbe(key, el, String(v), p[key], r));
        break;
      case 'panel.focus':
        out.push(fromProbe(key, el, 'si el panel no tiene nada interactivo, recibe el foco con Tab', p[key], r));
        break;
      default:
        out.push(noData(key, el, String(v), 'clave fuera del vocabulario v1'));
    }
  }
  // WCAG rule checked in code for every story, with no intent key (like an axe violation).
  if (p['focus.visible']) out.push(fromProbe('focus.visible', el, 'el foco se ve al llegar con Tab (WCAG 2.4.7)', p['focus.visible'], r));
  return out;
}

// ---------- Instance values ----------

/** First lap of Tab: stops until one repeats. */
function firstLap(r: Reality) {
  const seen = new Set<string>();
  const lap = [];
  for (const f of r.focus?.sequence ?? []) {
    const id = `${f.role}|${f.name}|${f.stop ?? ''}`;
    if (seen.has(id)) break;
    seen.add(id);
    lap.push(f);
  }
  return lap;
}

export function checkValues(instance: IntentInstance, r: Reality): Check[] {
  const out: Check[] = [];
  const n = r.named;
  const el = elementOf(n);
  for (const [key, v] of Object.entries(instance.values)) {
    if (isNoData(v)) { out.push(noData(key, el, 'sin datos', 'la intención dice «sin datos»')); continue; }
    switch (key) {
      case 'name':
        out.push(n
          ? check(key, 'D', el, q(v), norm(n.name) === norm(v), n.name ? q(n.name) : 'sin nombre', `árbol: ${el} (nombre: ${nameSource(n)})`)
          : noData(key, el, q(v), r.errors[0] ?? 'no encuentro el nodo con nombre'));
        break;
      case 'headings':
        (v as { text: string; level: number }[]).forEach((h, i) => {
          const link = r.links.find((l) => l.kind === 'heading' && l.index === i);
          const expected = `${q(h.text)}, h${h.level}`;
          if (!link?.via) { out.push(noData(`headings[${i}]`, `encabezado ${q(h.text)}`, expected, link?.note ?? 'sin enlace')); return; }
          const element = `heading ${q(link.name)}`;
          const how = `enlace: ${link.via === 'links' ? 'links/' : 'por nombre'}; árbol: heading ${q(link.name)} [level=${link.level}]`;
          out.push(check(`headings[${i}].level`, 'D', element, `h${h.level}`, link.level === h.level, link.level ? `h${link.level}` : 'sin nivel', how));
          out.push(check(`headings[${i}].text`, 'D', element, q(h.text), norm(link.name) === norm(h.text), q(link.name), how));
        });
        break;
      case 'focusOrder': {
        const labels = v as string[];
        const links = r.links.filter((l) => l.kind === 'focusOrder');
        const linked = labels.filter((_, i) => links[i]?.via);
        const missing = labels.filter((_, i) => !links[i]?.via);
        const lap = firstLap(r);
        const real = lap.filter((f) => f.stop).map((f) => f.stop!);
        const ok = linked.length ? real.join('|') === linked.join('|') : null;
        const linkInfo = links.map((l) => (l.via ? `${l.label} → ${l.role} ${q(l.name)} (${l.via === 'links' ? 'links/' : 'nombre'})` : `${l.label}: ${l.note}`)).join('; ');
        out.push(check(key, 'D', 'secuencia de Tab', linked.join(' → ') || 'sin datos', ok,
          (real.join(' → ') || 'ninguna parada enlazada recibe foco') + (missing.length ? ` (sin enlace: ${missing.join(', ')})` : ''),
          `primera vuelta tras abrir: ${lap.map(describeStop).join(' → ')}. Enlaces: ${linkInfo}`));
        break;
      }
      case 'items': {
        const real = r.items.map((i) => i.name);
        const exp = v as string[];
        const diffs = exp.map((e, i) => (norm(real[i]) === norm(e) ? null : `posición ${i + 1}: ${q(real[i])} en lugar de ${q(e)}`)).filter(Boolean);
        if (real.length > exp.length) diffs.push(`sobran: ${real.slice(exp.length).map(q).join(', ')}`);
        out.push(check(key, 'D', `${r.items[0]?.role ?? 'elementos'} de ${el}`, exp.join(', '), diffs.length === 0, diffs.length ? diffs.join('; ') : real.join(', '), `árbol: ${real.map(q).join(', ')}`));
        break;
      }
      case 'selected': {
        const sel = r.items.find((i) => i.selected);
        out.push(check(key, 'D', el, q(v), norm(sel?.name) === norm(v), sel ? q(sel.name) : 'ninguno seleccionado', `árbol: ${sel ? `${sel.role} ${q(sel.name)} [selected]` : 'sin [selected]'}`));
        break;
      }
      case 'type':
      case 'autocomplete': {
        const a = n?.attrs[key] ?? null;
        out.push(check(key, 'D', el, `${key}="${v}"`, a === v, a === null ? `${key} ausente` : `${key}="${a}"`, `DOM: atributo ${key} del ${n?.role ?? 'elemento'}`));
        break;
      }
      default:
        out.push(noData(key, el, String(v), 'clave fuera del vocabulario v1'));
    }
  }
  return out;
}

// ---------- Rules answered by the manifest (once per component) ----------

const STATE_PROPS: Record<string, string[]> = {
  disabled: ['isDisabled', 'disabled'],
  pressed: ['isSelected', 'isPressed', 'aria-pressed', 'pressed'],
  loading: ['isPending', 'isLoading', 'loading'],
};

export async function checkManifest(intent: Intent, links: Links): Promise<Check[]> {
  const out: Check[] = [];
  const doc = docOf(intent.instances[0]?.story ?? '');
  const hasProp = async (key: string, docId: string, candidates: string[], expected: string) => {
    const element = `${intent.component} (manifest ${docId})`;
    const props = await docProps(docId);
    if (!props) return noData(key, element, expected, `el Storybook MCP no responde (docs-show ${docId})`);
    const found = candidates.find((c) => props.includes(c));
    return check(key, 'D', element, expected, !!found, found ? `prop ${found}` : `sin prop (${candidates.join(', ')})`, `Storybook MCP docs-show ${docId}: ${props.length} props`);
  };
  for (const [key, v] of Object.entries(intent.rules)) {
    if (!MANIFEST_KEYS.has(key)) continue;
    if (isNoData(v)) { out.push(noData(key, intent.component, 'sin datos', 'la intención dice «sin datos»')); continue; }
    if (key === 'states') {
      for (const state of asList(v)) {
        out.push(await hasProp(`states:${state}`, doc, STATE_PROPS[state] ?? [state], `puede exponer «${state}»`));
      }
    } else {
      const ref = links.props?.[key];
      if (key === 'heading.level' && !ref) {
        out.push(noData(key, intent.component, 'el nivel del título se elige por instancia', 'links/ no indica qué doc del manifest aporta la prop de nivel'));
        continue;
      }
      const expected = key === 'heading.level' ? 'el nivel del título se elige por instancia' : 'la activación se puede configurar';
      out.push(await hasProp(key, ref?.doc ?? doc, ref ? [ref.prop] : ['keyboardActivation'], expected));
    }
  }
  return out;
}
