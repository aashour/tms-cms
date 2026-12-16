---
description: "Scaffold Strapi v5 project"
---
# Scaffold Strapi v5 project
Recommended model: `tms-agent` (OmniRoute combo). Run it in a fresh session (/clear first).

Follow `.claude/rules/strapi.md` and `deploy.instructions.md`.
1. Strapi v5 project in this repo root (TypeScript), PostgreSQL + S3(MinIO) providers, env-driven `config/`, `.env.example`.
2. `deploy/local/docker-compose.yml` (Strapi + Postgres `tms_cms` + MinIO). Dev credentials only, marked dev-only.
3. Dockerfile per `deploy.instructions.md`. Telemetry off. Admin bound for internal use.
4. Prove it: `npm run build` and a local start that serves `/admin` and an empty content API; paste real output.

## Working agreement (all roles)
- Read `docs/notes/progress.md` first, then only the SDD sections you need via `docs/sdd/INDEX.md` (a pointer to the real SDD in `tms-services`). Never open the whole SDD.
- **Evidence rule:** a task is done only when you ran the checks and pasted the real output into the brief or `docs/notes/progress.md`. A run that only edits notes is a failure. If something is blocked, say exactly what and continue with the rest.
- Time-box: print a plan of at most 8 lines, then build. Stop and ask only for security-sensitive or irreversible choices.
- No destructive commands. Never touch real environments (OKE, Harbor, Entra tenant, APIM, production DB) without explicit approval.
- SDD wins over these instructions on conflict - say so and log it in `docs/notes/open-questions.md`. Never invent business rules; ask.
- Finish by appending at most 5 lines to `docs/notes/progress.md`. Follow `plugins/sera-tms/rules/ponytail.md` (repo root).
