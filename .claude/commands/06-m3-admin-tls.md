---
description: "tms-cms slice 06: review M3 for the Strapi admin - no wildcard Secret in the namespace"
---
# 06-m3-admin-tls
Fresh session. Read `../tms-platform/docs/notes/platform-requests.md` section "For tms-cms" and `../tms-platform/docs/notes/decisions.md` (M3: TLS ends on the OCI load balancer with OCI Certificates; no TMS namespace holds the wildcard key). Today `deploy/helm/strapi-cms` serves the admin through a VirtualServer that names `adminVirtualServer.tlsSecret: wildcard-tls`.

ASK first (AskUserQuestion), record in `docs/notes/decisions.md`:
- How is the Strapi admin reached: (a) an OCI native ingress with its own private class and a certificate OCID, like Elsa Studio (recommended); (b) the same private class as Elsa Studio; or (c) no ingress in uat/prod, admin only through a port-forward by an operator?

Then build the answer, copying the pattern from `../tms-elsa-studio/deploy/helm/elsa-studio/templates/ingress.yaml` and its NetworkPolicy guard: render only when the class and certificate are set; no `spec.tls` and no Secret; annotations `certificate-ocid`, `https-listener-port: "443"`, `backend-tls-enabled: "false"` (unverified on the cluster); NetworkPolicy ingress from `ingressFromCidrs` with the /24 guard; `/api` still refused on the admin host. Remove the VirtualServer and `tlsSecret`. Keep values empty and list the class, subnet and certificate as platform requests.
Gate: `npm test`, `tsc --noEmit`, the chart static check; `helm template` for a person. Append to `docs/notes/progress.md`. Do not push.