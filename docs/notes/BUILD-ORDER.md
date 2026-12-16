# tms-cms build order

0. 00-scaffold: Strapi v5 project, config, Dockerfile, local docker-compose
1. 01-content-types: ui-string, notification-template, help-article, faq, announcement, onboarding-step (ar+en)
2. 02-notification-templates: the bilingual templates the SDD lists, with documented placeholders
3. 03-ui-strings: seed the UI string keys the `tms` web repo uses (ar+en)
4. 04-access-and-deploy: roles, read-only API token, Helm chart, pipeline, runbook

Run one slice per chat: `/NN-name`. Each slice ends with real command output in `docs/notes/progress.md`.
5. 05-seed-resync-and-process: seed the 24 new tms-web keys, drift check, editor and publisher process, media scan and Muamalat wording decisions
6. 06-m3-admin-tls: Strapi admin TLS on an OCI load balancer certificate, no wildcard Secret (review M3)
