---
paths:
  - "src/**"
  - "config/**"
  - "package.json"
---
# Strapi rules
- Strapi v5 conventions only (document service API, not v4 entity service). Check the installed version's docs in `node_modules` before using an API.
- Config is env-driven and typed through `config/*.ts`; secrets (APP_KEYS, JWT, DB, S3 keys) come from the environment, never from git, images or logs. Provide `.env.example` with placeholders only.
- Database: PostgreSQL only; connection pool limits set; no SQLite outside local dev.
- Upload provider: S3-compatible to MinIO, bucket `tms-cms-media`, private by default, signed URLs for media.
- Roles: the Public role has **no** permissions. Create a dedicated read-only API token scope for published content (`find`/`findOne`). Community edition ships only the built-in admin roles (Super Admin, Editor, Author): do not rely on custom admin roles or review workflows (Enterprise features); Super Admin held by IT only, publishing limited to named editors.
- Draft & Publish on every content type; consumers see published only.
- Logging: JSON to stdout (collector ships to ELK). Log admin logins and every content create/update/publish/unpublish/delete with actor, action, content type and document id, using Strapi v5 document-service middleware or lifecycle hooks (verify in the installed version's docs). No content bodies, tokens or personal data in logs.
- Webhooks only to internal services; never to external hosts.
- Custom code is the exception: prefer schema + permissions. Any custom controller needs a test and a reason in the PR.
