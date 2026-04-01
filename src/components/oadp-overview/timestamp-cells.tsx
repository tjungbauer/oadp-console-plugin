import { Timestamp } from '@openshift-console/dynamic-plugin-sdk';

/** Matches console list “Created” cells: globe icon + absolute timestamp (see `Timestamp` from dynamic-plugin-sdk). */
export function CreatedTimestamp({ timestamp }: { timestamp?: string }) {
  if (!timestamp) {
    return <>—</>;
  }
  return <Timestamp timestamp={timestamp} />;
}

/**
 * URL / pre-signed link expiry: show a single absolute date-time that does not tick or drift to relative phrases
 * (“2 minutes ago”, “vor 2 Minuten”). Tooltip keeps the raw API value (usually RFC3339).
 */
export function UrlExpiresAtStatic({ iso }: { iso: string }) {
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
