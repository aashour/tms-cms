import { test } from 'node:test';
import assert from 'node:assert/strict';
import { publishedOnlyForApiTokens } from './published-only.ts';

const strapiWith = (state?: any) => ({ requestContext: { get: () => (state ? { state } : undefined) } }) as any;
const apiToken = { auth: { strategy: { name: 'content-api-token' }, credentials: { id: 3 } } };

async function run(state: any, action: string, params: any, uid = 'api::faq.faq') {
  const ctx = { uid, action, params };
  await publishedOnlyForApiTokens(strapiWith(state))(ctx, async () => null);
  return ctx.params;
}

test('API-token reads are pinned to published, whatever status is asked', async () => {
  for (const action of ['findMany', 'findOne', 'findFirst', 'count']) {
    assert.equal((await run(apiToken, action, { status: 'draft', locale: 'ar' })).status, 'published', action);
    assert.equal((await run(apiToken, action, {})).status, 'published', action);
  }
  assert.equal((await run(apiToken, 'findMany', { status: 'draft', locale: 'ar' })).locale, 'ar');
});

test('admin users, system calls, writes and non-api types are untouched', async () => {
  assert.equal((await run({ user: { id: 1 } }, 'findMany', { status: 'draft' })).status, 'draft');
  assert.equal((await run(undefined, 'findMany', { status: 'draft' })).status, 'draft');
  assert.equal((await run(apiToken, 'create', { status: 'draft' })).status, 'draft');
  assert.equal((await run(apiToken, 'findMany', { status: 'draft' }, 'plugin::upload.file')).status, 'draft');
});
