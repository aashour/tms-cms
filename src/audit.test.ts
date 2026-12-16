import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditAdminLogins, auditContentChanges } from './audit.ts';

function fakeStrapi(state?: any) {
  const logs: any[] = [];
  const handlers: Record<string, (e: any) => void> = {};
  const log = (level: string) => (msg: string, meta: any) => logs.push({ level, msg, ...meta });
  return {
    logs,
    handlers,
    log: { info: log('info'), warn: log('warn') },
    requestContext: { get: () => (state ? { state } : undefined) },
    eventHub: { on: (name: string, fn: (e: any) => void) => (handlers[name] = fn) },
  } as any;
}

const uid = 'api::faq.faq';

test('content change logs actor, action, content type, document id and locale only', async () => {
  const s = fakeStrapi({ user: { id: 7, email: 'editor@example.test' } });
  const result = { documentId: 'doc1', locale: 'ar', question: 'secret body' };
  const out = await auditContentChanges(s)({ uid, action: 'create', params: { locale: 'ar', data: result } }, async () => result);
  assert.equal(out, result);
  assert.deepEqual(s.logs, [
    { level: 'info', msg: 'content audit', audit: 'content', actor: 'admin:7', action: 'create', contentType: uid, documentId: 'doc1', locale: 'ar' },
  ]);
  assert.doesNotMatch(JSON.stringify(s.logs), /secret body|editor@/);
});

test('every audited action is logged; API token and system actors are named', async () => {
  for (const action of ['update', 'delete', 'publish', 'unpublish', 'discardDraft', 'clone']) {
    const s = fakeStrapi({ auth: { credentials: { id: 3 } } });
    await auditContentChanges(s)({ uid, action, params: { documentId: 'd1' } }, async () => ({}));
    assert.equal(s.logs[0].action, action);
    assert.equal(s.logs[0].actor, 'api-token:3');
    assert.equal(s.logs[0].documentId, 'd1');
  }
  const s = fakeStrapi();
  await auditContentChanges(s)({ uid, action: 'publish', params: { documentId: 'd1' } }, async () => ({}));
  assert.equal(s.logs[0].actor, 'system');
});

test('reads and non-api types are not logged', async () => {
  const s = fakeStrapi();
  await auditContentChanges(s)({ uid, action: 'findMany', params: {} }, async () => []);
  await auditContentChanges(s)({ uid: 'plugin::upload.file', action: 'create', params: {} }, async () => ({}));
  assert.deepEqual(s.logs, []);
});

test('a refused change is logged as refused with the error name, then rethrown', async () => {
  const s = fakeStrapi({ user: { id: 2 } });
  const refused = Object.assign(new Error('Add the ar locale'), { name: 'ValidationError' });
  await assert.rejects(auditContentChanges(s)({ uid, action: 'publish', params: { documentId: 'd1' } }, async () => { throw refused; }), refused);
  assert.deepEqual(s.logs, [
    { level: 'warn', msg: 'content audit', audit: 'content', actor: 'admin:2', action: 'publish', contentType: uid, documentId: 'd1', locale: null, outcome: 'refused', error: 'ValidationError' },
  ]);
});

test('admin login success and failure are logged without email', () => {
  const s = fakeStrapi();
  auditAdminLogins(s);
  s.handlers['admin.auth.success']({ user: { id: 1, email: 'a@example.test' }, provider: 'local' });
  s.handlers['admin.auth.error']({ error: new Error('Invalid credentials'), provider: 'local' });
  assert.deepEqual(s.logs, [
    { level: 'info', msg: 'admin login', audit: 'admin-login', outcome: 'success', actor: 'admin:1', provider: 'local', ip: null },
    { level: 'warn', msg: 'admin login', audit: 'admin-login', outcome: 'failure', provider: 'local', ip: null },
  ]);
});
