export function k8sClientErrorMessage(e: unknown): string {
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
