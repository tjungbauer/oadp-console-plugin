# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html)
for the **npm / plugin-manifest** version in `package.json` (Helm `Chart.yaml` /
`appVersion` should stay aligned when you publish charts).

## [Unreleased]

## [1.0.1] — 2026-04-01

### Added

- GitHub Actions: **Cosign** keyless signing of the pushed image (GitHub OIDC).

### Changed

- **Container image:** multi-stage Dockerfile now uses **UBI 10** for runtime (`ubi10/nginx-126`) instead of UBI 9 / `nginx-120`.
- **OADP overview modularization:** the large overview page is split for maintainability while keeping the same exposed module path and default export:
  - `useOadpOverviewPageModel` (`src/components/oadp-overview/page/`) — watches, RBAC, list state, sorting, and derived data.
  - `OadpOverviewPageView` — presentation (KPIs, charts, tabs, tables).
  - `OadpOverviewPage` remains the thin entry point re-exported for `./components/OadpOverviewPage` in the dynamic plugin manifest.
  - Supporting UI, filters, timeline, and related pieces live under `src/components/oadp-overview/` with a barrel `index.ts`.

---

## [1.0.0] — 2026-03-31

First stable semver release (`1.0.0`): download workflows, self-service expansion, RBAC refinements, and lifecycle documentation.

### Added

- Initial release

<!-- Optional: add Git compare/release links at the bottom once the repo URL is known (see Keep a Changelog examples). -->
