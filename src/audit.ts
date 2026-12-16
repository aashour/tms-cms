import type { Core } from '@strapi/strapi';

// .claude/rules/strapi.md: log admin logins and every content change with actor, action,
// content type and document id. Ids only: no content bodies, emails, tokens or personal data.
const AUDITED = new Set(['create', 'update', 'delete', 'publish', 'unpublish', 'discardDraft', 'clone']);

function actorOf(state: any) {
  if (state?.user?.id) return `admin:${state.user.id}`;
  if (state?.auth?.credentials?.id) return `api-token:${state.auth.credentials.id}`;
  return 'system';
}

type Ctx = { uid: string; action: string; params: Record<string, any> };

// Changes are logged after success; refused ones (validation, guard) as outcome "refused" with the error name (QA Q10).
export const auditContentChanges =
  (strapi: Core.Strapi) => async (ctx: Ctx, next: () => Promise<any>) => {
    const audited = ctx.uid.startsWith('api::') && AUDITED.has(ctx.action);
    const line = (result: any) => ({
      audit: 'content',
      actor: actorOf(strapi.requestContext.get()?.state),
      action: ctx.action,
      contentType: ctx.uid,
      documentId: ctx.params?.documentId ?? result?.documentId ?? null,
      locale: ctx.params?.locale ?? result?.locale ?? null,
    });
    let result;
    try {
      result = await next();
    } catch (error: any) {
      if (audited) strapi.log.warn('content audit', { ...line(null), outcome: 'refused', error: error?.name ?? 'Error' });
      throw error;
    }
    if (audited) strapi.log.info('content audit', line(result));
    return result;
  };

// Source IP (trusted X-Forwarded-For behind the ingress, server.ts proxy) so brute force shows in ELK (S23).
const ip = (strapi: Core.Strapi) => strapi.requestContext.get()?.request?.ip ?? null;

export function auditAdminLogins(strapi: Core.Strapi) {
  strapi.eventHub.on('admin.auth.success', async ({ user, provider }: any) => {
    strapi.log.info('admin login', { audit: 'admin-login', outcome: 'success', actor: `admin:${user?.id}`, provider, ip: ip(strapi) });
  });
  // The submitted email is never logged.
  strapi.eventHub.on('admin.auth.error', async ({ provider }: any) => {
    strapi.log.warn('admin login', { audit: 'admin-login', outcome: 'failure', provider, ip: ip(strapi) });
  });
}
