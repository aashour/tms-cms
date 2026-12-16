import { errors } from '@strapi/utils';
import type { Core } from '@strapi/strapi';

// .claude/rules/content-model.md: every content type is bilingual; both locales required before publish.
export const LOCALES = ['ar', 'en'] as const;

const NAMES: Record<string, string> = { ar: 'Arabic (ar)', en: 'English (en)' };

// i18n creates only the default locale (en) on first boot; add the rest once.
export async function ensureLocales(strapi: Core.Strapi) {
  const locales = strapi.plugin('i18n').service('locales');
  for (const code of LOCALES) {
    if (!(await locales.findByCode(code))) await locales.create({ code, name: NAMES[code] });
  }
}

type Ctx = { uid: string; action: string; params: Record<string, any> };

// Document-service middleware. Strapi community edition has no "all locales" rule, so ar and en go live and
// offline together (QA Q1 / S26): publish needs a draft in every locale and always publishes all locales;
// unpublish always unpublishes all; one locale of a published document cannot be deleted; and create/update
// with status 'published' (a one-locale publish) is refused in favour of the Publish action.
export const requireAllLocalesOnPublish =
  (strapi: Core.Strapi) => async (ctx: Ctx, next: () => Promise<unknown>) => {
    const { uid, action, params = {} } = ctx;
    if (!uid.startsWith('api::')) return next();
    const rows = (where: object) => strapi.db.query(uid as any).findMany({ where: { documentId: params.documentId, ...where }, select: ['locale'] });

    if ((action === 'create' || action === 'update') && params.status === 'published') {
      throw new errors.ValidationError('Save as draft, then use Publish: it publishes ar and en together.');
    }
    if (action === 'publish') {
      const present = new Set(params.documentId ? (await rows({ publishedAt: null })).map((d: { locale: string }) => d.locale) : []);
      const missing = LOCALES.filter((l) => !present.has(l));
      if (missing.length) {
        throw new errors.ValidationError(`Add the ${missing.join(', ')} locale before publishing.`, { missing });
      }
    }
    if (action === 'publish' || action === 'unpublish') ctx.params = { ...params, locale: '*' };
    if (action === 'delete' && params.locale !== '*' && params.documentId && (await rows({ publishedAt: { $notNull: true } })).length) {
      throw new errors.ValidationError('Unpublish the document (ar and en) before deleting one locale.');
    }
    return next();
  };
