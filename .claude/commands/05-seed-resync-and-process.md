---
description: "tms-cms slice 05: bring the UI-string seed up to date, add a drift check, and write the editor and publisher process"
---
# 05-seed-resync-and-process
Fresh session. Read `docs/notes/progress.md` (03-ui-strings), `docs/notes/open-questions.md`, `docs/notes/runbook.md`, `.claude/rules/content-model.md`, `../tms-web/src/i18n/messages/{en,ar}.json`. Ponytail.

1. Re-seed: the seed copies tms-web at 02ba9f9 (451 keys); web-10 reports 475 now. Add the missing keys to `src/seed/ui-strings.json` with the slice 03 rules (draft-for-business-review, key regex, module = first segment). The seed never overwrites existing entries; keep that. Prove with the local compose: run 1 creates only the new keys, run 2 creates 0. If `docker` is still denied by the settings, say so and skip only that step.
2. Drift check: `npm run check:seed` compares the seed with `../tms-web/src/i18n/messages/*.json` (missing in either direction, exit 1 on a difference). Unit test with a small fixture.
3. Process (open question 1): the community edition has no review workflow. Write the Editor drafts / Reviewer publishes steps in `docs/notes/runbook.md`: who may do what, how a reviewer checks a bilingual pair (both locales required before publish, enforced in code), rollback (unpublish), and what the audit log lines show. Use only the Strapi roles this repo defines; mark unknown owners CHANGE.
4. ASK (AskUserQuestion; record in `docs/notes/decisions.md`):
   - Media scanning (finding S11): are editor uploads to `tms-cms-media` scanned with ClamAV like task attachments, or accepted unscanned with the 50 MB cap and a type allow-list? Owner is Cybersecurity; ask, do not decide.
   - `.claude/rules/content-model.md` says "no Muamalat references in content", but R5 makes Muamalat the main task source and `CorrespondenceUnlinked` names it. Does the rule mean no real Muamalat data only (recommended)? If yes, reword the rule.
5. Zod advisory (S21): re-run `npm audit --omit=dev`; if a fixed `koa-body` or `koa-session` exists, upgrade and re-run tests; otherwise keep the recorded acceptance.

Out of scope: publishing the 41 notification templates and the UI strings (a business reviewer does that in the admin UI), notification-service changes. Gate: `npm test`, `tsc --noEmit`, `npm run build` (the SWC cache error may still block it; say so). Append to `docs/notes/progress.md`. Do not push.
