import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import worker from '../worker/index.js';

test('Progress data never ships in static assets', () => {
  assert.equal(existsSync(new URL('../sites/gehirn/progress/brett.json', import.meta.url)), false);
});
test('Progress asks for the password before any data access', async () => {
  let reads = 0;
  const env = {
    PROGRESS: { async get() { ++reads; return '{}'; } },
    ASSETS: { async fetch() { ++reads; return new Response('asset'); } },
  };
  for (const name of ['', 'app.js', 'style.css', 'brett.json']) {
    const res = await worker.fetch(new Request('https://gehirn.flofischer.org/progress/' + name), env);
    assert.equal(res.status, 401);
    assert.match(res.headers.get('Cache-Control'), /no-store/);
    assert.match(res.headers.get('X-Robots-Tag'), /noindex/);
  }
  assert.equal(reads, 0);
});

import { progressSnapshot } from '../worker/index.js';
test('The snapshot comes from the current private record, and cannot be changed here', async () => {
  const request = method => new Request('https://gehirn.flofischer.org/progress/brett.json', { method });
  const kv = { get: async key => key === 'current' ? '{"stand":"demo"}' : null };
  const get = await progressSnapshot(request('GET'), kv);
  assert.match(get.headers.get('Content-Type'), /application\/json/);
  assert.deepEqual(await get.json(), { stand: 'demo' });
  assert.equal(await (await progressSnapshot(request('HEAD'), kv)).text(), '');
  assert.equal((await progressSnapshot(request('PUT'), kv)).status, 405);
  for (const storage of [null, {get: () => null}, {get() { throw new Error('offline'); }}]) {
    assert.equal((await progressSnapshot(request('GET'), storage)).status, 503);
  }
});
