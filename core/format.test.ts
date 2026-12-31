import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parse } from 'yaml';
import { comparisonText, realityText, realityView } from './format.ts';
import { STORYBOOK } from './storybook.ts';
import type { Reality } from './types.ts';

test('the measured Storybook goes first, so the header and the counts stay together', () => {
  const lines = comparisonText('Dialog', ['sds-primitives-dialog--story-dialog'], [], []).split('\n');
  assert.deepEqual(lines, [
    `Storybook: ${STORYBOOK}`,
    'Dialog · 1 story: story-dialog',
    '0 resultados: 0 fallan · 0 de juicio · 0 sin datos · 0 cumplen · 0 no aplican',
  ]);
});

test('reality says the measured Storybook in a comment, so the YAML keeps the same data', () => {
  const reality: Reality = {
    story: 'sds-primitives-dialog--story-dialog', component: 'Dialog', url: 'sin usar', state: 'abierto',
    named: null, tree: ['dialog "Open Dialog"', { 'group "Amount: # 1"': ['textbox "Amount"'] }], background: null, inertInside: 0,
    trigger: { role: 'button', name: 'Open Dialog', inert: true }, items: [], links: [], focus: null, probes: {}, errors: ['un aviso'],
  };
  const text = realityText(reality);
  assert.equal(text.split('\n')[0], `# Storybook: ${STORYBOOK}`);
  assert.deepEqual(parse(text), realityView(reality));
});
