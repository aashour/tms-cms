import type { Core } from '@strapi/strapi';

const UID = 'api::notification-template.notification-template';

// Placeholder meanings; notification-service fills them (decisions.md 2026-11-08).
const TOKENS: Record<string, string> = {
  'task.id': 'Task reference, shown bidi-isolated',
  detail: 'Event detail: rejection reason, or the Muamalat correspondence number',
};

type Text = { title: string; body: string };
export type Template = { type: string; sms: boolean; placeholders: string[]; ar: Text; en: Text };

// One entry per code (<type>.<channel>): email and in-app for every type, sms only where the SDD allows it.
export function entries(templates: Template[]) {
  return templates.flatMap((t) =>
    (['email', 'in-app', ...(t.sms ? ['sms'] : [])] as const).map((channel) => {
      const text = (l: 'ar' | 'en') => ({ subject: channel === 'sms' ? null : t[l].title, body: t[l].body });
      return {
        code: `${t.type}.${channel}`,
        channel,
        placeholders: t.placeholders.map((token) => ({ token, description: TOKENS[token] })),
        ar: text('ar'),
        en: text('en'),
      };
    }),
  );
}

// Idempotent: creates missing templates as drafts (en, then ar); never overwrites, never publishes.
// Publishing is the business reviewer's step (status: draft-for-business-review).
export async function seedNotificationTemplates(strapi: Core.Strapi, templates: Template[]) {
  const docs = strapi.documents(UID as any);
  let created = 0;
  for (const e of entries(templates)) {
    const shared = { code: e.code, channel: e.channel, placeholders: e.placeholders };
    const en = await docs.findFirst({ filters: { code: e.code }, locale: 'en', status: 'draft' } as any);
    if (en) {
      // A run that stopped between en and ar left en only; fill the missing ar (never overwrite) (QA Q4).
      if (await docs.findFirst({ filters: { code: e.code }, locale: 'ar', status: 'draft' } as any)) continue;
      await docs.update({ documentId: en.documentId, locale: 'ar', data: { ...shared, ...e.ar } } as any);
      created++;
      continue;
    }
    const doc = await docs.create({ locale: 'en', data: { ...shared, ...e.en } } as any);
    await docs.update({ documentId: doc.documentId, locale: 'ar', data: { ...shared, ...e.ar } } as any);
    created++;
  }
  return created;
}
