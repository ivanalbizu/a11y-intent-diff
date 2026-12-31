// Shared types for the core. Strings meant for the user are in Spanish.

// ---------- Intent (intent/<component>.json, format a11y-intent/1) ----------

export interface IntentInstance {
  story: string;
  values: Record<string, unknown>;
  evidence?: {
    headings?: { node: string; resolved?: boolean }[];
    focusOrder?: { n: number; type: string; target: string; node: string | null; path?: string }[];
  };
}

export interface Intent {
  format: string;
  component: string;
  figma: Record<string, unknown>;
  rules: Record<string, unknown>;
  instances: IntentInstance[];
  warnings: string[];
}

// ---------- Links (links/<component>.yaml, format a11y-links/1) ----------
// Where to look in the tree. Never what to expect.

export interface Find {
  role?: string;
  name?: string;
  nth?: number;
  css?: string;
}

/** A Find, or a reference to the component root or its trigger. */
export type Target = Find | 'root' | 'trigger';

export type Step =
  | { click: Target }
  | { clickAt: [number, number] }
  | { press: string }
  | { tab: number }
  | { focus: Target }
  | { waitFor: Target }
  | { waitGone: Target };

export interface PropRef {
  doc: string;
  prop: string;
}

export interface StoryLinks {
  open?: Step[];
  elements?: { figma: string; find: Find }[];
}

export interface Links {
  format: 'a11y-links/1';
  component: string;
  /** Component container: crops the tree and scopes every search. */
  root: Find;
  /** Node that carries the component's name, inside root. Defaults to root. */
  named?: Find;
  /** Box of the modal, around root: only what is outside it counts as background. Defaults to root. */
  modal?: Find;
  trigger?: Find;
  props?: Record<string, PropRef>;
  stories?: Record<string, StoryLinks>;
}

// ---------- Minimal CDP accessibility types ----------

export interface AXRelatedNode {
  backendDOMNodeId: number;
  idref?: string;
  text?: string;
}
export interface AXValueSource {
  type: string;
  value?: AXValue;
  attribute?: string;
  attributeValue?: AXValue;
  superseded?: boolean;
  nativeSource?: string;
}
export interface AXValue {
  type: string;
  value?: any;
  relatedNodes?: AXRelatedNode[];
  sources?: AXValueSource[];
}
export interface AXProperty {
  name: string;
  value: AXValue;
}
export interface AXNode {
  nodeId: string;
  ignored: boolean;
  role?: AXValue;
  name?: AXValue;
  description?: AXValue;
  properties?: AXProperty[];
  childIds?: string[];
  backendDOMNodeId?: number;
}

// ---------- Reality (reality/<story>.yaml) ----------

export interface NameTarget {
  tag: string;
  role: string | null;
  text: string;
  inRoot: boolean;
  visible: boolean;
  firstHeadingInRoot: boolean;
}

export interface NamedInfo {
  role: string;
  name: string;
  /** Winning name source: content, aria-label, aria-labelledby, label, placeholder, title-attr, none… */
  nameFrom: string;
  nameTargets: NameTarget[];
  description: string;
  describedBy: { id: string; exists: boolean; text: string; inRoot: boolean }[];
  labels: { text: string; visible: boolean }[];
  visibleText: string;
  attrs: Record<string, string | null>;
  states: string[];
}

export interface Background {
  /** Set when the count starts at the box that `modal` finds in links/, not at root. */
  fromBox?: true;
  /** Rendered elements outside root or the box (its siblings and those of its ancestors). */
  elements: number;
  inert: number;
  ariaHidden: number;
  /** Neither inert nor aria-hidden: still reachable by assistive tech. */
  exposed: number;
  /** What they show in the tree, as roles and names. Only if the intent says `type`. */
  exposedText?: string;
  ariaModal: boolean;
}

export interface FocusStop {
  role: string;
  name: string;
  inRoot: boolean;
  isRoot: boolean;
  /** Intent label of the linked focus stop, if this element is one. */
  stop: string | null;
}

export interface LinkResult {
  kind: 'focusOrder' | 'heading';
  index: number;
  figma: string | null;
  label: string;
  via: 'links' | 'nombre' | null;
  role?: string;
  name?: string;
  level?: number | null;
  note?: string;
}

export interface ProbeResult {
  /** true: meets; false: fails; null: not applicable or no data. */
  ok: boolean | null;
  /** Element to report, when it is not the named node (focus.visible: the stops that fail). */
  element?: string;
  actual: string;
  evidence: string;
}

export interface Reality {
  story: string;
  component: string;
  url: string;
  state: 'inicial' | 'abierto' | 'tras los pasos';
  named: NamedInfo | null;
  tree: unknown[];
  background: Background | null;
  /** Why there is no background: the `modal` link finds nothing. */
  backgroundNote?: string;
  inertInside: number;
  trigger: { role: string; name: string; inert: boolean } | null;
  /** Items inside root (tabs, options, menu items) in tree order. */
  items: { role: string; name: string; selected: boolean }[];
  links: LinkResult[];
  focus: { initial: FocusStop; sequence: FocusStop[] } | null;
  probes: Record<string, ProbeResult>;
  errors: string[];
}

// ---------- Compare ----------

export type Status = 'falla' | 'cumple' | 'juicio' | 'sin datos' | 'no aplica';
export type Kind = 'D' | 'J';
export type Level = 'componente' | 'instancia';

export interface Result {
  key: string;
  level: Level;
  /** Short story id, or "todas" when a component rule is reported once. */
  story: string;
  /** Set when the stories cannot settle the level: why it is provisional. */
  provisional?: string;
  status: Status;
  type: Kind;
  element: string;
  expected: string;
  actual: string;
  evidence: string;
}
