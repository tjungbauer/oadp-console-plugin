import { isAllNamespacesKey } from '@openshift-console/dynamic-plugin-sdk';

/** Omit namespace when “All projects” so SSAR reflects cluster-wide RBAC (e.g. cluster-admin). */
export function rbacNamespaceForReview(activeNamespace: string | undefined): string | undefined {
  if (!activeNamespace || isAllNamespacesKey(activeNamespace)) {
    return undefined;
  }
  return activeNamespace;
}

export function loadErrorLooksForbidden(err: unknown): boolean {
  const s = String(err ?? '');
  return /\b403\b/i.test(s) || /\bforbidden\b/i.test(s);
}

/** Effective list permission: SSAR allowed and list watch did not return a forbidden error. */
export function gateListByWatch(ssarAllowed: boolean, loadError: unknown): boolean {
  if (!ssarAllowed) {
    return false;
  }
  if (loadError && loadErrorLooksForbidden(loadError)) {
    return false;
  }
  return true;
}
