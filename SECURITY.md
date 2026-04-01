# Security

## Reporting a vulnerability

If you believe you have found a **security vulnerability** in this project, please **do not** open a public GitHub or GitLab issue that includes exploit details, credentials, or live cluster data.

### How to report

1. **Preferred:** Use your hosting platform’s **private vulnerability reporting**, if enabled:
   - **GitHub:** **Security** → **Report a vulnerability** (opens a private advisory).
   - **GitLab:** **Security** → **Report vulnerability** or a confidential issue, per project settings.
2. **Otherwise:** Email or otherwise contact the **repository maintainers** privately (address or process linked from the repository or organization profile, if published).
3. **If you cannot find any channel:** Open a **public** issue only to ask for a **security contact**, without sensitive details or reproduction steps.

### What to include

- Short description of the issue and its **impact** (confidentiality, integrity, availability, privilege boundary).
- **Affected versions** or commits, or the **container image tag / digest**, if known.
- **Steps to reproduce** or a minimal proof of concept when it is safe to share.

### What to expect

Maintainers will try to **acknowledge** receipt when they can and coordinate a **fix and disclosure** on a **best-effort** basis (see [SUPPORT](SUPPORT.md)). There is no SLA. Coordinated disclosure (e.g. patch or advisory before public details) is the goal when practical.

## Scope

### In scope

- **This repository:** plugin source and built **static assets** as served by the plugin, **`console-extensions.json`**, and the **Helm chart** (templates, default values, and documented install paths).
- **Runtime surface:** how the plugin runs in-cluster (e.g. TLS/serving cert usage, nginx configuration shipped in the image) when that configuration originates **here**.

### Out of scope (report upstream or to your vendor)

- **OpenShift / console operator**, **OADP**, **Velero**, **PatternFly**, or **dynamic plugin SDK** — use the appropriate project or Red Hat support channels.
- **Base image** (e.g. nginx) and **OS packages** inside published images — follow the image maintainer or your registry’s process.
- **General support questions**, misconfiguration, or **RBAC design** — see [README](README.md) and [SUPPORT](SUPPORT.md); those are usually not treated as product vulnerabilities in this repo.
