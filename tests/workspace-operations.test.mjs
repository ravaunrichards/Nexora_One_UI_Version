import 'fake-indexeddb/auto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  copyWorkspaceEntry,
  createWorkspaceFolder,
  deleteWorkspaceEntry,
  ensureDefaultWorkspaceFolders,
  listWorkspaceEntries,
  moveWorkspaceEntry,
  permanentDeleteWorkspaceEntry,
  readWorkspaceFile,
  restoreWorkspaceEntry,
  saveWorkspaceFile,
} from '../src/utils/workspace-store.ts';

const scope = () => 'test-' + crypto.randomUUID();

test('workspace folders and files are isolated by user scope', async () => {
  const alice = scope();
  const bob = scope();
  await ensureDefaultWorkspaceFolders(alice);
  await ensureDefaultWorkspaceFolders(bob);
  const documents = (await listWorkspaceEntries(null, alice)).find((entry) => entry.name === 'Documents');
  assert.ok(documents);
  await saveWorkspaceFile(new File(['private'], 'private.txt', { type: 'text/plain' }), documents.id, alice);
  assert.equal((await listWorkspaceEntries(documents.id, alice)).length, 1);
  assert.equal((await listWorkspaceEntries(null, bob)).length, 6);
});

test('copies folder trees and moves files without creating duplicate names', async () => {
  const user = scope();
  await ensureDefaultWorkspaceFolders(user);
  const root = await listWorkspaceEntries(null, user);
  const docs = root.find((entry) => entry.name === 'Documents');
  const downloads = root.find((entry) => entry.name === 'Downloads');
  assert.ok(docs && downloads);
  const project = await createWorkspaceFolder('Project', docs.id, user);
  const file = await saveWorkspaceFile(new File(['report'], 'report.txt', { type: 'text/plain' }), project.id, user);
  const copied = await copyWorkspaceEntry(project.id, downloads.id, user);
  assert.notEqual(copied.id, project.id);
  const copiedChildren = await listWorkspaceEntries(copied.id, user);
  assert.equal(copiedChildren.length, 1);
  assert.equal(await copiedChildren[0].blob?.text(), 'report');
  await moveWorkspaceEntry(file.id, downloads.id, user);
  assert.equal((await listWorkspaceEntries(project.id, user)).length, 0);
  assert.equal((await listWorkspaceEntries(downloads.id, user)).length, 2);
});

test('rejects moving a folder into one of its descendants', async () => {
  const user = scope();
  const parent = await createWorkspaceFolder('Parent', null, user);
  const child = await createWorkspaceFolder('Child', parent.id, user);
  await assert.rejects(moveWorkspaceEntry(parent.id, child.id, user), /subfolders/);
});

test('Recycle Bin supports restore and permanent deletion', async () => {
  const user = scope();
  await ensureDefaultWorkspaceFolders(user);
  const root = await listWorkspaceEntries(null, user);
  const docs = root.find((entry) => entry.name === 'Documents');
  const bin = root.find((entry) => entry.name === 'Recycle Bin');
  assert.ok(docs && bin);
  const file = await saveWorkspaceFile(new File(['recover me'], 'restore.txt'), docs.id, user);
  await deleteWorkspaceEntry(file.id, user);
  const trashed = await listWorkspaceEntries(bin.id, user);
  assert.equal(trashed[0].id, file.id);
  await restoreWorkspaceEntry(file.id, user);
  assert.equal((await listWorkspaceEntries(docs.id, user))[0].id, file.id);
  await deleteWorkspaceEntry(file.id, user);
  await permanentDeleteWorkspaceEntry(file.id, user);
  assert.equal((await listWorkspaceEntries(bin.id, user)).length, 0);
  assert.equal(await readWorkspaceFile(file.id, user), undefined);
});
