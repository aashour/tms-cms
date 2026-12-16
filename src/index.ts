import type { Core } from '@strapi/strapi';
import { auditAdminLogins, auditContentChanges } from './audit';
import { ensureLocales, requireAllLocalesOnPublish } from './bilingual';
import { publishedOnlyForApiTokens } from './published-only';
import { contentRules } from './content-rules';

export default {
  register({ strapi }: { strapi: Core.Strapi }) {
    strapi.documents.use(auditContentChanges(strapi) as any);
    strapi.documents.use(requireAllLocalesOnPublish(strapi) as any);
    strapi.documents.use(publishedOnlyForApiTokens(strapi) as any);
    strapi.documents.use(contentRules(strapi) as any);
    auditAdminLogins(strapi);
  },

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    await ensureLocales(strapi);
  },
};
