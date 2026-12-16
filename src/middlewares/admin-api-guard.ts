// The admin host (PUBLIC_URL) is served by the OCI native ingress, which cannot refuse a path (review M3; the old
// VirtualServer returned 404 for /api). Content consumers read /api only through Gravitee, which calls the Service by
// its cluster DNS name, so any /api request whose Host is the admin host is refused here. Raw Host header, not
// ctx.host: X-Forwarded-Host must not be able to change the answer. Case-insensitive: Koa also answers /API (S14).
const API = /^\/api(\/|$)/i;

export default (config: { adminHost?: string }) => {
  const adminHost = (config?.adminHost ?? '').toLowerCase();
  return async (ctx: any, next: () => Promise<unknown>) => {
    const host = String(ctx.headers?.host ?? '').toLowerCase().replace(/:\d+$/, '');
    if (adminHost && host === adminHost && API.test(ctx.path)) {
      ctx.status = 404;
      ctx.type = 'text/plain';
      ctx.body = 'Not found';
      return;
    }
    await next();
  };
};
