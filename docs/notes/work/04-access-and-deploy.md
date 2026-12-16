# 04-access-and-deploy

## Goal
Slice `.claude/commands/04-access-and-deploy.md`: roles and read-only token documented, Helm chart, Azure DevOps
pipeline, runbook. Built in commit f8385a6 (`git show f8385a6 -- tms-cms`). Rules: `.claude/rules/deploy.md`,
`.claude/rules/strapi.md`, root `plugins/sera-tms/rules/requirements-r5.md`. Deferred findings picked up: S6 (admin
internal-only), S11 (upload size limit) from `00-scaffold.md`.

Constraints: never run kubectl/helm against a cluster (both are denied here, so no `helm lint`); docker is allowed
for the local compose (`deploy/local/docker-compose.yml`, 127.0.0.1 only). Do not edit `.claude/settings.json`.

## Acceptance criteria
1. Public role has no permissions; one read-only API token per consumer per environment, `find`/`findOne` on published content only. Scope and the manual review process documented (`docs/notes/runbook.md` §1).
2. Helm chart `deploy/helm/strapi-cms`: 2 replicas (SDD §4.2), probes, requests/limits, PDB, non-root + read-only root FS + caps dropped + RuntimeDefault seccomp, default-deny NetworkPolicy (in: Gravitee + ingress; out: DNS, `tms_cms` DB, MinIO), secrets only via External Secrets (OCI Vault), image by digest, namespaces `tms-dev|uat|prod`.
3. Admin panel internal-only (S6): admin route allow-listed to the internal admin network, closed until configured; `/api` not served on the admin host.
4. `azure-pipelines.yml`: install -> lint -> build -> SCA + image scan (block High/Critical) -> push to Harbor by commit SHA -> DEV -> UAT -> PROD; same digest promoted, never rebuilt.
5. Runbook: start/stop, backup of `tms_cms` and MinIO bucket, restore, token rotation; exact commands with kube context.
6. Upload limit 50 MB (S11).
7. No secrets in git; `npm test` and `npx tsc --noEmit -p .` pass.

## Build
- Files: `deploy/helm/strapi-cms/**`, `azure-pipelines.yml`, `docs/notes/runbook.md`, `config/middlewares.ts` (strapi::body maxFileSize 50 MB), `src/published-only.ts` (+ test, wired in `src/index.ts`).
- Found live: a read-only token read drafts via `GET /api/faqs?status=draft`. `src/published-only.ts` document-service middleware pins `findMany/findOne/findFirst/count` on `api::` types to `status: 'published'` when the auth strategy is `content-api-token`.
- Evidence (progress.md 2026-11-13): `npm test` 31/31, `tsc` 0, image built + healthy; live: draft not visible with `?status=draft` (was visible before fix), no token 401, upload 1 KB 201, 51 MB `413 PayloadTooLargeError FileTooBig`. Chart checked statically only (js-yaml + template block balance).
- Known open: CHANGE placeholders for the platform team, ClamAV scope for CMS media, DB CA bundle for `verify-full` not wired.

## QA
Verdict: **FAIL** (AC3, AC5). Evidence: `npm test` 31/31, `tsc` 0; live compose script `qa-04.mjs` (scratchpad): read-only and full-access tokens get no drafts with `?status=draft`, `locale=*`, `populate=*`, `filters[publishedAt][$null]`, `withCount`; draft findOne 404; admin content-manager still sees drafts; upload 50 MiB 201, +1 byte 413; read-only `POST /api/upload` 403; `GET /API/faqs` with token 200.
- Q1 Medium `templates/virtualserver.yaml:38`: `/api` block is case-sensitive, Koa router is not; `/API/faqs` 200 live. Fix: `path: ~*^/api`.
- Q2 Medium `runbook.md:41-45`: Super Admin via port-forward on http fails: production defaults `ADMIN_COOKIE_SECURE`/`IS_PROXIED` true (compose comment says login fails). Not reproduced live. Fix: bootstrap differently (see S15).
- Q3 Medium `runbook.md:99-104`: restart does not force External Secrets sync (1 h). Fix: annotate `force-sync=$(date +%s)` on the ExternalSecret, then restart.
- Q4 Medium `runbook.md:101-102`: audit logs writes only, so read-only token use is invisible. Fix: check "Last used" in Settings > API Tokens.
- Q5 Low `values.yaml:35`: `client-max-body-size 50m` caps the whole multipart; a 50 MiB file gets 413 at NGINX. Fix: 52m.
- Q6 Low `azure-pipelines.yml:84`: `trivy config` on the raw chart fails `required image.digest`; may scan nothing. Fix: scan `helm template` output.
- Q7 Low `azure-pipelines.yml:20,23`: path filter `tms-cms/*` may not match nested paths. Fix: `tms-cms`.
- Q8 Low `runbook.md:69-74`: "encrypted" dump has no encryption step (same as S20).
- Q9 Low `templates/networkpolicy.yaml:29-33`: DNS only to kube-system; NodeLocal DNSCache (169.254.20.10) would be blocked. Confirm with platform.
AC: 1 PASS, 2 PASS (static), 3 FAIL, 4 PASS (static), 5 FAIL, 6 PASS, 7 PASS. Not checked: helm render/apply, Trivy/Semgrep runs.

## Security
Verdict: **PASS with follow-ups**, no Critical/High. S6 partly closed (internal allow-listed admin host done; S12, S13, S15 open). S11 closed for size; ClamAV for CMS media still needs a decision.
- S12 Medium `templates/networkpolicy.yaml:15-21`, runbook §2: Gravitee reaches all of `:1337` incl. `/admin`; `gatewayPodLabels: {}` opens it to every pod in `gravitee`. Fix: runbook Gravitee API step (backend `/api/`, GET only, `/admin` via Gravitee = 404); require `gatewayPodLabels`.
- S13 Medium `templates/virtualserver.yaml:12-13`: `accessControl` uses `$remote_addr`; F5 SNAT or `set-real-ip-from 0.0.0.0/0` defeats the allow-list. Fix: runbook prerequisite (real-ip only from F5 self-IPs) + negative test (403 from outside CIDR).
- S14 Low `templates/virtualserver.yaml:38-40`: same as Q1 (verified: `@koa/router` `sensitive: false` default).
- S15 Low `runbook.md:41-45`: first-visitor registration; any pod in gravitee/ingress namespace could register first; context hard-coded to dev. Fix: `strapi admin:create-user` via exec with prompted password, or stop-and-wipe if a login form shows.
- S16 Low `src/published-only.ts:12`, runbook:22: "Read-only" token type includes `plugin::upload` find (`/api/upload/files`), which lists all media incl. draft-only files. Verified upload has content-api `find`. Fix: Custom token type, `api::*` find/findOne only.
- S17 Low `src/published-only.ts`: populated relations assumed published; no relation fields exist yet to test.
- S18 Low `templates/networkpolicy.yaml:24-25`: smoke-test labels can be copied by anyone who can create pods in the namespace. Accepted risk.
- S19 Low `azure-pipelines.yml:105,35-36`: `--ignore-unfixed` lets unfixed High/Critical through; scanner images by tag. Fix: drop flag or reviewed exceptions file; pin by digest.
- S20 Low `runbook.md:69-74`: dump not encrypted; no `sslrootcert`. Fix: pipe to `age`/`gpg`; add CA path.

## Decision
Fixed 2026-11-15 (one commit after f8385a6): Q1/S14 regex `~*^/api(/|$)`; Q2/S15 bootstrap with temporary cookie override, registration-form check, per-env context, admin and Gravitee closed until then; Q3 ExternalSecret force-sync; Q4 "Last used"; Q5 52m; Q6 Trivy on rendered manifests; Q7 path filter `tms-cms`; Q8/S20 `age` + `sslrootcert`; Q9 `networkPolicy.dnsCidrs`; S12 Gravitee rule only with `gatewayPodLabels` + runbook Gravitee step; S13 runbook real-IP prerequisite + negative tests; S16 Custom token (live: Custom `GET /api/upload/files` 403, Read-only 200; `GET /api/faqs` 200, `POST` 403); S19 `--ignore-unfixed` dropped, scanner images to be pinned by digest (CHANGE). ClamAV for CMS media logged in open-questions.md. Accepted: S17 (no relation fields yet; retest when one is added), S18 (smoke-test labels).
Still not run: helm lint/template, Trivy/Semgrep, anything on a cluster (Q2 cookie failure and S13 real-IP need a live environment).
