import { writeFileSync } from 'node:fs';
import { buildLevel } from '../src/levels/build.ts';
import { definitions } from '../src/levels/definitions.ts';

const levels = definitions.map(buildLevel);
writeFileSync(
  new URL('../src/levels/levels.json', import.meta.url),
  JSON.stringify(levels, null, 2) + '\n',
);
for (const { id, forms } of levels) console.log(`${id}: ${forms.length} form(s)`);
