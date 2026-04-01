import type { NonAdminStatusObject, OutcomeBucket, VeleroStatusObject } from './types';

import { outcomeBucket } from './outcomes';

export function filterNonAdminByName(items: NonAdminStatusObject[], nameQuery: string): NonAdminStatusObject[] {
  const q = nameQuery.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((i) => (i.metadata?.name ?? '').toLowerCase().includes(q));
}

export function filterByMetadataName<T extends { metadata: { name?: string } }>(items: T[], nameQuery: string): T[] {
  const q = nameQuery.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((i) => (i.metadata?.name ?? '').toLowerCase().includes(q));
}

export function filterByOutcome(items: VeleroStatusObject[], bucket: OutcomeBucket | null): VeleroStatusObject[] {
  if (!bucket) {
    return items;
  }
  return items.filter((i) => outcomeBucket(i.status?.phase) === bucket);
}

export function filterByName(items: VeleroStatusObject[], nameQuery: string): VeleroStatusObject[] {
  const q = nameQuery.trim().toLowerCase();
  if (!q) {
    return items;
  }
  return items.filter((i) => (i.metadata?.name ?? '').toLowerCase().includes(q));
}
