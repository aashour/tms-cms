import type { Core } from '@strapi/strapi';

const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Admin => ({
  auth: {
    secret: env('ADMIN_JWT_SECRET')!,
    // Secure refresh cookie in production even if the ingress omits X-Forwarded-Proto.
    cookie: { secure: env.bool('ADMIN_COOKIE_SECURE', env('NODE_ENV') === 'production') },
  },
  apiToken: {
    salt: env('API_TOKEN_SALT')!,
  },
  // No transfer.token.salt: remote transfer is disabled in server.ts, so Strapi skips the salt check.
  secrets: {
    encryptionKey: env('ENCRYPTION_KEY')!,
  },
  flags: {
    // Internal tool: no NPS survey or EE upsell calls out to Strapi.
    nps: env.bool('FLAG_NPS', false),
    promoteEE: env.bool('FLAG_PROMOTE_EE', false),
    docLinks: env.bool('FLAG_DOC_LINKS', true),
  },
});

export default config;
