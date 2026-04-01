# Support

## Service level

This project is provided **on a best-effort basis**.

There is **no guaranteed response time**, **no formal SLA**, and **no obligation** for maintainers or contributors to fix bugs, answer questions, or implement features. Availability of help depends on volunteer time and project priorities.

## What this project is not

- **Not a Red Hat product.** It is not covered by Red Hat subscription support.
- **Not a replacement for vendor support** for OpenShift, OADP, or Velero. Use your platform and backup vendors for production incidents and contractual support.

## How to get help

1. **Documentation** — Start with the [README](README.md) (install, build, [lifecycle / upgrades](README.md#lifecycle-management), troubleshooting). For **which tabs or Create actions appear**, see [RBAC and user experience](README.md#rbac-and-user-experience) and verify with `oc auth can-i` before opening an issue.
2. **Development** — For build workflow, repo layout, and pull requests, see [CONTRIBUTING](CONTRIBUTING.md) where relevant.
3. **Issues** — Search existing issues in this repository, then open a new one with **OpenShift version**, **plugin or image tag** (and Helm chart version if you use it), **what you expected vs what happened**, and **steps to reproduce**. Do **not** paste secrets, kubeconfigs, or live download URLs in public issues.
4. **Community** — If your organization shares fixes or runbooks internally, consider contributing them back via a pull request (see [CONTRIBUTING](CONTRIBUTING.md)).

## Security issues

Do **not** use public issues for **undisclosed** vulnerabilities or exploit details. Follow **[SECURITY.md](SECURITY.md)** (private advisory on GitHub/GitLab where available, or private maintainer contact).
