import type { Core } from '@strapi/strapi';

// .claude/rules/strapi.md: consumers see published content only. A read-only token may otherwise ask
// `/api/<type>?status=draft` and get unreviewed drafts (live check, slice 04), so API-token reads are pinned to published.
const READS = new Set(['findMany', 'findOne', 'findFirst', 'count']);

type Ctx = { uid: string; action: string; params: Record<string, any> };

export const publishedOnlyForApiTokens =
  (strapi: Core.Strapi) => async (ctx: Ctx, next: () => Promise<any>) => {
    if (
      ctx.uid.startsWith('api::') &&
      READS.has(ctx.action) &&
      strapi.requestContext.get()?.state?.auth?.strategy?.name === 'content-api-token'
    ) {
      ctx.params = { ...ctx.params, status: 'published' };
    }
    return next();
  };
