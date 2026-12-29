import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compareWithCss, contrast, fails, measure, onPairs, over, parseHex, ratioText, readTokens, surfacePairs } from './tokens.ts';

const WHITE = parseHex('#fff');
const on = (fg: string, bg: string) => contrast(parseHex(fg), parseHex(bg), WHITE);

const token = (light: string, dark = light, other?: string) => ({
  $value: light,
  $extensions: { 'com.figma.sds': { modes: { sds_light: light, sds_dark: dark, ...(other ? { brand_b_light: other } : {}) } } },
});
const sample = () => ({
  '@color_primitives': {
    white: { 1000: { $value: '#FFFFFF' } },
    red: { 100: { $value: '#fee9e7' }, 500: { $value: '#ec221f' }, 700: { $value: '#900b09' } },
  },
  '@color': {
    background: {
      default: { default: token('{@color_primitives.White.1000}') },
      danger: { default: token('{@color_primitives.Red.500}', '{@color_primitives.Red.700}', '{@color_primitives.Brand B.100}') },
      disabled: { default: token('{@color_primitives.Red.100}') },
    },
    text: {
      danger: { default: token('{@color_primitives.Red.700}'), on_danger: token('{@color_primitives.Red.100}') },
      disabled: { on_disabled: token('{@color_primitives.Red.100}') },
    },
  },
});
const CSS = `:root {
  --sds-color-white-1000: #ffffff; --sds-color-red-100: #fee9e7; --sds-color-red-500: #ec221f; --sds-color-red-700: #900b09;
  --sds-color-background-default-default: var(--sds-color-white-1000);
  --sds-color-background-danger-default: var(--sds-color-red-500);
  --sds-color-background-disabled-default: var(--sds-color-red-100);
  --sds-color-text-danger-default: var(--sds-color-red-700);
  --sds-color-text-danger-on-danger: var(--sds-color-red-100);
  --sds-color-text-disabled-on-disabled: var(--sds-color-red-100);
}
@media (prefers-color-scheme: dark) {
  :root { --sds-color-background-danger-default: var(--sds-color-red-700); }
}
`;

test('contrast matches the known WCAG values, in either order', () => {
  assert.equal(ratioText(on('#000', '#fff')), '21,00');
  assert.equal(ratioText(on('#fff', '#000')), '21,00');
  assert.equal(ratioText(on('#767676', '#ffffff')), '4,54');
  assert.equal(ratioText(on('#abc', '#aabbcc')), '1,00');
});

test('ratios are cut, never rounded up to a pass', () => {
  assert.equal(ratioText(4.4999), '4,49');
  assert.equal(ratioText(4.5), '4,50');
});

test('transparent colors are mixed with what is behind', () => {
  assert.deepEqual(over(parseHex('#00000080'), WHITE).map(Math.round), [127, 127, 127, 1]);
  assert.equal(on('#00000080', '#ffffff'), contrast(over(parseHex('#00000080'), WHITE), WHITE, WHITE));
  assert.ok(on('#00000080', '#ffffff') < on('#000000', '#ffffff'));
});

test('an unknown color format is an error, not a guess', () => {
  assert.throws(() => parseHex('rgb(0,0,0)'), /no reconocido/);
});

test('aliases resolve per mode; a broken or circular one is «sin datos»', () => {
  const tokens = readTokens(sample());
  const bg = tokens.get('background-danger-default')!;
  assert.equal(bg.sds_light.hex, '#ec221f');
  assert.equal(bg.sds_dark.hex, '#900b09');
  assert.deepEqual(bg.brand_b_light, { hex: null, alias: 'Brand B.100' });
  const [r] = measure(tokens, onPairs(tokens), 'brand_b_light');
  assert.equal(r.ratio, null);
  assert.equal(fails(r), false);

  const loop = sample();
  loop['@color_primitives'].red[500].$value = '{@color_primitives.Red.500}';
  assert.equal(readTokens(loop).get('background-danger-default')!.sds_light.hex, null);
});

test('an alias to a group with spaces finds its key', () => {
  const data = { ...sample(), '@color_primitives': { ...sample()['@color_primitives'], 'brand-b': { 100: { $value: '#f1f6fd' } } } };
  assert.deepEqual(readTokens(data).get('background-danger-default')!.brand_b_light, { hex: '#f1f6fd', alias: 'Brand B.100' });
});

test('on-X pairs come from the name; disabled and generic text are left out', () => {
  const tokens = readTokens(sample());
  assert.deepEqual(onPairs(tokens), [{ foreground: 'text-danger-on-danger', background: 'background-danger-default', min: 4.5 }]);
  assert.ok(surfacePairs(tokens).every((p) => p.foreground === 'text-danger-default'));
  const [light] = measure(tokens, onPairs(tokens), 'sds_light');
  assert.equal(ratioText(light.ratio!), '3,74');
  assert.equal(fails(light), true);
  assert.equal(fails(measure(tokens, onPairs(tokens), 'sds_dark')[0]), false);
});

test('theme.css: no differences, a changed color and a missing token', () => {
  const tokens = readTokens(sample());
  assert.deepEqual(compareWithCss(tokens, CSS), []);
  assert.deepEqual(compareWithCss(tokens, CSS.replace('red-700); }', 'red-500); }')), [
    { token: 'background-danger-default', mode: 'sds_dark', figma: '#900b09', css: '#ec221f' },
  ]);
  const missing = compareWithCss(tokens, CSS.replace(/ {2}--sds-color-text-danger-default.*\n/, ''));
  assert.deepEqual(missing.map((d) => [d.token, d.css]), [['text-danger-default', 'sin datos'], ['text-danger-default', 'sin datos']]);
});
