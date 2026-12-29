export type WorkspaceEntry = {
  id: string;
  name: string;
  type: 'folder' | 'file';
  parentId: string | null;
  size: number;
  mimeType: string;
  updatedAt: number;
  originalParentId?: string | null;
  blob?: Blob;
};

export const MAX_WORKSPACE_FILE_BYTES = 25 * 1024 * 1024;

export function normalizeEntryName(value: string): string {
  const raw = value.trim();
  if (raw.includes('/') || raw.includes(String.fromCharCode(92)) || raw.split('').some((character) => character.charCodeAt(0) < 32)) {
    throw new Error('Names cannot contain path separators or control characters.');
  }
  const name = raw.replace(/\s+/g, ' ');
  if (!name || name === '.' || name === '..') throw new Error('Enter a valid name.');
  if (name.length > 120) throw new Error('Names must be 120 characters or fewer.');
  return name;
}

export function assertWorkspaceFileSize(size: number): void {
  if (!Number.isFinite(size) || size < 0) throw new Error('Invalid file size.');
  if (size > MAX_WORKSPACE_FILE_BYTES) throw new Error('Files must be 25 MB or smaller in this browser workspace.');
}

export function sortWorkspaceEntries(entries: WorkspaceEntry[]): WorkspaceEntry[] {
  return [...entries].sort((a, b) => {
    if (a.type !== b.type) return a.type === 'folder' ? -1 : 1;
    return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
  });
}

const DB_NAME = 'nexora-workspace';
const STORE_NAME = 'entries';
const DB_VERSION = 1;

function openDatabase(scope: string): Promise<IDBDatabase> {
  if (!('indexedDB' in globalThis)) return Promise.reject(new Error('This browser does not support persistent workspace storage.'));
  return new Promise((resolve, reject) => {
    const safeScope = encodeURIComponent(scope || 'guest').slice(0, 120);
    const request = indexedDB.open(`${DB_NAME}-${safeScope}`, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
        store.createIndex('parentId', 'parentId', { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Unable to open workspace storage.'));
  });
}

function requestResult<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Workspace storage operation failed.'));
  });
}

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>, scope = 'guest'): Promise<T> {
  const db = await openDatabase(scope);
  try {
    const tx = db.transaction(STORE_NAME, mode);
    const completed = new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('Workspace transaction failed.'));
      tx.onabort = () => reject(tx.error ?? new Error('Workspace transaction was aborted.'));
    });
    const result = await requestResult(action(tx.objectStore(STORE_NAME)));
    await completed;
    return result;
  } finally {
    db.close();
  }
}

export async function listWorkspaceEntries(parentId: string | null, scope = 'guest'): Promise<WorkspaceEntry[]> {
  const entries = await withStore('readonly', (store) => store.getAll(), scope);
  return sortWorkspaceEntries((entries as WorkspaceEntry[]).filter((entry) => entry.parentId === parentId));
}

export async function createWorkspaceFolder(nameInput: string, parentId: string | null, scope = 'guest'): Promise<WorkspaceEntry> {
  const name = normalizeEntryName(nameInput);
  const siblings = await listWorkspaceEntries(parentId, scope);
  if (siblings.some((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('A folder or file with that name already exists here.');
  }
  const entry: WorkspaceEntry = { id: crypto.randomUUID(), name, type: 'folder', parentId, size: 0, mimeType: '', updatedAt: Date.now() };
  await withStore('readwrite', (store) => store.add(entry), scope);
  return entry;
}

export async function saveWorkspaceFile(file: File, parentId: string | null, scope = 'guest'): Promise<WorkspaceEntry> {
  assertWorkspaceFileSize(file.size);
  const name = normalizeEntryName(file.name);
  const siblings = await listWorkspaceEntries(parentId, scope);
  if (siblings.some((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('A folder or file with that name already exists here.');
  }
  const entry: WorkspaceEntry = { id: crypto.randomUUID(), name, type: 'file', parentId, size: file.size, mimeType: file.type, updatedAt: Date.now(), blob: file };
  await withStore('readwrite', (store) => store.add(entry), scope);
  return entry;
}

export async function readWorkspaceFile(id: string, scope = 'guest'): Promise<WorkspaceEntry | undefined> {
  return withStore('readonly', (store) => store.get(id), scope) as Promise<WorkspaceEntry | undefined>;
}

export async function renameWorkspaceEntry(id: string, nameInput: string, scope = 'guest'): Promise<void> {
  const name = normalizeEntryName(nameInput);
  const current = await readWorkspaceFile(id, scope);
  if (!current) throw new Error('This workspace item no longer exists.');
  const siblings = await listWorkspaceEntries(current.parentId, scope);
  if (siblings.some((entry) => entry.id !== id && entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('A folder or file with that name already exists here.');
  }
  await withStore('readwrite', (store) => store.put({ ...current, name, updatedAt: Date.now() }), scope);
}

export async function permanentDeleteWorkspaceEntry(id: string, scope = 'guest'): Promise<void> {
  const entry = await readWorkspaceFile(id, scope);
  if (!entry) return;
  if (entry.type === 'folder') {
    const children = await listWorkspaceEntries(id, scope);
    for (const child of children) await permanentDeleteWorkspaceEntry(child.id, scope);
  }
  await withStore('readwrite', (store) => store.delete(id), scope);
}

export async function deleteWorkspaceEntry(id: string, scope = 'guest'): Promise<void> {
  const entry = await readWorkspaceFile(id, scope);
  if (!entry) return;
  const root = await listWorkspaceEntries(null, scope);
  const recycleBin = root.find((item) => item.type === 'folder' && item.name.toLocaleLowerCase() === 'recycle bin');
  if (!recycleBin || entry.id === recycleBin.id) throw new Error('The Recycle Bin is unavailable or cannot be deleted.');
  if (entry.parentId === recycleBin.id) {
    await permanentDeleteWorkspaceEntry(id, scope);
    return;
  }
  await withStore('readwrite', (store) => store.put({
    ...entry,
    originalParentId: entry.parentId,
    parentId: recycleBin.id,
    updatedAt: Date.now(),
  }), scope);
}

export async function restoreWorkspaceEntry(id: string, scope = 'guest'): Promise<void> {
  const entry = await readWorkspaceFile(id, scope);
  if (!entry) throw new Error('This workspace item no longer exists.');
  if (!Object.prototype.hasOwnProperty.call(entry, 'originalParentId')) {
    throw new Error('This item is not in the Recycle Bin.');
  }
  const destination = entry.originalParentId ?? null;
  if (destination) {
    const folder = await readWorkspaceFile(destination, scope);
    if (!folder || folder.type !== 'folder') throw new Error('The original folder no longer exists.');
  }
  const siblings = await listWorkspaceEntries(destination, scope);
  if (siblings.some((item) => item.id !== id && item.name.toLocaleLowerCase() === entry.name.toLocaleLowerCase())) {
    throw new Error('An item with that name already exists in the original folder.');
  }
  const restored = { ...entry, parentId: destination, updatedAt: Date.now() };
  delete restored.originalParentId;
  await withStore('readwrite', (store) => store.put(restored), scope);
}

export async function moveWorkspaceEntry(id: string, destinationParentId: string | null, scope = 'guest'): Promise<void> {
  const entry = await readWorkspaceFile(id, scope);
  if (!entry) throw new Error('This workspace item no longer exists.');
  if (destinationParentId === id) throw new Error('A folder cannot be moved into itself.');
  if (destinationParentId) {
    const destination = await readWorkspaceFile(destinationParentId, scope);
    if (!destination || destination.type !== 'folder') throw new Error('Choose an existing destination folder.');
  }
  let ancestor = destinationParentId;
  while (ancestor) {
    if (ancestor === id) throw new Error('A folder cannot be moved into one of its own subfolders.');
    const parent = await readWorkspaceFile(ancestor, scope);
    ancestor = parent?.parentId ?? null;
  }
  const siblings = await listWorkspaceEntries(destinationParentId, scope);
  if (siblings.some((item) => item.id !== id && item.name.toLocaleLowerCase() === entry.name.toLocaleLowerCase())) {
    throw new Error('An item with that name already exists in the destination folder.');
  }
  const moved = { ...entry, parentId: destinationParentId, updatedAt: Date.now() };
  delete moved.originalParentId;
  await withStore('readwrite', (store) => store.put(moved), scope);
}

export async function copyWorkspaceEntry(id: string, destinationParentId: string | null, scope = 'guest'): Promise<WorkspaceEntry> {
  const source = await readWorkspaceFile(id, scope);
  if (!source) throw new Error('This workspace item no longer exists.');
  if (destinationParentId) {
    const destination = await readWorkspaceFile(destinationParentId, scope);
    if (!destination || destination.type !== 'folder') throw new Error('Choose an existing destination folder.');
  }
  async function copyTree(entry: WorkspaceEntry, parentId: string | null): Promise<WorkspaceEntry> {
    const siblings = await listWorkspaceEntries(parentId, scope);
    if (siblings.some((item) => item.name.toLocaleLowerCase() === entry.name.toLocaleLowerCase())) {
      throw new Error('An item with that name already exists in the destination folder.');
    }
    const clone: WorkspaceEntry = {
      ...entry,
      id: crypto.randomUUID(),
      parentId,
      updatedAt: Date.now(),
      originalParentId: undefined,
    };
    await withStore('readwrite', (store) => store.add(clone), scope);
    if (entry.type === 'folder') {
      const children = await listWorkspaceEntries(entry.id, scope);
      for (const child of children) await copyTree(child, clone.id);
    }
    return clone;
  }
  return copyTree(source, destinationParentId);
}

export async function ensureDefaultWorkspaceFolders(scope = 'guest'): Promise<void> {
  const existing = await listWorkspaceEntries(null, scope);
  const names = ['Documents', 'Downloads', 'Pictures', 'Music', 'Videos', 'Recycle Bin'];
  for (const name of names) {
    if (!existing.some((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      await createWorkspaceFolder(name, null, scope);
    }
  }
}
