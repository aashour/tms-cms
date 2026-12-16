---
paths:
  - "**/Dockerfile"
  - "deploy/**"
  - "azure-pipelines*.yml"
  - ".azuredevops/**"
---
# Build & deploy (SDD §11)
- Multi-stage Dockerfile, pinned Node LTS base image (no `latest`), non-root, read-only root FS where Strapi allows (writable `tmp` and `.cache` volumes only), capabilities dropped, RuntimeDefault seccomp; no secrets in image or build args.
- Pipeline: install -> lint -> build -> SCA + image scan (block High/Critical) -> push to **Harbor** by commit SHA -> DEV -> UAT -> PROD (CAB). Same digest promoted, never rebuilt for prod.
- Helm chart: 2 replicas (SDD §4.2), probes, requests/limits, PDB, default-deny NetworkPolicy (ingress only from Gravitee/ingress, egress only to `tms_cms` DB and MinIO). Namespaces `tms-dev|uat|prod`. Admin route internal-only.
- Secrets via OCI Vault + External Secrets. Never run kubectl/helm against a cluster; produce manifests and the exact commands for a human, with the correct kube context.
