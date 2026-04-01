import { useAccessReview } from '@openshift-console/dynamic-plugin-sdk';

import { OADP_GROUP, OADP_PLURAL, VELERO_GROUP, VELERO_PLURAL } from './constants';
import { rbacNamespaceForReview } from './rbac-gate';

export function useOadpRbac(activeNamespace: string | undefined) {
  const ns = rbacNamespaceForReview(activeNamespace);
  const vg = VELERO_GROUP;
  const og = OADP_GROUP;

  const [canListVeleroBackups, llVb] = useAccessReview({ group: vg, resource: VELERO_PLURAL.backup, verb: 'list', namespace: ns });
  const [canListVeleroRestores, llVr] = useAccessReview({ group: vg, resource: VELERO_PLURAL.restore, verb: 'list', namespace: ns });
  const [canListVeleroSchedules, llVs] = useAccessReview({ group: vg, resource: VELERO_PLURAL.schedule, verb: 'list', namespace: ns });
  const [canListVeleroBsl, llBsl] = useAccessReview({ group: vg, resource: VELERO_PLURAL.bsl, verb: 'list', namespace: ns });
  const [canListVeleroVsl, llVsl] = useAccessReview({ group: vg, resource: VELERO_PLURAL.vsl, verb: 'list', namespace: ns });
  const [canListVeleroDownloadRequest, llVdr] = useAccessReview({
    group: vg,
    resource: VELERO_PLURAL.downloadRequest,
    verb: 'list',
    namespace: ns,
  });

  const [canCreateVeleroBackup, lcVb] = useAccessReview({ group: vg, resource: VELERO_PLURAL.backup, verb: 'create', namespace: ns });
  const [canCreateVeleroRestore, lcVr] = useAccessReview({ group: vg, resource: VELERO_PLURAL.restore, verb: 'create', namespace: ns });
  const [canCreateVeleroSchedule, lcVs] = useAccessReview({ group: vg, resource: VELERO_PLURAL.schedule, verb: 'create', namespace: ns });
  const [canCreateVeleroBsl, lcBsl] = useAccessReview({ group: vg, resource: VELERO_PLURAL.bsl, verb: 'create', namespace: ns });
  const [canCreateVeleroVsl, lcVsl] = useAccessReview({ group: vg, resource: VELERO_PLURAL.vsl, verb: 'create', namespace: ns });
  const [canCreateVeleroDownloadRequest, lcVdr] = useAccessReview({
    group: vg,
    resource: VELERO_PLURAL.downloadRequest,
    verb: 'create',
    namespace: ns,
  });

  const [canListNonAdminBackup, llNab] = useAccessReview({ group: og, resource: OADP_PLURAL.nab, verb: 'list', namespace: ns });
  const [canListNonAdminRestore, llNar] = useAccessReview({ group: og, resource: OADP_PLURAL.nar, verb: 'list', namespace: ns });
  const [canListNonAdminBsl, llNabsl] = useAccessReview({ group: og, resource: OADP_PLURAL.nabsl, verb: 'list', namespace: ns });

  const [canCreateNonAdminBackup, lcNab] = useAccessReview({ group: og, resource: OADP_PLURAL.nab, verb: 'create', namespace: ns });
  const [canCreateNonAdminRestore, lcNar] = useAccessReview({ group: og, resource: OADP_PLURAL.nar, verb: 'create', namespace: ns });
  const [canCreateNonAdminBsl, lcNabsl] = useAccessReview({ group: og, resource: OADP_PLURAL.nabsl, verb: 'create', namespace: ns });

  const [canListNonAdminDownloadRequest, llNadr] = useAccessReview({
    group: og,
    resource: OADP_PLURAL.nadr,
    verb: 'list',
    namespace: ns,
  });
  const [canCreateNonAdminDownloadRequest, lcNadr] = useAccessReview({
    group: og,
    resource: OADP_PLURAL.nadr,
    verb: 'create',
    namespace: ns,
  });

  /**
   * Cluster-scoped SSAR (namespace omitted): “can I list Namespace objects cluster-wide?”
   * Heuristic for cluster-scoped operators vs project admins — not identical to the `cluster-admin`
   * ClusterRole (custom bindings may grant `list namespaces` too).
   */
  const [canListAllNamespaces, llAllNs] = useAccessReview({ group: '', resource: 'namespaces', verb: 'list' });

  /** Cluster-scoped: `create` on `namespaces` — required before any direct Velero admin UI is shown. */
  const [canCreateNamespacesCluster, lcNsCluster] = useAccessReview({
    group: '',
    resource: 'namespaces',
    verb: 'create',
  });

  const accessLoading =
    llVb ||
    llVr ||
    llVs ||
    llBsl ||
    llVsl ||
    llVdr ||
    lcVb ||
    lcVr ||
    lcVs ||
    lcBsl ||
    lcVsl ||
    lcVdr ||
    llNab ||
    llNar ||
    llNabsl ||
    lcNab ||
    lcNar ||
    lcNabsl ||
    llNadr ||
    lcNadr ||
    llAllNs ||
    lcNsCluster;

  return {
    accessLoading,
    canListAllNamespaces,
    canCreateNamespacesCluster,
    canListVeleroBackups,
    canListVeleroRestores,
    canListVeleroSchedules,
    canListVeleroBsl,
    canListVeleroVsl,
    canListVeleroDownloadRequest,
    canCreateVeleroBackup,
    canCreateVeleroRestore,
    canCreateVeleroSchedule,
    canCreateVeleroBsl,
    canCreateVeleroVsl,
    canCreateVeleroDownloadRequest,
    canListNonAdminBackup,
    canListNonAdminRestore,
    canListNonAdminBsl,
    canCreateNonAdminBackup,
    canCreateNonAdminRestore,
    canCreateNonAdminBsl,
    canListNonAdminDownloadRequest,
    canCreateNonAdminDownloadRequest,
  };
}
