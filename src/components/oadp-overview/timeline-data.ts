import type { TimelineRangeId, VeleroStatusObject } from './types';

/** Best-effort instant for timeline (Velero completion/start timestamps when present). */
export function getEventTimeForTimeline(obj: VeleroStatusObject): number | null {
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

/** Bucket count for the activity line chart (more buckets → smoother lines on long ranges). CVD-safe line colors match donuts. */
export function timelineHistogramBuckets(rangeId: TimelineRangeId): number {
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

export function buildHistogram(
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

export function polylinePoints(
  counts: number[],
  maxVal: number,
  chartW: number,
  chartH: number,
  pad: { l: number; r: number; t: number; b: number },
): string {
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

export function formatTimelineTick(ts: number): string {
  return new Date(ts).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function sumHistogramCounts(counts: number[]): number {
  return counts.reduce((a, b) => a + b, 0);
}
