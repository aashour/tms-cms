# tms-cms runbook

Strapi v5 Community, release `strapi-cms`, namespaces `tms-dev|uat|prod`, chart `deploy/helm/strapi-cms`, pipeline `azure-pipelines.yml`.
Every `kubectl`/`helm` line names its kube context explicitly (SERA's helm tooling ignores a passed context, so run
`kubectl config use-context <ctx>` first). `<nonprod-ctx>` = OKE non-production (dev, uat), `<prod-ctx>` = OKE production.
Routine deploys go through the pipeline only; the commands below are for the platform team.

## 1. Access model (Community edition)

| Who | Access | How it is enforced |
| --- | --- | --- |
| Public (no token) | nothing | users-permissions plugin removed (00-scaffold); `/api/*` without a token answers 401 |
| Consumers (notification-service, tms-web BFF) | `find`/`findOne` on published content | one **Custom** API token per consumer per environment, sent through Gravitee |
| Super Admin | everything, incl. tokens and admin users | held by IT only (2 named people max) |
| Editor | create, edit, publish all content | the small named publisher group (decision D-10) |
| Author | create and edit own drafts, cannot publish | business content writers |

Community edition has no custom admin roles, review workflows, SSO or admin audit logs. Content and login audit
lines go to ELK from `src/audit.ts`. The admin panel is reachable only on the internal admin host
(`adminIngress`, a private OCI load balancer); `/api` is refused on that host.

**Read-only token scope.** Use token type **Custom** with only `find` and `findOne` ticked on the six types
(announcement, faq, help-article, notification-template, onboarding-step, ui-string). Never the built-in "Read-only"
type: it also grants upload `find`, which lists every media file, including files only drafts use (S16). Live check
2026-11-15: Custom token `GET /api/faqs` 200, `GET /api/upload/files` 403, `POST /api/faqs` 403; Read-only type
`GET /api/upload/files` 200; no token 401. Strapi itself lets any token
read drafts with `?status=draft`; `src/published-only.ts` pins every API-token read to published (live check
2026-11-13: an unpublished draft is not returned with or without `?status=draft`). Name tokens `<consumer>-<env>` (e.g. `tms-notification-uat`), duration 90 days, description = owner.

### Manual review process: Editor drafts, Reviewer publishes (Strapi cannot enforce it)
Community edition has no review workflow, so the four-eyes step is a process. Only the built-in roles exist:

| Step | Who (Strapi role) | May | May not |
| --- | --- | --- | --- |
| Draft | Author (business content writer) | create and edit own drafts in ar and en | publish, unpublish, edit others' drafts |
| Review and publish | Editor (named publisher group, D-10), not the draft's writer | edit any draft, publish, unpublish | publish own text without a second Editor |
| Admin | Super Admin (IT only) | users, roles, API tokens | publish content (IT does not review wording) |

Owners: publisher group members CHANGE (business to name them); content owner per type CHANGE (UI strings and
help: tms-web product owner?; notification templates: notification-service owner?).

1. **Draft.** The Author writes **both** `ar` and `en` and saves as draft. A one-locale "save and publish" is refused
   (`src/bilingual.ts`: "Save as draft, then use Publish: it publishes ar and en together.").
2. **Hand over.** The Author opens a ticket in the TMS backlog with the content type, key or code, and document id.
3. **Review the bilingual pair.** An Editor who did not write it opens the entry, switches the locale picker to
   `ar` and to `en`, and checks:
   - same meaning in both; Arabic reads naturally (not a word-for-word copy); governance terms match `docs/notes/ui-keys.md`;
   - placeholders identical in both: ICU `{name}` / `{count, plural, ...}` and rich slots like `<no></no>` in UI strings,
     `{{task.id}}` / `{{detail}}` in templates (the template checks refuse unknown placeholders, notification-service fails closed);
   - plain text only, no HTML; no personal data, task data or real Muamalat data (the product name is allowed);
   - key or code unchanged (renaming a key breaks tms-web).
4. **Publish.** The Editor presses Publish. The guard refuses it until both `ar` and `en` drafts exist
   ("Add the ar locale before publishing.") and then publishes both locales together. Seeded drafts
   (`SEED_TARGET`, status `draft-for-business-review`) are reviewed the same way before publish.
5. **Rollback.** Unpublish takes ar and en offline together; consumers stop seeing the entry at once (API tokens read
   published only). To revert wording, edit the draft back and publish again; there is no version history in
   Community edition, so the ticket keeps the previous text. Delete only after unpublish (deleting one locale of a
   published document is refused).
6. **Record.** Each step writes one JSON line to ELK from `src/audit.ts`; the ticket links to the publish line:
   ```
   {"audit":"content","actor":"admin:12","action":"publish","contentType":"api::ui-string.ui-string","documentId":"…","locale":"*"}
   {"audit":"content","actor":"admin:12","action":"publish",…,"outcome":"refused","error":"ValidationError"}
   {"audit":"admin-login","outcome":"success","actor":"admin:12","provider":"local","ip":"10.0.0.5"}
   ```
   Actions logged: create, update, delete, publish, unpublish, discardDraft, clone. Lines carry ids only, no text.
   The reviewer is the `actor` on `publish`; the writer is the `actor` on `create`/`update` for the same `documentId`.
   A publish whose actor also wrote the last update breaks the process: the monthly check below lists them.
7. **Check.** Monthly, the content owner (CHANGE) queries ELK for `publish` lines whose actor matches the last
   `update` actor on that document and raises each with the publisher group. Quarterly, IT lists admin users
   (Settings > Administration panel > Users) and removes anyone who left the group.

## 2. First install (per environment)

1. OCI Vault: create the eight secrets listed in `values-<env>.yaml` (`externalSecret.data`). Generate with
   `openssl rand -base64 32` (APP_KEYS = four such values, comma-separated). DB user owns only `tms_cms`.
2. MinIO: create private bucket `tms-cms-media` and an access key limited to it.
3. Fill the `CHANGE` values (`DATABASE_HOST`, `S3_ENDPOINT`, `networkPolicy.egress`, `dnsCidrs` if OKE runs
   NodeLocal DNSCache) and leave `adminIngress.className`/`certificateOcid` empty, `networkPolicy.ingressFromCidrs: []`
   and `gatewayPodLabels: {}` for now. Run the
   pipeline. Neither the admin host nor Gravitee can reach Strapi yet, so nobody else can register first.
4. Create the Super Admin, straight after the first deploy. The first visitor to an empty DB registers as Super Admin.
   The pod enforces secure cookies, so the http port-forward needs them off for this step only:
   ```
   kubectl --context <ctx> -n tms-<env> set env deploy/strapi-cms ADMIN_COOKIE_SECURE=false IS_PROXIED=false
   kubectl --context <ctx> -n tms-<env> rollout status deploy/strapi-cms
   kubectl --context <ctx> -n tms-<env> port-forward svc/strapi-cms 1337:1337
   ```
   Open http://localhost:1337/admin. It must show **registration**. If it shows a login form, someone registered first:
   stop, drop and recreate the `tms_cms` database, and start again. Register the IT Super Admin, stop the
   port-forward, then put the cookie settings back (the trailing `-` removes the override; a later helm upgrade may leave a live-only env in place):
   ```
   kubectl --context <ctx> -n tms-<env> set env deploy/strapi-cms ADMIN_COOKIE_SECURE- IS_PROXIED-
   kubectl --context <ctx> -n tms-<env> get deploy strapi-cms -o jsonpath='{.spec.template.spec.containers[0].env}'
   ```
   The last command must print nothing.
5. Admin route (S6, S13, review M3). TLS ends on a private OCI load balancer with an OCI Certificates certificate;
   no Secret in the namespace. The platform team creates the tms-cms private OCI native IngressClass (`isPrivate: true`),
   its LB subnet with an NSG that admits only the internal admin network, the certificate for `<admin-host>`, and the
   internal DNS record (`../tms-platform/docs/notes/platform-requests.md`, "For tms-cms"). Then set
   `adminIngress.className`, `adminIngress.certificateOcid` and `networkPolicy.ingressFromCidrs` (that LB subnet, /24 or
   narrower; the chart refuses wider), merge, let the pipeline deploy, and test both ways: from an admin-network machine
   `https://<admin-host>/admin` loads with the OCI certificate; from any other network it does not connect;
   `https://<admin-host>/API/faqs` answers 404 (Strapi `admin-api-guard`, keyed on the Host header = `PUBLIC_URL`).
   UNVERIFIED on the cluster: the annotation keys, and that the LB sends no route for a Host other than `<admin-host>`.
6. Gravitee API (S12). Backend `http://strapi-cms.tms-<env>.svc:1337/api/`, GET only, consumer OAuth plan as for
   the other TMS APIs. How the Strapi token reaches Strapi follows the notification-service contract
   (`CmsTemplates.cs` sends it as `Authorization: Bearer`); confirm the header mapping with the Gravitee team. Set
   `networkPolicy.gravitee.gatewayPodLabels` to the gateway pods' labels and deploy. Test: a content GET through
   Gravitee answers 200; `/admin`, `/content-manager/...` and `POST` through Gravitee answer 404/405. Gravitee must not
   send the admin host as `Host` (keep the endpoint host, not "preserve host"), or Strapi refuses `/api` with 404.
7. Create one Custom token per consumer (Settings > API Tokens > Create, type **Custom**, scope in section 1,
   duration 90 days) and copy each value straight into the consumer's OCI Vault secret
   (e.g. `<env>-tms-notification-cms-token`). Never paste a token into a ticket or chat.

Manual deploy (only if the pipeline is down; same digest the pipeline recorded):
```
kubectl config use-context <nonprod-ctx>
helm upgrade --install strapi-cms deploy/helm/strapi-cms --kube-context <nonprod-ctx> --namespace tms-dev -f deploy/helm/strapi-cms/values-dev.yaml --set image.digest=sha256:<digest> --atomic --wait --timeout 10m
helm test strapi-cms --kube-context <nonprod-ctx> --namespace tms-dev --logs
```

## 3. Start / stop

```
kubectl --context <nonprod-ctx> -n tms-dev scale deploy/strapi-cms --replicas=0     # stop
kubectl --context <nonprod-ctx> -n tms-dev scale deploy/strapi-cms --replicas=1     # start (2 in uat/prod)
kubectl --context <nonprod-ctx> -n tms-dev rollout restart deploy/strapi-cms        # restart (e.g. after a secret change)
kubectl --context <nonprod-ctx> -n tms-dev rollout status deploy/strapi-cms
```
While Strapi is down, consumers serve their Redis cache, then their bundled/in-code fallback texts (SDD §6.8).

## 4. Backup

- `tms_cms` database: managed PostgreSQL point-in-time recovery (RPO 15 min, SDD §11.3), plus the weekly encrypted
  logical dump kept 1 year (SDD §10.4):
  ```
  pg_dump "host=<pg-host> dbname=tms_cms user=<backup-user> sslmode=verify-full sslrootcert=<pg-ca.pem>" -Fc \
    | age -r <backup-public-key> -o tms_cms-$(date +%F).dump.age
  ```
  The dump is encrypted before it touches disk (`age`, or `gpg --encrypt`; the private key lives in OCI Vault).
  Upload the `.age` file to the retention-locked backup bucket. Never keep it on a laptop.
- MinIO bucket `tms-cms-media` (versioning on, SDD §10 storage table): cross-region replication covers DR; weekly copy:
  ```
  mc mirror --preserve <minio-alias>/tms-cms-media <backup-alias>/tms-cms-media-backup
  ```
- Database and bucket must be backed up together: media rows in `files` point at object keys.

## 5. Restore

1. Stop Strapi (section 3) so nothing writes during the restore.
2. Database: PITR to a new instance via the OCI console and repoint `DATABASE_HOST`, or from a dump:
   ```
   age -d -i <backup-private-key-file> tms_cms-<date>.dump.age \
     | pg_restore --clean --if-exists --no-owner -d "host=<pg-host> dbname=tms_cms user=<owner> sslmode=verify-full sslrootcert=<pg-ca.pem>"
   ```
3. Media: `mc mirror --preserve <backup-alias>/tms-cms-media-backup <minio-alias>/tms-cms-media`
4. Start Strapi, check `helm test strapi-cms --kube-context <ctx> -n tms-<env> --logs`, then GET one published entry
   through Gravitee with a consumer token. Flush the consumers' Redis CMS keys if content went back in time.
5. The `APP_KEYS`, `ENCRYPTION_KEY` and `API_TOKEN_SALT` secrets must be the ones that were live at backup time,
   or admin sessions and existing API tokens stop working (tokens are stored as salted hashes).

## 6. Token rotation

Consumer API tokens (every 90 days, or at once if one leaks):
1. Super Admin creates a new Custom token `<consumer>-<env>-<yyyymm>` (scope in section 1).
2. Write its value into the consumer's OCI Vault secret (new version).
3. External Secrets syncs only every 1 h, and a restart alone does not make it sync. Force the sync, check the
   Kubernetes secret changed, then restart the consumer:
   ```
   kubectl --context <ctx> -n tms-<env> annotate externalsecret <consumer-externalsecret> force-sync=$(date +%s) --overwrite
   kubectl --context <ctx> -n tms-<env> get externalsecret <consumer-externalsecret> -o jsonpath='{.status.refreshTime}'
   kubectl --context <ctx> -n tms-<env> rollout restart deploy/<consumer>
   ```
4. Confirm the consumer still loads content (its logs show no CMS 401). Then check Settings > API Tokens: the old
   token's **Last used** must stop moving (audit lines record writes only, so they cannot show token reads). Delete
   the old token once it has not been used for a day.

Strapi secrets (`ADMIN_JWT_SECRET`, `APP_KEYS`): new Vault version, force-sync the `strapi-cms` ExternalSecret
(as in step 3), then `rollout restart deploy/strapi-cms`; admins sign in again. Rotating `API_TOKEN_SALT` invalidates **every** API token: plan it as a full token rotation.
`ENCRYPTION_KEY` is not rotated in place (it decrypts stored token values); change it only with a fresh token set.
DB and MinIO credentials: create the new credential, update Vault, restart, then drop the old credential.
