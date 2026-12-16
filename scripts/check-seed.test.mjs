import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drift } from './check-seed.mjs';

const web = { en: { nav: { board: 'Board', inbox: 'Inbox' } }, ar: { nav: { board: 'اللوحة', inbox: 'الوارد' } } };

test('no drift when the seed has the same keys, even with edited text', () => {
  assert.deepEqual(drift({ en: { nav: { board: 'Kanban', inbox: 'Inbox' } }, ar: web.ar }, web), []);
});

test('reports keys missing in either direction, per locale', () => {
  const seed = { en: { nav: { board: 'Board', old: 'Old' } }, ar: web.ar };
  assert.deepEqual(drift(seed, web), ['en nav.inbox: in tms-web, missing in seed', 'en nav.old: in seed, missing in tms-web']);
});

test('a locale missing from the seed reports every key', () => {
  assert.equal(drift({ en: web.en }, web).length, 2);
});
