import type { OutcomeBucket } from './types';

export function outcomeFilterLabel(bucket: OutcomeBucket, t: (k: string) => string): string {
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
