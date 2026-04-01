

# openshift-console-plugin

 

  ## Description

  Helm chart for OpenShift console dynamic plugins (from console-plugin-template)

This Helm chart deploys an **OpenShift dynamic console plugin** as a **Deployment** and **Service**
(TLS via OpenShift serving certificate or an existing Secret), registers a **`ConsolePlugin`** resource, and optionally
runs a **post-install / post-upgrade Job** that patches **`consoles.operator.openshift.io cluster`** to append the plugin name to **`spec.plugins`**.

It is tailored for the **OADP console plugin** (Velero / backup–restore UI) in the parent repository but can be reused for other plugins by overriding **`plugin.name`**, **`plugin.description`**, and **`plugin.image`**.

**Prerequisites:** OpenShift with the console operator and dynamic plugins enabled; a container image your cluster can pull
(see the repository **README** for build and registry notes). The plugin does **not** install Velero or OADP.

**Resources created (typical):** `Deployment`, `Service`, `ConfigMap` (nginx config), `ConsolePlugin`, ServiceAccounts,
RBAC for the optional console-patch Job, and (when enabled) the Helm hook **`Job`**.

## Dependencies

This chart has the following dependencies:

| Repository | Name | Version |
|------------|------|---------|

The chart works with direct **`helm install` / `helm upgrade`** or with a GitOps controller (Argo CD, Flux).
Point your Application or HelmRelease at this chart and supply **`plugin.image`** (and any other overrides) via values.

## Maintainers

| Name | Email | Url |
| ---- | ------ | --- |
| tjungbauer | <dev@stdin.at> | <https://blog.stderr.at/> |

## Sources
Source:

Source code:

## Values

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| plugin | object | `{"basePath":"/","certificateSecretName":"","containerSecurityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]},"enabled":true},"description":"Backup / Restore","image":"","imagePullPolicy":"Always","imagePullSecrets":[],"jobs":{"patchConsoles":{"containerSecurityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]},"enabled":true},"enabled":true,"image":"registry.redhat.io/openshift4/ose-tools-rhel9@sha256:ee65b244fc94d5765514c604dc0a288517dcdce68de65128d047622b6b30a618","podSecurityContext":{"enabled":true,"runAsNonRoot":true,"seccompProfile":{"type":"RuntimeDefault"}},"resources":{"requests":{"cpu":"10m","memory":"50Mi"}}}},"name":"oadp-console-plugin","patcherServiceAccount":{"annotations":{},"create":true,"name":""},"podSecurityContext":{"enabled":true,"runAsNonRoot":true,"seccompProfile":{"type":"RuntimeDefault"}},"port":9443,"replicas":2,"resources":{"requests":{"cpu":"10m","memory":"50Mi"}},"securityContext":{"enabled":true},"serviceAccount":{"annotations":{},"create":true,"name":""}}` | OpenShift dynamic console plugin: Deployment, Service, TLS, ConsolePlugin, and optional post-install Job to patch the cluster console. |
| plugin.basePath | string | / | Backend `basePath` on the Service for the ConsolePlugin spec (usually `/`). |
| plugin.certificateSecretName | string | "" | TLS Secret name mounted at `/var/cert`. If empty, the Service is annotated with `service.beta.openshift.io/serving-cert-secret-name` and the default name `<plugin.name>-cert` is used. |
| plugin.containerSecurityContext | object | `{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]},"enabled":true}` | Container-level securityContext for the plugin container (applied only if `plugin.securityContext.enabled` is true). |
| plugin.description | string | `"Backup / Restore"` | Display name for the plugin in the OpenShift console UI. |
| plugin.image | string | "" | Container image for the plugin (nginx serving static assets). Required; chart templates use `required` if empty. |
| plugin.imagePullPolicy | string | Always | Image pull policy. Prefer Always when using a moving tag (e.g. :latest); IfNotPresent can leave stale or wrong-arch layers on nodes. |
| plugin.imagePullSecrets | list | [] | References to Secrets in the release namespace for pulling the plugin image (standard `imagePullSecrets` pod field). |
| plugin.jobs | object | `{"patchConsoles":{"containerSecurityContext":{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]},"enabled":true},"enabled":true,"image":"registry.redhat.io/openshift4/ose-tools-rhel9@sha256:ee65b244fc94d5765514c604dc0a288517dcdce68de65128d047622b6b30a618","podSecurityContext":{"enabled":true,"runAsNonRoot":true,"seccompProfile":{"type":"RuntimeDefault"}},"resources":{"requests":{"cpu":"10m","memory":"50Mi"}}}}` | Helm hooks and one-off Jobs related to the plugin. |
| plugin.jobs.patchConsoles.containerSecurityContext | object | `{"allowPrivilegeEscalation":false,"capabilities":{"drop":["ALL"]},"enabled":true}` | Container-level securityContext for the patch Job container. |
| plugin.jobs.patchConsoles.enabled | bool | true | Run a post-install/post-upgrade Job that merges this plugin into `spec.plugins` on `consoles.operator.openshift.io cluster`. Disable if you manage console plugins elsewhere. |
| plugin.jobs.patchConsoles.image | string | `"registry.redhat.io/openshift4/ose-tools-rhel9@sha256:ee65b244fc94d5765514c604dc0a288517dcdce68de65128d047622b6b30a618"` | Image for the patch Job (`oc` + `jq`). Pin to a digest in restricted or air-gapped clusters. |
| plugin.jobs.patchConsoles.podSecurityContext | object | `{"enabled":true,"runAsNonRoot":true,"seccompProfile":{"type":"RuntimeDefault"}}` | Pod-level securityContext for the patch Job (applied only if `plugin.securityContext.enabled` and this `enabled` are true). |
| plugin.jobs.patchConsoles.resources | object | `{"requests":{"cpu":"10m","memory":"50Mi"}}` | Resources for the patch Job container. |
| plugin.name | string | `"oadp-console-plugin"` | Resource name for ConsolePlugin, Deployment, Service, and ConfigMap (Kubernetes name, max 63 characters). |
| plugin.patcherServiceAccount | object | `{"annotations":{},"create":true,"name":""}` | ServiceAccount used by the optional `patchConsoles` Job (needs permission to patch `consoles.operator.openshift.io/cluster`). |
| plugin.patcherServiceAccount.annotations | object | {} | Annotations on the patcher ServiceAccount. |
| plugin.patcherServiceAccount.create | bool | true | Create the patcher ServiceAccount (only relevant when `jobs.patchConsoles.enabled` is true). |
| plugin.patcherServiceAccount.name | string | "" | Override patcher ServiceAccount name when not creating, or when creating with a custom name. |
| plugin.podSecurityContext | object | `{"enabled":true,"runAsNonRoot":true,"seccompProfile":{"type":"RuntimeDefault"}}` | Pod-level securityContext for the plugin Deployment (applied only if `plugin.securityContext.enabled` is true). |
| plugin.port | int | 9443 | Container port and Service port (HTTPS); must match nginx listen in the chart ConfigMap. |
| plugin.replicas | int | 2 | Number of replicas for the plugin Deployment. |
| plugin.resources | object | `{"requests":{"cpu":"10m","memory":"50Mi"}}` | CPU/memory requests (and optional limits) for the plugin container. |
| plugin.securityContext | object | true | Master switch: when true, pod and container `securityContext` blocks from values are applied (omit `enabled` keys from rendered YAML). |
| plugin.serviceAccount | object | `{"annotations":{},"create":true,"name":""}` | ServiceAccount for the plugin Deployment. |
| plugin.serviceAccount.annotations | object | {} | Annotations on the ServiceAccount (e.g. IAM or identity integrations). |
| plugin.serviceAccount.create | bool | true | Create a dedicated ServiceAccount; if false, use `name` or cluster default. |
| plugin.serviceAccount.name | string | "" | Explicit ServiceAccount name when not creating one, or to override the default name when creating. |

## Example values — typical install (internal registry)

```yaml
---
plugin:
  image: image-registry.openshift-image-registry.svc:5000/openshift/oadp-console-plugin:latest
  imagePullPolicy: Always
  replicas: 2
  jobs:
    patchConsoles:
      enabled: true
```

## Example values — disable automatic console patch

Use this if you add the plugin to **`spec.plugins`** yourself (or manage the console operator declaratively elsewhere).

```yaml
---
plugin:
  image: quay.io/example/oadp-console-plugin:1.0.0
  imagePullPolicy: IfNotPresent
  jobs:
    patchConsoles:
      enabled: false
```

## Example values — private registry pull secret

```yaml
---
plugin:
  image: quay.io/myorg/oadp-console-plugin:1.0.0
  imagePullSecrets:
    - name: quay-pull-secret
```

## Installing the Chart

To install the chart with the release name `my-release`:

```console
helm install my-release tjungbauer/<chart-name>>
```

The command deploys the chart on the Kubernetes cluster in the default configuration.

## Uninstalling the Chart

To uninstall/delete the my-release deployment:

```console
helm delete my-release
```

The command removes all the Kubernetes components associated with the chart and deletes the release.

----------------------------------------------
Autogenerated from chart metadata using [helm-docs v1.14.2](https://github.com/norwoodj/helm-docs/releases/v1.14.2)
