# Contributing

Thank you for your interest in improving this project. Contributions are welcome under the terms of the [Apache License 2.0](LICENSE).

## Before you start

- Read the [README](README.md) so you understand what the plugin does and how it is built and deployed.
- Check existing **issues** and **pull requests** to avoid duplicate work.
- Support from maintainers is **best effort** only ([SUPPORT](SUPPORT.md)).
- **Security issues** — do not open a public issue; follow [SECURITY](SECURITY.md).

## Repository layout (quick)

| Path | Role |
| ---- | ---- |
| `src/components/` | React UI (main page: `OadpOverviewPage.tsx`), styles |
| `console-extensions.json` | Console navigation and `ConsolePlugin` wiring |
| `locales/en/` | i18n strings (`plugin__oadp-console-plugin.json`) |
| `charts/openshift-console-plugin/` | Helm chart for cluster deployment |
| `images/` | README screenshots (not bundled in the plugin image) |

## Ways to contribute

- **Bug reports** — Reproducible steps, OpenShift version, console version if known, plugin image tag, and relevant `oc` / console screenshots help. For **“wrong tabs” or missing Create**, include **`oc auth can-i list/create … -n <project>`** for the Velero and NonAdmin resources (see [README — RBAC and user experience](README.md#rbac-and-user-experience)).
- **Feature ideas** — Open an issue describing the use case; large changes benefit from discussion before heavy implementation.
- **Documentation** — Fixes and clarifications to README, examples, or comments are valuable.
- **Code** — Follow the existing TypeScript/React/PatternFly style; keep changes focused on one concern per pull request.

## Development workflow

1. **Clone** the repository and install dependencies:
   ```bash
   npm ci
   ```
2. **Build** to ensure a clean production bundle:
   ```bash
   npm run build
   ```
   For a faster non-production bundle (e.g. local iteration), use `npm run build-dev`.
3. **Develop** — `npm run start` runs the webpack dev server (see [Red Hat: Dynamic plugins](https://docs.redhat.com/en/documentation/openshift_container_platform/latest/html/web_console/dynamic-plugins) for loading a dev plugin against a cluster).
4. **Test** manually on a cluster that matches your target OpenShift/console **SDK line** (`@openshift-console/dynamic-plugin-sdk` in `package.json`) when possible. There is no automated UI test suite in this repo yet.

## Pull requests

- For **user-visible or install-affecting** changes, add a short entry under **`[Unreleased]`** in [CHANGELOG](CHANGELOG.md) (Keep a Changelog style: Added / Changed / Fixed / Removed).
- For **releases**, bump the root **`VERSION`** file (CI uses it for Quay tags), keep **`package.json`** / **`consolePlugin.version`** / Helm **`Chart.yaml`** in sync, and update CHANGELOG as described in [README — Lifecycle management](README.md#lifecycle-management).
- Prefer **small, reviewable** diffs.
- Match **formatting and naming** used in nearby code.
- Update **documentation** (README, examples) when behavior or install steps change.
- If your change is user-visible, update **i18n** under `locales/en/` where appropriate (keys used via `t('…')` in code).
- If you change the **Helm chart**, run `helm lint ./charts/openshift-console-plugin --set plugin.image=example.com/ignore:latest` (or any placeholder image) before opening a PR.

## License

By contributing, you agree that your contributions will be licensed under the **Apache License 2.0**, the same license as the project.

## Code of conduct

Be respectful and constructive. If the repository later adopts a formal code of conduct document, it will be linked from here.
