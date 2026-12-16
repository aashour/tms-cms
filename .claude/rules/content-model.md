---
paths:
  - "src/api/**"
  - "src/components/**"
---
# Content model rules
- Planned types: `ui-string` (key, ar, en, module), `notification-template` (code, channel email|sms|in-app, subject ar/en, body ar/en, placeholders), `help-article`, `faq`, `announcement`, `onboarding-step`.
- `ui-string.key` is a stable dot path (`tasks.board.empty`); never reuse a key for a different meaning. Keys are what `tms` calls; renaming a key is a breaking change.
- Bilingual: enable localization on every user-facing field; **both locales required before publish**. Arabic is first-class (RTL, correct numerals/dates are the UI's job, not Strapi's).
- Notification templates: placeholders use `{{task.title}}` style with a fixed documented list per template; `notification-service` fails closed on unknown placeholders, so do not invent new ones without updating that service.
- No HTML from editors into emails/SMS unless sanitised on the consumer side; plain text + limited markdown only.
- No personal data, task data, or real Muamalat data (correspondence numbers, subjects, people) in content. The product name Muamalat may appear (R5: main task source). Examples must be fictional.
- Seed data lives in `src/seed/` (idempotent script, dev/UAT only), never run against production.
