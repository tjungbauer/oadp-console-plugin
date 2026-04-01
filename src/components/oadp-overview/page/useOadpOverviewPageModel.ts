import * as React from 'react';
import {
  useActiveNamespace,
  useK8sModel,
  useK8sWatchResources,
  isAllNamespacesKey,
} from '@openshift-console/dynamic-plugin-sdk';
import { useTranslation } from 'react-i18next';
import { type ISortBy, type OnSort } from '@patternfly/react-table';
import { useHistory, useLocation } from 'react-router-dom';

import {
  backupGvk,
  restoreGvk,
  scheduleGvk,
  bslGvk,
  vslGvk,
  downloadRequestGvk,
  nonAdminBackupGvk,
  nonAdminRestoreGvk,
  nonAdminBslGvk,
  nonAdminDownloadRequestGvk,
  OADP_ANN_BACKUP_ORIGIN_NS,
  OADP_ANN_RESTORE_ORIGIN_NS,
  OADP_ANN_SCHEDULE_ORIGIN_NS,
  OADP_ANN_BSL_ORIGIN_NS,
  OADP_ANN_VSL_ORIGIN_NS,
  DEFAULT_LIST_SORT,
  type ListSortKey,
  type VeleroStatusObject,
  type NonAdminStatusObject,
  type NonAdminDownloadRequestObject,
  type VeleroDownloadRequestObject,
  filterNonAdminByName,
  filterByMetadataName,
  type OutcomeBucket,
  countOutcomes,
  nonAdminBackupVeleroPhase,
  nonAdminRestoreVeleroPhase,
  countNonAdminOutcomes,
  filterByOutcome,
  filterByName,
  DEFAULT_LIST_PER_PAGE,
  totalListPages,
  sliceListPage,
  sortVeleroFiveColumn,
  sortVeleroBslColumn,
  sortNonAdminFiveColumn,
  sortNonAdminDownloadRequestColumn,
  sortVeleroDownloadRequestColumn,
  type TimelineRangeId,
  type OadpTabKey,
  tabKeyFromSearch,
  gateListByWatch,
  useOadpRbac,
  nonAdminFailCount,
} from '..';

export type OadpOverviewPageModel = ReturnType<typeof useOadpOverviewPageModel>;

export function useOadpOverviewPageModel() {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const history = useHistory();
  const location = useLocation();
  const [activeNamespace] = useActiveNamespace();
  const rbac = useOadpRbac(activeNamespace);
  const [nadrModel, nadrModelInFlight] = useK8sModel(nonAdminDownloadRequestGvk);
  const [veleroDrModel, veleroDrModelInFlight] = useK8sModel(downloadRequestGvk);
  const activeTab = React.useMemo(() => tabKeyFromSearch(location.search), [location.search]);

  const pushOadpTab = React.useCallback(
    (key: OadpTabKey) => {
      const nextSearch = key === 'overview' ? '' : `?tab=${encodeURIComponent(key)}`;
      history.push({ pathname: location.pathname, search: nextSearch });
    },
    [history, location.pathname],
  );

  React.useEffect(() => {
    if (location.pathname !== '/oadp' || !activeNamespace) {
      return;
    }
    if (isAllNamespacesKey(activeNamespace)) {
      history.replace(`/k8s/all-namespaces/oadp${location.search}`);
    } else {
      history.replace(`/k8s/ns/${activeNamespace}/oadp${location.search}`);
    }
  }, [location.pathname, location.search, activeNamespace, history]);

  React.useEffect(() => {
    setVeleroOverviewExpanded(null);
  }, [activeNamespace]);

  const [backupOutcomeFilter, setBackupOutcomeFilter] = React.useState<OutcomeBucket | null>(null);
  const [restoreOutcomeFilter, setRestoreOutcomeFilter] = React.useState<OutcomeBucket | null>(null);
  const [backupNameQuery, setBackupNameQuery] = React.useState('');
  const [restoreNameQuery, setRestoreNameQuery] = React.useState('');
  const [scheduleNameQuery, setScheduleNameQuery] = React.useState('');
  const [bslNameQuery, setBslNameQuery] = React.useState('');
  const [vslNameQuery, setVslNameQuery] = React.useState('');
  const [downloadRequestNameQuery, setDownloadRequestNameQuery] = React.useState('');
  const [nabNameQuery, setNabNameQuery] = React.useState('');
  const [narNameQuery, setNarNameQuery] = React.useState('');
  const [nabslNameQuery, setNabslNameQuery] = React.useState('');
  const [nadrNameQuery, setNadrNameQuery] = React.useState('');
  const [backupPage, setBackupPage] = React.useState(1);
  const [backupPerPage, setBackupPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [restorePage, setRestorePage] = React.useState(1);
  const [restorePerPage, setRestorePerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [schedulePage, setSchedulePage] = React.useState(1);
  const [schedulePerPage, setSchedulePerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [bslPage, setBslPage] = React.useState(1);
  const [bslPerPage, setBslPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [vslPage, setVslPage] = React.useState(1);
  const [vslPerPage, setVslPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [downloadRequestPage, setDownloadRequestPage] = React.useState(1);
  const [downloadRequestPerPage, setDownloadRequestPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [nabPage, setNabPage] = React.useState(1);
  const [nabPerPage, setNabPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [narPage, setNarPage] = React.useState(1);
  const [narPerPage, setNarPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [nabslPage, setNabslPage] = React.useState(1);
  const [nabslPerPage, setNabslPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [nadrPage, setNadrPage] = React.useState(1);
  const [nadrPerPage, setNadrPerPage] = React.useState(DEFAULT_LIST_PER_PAGE);
  const [nadrFeedback, setNadrFeedback] = React.useState<{ variant: 'success' | 'danger'; title: string } | null>(null);
  const [timelineRangeId, setTimelineRangeId] = React.useState<TimelineRangeId>('6h');
  /** User override for collapsed “direct Velero” overview; reset when project changes. */
  const [veleroOverviewExpanded, setVeleroOverviewExpanded] = React.useState<boolean | null>(null);
  const [listSortBy, setListSortBy] = React.useState<Partial<Record<ListSortKey, ISortBy>>>({});

  const onSortBackups = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, backups: { index: columnIndex, direction } }));
  }, []);
  const onSortRestores = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, restores: { index: columnIndex, direction } }));
  }, []);
  const onSortSchedules = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, schedules: { index: columnIndex, direction } }));
  }, []);
  const onSortBsl = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, bsl: { index: columnIndex, direction } }));
  }, []);
  const onSortVsl = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, vsl: { index: columnIndex, direction } }));
  }, []);
  const onSortDownloadRequests = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, downloadRequests: { index: columnIndex, direction } }));
  }, []);
  const onSortNab = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, nab: { index: columnIndex, direction } }));
  }, []);
  const onSortNar = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, nar: { index: columnIndex, direction } }));
  }, []);
  const onSortNabsl = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, nabsl: { index: columnIndex, direction } }));
  }, []);
  const onSortNadr = React.useCallback<OnSort>((_event, columnIndex, direction) => {
    setListSortBy((p) => ({ ...p, nadr: { index: columnIndex, direction } }));
  }, []);

  /**
   * `useK8sWatchResources` only adds `/namespaces/{ns}/` to list URLs when `namespace` is set.
   * Omitting it lists at cluster scope (all namespaces), which returns 403 for typical project admins
   * and made `gateListByWatch` hide every tab even when SSAR allowed list in the selected project.
   */
  const k8sWatchNamespace =
    activeNamespace && !isAllNamespacesKey(activeNamespace) ? activeNamespace : undefined;
  const watchNs = k8sWatchNamespace ? { namespace: k8sWatchNamespace } : {};

  const watch = useK8sWatchResources({
    backups: {
      groupVersionKind: backupGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    restores: {
      groupVersionKind: restoreGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    schedules: {
      groupVersionKind: scheduleGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    bsl: {
      groupVersionKind: bslGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    vsl: {
      groupVersionKind: vslGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    downloadRequests: {
      groupVersionKind: downloadRequestGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    nab: {
      groupVersionKind: nonAdminBackupGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    nar: {
      groupVersionKind: nonAdminRestoreGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    nabsl: {
      groupVersionKind: nonAdminBslGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
    nadr: {
      groupVersionKind: nonAdminDownloadRequestGvk,
      isList: true,
      namespaced: true,
      optional: true,
      ...watchNs,
    },
  });

  const canListVeleroBackupsUi = gateListByWatch(rbac.canListVeleroBackups, watch.backups.loadError);
  const canListVeleroRestoresUi = gateListByWatch(rbac.canListVeleroRestores, watch.restores.loadError);
  const canListVeleroSchedulesUi = gateListByWatch(rbac.canListVeleroSchedules, watch.schedules.loadError);
  const canListVeleroBslUi = gateListByWatch(rbac.canListVeleroBsl, watch.bsl.loadError);
  const canListVeleroVslUi = gateListByWatch(rbac.canListVeleroVsl, watch.vsl.loadError);
  const canListVeleroDownloadUi = gateListByWatch(
    rbac.canListVeleroDownloadRequest,
    watch.downloadRequests.loadError,
  );
  const canListNonAdminBackupUi = gateListByWatch(rbac.canListNonAdminBackup, watch.nab.loadError);
  const canListNonAdminRestoreUi = gateListByWatch(rbac.canListNonAdminRestore, watch.nar.loadError);
  const canListNonAdminBslUi = gateListByWatch(rbac.canListNonAdminBsl, watch.nabsl.loadError);
  const canListNonAdminDownloadUi = gateListByWatch(rbac.canListNonAdminDownloadRequest, watch.nadr.loadError);

  const anyVeleroListUi =
    canListVeleroBackupsUi ||
    canListVeleroRestoresUi ||
    canListVeleroSchedulesUi ||
    canListVeleroBslUi ||
    canListVeleroVslUi ||
    canListVeleroDownloadUi;
  const anyNonAdminListUi =
    canListNonAdminBackupUi ||
    canListNonAdminRestoreUi ||
    canListNonAdminDownloadUi ||
    canListNonAdminBslUi;

  /**
   * Each Velero tab/KPI/chart is shown only if the user can **list** and **create** that same resource
   * type. A single broad `create` (e.g. Restore) must not unlock Backups / Schedules / BSL / VSL tabs.
   * Cluster-scoped **`create` on `namespaces`** is required for any Velero admin UI; without it, only NonAdmin* tabs apply.
   */
  const showVeleroOperatorUi = !rbac.accessLoading && rbac.canCreateNamespacesCluster;

  const showVeleroBackupsUi =
    showVeleroOperatorUi && canListVeleroBackupsUi && rbac.canCreateVeleroBackup;
  const showVeleroRestoresUi =
    showVeleroOperatorUi && canListVeleroRestoresUi && rbac.canCreateVeleroRestore;
  const showVeleroSchedulesUi =
    showVeleroOperatorUi && canListVeleroSchedulesUi && rbac.canCreateVeleroSchedule;
  const showVeleroBslUi = showVeleroOperatorUi && canListVeleroBslUi && rbac.canCreateVeleroBsl;
  const showVeleroVslUi = showVeleroOperatorUi && canListVeleroVslUi && rbac.canCreateVeleroVsl;
  const showVeleroDownloadRequestsUi =
    showVeleroOperatorUi && canListVeleroDownloadUi && rbac.canCreateVeleroDownloadRequest;

  const anyVeleroTabVisibleUi =
    showVeleroBackupsUi ||
    showVeleroRestoresUi ||
    showVeleroSchedulesUi ||
    showVeleroBslUi ||
    showVeleroVslUi ||
    showVeleroDownloadRequestsUi;

  const backups = ((canListVeleroBackupsUi ? watch.backups.data : undefined) ?? []) as VeleroStatusObject[];
  const restores = ((canListVeleroRestoresUi ? watch.restores.data : undefined) ?? []) as VeleroStatusObject[];
  const schedules = ((canListVeleroSchedulesUi ? watch.schedules.data : undefined) ?? []) as VeleroStatusObject[];
  const bslList = ((canListVeleroBslUi ? watch.bsl.data : undefined) ?? []) as VeleroStatusObject[];
  const vslList = ((canListVeleroVslUi ? watch.vsl.data : undefined) ?? []) as VeleroStatusObject[];
  const downloadRequestsList = ((showVeleroDownloadRequestsUi ? watch.downloadRequests.data : undefined) ??
    []) as VeleroDownloadRequestObject[];
  const nabList = ((canListNonAdminBackupUi ? watch.nab.data : undefined) ?? []) as NonAdminStatusObject[];
  const narList = ((canListNonAdminRestoreUi ? watch.nar.data : undefined) ?? []) as NonAdminStatusObject[];
  const nabslList = ((canListNonAdminBslUi ? watch.nabsl.data : undefined) ?? []) as NonAdminStatusObject[];
  const nadrList = ((canListNonAdminDownloadUi ? watch.nadr.data : undefined) ?? []) as NonAdminDownloadRequestObject[];

  const loading =
    rbac.accessLoading ||
    (showVeleroBackupsUi && !watch.backups.loaded) ||
    (showVeleroRestoresUi && !watch.restores.loaded) ||
    (showVeleroSchedulesUi && !watch.schedules.loaded) ||
    (showVeleroBslUi && !watch.bsl.loaded) ||
    (showVeleroVslUi && !watch.vsl.loaded) ||
    (showVeleroDownloadRequestsUi && !watch.downloadRequests.loaded) ||
    (canListNonAdminBackupUi && !watch.nab.loaded) ||
    (canListNonAdminRestoreUi && !watch.nar.loaded) ||
    (canListNonAdminBslUi && !watch.nabsl.loaded) ||
    (canListNonAdminDownloadUi && !watch.nadr.loaded);

  const veleroLoadError =
    (showVeleroBackupsUi && watch.backups.loadError) ||
    (showVeleroRestoresUi && watch.restores.loadError) ||
    (showVeleroSchedulesUi && watch.schedules.loadError) ||
    (showVeleroBslUi && watch.bsl.loadError) ||
    (showVeleroVslUi && watch.vsl.loadError) ||
    (showVeleroDownloadRequestsUi && watch.downloadRequests.loadError);

  const failedBackups = backups.filter((b) =>
    ['Failed', 'PartiallyFailed', 'FailedValidation'].includes(b.status?.phase ?? ''),
  ).length;

  const backupOutcomes = React.useMemo(() => countOutcomes(backups), [backups]);
  const restoreOutcomes = React.useMemo(() => countOutcomes(restores), [restores]);
  const nabOutcomeCounts = React.useMemo(
    () => countNonAdminOutcomes(nabList, nonAdminBackupVeleroPhase),
    [nabList],
  );
  const narOutcomeCounts = React.useMemo(
    () => countNonAdminOutcomes(narList, nonAdminRestoreVeleroPhase),
    [narList],
  );

  const filteredBackups = React.useMemo(
    () => filterByName(filterByOutcome(backups, backupOutcomeFilter), backupNameQuery),
    [backups, backupOutcomeFilter, backupNameQuery],
  );
  const filteredRestores = React.useMemo(
    () => filterByName(filterByOutcome(restores, restoreOutcomeFilter), restoreNameQuery),
    [restores, restoreOutcomeFilter, restoreNameQuery],
  );
  const filteredSchedules = React.useMemo(
    () => filterByName(schedules, scheduleNameQuery),
    [schedules, scheduleNameQuery],
  );
  const filteredBsl = React.useMemo(() => filterByName(bslList, bslNameQuery), [bslList, bslNameQuery]);
  const filteredVsl = React.useMemo(() => filterByName(vslList, vslNameQuery), [vslList, vslNameQuery]);
  const filteredDownloadRequests = React.useMemo(
    () => filterByMetadataName(downloadRequestsList, downloadRequestNameQuery),
    [downloadRequestsList, downloadRequestNameQuery],
  );
  const filteredNab = React.useMemo(() => filterNonAdminByName(nabList, nabNameQuery), [nabList, nabNameQuery]);
  const filteredNar = React.useMemo(() => filterNonAdminByName(narList, narNameQuery), [narList, narNameQuery]);
  const filteredNabsl = React.useMemo(() => filterNonAdminByName(nabslList, nabslNameQuery), [nabslList, nabslNameQuery]);
  const filteredNadr = React.useMemo(() => filterByMetadataName(nadrList, nadrNameQuery), [nadrList, nadrNameQuery]);

  const sortedFilteredBackups = React.useMemo(
    () => sortVeleroFiveColumn(filteredBackups, listSortBy.backups ?? DEFAULT_LIST_SORT, [OADP_ANN_BACKUP_ORIGIN_NS]),
    [filteredBackups, listSortBy.backups],
  );
  const sortedFilteredRestores = React.useMemo(
    () => sortVeleroFiveColumn(filteredRestores, listSortBy.restores ?? DEFAULT_LIST_SORT, [OADP_ANN_RESTORE_ORIGIN_NS]),
    [filteredRestores, listSortBy.restores],
  );
  const sortedFilteredSchedules = React.useMemo(
    () =>
      sortVeleroFiveColumn(filteredSchedules, listSortBy.schedules ?? DEFAULT_LIST_SORT, [OADP_ANN_SCHEDULE_ORIGIN_NS]),
    [filteredSchedules, listSortBy.schedules],
  );
  const sortedFilteredBsl = React.useMemo(
    () => sortVeleroBslColumn(filteredBsl, listSortBy.bsl ?? DEFAULT_LIST_SORT, [OADP_ANN_BSL_ORIGIN_NS]),
    [filteredBsl, listSortBy.bsl],
  );
  const sortedFilteredVsl = React.useMemo(
    () => sortVeleroFiveColumn(filteredVsl, listSortBy.vsl ?? DEFAULT_LIST_SORT, [OADP_ANN_VSL_ORIGIN_NS]),
    [filteredVsl, listSortBy.vsl],
  );
  const sortedFilteredDownloadRequests = React.useMemo(
    () => sortVeleroDownloadRequestColumn(filteredDownloadRequests, listSortBy.downloadRequests ?? DEFAULT_LIST_SORT),
    [filteredDownloadRequests, listSortBy.downloadRequests],
  );
  const sortedFilteredNab = React.useMemo(
    () => sortNonAdminFiveColumn(filteredNab, listSortBy.nab ?? DEFAULT_LIST_SORT),
    [filteredNab, listSortBy.nab],
  );
  const sortedFilteredNar = React.useMemo(
    () => sortNonAdminFiveColumn(filteredNar, listSortBy.nar ?? DEFAULT_LIST_SORT),
    [filteredNar, listSortBy.nar],
  );
  const sortedFilteredNabsl = React.useMemo(
    () => sortNonAdminFiveColumn(filteredNabsl, listSortBy.nabsl ?? DEFAULT_LIST_SORT),
    [filteredNabsl, listSortBy.nabsl],
  );
  const sortedFilteredNadr = React.useMemo(
    () => sortNonAdminDownloadRequestColumn(filteredNadr, listSortBy.nadr ?? DEFAULT_LIST_SORT),
    [filteredNadr, listSortBy.nadr],
  );

  const nabLoaded = !canListNonAdminBackupUi || watch.nab.loaded;
  const narLoaded = !canListNonAdminRestoreUi || watch.nar.loaded;
  const nabslLoaded = !canListNonAdminBslUi || watch.nabsl.loaded;
  const nadrLoaded = !canListNonAdminDownloadUi || watch.nadr.loaded;
  const nabLoadError = canListNonAdminBackupUi ? watch.nab.loadError : undefined;
  const narLoadError = canListNonAdminRestoreUi ? watch.nar.loadError : undefined;
  const nabslLoadError = canListNonAdminBslUi ? watch.nabsl.loadError : undefined;
  const nadrLoadError = canListNonAdminDownloadUi ? watch.nadr.loadError : undefined;

  React.useEffect(() => setBackupPage(1), [backupNameQuery, backupOutcomeFilter]);
  React.useEffect(() => setRestorePage(1), [restoreNameQuery, restoreOutcomeFilter]);
  React.useEffect(() => setSchedulePage(1), [scheduleNameQuery]);
  React.useEffect(() => setBslPage(1), [bslNameQuery]);
  React.useEffect(() => setVslPage(1), [vslNameQuery]);
  React.useEffect(() => setDownloadRequestPage(1), [downloadRequestNameQuery]);
  React.useEffect(() => setNabPage(1), [nabNameQuery]);
  React.useEffect(() => setNarPage(1), [narNameQuery]);
  React.useEffect(() => setNabslPage(1), [nabslNameQuery]);
  React.useEffect(() => setNadrPage(1), [nadrNameQuery]);

  React.useEffect(() => {
    setBackupPage((p) => Math.min(p, totalListPages(sortedFilteredBackups.length, backupPerPage)));
  }, [sortedFilteredBackups.length, backupPerPage]);
  React.useEffect(() => {
    setRestorePage((p) => Math.min(p, totalListPages(sortedFilteredRestores.length, restorePerPage)));
  }, [sortedFilteredRestores.length, restorePerPage]);
  React.useEffect(() => {
    setSchedulePage((p) => Math.min(p, totalListPages(sortedFilteredSchedules.length, schedulePerPage)));
  }, [sortedFilteredSchedules.length, schedulePerPage]);
  React.useEffect(() => {
    setBslPage((p) => Math.min(p, totalListPages(sortedFilteredBsl.length, bslPerPage)));
  }, [sortedFilteredBsl.length, bslPerPage]);
  React.useEffect(() => {
    setVslPage((p) => Math.min(p, totalListPages(sortedFilteredVsl.length, vslPerPage)));
  }, [sortedFilteredVsl.length, vslPerPage]);
  React.useEffect(() => {
    setDownloadRequestPage((p) =>
      Math.min(p, totalListPages(sortedFilteredDownloadRequests.length, downloadRequestPerPage)),
    );
  }, [sortedFilteredDownloadRequests.length, downloadRequestPerPage]);
  React.useEffect(() => {
    setNabPage((p) => Math.min(p, totalListPages(sortedFilteredNab.length, nabPerPage)));
  }, [sortedFilteredNab.length, nabPerPage]);
  React.useEffect(() => {
    setNarPage((p) => Math.min(p, totalListPages(sortedFilteredNar.length, narPerPage)));
  }, [sortedFilteredNar.length, narPerPage]);
  React.useEffect(() => {
    setNabslPage((p) => Math.min(p, totalListPages(sortedFilteredNabsl.length, nabslPerPage)));
  }, [sortedFilteredNabsl.length, nabslPerPage]);
  React.useEffect(() => {
    setNadrPage((p) => Math.min(p, totalListPages(sortedFilteredNadr.length, nadrPerPage)));
  }, [sortedFilteredNadr.length, nadrPerPage]);

  const backupPageSafe = Math.min(backupPage, totalListPages(sortedFilteredBackups.length, backupPerPage));
  const restorePageSafe = Math.min(restorePage, totalListPages(sortedFilteredRestores.length, restorePerPage));
  const schedulePageSafe = Math.min(schedulePage, totalListPages(sortedFilteredSchedules.length, schedulePerPage));
  const bslPageSafe = Math.min(bslPage, totalListPages(sortedFilteredBsl.length, bslPerPage));
  const vslPageSafe = Math.min(vslPage, totalListPages(sortedFilteredVsl.length, vslPerPage));
  const downloadRequestPageSafe = Math.min(
    downloadRequestPage,
    totalListPages(sortedFilteredDownloadRequests.length, downloadRequestPerPage),
  );
  const nabPageSafe = Math.min(nabPage, totalListPages(sortedFilteredNab.length, nabPerPage));
  const narPageSafe = Math.min(narPage, totalListPages(sortedFilteredNar.length, narPerPage));
  const nabslPageSafe = Math.min(nabslPage, totalListPages(sortedFilteredNabsl.length, nabslPerPage));
  const nadrPageSafe = Math.min(nadrPage, totalListPages(sortedFilteredNadr.length, nadrPerPage));

  const pagedBackups = sliceListPage(sortedFilteredBackups, backupPageSafe, backupPerPage);
  const pagedRestores = sliceListPage(sortedFilteredRestores, restorePageSafe, restorePerPage);
  const pagedSchedules = sliceListPage(sortedFilteredSchedules, schedulePageSafe, schedulePerPage);
  const pagedBsl = sliceListPage(sortedFilteredBsl, bslPageSafe, bslPerPage);
  const pagedVsl = sliceListPage(sortedFilteredVsl, vslPageSafe, vslPerPage);
  const pagedDownloadRequests = sliceListPage(
    sortedFilteredDownloadRequests,
    downloadRequestPageSafe,
    downloadRequestPerPage,
  );
  const pagedNab = sliceListPage(sortedFilteredNab, nabPageSafe, nabPerPage);
  const pagedNar = sliceListPage(sortedFilteredNar, narPageSafe, narPerPage);
  const pagedNabsl = sliceListPage(sortedFilteredNabsl, nabslPageSafe, nabslPerPage);
  const pagedNadr = sliceListPage(sortedFilteredNadr, nadrPageSafe, nadrPerPage);

  const nadrModelReady = Boolean(nadrModel) && !nadrModelInFlight;
  const veleroDrModelReady = Boolean(veleroDrModel) && !veleroDrModelInFlight;

  const onNadrCreated = React.useCallback(() => {
    setNadrFeedback({ variant: 'success', title: t('nadrCreatedSuccess') });
    pushOadpTab('nonadmin-downloads');
  }, [pushOadpTab, t]);

  const onNadrCreateError = React.useCallback((message: string) => {
    setNadrFeedback({ variant: 'danger', title: message });
  }, []);

  const onVeleroDrCreated = React.useCallback(() => {
    setNadrFeedback({ variant: 'success', title: t('veleroDrCreatedSuccess') });
    pushOadpTab('download-requests');
  }, [pushOadpTab, t]);

  const onVeleroDrCreateError = React.useCallback((message: string) => {
    setNadrFeedback({ variant: 'danger', title: message });
  }, []);

  const selectBackupOutcome = React.useCallback(
    (bucket: OutcomeBucket) => {
      setBackupOutcomeFilter(bucket);
      pushOadpTab('backups');
    },
    [pushOadpTab],
  );

  const selectRestoreOutcome = React.useCallback(
    (bucket: OutcomeBucket) => {
      setRestoreOutcomeFilter(bucket);
      pushOadpTab('restores');
    },
    [pushOadpTab],
  );

  const selectSelfServiceBackupOutcome = React.useCallback(
    (_bucket: OutcomeBucket) => {
      pushOadpTab('nonadmin-backups');
    },
    [pushOadpTab],
  );
  const selectSelfServiceRestoreOutcome = React.useCallback(
    (_bucket: OutcomeBucket) => {
      pushOadpTab('nonadmin-restores');
    },
    [pushOadpTab],
  );

  React.useEffect(() => {
    if (rbac.accessLoading) {
      return;
    }
    const tabDenied =
      (activeTab === 'backups' && !showVeleroBackupsUi) ||
      (activeTab === 'restores' && !showVeleroRestoresUi) ||
      (activeTab === 'schedules' && !showVeleroSchedulesUi) ||
      (activeTab === 'bsl' && !showVeleroBslUi) ||
      (activeTab === 'vsl' && !showVeleroVslUi) ||
      (activeTab === 'download-requests' && !showVeleroDownloadRequestsUi) ||
      (activeTab === 'nonadmin-backups' && !canListNonAdminBackupUi) ||
      (activeTab === 'nonadmin-restores' && !canListNonAdminRestoreUi) ||
      (activeTab === 'nonadmin-downloads' && !canListNonAdminDownloadUi) ||
      (activeTab === 'nonadmin-bsl' && !canListNonAdminBslUi);
    if (tabDenied) {
      pushOadpTab('overview');
    }
  }, [
    rbac.accessLoading,
    showVeleroBackupsUi,
    showVeleroRestoresUi,
    showVeleroSchedulesUi,
    showVeleroBslUi,
    showVeleroVslUi,
    showVeleroDownloadRequestsUi,
    canListNonAdminBackupUi,
    canListNonAdminRestoreUi,
    canListNonAdminDownloadUi,
    canListNonAdminBslUi,
    activeTab,
    pushOadpTab,
  ]);

  /** Velero backup/restore tables: optional column to create Velero DownloadRequest from a row. */
  const showVeleroBackupDownloadActions =
    showVeleroBackupsUi && rbac.canCreateVeleroDownloadRequest;
  const showVeleroRestoreDownloadActions =
    showVeleroRestoresUi && rbac.canCreateVeleroDownloadRequest;
  const veleroBackupTableColSpan = showVeleroBackupDownloadActions ? 6 : 5;
  const veleroRestoreTableColSpan = showVeleroRestoreDownloadActions ? 6 : 5;

  /** Velero list tables (schedules, BSL, VSL): Name, Namespace, self-service origin namespace, Status/Phase, Created */
  const veleroListColCount = 5;
  const bslListColCount = 6;
  /** Self-service backup / restore tables include an optional Actions column (download requests). */
  const nonAdminBackupRestoreColSpanWithActions = 6;
  const nonAdminBackupRestoreColSpanNoActions = 5;
  const nonAdminBslRowColSpan = 5;
  const nonAdminDownloadRequestColCount = 7;
  /** Velero `DownloadRequest` table (operator tab): same column count as NADR list. */
  const veleroDownloadRequestTableColCount = 7;

  const showSelfServiceDownloadActions = !rbac.accessLoading && rbac.canCreateNonAdminDownloadRequest;
  const nonAdminBackupRestoreColSpan = showSelfServiceDownloadActions
    ? nonAdminBackupRestoreColSpanWithActions
    : nonAdminBackupRestoreColSpanNoActions;

  /** Cluster-wide list SSAR is false for project admins; they must pick a project — do not show “no permission” for that case. */
  const allProjectsSelected = !activeNamespace || isAllNamespacesKey(activeNamespace);

  /**
   * Project-scoped user with both Velero admin tabs and self-service list: lead with NonAdmin overview and tuck
   * direct Velero KPIs/charts behind an expandable section. Cluster-wide `list namespaces` is a loose stand-in for
   * “cluster operator” (see `canListAllNamespaces` SSAR — not identical to cluster-admin).
   */
  const preferSelfServiceFirstOverview =
    !rbac.accessLoading &&
    !allProjectsSelected &&
    anyNonAdminListUi &&
    anyVeleroTabVisibleUi &&
    !rbac.canListAllNamespaces;

  const effectiveVeleroOverviewExpanded = veleroOverviewExpanded ?? !preferSelfServiceFirstOverview;

  const selfServiceOverviewLoading =
    (canListNonAdminBackupUi && !watch.nab.loaded) ||
    (canListNonAdminRestoreUi && !watch.nar.loaded) ||
    (canListNonAdminBslUi && !watch.nabsl.loaded);

  const failedNabVelero = nonAdminFailCount(nabList, nonAdminBackupVeleroPhase);
  const failedNarVelero = nonAdminFailCount(narList, nonAdminRestoreVeleroPhase);

  const hasAnyVeleroKpiTile =
    showVeleroBackupsUi ||
    showVeleroRestoresUi ||
    showVeleroSchedulesUi ||
    showVeleroBslUi ||
    showVeleroVslUi;

  return {
    t,
    activeNamespace,
    rbac,
    nadrModel,
    nadrModelInFlight,
    veleroDrModel,
    veleroDrModelInFlight,
    activeTab,
    pushOadpTab,
    backupOutcomeFilter,
    setBackupOutcomeFilter,
    restoreOutcomeFilter,
    setRestoreOutcomeFilter,
    backupNameQuery,
    setBackupNameQuery,
    restoreNameQuery,
    setRestoreNameQuery,
    scheduleNameQuery,
    setScheduleNameQuery,
    bslNameQuery,
    setBslNameQuery,
    vslNameQuery,
    setVslNameQuery,
    downloadRequestNameQuery,
    setDownloadRequestNameQuery,
    nabNameQuery,
    setNabNameQuery,
    narNameQuery,
    setNarNameQuery,
    nabslNameQuery,
    setNabslNameQuery,
    nadrNameQuery,
    setNadrNameQuery,
    backupPage,
    setBackupPage,
    backupPerPage,
    setBackupPerPage,
    restorePage,
    setRestorePage,
    restorePerPage,
    setRestorePerPage,
    schedulePage,
    setSchedulePage,
    schedulePerPage,
    setSchedulePerPage,
    bslPage,
    setBslPage,
    bslPerPage,
    setBslPerPage,
    vslPage,
    setVslPage,
    vslPerPage,
    setVslPerPage,
    downloadRequestPage,
    setDownloadRequestPage,
    downloadRequestPerPage,
    setDownloadRequestPerPage,
    nabPage,
    setNabPage,
    nabPerPage,
    setNabPerPage,
    narPage,
    setNarPage,
    narPerPage,
    setNarPerPage,
    nabslPage,
    setNabslPage,
    nabslPerPage,
    setNabslPerPage,
    nadrPage,
    setNadrPage,
    nadrPerPage,
    setNadrPerPage,
    nadrFeedback,
    setNadrFeedback,
    timelineRangeId,
    setTimelineRangeId,
    veleroOverviewExpanded,
    setVeleroOverviewExpanded,
    listSortBy,
    setListSortBy,
    onSortBackups,
    onSortRestores,
    onSortSchedules,
    onSortBsl,
    onSortVsl,
    onSortDownloadRequests,
    onSortNab,
    onSortNar,
    onSortNabsl,
    onSortNadr,
    canListVeleroBackupsUi,
    canListVeleroRestoresUi,
    canListVeleroSchedulesUi,
    canListVeleroBslUi,
    canListVeleroVslUi,
    canListVeleroDownloadUi,
    canListNonAdminBackupUi,
    canListNonAdminRestoreUi,
    canListNonAdminBslUi,
    canListNonAdminDownloadUi,
    anyVeleroListUi,
    anyNonAdminListUi,
    showVeleroOperatorUi,
    showVeleroBackupsUi,
    showVeleroRestoresUi,
    showVeleroSchedulesUi,
    showVeleroBslUi,
    showVeleroVslUi,
    showVeleroDownloadRequestsUi,
    anyVeleroTabVisibleUi,
    backups,
    restores,
    schedules,
    bslList,
    vslList,
    downloadRequestsList,
    nabList,
    narList,
    nabslList,
    nadrList,
    loading,
    veleroLoadError,
    failedBackups,
    backupOutcomes,
    restoreOutcomes,
    nabOutcomeCounts,
    narOutcomeCounts,
    filteredBackups,
    filteredRestores,
    filteredSchedules,
    filteredBsl,
    filteredVsl,
    filteredDownloadRequests,
    filteredNab,
    filteredNar,
    filteredNabsl,
    filteredNadr,
    sortedFilteredBackups,
    sortedFilteredRestores,
    sortedFilteredSchedules,
    sortedFilteredBsl,
    sortedFilteredVsl,
    sortedFilteredDownloadRequests,
    sortedFilteredNab,
    sortedFilteredNar,
    sortedFilteredNabsl,
    sortedFilteredNadr,
    nabLoaded,
    narLoaded,
    nabslLoaded,
    nadrLoaded,
    nabLoadError,
    narLoadError,
    nabslLoadError,
    nadrLoadError,
    backupPageSafe,
    restorePageSafe,
    schedulePageSafe,
    bslPageSafe,
    vslPageSafe,
    downloadRequestPageSafe,
    nabPageSafe,
    narPageSafe,
    nabslPageSafe,
    nadrPageSafe,
    pagedBackups,
    pagedRestores,
    pagedSchedules,
    pagedBsl,
    pagedVsl,
    pagedDownloadRequests,
    pagedNab,
    pagedNar,
    pagedNabsl,
    pagedNadr,
    nadrModelReady,
    veleroDrModelReady,
    onNadrCreated,
    onNadrCreateError,
    onVeleroDrCreated,
    onVeleroDrCreateError,
    selectBackupOutcome,
    selectRestoreOutcome,
    selectSelfServiceBackupOutcome,
    selectSelfServiceRestoreOutcome,
    showVeleroBackupDownloadActions,
    showVeleroRestoreDownloadActions,
    veleroBackupTableColSpan,
    veleroRestoreTableColSpan,
    veleroListColCount,
    bslListColCount,
    nonAdminBackupRestoreColSpanWithActions,
    nonAdminBackupRestoreColSpanNoActions,
    nonAdminBslRowColSpan,
    nonAdminDownloadRequestColCount,
    veleroDownloadRequestTableColCount,
    showSelfServiceDownloadActions,
    nonAdminBackupRestoreColSpan,
    allProjectsSelected,
    preferSelfServiceFirstOverview,
    effectiveVeleroOverviewExpanded,
    selfServiceOverviewLoading,
    failedNabVelero,
    failedNarVelero,
    hasAnyVeleroKpiTile,
  };
}
