import { test } from 'node:test';
import assert from 'node:assert/strict';
import { contentRules, templateProblems } from './content-rules.ts';
import { entries } from './seed/notification-templates.ts';
import seed from './seed/notification-templates.json' with { type: 'json' };

const UI = 'api::ui-string.ui-string';
const NT = 'api::notification-template.notification-template';
const RLO = String.fromCharCode(0x202e);

// rows: what db.query().findOne/findMany return
function fakeStrapi(rows: any[] = []) {
  const calls: any[] = [];
  return {
    calls,
    db: { query: () => ({ findOne: async (q: any) => (calls.push(q), rows[0] ?? null), findMany: async () => rows }) },
  } as any;
}
const run = async (s: any, ctx: any) => {
  let called = false;
  await contentRules(s)(ctx, async () => (called = true));
  return called;
};

test('a ui-string key or template code already used by another document is refused on save', async () => {
  const s = fakeStrapi([{ documentId: 'other' }]);
  await assert.rejects(run(s, { uid: UI, action: 'create', params: { locale: 'en', data: { key: 'nav.dashboard' } } }), {
    name: 'ValidationError',
    message: /key nav\.dashboard is already used/,
  });
  await assert.rejects(run(s, { uid: NT, action: 'update', params: { documentId: 'd1', data: { code: 'TaskAssigned.email' } } }), {
    name: 'ValidationError',
  });
  assert.deepEqual(s.calls[1].where.documentId, { $ne: 'd1' });
});

test('saving the same key on its own document, or without a key, passes', async () => {
  assert.equal(await run(fakeStrapi(), { uid: UI, action: 'update', params: { documentId: 'd1', data: { key: 'nav.dashboard' } } }), true);
  assert.equal(await run(fakeStrapi([{ documentId: 'x' }]), { uid: UI, action: 'update', params: { documentId: 'd1', data: { value: 'x' } } }), true);
});

const good = { code: 'TaskAssigned.email', channel: 'email', subject: 'New task', body: 'Task {{task.id}} was assigned.', placeholders: [{ token: 'task.id' }] };

test('template checks: channel suffix, declared tokens, bidi controls, subject', () => {
  assert.deepEqual(templateProblems(good), []);
  assert.match(templateProblems({ ...good, channel: 'sms' }).join(), /does not end in \.sms/);
  assert.match(templateProblems({ ...good, body: 'Hi {{evil.token}}' }).join(), /evil\.token/);
  assert.match(templateProblems({ ...good, subject: `Pay ${RLO}0001` }).join(), /bidi/);
  assert.match(templateProblems({ ...good, subject: '' }).join(), /needs a subject/);
  assert.deepEqual(templateProblems({ ...good, code: 'SlaBreached.sms', channel: 'sms', subject: null }), []);
});

test('every seeded template passes the checks in both locales', () => {
  for (const e of entries(seed.templates as any)) {
    for (const l of ['ar', 'en'] as const) assert.deepEqual(templateProblems({ ...e, ...e[l] }), [], `${e.code} ${l}`);
  }
});

test('publishing a template with a problem in either locale is refused', async () => {
  const s = fakeStrapi([{ ...good, locale: 'en' }, { ...good, locale: 'ar', body: '{{evil.token}}' }]);
  await assert.rejects(run(s, { uid: NT, action: 'publish', params: { documentId: 'd1' } }), { message: /ar: \{\{evil\.token\}\}/ });
  assert.equal(await run(fakeStrapi([{ ...good, locale: 'en' }]), { uid: NT, action: 'publish', params: { documentId: 'd1' } }), true);
});
