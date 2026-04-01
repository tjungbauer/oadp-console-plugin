import { type ISortBy } from '@patternfly/react-table';

import { OADP_ANN_ORIGIN_NS_FALLBACK } from './constants';
import type {
  NonAdminDownloadRequestObject,
  NonAdminStatusObject,
  VeleroDownloadRequestObject,
  VeleroStatusObject,
} from './types';

import { nonAdminVeleroChildPhase } from './outcomes';

export function totalListPages(itemCount: number, perPage: number): number {
  if (itemCount <= 0) {
    return 1;
  }
  return Math.max(1, Math.ceil(itemCount / perPage));
}

export function sliceListPage<T>(items: T[], page: number, perPage: number): T[] {
  const start = (page - 1) * perPage;
  return items.slice(start, start + perPage);
}

export function parseCreationTimestamp(ts?: string): number {
  if (!ts) {
    return 0;
  }
  const n = new Date(ts).getTime();
  return Number.isNaN(n) ? 0 : n;
}

export function firstAnnotation(annotations: Record<string, string> | undefined, ...keys: string[]): string {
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
export function sortVeleroFiveColumn(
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
export function sortVeleroBslColumn(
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

export function sortNonAdminFiveColumn(items: NonAdminStatusObject[], sortBy: ISortBy): NonAdminStatusObject[] {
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
export function sortNonAdminDownloadRequestColumn(
  items: NonAdminDownloadRequestObject[],
  sortBy: ISortBy,
): NonAdminDownloadRequestObject[] {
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
export function sortVeleroDownloadRequestColumn(
  items: VeleroDownloadRequestObject[],
  sortBy: ISortBy,
): VeleroDownloadRequestObject[] {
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
