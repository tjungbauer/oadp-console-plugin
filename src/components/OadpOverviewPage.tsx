import * as React from 'react';
import type { K8sModel } from '@openshift-console/dynamic-plugin-sdk/lib/api/common-types';
import {
  DocumentTitle,
  ListPageCreate,
  ListPageHeader,
  ResourceLink,
  Timestamp,
  k8sCreate,
  useAccessReview,
  useActiveNamespace,
  useK8sModel,
  useK8sWatchResources,
  isAllNamespacesKey,
} from '@openshift-console/dynamic-plugin-sdk';
import { useTranslation } from 'react-i18next';
import {
  Alert,
  AlertActionCloseButton,
  Card,
  CardBody,
  Button,
  Checkbox,
  ClipboardCopyButton,
  Dropdown,
  DropdownItem,
  DropdownList,
  ExpandableSection,
  Flex,
  FlexItem,
  FormGroup,
  FormSelect,
  FormSelectOption,
  Label,
  MenuToggle,
  type MenuToggleElement,
  PageSection,
  Pagination,
  Popover,
  SearchInput,
  Select,
  SelectList,
  SelectOption,
  Spinner,
  Tabs,
  Tab,
  TabTitleText,
  Title,
  Toolbar,
  ToolbarContent,
  ToolbarFilter,
  ToolbarGroup,
  ToolbarItem,
  ToolbarToggleGroup,
} from '@patternfly/react-core';
import { ExternalLinkAltIcon, FilterIcon } from '@patternfly/react-icons';
import {
  Table,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
  type ISortBy,
  type OnSort,
} from '@patternfly/react-table';
import { useHistory, useLocation } from 'react-router-dom';
import './oadp-overview.css';

const VELERO_GROUP = 'velero.io';
const VELERO_VERSION = 'v1';

const backupGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'Backup' };
const restoreGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'Restore' };
const scheduleGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'Schedule' };
const bslGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'BackupStorageLocation' };
const vslGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'VolumeSnapshotLocation' };
const downloadRequestGvk = { group: VELERO_GROUP, version: VELERO_VERSION, kind: 'DownloadRequest' };

const OADP_GROUP = 'oadp.openshift.io';
const OADP_VERSION = 'v1alpha1';

const nonAdminBackupGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminBackup' };
const nonAdminRestoreGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminRestore' };
const nonAdminBslGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminBackupStorageLocation' };
const nonAdminDownloadRequestGvk = { group: OADP_GROUP, version: OADP_VERSION, kind: 'NonAdminDownloadRequest' };

/** Kubernetes API resource names (plural) for SelfSubjectAccessReview. */
const VELERO_PLURAL = {
  backup: 'backups',
  restore: 'restores',
  schedule: 'schedules',
  bsl: 'backupstoragelocations',
  vsl: 'volumesnapshotlocations',
  downloadRequest: 'downloadrequests',
} as const;

const OADP_PLURAL = {
  nab: 'nonadminbackups',
  nar: 'nonadminrestores',
  nabsl: 'nonadminbackupstoragelocations',
  nadr: 'nonadmindownloadrequests',
} as const;

/** Propagated from NonAdmin* onto Velero objects OADP creates (see OADP non-admin controller). */
const OADP_ANN_BACKUP_ORIGIN_NS = 'openshift.io/oadp-nab-origin-namespace';
const OADP_ANN_RESTORE_ORIGIN_NS = 'openshift.io/oadp-nar-origin-namespace';
const OADP_ANN_SCHEDULE_ORIGIN_NS = 'openshift.io/oadp-nas-origin-namespace';
const OADP_ANN_BSL_ORIGIN_NS = 'openshift.io/oadp-nabsl-origin-namespace';
const OADP_ANN_VSL_ORIGIN_NS = 'openshift.io/oadp-navsl-origin-namespace';
const OADP_ANN_ORIGIN_NS_FALLBACK = 'openshift.io/oadp-origin-namespace';

const DEFAULT_LIST_SORT: ISortBy = { index: 0, direction: 'asc' };

type ListSortKey =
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

type VeleroStatusObject = {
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
type NonAdminDownloadTargetKind =
  | 'BackupLog'
  | 'BackupContents'
  | 'BackupVolumeSnapshots'
  | 'BackupResourceList'
  | 'BackupResults'
  | 'RestoreLog'
  | 'RestoreResults'
  | 'RestoreResourceList';

const NON_ADMIN_BACKUP_DOWNLOAD_KINDS: NonAdminDownloadTargetKind[] = [
  'BackupLog',
  'BackupContents',
  'BackupVolumeSnapshots',
  'BackupResourceList',
  'BackupResults',
];

const NON_ADMIN_RESTORE_DOWNLOAD_KINDS: NonAdminDownloadTargetKind[] = [
  'RestoreLog',
  'RestoreResults',
  'RestoreResourceList',
];

/** OADP self-service (NonAdmin*) — status shape overlaps across kinds; Velero child objects differ. */
type NonAdminStatusObject = {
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
type NonAdminDownloadRequestObject = {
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
type VeleroDownloadRequestObject = {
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

function k8sClientErrorMessage(e: unknown): string {
  if (e && typeof e === 'object') {
    const msg = (e as { message?: string }).message;
    if (typeof msg === 'string' && msg.length > 0) {
      return msg;
    }
    const reason = (e as { reason?: string }).reason;
    if (typeof reason === 'string' && reason.length > 0) {
      return reason;
    }
  }
  return String(e);
}

function filterNonAdminByName(items: NonAdminStatusObject[], nameQuery: string): NonAdminStatusObject[] {
  const q = nameQuery.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((i) => (i.metadata?.name ?? '').toLowerCase().includes(q));
}

function filterByMetadataName<T extends { metadata: { name?: string } }>(items: T[], nameQuery: string): T[] {
  const q = nameQuery.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((i) => (i.metadata?.name ?? '').toLowerCase().includes(q));
}

type LabelColor = React.ComponentProps<typeof Label>['color'];

function requestPhaseLabel(phase?: string): { text: string; color: LabelColor } {
  const p = (phase ?? '').toLowerCase();
  if (p === 'created') {
    return { text: phase ?? '—', color: 'blue' };
  }
  if (p === 'new') {
    return { text: phase ?? '—', color: 'teal' };
  }
  if (p === 'backingoff') {
    return { text: phase ?? '—', color: 'orange' };
  }
  if (p === 'deleting') {
    return { text: phase ?? '—', color: 'purple' };
  }
  return phase ? { text: phase, color: 'grey' } : { text: '—', color: 'grey' };
}

function RequestPhaseLabel({ phase }: { phase?: string }) {
  const { text, color } = requestPhaseLabel(phase);
  return (
    <Label color={color} isCompact>
      {text}
    </Label>
  );
}

type OutcomeBucket = 'ok' | 'fail' | 'active' | 'unknown';

/** Matches console list “Created” cells: globe icon + absolute timestamp (see `Timestamp` from dynamic-plugin-sdk). */
function CreatedTimestamp({ timestamp }: { timestamp?: string }) {
  if (!timestamp) {
    return <>—</>;
  }
  return <Timestamp timestamp={timestamp} />;
}

/**
 * URL / pre-signed link expiry: show a single absolute date-time that does not tick or drift to relative phrases
 * (“2 minutes ago”, “vor 2 Minuten”). Tooltip keeps the raw API value (usually RFC3339).
 */
function UrlExpiresAtStatic({ iso }: { iso: string }) {
  const d = new Date(iso);
  const text = Number.isNaN(d.getTime())
    ? iso
    : new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' }).format(d);
  return (
    <span title={iso} className="oadp-console-plugin__url-expires-static">
      {text}
    </span>
  );
}

const DOWNLOAD_URL_DISPLAY_MAX_CHARS = 36;

function truncateDownloadUrlDisplay(url: string, maxChars: number): string {
  if (url.length <= maxChars) {
    return url;
  }
  return `${url.slice(0, Math.max(1, maxChars - 1))}…`;
}

function downloadExpirationMs(iso?: string | null): number | null {
  if (iso == null || iso === '') {
    return null;
  }
  const n = new Date(iso).getTime();
  return Number.isNaN(n) ? null : n;
}

/** If the API omits expiry, treat the link as not expired (still clickable). */
function isDownloadUrlExpired(expirationIso?: string | null): boolean {
  const ms = downloadExpirationMs(expirationIso);
  if (ms === null) {
    return false;
  }
  return Date.now() > ms;
}

type DownloadUrlCellProps = {
  url: string;
  expirationIso?: string | null;
  /** Stable id fragment for the copy button (e.g. `namespace/name`). */
  rowId: string;
};

const DownloadUrlCell: React.FC<DownloadUrlCellProps> = ({ url, expirationIso, rowId }) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const copyBtnId = `oadp-dlcp-${rowId.replace(/[^a-zA-Z0-9_-]/g, '_')}`;
  const expired = isDownloadUrlExpired(expirationIso);
  const display = truncateDownloadUrlDisplay(url, DOWNLOAD_URL_DISPLAY_MAX_CHARS);
  const externalIcon = (
    <ExternalLinkAltIcon className="oadp-console-plugin__download-url-external-icon" aria-hidden />
  );

  const copyToClipboard = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    void navigator.clipboard?.writeText(url).catch(() => {});
  };

  return (
    <div className="oadp-console-plugin__download-url-cell-inner">
      {expired ? (
        <Popover
          aria-label={t('downloadUrlExpiredPopoverTitle')}
          headerContent={t('downloadUrlExpiredPopoverTitle')}
          bodyContent={t('downloadUrlExpiredPopoverBody')}
          triggerAction="click"
          alertSeverityVariant="warning"
          position="top"
          showClose
        >
          <Button
            type="button"
            variant="link"
            isInline
            icon={externalIcon}
            iconPosition="end"
            className="oadp-console-plugin__download-url-expired-trigger"
            title={t('downloadUrlExpiredTooltip')}
          >
            <span className="oadp-console-plugin__download-url-truncate oadp-console-plugin__download-url-expired-text">
              {display}
            </span>
          </Button>
        </Popover>
      ) : (
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="oadp-console-plugin__download-url-anchor"
          title={url}
        >
          <span className="oadp-console-plugin__download-url-truncate">{display}</span>
          {externalIcon}
          <span className="pf-v6-screen-reader oadp-console-plugin__sr-only">{t('downloadUrlOpensNewTabSr')}</span>
        </a>
      )}
      <ClipboardCopyButton
        id={copyBtnId}
        variant="plain"
        hasNoPadding
        onClick={copyToClipboard}
        aria-label={t('downloadUrlCopyAriaLabel')}
      >
        {t('Copy')}
      </ClipboardCopyButton>
    </div>
  );
};

function phaseLabel(phase?: string): { text: string; color: LabelColor } {
  const p = (phase ?? '').toLowerCase();
  if (p === 'completed') {
    return { text: phase ?? '—', color: 'blue' };
  }
  if (p === 'failed' || p === 'failedvalidation') {
    return { text: phase ?? '—', color: 'orange' };
  }
  if (p === 'partiallyfailed' || p === 'deleting') {
    return { text: phase ?? '—', color: 'purple' };
  }
  if (p === 'inprogress' || p === 'waitingforpluginoperations' || p === 'uploading' || p === 'new') {
    return { text: phase ?? '—', color: 'teal' };
  }
  return phase ? { text: phase, color: 'grey' } : { text: '—', color: 'grey' };
}

function outcomeBucket(phase?: string): OutcomeBucket {
  const p = (phase ?? '').toLowerCase();
  if (p === 'completed') {
    return 'ok';
  }
  if (p === 'failed' || p === 'failedvalidation' || p === 'partiallyfailed' || p === 'deleting') {
    return 'fail';
  }
  if (p === 'inprogress' || p === 'waitingforpluginoperations' || p === 'uploading' || p === 'new') {
    return 'active';
  }
  return 'unknown';
}

/** Best-effort instant for timeline (Velero completion/start timestamps when present). */
function getEventTimeForTimeline(obj: VeleroStatusObject): number | null {
  const st = obj.status;
  const phase = (st?.phase ?? '').toLowerCase();
  const terminal = ['completed', 'partiallyfailed', 'failed'].includes(phase);
  if (terminal && st?.completionTimestamp) {
    const t = new Date(st.completionTimestamp).getTime();
    if (!Number.isNaN(t)) {
      return t;
    }
  }
  if (st?.startTimestamp) {
    const t = new Date(st.startTimestamp).getTime();
    if (!Number.isNaN(t)) {
      return t;
    }
  }
  if (obj.metadata.creationTimestamp) {
    const t = new Date(obj.metadata.creationTimestamp).getTime();
    if (!Number.isNaN(t)) {
      return t;
    }
  }
  return null;
}

function countOutcomes(items: VeleroStatusObject[]): Record<OutcomeBucket, number> {
  const counts: Record<OutcomeBucket, number> = { ok: 0, fail: 0, active: 0, unknown: 0 };
  for (const i of items) {
    counts[outcomeBucket(i.status?.phase)] += 1;
  }
  return counts;
}

/** Velero child phase on NonAdmin* CRs (self-service). */
function nonAdminBackupVeleroPhase(o: NonAdminStatusObject): string | undefined {
  return o.status?.veleroBackup?.status?.phase;
}
function nonAdminRestoreVeleroPhase(o: NonAdminStatusObject): string | undefined {
  return o.status?.veleroRestore?.status?.phase;
}

function countNonAdminOutcomes(
  items: NonAdminStatusObject[],
  getPhase: (o: NonAdminStatusObject) => string | undefined,
): Record<OutcomeBucket, number> {
  const counts: Record<OutcomeBucket, number> = { ok: 0, fail: 0, active: 0, unknown: 0 };
  for (const i of items) {
    counts[outcomeBucket(getPhase(i))] += 1;
  }
  return counts;
}

function PhaseLabel({ phase }: { phase?: string }) {
  const { text, color } = phaseLabel(phase);
  return (
    <Label color={color} isCompact>
      {text}
    </Label>
  );
}

/** Okabe–Ito–style hues: blue / vermillion / purple / grey — distinguishable for common color-vision deficiencies (avoid red vs green). */
const OUTCOME_DONUT_COLORS: Record<OutcomeBucket, string> = {
  ok: '#0072B2',
  fail: '#D55E00',
  active: '#CC79A7',
  unknown: '#7f7f7f',
};

const SEGMENT_ORDER: OutcomeBucket[] = ['ok', 'fail', 'active', 'unknown'];

function bucketAtAngleDeg(angleDeg: number, counts: Record<OutcomeBucket, number>): OutcomeBucket {
  const total = counts.ok + counts.fail + counts.active + counts.unknown;
  if (total <= 0) {
    return 'unknown';
  }
  const a = ((angleDeg % 360) + 360) % 360;
  let acc = 0;
  for (const key of SEGMENT_ORDER) {
    const n = counts[key];
    if (n <= 0) {
      continue;
    }
    const sweep = (n / total) * 360;
    const end = acc + sweep;
    if (a >= acc && a < end) {
      return key;
    }
    acc = end;
  }
  return SEGMENT_ORDER[SEGMENT_ORDER.length - 1];
}

type PhaseDonutProps = {
  title: string;
  counts: Record<OutcomeBucket, number>;
  loading: boolean;
  selectedBucket: OutcomeBucket | null;
  onOutcomeSelect: (bucket: OutcomeBucket) => void;
};

const PhaseDonut: React.FC<PhaseDonutProps> = ({
  title,
  counts,
  loading,
  selectedBucket,
  onOutcomeSelect,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const total = counts.ok + counts.fail + counts.active + counts.unknown;
  const segments: { key: OutcomeBucket; label: string }[] = [
    { key: 'ok', label: t('Completed') },
    { key: 'fail', label: t('Failed') },
    { key: 'active', label: t('In progress') },
    { key: 'unknown', label: t('Unknown') },
  ];

  let gradient = '';
  if (total === 0) {
    gradient = `${OUTCOME_DONUT_COLORS.unknown} 0% 100%`;
  } else {
    let acc = 0;
    const parts: string[] = [];
    for (const { key } of segments) {
      const n = counts[key];
      if (n <= 0) {
        continue;
      }
      const pct = (n / total) * 100;
      const start = acc;
      acc += pct;
      parts.push(`${OUTCOME_DONUT_COLORS[key]} ${start}% ${acc}%`);
    }
    gradient = parts.join(', ') || `${OUTCOME_DONUT_COLORS.unknown} 0% 100%`;
  }

  const onDonutClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (loading || total === 0) {
      return;
    }
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    const nx = e.clientX - (rect.left + rect.width / 2);
    const ny = e.clientY - (rect.top + rect.height / 2);
    const dist = Math.sqrt(nx * nx + ny * ny);
    const R = rect.width / 2;
    const ringRaw = getComputedStyle(el).getPropertyValue('--oadp-donut-ring').trim();
    const ringPx = ringRaw.endsWith('px') ? parseFloat(ringRaw) : 26;
    if (dist < R - ringPx || dist > R) {
      return;
    }
    const angleDeg = (Math.atan2(nx, -ny) * 180) / Math.PI;
    const bucket = bucketAtAngleDeg(angleDeg, counts);
    onOutcomeSelect(bucket);
  };

  return (
    <div className="oadp-console-plugin__donut-block">
      <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__donut-title">
        {title}
      </Title>
      {loading ? (
        <Spinner size="md" />
      ) : (
        <Flex alignItems={{ default: 'alignItemsCenter' }} gap={{ default: 'gapLg' }}>
          <FlexItem>
            <div
              className="oadp-console-plugin__donut oadp-console-plugin__donut--interactive"
              style={{ background: `conic-gradient(${gradient})` }}
              role="img"
              aria-label={`${title}: ${segments.map(({ key, label }) => `${label} ${counts[key]}`).join(', ')}. ${t('Filter by outcome')}.`}
              onClick={onDonutClick}
            />
          </FlexItem>
          <FlexItem>
            <ul className="oadp-console-plugin__donut-legend">
              {segments.map(({ key, label }) => (
                <li key={key} className="oadp-console-plugin__donut-legend-item">
                  <button
                    type="button"
                    className={`oadp-console-plugin__donut-legend-btn${selectedBucket === key ? ' oadp-console-plugin__donut-legend-btn--selected' : ''}`}
                    disabled={counts[key] === 0}
                    onClick={() => onOutcomeSelect(key)}
                    aria-label={`${t('Filter by outcome')}: ${label} (${counts[key]})`}
                  >
                    <span className="oadp-console-plugin__donut-swatch" style={{ background: OUTCOME_DONUT_COLORS[key] }} />
                    <span className="oadp-console-plugin__donut-legend-text">
                      {label}: {counts[key]}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </FlexItem>
        </Flex>
      )}
    </div>
  );
};

function filterByOutcome(items: VeleroStatusObject[], bucket: OutcomeBucket | null): VeleroStatusObject[] {
  if (!bucket) {
    return items;
  }
  return items.filter((i) => outcomeBucket(i.status?.phase) === bucket);
}

function filterByName(items: VeleroStatusObject[], nameQuery: string): VeleroStatusObject[] {
  const q = nameQuery.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((i) => (i.metadata?.name ?? '').toLowerCase().includes(q));
}

/** Default page size aligned with common OpenShift list pages (e.g. Pods). */
const DEFAULT_LIST_PER_PAGE = 20;

function totalListPages(itemCount: number, perPage: number): number {
  if (itemCount <= 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(itemCount / perPage));
}

function sliceListPage<T>(items: T[], page: number, perPage: number): T[] {
  const start = (page - 1) * perPage;
  return items.slice(start, start + perPage);
}

function parseCreationTimestamp(ts?: string): number {
  if (!ts) {
    return 0;
  }
  const n = new Date(ts).getTime();
  return Number.isNaN(n) ? 0 : n;
}

function firstAnnotation(annotations: Record<string, string> | undefined, ...keys: string[]): string {
  if (!annotations) {
    return '';
  }
  for (const k of keys) {
    const v = annotations[k];
    if (typeof v === 'string' && v.length > 0) {
      return v;
    }
  }
  return '';
}

/** Velero list: Name, Namespace, self-service origin, Status/Phase, Created */
function sortVeleroFiveColumn(
  items: VeleroStatusObject[],
  sortBy: ISortBy,
  originAnnotationKeys: string[],
): VeleroStatusObject[] {
  const idx = sortBy.index ?? 0;
  const dir = sortBy.direction === 'desc' ? -1 : 1;
  const out = [...items];
  out.sort((a, b) => {
    let cmp = 0;
    switch (idx) {
      case 0:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 1:
        cmp = (a.metadata.namespace ?? '').localeCompare(b.metadata.namespace ?? '', undefined, {
          sensitivity: 'base',
        });
        break;
      case 2:
        cmp = firstAnnotation(a.metadata.annotations, ...originAnnotationKeys, OADP_ANN_ORIGIN_NS_FALLBACK).localeCompare(
          firstAnnotation(b.metadata.annotations, ...originAnnotationKeys, OADP_ANN_ORIGIN_NS_FALLBACK),
          undefined,
          { sensitivity: 'base' },
        );
        break;
      case 3:
        cmp = (a.status?.phase ?? '').localeCompare(b.status?.phase ?? '', undefined, { sensitivity: 'base' });
        break;
      case 4:
        cmp = parseCreationTimestamp(a.metadata.creationTimestamp) - parseCreationTimestamp(b.metadata.creationTimestamp);
        break;
      default:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
    }
    return cmp * dir;
  });
  return out;
}

/** BSL: Name, Namespace, origin, Status, Provider, Created */
function sortVeleroBslColumn(
  items: VeleroStatusObject[],
  sortBy: ISortBy,
  originAnnotationKeys: string[],
): VeleroStatusObject[] {
  const idx = sortBy.index ?? 0;
  const dir = sortBy.direction === 'desc' ? -1 : 1;
  const out = [...items];
  out.sort((a, b) => {
    let cmp = 0;
    switch (idx) {
      case 0:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 1:
        cmp = (a.metadata.namespace ?? '').localeCompare(b.metadata.namespace ?? '', undefined, {
          sensitivity: 'base',
        });
        break;
      case 2:
        cmp = firstAnnotation(a.metadata.annotations, ...originAnnotationKeys, OADP_ANN_ORIGIN_NS_FALLBACK).localeCompare(
          firstAnnotation(b.metadata.annotations, ...originAnnotationKeys, OADP_ANN_ORIGIN_NS_FALLBACK),
          undefined,
          { sensitivity: 'base' },
        );
        break;
      case 3:
        cmp = (a.status?.phase ?? '').localeCompare(b.status?.phase ?? '', undefined, { sensitivity: 'base' });
        break;
      case 4:
        cmp = (a.spec?.provider ?? '').localeCompare(b.spec?.provider ?? '', undefined, { sensitivity: 'base' });
        break;
      case 5:
        cmp = parseCreationTimestamp(a.metadata.creationTimestamp) - parseCreationTimestamp(b.metadata.creationTimestamp);
        break;
      default:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
    }
    return cmp * dir;
  });
  return out;
}

function nonAdminVeleroChildPhase(o: NonAdminStatusObject): string {
  return (
    o.status?.veleroBackup?.status?.phase ??
    o.status?.veleroRestore?.status?.phase ??
    o.status?.veleroBackupStorageLocation?.status?.phase ??
    ''
  );
}

function sortNonAdminFiveColumn(items: NonAdminStatusObject[], sortBy: ISortBy): NonAdminStatusObject[] {
  const idx = sortBy.index ?? 0;
  const dir = sortBy.direction === 'desc' ? -1 : 1;
  const out = [...items];
  out.sort((a, b) => {
    let cmp = 0;
    switch (idx) {
      case 0:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 1:
        cmp = (a.metadata.namespace ?? '').localeCompare(b.metadata.namespace ?? '', undefined, {
          sensitivity: 'base',
        });
        break;
      case 2:
        cmp = (a.status?.phase ?? '').localeCompare(b.status?.phase ?? '', undefined, { sensitivity: 'base' });
        break;
      case 3:
        cmp = nonAdminVeleroChildPhase(a).localeCompare(nonAdminVeleroChildPhase(b), undefined, {
          sensitivity: 'base',
        });
        break;
      case 4:
        cmp =
          parseCreationTimestamp(a.metadata.creationTimestamp) - parseCreationTimestamp(b.metadata.creationTimestamp);
        break;
      default:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
    }
    return cmp * dir;
  });
  return out;
}

/** NonAdminDownloadRequest table: Name, Target kind, Target resource, Request phase, Velero phase, URL, Expires */
function sortNonAdminDownloadRequestColumn(items: NonAdminDownloadRequestObject[], sortBy: ISortBy): NonAdminDownloadRequestObject[] {
  const idx = sortBy.index ?? 0;
  const dir = sortBy.direction === 'desc' ? -1 : 1;
  const out = [...items];
  out.sort((a, b) => {
    let cmp = 0;
    const urlA = a.status?.velero?.status?.downloadURL ?? '';
    const urlB = b.status?.velero?.status?.downloadURL ?? '';
    switch (idx) {
      case 0:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 1:
        cmp = (a.spec?.target?.kind ?? '').localeCompare(b.spec?.target?.kind ?? '', undefined, { sensitivity: 'base' });
        break;
      case 2:
        cmp = (a.spec?.target?.name ?? '').localeCompare(b.spec?.target?.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 3:
        cmp = (a.status?.phase ?? '').localeCompare(b.status?.phase ?? '', undefined, { sensitivity: 'base' });
        break;
      case 4:
        cmp = (a.status?.velero?.status?.phase ?? '').localeCompare(b.status?.velero?.status?.phase ?? '', undefined, {
          sensitivity: 'base',
        });
        break;
      case 5:
        cmp = urlA.localeCompare(urlB, undefined, { sensitivity: 'base' });
        break;
      case 6:
        cmp =
          parseCreationTimestamp(a.status?.velero?.status?.expiration ?? undefined) -
          parseCreationTimestamp(b.status?.velero?.status?.expiration ?? undefined);
        break;
      default:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
    }
    return cmp * dir;
  });
  return out;
}

/** Velero DownloadRequest: Name, Namespace, Target kind, Target name, Phase, URL, Expires */
function sortVeleroDownloadRequestColumn(items: VeleroDownloadRequestObject[], sortBy: ISortBy): VeleroDownloadRequestObject[] {
  const idx = sortBy.index ?? 0;
  const dir = sortBy.direction === 'desc' ? -1 : 1;
  const out = [...items];
  out.sort((a, b) => {
    let cmp = 0;
    const urlA = a.status?.downloadURL ?? '';
    const urlB = b.status?.downloadURL ?? '';
    switch (idx) {
      case 0:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 1:
        cmp = (a.metadata.namespace ?? '').localeCompare(b.metadata.namespace ?? '', undefined, {
          sensitivity: 'base',
        });
        break;
      case 2:
        cmp = (a.spec?.target?.kind ?? '').localeCompare(b.spec?.target?.kind ?? '', undefined, { sensitivity: 'base' });
        break;
      case 3:
        cmp = (a.spec?.target?.name ?? '').localeCompare(b.spec?.target?.name ?? '', undefined, { sensitivity: 'base' });
        break;
      case 4:
        cmp = (a.status?.phase ?? '').localeCompare(b.status?.phase ?? '', undefined, { sensitivity: 'base' });
        break;
      case 5:
        cmp = urlA.localeCompare(urlB, undefined, { sensitivity: 'base' });
        break;
      case 6:
        cmp =
          parseCreationTimestamp(a.status?.expiration ?? undefined) -
          parseCreationTimestamp(b.status?.expiration ?? undefined);
        break;
      default:
        cmp = (a.metadata.name ?? '').localeCompare(b.metadata.name ?? '', undefined, { sensitivity: 'base' });
    }
    return cmp * dir;
  });
  return out;
}

function nadrTargetTranslationKey(kind: NonAdminDownloadTargetKind): string {
  return `nadrTarget_${kind}`;
}

function nadrTargetKindLabel(kind: string | undefined, t: (k: string) => string): string {
  if (!kind) {
    return '—';
  }
  const key = nadrTargetTranslationKey(kind as NonAdminDownloadTargetKind);
  const translated = t(key);
  return translated === key ? kind : translated;
}

type NonAdminDownloadRequestDropdownProps = {
  variant: 'backup' | 'restore';
  row: NonAdminStatusObject;
  namespace: string;
  canCreate: boolean;
  model?: K8sModel;
  modelLoaded: boolean;
  onCreated: () => void;
  onError: (message: string) => void;
};

const NonAdminDownloadRequestDropdown: React.FC<NonAdminDownloadRequestDropdownProps> = ({
  variant,
  row,
  namespace,
  canCreate,
  model,
  modelLoaded,
  onCreated,
  onError,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [isOpen, setIsOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  /**
   * NADR `spec.target.name` must be the **self-service** resource name (`NonAdminBackup` / `NonAdminRestore`
   * `metadata.name`), e.g. `example` — not the Velero `Backup` object name in the OADP namespace
   * (`test-example-<uid>`). The non-admin controller resolves the Velero object from that.
   */
  const targetName = row.metadata?.name?.trim() || undefined;
  const kinds = variant === 'backup' ? NON_ADMIN_BACKUP_DOWNLOAD_KINDS : NON_ADMIN_RESTORE_DOWNLOAD_KINDS;

  const disabledReason = !targetName
    ? t('nadrNoTargetNameHint')
    : !modelLoaded
      ? t('nadrModelLoading')
      : !model
        ? t('nadrModelMissing')
        : !canCreate
          ? t('nadrNoCreatePermission')
          : undefined;

  const isDisabled = Boolean(disabledReason) || submitting;

  const createRequest = async (kind: NonAdminDownloadTargetKind) => {
    if (!model || !targetName || !canCreate) {
      return;
    }
    setSubmitting(true);
    setIsOpen(false);
    try {
      await k8sCreate({
        model,
        data: {
          apiVersion: `${OADP_GROUP}/${OADP_VERSION}`,
          kind: 'NonAdminDownloadRequest',
          metadata: {
            generateName: 'download-',
            namespace,
          },
          spec: {
            target: {
              kind,
              name: targetName,
            },
          },
        },
        ns: namespace,
      });
      onCreated();
    } catch (e) {
      onError(k8sClientErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dropdown
      isOpen={isOpen}
      onOpenChange={(open) => setIsOpen(open)}
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          size="sm"
          variant="secondary"
          onClick={() => setIsOpen((o) => !o)}
          isExpanded={isOpen}
          isDisabled={isDisabled}
          aria-label={t('nadrRequestDownload')}
          title={isDisabled && disabledReason ? disabledReason : undefined}
        >
          {submitting ? t('nadrCreating') : t('nadrRequestDownload')}
        </MenuToggle>
      )}
    >
      <DropdownList>
        {kinds.map((kind) => (
          <DropdownItem key={kind} onClick={() => void createRequest(kind)}>
            {t(nadrTargetTranslationKey(kind))}
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  );
};

type VeleroDownloadRequestDropdownProps = {
  variant: 'backup' | 'restore';
  row: VeleroStatusObject;
  canCreate: boolean;
  model?: K8sModel;
  modelLoaded: boolean;
  onCreated: () => void;
  onError: (message: string) => void;
};

/** Cluster-operator path: create `velero.io/v1` DownloadRequest with `spec.target.name` = Velero Backup/Restore name. */
const VeleroDownloadRequestDropdown: React.FC<VeleroDownloadRequestDropdownProps> = ({
  variant,
  row,
  canCreate,
  model,
  modelLoaded,
  onCreated,
  onError,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [isOpen, setIsOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);

  const ns = row.metadata?.namespace?.trim() || undefined;
  const targetName = row.metadata?.name?.trim() || undefined;
  const kinds = variant === 'backup' ? NON_ADMIN_BACKUP_DOWNLOAD_KINDS : NON_ADMIN_RESTORE_DOWNLOAD_KINDS;

  const disabledReason = !targetName || !ns
    ? t('veleroDrRowIncomplete')
    : !modelLoaded
      ? t('nadrModelLoading')
      : !model
        ? t('veleroDrModelMissing')
        : !canCreate
          ? t('veleroDrNoCreatePermission')
          : undefined;

  const isDisabled = Boolean(disabledReason) || submitting;

  const createRequest = async (kind: NonAdminDownloadTargetKind) => {
    if (!model || !targetName || !ns || !canCreate) {
      return;
    }
    setSubmitting(true);
    setIsOpen(false);
    try {
      await k8sCreate({
        model,
        data: {
          apiVersion: `${VELERO_GROUP}/${VELERO_VERSION}`,
          kind: 'DownloadRequest',
          metadata: {
            generateName: 'download-',
            namespace: ns,
          },
          spec: {
            target: {
              kind,
              name: targetName,
            },
          },
        },
        ns,
      });
      onCreated();
    } catch (e) {
      onError(k8sClientErrorMessage(e));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dropdown
      isOpen={isOpen}
      onOpenChange={(open) => setIsOpen(open)}
      toggle={(toggleRef: React.Ref<MenuToggleElement>) => (
        <MenuToggle
          ref={toggleRef}
          size="sm"
          variant="secondary"
          onClick={() => setIsOpen((o) => !o)}
          isExpanded={isOpen}
          isDisabled={isDisabled}
          aria-label={t('nadrRequestDownload')}
          title={isDisabled && disabledReason ? disabledReason : undefined}
        >
          {submitting ? t('nadrCreating') : t('nadrRequestDownload')}
        </MenuToggle>
      )}
    >
      <DropdownList>
        {kinds.map((kind) => (
          <DropdownItem key={kind} onClick={() => void createRequest(kind)}>
            {t(nadrTargetTranslationKey(kind))}
          </DropdownItem>
        ))}
      </DropdownList>
    </Dropdown>
  );
};

function outcomeFilterLabel(bucket: OutcomeBucket, t: (k: string) => string): string {
  switch (bucket) {
    case 'ok':
      return t('Completed');
    case 'fail':
      return t('Failed');
    case 'active':
      return t('In progress');
    case 'unknown':
      return t('Unknown');
    default:
      return t('Unknown');
  }
}

type VeleroListPaginationProps = {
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

type VeleroListToolbarProps = {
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

/** Console-style list toolbar (PatternFly Toolbar). See SDK `ListPageFilter` / `useListPageFilter` for the built-in console variant. */
const VeleroListToolbar: React.FC<VeleroListToolbarProps> = ({
  uniqueId,
  nameQuery,
  onNameQueryChange,
  showOutcomeFilter = false,
  outcomeFilter = null,
  onOutcomeFilterChange = () => undefined,
  pagination,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [outcomeOpen, setOutcomeOpen] = React.useState(false);

  const outcomeChipLabels =
    outcomeFilter === null ? [] : [outcomeFilterLabel(outcomeFilter, t)];

  const clearOutcome = React.useCallback(() => onOutcomeFilterChange(null), [onOutcomeFilterChange]);

  const outcomeSelectToggle = (toggleRef: React.Ref<MenuToggleElement>) => (
    <MenuToggle
      ref={toggleRef}
      onClick={() => setOutcomeOpen((o) => !o)}
      isExpanded={outcomeOpen}
      style={{ minWidth: '12rem', maxWidth: '20rem' } as React.CSSProperties}
    >
      {outcomeFilter === null ? t('Filter by status') : outcomeFilterLabel(outcomeFilter, t)}
    </MenuToggle>
  );

  const onOutcomeSelect = (
    _event: React.MouseEvent<Element, MouseEvent> | undefined,
    value: string | number | undefined,
  ) => {
    setOutcomeOpen(false);
    if (value === 'all' || value === undefined) {
      onOutcomeFilterChange(null);
      return;
    }
    onOutcomeFilterChange(value as OutcomeBucket);
  };

  const filterGroup =
    showOutcomeFilter ? (
      <ToolbarGroup variant="filter-group">
        <ToolbarFilter
          categoryName={t('Status')}
          labels={outcomeChipLabels}
          deleteLabel={() => clearOutcome()}
          deleteLabelGroup={() => clearOutcome()}
        >
          <Select
            id={`oadp-outcome-select-${uniqueId}`}
            isOpen={outcomeOpen}
            selected={outcomeFilter ?? 'all'}
            onSelect={onOutcomeSelect}
            onOpenChange={setOutcomeOpen}
            toggle={outcomeSelectToggle}
            shouldFocusToggleOnSelect
            aria-label={t('Filter by status')}
          >
            <SelectList>
              <SelectOption value="all">{t('All outcomes')}</SelectOption>
              <SelectOption value="ok">{t('Completed')}</SelectOption>
              <SelectOption value="fail">{t('Failed')}</SelectOption>
              <SelectOption value="active">{t('In progress')}</SelectOption>
              <SelectOption value="unknown">{t('Unknown')}</SelectOption>
            </SelectList>
          </Select>
        </ToolbarFilter>
      </ToolbarGroup>
    ) : null;

  return (
    <Toolbar
      id={`oadp-list-toolbar-${uniqueId}`}
      className="oadp-console-plugin__list-toolbar pf-m-toggle-group-container"
      collapseListedFiltersBreakpoint="xl"
      clearAllFilters={
        showOutcomeFilter
          ? () => {
              onNameQueryChange('');
              clearOutcome();
            }
          : () => onNameQueryChange('')
      }
    >
      <ToolbarContent className="oadp-console-plugin__list-toolbar-content">
        <ToolbarToggleGroup toggleIcon={<FilterIcon />} breakpoint="xl">
          <ToolbarItem className="oadp-console-plugin__toolbar-search">
            <SearchInput
              placeholder={t('Search by name')}
              value={nameQuery}
              onChange={(_e, v) => onNameQueryChange(v)}
              onClear={() => onNameQueryChange('')}
              aria-label={t('Search by name')}
            />
          </ToolbarItem>
          {filterGroup}
        </ToolbarToggleGroup>
        {pagination ? (
          <ToolbarItem variant="pagination" align={{ default: 'alignEnd' }}>
            <Pagination
              itemCount={pagination.itemCount}
              page={pagination.page}
              perPage={pagination.perPage}
              onSetPage={pagination.onSetPage}
              onPerPageSelect={pagination.onPerPageSelect}
              widgetId={`oadp-pag-${uniqueId}`}
              ouiaId={`OadpPagination-${uniqueId}`}
              isCompact
              titles={{
                items: t('items'),
                page: '',
                pages: '',
                itemsPerPage: t('Items per page'),
                perPageSuffix: t('per page'),
                toFirstPageAriaLabel: t('Go to first page'),
                toPreviousPageAriaLabel: t('Go to previous page'),
                toNextPageAriaLabel: t('Go to next page'),
                toLastPageAriaLabel: t('Go to last page'),
                optionsToggleAriaLabel: t('Items per page'),
                currPageAriaLabel: t('Current page'),
                paginationAriaLabel: t('Pagination'),
                ofWord: t('of'),
              }}
            />
          </ToolbarItem>
        ) : null}
      </ToolbarContent>
    </Toolbar>
  );
};

type TimelineRangeId = '1h' | '6h' | '24h' | '3d' | '7d' | '14d';

const TIMELINE_RANGE_ORDER: TimelineRangeId[] = ['1h', '6h', '24h', '3d', '7d', '14d'];

const TIMELINE_MS: Record<TimelineRangeId, number> = {
  '1h': 60 * 60 * 1000,
  '6h': 6 * 60 * 60 * 1000,
  '24h': 24 * 60 * 60 * 1000,
  '3d': 3 * 24 * 60 * 60 * 1000,
  '7d': 7 * 24 * 60 * 60 * 1000,
  '14d': 14 * 24 * 60 * 60 * 1000,
};

/** Bucket count for the activity line chart (more buckets → smoother lines on long ranges). CVD-safe line colors match donuts. */
function timelineHistogramBuckets(rangeId: TimelineRangeId): number {
  switch (rangeId) {
    case '1h':
    case '6h':
    case '24h':
    case '3d':
      return 12;
    case '7d':
      return 14;
    case '14d':
      return 14;
    default:
      return 12;
  }
}

const TIMELINE_LINE_BACKUP = '#0072B2';
const TIMELINE_LINE_RESTORE = '#D55E00';
const TIMELINE_LINE_FAILED_BACKUP = '#CC79A7';
const TIMELINE_LINE_FAILED_RESTORE = '#E69F00';

function buildHistogram(
  items: VeleroStatusObject[],
  windowStart: number,
  windowEnd: number,
  numBuckets: number,
  predicate?: (it: VeleroStatusObject) => boolean,
): number[] {
  const span = windowEnd - windowStart;
  const bw = span / numBuckets;
  const arr = new Array(numBuckets).fill(0);
  for (const it of items) {
    if (predicate && !predicate(it)) {
      continue;
    }
    const t = getEventTimeForTimeline(it);
    if (t === null || t < windowStart || t > windowEnd) {
      continue;
    }
    let i = Math.floor((t - windowStart) / bw);
    if (i >= numBuckets) {
      i = numBuckets - 1;
    }
    if (i < 0) {
      i = 0;
    }
    arr[i] += 1;
  }
  return arr;
}

function polylinePoints(counts: number[], maxVal: number, chartW: number, chartH: number, pad: { l: number; r: number; t: number; b: number }): string {
  const iw = chartW - pad.l - pad.r;
  const ih = chartH - pad.t - pad.b;
  const n = counts.length;
  if (n === 0) {
    return '';
  }
  const denom = maxVal > 0 ? maxVal : 1;
  if (n === 1) {
    const y = pad.t + ih * (1 - counts[0] / denom);
    return `${pad.l},${y} ${pad.l + iw},${y}`;
  }
  return counts
    .map((c, i) => {
      const x = pad.l + (i / (n - 1)) * iw;
      const y = pad.t + ih * (1 - c / denom);
      return `${x},${y}`;
    })
    .join(' ');
}

const CHART_DIM = { w: 640, h: 232, pad: { l: 44, r: 20, t: 20, b: 44 } };

function formatTimelineTick(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

type TimelineSeriesVisibility = {
  backup: boolean;
  restore: boolean;
  failedBackup: boolean;
  failedRestore: boolean;
};

function sumHistogramCounts(counts: number[]): number {
  return counts.reduce((a, b) => a + b, 0);
}

type ActivityLineChartProps = {
  backupCounts: number[];
  restoreCounts: number[];
  failedBackupCounts: number[];
  failedRestoreCounts: number[];
  windowStart: number;
  windowEnd: number;
  seriesVisibility: TimelineSeriesVisibility;
};

const ActivityLineChart: React.FC<ActivityLineChartProps> = ({
  backupCounts,
  restoreCounts,
  failedBackupCounts,
  failedRestoreCounts,
  windowStart,
  windowEnd,
  seriesVisibility,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const { w, h, pad } = CHART_DIM;
  const iw = w - pad.l - pad.r;
  const ih = h - pad.t - pad.b;
  const { backup: showB, restore: showR, failedBackup: showFB, failedRestore: showFR } = seriesVisibility;

  const visiblePeak = Math.max(
    showB ? Math.max(0, ...backupCounts) : 0,
    showR ? Math.max(0, ...restoreCounts) : 0,
    showFB ? Math.max(0, ...failedBackupCounts) : 0,
    showFR ? Math.max(0, ...failedRestoreCounts) : 0,
  );
  const maxVal = Math.max(1, visiblePeak);

  const backupPts = polylinePoints(backupCounts, maxVal, w, h, pad);
  const restorePts = polylinePoints(restoreCounts, maxVal, w, h, pad);
  const failedBackupPts = polylinePoints(failedBackupCounts, maxVal, w, h, pad);
  const failedRestorePts = polylinePoints(failedRestoreCounts, maxVal, w, h, pad);
  const yTicks = Array.from(new Set([0, Math.ceil(maxVal / 2), maxVal])).sort((a, b) => a - b);
  const gridYs = yTicks.map((yv) => {
    const yy = pad.t + ih * (1 - yv / maxVal);
    return yy;
  });

  const summaryParts: string[] = [];
  if (showB) {
    summaryParts.push(`${t('Backups')}: ${sumHistogramCounts(backupCounts)}`);
  }
  if (showR) {
    summaryParts.push(`${t('Restores')}: ${sumHistogramCounts(restoreCounts)}`);
  }
  if (showFB) {
    summaryParts.push(`${t('Failed backups')}: ${sumHistogramCounts(failedBackupCounts)}`);
  }
  if (showFR) {
    summaryParts.push(`${t('Failed restores')}: ${sumHistogramCounts(failedRestoreCounts)}`);
  }
  const summary = [...summaryParts, t('in window')].join(', ');

  return (
    <div className="oadp-console-plugin__line-chart-wrap">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="oadp-console-plugin__line-chart-svg"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={summaryParts.length > 0 ? summary : `${t('Show series')}. ${t('Select at least one series to display the chart.')}`}
      >
        <defs>
          <linearGradient id="oadp-chart-grid-fade" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--pf-v5-global--BorderColor--100)" stopOpacity={0.35} />
            <stop offset="100%" stopColor="var(--pf-v5-global--BorderColor--100)" stopOpacity={0.08} />
          </linearGradient>
        </defs>
        <line
          x1={pad.l}
          y1={pad.t + ih}
          x2={pad.l + iw}
          y2={pad.t + ih}
          stroke="var(--pf-v5-global--BorderColor--200)"
          strokeWidth={1}
        />
        {gridYs.map((yy, i) => (
          <line
            key={`g-${i}`}
            x1={pad.l}
            y1={yy}
            x2={pad.l + iw}
            y2={yy}
            stroke="url(#oadp-chart-grid-fade)"
            strokeWidth={1}
          />
        ))}
        {showB ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_BACKUP}
            strokeWidth={2.75}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={backupPts}
          />
        ) : null}
        {showR ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_RESTORE}
            strokeWidth={2.75}
            strokeLinejoin="round"
            strokeLinecap="round"
            points={restorePts}
          />
        ) : null}
        {showFB ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_FAILED_BACKUP}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="6 4"
            points={failedBackupPts}
          />
        ) : null}
        {showFR ? (
          <polyline
            fill="none"
            stroke={TIMELINE_LINE_FAILED_RESTORE}
            strokeWidth={2.25}
            strokeLinejoin="round"
            strokeLinecap="round"
            strokeDasharray="4 3"
            points={failedRestorePts}
          />
        ) : null}
        {yTicks.map((yv, i) => {
          const yy = pad.t + ih * (1 - yv / maxVal);
          return (
            <text key={`yt-${i}`} x={pad.l - 8} y={yy + 4} textAnchor="end" className="oadp-console-plugin__line-chart__tick" fontSize={11}>
              {yv}
            </text>
          );
        })}
        <text x={pad.l} y={h - 12} className="oadp-console-plugin__line-chart__tick" fontSize={11}>
          {formatTimelineTick(windowStart)}
        </text>
        <text x={pad.l + iw / 2} y={h - 12} textAnchor="middle" className="oadp-console-plugin__line-chart__tick" fontSize={11}>
          {formatTimelineTick(windowStart + (windowEnd - windowStart) / 2)}
        </text>
        <text x={pad.l + iw} y={h - 12} textAnchor="end" className="oadp-console-plugin__line-chart__tick" fontSize={11}>
          {t('Now')}
        </text>
      </svg>
      <Flex
        gap={{ default: 'gapMd' }}
        className="oadp-console-plugin__line-chart-legend"
        justifyContent={{ default: 'justifyContentCenter' }}
        flexWrap={{ default: 'wrap' }}
      >
        {showB ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_BACKUP }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Backups')}</span>
          </Flex>
        ) : null}
        {showR ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_RESTORE }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Restores')}</span>
          </Flex>
        ) : null}
        {showFB ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_FAILED_BACKUP }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Failed backups')}</span>
          </Flex>
        ) : null}
        {showFR ? (
          <Flex gap={{ default: 'gapSm' }} alignItems={{ default: 'alignItemsCenter' }}>
            <span className="oadp-console-plugin__line-chart-legend-swatch" style={{ background: TIMELINE_LINE_FAILED_RESTORE }} />
            <span className="oadp-console-plugin__line-chart-legend-label">{t('Failed restores')}</span>
          </Flex>
        ) : null}
      </Flex>
    </div>
  );
};

type BackupRestoreTimelineProps = {
  backups: VeleroStatusObject[];
  restores: VeleroStatusObject[];
  loading: boolean;
  rangeId: TimelineRangeId;
  onRangeChange: (id: TimelineRangeId) => void;
};

const TIMELINE_SERIES_DEFAULT: TimelineSeriesVisibility = {
  backup: true,
  restore: true,
  failedBackup: true,
  failedRestore: true,
};

const BackupRestoreTimeline: React.FC<BackupRestoreTimelineProps> = ({
  backups,
  restores,
  loading,
  rangeId,
  onRangeChange,
}) => {
  const { t } = useTranslation('plugin__oadp-console-plugin');
  const [seriesVisibility, setSeriesVisibility] = React.useState<TimelineSeriesVisibility>(TIMELINE_SERIES_DEFAULT);

  const { windowStart, windowEnd, backupCounts, restoreCounts, failedBackupCounts, failedRestoreCounts } =
    React.useMemo(() => {
      const windowMs = TIMELINE_MS[rangeId];
      const end = Date.now();
      const start = end - windowMs;
      const nb = timelineHistogramBuckets(rangeId);
      const failPred = (it: VeleroStatusObject) => outcomeBucket(it.status?.phase) === 'fail';
      return {
        windowStart: start,
        windowEnd: end,
        backupCounts: buildHistogram(backups, start, end, nb),
        restoreCounts: buildHistogram(restores, start, end, nb),
        failedBackupCounts: buildHistogram(backups, start, end, nb, failPred),
        failedRestoreCounts: buildHistogram(restores, start, end, nb, failPred),
      };
    }, [backups, restores, rangeId]);

  const eventsInWindow =
    backupCounts.reduce((a, b) => a + b, 0) + restoreCounts.reduce((a, b) => a + b, 0);

  const anySeriesSelected =
    seriesVisibility.backup ||
    seriesVisibility.restore ||
    seriesVisibility.failedBackup ||
    seriesVisibility.failedRestore;

  const setSeries = React.useCallback(
    (key: keyof TimelineSeriesVisibility, checked: boolean) => {
      setSeriesVisibility((prev) => ({ ...prev, [key]: checked }));
    },
    [],
  );

  return (
    <div className="oadp-console-plugin__timeline-wrap oadp-console-plugin__chart-card">
      <div className="oadp-console-plugin__chart-card__header oadp-console-plugin__timeline-header">
        <div className="oadp-console-plugin__timeline-heading">
          <Title headingLevel="h4" className="oadp-console-plugin__box-heading">
            {t('Backup and restore timeline')}
          </Title>
          <p className="oadp-console-plugin__timeline-subtitle">{t('Events per interval')}</p>
          <div className="oadp-console-plugin__timeline-series-filters" role="group" aria-label={t('Show series')}>
            <Flex flexWrap={{ default: 'wrap' }} gap={{ default: 'gapMd' }} alignItems={{ default: 'alignItemsCenter' }}>
              <span className="oadp-console-plugin__timeline-series-label">{t('Show series')}</span>
              <Checkbox
                id="oadp-tl-series-backup"
                label={t('Backups')}
                isChecked={seriesVisibility.backup}
                onChange={(_e, checked) => setSeries('backup', checked)}
              />
              <Checkbox
                id="oadp-tl-series-restore"
                label={t('Restores')}
                isChecked={seriesVisibility.restore}
                onChange={(_e, checked) => setSeries('restore', checked)}
              />
              <Checkbox
                id="oadp-tl-series-failed-backup"
                label={t('Failed backups')}
                isChecked={seriesVisibility.failedBackup}
                onChange={(_e, checked) => setSeries('failedBackup', checked)}
              />
              <Checkbox
                id="oadp-tl-series-failed-restore"
                label={t('Failed restores')}
                isChecked={seriesVisibility.failedRestore}
                onChange={(_e, checked) => setSeries('failedRestore', checked)}
              />
            </Flex>
          </div>
        </div>
        <FormGroup label={t('Time range')} fieldId="oadp-timeline-range" className="oadp-console-plugin__timeline-range-group">
          <FormSelect
            id="oadp-timeline-range"
            value={rangeId}
            onChange={(_, v) => onRangeChange(v as TimelineRangeId)}
            aria-label={t('Time range')}
          >
            {TIMELINE_RANGE_ORDER.map((id) => (
              <FormSelectOption key={id} value={id} label={t(id)} />
            ))}
          </FormSelect>
        </FormGroup>
      </div>
      <div className="oadp-console-plugin__chart-card__body">
        {loading ? (
          <Spinner size="md" />
        ) : (
          <>
            <ActivityLineChart
              backupCounts={backupCounts}
              restoreCounts={restoreCounts}
              failedBackupCounts={failedBackupCounts}
              failedRestoreCounts={failedRestoreCounts}
              windowStart={windowStart}
              windowEnd={windowEnd}
              seriesVisibility={seriesVisibility}
            />
            {eventsInWindow === 0 ? (
              <Alert variant="info" isInline title={t('No backups or restores in this time range.')} className="pf-v5-u-mt-md" />
            ) : null}
            {eventsInWindow > 0 && !anySeriesSelected ? (
              <Alert variant="warning" isInline title={t('Select at least one series to display the chart.')} className="pf-v5-u-mt-md" />
            ) : null}
          </>
        )}
      </div>
    </div>
  );
};

/** Tab keys synced to `?tab=` so browser back/forward moves between tabs on `/oadp`. */
const OADP_TAB_KEYS = [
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
type OadpTabKey = (typeof OADP_TAB_KEYS)[number];

function tabKeyFromSearch(search: string): OadpTabKey {
  const raw = new URLSearchParams(search).get('tab');
  if (raw && (OADP_TAB_KEYS as readonly string[]).includes(raw)) {
    return raw as OadpTabKey;
  }
  return 'overview';
}

/** Omit namespace when “All projects” so SSAR reflects cluster-wide RBAC (e.g. cluster-admin). */
function rbacNamespaceForReview(activeNamespace: string | undefined): string | undefined {
  if (!activeNamespace || isAllNamespacesKey(activeNamespace)) {
    return undefined;
  }
  return activeNamespace;
}

function loadErrorLooksForbidden(err: unknown): boolean {
  const s = String(err ?? '');
  return /\b403\b/i.test(s) || /\bforbidden\b/i.test(s);
}

/** Effective list permission: SSAR allowed and list watch did not return a forbidden error. */
function gateListByWatch(ssarAllowed: boolean, loadError: unknown): boolean {
  if (!ssarAllowed) {
    return false;
  }
  if (loadError && loadErrorLooksForbidden(loadError)) {
    return false;
  }
  return true;
}

function useOadpRbac(activeNamespace: string | undefined) {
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

function nonAdminFailCount(
  items: NonAdminStatusObject[],
  getPhase: (o: NonAdminStatusObject) => string | undefined,
): number {
  return items.filter((i) => outcomeBucket(getPhase(i)) === 'fail').length;
}

const OadpOverviewPage: React.FC = () => {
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

  const tabErrorsSection = veleroLoadError ? (
    <PageSection>
      <Alert variant="warning" title={t('Could not load Velero resources. Is OADP installed?')} isInline>
        {String(veleroLoadError)}
      </Alert>
    </PageSection>
  ) : null;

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

  const veleroKpiRow = hasAnyVeleroKpiTile ? (
    <div className="oadp-console-plugin__summary">
      {showVeleroBackupsUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => {
            setBackupOutcomeFilter(null);
            pushOadpTab('backups');
          }}
          aria-label={`${t('Total backups')}: ${t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {t('Total backups')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {loading ? <Spinner size="sm" /> : backups.length}
            </Title>
            {!loading && failedBackups > 0 ? (
              <span className="oadp-console-plugin__kpi-meta">
                {failedBackups} {t('Failed').toLowerCase()} / {t('Other').toLowerCase()}
              </span>
            ) : null}
          </CardBody>
        </Card>
      ) : null}
      {showVeleroRestoresUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => {
            setRestoreOutcomeFilter(null);
            pushOadpTab('restores');
          }}
          aria-label={`${t('Total restores')}: ${t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {t('Total restores')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {loading ? <Spinner size="sm" /> : restores.length}
            </Title>
          </CardBody>
        </Card>
      ) : null}
      {showVeleroSchedulesUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => pushOadpTab('schedules')}
          aria-label={`${t('Active schedules')}: ${t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {t('Active schedules')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {loading ? <Spinner size="sm" /> : schedules.length}
            </Title>
          </CardBody>
        </Card>
      ) : null}
      {showVeleroBslUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => pushOadpTab('bsl')}
          aria-label={`${t('BackupStorageLocations')}: ${t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {t('BackupStorageLocations')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {loading ? <Spinner size="sm" /> : bslList.length}
            </Title>
          </CardBody>
        </Card>
      ) : null}
      {showVeleroVslUi ? (
        <Card
          className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
          isCompact
          isClickable
          onClick={() => pushOadpTab('vsl')}
          aria-label={`${t('Volume snapshot locations')}: ${t('Click for details')}`}
        >
          <CardBody className="oadp-console-plugin__kpi-body">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
              {t('Volume snapshot locations')}
            </Title>
            <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
              {loading ? <Spinner size="sm" /> : vslList.length}
            </Title>
          </CardBody>
        </Card>
        ) : null}
    </div>
  ) : null;

  const veleroChartsBlock =
    showVeleroBackupsUi || showVeleroRestoresUi ? (
      <div className="oadp-console-plugin__charts">
        <div className="oadp-console-plugin__chart-card">
          <div className="oadp-console-plugin__chart-card__header">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading">
              {t('Outcome distribution')}
            </Title>
          </div>
          <div className="oadp-console-plugin__chart-card__body">
            <div className="oadp-console-plugin__charts-row">
              {showVeleroBackupsUi ? (
                <PhaseDonut
                  title={t('Backup outcomes')}
                  counts={backupOutcomes}
                  loading={loading}
                  selectedBucket={null}
                  onOutcomeSelect={selectBackupOutcome}
                />
              ) : null}
              {showVeleroRestoresUi ? (
                <PhaseDonut
                  title={t('Restore outcomes')}
                  counts={restoreOutcomes}
                  loading={loading}
                  selectedBucket={null}
                  onOutcomeSelect={selectRestoreOutcome}
                />
              ) : null}
            </div>
          </div>
        </div>
        <BackupRestoreTimeline
          backups={backups}
          restores={restores}
          loading={loading}
          rangeId={timelineRangeId}
          onRangeChange={setTimelineRangeId}
        />
      </div>
    ) : null;

  const selfServiceKpiRow =
    !allProjectsSelected && anyNonAdminListUi ? (
      <div className="oadp-console-plugin__summary pf-v5-u-mb-md">
        {canListNonAdminBackupUi ? (
          <Card
            className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
            isCompact
            isClickable
            onClick={() => pushOadpTab('nonadmin-backups')}
            aria-label={`${t('selfServiceBackupsTab')}: ${t('Click for details')}`}
          >
            <CardBody className="oadp-console-plugin__kpi-body">
              <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
                {t('selfServiceBackupsTab')}
              </Title>
              <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
                {selfServiceOverviewLoading ? <Spinner size="sm" /> : nabList.length}
              </Title>
              {!selfServiceOverviewLoading && failedNabVelero > 0 ? (
                <span className="oadp-console-plugin__kpi-meta">
                  {failedNabVelero} {t('Failed').toLowerCase()} ({t('selfServiceVeleroPhase')})
                </span>
              ) : null}
            </CardBody>
          </Card>
        ) : null}
        {canListNonAdminRestoreUi ? (
          <Card
            className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
            isCompact
            isClickable
            onClick={() => pushOadpTab('nonadmin-restores')}
            aria-label={`${t('selfServiceRestoresTab')}: ${t('Click for details')}`}
          >
            <CardBody className="oadp-console-plugin__kpi-body">
              <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
                {t('selfServiceRestoresTab')}
              </Title>
              <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
                {selfServiceOverviewLoading ? <Spinner size="sm" /> : narList.length}
              </Title>
              {!selfServiceOverviewLoading && failedNarVelero > 0 ? (
                <span className="oadp-console-plugin__kpi-meta">
                  {failedNarVelero} {t('Failed').toLowerCase()} ({t('selfServiceVeleroPhase')})
                </span>
              ) : null}
            </CardBody>
          </Card>
        ) : null}
        {canListNonAdminBslUi ? (
          <Card
            className="oadp-console-plugin__summary-tile oadp-console-plugin__summary-tile--kpi"
            isCompact
            isClickable
            onClick={() => pushOadpTab('nonadmin-bsl')}
            aria-label={`${t('selfServiceBslTab')}: ${t('Click for details')}`}
          >
            <CardBody className="oadp-console-plugin__kpi-body">
              <Title headingLevel="h4" className="oadp-console-plugin__box-heading oadp-console-plugin__kpi-label">
                {t('selfServiceBslTab')}
              </Title>
              <Title headingLevel="h2" className="oadp-console-plugin__kpi-value">
                {selfServiceOverviewLoading ? <Spinner size="sm" /> : nabslList.length}
              </Title>
            </CardBody>
          </Card>
        ) : null}
      </div>
    ) : null;

  const selfServiceOutcomeCharts =
    !allProjectsSelected &&
    anyNonAdminListUi &&
    nabLoaded &&
    narLoaded &&
    !nabLoadError &&
    !narLoadError &&
    (nabList.length > 0 || narList.length > 0) ? (
      <div className="oadp-console-plugin__charts pf-v5-u-mb-lg">
        <div className="oadp-console-plugin__chart-card">
          <div className="oadp-console-plugin__chart-card__header">
            <Title headingLevel="h4" className="oadp-console-plugin__box-heading">
              {t('overviewSelfServiceOutcomeTitle')}
            </Title>
          </div>
          <div className="oadp-console-plugin__chart-card__body">
            <div className="oadp-console-plugin__charts-row">
              {canListNonAdminBackupUi && nabList.length > 0 ? (
                <PhaseDonut
                  title={t('overviewSelfServiceBackupOutcomes')}
                  counts={nabOutcomeCounts}
                  loading={selfServiceOverviewLoading}
                  selectedBucket={null}
                  onOutcomeSelect={selectSelfServiceBackupOutcome}
                />
              ) : null}
              {canListNonAdminRestoreUi && narList.length > 0 ? (
                <PhaseDonut
                  title={t('overviewSelfServiceRestoreOutcomes')}
                  counts={narOutcomeCounts}
                  loading={selfServiceOverviewLoading}
                  selectedBucket={null}
                  onOutcomeSelect={selectSelfServiceRestoreOutcome}
                />
              ) : null}
            </div>
          </div>
        </div>
      </div>
    ) : null;

  const veleroOverviewCollapsible =
    preferSelfServiceFirstOverview &&
    (showVeleroBackupsUi ||
      showVeleroRestoresUi ||
      showVeleroSchedulesUi ||
      showVeleroBslUi ||
      showVeleroVslUi ||
      showVeleroDownloadRequestsUi) ? (
      <ExpandableSection
        toggleText={t('overviewVeleroDirectToggle')}
        className="oadp-console-plugin__velero-direct-expandable pf-v5-u-mb-lg"
        isExpanded={effectiveVeleroOverviewExpanded}
        onToggle={(_e, expanded) => setVeleroOverviewExpanded(expanded)}
      >
        <p className="pf-v5-u-color-200 pf-v5-u-font-size-sm pf-v5-u-mb-md">{t('overviewVeleroDirectHint')}</p>
        {veleroKpiRow}
        {veleroChartsBlock}
      </ExpandableSection>
    ) : (
      <>
        {veleroKpiRow}
        {veleroChartsBlock}
      </>
    );

  /**
   * Overview self-service KPIs / donuts: project users only. Cluster operators (`create namespaces`) see Velero
   * overview + tabs; NonAdmin* lists remain on self-service tabs, not duplicated on Overview.
   */
  const showNonAdminOverviewSelfServiceSummary =
    !showVeleroOperatorUi && !allProjectsSelected && anyNonAdminListUi;

  const nonAdminSelfServiceOverviewSummary = showNonAdminOverviewSelfServiceSummary ? (
    <>
      <Title headingLevel="h3" className="oadp-console-plugin__overview-self-service-section-heading">
        {t('overviewSelfServiceSectionHeading')}
      </Title>
      {selfServiceKpiRow}
      {selfServiceOutcomeCharts}
    </>
  ) : null;

  const overviewSection = (
    <PageSection>
      <div className="oadp-console-plugin__overview-rbac-alerts">
        {!rbac.accessLoading && !anyVeleroTabVisibleUi && !anyNonAdminListUi && allProjectsSelected ? (
          <Alert variant="info" isInline title={t('rbacSelectProjectForListsTitle')} className="oadp-console-plugin__rbac-hint">
            {t('rbacSelectProjectForListsBody')}
          </Alert>
        ) : null}
        {!rbac.accessLoading && !rbac.canCreateNamespacesCluster && anyVeleroListUi ? (
          <Alert variant="info" isInline title={t('rbacVeleroAdminRequiresNsCreateTitle')} className="oadp-console-plugin__rbac-hint">
            {t('rbacVeleroAdminRequiresNsCreateBody')}
          </Alert>
        ) : null}
        {!rbac.accessLoading &&
        !anyVeleroTabVisibleUi &&
        anyNonAdminListUi &&
        !anyVeleroListUi ? (
          <Alert variant="info" isInline title={t('rbacVeleroHiddenTitle')} className="oadp-console-plugin__rbac-hint">
            {t('rbacVeleroHiddenBody')}
          </Alert>
        ) : null}
        {!rbac.accessLoading &&
        rbac.canCreateNamespacesCluster &&
        !allProjectsSelected &&
        anyVeleroListUi &&
        !anyVeleroTabVisibleUi &&
        !anyNonAdminListUi ? (
          <Alert variant="info" isInline title={t('rbacVeleroReaderTabsHiddenTitle')} className="oadp-console-plugin__rbac-hint">
            {t('rbacVeleroReaderTabsHiddenBody')}
          </Alert>
        ) : null}
        {!rbac.accessLoading && !anyVeleroListUi && !anyNonAdminListUi && !allProjectsSelected ? (
          <Alert variant="warning" isInline title={t('rbacNoListAccessTitle')} className="oadp-console-plugin__rbac-hint">
            {t('rbacNoListAccessBody')}
          </Alert>
        ) : null}
      </div>
      {preferSelfServiceFirstOverview ? (
        <>{veleroOverviewCollapsible}</>
      ) : (
        <>
          {veleroOverviewCollapsible}
          {nonAdminSelfServiceOverviewSummary}
        </>
      )}
    </PageSection>
  );

  const backupTable = (
    <>
      <VeleroListToolbar
        uniqueId="backups"
        nameQuery={backupNameQuery}
        onNameQueryChange={setBackupNameQuery}
        showOutcomeFilter
        outcomeFilter={backupOutcomeFilter}
        onOutcomeFilterChange={setBackupOutcomeFilter}
        pagination={{
          itemCount: sortedFilteredBackups.length,
          page: backupPageSafe,
          perPage: backupPerPage,
          onSetPage: (_e, p) => setBackupPage(p),
          onPerPageSelect: (_e, pp, p) => {
            setBackupPerPage(pp);
            setBackupPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={t('Backups')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: onSortBackups,
                }}
              >
                {t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: onSortBackups,
                }}
              >
                {t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: onSortBackups,
                }}
              >
                {t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: onSortBackups,
                }}
              >
                {t('Status')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: listSortBy.backups ?? DEFAULT_LIST_SORT,
                  onSort: onSortBackups,
                }}
              >
                {t('Created')}
              </Th>
              {showVeleroBackupDownloadActions ? <Th>{t('downloadActionsColumn')}</Th> : null}
            </Tr>
          </Thead>
          <Tbody>
            {backups.length === 0 ? (
              <Tr>
                <Td colSpan={veleroBackupTableColSpan}>{t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : filteredBackups.length === 0 ? (
              <Tr>
                <Td colSpan={veleroBackupTableColSpan}>{t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              pagedBackups.map((b) => (
                <Tr key={`${b.metadata?.namespace}/${b.metadata?.name}`}>
                  <Td dataLabel={t('Name')}>
                    <ResourceLink
                      name={b.metadata.name}
                      namespace={b.metadata.namespace}
                      groupVersionKind={backupGvk}
                    />
                  </Td>
                  <Td dataLabel={t('Namespace')}>{b.metadata.namespace}</Td>
                  <Td dataLabel={t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(b.metadata.annotations, OADP_ANN_BACKUP_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                      '—'}
                  </Td>
                  <Td dataLabel={t('Status')}>
                    <PhaseLabel phase={b.status?.phase} />
                  </Td>
                  <Td dataLabel={t('Created')}>
                    <CreatedTimestamp timestamp={b.metadata.creationTimestamp} />
                  </Td>
                  {showVeleroBackupDownloadActions ? (
                    <Td dataLabel={t('downloadActionsColumn')}>
                      <VeleroDownloadRequestDropdown
                        variant="backup"
                        row={b}
                        canCreate={rbac.canCreateVeleroDownloadRequest}
                        model={veleroDrModel}
                        modelLoaded={veleroDrModelReady}
                        onCreated={onVeleroDrCreated}
                        onError={onVeleroDrCreateError}
                      />
                    </Td>
                  ) : null}
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const restoreTable = (
    <>
      <VeleroListToolbar
        uniqueId="restores"
        nameQuery={restoreNameQuery}
        onNameQueryChange={setRestoreNameQuery}
        showOutcomeFilter
        outcomeFilter={restoreOutcomeFilter}
        onOutcomeFilterChange={setRestoreOutcomeFilter}
        pagination={{
          itemCount: sortedFilteredRestores.length,
          page: restorePageSafe,
          perPage: restorePerPage,
          onSetPage: (_e, p) => setRestorePage(p),
          onPerPageSelect: (_e, pp, p) => {
            setRestorePerPage(pp);
            setRestorePage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={t('Restores')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: onSortRestores,
                }}
              >
                {t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: onSortRestores,
                }}
              >
                {t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: onSortRestores,
                }}
              >
                {t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: onSortRestores,
                }}
              >
                {t('Status')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: listSortBy.restores ?? DEFAULT_LIST_SORT,
                  onSort: onSortRestores,
                }}
              >
                {t('Created')}
              </Th>
              {showVeleroRestoreDownloadActions ? <Th>{t('downloadActionsColumn')}</Th> : null}
            </Tr>
          </Thead>
          <Tbody>
            {restores.length === 0 ? (
              <Tr>
                <Td colSpan={veleroRestoreTableColSpan}>{t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : filteredRestores.length === 0 ? (
              <Tr>
                <Td colSpan={veleroRestoreTableColSpan}>{t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              pagedRestores.map((r) => (
                <Tr key={`${r.metadata?.namespace}/${r.metadata?.name}`}>
                  <Td dataLabel={t('Name')}>
                    <ResourceLink
                      name={r.metadata.name}
                      namespace={r.metadata.namespace}
                      groupVersionKind={restoreGvk}
                    />
                  </Td>
                  <Td dataLabel={t('Namespace')}>{r.metadata.namespace}</Td>
                  <Td dataLabel={t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(r.metadata.annotations, OADP_ANN_RESTORE_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                      '—'}
                  </Td>
                  <Td dataLabel={t('Status')}>
                    <PhaseLabel phase={r.status?.phase} />
                  </Td>
                  <Td dataLabel={t('Created')}>
                    <CreatedTimestamp timestamp={r.metadata.creationTimestamp} />
                  </Td>
                  {showVeleroRestoreDownloadActions ? (
                    <Td dataLabel={t('downloadActionsColumn')}>
                      <VeleroDownloadRequestDropdown
                        variant="restore"
                        row={r}
                        canCreate={rbac.canCreateVeleroDownloadRequest}
                        model={veleroDrModel}
                        modelLoaded={veleroDrModelReady}
                        onCreated={onVeleroDrCreated}
                        onError={onVeleroDrCreateError}
                      />
                    </Td>
                  ) : null}
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const scheduleTable = (
    <>
      <VeleroListToolbar
        uniqueId="schedules"
        nameQuery={scheduleNameQuery}
        onNameQueryChange={setScheduleNameQuery}
        pagination={{
          itemCount: sortedFilteredSchedules.length,
          page: schedulePageSafe,
          perPage: schedulePerPage,
          onSetPage: (_e, p) => setSchedulePage(p),
          onPerPageSelect: (_e, pp, p) => {
            setSchedulePerPage(pp);
            setSchedulePage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={t('Schedules')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: onSortSchedules,
                }}
              >
                {t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: onSortSchedules,
                }}
              >
                {t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: onSortSchedules,
                }}
              >
                {t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: onSortSchedules,
                }}
              >
                {t('Phase')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: listSortBy.schedules ?? DEFAULT_LIST_SORT,
                  onSort: onSortSchedules,
                }}
              >
                {t('Created')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {schedules.length === 0 ? (
              <Tr>
                <Td colSpan={veleroListColCount}>{t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : filteredSchedules.length === 0 ? (
              <Tr>
                <Td colSpan={veleroListColCount}>{t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              pagedSchedules.map((s) => (
                <Tr key={`${s.metadata?.namespace}/${s.metadata?.name}`}>
                  <Td dataLabel={t('Name')}>
                    <ResourceLink
                      name={s.metadata.name}
                      namespace={s.metadata.namespace}
                      groupVersionKind={scheduleGvk}
                    />
                  </Td>
                  <Td dataLabel={t('Namespace')}>{s.metadata.namespace}</Td>
                  <Td dataLabel={t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(s.metadata.annotations, OADP_ANN_SCHEDULE_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                      '—'}
                  </Td>
                  <Td dataLabel={t('Phase')}>
                    <PhaseLabel phase={s.status?.phase} />
                  </Td>
                  <Td dataLabel={t('Created')}>
                    <CreatedTimestamp timestamp={s.metadata.creationTimestamp} />
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const bslTable = (
    <>
      <VeleroListToolbar
        uniqueId="bsl"
        nameQuery={bslNameQuery}
        onNameQueryChange={setBslNameQuery}
        pagination={{
          itemCount: sortedFilteredBsl.length,
          page: bslPageSafe,
          perPage: bslPerPage,
          onSetPage: (_e, p) => setBslPage(p),
          onPerPageSelect: (_e, pp, p) => {
            setBslPerPage(pp);
            setBslPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={t('Backup storage locations')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortBsl,
                }}
              >
                {t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortBsl,
                }}
              >
                {t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortBsl,
                }}
              >
                {t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortBsl,
                }}
              >
                {t('Status')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortBsl,
                }}
              >
                {t('Storage provider')}
              </Th>
              <Th
                sort={{
                  columnIndex: 5,
                  sortBy: listSortBy.bsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortBsl,
                }}
              >
                {t('Created')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {bslList.length === 0 ? (
              <Tr>
                <Td colSpan={bslListColCount}>{t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : filteredBsl.length === 0 ? (
              <Tr>
                <Td colSpan={bslListColCount}>{t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              pagedBsl.map((loc) => {
                const provider = loc.spec?.provider ?? '—';
                return (
                  <Tr key={`${loc.metadata?.namespace}/${loc.metadata?.name}`}>
                    <Td dataLabel={t('Name')}>
                      <ResourceLink
                        name={loc.metadata.name}
                        namespace={loc.metadata.namespace}
                        groupVersionKind={bslGvk}
                      />
                    </Td>
                    <Td dataLabel={t('Namespace')}>{loc.metadata.namespace}</Td>
                    <Td dataLabel={t('oadpSelfServiceOriginNamespace')}>
                      {firstAnnotation(loc.metadata.annotations, OADP_ANN_BSL_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) ||
                        '—'}
                    </Td>
                    <Td dataLabel={t('Status')}>
                      <PhaseLabel phase={loc.status?.phase} />
                    </Td>
                    <Td dataLabel={t('Storage provider')}>{provider}</Td>
                    <Td dataLabel={t('Created')}>
                      <CreatedTimestamp timestamp={loc.metadata.creationTimestamp} />
                    </Td>
                  </Tr>
                );
              })
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const vslTable = (
    <>
      <VeleroListToolbar
        uniqueId="vsl"
        nameQuery={vslNameQuery}
        onNameQueryChange={setVslNameQuery}
        pagination={{
          itemCount: sortedFilteredVsl.length,
          page: vslPageSafe,
          perPage: vslPerPage,
          onSetPage: (_e, p) => setVslPage(p),
          onPerPageSelect: (_e, pp, p) => {
            setVslPerPage(pp);
            setVslPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={t('Volume snapshot locations')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortVsl,
                }}
              >
                {t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortVsl,
                }}
              >
                {t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortVsl,
                }}
              >
                {t('oadpSelfServiceOriginNamespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortVsl,
                }}
              >
                {t('Phase')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: listSortBy.vsl ?? DEFAULT_LIST_SORT,
                  onSort: onSortVsl,
                }}
              >
                {t('Created')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {vslList.length === 0 ? (
              <Tr>
                <Td colSpan={veleroListColCount}>{t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : filteredVsl.length === 0 ? (
              <Tr>
                <Td colSpan={veleroListColCount}>{t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              pagedVsl.map((v) => (
                <Tr key={`${v.metadata?.namespace}/${v.metadata?.name}`}>
                  <Td dataLabel={t('Name')}>
                    <ResourceLink
                      name={v.metadata.name}
                      namespace={v.metadata.namespace}
                      groupVersionKind={vslGvk}
                    />
                  </Td>
                  <Td dataLabel={t('Namespace')}>{v.metadata.namespace}</Td>
                  <Td dataLabel={t('oadpSelfServiceOriginNamespace')}>
                    {firstAnnotation(v.metadata.annotations, OADP_ANN_VSL_ORIGIN_NS, OADP_ANN_ORIGIN_NS_FALLBACK) || '—'}
                  </Td>
                  <Td dataLabel={t('Phase')}>
                    <PhaseLabel phase={v.status?.phase} />
                  </Td>
                  <Td dataLabel={t('Created')}>
                    <CreatedTimestamp timestamp={v.metadata.creationTimestamp} />
                  </Td>
                </Tr>
              ))
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const veleroDownloadRequestsTable = (
    <>
      <VeleroListToolbar
        uniqueId="velero-download-requests"
        nameQuery={downloadRequestNameQuery}
        onNameQueryChange={setDownloadRequestNameQuery}
        pagination={{
          itemCount: sortedFilteredDownloadRequests.length,
          page: downloadRequestPageSafe,
          perPage: downloadRequestPerPage,
          onSetPage: (_e, p) => setDownloadRequestPage(p),
          onPerPageSelect: (_e, pp, p) => {
            setDownloadRequestPerPage(pp);
            setDownloadRequestPage(p);
          },
        }}
      />
      <div className="oadp-console-plugin__table-wrap">
        <Table
          aria-label={t('veleroDownloadsTab')}
          variant="compact"
          className="oadp-console-plugin__resource-table"
        >
          <Thead>
            <Tr>
              <Th
                sort={{
                  columnIndex: 0,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('Name')}
              </Th>
              <Th
                sort={{
                  columnIndex: 1,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('Namespace')}
              </Th>
              <Th
                sort={{
                  columnIndex: 2,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('nadrColumnTargetKind')}
              </Th>
              <Th
                sort={{
                  columnIndex: 3,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('veleroDrColumnTargetName')}
              </Th>
              <Th
                sort={{
                  columnIndex: 4,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('Phase')}
              </Th>
              <Th
                sort={{
                  columnIndex: 5,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('nadrColumnDownloadUrl')}
              </Th>
              <Th
                sort={{
                  columnIndex: 6,
                  sortBy: listSortBy.downloadRequests ?? DEFAULT_LIST_SORT,
                  onSort: onSortDownloadRequests,
                }}
              >
                {t('nadrColumnExpires')}
              </Th>
            </Tr>
          </Thead>
          <Tbody>
            {downloadRequestsList.length === 0 ? (
              <Tr>
                <Td colSpan={veleroDownloadRequestTableColCount}>{t('No resources found (or none visible with your permissions).')}</Td>
              </Tr>
            ) : filteredDownloadRequests.length === 0 ? (
              <Tr>
                <Td colSpan={veleroDownloadRequestTableColCount}>{t('No items match the current filters.')}</Td>
              </Tr>
            ) : (
              pagedDownloadRequests.map((row) => {
                const url = row.status?.downloadURL;
                const exp = row.status?.expiration;
                return (
                  <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                    <Td dataLabel={t('Name')}>
                      <ResourceLink
                        name={row.metadata.name}
                        namespace={row.metadata.namespace}
                        groupVersionKind={downloadRequestGvk}
                      />
                    </Td>
                    <Td dataLabel={t('Namespace')}>{row.metadata.namespace}</Td>
                    <Td dataLabel={t('nadrColumnTargetKind')}>{nadrTargetKindLabel(row.spec?.target?.kind, t)}</Td>
                    <Td dataLabel={t('veleroDrColumnTargetName')}>{row.spec?.target?.name ?? '—'}</Td>
                    <Td dataLabel={t('Phase')}>
                      <PhaseLabel phase={row.status?.phase} />
                    </Td>
                    <Td dataLabel={t('nadrColumnDownloadUrl')} className="oadp-console-plugin__download-url-cell">
                      {url ? (
                        <DownloadUrlCell
                          url={url}
                          expirationIso={exp}
                          rowId={`vdr-${row.metadata.namespace}/${row.metadata.name}`}
                        />
                      ) : (
                        '—'
                      )}
                    </Td>
                    <Td dataLabel={t('nadrColumnExpires')} modifier="nowrap">
                      {exp ? <UrlExpiresAtStatic iso={exp} /> : '—'}
                    </Td>
                  </Tr>
                );
              })
            )}
          </Tbody>
        </Table>
      </div>
    </>
  );

  const nonAdminBackupTable = (
    <>
      {!nabLoaded ? (
        <Spinner size="md" />
      ) : nabLoadError ? (
        <Alert variant="warning" isInline title={t('selfServiceWatchErrorTitle')}>
          {String(nabLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-backups"
            nameQuery={nabNameQuery}
            onNameQueryChange={setNabNameQuery}
            pagination={{
              itemCount: sortedFilteredNab.length,
              page: nabPageSafe,
              perPage: nabPerPage,
              onSetPage: (_e, p) => setNabPage(p),
              onPerPageSelect: (_e, pp, p) => {
                setNabPerPage(pp);
                setNabPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={t('selfServiceBackupsTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: onSortNab,
                    }}
                  >
                    {t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: onSortNab,
                    }}
                  >
                    {t('Namespace')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: onSortNab,
                    }}
                  >
                    {t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: onSortNab,
                    }}
                  >
                    {t('selfServiceVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: listSortBy.nab ?? DEFAULT_LIST_SORT,
                      onSort: onSortNab,
                    }}
                  >
                    {t('Created')}
                  </Th>
                  {showSelfServiceDownloadActions ? <Th>{t('downloadActionsColumn')}</Th> : null}
                </Tr>
              </Thead>
              <Tbody>
                {nabList.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminBackupRestoreColSpan}>{t('selfServiceNoResources')}</Td>
                  </Tr>
                ) : filteredNab.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminBackupRestoreColSpan}>{t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  pagedNab.map((row) => (
                    <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                      <Td dataLabel={t('Name')}>
                        <ResourceLink
                          name={row.metadata.name}
                          namespace={row.metadata.namespace}
                          groupVersionKind={nonAdminBackupGvk}
                        />
                      </Td>
                      <Td dataLabel={t('Namespace')}>{row.metadata.namespace}</Td>
                      <Td dataLabel={t('selfServiceRequestPhase')}>
                        <RequestPhaseLabel phase={row.status?.phase} />
                      </Td>
                      <Td dataLabel={t('selfServiceVeleroPhase')}>
                        <PhaseLabel phase={row.status?.veleroBackup?.status?.phase} />
                      </Td>
                      <Td dataLabel={t('Created')}>
                        <CreatedTimestamp timestamp={row.metadata.creationTimestamp} />
                      </Td>
                      {showSelfServiceDownloadActions ? (
                        <Td dataLabel={t('downloadActionsColumn')}>
                          <NonAdminDownloadRequestDropdown
                            variant="backup"
                            row={row}
                            namespace={row.metadata.namespace}
                            canCreate={rbac.canCreateNonAdminDownloadRequest}
                            model={nadrModel}
                            modelLoaded={nadrModelReady}
                            onCreated={onNadrCreated}
                            onError={onNadrCreateError}
                          />
                        </Td>
                      ) : null}
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  const nonAdminRestoreTable = (
    <>
      {!narLoaded ? (
        <Spinner size="md" />
      ) : narLoadError ? (
        <Alert variant="warning" isInline title={t('selfServiceWatchErrorTitle')}>
          {String(narLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-restores"
            nameQuery={narNameQuery}
            onNameQueryChange={setNarNameQuery}
            pagination={{
              itemCount: sortedFilteredNar.length,
              page: narPageSafe,
              perPage: narPerPage,
              onSetPage: (_e, p) => setNarPage(p),
              onPerPageSelect: (_e, pp, p) => {
                setNarPerPage(pp);
                setNarPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={t('selfServiceRestoresTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: onSortNar,
                    }}
                  >
                    {t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: onSortNar,
                    }}
                  >
                    {t('Namespace')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: onSortNar,
                    }}
                  >
                    {t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: onSortNar,
                    }}
                  >
                    {t('selfServiceVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: listSortBy.nar ?? DEFAULT_LIST_SORT,
                      onSort: onSortNar,
                    }}
                  >
                    {t('Created')}
                  </Th>
                  {showSelfServiceDownloadActions ? <Th>{t('downloadActionsColumn')}</Th> : null}
                </Tr>
              </Thead>
              <Tbody>
                {narList.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminBackupRestoreColSpan}>{t('selfServiceNoResources')}</Td>
                  </Tr>
                ) : filteredNar.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminBackupRestoreColSpan}>{t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  pagedNar.map((row) => (
                    <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                      <Td dataLabel={t('Name')}>
                        <ResourceLink
                          name={row.metadata.name}
                          namespace={row.metadata.namespace}
                          groupVersionKind={nonAdminRestoreGvk}
                        />
                      </Td>
                      <Td dataLabel={t('Namespace')}>{row.metadata.namespace}</Td>
                      <Td dataLabel={t('selfServiceRequestPhase')}>
                        <RequestPhaseLabel phase={row.status?.phase} />
                      </Td>
                      <Td dataLabel={t('selfServiceVeleroPhase')}>
                        <PhaseLabel phase={row.status?.veleroRestore?.status?.phase} />
                      </Td>
                      <Td dataLabel={t('Created')}>
                        <CreatedTimestamp timestamp={row.metadata.creationTimestamp} />
                      </Td>
                      {showSelfServiceDownloadActions ? (
                        <Td dataLabel={t('downloadActionsColumn')}>
                          <NonAdminDownloadRequestDropdown
                            variant="restore"
                            row={row}
                            namespace={row.metadata.namespace}
                            canCreate={rbac.canCreateNonAdminDownloadRequest}
                            model={nadrModel}
                            modelLoaded={nadrModelReady}
                            onCreated={onNadrCreated}
                            onError={onNadrCreateError}
                          />
                        </Td>
                      ) : null}
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  const nonAdminBslTable = (
    <>
      {!nabslLoaded ? (
        <Spinner size="md" />
      ) : nabslLoadError ? (
        <Alert variant="warning" isInline title={t('selfServiceWatchErrorTitle')}>
          {String(nabslLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-bsl"
            nameQuery={nabslNameQuery}
            onNameQueryChange={setNabslNameQuery}
            pagination={{
              itemCount: sortedFilteredNabsl.length,
              page: nabslPageSafe,
              perPage: nabslPerPage,
              onSetPage: (_e, p) => setNabslPage(p),
              onPerPageSelect: (_e, pp, p) => {
                setNabslPerPage(pp);
                setNabslPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={t('selfServiceBslTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: onSortNabsl,
                    }}
                  >
                    {t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: onSortNabsl,
                    }}
                  >
                    {t('Namespace')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: onSortNabsl,
                    }}
                  >
                    {t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: onSortNabsl,
                    }}
                  >
                    {t('selfServiceVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: listSortBy.nabsl ?? DEFAULT_LIST_SORT,
                      onSort: onSortNabsl,
                    }}
                  >
                    {t('Created')}
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {nabslList.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminBslRowColSpan}>{t('selfServiceNoResources')}</Td>
                  </Tr>
                ) : filteredNabsl.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminBslRowColSpan}>{t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  pagedNabsl.map((row) => (
                    <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                      <Td dataLabel={t('Name')}>
                        <ResourceLink
                          name={row.metadata.name}
                          namespace={row.metadata.namespace}
                          groupVersionKind={nonAdminBslGvk}
                        />
                      </Td>
                      <Td dataLabel={t('Namespace')}>{row.metadata.namespace}</Td>
                      <Td dataLabel={t('selfServiceRequestPhase')}>
                        <RequestPhaseLabel phase={row.status?.phase} />
                      </Td>
                      <Td dataLabel={t('selfServiceVeleroPhase')}>
                        <PhaseLabel phase={row.status?.veleroBackupStorageLocation?.status?.phase} />
                      </Td>
                      <Td dataLabel={t('Created')}>
                      <CreatedTimestamp timestamp={row.metadata.creationTimestamp} />
                    </Td>
                    </Tr>
                  ))
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  const nonAdminDownloadRequestsTable = (
    <>
      {!nadrLoaded ? (
        <Spinner size="md" />
      ) : nadrLoadError ? (
        <Alert variant="warning" isInline title={t('selfServiceWatchErrorTitle')}>
          {String(nadrLoadError)}
        </Alert>
      ) : (
        <>
          <VeleroListToolbar
            uniqueId="nonadmin-downloads"
            nameQuery={nadrNameQuery}
            onNameQueryChange={setNadrNameQuery}
            pagination={{
              itemCount: sortedFilteredNadr.length,
              page: nadrPageSafe,
              perPage: nadrPerPage,
              onSetPage: (_e, p) => setNadrPage(p),
              onPerPageSelect: (_e, pp, p) => {
                setNadrPerPage(pp);
                setNadrPage(p);
              },
            }}
          />
          <div className="oadp-console-plugin__table-wrap">
            <Table
              aria-label={t('selfServiceDownloadsTab')}
              variant="compact"
              className="oadp-console-plugin__resource-table"
            >
              <Thead>
                <Tr>
                  <Th
                    sort={{
                      columnIndex: 0,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('Name')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 1,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('nadrColumnTargetKind')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 2,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('nadrColumnTargetResource')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 3,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('selfServiceRequestPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 4,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('nadrColumnVeleroPhase')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 5,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('nadrColumnDownloadUrl')}
                  </Th>
                  <Th
                    sort={{
                      columnIndex: 6,
                      sortBy: listSortBy.nadr ?? DEFAULT_LIST_SORT,
                      onSort: onSortNadr,
                    }}
                  >
                    {t('nadrColumnExpires')}
                  </Th>
                </Tr>
              </Thead>
              <Tbody>
                {nadrList.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminDownloadRequestColCount}>{t('nadrNoRequests')}</Td>
                  </Tr>
                ) : filteredNadr.length === 0 ? (
                  <Tr>
                    <Td colSpan={nonAdminDownloadRequestColCount}>{t('No items match the current filters.')}</Td>
                  </Tr>
                ) : (
                  pagedNadr.map((row) => {
                    const url = row.status?.velero?.status?.downloadURL;
                    const exp = row.status?.velero?.status?.expiration;
                    return (
                      <Tr key={`${row.metadata?.namespace}/${row.metadata?.name}`}>
                        <Td dataLabel={t('Name')}>
                          <ResourceLink
                            name={row.metadata.name}
                            namespace={row.metadata.namespace}
                            groupVersionKind={nonAdminDownloadRequestGvk}
                          />
                        </Td>
                        <Td dataLabel={t('nadrColumnTargetKind')}>
                          {nadrTargetKindLabel(row.spec?.target?.kind, t)}
                        </Td>
                        <Td dataLabel={t('nadrColumnTargetResource')}>{row.spec?.target?.name ?? '—'}</Td>
                        <Td dataLabel={t('selfServiceRequestPhase')}>
                          <RequestPhaseLabel phase={row.status?.phase} />
                        </Td>
                        <Td dataLabel={t('nadrColumnVeleroPhase')}>
                          {row.status?.velero?.status?.phase ?? '—'}
                        </Td>
                        <Td dataLabel={t('nadrColumnDownloadUrl')} className="oadp-console-plugin__download-url-cell">
                          {url ? (
                            <DownloadUrlCell
                              url={url}
                              expirationIso={exp}
                              rowId={`nadr-${row.metadata.namespace}/${row.metadata.name}`}
                            />
                          ) : (
                            '—'
                          )}
                        </Td>
                        <Td dataLabel={t('nadrColumnExpires')} modifier="nowrap">
                          {exp ? <UrlExpiresAtStatic iso={exp} /> : '—'}
                        </Td>
                      </Tr>
                    );
                  })
                )}
              </Tbody>
            </Table>
          </div>
        </>
      )}
    </>
  );

  /** Single primary create control in `ListPageHeader` (next to the favourite star), matching the active tab. */
  const tabHeaderCreate = React.useMemo(() => {
    if (rbac.accessLoading) {
      return null;
    }
    switch (activeTab) {
      case 'overview':
        return null;
      case 'backups':
        return showVeleroOperatorUi && rbac.canCreateVeleroBackup ? (
          <ListPageCreate groupVersionKind={backupGvk}>{t('Create Backup')}</ListPageCreate>
        ) : null;
      case 'restores':
        return showVeleroOperatorUi && rbac.canCreateVeleroRestore ? (
          <ListPageCreate groupVersionKind={restoreGvk}>{t('Create Restore')}</ListPageCreate>
        ) : null;
      case 'schedules':
        return showVeleroOperatorUi && rbac.canCreateVeleroSchedule ? (
          <ListPageCreate groupVersionKind={scheduleGvk}>{t('Create Schedule')}</ListPageCreate>
        ) : null;
      case 'bsl':
        return showVeleroOperatorUi && rbac.canCreateVeleroBsl ? (
          <ListPageCreate groupVersionKind={bslGvk}>{t('Create backup storage location')}</ListPageCreate>
        ) : null;
      case 'vsl':
        return showVeleroOperatorUi && rbac.canCreateVeleroVsl ? (
          <ListPageCreate groupVersionKind={vslGvk}>{t('Create volume snapshot location')}</ListPageCreate>
        ) : null;
      case 'download-requests':
        return showVeleroOperatorUi && rbac.canCreateVeleroDownloadRequest ? (
          <ListPageCreate groupVersionKind={downloadRequestGvk}>{t('Create Velero download request')}</ListPageCreate>
        ) : null;
      case 'nonadmin-backups':
        return rbac.canCreateNonAdminBackup ? (
          <ListPageCreate groupVersionKind={nonAdminBackupGvk}>{t('Create self-service backup')}</ListPageCreate>
        ) : null;
      case 'nonadmin-restores':
        return rbac.canCreateNonAdminRestore ? (
          <ListPageCreate groupVersionKind={nonAdminRestoreGvk}>{t('Create self-service restore')}</ListPageCreate>
        ) : null;
      case 'nonadmin-downloads':
        return null;
      case 'nonadmin-bsl':
        return rbac.canCreateNonAdminBsl ? (
          <ListPageCreate groupVersionKind={nonAdminBslGvk}>{t('Create self-service storage location')}</ListPageCreate>
        ) : null;
      default:
        return null;
    }
  }, [
    rbac.accessLoading,
    showVeleroOperatorUi,
    activeTab,
    rbac.canCreateVeleroBackup,
    rbac.canCreateVeleroRestore,
    rbac.canCreateVeleroSchedule,
    rbac.canCreateVeleroBsl,
    rbac.canCreateVeleroVsl,
    rbac.canCreateVeleroDownloadRequest,
    rbac.canCreateNonAdminBackup,
    rbac.canCreateNonAdminRestore,
    rbac.canCreateNonAdminBsl,
    t,
  ]);

  return (
    <>
      <DocumentTitle>{t('Backup / Restore')}</DocumentTitle>
      <ListPageHeader title={t('Backup / Restore')}>{tabHeaderCreate}</ListPageHeader>
      {tabErrorsSection}
      {nadrFeedback ? (
        <PageSection>
          <Alert
            variant={nadrFeedback.variant}
            isInline
            title={nadrFeedback.title}
            actionClose={<AlertActionCloseButton onClose={() => setNadrFeedback(null)} />}
          />
        </PageSection>
      ) : null}
      <PageSection className="oadp-console-plugin__page">
        <Tabs activeKey={activeTab} onSelect={(_, k) => pushOadpTab(String(k) as OadpTabKey)}>
          <Tab eventKey="overview" title={<TabTitleText>{t('Overview')}</TabTitleText>}>
            {overviewSection}
          </Tab>
          {showVeleroBackupsUi ? (
            <Tab eventKey="backups" title={<TabTitleText>{t('Backups')}</TabTitleText>}>
              <PageSection>{backupTable}</PageSection>
            </Tab>
          ) : null}
          {showVeleroRestoresUi ? (
            <Tab eventKey="restores" title={<TabTitleText>{t('Restores')}</TabTitleText>}>
              <PageSection>{restoreTable}</PageSection>
            </Tab>
          ) : null}
          {showVeleroSchedulesUi ? (
            <Tab eventKey="schedules" title={<TabTitleText>{t('Schedules')}</TabTitleText>}>
              <PageSection>{scheduleTable}</PageSection>
            </Tab>
          ) : null}
          {showVeleroBslUi ? (
            <Tab eventKey="bsl" title={<TabTitleText>{t('Backup storage locations')}</TabTitleText>}>
              <PageSection>{bslTable}</PageSection>
            </Tab>
          ) : null}
          {showVeleroVslUi ? (
            <Tab eventKey="vsl" title={<TabTitleText>{t('Volume snapshot locations')}</TabTitleText>}>
              <PageSection>{vslTable}</PageSection>
            </Tab>
          ) : null}
          {showVeleroDownloadRequestsUi ? (
            <Tab eventKey="download-requests" title={<TabTitleText>{t('veleroDownloadsTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={t('veleroDownloadsTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {t('veleroDownloadsTabInfoBody')}
                </Alert>
                {veleroDownloadRequestsTable}
              </PageSection>
            </Tab>
          ) : null}
          {canListNonAdminBackupUi ? (
            <Tab eventKey="nonadmin-backups" title={<TabTitleText>{t('selfServiceBackupsTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={t('selfServiceTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {t('selfServiceTabInfoBody')}
                </Alert>
                {nonAdminBackupTable}
              </PageSection>
            </Tab>
          ) : null}
          {canListNonAdminRestoreUi ? (
            <Tab eventKey="nonadmin-restores" title={<TabTitleText>{t('selfServiceRestoresTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={t('selfServiceTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {t('selfServiceTabInfoBody')}
                </Alert>
                {nonAdminRestoreTable}
              </PageSection>
            </Tab>
          ) : null}
          {canListNonAdminDownloadUi ? (
            <Tab eventKey="nonadmin-downloads" title={<TabTitleText>{t('selfServiceDownloadsTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="warning" isInline title={t('nadrRequiresSelfServiceStorageTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {t('nadrRequiresSelfServiceStorageBody')}
                </Alert>
                <Alert variant="info" isInline title={t('nadrTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {t('nadrTabInfoBody')}
                </Alert>
                {nonAdminDownloadRequestsTable}
              </PageSection>
            </Tab>
          ) : null}
          {canListNonAdminBslUi ? (
            <Tab eventKey="nonadmin-bsl" title={<TabTitleText>{t('selfServiceBslTab')}</TabTitleText>}>
              <PageSection>
                <Alert variant="info" isInline title={t('selfServiceTabInfoTitle')} className="oadp-console-plugin__self-service-tab-info">
                  {t('selfServiceTabInfoBody')}
                </Alert>
                {nonAdminBslTable}
              </PageSection>
            </Tab>
          ) : null}
        </Tabs>
      </PageSection>
    </>
  );
};

export default OadpOverviewPage;
