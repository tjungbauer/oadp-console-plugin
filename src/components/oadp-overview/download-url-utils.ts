export function truncateDownloadUrlDisplay(url: string, maxChars: number): string {
  if (url.length <= maxChars) {
    return url;
  }
  return `${url.slice(0, Math.max(1, maxChars - 1))}…`;
}

export function downloadExpirationMs(iso?: string | null): number | null {
  if (iso == null || iso === '') {
    return null;
  }
  const n = new Date(iso).getTime();
  return Number.isNaN(n) ? null : n;
}

/** If the API omits expiry, treat the link as not expired (still clickable). */
export function isDownloadUrlExpired(expirationIso?: string | null): boolean {
  const ms = downloadExpirationMs(expirationIso);
  if (ms === null) {
    return false;
  }
  return Date.now() > ms;
}
