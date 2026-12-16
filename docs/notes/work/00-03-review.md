# 00-03 review (after the fact)

## Goal
QA and security review of tms-cms slices 00 to 03 as they stand now (HEAD of `chore/claude-hooks`). Slices 01-03
were built without a brief and never reviewed; 00 was reviewed in `00-scaffold.md` (S1-S11).
- 00-scaffold: Strapi v5 project, env config, Dockerfile, local compose. Commits up to 929b1a1/6941115.
- 01-content-types: six localized Draft & Publish types, publish guard `src/bilingual.ts`, audit `src/audit.ts`, logger. Commits 9955fcd, fbbbc10, ff81c53.
- 02-notification-templates: seed `src/seed/notification-templates.json` + seeder. Commit 72590fd.
- 03-ui-strings: seed `src/seed/ui-strings.json` (451 keys) + seeder. Commit cdeac79.
Acceptance criteria: each slice prompt in `.claude/commands/0N-*.md`, plus `.claude/rules/strapi.md`,
`.claude/rules/deploy.md` and root `plugins/sera-tms/rules/requirements-r5.md`. Claimed evidence: `docs/notes/progress.md`.
Slice 04 (f8385a6, f222346) is already reviewed in `04-access-and-deploy.md`; touch it only where 00-03 code interacts with it.

## QA
Evidence: `npm test` 31/31, `tsc` 0; local compose live probes + psql (scratchpad `live*.js`, data cleaned up). Seeds match sources exactly: 19 types/41 templates vs `Notifications.cs`; 451 ar + 451 en vs tms-web messages.
- Q1 Medium `src/bilingual.ts:25-44`: guard checks ar+en drafts exist, not that both are published. Live: publish en with ar never published 200 (ar GET 0 rows); unpublish or delete ar alone 200, en stays published. (= S26)
- Q2 Medium `src/audit.ts:5`: `clone` not audited (live: 0 log lines for the cloned id).
- Q3 Medium `config/logger.ts` (Console level `http`) + `strapi::logger`: full URLs with query strings to stdout/ELK; live `GET /admin/registration-info?registrationToken=QASECRETTOKEN123`.
- Q4 Medium `src/seed/ui-strings.ts:26`, `notification-templates.ts:36`: seed skips a key when en exists; en create + ar update not atomic, so a crash leaves en only forever (live: ar of `nav.audit` deleted, re-seed `created:0`).
- Q5 Medium: `.env.example` (slice 00 AC) not in git.
- Q6 Low ui-string/notification-template `unique` enforced at publish only (live: duplicate `nav.dashboard` draft 201 + publish 200, then seeded one fails 400; consumers saw "dup").
- Q7 Low notification-template: channel vs code suffix and body tokens vs `placeholders` not validated (live `QaType.email` channel sms `{{evil.token}}` published). Consumer fails closed. (= S27 part)
- Q8 Low SMS `subject: null` makes `CmsTemplates.cs:54` always fall back (tms-services owner).
- Q9 Low read-only FS: non-JSON stderr at start, `ENOENT mkdir '/home/node/.config'`. Fix: `XDG_CONFIG_HOME=/tmp`.
- Q10 Low `src/audit.ts:18`: refused writes/publishes not logged.
- Q11 Low "Muamalat" in seeds vs content-model rule (already in open-questions.md).
- Q12 Low `src/seed/run.ts:8`: seed ships in prod image, guarded only by SEED_TARGET. (= S28)
Per slice: 00 FAIL (Q5; Q3, Q9), 01 FAIL (Q1, Q2), 02 PASS with Q4/Q7/Q8, 03 PASS with Q4/Q6.

## Security
Verdict: **BLOCK** on S21. S1-S5, S8, S9 closed; S10 closed (dumb-init unpinned, postgres bare tag accepted); S7 partly stands.
- S7 Low `config/middlewares.ts:21-27`: `connect-src` inherits `'self' https:`. Fix: `["'self'", ...mediaOrigin]`.
- S21 High `package.json` @strapi/* 5.57.0: `npm audit --omit=dev` 2 low, 14 moderate, 28 high, 6 critical (verified); all fixed by `@strapi/strapi@5.62.0`. Pipeline SCA gate would fail. Fix: pin @strapi/* 5.62.0, regenerate lockfile, rerun audit/tests/live checks.
- S22 Medium `src/audit.ts`: not logged: API token create/regenerate/delete, admin user/role changes, media upload/delete, webhooks, locales, logout. Fix: eventHub `media.*` + admin-route write logger for `/admin/api-tokens|users|roles|webhooks`.
- S23 Low login audit has no source IP. Fix: add request IP (proxy trusted in prod), never the email.
- S24 Medium richtext (announcement, faq, help-article, onboarding-step) allows raw HTML: stored XSS for future consumers. Fix: consumer contract (raw HTML off, sanitizer, http(s)/mailto links) or switch to `blocks`.
- S25 Low no maxLength anywhere; ui-string `module` has no regex.
- S26 Low = Q1 (locale-scoped unpublish/delete).
- S27 Low bidi controls in editor-typed templates not stripped (consumer strips only `detail`); token/placeholder check = Q7.
- S28 Low = Q12.
- Info: seeds clean (no bidi/HTML), regexes anchored, JSON logs escape CR/LF, S3 private 900 s, DB TLS on, `strapi::poweredBy` still on.

## Decision
Fixed 2026-11-15 (one commit):
- S21: @strapi/* 5.57.0 -> 5.62.0 (exact), zod@4 overridden to 4.6.7; lockfile regenerated with the image's npm 10.9.9 (npm 11 dropped a nested date-fns and broke `npm ci`). `npm audit --omit=dev`: 6 critical/28 high -> 0 critical/5 high, all GHSA-mrhx-c7xc-m3w5 via zod@3.25.76 in koa-body/koa-session (startup options only): reviewed exception in `scripts/audit-gate.mjs` (pipeline gate; blocks anything else, negative test exit 1) and open-questions.md.
- Q1/S26 `src/bilingual.ts`: publish and unpublish always cover ar+en (`locale: '*'`); one locale of a published document cannot be deleted; create/update with status published refused. Q6/Q7/S27 `src/content-rules.ts`: key/code uniqueness on save; template code/channel, declared tokens, bidi controls, subject checked at publish. S25: maxLength on every text field, ui-string `module` regex.
- Q2/Q10/S23 `src/audit.ts`: clone audited, refused changes logged as `outcome: refused`, login lines carry the source IP. Q3/S22 `src/middlewares/request-log.ts` replaces `strapi::logger`: path without query string, plus `admin-change` audit for writes to api-tokens, users, roles, webhooks, register-admin, logout, transfer, upload, i18n locales.
- Q4 seeds fill a missing ar for an existing en. Q12/S28 seed refuses unless SEED_TARGET matches the pod's `TMS_ENV` (Helm values per env). Q9 `XDG_CONFIG_HOME=/tmp`, startup banner off. S7 `connect-src 'self' <media origin>`; `strapi::poweredBy` removed. S24 consumer rendering contract in `docs/api/README.md`. Q8 logged for tms-services.
- Evidence: `npm test` 44/44, `tsc` 0; image built and healthy on 5.62.0; live (scripts live-04, custom-token, live-0003): publish en only -> ar+en published; unpublish ar -> both offline; delete ar of published 400; duplicate `nav.dashboard` 400; bad template publish 400 with reasons; 201-char question 400; CSP connect-src narrowed, no x-powered-by; registration token not in logs; admin-change lines for api-tokens and upload; refused writes logged; `TMS_ENV=prod SEED_TARGET=dev` refused; ar of `nav.audit` deleted -> re-seed `created:1`, 451/451, 0 published; earlier slice 04 checks still pass.
Open: Q5 `.env.example` is blocked by the `Write(./.env.*)` deny in tms-cms settings; draft at the session scratchpad `env.example` for a human to commit. Two non-JSON stderr lines remain (pg `DeprecationWarning` from Strapi's DB layer, upstream). Q11 Muamalat wording and ClamAV are owner decisions. S17/S18 accepted as before.
