// npm run check            checks every scenario
// npm run check -- gala    checks one

import { checkScenario } from './check-scenario.js';
import { readScenario, scenarioNames } from './scenario-files.js';

const asked = process.argv.slice(2);
let broken = false;

for (const name of asked.length ? asked : scenarioNames({ hidden: true })) {
  let errors;
  let todo = [];
  try {
    ({ errors, todo } = await checkScenario(name, readScenario(name)));
  } catch (error) {
    errors = [error.message];
  }
  console.log(`${errors.length ? '✗' : '✓'} ${name}: ${errors.length ? `${errors.length} to fix` : 'every route plays'}`);
  for (const text of errors) console.log(`    fix   ${text}`);
  for (const text of todo) console.log(`    to do ${text}`);
  broken ||= errors.length > 0;
}

process.exitCode = broken ? 1 : 0;
