{{- define "strapi-cms.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "strapi-cms.fullname" -}}
{{- if .Values.fullnameOverride }}{{ .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else if contains (include "strapi-cms.name" .) .Release.Name }}{{ .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}{{ printf "%s-%s" .Release.Name (include "strapi-cms.name" .) | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}

{{- define "strapi-cms.selectorLabels" -}}
app.kubernetes.io/name: {{ include "strapi-cms.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "strapi-cms.labels" -}}
helm.sh/chart: {{ printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" }}
{{ include "strapi-cms.selectorLabels" . }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
app.kubernetes.io/part-of: tms
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{/* Image by immutable digest only (SDD §11: the same digest is promoted through every stage). */}}
{{- define "strapi-cms.image" -}}
{{- $d := required "image.digest is required (sha256:...) — deploy by digest, never by tag" .Values.image.digest -}}
{{- if not (hasPrefix "sha256:" $d) }}{{ fail "image.digest must start with sha256:" }}{{ end -}}
{{ .Values.image.repository }}@{{ $d }}
{{- end }}
