import test from 'node:test';
import assert from 'node:assert/strict';
import { fetched } from '../engine/assets.js';

/** Answer fetch() with these, one after the other. */
async function during(answers, work) {
  const { fetch } = globalThis;
  let asked = 0;
  globalThis.fetch = async () => {
    const answer = answers[Math.min(asked++, answers.length - 1)];
    if (answer instanceof Error) throw answer;
    return new Response(answer.body, { status: answer.status ?? 200 });
  };
  try {
    return { found: await work().catch((error) => error), asked };
  } finally {
    globalThis.fetch = fetch;
  }
}

const refused = new TypeError('Failed to fetch');
const load = () => fetched('http://localhost/a.json', 'json', [0, 0]);

test('a file that does not get through is asked for again', async () => {
  const { found, asked } = await during([refused, { status: 500 }, { body: '{"a":1}' }], load);
  assert.deepEqual([found, asked], [{ a: 1 }, 3]);
});

test('a file that never gets through stops the loading', async () => {
  const { found, asked } = await during([refused], load);
  assert.equal(found.unreachable, true);
  assert.equal(asked, 3);
});

test('a file that is not there, or is broken, is asked for once and gets a stand-in', async () => {
  for (const answer of [{ status: 404 }, { body: '{"a":' }]) {
    const { found, asked } = await during([answer], load);
    assert.ok(found instanceof Error);
    assert.deepEqual([found.unreachable, asked], [undefined, 1]);
  }
});
