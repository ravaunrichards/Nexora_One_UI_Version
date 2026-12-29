export type WorkspaceEntry = {
  id: string;
  name: string;
  type: 'folder' | 'file';
  parentId: string | null;
  size: number;
  mimeType: string;
  updatedAt: number;
  blob?: Blob;
};

export const MAX_WORKSPACE_FILE_BYTES = 25 * 1024 * 1024;

export function normalizeEntryName(value: string): string {
  const raw = value.trim();
  if (raw.includes('/') || raw.includes(String.fromCharCode(92)) || raw.split('').some((character) => character.charCodeAt(0) < 32)) {
    throw new Error('Names cannot contain path separators or control characters.');
  }
  const name = raw.replace(/\\s+/g, ' ');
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

function openDatabase(): Promise<IDBDatabase> {
  if (!('indexedDB' in globalThis)) return Promise.reject(new Error('This browser does not support persistent workspace storage.'));
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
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

async function withStore<T>(mode: IDBTransactionMode, action: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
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

export async function listWorkspaceEntries(parentId: string | null): Promise<WorkspaceEntry[]> {
  const entries = await withStore('readonly', (store) => store.getAll());
  return sortWorkspaceEntries((entries as WorkspaceEntry[]).filter((entry) => entry.parentId === parentId));
}

export async function createWorkspaceFolder(nameInput: string, parentId: string | null): Promise<WorkspaceEntry> {
  const name = normalizeEntryName(nameInput);
  const siblings = await listWorkspaceEntries(parentId);
  if (siblings.some((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('A folder or file with that name already exists here.');
  }
  const entry: WorkspaceEntry = { id: crypto.randomUUID(), name, type: 'folder', parentId, size: 0, mimeType: '', updatedAt: Date.now() };
  await withStore('readwrite', (store) => store.add(entry));
  return entry;
}

export async function saveWorkspaceFile(file: File, parentId: string | null): Promise<WorkspaceEntry> {
  assertWorkspaceFileSize(file.size);
  const name = normalizeEntryName(file.name);
  const siblings = await listWorkspaceEntries(parentId);
  if (siblings.some((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('A folder or file with that name already exists here.');
  }
  const entry: WorkspaceEntry = { id: crypto.randomUUID(), name, type: 'file', parentId, size: file.size, mimeType: file.type, updatedAt: Date.now(), blob: file };
  await withStore('readwrite', (store) => store.add(entry));
  return entry;
}

export async function readWorkspaceFile(id: string): Promise<WorkspaceEntry | undefined> {
  return withStore('readonly', (store) => store.get(id)) as Promise<WorkspaceEntry | undefined>;
}

export async function renameWorkspaceEntry(id: string, nameInput: string): Promise<void> {
  const name = normalizeEntryName(nameInput);
  const current = await readWorkspaceFile(id);
  if (!current) throw new Error('This workspace item no longer exists.');
  const siblings = await listWorkspaceEntries(current.parentId);
  if (siblings.some((entry) => entry.id !== id && entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
    throw new Error('A folder or file with that name already exists here.');
  }
  await withStore('readwrite', (store) => store.put({ ...current, name, updatedAt: Date.now() }));
}

export async function deleteWorkspaceEntry(id: string): Promise<void> {
  const entry = await readWorkspaceFile(id);
  if (!entry) return;
  if (entry.type === 'folder') {
    const children = await listWorkspaceEntries(id);
    for (const child of children) await deleteWorkspaceEntry(child.id);
  }
  await withStore('readwrite', (store) => store.delete(id));
}

export async function ensureDefaultWorkspaceFolders(): Promise<void> {
  const existing = await listWorkspaceEntries(null);
  const names = ['Documents', 'Downloads', 'Pictures', 'Music', 'Videos'];
  for (const name of names) {
    if (!existing.some((entry) => entry.name.toLocaleLowerCase() === name.toLocaleLowerCase())) {
      await createWorkspaceFolder(name, null);
    }
  }
}
