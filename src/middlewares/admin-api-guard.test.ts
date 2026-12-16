import { test } from 'node:test';
import assert from 'node:assert/strict';
import adminApiGuard from './admin-api-guard.ts';

const run = async (adminHost: string, host: string, path: string) => {
  const ctx: any = { headers: { host }, path, status: 0 };
  let passed = false;
  await adminApiGuard({ adminHost })(ctx, async () => { passed = true; });
  return { passed, status: ctx.status };
};

test('/api on the admin host is refused, any case, with or without a port', async () => {
  for (const [host, path] of [['cms-admin.example.internal', '/api/faqs'], ['CMS-Admin.example.internal:443', '/API/faqs'], ['cms-admin.example.internal', '/api']]) {
    assert.deepEqual(await run('cms-admin.example.internal', host, path), { passed: false, status: 404 }, `${host}${path}`);
  }
});

test('/api through Gravitee (cluster host) and the admin panel on the admin host pass', async () => {
  assert.equal((await run('cms-admin.example.internal', 'strapi-cms.tms-dev.svc:1337', '/api/faqs')).passed, true);
  assert.equal((await run('cms-admin.example.internal', 'cms-admin.example.internal', '/admin/login')).passed, true);
  assert.equal((await run('cms-admin.example.internal', 'cms-admin.example.internal', '/apiary')).passed, true);
});

test('no admin host configured (local dev) refuses nothing', async () => {
  assert.equal((await run('', 'localhost:1337', '/api/faqs')).passed, true);
});
