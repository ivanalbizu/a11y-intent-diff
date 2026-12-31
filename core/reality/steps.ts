// Locating elements from links/ and running steps.

import type { Locator, Page } from 'playwright';
import type { Find, Links, Step, Target } from '../types.ts';

export const ATTR = 'data-a11y-diff';
/** CSS selector of an element marked with a token (root, named, trigger, stop-2…). */
export const marked = (token: string) => `[${ATTR}~="${token}"]`;

type Role = Parameters<Page['getByRole']>[0];

const allMatches = (scope: Page | Locator, find: Find): Locator =>
  find.css
    ? scope.locator(find.css)
    : scope.getByRole(find.role as Role, find.name ? { name: find.name, exact: true } : {});

export function findLocator(scope: Page | Locator, find: Find): Locator {
  const all = allMatches(scope, find);
  return find.nth !== undefined ? all.nth(find.nth) : all.first();
}

/** The closest match that contains the marked root. In document order, that is the last one. */
export function findAroundRoot(page: Page, find: Find): Locator {
  const around = allMatches(page, find).filter({ has: page.locator(marked('root')) });
  return find.nth !== undefined ? around.nth(find.nth) : around.last();
}

/** "root" and "trigger" use the marked element once it exists, links/ before that. */
export async function locate(page: Page, links: Links, target: Target): Promise<Locator> {
  if (target === 'root' || target === 'trigger') {
    const m = page.locator(marked(target));
    if (await m.count()) return m.first();
    const find = target === 'root' ? links.root : links.trigger;
    if (!find) throw new Error(`links: falta «${target}»`);
    return findLocator(page, find);
  }
  return findLocator(page, target);
}

/** Adds a token to the element's data-a11y-diff attribute. */
export async function mark(loc: Locator, token: string) {
  await loc.evaluate(
    (el, [attr, tok]) => {
      const tokens = new Set((el.getAttribute(attr) ?? '').split(' ').filter(Boolean));
      tokens.add(tok);
      el.setAttribute(attr, [...tokens].join(' '));
    },
    [ATTR, token] as const,
  );
}

export const settle = (page: Page, ms = 80) => page.waitForTimeout(ms);

export async function runSteps(page: Page, links: Links, steps: Step[]) {
  for (const step of steps) {
    if ('click' in step) await (await locate(page, links, step.click)).click();
    else if ('clickAt' in step) await page.mouse.click(step.clickAt[0], step.clickAt[1]);
    else if ('press' in step) await page.keyboard.press(step.press);
    else if ('tab' in step) for (let i = 0; i < step.tab; i++) await page.keyboard.press('Tab');
    else if ('focus' in step) await (await locate(page, links, step.focus)).focus();
    else if ('waitFor' in step) await (await locate(page, links, step.waitFor)).waitFor({ state: 'visible', timeout: 5000 });
    else if ('waitGone' in step) await (await locate(page, links, step.waitGone)).waitFor({ state: 'hidden', timeout: 5000 });
    await settle(page);
  }
}
