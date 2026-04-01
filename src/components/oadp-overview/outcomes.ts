import type { NonAdminStatusObject, OutcomeBucket, VeleroStatusObject } from './types';

export function outcomeBucket(phase?: string): OutcomeBucket {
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

export function countOutcomes(items: VeleroStatusObject[]): Record<OutcomeBucket, number> {
  const counts: Record<OutcomeBucket, number> = { ok: 0, fail: 0, active: 0, unknown: 0 };
  for (const i of items) {
    counts[outcomeBucket(i.status?.phase)] += 1;
  }
  return counts;
}

/** Velero child phase on NonAdmin* CRs (self-service). */
export function nonAdminBackupVeleroPhase(o: NonAdminStatusObject): string | undefined {
  return o.status?.veleroBackup?.status?.phase;
}
export function nonAdminRestoreVeleroPhase(o: NonAdminStatusObject): string | undefined {
  return o.status?.veleroRestore?.status?.phase;
}

export function countNonAdminOutcomes(
  items: NonAdminStatusObject[],
  getPhase: (o: NonAdminStatusObject) => string | undefined,
): Record<OutcomeBucket, number> {
  const counts: Record<OutcomeBucket, number> = { ok: 0, fail: 0, active: 0, unknown: 0 };
  for (const i of items) {
    counts[outcomeBucket(getPhase(i))] += 1;
  }
  return counts;
}

export function nonAdminVeleroChildPhase(o: NonAdminStatusObject): string {
  return (
    o.status?.veleroBackup?.status?.phase ??
    o.status?.veleroRestore?.status?.phase ??
    o.status?.veleroBackupStorageLocation?.status?.phase ??
    ''
  );
}

export function nonAdminFailCount(
  items: NonAdminStatusObject[],
  getPhase: (o: NonAdminStatusObject) => string | undefined,
): number {
  return items.filter((i) => outcomeBucket(getPhase(i)) === 'fail').length;
}
