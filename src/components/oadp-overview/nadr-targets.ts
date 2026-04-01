import type { NonAdminDownloadTargetKind } from './types';

export function nadrTargetTranslationKey(kind: NonAdminDownloadTargetKind): string {
  return `nadrTarget_${kind}`;
}

export function nadrTargetKindLabel(kind: string | undefined, t: (k: string) => string): string {
  if (!kind) {
    return '—';
  }
  const key = nadrTargetTranslationKey(kind as NonAdminDownloadTargetKind);
  const translated = t(key);
  return translated === key ? kind : translated;
}
