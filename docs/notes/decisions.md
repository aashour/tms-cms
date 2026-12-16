# decisions

- 2026-10-08: repo configured with Copilot instructions, prompts and notes (this pack). SDD stays in `tms-services`; a pointer lives in `docs/sdd/INDEX.md`.
- 2026-10-08: D-10 decided by Ahmed: Strapi **Community** edition.
- 2026-10-08: Audit decision (Ahmed): application/admin activity goes to ELK as structured logs; governed audit stays in the app database (audit-service).

2026-10-12 Â· Requirements Revision 5 applied (tms/requirements-update-2026-10-12.md) Â· supersedes earlier revisions Â· see .claude/rules/requirements-r5.md
2026-10-12 Â· Sign-in: Entra ID cloud (OIDC, PKCE); token issuance `https://api-nonprod.sera.gov.sa/auth/token` (non-prod) Â· D-1
2026-10-12 Â· Mail: Exchange on-prem via EWS, service account with impersonation of signed-in user, on user action only Â· D-3 / NR-02
2026-10-12 Â· Graph: directory read only (manager, directReports); never for mail Â· D-2 / NR-03
2026-10-12 Â· Notifications: SMTP relay mail.sera.gov.sa:587, STARTTLS, authenticated Â· D-4 / NR-04
2026-10-12 Â· Calendar: internal only Â· D-5
2026-10-12 Â· Roles app-managed; initial role super_admin seeded from configuration Â· D-6 / NR-05 / AD-13
2026-10-12 Â· TMS is system of record for tasks, permissions and audit Â· D-7
2026-10-12 Â· No credentials in URL query strings Â· D-8 / NR-07
2026-10-12 Â· Moamalat (CTS) integration in scope: main source of tasks; via Gravitee APIM with client credentials; TIBCO BW not in the TMS path
2026-10-12 Â· Moamalat services base URL (non-prod env): https://api-nonprod.sera.gov.sa/moamalat/v1 Â· configuration only
2026-10-12 Â· Open: tms.system scope is TMS-defined, not an Entra app role (assumed); confirm with identity team

2026-10-12 - Moamalat clarified (v2): poll period is in hours; TMS uses only the Gravitee OAuth bearer, no Muamalat JWT or client-id/secret-key headers; TIBCO BW sits behind Gravitee as the ESB, invisible to TMS (AD-5, NR-08)


2026-11-08 - Notification templates (02-notification-templates). Seed `src/seed/notification-templates.json`, status `draft-for-business-review`, seeded as unpublished drafts; a reviewer publishes. Texts are copied from notification-service `Notifications.cs` `Templates.ByType` (no new wording; FSD wording pending, SDD 1.2).
- Code = `<notification type>.<channel>`, e.g. `TaskAssigned.email`; notification-service looks up `${type}.${channel}`. Email and in-app for all 19 types; sms only for `SlaBreached`, `Escalated`, `BlockerEscalated` (SDD: SMS for Critical and escalation events only). SMS has no subject.
- Placeholders (fixed list, fail closed on anything else): `{{task.id}}` = task reference (service applies bidi isolation; replaces positional `{0}`); `{{detail}}` = rejection reason or Muamalat correspondence number, bidi controls stripped, max 1,500 chars (replaces `{1}`).
- Per type: `{{task.id}}` for all except `ExtensionRejected` (`{{task.id}}`, `{{detail}}`) and `CorrespondenceUnlinked` (`{{detail}}` only).
- Seed: `SEED_TARGET=dev|uat npm run seed` (after build). Idempotent; never overwrites or publishes. Refuses without SEED_TARGET.

2026-11-21 - Owner answers (05-seed-resync-and-process).
- CMS media scanning (S11): editor uploads to `tms-cms-media` are scanned with ClamAV, like task attachments (answer recorded for the Cybersecurity owner). Not built yet: the upload path needs a ClamAV hook in a later slice; until then the 50 MB cap is the only control.
- Muamalat in content: `content-model.md` means no real Muamalat data (correspondence numbers, subjects, people); the product name may appear in UI strings and templates (R5: main task source; `CorrespondenceUnlinked`, `corr.*`). Rule reworded.

2026-11-25 - Strapi admin TLS and route (owner, review M3; slice 06-m3-admin-tls). Supersedes the admin VirtualServer.
- The admin is reached through its own private OCI native IngressClass (`isPrivate: true`, separate from Elsa Studio's and tms-web's), whose OCI load balancer ends TLS with an OCI Certificates certificate named by OCID (`adminIngress.certificateOcid`). No `spec.tls`, no Secret: no TMS namespace holds the wildcard key. Pod gets HTTP (`backend-tls-enabled: "false"`), as with Elsa Studio (a7dcd89). Annotations UNVERIFIED on the cluster.
- The Ingress renders only when `adminIngress.className` and `certificateOcid` are both set; all three environments keep them empty until the platform team creates the class, LB subnet and certificate. Fail closed.
- NetworkPolicy admits the admin LB subnet (`networkPolicy.ingressFromCidrs`, /24 or narrower; the chart fails a wider CIDR, review M2) instead of the F5 controller namespace. Who may reach the LB is its subnet NSG (platform team); the per-CIDR F5 allow-list is gone.
- `/api` stays refused on the admin host: the OCI ingress cannot return 404 for a path, so `src/middlewares/admin-api-guard.ts` answers 404 to `/api` (any case) when the raw `Host` header equals the `PUBLIC_URL` host. Gravitee calls the Service DNS name, so it is unaffected; Gravitee must not preserve the client Host.
- Dropped with the VirtualServer: `clientMaxBodySize` (Strapi still caps files at 50 MB) and the 120 s upstream read timeout (OCI LB default idle timeout applies; add `listener-connection-idle-timeout` via `adminIngress.annotations` if large uploads time out).
