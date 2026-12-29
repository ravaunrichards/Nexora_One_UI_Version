import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { deleteWorkspaceEntry, ensureDefaultWorkspaceFolders, listWorkspaceEntries, readWorkspaceFile, saveWorkspaceFile, type WorkspaceEntry } from './utils/workspace-store';
import { isSupportedImage } from './utils/photo-library';

type Photo = WorkspaceEntry & { url: string };

export default function PhotosApp({ userId }: { userId?: string }) {
  const scope = userId || 'guest';
  const [photos, setPhotos] = useState<Photo[]>([]);
  const photoUrlsRef = useRef<string[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Your Pictures folder is ready for images.');
  const selected = useMemo(() => photos.find((photo) => photo.id === selectedId) ?? null, [photos, selectedId]);

  const refresh = useCallback(async () => {
    try {
      await ensureDefaultWorkspaceFolders(scope);
      const roots = await listWorkspaceEntries(null, scope);
      const pictures = roots.find((entry) => entry.type === 'folder' && entry.name.toLocaleLowerCase() === 'pictures');
      if (!pictures) { setPhotos([]); return; }
      const entries = (await listWorkspaceEntries(pictures.id, scope)).filter((entry) => entry.type === 'file' && isSupportedImage(entry));
      const loaded = await Promise.all(entries.map(async (entry) => {
        const saved = await readWorkspaceFile(entry.id, scope);
        if (!saved?.blob || !isSupportedImage(saved)) return null;
        return { ...saved, url: URL.createObjectURL(saved.blob) } as Photo;
      }));
      const next = loaded.filter((photo): photo is Photo => photo !== null);
      photoUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      photoUrlsRef.current = next.map((photo) => photo.url);
      setPhotos(next);
      setSelectedId((current) => current && next.some((photo) => photo.id === current) ? current : null);
      setMessage(next.length ? `${next.length} image${next.length === 1 ? '' : 's'} in Pictures.` : 'No photos yet. Import images to get started.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'The Pictures library could not be loaded.');
    }
  }, [scope]);

  useEffect(() => {
    void refresh();
    return () => { photoUrlsRef.current.forEach((url) => URL.revokeObjectURL(url)); photoUrlsRef.current = []; };
  // Refresh is scoped to the active identity. The cleanup releases the current image URLs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scope]);

  async function importImages(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    event.target.value = '';
    if (!files.length) return;
    setBusy(true);
    let imported = 0;
    const rejected: string[] = [];
    try {
      const roots = await listWorkspaceEntries(null, scope);
      const pictures = roots.find((entry) => entry.type === 'folder' && entry.name.toLocaleLowerCase() === 'pictures');
      if (!pictures) throw new Error('The Pictures folder is unavailable.');
      for (const file of files) {
        if (!isSupportedImage({ name: file.name, mimeType: file.type })) { rejected.push(file.name); continue; }
        try { await saveWorkspaceFile(file, pictures.id, scope); imported += 1; }
        catch (error) { rejected.push(file.name + (error instanceof Error ? ': ' + error.message : '')); }
      }
      await refresh();
      setMessage([imported ? `Imported ${imported} image${imported === 1 ? '' : 's'}.` : '', rejected.length ? `Skipped: ${rejected.join('; ')}` : ''].filter(Boolean).join(' '));
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Image import failed.');
    } finally { setBusy(false); }
  }

  async function moveToRecycleBin(photo: Photo) {
    if (!window.confirm(`Move "${photo.name}" to the Recycle Bin?`)) return;
    try {
      await deleteWorkspaceEntry(photo.id, scope);
      setSelectedId(null);
      await refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not remove this image.');
    }
  }

  function download(photo: Photo) {
    const anchor = document.createElement('a');
    anchor.href = photo.url;
    anchor.download = photo.name;
    anchor.click();
  }

  return <div className="nexora-photos">
    <header className="photos-toolbar">
      <div><h2>Photos</h2><p>Images saved in your NEXORA Pictures workspace.</p></div>
      <label className={busy ? 'photos-import disabled' : 'photos-import'}>＋ Import images<input type="file" accept="image/jpeg,image/png,image/gif,image/webp,image/avif,image/bmp" multiple disabled={busy} onChange={importImages} /></label>
    </header>
    <p className="photos-status" role="status">{message}</p>
    {selected ? <section className="photo-viewer" aria-label={`Preview of ${selected.name}`}>
      <div className="photo-viewer-heading"><button onClick={() => setSelectedId(null)}>← All photos</button><b>{selected.name}</b><button onClick={() => download(selected)}>Download</button><button onClick={() => void moveToRecycleBin(selected)}>Move to Recycle Bin</button></div>
      <img src={selected.url} alt={selected.name} />
      <small>{(selected.size / 1024).toFixed(1)} KB · {new Date(selected.updatedAt).toLocaleString()}</small>
    </section> : <div className="photos-grid">
      {photos.map((photo) => <button className="photo-card" key={photo.id} onClick={() => setSelectedId(photo.id)} aria-label={`View ${photo.name}`}>
        <img src={photo.url} alt="" loading="lazy" />
        <span>{photo.name}</span>
      </button>)}
      {!photos.length && <div className="photos-empty"><span>▧</span><b>Your photo library is empty</b><p>Import JPG, PNG, GIF, WebP, AVIF or BMP images. Imported files are stored in this browser's NEXORA workspace.</p></div>}
    </div>}
    <footer className="photos-footnote">Photos use the same per-user browser workspace as NEXORA Explorer. Images are not uploaded to a server or synchronized between devices. SVG files are excluded for safer previewing.</footer>
  </div>;
}
