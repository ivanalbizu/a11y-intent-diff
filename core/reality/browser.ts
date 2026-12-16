// Headless Chromium with a CDP session. One browser per run, one page per session.

import { chromium, type Browser, type CDPSession, type Page } from 'playwright';
import { storyUrl } from '../storybook.ts';

export interface Session {
  page: Page;
  cdp: CDPSession;
}

export const VIEWPORT = { width: 1280, height: 720 };

export function launch(): Promise<Browser> {
  // --no-sandbox: VS Code runs as a Flatpak here, same flag as the Playwright MCP in .mcp.json.
  return chromium.launch({ args: ['--no-sandbox'] });
}

declare global {
  interface Window {
    __a11yDiff?: { rendered: boolean; actions: string[] };
    __a11yDiffSignals?: string[];
    __STORYBOOK_ADDONS_CHANNEL__?: { on(event: string, fn: (payload: any) => void): void };
  }
}

/** Runs before the story's scripts: listens to the preview channel for render end and actions. */
function hookStorybook() {
  const timer = setInterval(() => {
    const channel = window.__STORYBOOK_ADDONS_CHANNEL__;
    if (!channel) return;
    clearInterval(timer);
    const state = { rendered: false, actions: [] as string[] };
    window.__a11yDiff = state;
    // STORY_RENDERED is emitted after the play function, if any, has finished.
    channel.on('storyRendered', () => (state.rendered = true));
    channel.on('storybook/actions/action-event', (a) => state.actions.push(String(a?.data?.name ?? 'acción')));
  }, 5);
}

export async function newSession(browser: Browser): Promise<Session> {
  const context = await browser.newContext({ viewport: VIEWPORT });
  const page = await context.newPage();
  await page.addInitScript(hookStorybook);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Accessibility.enable');
  return { page, cdp };
}

/** Fresh load of the story, waiting until Storybook says it has rendered (play included). */
export async function loadStory(s: Session, story: string) {
  await s.page.goto(storyUrl(story));
  await s.page.waitForFunction(() => window.__a11yDiff?.rendered === true, null, { timeout: 20000 });
}
