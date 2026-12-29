import { useCallback, useEffect, useState, type DragEvent, type FormEvent } from 'react';
import {
  createWorkspaceFolder,
  copyWorkspaceEntry,
  ensureDefaultWorkspaceFolders,
  deleteWorkspaceEntry,
  moveWorkspaceEntry,
  permanentDeleteWorkspaceEntry,
  restoreWorkspaceEntry,
  listWorkspaceEntries,
  readWorkspaceFile,
  renameWorkspaceEntry,
  saveWorkspaceFile,
  type WorkspaceEntry,
} from './utils/workspace-store';

type Breadcrumb = { id: string | null; name: string };

export default function ExplorerApp({ userId }: { userId?: string }) {
  const scope = userId || 'guest';
  const [entries, setEntries] = useState<WorkspaceEntry[]>([]);
  const [rootFolders, setRootFolders] = useState<WorkspaceEntry[]>([]);
  const [path, setPath] = useState<Breadcrumb[]>([{ id: null, name: 'Home' }]);
  const [folderName, setFolderName] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [clipboard, setClipboard] = useState<{ id: string; mode: 'copy' | 'cut' } | null>(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const current = path[path.length - 1];
  const isRecycleBin = current.name === 'Recycle Bin';
  const visibleEntries = entries.filter((entry) => entry.name.toLocaleLowerCase().includes(searchQuery.trim().toLocaleLowerCase()));

  const refresh = useCallback(async () => {
    try {
      await ensureDefaultWorkspaceFolders(scope);
      const [items, rootItems] = await Promise.all([listWorkspaceEntries(current.id, scope), listWorkspaceEntries(null, scope)]);
      setEntries(items);
      setRootFolders(rootItems.filter((entry) => entry.type === 'folder'));
      setMessage('');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Workspace storage is unavailable.');
    }
  }, [current.id, scope]);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createFolder(event: FormEvent) {
    event.preventDefault();
    if (!folderName.trim()) return;
    setBusy(true);
    try {
      await createWorkspaceFolder(folderName, current.id, scope);
      setFolderName('');
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not create folder.');
    } finally { setBusy(false); }
  }

  async function pasteClipboard() {
    if (!clipboard || isRecycleBin) return;
    setBusy(true);
    try {
      if (clipboard.mode === 'copy') await copyWorkspaceEntry(clipboard.id, current.id, scope);
      else await moveWorkspaceEntry(clipboard.id, current.id, scope);
      setClipboard(null);
      await refresh();
      setMessage(clipboard.mode === 'copy' ? 'Item copied into this folder.' : 'Item moved into this folder.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not paste this item.');
    } finally { setBusy(false); }
  }

  async function restore(entry: WorkspaceEntry) {
    try {
      await restoreWorkspaceEntry(entry.id, scope);
      await refresh();
      setMessage(entry.name + ' restored to its original folder.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not restore this item.');
    }
  }

  async function permanentlyDelete(entry: WorkspaceEntry) {
    if (!window.confirm('Permanently delete "' + entry.name + '"? This cannot be undone.')) return;
    try {
      await permanentDeleteWorkspaceEntry(entry.id, scope);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not permanently delete this item.');
    }
  }

  function queueClipboard(entry: WorkspaceEntry, mode: 'copy' | 'cut') {
    setClipboard({ id: entry.id, mode });
    setMessage((mode === 'copy' ? 'Copied ' : 'Prepared to move ') + entry.name + '. Navigate to a destination and choose Paste.');
  }

  async function uploadFiles(files: FileList | File[]) {
    setBusy(true);
    let uploaded = 0;
    try {
      for (const file of Array.from(files)) {
        await saveWorkspaceFile(file, current.id, scope);
        uploaded += 1;
      }
      await refresh();
      setMessage(uploaded ? `${uploaded} file${uploaded === 1 ? '' : 's'} added to this workspace.` : '');
    } catch (error) {
      await refresh();
      setMessage(error instanceof Error ? error.message : 'Could not save the selected file.');
    } finally { setBusy(false); }
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.dataTransfer.files.length) void uploadFiles(event.dataTransfer.files);
  }

  async function download(entry: WorkspaceEntry) {
    try {
      const saved = await readWorkspaceFile(entry.id, scope);
      if (!saved?.blob) throw new Error('The saved file could not be read.');
      const url = URL.createObjectURL(saved.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = saved.name;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not download this file.');
    }
  }

  async function rename(entry: WorkspaceEntry) {
    const value = window.prompt('New name', entry.name);
    if (value === null || value.trim() === entry.name) return;
    try {
      await renameWorkspaceEntry(entry.id, value, scope);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not rename this item.');
    }
  }

  async function remove(entry: WorkspaceEntry) {
    if (!window.confirm(`Move "${entry.name}" to the Recycle Bin?`)) return;
    try {
      await deleteWorkspaceEntry(entry.id, scope);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not delete this item.');
    }
  }

  return (
    <div className="nexora-explorer" onDragOver={(event) => event.preventDefault()} onDrop={handleDrop}>
      <aside className="nexora-explorer-sidebar">
        <b>Quick access</b>
        {['Home', 'Documents', 'Downloads', 'Pictures', 'Music', 'Videos', 'Recycle Bin'].map((label) => {
          const folder = rootFolders.find((entry) => entry.name.toLocaleLowerCase() === label.toLocaleLowerCase());
          const selected = label === 'Home' ? current.id === null : current.id === folder?.id;
          return <button key={label} className={selected ? 'selected' : ''} onClick={() => setPath(label === 'Home' || !folder ? [{ id: null, name: 'Home' }] : [{ id: null, name: 'Home' }, { id: folder.id, name: folder.name }])}>{label}</button>;
        })}
        <p>Browser workspace</p>
      </aside>
      <section className="nexora-explorer-main">
        <div className="nexora-explorer-toolbar">
          <div className="nexora-breadcrumbs">
            {path.map((crumb, index) => <button key={crumb.id ?? 'root'} onClick={() => setPath(path.slice(0, index + 1))}>{crumb.name}</button>)}
          </div>
          <span>{entries.length} items</span>
        </div>
        <div className="nexora-explorer-actions">
          <form onSubmit={createFolder}>
            <input aria-label="New folder name" value={folderName} onChange={(event) => setFolderName(event.target.value)} placeholder="New folder name" maxLength={120} />
            <button type="submit" disabled={busy || !folderName.trim()}>New folder</button>
          </form>
          <input className="nexora-explorer-search" aria-label="Search this folder" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search this folder" />
          {clipboard && !isRecycleBin && <button type="button" disabled={busy} onClick={() => void pasteClipboard()}>Paste {clipboard.mode === 'cut' ? 'moved item' : 'copied item'}</button>}
          <label className="nexora-upload-button">Upload files<input type="file" multiple onChange={(event) => { if (event.target.files?.length) void uploadFiles(event.target.files); event.currentTarget.value = ''; }} /></label>
        </div>
        {message && <p className="nexora-explorer-message" role="status">{message}</p>}
        <div className="nexora-file-grid" aria-label="Workspace items">
          {visibleEntries.map((entry) => (
            <article className="nexora-file-card" key={entry.id}>
              <button className="nexora-file-open" onClick={() => entry.type === 'folder' ? setPath((items) => [...items, { id: entry.id, name: entry.name }]) : void download(entry)}>
                <span>{entry.type === 'folder' ? '📁' : '📄'}</span>
                <b>{entry.name}</b>
                <small>{entry.type === 'folder' ? 'Folder' : `${(entry.size / 1024).toFixed(1)} KB`}</small>
              </button>
              <div className="nexora-file-actions">{isRecycleBin ? <><button onClick={() => void restore(entry)}>Restore</button><button onClick={() => void permanentlyDelete(entry)}>Delete forever</button></> : <><button onClick={() => queueClipboard(entry, "copy")}>Copy</button><button onClick={() => queueClipboard(entry, "cut")}>Move</button><button onClick={() => void rename(entry)}>Rename</button><button onClick={() => void remove(entry)}>Delete</button></>}</div>
            </article>
          ))}
          {!visibleEntries.length && <div className="nexora-empty-folder"><span>▣</span><b>{entries.length ? 'No matching items' : isRecycleBin ? 'Recycle Bin is empty' : 'This folder is empty'}</b><small>{entries.length ? 'Try another search.' : isRecycleBin ? 'Deleted items will appear here until permanently removed.' : 'Upload files or create a folder. You can also drag files here.'}</small></div>}
        </div>
        <p className="nexora-storage-note">Files are stored in this browser profile using IndexedDB. This is not unrestricted access to your device's physical disk. File size limit: 25 MB per item.</p>
      </section>
    </div>
  );
}
