import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { entries, seedUiStrings } from './ui-strings.ts';

const data = JSON.parse(readFileSync(join(import.meta.dirname, 'ui-strings.json'), 'utf8'));
const schema = JSON.parse(readFileSync(join(import.meta.dirname, '..', 'api', 'ui-string', 'content-types', 'ui-string', 'schema.json'), 'utf8'));
const all = entries(data);

test('seed is the tms-web message set, marked for business review', () => {
  assert.equal(data.status, 'draft-for-business-review');
  assert.match(data.source, /tms-web/);
  assert.equal(all.length, 537);
  assert.equal(new Set(all.map((e) => e.module)).size, 21);
});

test('keys are unique, match the schema regex, and module is the top-level namespace', () => {
  const re = new RegExp(schema.attributes.key.regex);
  assert.equal(new Set(all.map((e) => e.key)).size, all.length);
  for (const e of all) {
    assert.ok(re.test(e.key), e.key);
    assert.equal(e.module, e.key.split('.')[0]);
  }
});

test('every key has ar and en text, plain text, with the same ICU arguments', () => {
  // ICU argument names ({name} or {count, plural, ...}); branch text is translated, argument names are not.
  const args = (s: string) => [...s.matchAll(/\{(\w+)\s*[,}]/g)].map((m) => m[1]);
  // next-intl rich-text slots are empty tag pairs (`<no></no>`, filled by tms-web code); any other tag is HTML.
  const slot = /<(\w+)><\/\1>/g;
  const slots = (s: string) => [...s.matchAll(slot)].map((m) => m[1]);
  for (const e of all) {
    for (const l of ['ar', 'en'] as const) {
      assert.ok(e[l].trim(), `${e.key} ${l}`);
      assert.doesNotMatch(e[l].replace(slot, ''), /<[a-z/]/i, `${e.key} ${l} has HTML`);
    }
    assert.deepEqual(new Set(args(e.ar)), new Set(args(e.en)), `${e.key} ar/en arguments differ`);
    assert.deepEqual(new Set(slots(e.ar)), new Set(slots(e.en)), `${e.key} ar/en rich-text slots differ`);
  }
});

test('a key missing its ar value is refused, not seeded half', () => {
  assert.throws(() => entries({ en: { nav: { board: 'Board' } }, ar: { nav: {} } }), /nav\.board has no ar value/);
});

function fakeStrapi() {
  const rows: any[] = [];
  const calls: string[] = [];
  const docs = {
    // rows are one per document and locale, like Strapi's table
    findFirst: async ({ filters, locale }: any) => rows.find((r) => r.key === filters.key && r.locale === locale),
    create: async (p: any) => {
      calls.push(`create ${p.locale} ${p.status ?? 'draft'}`);
      const r = { documentId: `d${rows.length}`, locale: p.locale, ...p.data };
      rows.push(r);
      return r;
    },
    update: async (p: any) => {
      calls.push(`update ${p.locale} ${p.status ?? 'draft'}`);
      rows.push({ documentId: p.documentId, locale: p.locale, ...p.data });
    },
  };
  return { rows, calls, documents: () => docs } as any;
}

test('seed creates en then ar drafts, never publishes, and is idempotent', async () => {
  const s = fakeStrapi();
  assert.equal(await seedUiStrings(s, data), all.length);
  assert.deepEqual(s.calls.slice(0, 2), ['create en draft', 'update ar draft']);
  assert.ok(s.calls.every((c: string) => c.endsWith('draft')));
  assert.equal(await seedUiStrings(s, data), 0);
  assert.equal(s.rows.length, all.length * 2);
});

test('a document left with en only gets its ar filled on the next run, en untouched (QA Q4)', async () => {
  const s = fakeStrapi();
  await seedUiStrings(s, data);
  const ar = s.rows.findIndex((r: any) => r.locale === 'ar');
  const gone = s.rows.splice(ar, 1)[0];
  s.calls.length = 0;
  assert.equal(await seedUiStrings(s, data), 1);
  assert.deepEqual(s.calls, ['update ar draft']);
  assert.equal(s.rows.at(-1).documentId, gone.documentId);
});
