import { OADP_TAB_KEYS, type OadpTabKey } from './types';

export { OADP_TAB_KEYS, type OadpTabKey };

export function tabKeyFromSearch(search: string): OadpTabKey {
  const raw = new URLSearchParams(search).get('tab');
  if (raw && (OADP_TAB_KEYS as readonly string[]).includes(raw)) {
    return raw as OadpTabKey;
  }
  return 'overview';
}
