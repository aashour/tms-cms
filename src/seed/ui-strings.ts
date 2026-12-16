import type { Core } from '@strapi/strapi';

const UID = 'api::ui-string.ui-string';

type Messages = { [k: string]: string | Messages };
export type UiStrings = { en: Messages; ar: Messages };

const flat = (m: Messages, prefix = ''): [string, string][] =>
  Object.entries(m).flatMap(([k, v]) => (typeof v === 'string' ? [[prefix + k, v]] : flat(v, `${prefix}${k}.`)));

// One entry per tms-web next-intl key; module is the top-level namespace (nav, task, admin, ...).
export function entries(data: UiStrings) {
  const ar = new Map(flat(data.ar));
  return flat(data.en).map(([key, en]) => {
    if (!ar.has(key)) throw new Error(`ui-string ${key} has no ar value`);
    return { key, module: key.split('.')[0], en, ar: ar.get(key)! };
  });
}

// Idempotent: creates missing keys as drafts (en, then ar); never overwrites, never publishes.
// Publishing is the business reviewer's step (status: draft-for-business-review).
export async function seedUiStrings(strapi: Core.Strapi, data: UiStrings) {
  const docs = strapi.documents(UID as any);
  let created = 0;
  for (const e of entries(data)) {
    const shared = { key: e.key, module: e.module };
    const en = await docs.findFirst({ filters: { key: e.key }, locale: 'en', status: 'draft' } as any);
    if (en) {
      // A run that stopped between en and ar left en only; fill the missing ar (never overwrite) (QA Q4).
      if (await docs.findFirst({ filters: { key: e.key }, locale: 'ar', status: 'draft' } as any)) continue;
      await docs.update({ documentId: en.documentId, locale: 'ar', data: { ...shared, value: e.ar } } as any);
      created++;
      continue;
    }
    const doc = await docs.create({ locale: 'en', data: { ...shared, value: e.en } } as any);
    await docs.update({ documentId: doc.documentId, locale: 'ar', data: { ...shared, value: e.ar } } as any);
    created++;
  }
  return created;
}
