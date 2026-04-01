import type * as React from 'react';
import type { K8sModel } from '@openshift-console/dynamic-plugin-sdk/lib/api/common-types';

export type ListSortKey =
  | 'backups'
  | 'restores'
  | 'schedules'
  | 'bsl'
  | 'vsl'
  | 'downloadRequests'
  | 'nab'
  | 'nar'
  | 'nabsl'
  | 'nadr';

export type VeleroStatusObject = {
  metadata: {
    name: string;
    namespace: string;
    creationTimestamp?: string;
    annotations?: Record<string, string>;
  };
  status?: {
    phase?: string;
    message?: string;
    validationErrors?: string[];
    lastBackup?: string;
    lastScheduleTime?: string;
    startTimestamp?: string;
    completionTimestamp?: string;
  };
} & {
  spec?: {
    provider?: string;
    objectStorage?: { bucket?: string; prefix?: string };
    config?: Record<string, string>;
  };
};

/** Velero `DownloadTargetKind` values exposed in the self-service download dropdown (subset of CRD enum). */
export type NonAdminDownloadTargetKind =
  | 'BackupLog'
  | 'BackupContents'
  | 'BackupVolumeSnapshots'
  | 'BackupResourceList'
  | 'BackupResults'
  | 'RestoreLog'
  | 'RestoreResults'
  | 'RestoreResourceList';

/** OADP self-service (NonAdmin*) — status shape overlaps across kinds; Velero child objects differ. */
export type NonAdminStatusObject = {
  metadata: {
    name: string;
    namespace: string;
    creationTimestamp?: string;
    annotations?: Record<string, string>;
  };
  status?: {
    phase?: string;
    veleroBackup?: { name?: string; namespace?: string; status?: { phase?: string } };
    veleroRestore?: { name?: string; namespace?: string; status?: { phase?: string } };
    veleroBackupStorageLocation?: { status?: { phase?: string; message?: string } };
  };
};

/** `NonAdminDownloadRequest` list row (mirrors oadp.openshift.io CRD). */
export type NonAdminDownloadRequestObject = {
  metadata: {
    name: string;
    namespace: string;
    creationTimestamp?: string;
  };
  spec?: {
    target?: {
      kind?: string;
      name?: string;
    };
  };
  status?: {
    phase?: string;
    velero?: {
      status?: {
        downloadURL?: string;
        expiration?: string | null;
        phase?: string;
      };
    };
  };
};

/** Velero `DownloadRequest` list row (velero.io/v1). */
export type VeleroDownloadRequestObject = {
  metadata: {
    name: string;
    namespace: string;
    creationTimestamp?: string;
  };
  spec?: {
    target?: {
      kind?: string;
      name?: string;
    };
  };
  status?: {
    phase?: string;
    downloadURL?: string;
    expiration?: string | null;
  };
};

export type OutcomeBucket = 'ok' | 'fail' | 'active' | 'unknown';

export type PhaseDonutProps = {
  title: string;
  counts: Record<OutcomeBucket, number>;
  loading: boolean;
  selectedBucket: OutcomeBucket | null;
  onOutcomeSelect: (bucket: OutcomeBucket) => void;
};

export type DownloadUrlCellProps = {
  url: string;
  expirationIso?: string | null;
  /** Stable id fragment for the copy button (e.g. `namespace/name`). */
  rowId: string;
};

export type NonAdminDownloadRequestDropdownProps = {
  variant: 'backup' | 'restore';
  row: NonAdminStatusObject;
  namespace: string;
  canCreate: boolean;
  model?: K8sModel;
  modelLoaded: boolean;
  onCreated: () => void;
  onError: (message: string) => void;
};

export type VeleroDownloadRequestDropdownProps = {
  variant: 'backup' | 'restore';
  row: VeleroStatusObject;
  canCreate: boolean;
  model?: K8sModel;
  modelLoaded: boolean;
  onCreated: () => void;
  onError: (message: string) => void;
};

export type VeleroListPaginationProps = {
  itemCount: number;
  page: number;
  perPage: number;
  onSetPage: (event: React.MouseEvent | React.KeyboardEvent | MouseEvent, newPage: number) => void;
  onPerPageSelect: (
    event: React.MouseEvent | React.KeyboardEvent | MouseEvent,
    newPerPage: number,
    newPage: number,
  ) => void;
};

export type VeleroListToolbarProps = {
  /** Stable id suffix for `Toolbar` / `Select` (must be unique per tab). */
  uniqueId: string;
  nameQuery: string;
  onNameQueryChange: (v: string) => void;
  /** When true, show console-style Status outcome filter (Backups / Restores). */
  showOutcomeFilter?: boolean;
  outcomeFilter?: OutcomeBucket | null;
  onOutcomeFilterChange?: (v: OutcomeBucket | null) => void;
  /** Right-aligned PatternFly pagination (same row as filters), like built-in Pod list. */
  pagination?: VeleroListPaginationProps;
};

export type TimelineRangeId = '1h' | '6h' | '24h' | '3d' | '7d' | '14d';

export type TimelineSeriesVisibility = {
  backup: boolean;
  restore: boolean;
  failedBackup: boolean;
  failedRestore: boolean;
};

export type ActivityLineChartProps = {
  backupCounts: number[];
  restoreCounts: number[];
  failedBackupCounts: number[];
  failedRestoreCounts: number[];
  windowStart: number;
  windowEnd: number;
  seriesVisibility: TimelineSeriesVisibility;
};

export type BackupRestoreTimelineProps = {
  backups: VeleroStatusObject[];
  restores: VeleroStatusObject[];
  loading: boolean;
  rangeId: TimelineRangeId;
  onRangeChange: (id: TimelineRangeId) => void;
};

/** Tab keys synced to `?tab=` so browser back/forward moves between tabs on `/oadp`. */
export const OADP_TAB_KEYS = [
  'overview',
  'backups',
  'restores',
  'schedules',
  'bsl',
  'vsl',
  'download-requests',
  'nonadmin-backups',
  'nonadmin-restores',
  'nonadmin-downloads',
  'nonadmin-bsl',
] as const;

export type OadpTabKey = (typeof OADP_TAB_KEYS)[number];
