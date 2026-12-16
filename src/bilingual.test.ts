import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ensureLocales, requireAllLocalesOnPublish } from './bilingual.ts';

const TYPES = ['ui-string', 'notification-template', 'help-article', 'faq', 'announcement', 'onboarding-step'];
const schema = (n: string) =>
  JSON.parse(readFileSync(join(import.meta.dirname, 'api', n, 'content-types', n, 'schema.json'), 'utf8'));

// Fake strapi: drafts / published map documentId -> locales; locales is the i18n locale table.
function fakeStrapi(drafts: Record<string, string[]> = {}, locales: string[] = ['en'], published: Record<string, string[]> = {}) {
  const service = {
    findByCode: async (code: string) => locales.includes(code) || null,
    create: async ({ code }: { code: string }) => void locales.push(code),
    getDefaultLocale: async () => 'en',
  };
  return {
    locales,
    plugin: () => ({ service: () => service }),
    db: {
      query: () => ({
        findMany: async ({ where }: any) =>
          ((where.publishedAt === null ? drafts : published)[where.documentId] ?? []).map((locale) => ({ locale })),
      }),
    },
  } as any;
}

async function run(ctx: any, drafts?: Record<string, string[]>, published?: Record<string, string[]>) {
  let called = false;
  await requireAllLocalesOnPublish(fakeStrapi(drafts, ['en'], published))(ctx, async () => (called = true));
  return called;
}

test('the repo has exactly the six planned content types', () => {
  assert.deepEqual(readdirSync(join(import.meta.dirname, 'api')).filter((d) => d !== '.gitkeep').sort(), [...TYPES].sort());
});

for (const n of TYPES) {
  test(`${n}: localized, Draft & Publish, text fields localized`, () => {
    const s = schema(n);
    assert.equal(s.options.draftAndPublish, true);
    assert.equal(s.pluginOptions.i18n.localized, true);
    for (const [name, a] of Object.entries<any>(s.attributes)) {
      const userFacing = ['text', 'richtext'].includes(a.type) || ['title', 'question', 'subject'].includes(name);
      assert.equal(a.pluginOptions.i18n.localized, userFacing, `${n}.${name}`);
    }
  });
}

test('ui-string key is a unique dot path', () => {
  const key = schema('ui-string').attributes.key;
  assert.equal(key.unique, true);
  const re = new RegExp(key.regex);
  assert.ok(re.test('tasks.board.empty'));
  // tms-web keys end in API enum values and report kinds: task.state.InProgress, reports.kind.sla-compliance
  assert.ok(re.test('task.state.InProgress') && re.test('reports.kind.sla-compliance'));
  assert.ok(!re.test('tasks') && !re.test('Tasks.board') && !re.test('tasks..empty'));
});

test('notification-template has a unique code, the three channels and placeholders', () => {
  const a = schema('notification-template').attributes;
  assert.equal(a.code.unique, true);
  assert.deepEqual(a.channel.enum, ['email', 'sms', 'in-app']);
  assert.equal(a.placeholders.component, 'shared.placeholder');
  const token = JSON.parse(readFileSync(join(import.meta.dirname, 'components', 'shared', 'placeholder.json'), 'utf8'));
  assert.ok(new RegExp(token.attributes.token.regex).test('task.title'));
});

const uid = 'api::faq.faq';

test('publish is refused when a locale is missing', async () => {
  await assert.rejects(run({ uid, action: 'publish', params: { documentId: 'd1', locale: 'en' } }, { d1: ['en'] }), {
    name: 'ValidationError',
    message: /ar locale/,
  });
});

test('publish needs ar and en drafts and always publishes both locales', async () => {
  const ctx = { uid, action: 'publish', params: { documentId: 'd1', locale: 'en' } };
  assert.equal(await run(ctx, { d1: ['ar', 'en'] }), true);
  assert.equal(ctx.params.locale, '*');
});

test('unpublish of one locale unpublishes both', async () => {
  const ctx = { uid, action: 'unpublish', params: { documentId: 'd1', locale: 'ar' } };
  assert.equal(await run(ctx), true);
  assert.equal(ctx.params.locale, '*');
});

test('create or update with status published is refused (one-locale publish)', async () => {
  for (const action of ['create', 'update']) {
    await assert.rejects(run({ uid, action, params: { documentId: 'd1', locale: 'ar', status: 'published' } }, { d1: ['ar', 'en'] }), {
      name: 'ValidationError',
      message: /Publish/,
    });
  }
});

test('one locale of a published document cannot be deleted; the whole document can', async () => {
  await assert.rejects(run({ uid, action: 'delete', params: { documentId: 'd1', locale: 'ar' } }, {}, { d1: ['ar', 'en'] }), {
    name: 'ValidationError',
  });
  assert.equal(await run({ uid, action: 'delete', params: { documentId: 'd1', locale: '*' } }, {}, { d1: ['ar', 'en'] }), true);
  assert.equal(await run({ uid, action: 'delete', params: { documentId: 'd2', locale: 'ar' } }, { d2: ['ar', 'en'] }), true);
});

test('drafts and non-api content types pass through', async () => {
  assert.equal(await run({ uid, action: 'create', params: { locale: 'en' } }), true);
  assert.equal(await run({ uid: 'plugin::upload.file', action: 'publish', params: { documentId: 'x' } }), true);
});

test('ensureLocales adds ar once and keeps en', async () => {
  const s = fakeStrapi();
  await ensureLocales(s);
  await ensureLocales(s);
  assert.deepEqual(s.locales, ['en', 'ar']);
});

test('every string/text field has a maxLength; ui-string module is a plain segment (S25)', () => {
  for (const n of TYPES) {
    for (const [name, a] of Object.entries<any>(schema(n).attributes)) {
      if (['string', 'text', 'richtext'].includes(a.type)) assert.ok(a.maxLength > 0, `${n}.${name}`);
    }
  }
  const re = new RegExp(schema('ui-string').attributes.module.regex);
  assert.ok(re.test('nav') && re.test('taskBoard') && !re.test('nav.x') && !re.test('Nav'));
});
