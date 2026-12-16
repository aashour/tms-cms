import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Server => ({
  host: env('HOST', '0.0.0.0'),
  port: env.int('PORT', 1337),
  // Behind the internal ingress (TLS terminated there): public URL for admin/links, trust X-Forwarded-* for secure cookies.
  url: env('PUBLIC_URL', ''),
  proxy: env.bool('IS_PROXIED', env('NODE_ENV') === 'production'),
  app: {
    keys: env.array('APP_KEYS')!,
  },
  // Whole-DB pull/push over /admin/transfer would bypass content audit hooks.
  transfer: { remote: { enabled: false } },
  // No update-notifier calls to the npm registry (internal tool, read-only root FS); no startup banner,
  // whose box-drawn lines are not JSON and break the ELK parser (QA Q9).
  logger: { updates: { enabled: false }, startup: { enabled: false } },
  webhooks: {
    populateRelations: env.bool('WEBHOOKS_POPULATE_RELATIONS', false),
  },
});

export default config;
