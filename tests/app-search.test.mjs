import test from 'node:test';
import assert from 'node:assert/strict';
import { filterApplications } from '../src/utils/app-search.ts';

const apps = [
  { id: 'explorer', name: 'NEXORA Explorer', description: 'Browse workspace files' },
  { id: 'settings', name: 'Settings', description: 'Personalize the desktop' },
  { id: 'calculator', name: 'Calculator', description: 'Quick calculations' },
];

test('searches application names and descriptions case-insensitively', () => {
  assert.deepEqual(filterApplications(apps, 'EXPLORER').map((app) => app.id), ['explorer']);
  assert.deepEqual(filterApplications(apps, 'personalize').map((app) => app.id), ['settings']);
});

test('returns all apps for an empty query and none for unmatched terms', () => {
  assert.equal(filterApplications(apps, '   ').length, 3);
  assert.deepEqual(filterApplications(apps, 'mail client'), []);
});
