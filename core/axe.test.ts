import assert from 'node:assert/strict';
import { test } from 'node:test';
import { axeText, type AxeRun, type AxeStory } from './axe.ts';
import { STORYBOOK } from './storybook.ts';

const DIALOG = '<section role="dialog" tabindex="-1">';
const noName = (elements = [DIALOG]) => ({
  id: 'aria-dialog-name', impact: 'serious', tags: ['cat.aria', 'best-practice'], help: 'Dialogs should have a name', elements,
});
const run = (state: AxeRun['state'], extra: Partial<AxeRun> = {}): AxeRun => ({ state, violations: [], review: [], passes: [], ...extra });
const text = (...stories: AxeStory[]) => axeText('Dialog', '4.0.0', stories);
const lineOf = (out: string, start: string) => out.split('\n').find((l) => l.trimStart().startsWith(start));

test('the measured Storybook goes first, so the header and the counts stay together', () => {
  const lines = text({ story: 'named', runs: [run('al cargar')] }).split('\n');
  assert.equal(lines[0], `Storybook: ${STORYBOOK}`);
  assert.match(lines[1], /^Dialog · 1 story · axe-core/);
  assert.deepEqual(lines.slice(2), ['Reglas que fallan en cada story:', '- named: 0 al cargar']);
});

test('each story has one line, with a count of failing rules per state', () => {
  const out = text(
    { story: 'named', runs: [run('al cargar'), run('abierto', { passes: ['aria-dialog-name'] })] },
    { story: 'nameless', runs: [run('al cargar'), run('abierto', { violations: [noName()] })] },
  );
  assert.equal(lineOf(out, '- named'), '- named: 0 al cargar · 0 abierto');
  assert.equal(lineOf(out, '- nameless'), '- nameless: 0 al cargar · 1 abierto');
});

test('a rule is reported once: where it fails, where it passes and on which element', () => {
  const failing = run('abierto', { violations: [noName()] });
  const out = text(
    { story: 'named', runs: [run('al cargar'), run('abierto', { passes: ['aria-dialog-name'] })] },
    { story: 'one', runs: [failing] },
    { story: 'two', runs: [failing] },
  );
  assert.equal(out.match(/^- aria-dialog-name/gm)?.length, 1);
  assert.equal(lineOf(out, 'falla:'), '  falla: one (abierto), two (abierto) | pasa: named (abierto)');
  assert.deepEqual(out.match(/elemento: .*/g), [`elemento: ${DIALOG}`]);
});

test('a rule that some elements break does not pass there, even if others meet it', () => {
  const id = 'aria-dialog-name';
  const out = text(
    { story: 'mixed', runs: [run('abierto', { violations: [noName()], passes: [id] })] },
    { story: 'unsure', runs: [run('abierto', { review: [id], passes: [id] })] },
    { story: 'named', runs: [run('abierto', { passes: [id] })] },
  );
  assert.equal(lineOf(out, 'falla:'), '  falla: mixed (abierto) | pasa: named (abierto)');
});

test('the output tells a WCAG rule from a best practice', () => {
  const contrast = { ...noName(), id: 'color-contrast', tags: ['cat.color', 'wcag2aa', 'wcag143', 'TTv5'] };
  const out = text({ story: 'one', runs: [run('al cargar', { violations: [noName(), contrast] })] });
  assert.match(lineOf(out, '- aria-dialog-name')!, / · best-practice · /);
  assert.match(lineOf(out, '- color-contrast')!, / · wcag2aa, wcag143 · /);
});

test('what axe leaves to a person is not hidden behind a 0', () => {
  const out = text({ story: 'one', runs: [run('al cargar', { review: ['color-contrast'] })] });
  assert.equal(lineOf(out, '- one'), '- one: 0 al cargar (por revisar: color-contrast)');
});

test('a story that breaks says «sin datos» and keeps what was measured before', () => {
  const out = text({ story: 'gone', runs: [], error: 'Timeout' }, { story: 'half', runs: [run('al cargar')], error: 'no trigger' });
  assert.equal(lineOf(out, '- gone'), '- gone: sin datos: Timeout');
  assert.equal(lineOf(out, '- half'), '- half: 0 al cargar · sin datos: no trigger');
  assert.doesNotMatch(out, /FALLAN/);
});
