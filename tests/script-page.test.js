import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

// Everybody edits the script on this page, so an old one would show them old lines.
const FIX = 'run "python3 workshop/script-page/script_page.py make lot-13"';
const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const page = read('docs/story/mission-1/edit-the-script.html');
const data = JSON.parse(page.match(/id="data">(.*?)<\/script>/s)[1]);

/** The words of every line and action of the script, in order. The first lines of script_page.py say how it is written. */
const script = read('workshop/script-page/lot-13.txt').split('\n')
  .filter((row) => row && !/^[=~?&+%-] /.test(row))
  .map((row) => (row.startsWith('@') ? row.replace(/^@ ([\d.]+ )?/, '') : row.slice(row.indexOf(': ') + 2)));

test('the script page has every line of the script, and no other', () => {
  const parts = data.pages.flatMap(({ scenes = [], groups = [], said = [] }) => [said, ...[...scenes, ...groups].map(({ lines }) => lines)]);
  const shown = parts.flat().map(({ t }) => t.map(([words]) => words).join(''));
  assert.deepEqual(shown, script, FIX);
});

test('the script page is made from the newest page.html', () => {
  const [before, , between, , after] = read('workshop/script-page/page.html').split(/(__NOTE__|__DATA__)/);
  for (const part of [before, between, after]) assert.ok(page.includes(part), FIX);
});

test('the document to read has every line too', () => {
  const text = read('docs/story/mission-1/carter-script.md').replaceAll('*', '');
  assert.deepEqual(script.filter((line) => !text.includes(line)), [], FIX);
});

test('new lines that are in the script are done on every page', () => {
  const file = 'lot-13-done.json';
  const done = readdirSync(new URL('../workshop/script-page/', import.meta.url)).includes(file) ? JSON.parse(read(`workshop/script-page/${file}`)) : [];
  assert.deepEqual(data.done, done, FIX);
});
