export type WindowPosition = { x: number; y: number };
export type WindowSize = { width: number; height: number };

export function clampWindowPosition(
  x: number,
  y: number,
  viewportWidth: number,
  viewportHeight: number,
  windowWidth: number,
): WindowPosition {
  const safeWidth = Math.max(0, Number.isFinite(viewportWidth) ? viewportWidth : 0);
  const safeHeight = Math.max(0, Number.isFinite(viewportHeight) ? viewportHeight : 0);
  const safeWindowWidth = Math.max(0, Number.isFinite(windowWidth) ? windowWidth : 0);
  return {
    x: Math.max(0, Math.min(Number.isFinite(x) ? x : 0, Math.max(0, safeWidth - safeWindowWidth))),
    // Keep the title bar reachable even when a window is taller than the desktop.
    y: Math.max(0, Math.min(Number.isFinite(y) ? y : 0, Math.max(0, safeHeight - 48))),
  };
}

export function clampWindowSize(
  width: number,
  height: number,
  x: number,
  y: number,
  viewportWidth: number,
  viewportHeight: number,
): WindowSize {
  const availableWidth = Math.max(320, viewportWidth - Math.max(0, x));
  const availableHeight = Math.max(280, viewportHeight - Math.max(0, y));
  return {
    width: Math.max(320, Math.min(Number.isFinite(width) ? width : 320, availableWidth)),
    height: Math.max(280, Math.min(Number.isFinite(height) ? height : 280, availableHeight)),
  };
}

export function cycleWindowId(ids: number[], activeId: number | null, direction = 1): number | null {
  if (!ids.length) return null;
  const current = ids.indexOf(activeId ?? -1);
  if (current < 0) return ids[0];
  const step = direction < 0 ? -1 : 1;
  return ids[(current + step + ids.length) % ids.length];
}
