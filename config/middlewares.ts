import type { Core } from '@strapi/strapi';

// Media lives in MinIO; the admin media library previews it via signed URLs, so CSP must allow that origin.
const config = ({ env }: Core.Config.Shared.ConfigParams): Core.Config.Middlewares => {
  // `strapi build` loads config without runtime env (CI/image build), so S3_ENDPOINT may be unset here.
  const s3Endpoint = env('S3_ENDPOINT');
  // Fallback keeps the array at 4 entries: Strapi merges CSP defaults by index (defaultsDeep) and would add market-assets.strapi.io.
  const mediaOrigin = s3Endpoint ? [new URL(s3Endpoint).origin] : ["'self'"];

  // Admin is same-origin; content consumers call server-side via Gravitee. Allowlist only, never '*'.
  const publicUrl = env('PUBLIC_URL', '');
  const corsOrigin = env.array('CORS_ORIGIN', publicUrl ? [new URL(publicUrl).origin] : []);
  if (corsOrigin.includes('*')) throw new Error("CORS_ORIGIN must not contain '*'");

  return [
    // Request line without the query string + admin-change audit (src/middlewares/request-log.ts).
    'global::request-log',
    // M3: /api is refused on the admin host (src/middlewares/admin-api-guard.ts); the OCI ingress cannot do it.
    { name: 'global::admin-api-guard', config: { adminHost: publicUrl ? new URL(publicUrl).hostname : '' } },
    'strapi::errors',
    {
      name: 'strapi::security',
      config: {
        contentSecurityPolicy: {
          useDefaults: true,
          directives: {
            'img-src': ["'self'", 'data:', 'blob:', ...mediaOrigin],
            'media-src': ["'self'", 'data:', 'blob:', ...mediaOrigin],
            // Default is 'self' https:, which lets injected admin script send data to any host (S7).
            'connect-src': ["'self'", ...mediaOrigin],
            upgradeInsecureRequests: null,
          },
        },
      },
    },
    { name: 'strapi::cors', config: { origin: corsOrigin } },
    'strapi::query',
    // S11: SDD §9.2 caps attachments at 50 MB; the ingress client-max-body-size matches (Helm values).
    { name: 'strapi::body', config: { formidable: { maxFileSize: 50 * 1024 * 1024 } } },
    'strapi::session',
    'strapi::favicon',
    'strapi::public',
  ];
};

export default config;
