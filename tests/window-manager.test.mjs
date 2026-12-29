import test from 'node:test';
import assert from 'node:assert/strict';
import { clampWindowPosition, clampWindowSize, cycleWindowId } from '../src/utils/window-manager.ts';

test('keeps a dragged window inside the desktop while keeping its title bar reachable', () => {
  assert.deepEqual(clampWindowPosition(900, 900, 1000, 700, 500), { x: 500, y: 652 });
  assert.deepEqual(clampWindowPosition(-20, -5, 1000, 700, 500), { x: 0, y: 0 });
});

test('constrains resize dimensions to the available desktop area and minimum size', () => {
  assert.deepEqual(clampWindowSize(900, 900, 100, 100, 1000, 700), { width: 900, height: 600 });
  assert.deepEqual(clampWindowSize(10, 10, 0, 0, 200, 200), { width: 320, height: 280 });
});

test('cycles focus through open windows and handles empty lists', () => {
  assert.equal(cycleWindowId([], null), null);
  assert.equal(cycleWindowId([2, 4, 8], 4), 8);
  assert.equal(cycleWindowId([2, 4, 8], 2, -1), 8);
  assert.equal(cycleWindowId([2, 4, 8], 99), 2);
});
