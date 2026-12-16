import { test } from 'node:test';
import assert from 'node:assert/strict';
import requestLog from './request-log.ts';

function setup() {
  const logs: any[] = [];
  const strapi = { log: { http: (msg: string) => logs.push({ msg }), info: (msg: string, meta: any) => logs.push({ msg, ...meta }) } } as any;
  return { logs, mw: requestLog({}, { strapi }) };
}
const ctx = (method: string, path: string, state: any = {}, status = 200) => ({ method, path, url: `${path}?registrationToken=SECRET`, status, state, request: { ip: '10.1.2.3' } });

test('the request line has the path but never the query string', async () => {
  const { logs, mw } = setup();
  await mw(ctx('GET', '/admin/registration-info'), async () => {});
  assert.match(logs[0].msg, /^GET \/admin\/registration-info \(\d+ ms\) 200$/);
  assert.doesNotMatch(JSON.stringify(logs), /SECRET/);
});

test('admin writes to tokens, users, roles, webhooks, uploads and locales are audited with actor and ip', async () => {
  for (const [method, path] of [['POST', '/admin/api-tokens'], ['PUT', '/admin/users/4'], ['DELETE', '/admin/roles/2'], ['POST', '/admin/webhooks'], ['POST', '/upload'], ['POST', '/i18n/locales'], ['POST', '/admin/register-admin']]) {
    const { logs, mw } = setup();
    await mw(ctx(method, path, { user: { id: 1 } }, 201), async () => {});
    assert.deepEqual(logs[1], { msg: 'admin audit', audit: 'admin-change', actor: 'admin:1', method, path, status: 201, ip: '10.1.2.3' }, path);
  }
});

test('reads and content writes are not admin-audited; a failing request is still logged', async () => {
  for (const [method, path] of [['GET', '/admin/api-tokens'], ['POST', '/content-manager/collection-types/api::faq.faq'], ['POST', '/admin/api-tokens-x']]) {
    const { logs, mw } = setup();
    await mw(ctx(method, path), async () => {});
    assert.equal(logs.length, 1, path);
  }
  const { logs, mw } = setup();
  await assert.rejects(mw(ctx('DELETE', '/upload/files/1', {}, 500), async () => { throw new Error('boom'); }));
  assert.equal(logs[1].actor, 'system');
});
