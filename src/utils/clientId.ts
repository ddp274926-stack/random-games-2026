const CLIENT_ID_KEY = 'vortex_stars_client_id_v1';

export function getOrCreateClientId(tgUserId?: number | null): string {
  if (tgUserId && Number.isFinite(tgUserId) && tgUserId > 0) {
    return `tg:${tgUserId}`;
  }
  try {
    const existing = localStorage.getItem(CLIENT_ID_KEY);
    if (existing && existing.length >= 6) return existing;
    const generated = `cid_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
    localStorage.setItem(CLIENT_ID_KEY, generated);
    return generated;
  } catch {
    return `cid_${Math.random().toString(36).slice(2, 12)}`;
  }
}
