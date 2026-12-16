import type { Core } from '@strapi/strapi';

// Replaces strapi::logger, which logs ctx.url with the query string (invite and reset tokens reach ELK, QA Q3).
// Also audits admin writes Community edition does not log (S22): API tokens, admin users and roles, webhooks,
// media and locales. Path, method, status and actor only: no bodies, queries or emails.
const ADMIN_WRITES = /^\/(admin\/(api-tokens|users|roles|webhooks|register-admin|logout|transfer)|upload|i18n\/locales)(\/|$)/;
const WRITE = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
// Same actor format as src/audit.ts (not imported: node --test cannot resolve extensionless source imports).
const actorOf = (s: any) => (s?.user?.id ? `admin:${s.user.id}` : s?.auth?.credentials?.id ? `api-token:${s.auth.credentials.id}` : 'system');

export default (_config: unknown, { strapi }: { strapi: Core.Strapi }) =>
  async (ctx: any, next: () => Promise<unknown>) => {
    const start = Date.now();
    try {
      await next();
    } finally {
      strapi.log.http(`${ctx.method} ${ctx.path} (${Date.now() - start} ms) ${ctx.status}`);
      if (WRITE.has(ctx.method) && ADMIN_WRITES.test(ctx.path)) {
        strapi.log.info('admin audit', {
          audit: 'admin-change',
          actor: actorOf(ctx.state),
          method: ctx.method,
          path: ctx.path,
          status: ctx.status,
          ip: ctx.request.ip,
        });
      }
    }
  };
