import { type ISortBy } from '@patternfly/react-table';

import type { NonAdminDownloadTargetKind, OutcomeBucket, TimelineRangeId, TimelineSeriesVisibility } from './types';

export const VELERO_GROUP = 'velero.io';
export const VELERO_VERSION = 'v1';

export const backupGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'Backup' };
export const restoreGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'Restore' };
export const scheduleGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'Schedule' };
export const bslGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'BackupStorageLocation' };
export const vslGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'VolumeSnapshotLocation' };
export const downloadRequestGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'DownloadRequest' };

export const OADP_GROUP = 'oadp.openshift.io';
export const OADP_VERSION = 'v1alpha1';

export const nonAdminBackupGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminBackup' };
export const nonAdminRestoreGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminRestore' };
export const nonAdminBslGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminBackupStorageLocation' };
export const nonAdminDownloadRequestGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminDownloadRequest' };

/** Kubernetes API resource names (plural) for SelfSubjectAccessReview. */
export const VELERO_PLURAL = {
  backup: 'backups',
  restore: 'restores',
  schedule: 'schedules',
  bsl: 'backupstoragelocations',
  vsl: 'volumesnapshotlocations',
  downloadRequest: 'downloadrequests',
} as const;

export const OADP_PLURAL = {
  nab: 'nonadminbackups',
  nar: 'nonadminrestores',
  nabsl: 'nonadminbackupstoragelocations',
  nadr: 'nonadmindownloadrequests',
} as const;

/** Propagated from NonAdmin* onto Velero objects OADP creates (see OADP non-admin controller). */
export const OADP_ANN_BACKUP_ORIGIN_NS = 'openshift.io/oadp-nab-origin-namespace';
export const OADP_ANN_RESTORE_ORIGIN_NS = 'openshift.io/oadp-nar-origin-namespace';
export const OADP_ANN_SCHEDULE_ORIGIN_NS = 'openshift.io/oadp-nas-origin-namespace';
export const OADP_ANN_BSL_ORIGIN_NS = 'openshift.io/oadp-nabsl-origin-namespace';
export const OADP_ANN_VSL_ORIGIN_NS = 'openshift.io/oadp-navsl-origin-namespace';
export const OADP_ANN_ORIGIN_NS_FALLBACK = 'openshift.io/oadp-origin-namespace';

export const DEFAULT_LIST_SORT: ISortBy = { index: 0, direction: 'asc' };

export const NON_ADMIN_BACKUP_DOWNLOAD_KINDS: NonAdminDownloadTargetKind[] = [
  'BackupLog',
  'BackupContents',
  'BackupVolumeSnapshots',
  'BackupResourceList',
  'BackupResults',
];

export const NON_ADMIN_RESTORE_DOWNLOAD_KINDS: NonAdminDownloadTargetKind[] = [
  'RestoreLog',
  'RestoreResults',
  'RestoreResourceList',
];

/** Default page size aligned with common OpenShift list pages (e.g. Pods). */
export const DEFAULT_LIST_PER_PAGE = 20;

export const DOWNLOAD_URL_DISPLAY_MAX_CHARS = 36;

/** Okabe–Ito–style hues: blue / vermillion / purple / grey — distinguishable for common color-vision deficiencies (avoid red vs green). */
export const OUTCOME_DONUT_COLORS: Record<OutcomeBucket, string> = {
  ok: '#0072B2',
  fail: '#D55E00',
  active: '#CC79A7',
  unknown: '#7f7f7f',
};

export const SEGMENT_ORDER: OutcomeBucket[] = ['ok', 'fail', 'active', 'unknown'];

export const TIMELINE_RANGE_ORDER: TimelineRangeId[] = ['1h', '6h', '24h', '3d', '7d', '14d'];

export const TIMELINE_MS: Record<TimelineRangeId, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '3d': 3 * 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '14d': 14 * 24 * 60 * 60 * 1000,
};

export const TIMELINE_LINE_BACKUP = '#0072B2';
export const TIMELINE_LINE_RESTORE = '#D55E00';
export const TIMELINE_LINE_FAILED_BACKUP = '#CC79A7';
export const TIMELINE_LINE_FAILED_RESTORE = '#E69F00';

export const CHART_DIM = { w: 640, h: 232, pad: { l: 44, r: 20, t: 20, b: 44 } };

export const TIMELINE_SERIES_DEFAULT: TimelineSeriesVisibility = {
  backup: true,
  restore: true,
  failedBackup: true,
  failedRestore: true,
};
