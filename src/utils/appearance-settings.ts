export type AppearanceSettings = {
  theme: 'dark' | 'light';
  wallpaper: 'aurora' | 'midnight' | 'ocean' | 'sunrise';
  accent: 'blue' | 'violet' | 'teal' | 'orange';
};

export const DEFAULT_APPEARANCE: AppearanceSettings = {
  theme: 'dark',
  wallpaper: 'aurora',
  accent: 'blue',
};

export function normalizeAppearanceSettings(value: unknown): AppearanceSettings {
  if (!value || typeof value !== 'object') return { ...DEFAULT_APPEARANCE };
  const candidate = value as Record<string, unknown>;
  return {
    theme: candidate.theme === 'light' || candidate.theme === 'dark' ? candidate.theme : DEFAULT_APPEARANCE.theme,
    wallpaper: ['aurora', 'midnight', 'ocean', 'sunrise'].includes(String(candidate.wallpaper))
      ? candidate.wallpaper as AppearanceSettings['wallpaper']
      : DEFAULT_APPEARANCE.wallpaper,
    accent: ['blue', 'violet', 'teal', 'orange'].includes(String(candidate.accent))
      ? candidate.accent as AppearanceSettings['accent']
      : DEFAULT_APPEARANCE.accent,
  };
}

export function appearanceStorageKey(userId?: string): string {
  return 'nexora.workspace.appearance.v1:' + (userId || 'guest');
}
