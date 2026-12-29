import test from 'node:test';
import assert from 'node:assert/strict';
import { appearanceStorageKey, DEFAULT_APPEARANCE, normalizeAppearanceSettings } from '../src/utils/appearance-settings.ts';

test('normalizes valid appearance settings and falls back safely for invalid values', () => {
  assert.deepEqual(normalizeAppearanceSettings({ theme: 'light', wallpaper: 'ocean', accent: 'teal' }), {
    theme: 'light', wallpaper: 'ocean', accent: 'teal',
  });
  assert.deepEqual(normalizeAppearanceSettings({ theme: 'unknown', wallpaper: 'bad', accent: null }), DEFAULT_APPEARANCE);
  assert.deepEqual(normalizeAppearanceSettings(null), DEFAULT_APPEARANCE);
});

test('uses separate appearance preference keys for each TIKORA user and guest', () => {
  assert.notEqual(appearanceStorageKey('alice'), appearanceStorageKey('bob'));
  assert.notEqual(appearanceStorageKey('alice'), appearanceStorageKey());
});
