import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { entries, seedNotificationTemplates } from './notification-templates.ts';

const data = JSON.parse(readFileSync(join(import.meta.dirname, 'notification-templates.json'), 'utf8'));
const schema = JSON.parse(
  readFileSync(join(import.meta.dirname, '..', 'api', 'notification-template', 'content-types', 'notification-template', 'schema.json'), 'utf8'),
);
const all = entries(data.templates);

test('seed is marked for business review and covers the slice events', () => {
  assert.equal(data.status, 'draft-for-business-review');
  const types = data.templates.map((t: any) => t.type);
  // assignment, 75% reminder, escalation, extension request/decision, blocker, closure
  for (const t of ['TaskAssigned', 'SlaAtRisk', 'Escalated', 'ExtensionRequested', 'ExtensionApproved', 'ExtensionRejected', 'BlockerRaised', 'TaskClosed']) {
    assert.ok(types.includes(t), t);
  }
  assert.equal(types.length, 19);
});

test('every type has email and in-app; sms only for Critical and escalation events (SDD)', () => {
  const sms = all.filter((e) => e.channel === 'sms').map((e) => e.code).sort();
  assert.deepEqual(sms, ['BlockerEscalated.sms', 'Escalated.sms', 'SlaBreached.sms']);
  for (const t of data.templates) {
    for (const c of ['email', 'in-app']) assert.ok(all.some((e) => e.code === `${t.type}.${c}`), `${t.type}.${c}`);
  }
  assert.ok(all.filter((e) => e.channel === 'sms').every((e) => e.ar.subject === null && e.en.subject === null));
});

test('codes are unique and match the schema regex', () => {
  const re = new RegExp(schema.attributes.code.regex);
  assert.equal(new Set(all.map((e) => e.code)).size, all.length);
  for (const e of all) assert.ok(re.test(e.code), e.code);
  assert.ok(!re.test('TaskAssigned') && !re.test('TaskAssigned.fax'));
});

test('ar and en texts exist, are plain text, and use only their documented placeholders', () => {
  for (const e of all) {
    const tokens = new Set(e.placeholders.map((p) => p.token));
    for (const l of ['ar', 'en'] as const) {
      const text = `${e[l].subject ?? ''} ${e[l].body}`;
      assert.ok(e[l].body.trim(), `${e.code} ${l} body`);
      assert.doesNotMatch(text, /<[a-z/]/i, `${e.code} ${l} has HTML`);
      for (const [, t] of text.matchAll(/\{\{([^}]+)\}\}/g)) assert.ok(tokens.has(t), `${e.code} ${l} uses undocumented {{${t}}}`);
      assert.doesNotMatch(text, /\{\d\}/, `${e.code} ${l} still has a positional token`);
    }
    for (const p of e.placeholders) {
      assert.ok(p.description, `${e.code} ${p.token} undocumented`);
      assert.ok(`${e.ar.body}${e.en.body}`.includes(`{{${p.token}}}`), `${e.code} lists unused ${p.token}`);
    }
  }
});

function fakeStrapi() {
  const rows: any[] = [];
  const calls: string[] = [];
  const docs = {
    // rows are one per document and locale, like Strapi's table
    findFirst: async ({ filters, locale }: any) => rows.find((r) => r.code === filters.code && r.locale === locale),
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
  assert.equal(await seedNotificationTemplates(s, data.templates), all.length);
  assert.deepEqual(s.calls.slice(0, 2), ['create en draft', 'update ar draft']);
  assert.ok(s.calls.every((c: string) => c.endsWith('draft')));
  assert.equal(await seedNotificationTemplates(s, data.templates), 0);
  assert.equal(s.rows.length, all.length * 2);
});

test('a document left with en only gets its ar filled on the next run, en untouched (QA Q4)', async () => {
  const s = fakeStrapi();
  await seedNotificationTemplates(s, data.templates);
  const ar = s.rows.findIndex((r: any) => r.locale === 'ar');
  const gone = s.rows.splice(ar, 1)[0];
  s.calls.length = 0;
  assert.equal(await seedNotificationTemplates(s, data.templates), 1);
  assert.deepEqual(s.calls, ['update ar draft']);
  assert.equal(s.rows.at(-1).documentId, gone.documentId);
});
