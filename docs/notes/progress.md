# progress
**Current slice: 05-seed-resync-and-process (done).** UI-string seed: 537 keys, 21 modules (tms-web 23713e7). All tms-cms slices 00-05 complete; open items in the 04 and 05 entries.
- Roadmap: `docs/notes/BUILD-ORDER.md`. Do not skip ahead.

## 2026-10-09: 00-scaffold
Strapi 5.57.0 scaffold in, `npm run build` passes. Postgres + MinIO/S3, env-driven config, Dockerfile and local compose written (statically checked only; docker is blocked). Security cleared after send-back 1: removed users-permissions (closed High finding), disabled remote transfer, enforced CORS allowlist, defaulted secure cookies and Postgres TLS to production. `.env.example` draft in scratchpad, blocked by permission rule. Admin internal-only (S6) and upload limits (S11) deferred to later slices. Nothing committed. Brief: `docs/notes/work/00-scaffold.md`.

## 2026-11-08: 01-content-types
Six localized (ar+en) Draft & Publish types in `src/api/` (ui-string, notification-template, help-article, faq, announcement, onboarding-step) and component `shared.placeholder`; text fields localized, keys/codes/order/dates shared. `src/bilingual.ts`: bootstrap adds the `ar` locale; a document-service middleware refuses publish (and create/update with status published) until the document has ar and en drafts (ValidationError, 400). Added `@strapi/utils` 5.57.0 (already installed transitively) and `npm test` (node:test, no new tooling).
Evidence: `npm test` 15/15 pass; `tsc --noEmit` exit 0; `npm run build` compiles TS, then admin bundling fails: `Error: Failed to load native binding` (@swc/core refuses its cache dir: "DACL grants replacement rights" on C:UsersaashoAppDataLocal; reproduces with bare `require("@swc/core")`, machine ACL issue, not this slice).
Blocked: live proof (create, publish, read via read-only token) needs Postgres; none local and docker is denied. No lint script exists. Still open from rules: content audit logging (strapi.md) and the editor/publisher process (open-questions.md).

## 2026-11-08: content audit logging (01-content-types follow-up)
`config/logger.ts`: JSON lines with timestamp to stdout. `src/audit.ts`: a document-service middleware logs create/update/delete/publish/unpublish/discardDraft on `api::` types after success, with actor (`admin:<id>`, `api-token:<id>` or `system`), action, content type, document id and locale; admin login success/failure from `admin.auth.*` events. No bodies, emails or tokens. Added `@strapi/logger` 5.57.0 (already installed transitively).
Evidence: `npm test` 19/19 pass; `tsc --noEmit` exit 0. Live proof still blocked: root `.claude/settings.json` denies `Bash(docker:*)` (the tms-cms allow does not override a deny).

## 2026-11-08: 01-content-types live proof (local compose, 127.0.0.1)
`docker compose up -d --build` in `deploy/local`; Strapi healthy. Script output (fictional content, throwaway local admin):
```
create read-only API token: HTTP 201 {"type":"read-only"}
create faq draft (en): HTTP 201 {"documentId":"us5o4ne695ahiyeppat46bx0","locale":"en"}
publish with en only: HTTP 400 {"status":400,"name":"ValidationError","message":"Add the ar locale before publishing.","details":{"missing":["ar"]}}
add ar draft: HTTP 200 {"documentId":"us5o4ne695ahiyeppat46bx0","locale":"ar"}
publish en: HTTP 200 / publish ar: HTTP 200
GET /api/faqs?locale=ar (read-only token): HTTP 200 [{"documentId":"us5o4ne695ahiyeppat46bx0","locale":"ar","question":"كيف أعيد ضبط عرض اللوحة؟"}]
GET /api/faqs?locale=en (read-only token): HTTP 200 [{"documentId":"us5o4ne695ahiyeppat46bx0","locale":"en","question":"How do I reset the board view?"}]
GET /api/faqs (no token): HTTP 401 "UnauthorizedError"
POST /api/faqs (read-only token): HTTP 403 "ForbiddenError"
{"action":"publish","actor":"admin:1","audit":"content","contentType":"api::faq.faq","documentId":"us5o4ne695ahiyeppat46bx0","locale":"ar","message":"content audit",...}
{"audit":"admin-login","level":"warn","message":"admin login","outcome":"failure","provider":"local",...}
```
Fixed: Strapi default prettyPrint coloured the JSON `level` field; `config/logger.ts` now sets the top-level format. Note: the admin Publish button saves the draft first, so a refused publish still logs one `update`. Admin login success not exercised live (unit-tested). Next: `02-notification-templates`.

## 2026-11-08: 02-notification-templates
`src/seed/notification-templates.json` (status draft-for-business-review): the 19 notification-service types, texts copied from `Notifications.cs` with `{0}`/`{1}` renamed to `{{task.id}}`/`{{detail}}`; email + in-app each, sms only for SlaBreached/Escalated/BlockerEscalated (SDD) = 41 templates. Code is `<type>.<channel>` (schema regex tightened). `SEED_TARGET=dev|uat npm run seed`: idempotent, drafts only. Placeholder list in decisions.md; conflicts in open-questions.md (service still reads code, not Strapi).
Evidence: `npm test` 24/24, `tsc` exit 0. Local compose: no SEED_TARGET -> "Seeding production is not allowed."; run 1 `{"created":41,...}`, run 2 `{"created":0,...}`; DB ar 41 / en 41 rows, 0 published; placeholders detail 8, task.id 78.

## 2026-11-12: 03-ui-strings
`src/seed/ui-strings.json` (draft-for-business-review) = tms-web `src/i18n/messages/{en,ar}.json` at 02ba9f9, copied verbatim: 451 keys, 18 modules (first key segment). Key regex widened so later segments may start uppercase or hold `-` (`task.state.InProgress`, `reports.kind.sla-compliance`); keys kept as tms-web calls them. Key list + governance terms for business review: `docs/notes/ui-keys.md`; consumer gap in open-questions.md.
Evidence: `npm test` 29/29, `tsc` exit 0. Local compose: run 1 `{"created":451,...,"seed":"ui-strings"}`, run 2 `{"created":0,...}`; DB ar 451 / en 451, 0 published, 18 modules; `task.state.InProgress` ar `قيد الإنجاز` / en `In progress`.
Next: `04-access-and-deploy`.

## 2026-11-13: 04-access-and-deploy
Chart `deploy/helm/strapi-cms` (2 replicas, probes on `/_health`, limits, PDB, default-deny NetworkPolicy: in from Gravitee + internal ingress, out to DNS/PostgreSQL/MinIO only; ExternalSecret, 8 Vault refs/env; admin VirtualServer allow-listed, `/api` refused, not rendered until `allowCidrs` set), `azure-pipelines.yml`, `docs/notes/runbook.md` (roles, token scope, review process, first Super Admin, start/stop, backup, restore, rotation). S11: `strapi::body` maxFileSize 50 MB. Found live: a read-only token read drafts via `?status=draft`; `src/published-only.ts` pins API-token reads to published.
Evidence: `npm test` 31/31, `tsc` exit 0, `docker compose up --build` image built + healthy. Live: `GET /api/faqs?status=draft (read-only token): 200, draft visible: false` (was `true` before the fix); no token 401; upload 1 KB 201, 51 MB `413 PayloadTooLargeError FileTooBig`. Chart static check (scratchpad script, js-yaml): 3 env files parse, 8 templates balance, all deploy.md items present.
Not run (helm/kubectl denied): `helm lint deploy/helm/strapi-cms -f deploy/helm/strapi-cms/values-dev.yaml --set image.digest=sha256:<64 zeros>` and `helm template` for dev/uat/prod; the pipeline CI stage runs both + Trivy config. Admin internal-only not proven on a cluster.
Open: platform team fills CHANGE values (CIDRs, DB/MinIO egress, gateway labels, ingress class, hosts) and creates pipeline/connections/Environments; ClamAV for CMS media undecided (S11); DB CA bundle for `verify-full` not wired.
2026-11-15 QA + security review of 04 (`docs/notes/work/04-access-and-deploy.md`): QA FAIL (AC3 `/API` bypass, AC5 runbook), security PASS with follow-ups (S12-S20). All fixed except accepted S17/S18; ClamAV for CMS media logged as open question. Evidence: `npm test` 31/31, `tsc` 0, chart static check pass; live: Custom token `GET /api/upload/files` 403 (Read-only type 200), `GET /api/faqs` 200, `POST` 403. helm/Trivy still not run (denied).
2026-11-15 QA + security review of 00-03 (`docs/notes/work/00-03-review.md`): security BLOCK (S21 Strapi 5.57.0, 6 critical/28 high), QA FAIL 00/01. Fixed: Strapi 5.62.0 (0 critical; 5 high = one zod@3 advisory, reviewed gate `scripts/audit-gate.mjs`), ar+en publish/unpublish together, key/code uniqueness, template checks, maxLength, clone/refused/admin-change audit, query strings out of logs, seed gap fill + TMS_ENV guard, CSP connect-src. Evidence: `npm test` 44/44, `tsc` 0, image healthy on 5.62.0, live checks pass (details in the brief).
Open: `.env.example` needs a human commit (settings deny); pg DeprecationWarning on stderr; owner decisions (Muamalat wording, ClamAV, SMS subject in notification-service).

## 2026-11-21: 05-seed-resync-and-process
Seed: `src/seed/ui-strings.json` re-copied from tms-web at 5b0e769: 477 keys (+26: `blk.upload*`, `dlv.upload*`, new module `corr`, `admin.config.param.unlinkedCorrespondence*`), 19 modules; no keys removed, no existing text changed. Test allows next-intl rich slots (`<no></no>` in `corr.convertConfirm`) and requires the same slots in ar and en; any other tag still fails as HTML.
Drift check: `npm run check:seed` (`scripts/check-seed.mjs`) compares keys per locale with `../tms-web/src/i18n/messages/*.json`, both directions, exit 1 on a difference; values not compared (editors may change text). Unit test `scripts/check-seed.test.mjs` with an inline fixture; `npm test` now also runs `scripts/*.test.mjs`.
Process: runbook §1 "Editor drafts, Reviewer publishes": role table (Author, Editor, Super Admin), bilingual review checklist, publish guard, rollback by unpublish, audit lines and a monthly self-publish check. Publisher names and content owners are CHANGE.
Owner answers (decisions.md): S11 editor uploads to be scanned with ClamAV (not built; later slice); Muamalat rule means no real Muamalat data only (`content-model.md` reworded).
S21: `npm audit --omit=dev` 5 High, same zod@3 advisory; koa-session 7.0.2 is latest (zod 3), koa-body fix only in 8.x while Strapi pins 6.0.1; acceptance kept, `audit-gate.mjs` passes.
Evidence: `npm test` 47/47; `tsc --noEmit` exit 0; `npm run check:seed` "seed matches tms-web"; `npm run build` compiles TS, admin bundling still fails on the @swc/core native binding (machine ACL, unchanged). Local compose (existing volume, 451 seeded): run 1 `{"created":26,"seed":"ui-strings"}`, run 2 `{"created":0}`; DB ar 477 / en 477, 0 published, 19 modules.

## 2026-11-25 - Slice 06-m3-admin-tls (review M3)
Owner answer: the admin gets its own private OCI native ingress class with a certificate OCID (decisions.md).
Chart: `templates/virtualserver.yaml` replaced by `templates/ingress.yaml` (Ingress only when `adminIngress.className` and `certificateOcid` are set; no `spec.tls`, no Secret; `certificate-ocid`, `https-listener-port: "443"`, `backend-tls-enabled: "false"`, unverified on the cluster). `adminVirtualServer` (incl. `tlsSecret: wildcard-tls`) removed from all values files. NetworkPolicy: `ingressControllerNamespace` replaced by `ingressFromCidrs` with the /24 guard. Values stay empty; class, subnet and certificate listed in `../tms-platform/docs/notes/platform-requests.md` "For tms-cms".
`/api` on the admin host: `src/middlewares/admin-api-guard.ts` (+ test) returns 404 when Host = `PUBLIC_URL` host. Pipeline render sets the new values, checks no `tls:`/`secretName`/`wildcard`, and that a /16 CIDR fails. Runbook steps 3, 5, 6 updated.
Evidence: `npm test` 50/50; `tsc --noEmit` exit 0; chart static check (scratchpad script, js-yaml: 4 values files parse, templates balance, no VirtualServer/TLS Secret, ingress annotations and /24 guard present) OK. `helm lint`/`helm template` blocked for the agent by policy: for a person, from `tms-cms`:
`helm template strapi-cms deploy/helm/strapi-cms -f deploy/helm/strapi-cms/values-uat.yaml --set image.digest=sha256:$(printf '0%.0s' {1..64}) --set adminIngress.className=x --set adminIngress.certificateOcid=ocid1.certificate.oc1..x --set 'networkPolicy.ingressFromCidrs={10.0.0.0/24}'`

## 2026-11-25 - Seed resync for tms-web web-14 and web-15
Seed: `src/seed/ui-strings.json` re-copied from tms-web `src/i18n/messages/{en,ar}.json` at 3cd21bf: 537 keys (+60: new module `create` 30 keys from web-15, new module `notif` 29 keys from web-14, `actions.assignTo` from web-15), 21 modules; no keys removed, no existing text changed (values compared before the copy). `docs/notes/ui-keys.md` key list regenerated from the seed (it was still at 451 keys and had no `corr` section). Seed test count 477/19 changed to 537/21.
Evidence: `npm run check:seed` "seed matches tms-web"; tms-web `npm run check:strings` ar/en 537 = 537, missing 0, extra 0; `npm test` 50/50; `tsc --noEmit` exit 0. Not run: seeding a live Strapi (the 60 new keys go in as drafts on the next seed run; reviewers publish per runbook §1).

## 2026-11-27 - Seed resync for tms-web web-18
Seed: `src/seed/ui-strings.json` re-copied from tms-web `src/i18n/messages/{en,ar}.json` at 23713e7: still 537 keys, 21 modules. Added `actions.keepOwner` (web-18 assign picker); removed `shell.resetDemo` (prototype store removed in web-18). No existing text changed (values compared before the copy). `docs/notes/ui-keys.md` regenerated; seed test counts (537/21) unchanged.
Note: the seed only creates and fills drafts, it never deletes, so a `shell.resetDemo` row already in a CMS database stays there; tms-web no longer reads it. An editor may delete it in the admin.
Evidence: `npm run check:seed` "seed matches tms-web"; tms-web `npm run check:strings` ar/en 537 = 537, missing 0, extra 0; `npm test` 50/50; `tsc --noEmit` exit 0.
