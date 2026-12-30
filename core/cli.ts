// Terminal entry point.
//   node core/cli.ts intent  <component> [story]
//   node core/cli.ts reality <story> [--write] [--steps '<yaml list of steps>']
//   node core/cli.ts compare <component> [story] [--json] [--write]
//   node core/cli.ts axe     <component> [story]
//   node core/cli.ts marks --ref <branch>
//   node core/cli.ts tokens [--write]

import { parse } from 'yaml';
import { compareComponent, getIntent, getReality } from './api.ts';
import { axeComponent } from './axe.ts';
import { buildMarks } from './marks.ts';
import { tokenContrast } from './tokens.ts';

const argv = process.argv.slice(2);
const flag = (f: string) => argv.includes(f);
const option = (f: string) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : undefined);
const positional = argv.filter((a, i) => !a.startsWith('--') && !['--steps', '--ref'].includes(argv[i - 1]));
const [cmd, ...args] = positional;

async function main(): Promise<string> {
  switch (cmd) {
    case 'intent':
      if (!args[0]) throw new Error('Uso: npm run intent -- <componente> [story]');
      return getIntent(args[0], args[1]);
    case 'reality': {
      if (!args[0]) throw new Error("Uso: npm run reality -- <story> [--write] [--steps '<yaml>']");
      const steps = option('--steps');
      return getReality(args[0], steps === undefined ? undefined : parse(steps), { write: flag('--write') });
    }
    case 'compare':
      if (!args[0]) throw new Error('Uso: npm run compare -- <componente> [story] [--json] [--write]');
      return compareComponent(args[0], args[1], { json: flag('--json'), write: flag('--write') });
    case 'axe':
      if (!args[0]) throw new Error('Uso: npm run axe -- <componente> [story]');
      return axeComponent(args[0], args[1]);
    case 'marks': {
      const ref = option('--ref');
      if (!ref) throw new Error('Uso: npm run marks -- --ref <rama>');
      return buildMarks(ref);
    }
    case 'tokens':
      return tokenContrast({ write: flag('--write') });
    default:
      throw new Error('Comandos: intent <componente> [story] · reality <story> · compare <componente> [story] · axe <componente> [story] · marks --ref <rama> · tokens [--write]');
  }
}

main().then(
  (text) => console.log(text),
  (e) => {
    console.error(`Error: ${(e as Error).message}`);
    process.exit(1);
  },
);
