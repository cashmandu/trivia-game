// npm run new-scenario -- moon-heist    copies the template to a new folder

import { cpSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ROOT } from './scenario-files.js';

const name = process.argv[2] ?? '';
const folder = join(ROOT, 'scenarios', name);

if (!/^[a-z0-9][a-z0-9-]*$/.test(name)) {
  console.error('Give it a short name in lowercase, such as: npm run new-scenario -- moon-heist');
  process.exitCode = 1;
} else if (existsSync(folder)) {
  console.error(`scenarios/${name} already exists`);
  process.exitCode = 1;
} else {
  cpSync(join(ROOT, 'scenarios', '_template'), folder, { recursive: true });
  console.log(`Made scenarios/${name}. It plays already: npm start, then /?scenario=${name}`);
}
