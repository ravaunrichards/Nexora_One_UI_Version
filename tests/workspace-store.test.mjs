import test from 'node:test';
import assert from 'node:assert/strict';
import { assertWorkspaceFileSize, MAX_WORKSPACE_FILE_BYTES, normalizeEntryName, sortWorkspaceEntries } from '../src/utils/workspace-store.ts';

test('normalizes and validates workspace item names', () => {
  assert.equal(normalizeEntryName('  Project   Files  '), 'Project Files');
  assert.throws(() => normalizeEntryName('  '));
  assert.throws(() => normalizeEntryName('../secret'));
  assert.throws(() => normalizeEntryName('x'.repeat(121)));
});

test('enforces the browser workspace file-size limit', () => {
  assert.doesNotThrow(() => assertWorkspaceFileSize(MAX_WORKSPACE_FILE_BYTES));
  assert.throws(() => assertWorkspaceFileSize(MAX_WORKSPACE_FILE_BYTES + 1));
  assert.throws(() => assertWorkspaceFileSize(-1));
});

test('sorts folders before files and sorts names case-insensitively', () => {
  const entries = [
    { id: 'f1', name: 'zeta.txt', type: 'file' },
    { id: 'd2', name: 'Pictures', type: 'folder' },
    { id: 'd1', name: 'documents', type: 'folder' },
    { id: 'f2', name: 'Alpha.txt', type: 'file' },
  ];
  assert.deepEqual(sortWorkspaceEntries(entries).map((entry) => entry.id), ['d1', 'd2', 'f2', 'f1']);
});
