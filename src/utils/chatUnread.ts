const LAST_SEEN_KEY = 'pvl_chat_last_seen_ms_v1';

export function readLastSeenChatMs(): number | null {
  try {
    const raw = window.localStorage.getItem(LAST_SEEN_KEY);
    if (!raw) return null;
    const parsed = Number(raw);
    if (!Number.isFinite(parsed) || parsed <= 0) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function writeLastSeenChatMs(ms: number): void {
  try {
    if (!Number.isFinite(ms) || ms <= 0) return;
    window.localStorage.setItem(LAST_SEEN_KEY, String(Math.floor(ms)));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

export function formatAwayDurationFr(sinceMs: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - sinceMs) / 1000));
  if (diffSec < 60) return 'moins d’une minute';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return '1 jour';
  if (diffDays < 30) return `${diffDays} jours`;
  return new Date(sinceMs).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
}
