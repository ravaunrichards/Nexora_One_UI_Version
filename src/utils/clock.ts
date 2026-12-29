export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export function parseTimerMinutes(value: string): number | null {
  const minutes = Number(value);
  if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) return null;
  return Math.floor(minutes * 60);
}
