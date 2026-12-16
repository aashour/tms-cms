import { errors } from '@strapi/utils';
import type { Core } from '@strapi/strapi';

const UI = 'api::ui-string.ui-string';
const NT = 'api::notification-template.notification-template';
// Strapi checks `unique` only at publish, so a duplicate draft could be published first (QA Q6).
const UNIQUE: Record<string, string> = { [UI]: 'key', [NT]: 'code' };
// Bidi embedding/override/isolate controls can visually reorder an SMS or email (S27).
const BIDI = /[\u202A-\u202E\u2066-\u2069]/;
const TOKEN = /\{\{\s*([^}]*?)\s*\}\}/g;

type Ctx = { uid: string; action: string; params: Record<string, any> };
const fail = (message: string) => {
  throw new errors.ValidationError(message);
};

// Problems in one notification-template locale; empty when it may be published (QA Q7, S27).
export function templateProblems(t: { code?: string; channel?: string; subject?: string | null; body?: string; placeholders?: { token: string }[] }) {
  const problems: string[] = [];
  if (t.code && t.channel && !t.code.endsWith(`.${t.channel}`)) problems.push(`code ${t.code} does not end in .${t.channel}`);
  const declared = new Set((t.placeholders ?? []).map((p) => p.token));
  for (const text of [t.subject, t.body]) {
    if (!text) continue;
    if (BIDI.test(text)) problems.push('remove bidi control characters');
    for (const [, token] of text.matchAll(TOKEN)) if (!declared.has(token)) problems.push(`{{${token}}} is not a declared placeholder`);
  }
  if (t.channel && t.channel !== 'sms' && !t.subject) problems.push(`${t.channel} needs a subject`);
  return [...new Set(problems)];
}

export const contentRules = (strapi: Core.Strapi) => async (ctx: Ctx, next: () => Promise<unknown>) => {
  const { uid, action, params = {} } = ctx;
  const field = UNIQUE[uid];
  const value = params.data?.[field];
  if (field && value && (action === 'create' || action === 'update')) {
    const other = await strapi.db.query(uid as any).findOne({
      where: { [field]: value, ...(params.documentId && { documentId: { $ne: params.documentId } }) },
      select: ['documentId'],
    });
    if (other) fail(`${field} ${value} is already used by another document.`);
  }
  if (uid === NT && action === 'publish' && params.documentId) {
    const rows = await strapi.db.query(NT as any).findMany({
      where: { documentId: params.documentId, publishedAt: null },
      populate: ['placeholders'],
    });
    const problems = rows.flatMap((r: any) => templateProblems(r).map((p) => `${r.locale}: ${p}`));
    if (problems.length) fail(`Fix before publishing: ${problems.join('; ')}.`);
  }
  return next();
};
