// The seven pages of plan.md («Ajustes al implementar», `modal`), in a real browser and
// without Storybook: two are modal, five are not. The hidden button is the one React Aria
// puts next to the dialog when it gets isDismissable.

import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import type { Browser } from 'playwright';
import { checkRules } from '../compare/checks.ts';
import { checkLinks } from '../links.ts';
import type { Find, Intent, Links, NamedInfo, Reality } from '../types.ts';
import { launch, newSession, type Session } from './browser.ts';
import { background } from './capture.ts';
import { mark } from './steps.ts';

const HIDDEN = 'position:absolute; width:1px; height:1px; overflow:hidden; clip-path:inset(50%)';
const DISMISS = `<div style="${HIDDEN}"><button tabindex="-1" aria-label="Dismiss"></button></div>`;
const DIALOG = '<section role="dialog" aria-label="Refund"><button>Cancel</button></section>';
const BOX = `<div class="box">${DISMISS}${DIALOG}</div>`;
const app = (attr = '') => `<div id="app" ${attr}><button>Open Dialog</button></div>`;

const PAGES: { page: string; html: string; modal?: Find; isModal: boolean; exposed?: string }[] = [
  { page: 'portal, page inert', html: `${app('inert')}<div>${BOX}</div>`, modal: { css: '.box' }, isModal: true },
  { page: 'inline, page inert', html: `<main><p inert>Orders</p>${BOX}</main>`, modal: { css: '.box' }, isModal: true },
  { page: 'portal, page not inert', html: `${app()}<div>${BOX}</div>`, modal: { css: '.box' }, isModal: false, exposed: 'button «Open Dialog»' },
  {
    page: 'portal, with a toast region that is not inert',
    html: `${app('inert')}<div role="region" aria-label="Notifications"><p>Saved</p></div><div>${BOX}</div>`,
    modal: { css: '.box' }, isModal: false, exposed: 'region «Notifications»',
  },
  { page: 'inline, page text next to the dialog', html: `<main><p>Orders</p>${DIALOG}</main>`, isModal: false, exposed: 'texto «Orders»' },
  {
    page: 'inline, only the footer is inert',
    html: `<main><p>Orders</p>${DIALOG}</main><footer inert>Contact</footer>`, isModal: false, exposed: 'texto «Orders»',
  },
  {
    page: 'page text in the same container as the dialog, the rest inert',
    html: `${app('inert')}<div><p>Orders</p>${DIALOG}</div>`, isModal: false, exposed: 'texto «Orders»',
  },
];

let browser: Browser;
let s: Session;
before(async () => { browser = await launch(); s = await newSession(browser); });
after(() => browser.close());

const NAMED: NamedInfo = {
  role: 'dialog', name: 'Refund', nameFrom: 'aria-label', nameTargets: [], description: '', describedBy: [], labels: [], visibleText: '', attrs: {}, states: [],
};

async function typeOf(html: string, modal?: Find, type = 'modal') {
  await s.page.setContent(`<!doctype html><body>${html}</body>`);
  const root = s.page.getByRole('dialog');
  await mark(root, 'root');
  await mark(root, 'named');
  const links: Links = { format: 'a11y-links/1', component: 'Dialog', root: { role: 'dialog' }, modal };
  const seen = await background(s, links, true);
  const intent = { rules: { type } } as unknown as Intent;
  const [check] = checkRules(intent, { named: NAMED, probes: {}, errors: [], ...seen } as unknown as Reality);
  return check;
}

for (const { page, html, modal, isModal, exposed } of PAGES) {
  test(`${isModal ? 'modal' : 'not modal'}: ${page}`, async () => {
    const check = await typeOf(html, modal);
    assert.equal(check.status, isModal ? 'cumple' : 'falla', check.actual);
    if (exposed) assert.ok(check.evidence.endsWith(`; expuesto: ${exposed}`), check.evidence);
    else assert.doesNotMatch(check.evidence, /expuesto/);
  });
}

test('without the key nothing changes: the hidden button still counts, and the evidence names it', async () => {
  const check = await typeOf(PAGES[0].html);
  assert.equal(check.status, 'falla');
  assert.match(check.actual, /fondo expuesto: 1 de 2/);
  assert.match(check.evidence, /^DOM, hermanos de la raíz .*; expuesto: button «Dismiss»$/);
});

test('a link that finds no box around the dialog is «sin datos», even with aria-modal', async () => {
  const ariaModal = PAGES[0].html.replace('role="dialog"', 'role="dialog" aria-modal="true"');
  // Not there; there, but not around the dialog.
  for (const css of ['.gone', '#app']) {
    for (const type of ['modal', 'non-modal']) {
      const check = await typeOf(ariaModal, { css }, type);
      assert.equal(check.status, 'sin datos', `${css}, ${type}`);
      assert.match(check.evidence, /links\/: modal .* no encuentra nada que contenga la raíz/);
    }
  }
});

test('with nested boxes, the closest one to the dialog counts', async () => {
  const check = await typeOf(`<div class="box">${app()}${BOX}</div>`, { css: '.box' });
  assert.equal(check.status, 'falla');
  assert.match(check.evidence, /expuesto: button «Open Dialog»$/);
});

test('the evidence stays short: five names, long texts cut, empty elements by their tag', async () => {
  const many = Array.from({ length: 7 }, (_, i) => `<button>B${i}</button>`).join('');
  assert.match((await typeOf(many + DIALOG)).evidence, /expuesto: button «B0», .*button «B4» y 2 más$/);
  assert.match((await typeOf(`<p>${'word '.repeat(40)}</p>${DIALOG}`)).evidence, /expuesto: texto «.{60}…»$/);
  assert.match((await typeOf(`<div id="toasts"></div>${DIALOG}`)).evidence, /expuesto: <div> sin nada en el árbol$/);
});

test('links/ takes `modal` as a place to look, and still rejects expected values', () => {
  const base: Links = { format: 'a11y-links/1', component: 'Dialog', root: { role: 'dialog' } };
  assert.doesNotThrow(() => checkLinks({ ...base, modal: { css: '.box' } }, 'x.yaml'));
  assert.throws(() => checkLinks({ ...base, modal: { css: '.box', inert: true } } as unknown as Links, 'x.yaml'), /no permitida en modal/);
  assert.throws(() => checkLinks({ ...base, modal: 'root' } as unknown as Links, 'x.yaml'), /modal debe ser un objeto/);
});
