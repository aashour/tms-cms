# API contracts
OpenAPI drafts live in `../tms-services/docs/api/` (one file per service plus `common.yaml`). Do not duplicate them here.
If a contract is wrong or missing something this repo needs, propose the change in `tms-services` and record it in `docs/notes/open-questions.md`.

## Consumer contract for CMS content (S24, 2026-11-15)
Rich-text fields (`help-article.body`, `faq.answer`, `announcement.body`, `onboarding-step.body`) are Markdown written by editors, and Markdown can carry raw HTML. Every consumer (tms-web BFF, any future reader) must:
- render with raw HTML **off** (e.g. `react-markdown` without `rehype-raw`), or sanitize the output (DOMPurify with the default safe profile) before it reaches the DOM;
- allow only `http:`, `https:` and `mailto:` link and image URLs;
- treat `ui-string.value` and `notification-template` subject/body as plain text, never HTML; email bodies are HTML-encoded by notification-service.
Read published content only, with a Custom token per consumer (see `docs/notes/runbook.md` §1).
