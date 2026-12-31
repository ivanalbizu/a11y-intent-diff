import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comparisonText } from './format.ts';
import { STORYBOOK } from './storybook.ts';

test('the measured Storybook goes first, so the header and the counts stay together', () => {
  const lines = comparisonText('Dialog', ['sds-primitives-dialog--story-dialog'], [], []).split('\n');
  assert.deepEqual(lines, [
    `Storybook: ${STORYBOOK}`,
    'Dialog · 1 story: story-dialog',
    '0 resultados: 0 fallan · 0 de juicio · 0 sin datos · 0 cumplen · 0 no aplican',
  ]);
});
