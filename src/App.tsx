import { evaluateExpression } from './utils/arithmetic.js';
import ExplorerApp from './ExplorerApp';
import ClockApp from './ClockApp';
import CalendarApp from './CalendarApp';
import PaintApp from './PaintApp';
import PhotosApp from './PhotosApp';
import MediaPlayerApp from './MediaPlayerApp';
import CameraApp from './CameraApp';
import SnippingToolApp from './SnippingToolApp';
import VoiceRecorderApp from './VoiceRecorderApp';
import StandaloneAuthScreen from './StandaloneAuthScreen';
import { clearTikoraBridgeSession, loadNexoraSettings, restoreStandaloneSession, saveNexoraSettings, signOutStandalone, verifyTikoraBridgeSession, type NexoraAuthUser } from './services/supabase-auth';
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { clampWindowPosition, clampWindowSize, cycleWindowId } from './utils/window-manager';
import { filterApplications } from './utils/app-search';
import { appearanceStorageKey, DEFAULT_APPEARANCE, normalizeAppearanceSettings, type AppearanceSettings } from './utils/appearance-settings';
import './desktop-viewport.css';

type EditionId = string;
type AppId = 'explorer' | 'settings' | 'notepad' | 'calculator' | 'about' | 'task-manager' | 'clock' | 'calendar' | 'paint' | 'photos' | 'media-player' | 'camera' | 'snipping-tool' | 'voice-recorder';
type WindowState = { id: number; app: AppId; title: string; minimized: boolean; maximized: boolean; x: number; y: number; width: number; height: number; desktopId: number };
type VirtualDesktop = { id: number; name: string };
type PointerOperation = { id: number; pointerId: number; mode: 'move' | 'resize'; startX: number; startY: number; originX: number; originY: number; originWidth: number; originHeight: number };

const editions: { id: EditionId; name: string; subtitle: string }[] = [
  { id: 'nexora-11', name: 'NEXORA 11', subtitle: 'Default modern NEXORA edition' },
  { id: 'nexora-11-home', name: 'NEXORA 11 Home', subtitle: 'Windows 11 Home reference profile' },
  { id: 'nexora-11-home-single-language', name: 'NEXORA 11 Home Single Language', subtitle: 'Single-language Home reference profile' },
  { id: 'nexora-11-pro', name: 'NEXORA 11 Pro', subtitle: 'Professional productivity reference profile' },
  { id: 'nexora-11-pro-n', name: 'NEXORA 11 Pro N', subtitle: 'Professional N reference profile' },
  { id: 'nexora-11-pro-education', name: 'NEXORA 11 Pro Education', subtitle: 'Education professional reference profile' },
  { id: 'nexora-11-education', name: 'NEXORA 11 Education', subtitle: 'Education reference profile' },
  { id: 'nexora-11-enterprise', name: 'NEXORA 11 Enterprise', subtitle: 'Enterprise reference profile' },
  { id: 'nexora-11-enterprise-n', name: 'NEXORA 11 Enterprise N', subtitle: 'Enterprise N reference profile' },
  { id: 'nexora-11-pro-workstations', name: 'NEXORA 11 Pro for Workstations', subtitle: 'Workstation reference profile' },
  { id: 'nexora-11-enterprise-ltsc', name: 'NEXORA 11 Enterprise LTSC', subtitle: 'Long-term servicing reference profile' },
  { id: 'nexora-11-iot-enterprise', name: 'NEXORA 11 IoT Enterprise', subtitle: 'IoT enterprise reference profile' },
  { id: 'nexora-11-se', name: 'NEXORA 11 SE', subtitle: 'Education-focused SE reference profile' },
  { id: 'nexora-10', name: 'NEXORA 10', subtitle: 'Windows 10 generation profile' },
  { id: 'nexora-10-home', name: 'NEXORA 10 Home', subtitle: 'Windows 10 Home reference profile' },
  { id: 'nexora-10-home-single-language', name: 'NEXORA 10 Home Single Language', subtitle: 'Windows 10 single-language Home reference profile' },
  { id: 'nexora-10-pro', name: 'NEXORA 10 Pro', subtitle: 'Windows 10 Professional reference profile' },
  { id: 'nexora-10-pro-n', name: 'NEXORA 10 Pro N', subtitle: 'Windows 10 Pro N reference profile' },
  { id: 'nexora-10-pro-education', name: 'NEXORA 10 Pro Education', subtitle: 'Windows 10 Pro Education reference profile' },
  { id: 'nexora-10-education', name: 'NEXORA 10 Education', subtitle: 'Windows 10 Education reference profile' },
  { id: 'nexora-10-enterprise', name: 'NEXORA 10 Enterprise', subtitle: 'Windows 10 Enterprise reference profile' },
  { id: 'nexora-10-enterprise-n', name: 'NEXORA 10 Enterprise N', subtitle: 'Windows 10 Enterprise N reference profile' },
  { id: 'nexora-10-pro-workstations', name: 'NEXORA 10 Pro for Workstations', subtitle: 'Windows 10 workstation reference profile' },
  { id: 'nexora-10-enterprise-ltsc', name: 'NEXORA 10 Enterprise LTSC', subtitle: 'Windows 10 LTSC reference profile' },
  { id: 'nexora-10-iot-enterprise', name: 'NEXORA 10 IoT Enterprise', subtitle: 'Windows 10 IoT reference profile' },
  { id: 'nexora-10-s-mode', name: 'NEXORA 10 S Mode', subtitle: 'Windows 10 S Mode reference profile' },
  { id: 'nexora-8', name: 'NEXORA 8 / 8.1', subtitle: 'Windows 8 generation profile' },
  { id: 'nexora-8-standard', name: 'NEXORA 8 Standard', subtitle: 'Windows 8 Standard reference profile' },
  { id: 'nexora-8-pro', name: 'NEXORA 8 Pro', subtitle: 'Windows 8 Pro reference profile' },
  { id: 'nexora-8-enterprise', name: 'NEXORA 8 Enterprise', subtitle: 'Windows 8 Enterprise reference profile' },
  { id: 'nexora-8-single-language', name: 'NEXORA 8 Single Language', subtitle: 'Windows 8 Single Language reference profile' },
  { id: 'nexora-8-pro-media-center', name: 'NEXORA 8 Pro with Media Center', subtitle: 'Windows 8 media center reference profile' },
  { id: 'nexora-7', name: 'NEXORA 7', subtitle: 'Windows 7 generation profile' },
  { id: 'nexora-7-starter', name: 'NEXORA 7 Starter', subtitle: 'Windows 7 Starter reference profile' },
  { id: 'nexora-7-home-basic', name: 'NEXORA 7 Home Basic', subtitle: 'Windows 7 Home Basic reference profile' },
  { id: 'nexora-7-home-premium', name: 'NEXORA 7 Home Premium', subtitle: 'Windows 7 Home Premium reference profile' },
  { id: 'nexora-7-professional', name: 'NEXORA 7 Professional', subtitle: 'Windows 7 Professional reference profile' },
  { id: 'nexora-7-enterprise', name: 'NEXORA 7 Enterprise', subtitle: 'Windows 7 Enterprise reference profile' },
  { id: 'nexora-7-ultimate', name: 'NEXORA 7 Ultimate', subtitle: 'Windows 7 Ultimate reference profile' },
  { id: 'nexora-vista', name: 'NEXORA Vista', subtitle: 'Windows Vista generation profile' },
  { id: 'nexora-vista-starter', name: 'NEXORA Vista Starter', subtitle: 'Vista Starter reference profile' },
  { id: 'nexora-vista-home-basic', name: 'NEXORA Vista Home Basic', subtitle: 'Vista Home Basic reference profile' },
  { id: 'nexora-vista-home-premium', name: 'NEXORA Vista Home Premium', subtitle: 'Vista Home Premium reference profile' },
  { id: 'nexora-vista-business', name: 'NEXORA Vista Business', subtitle: 'Vista Business reference profile' },
  { id: 'nexora-vista-enterprise', name: 'NEXORA Vista Enterprise', subtitle: 'Vista Enterprise reference profile' },
  { id: 'nexora-vista-ultimate', name: 'NEXORA Vista Ultimate', subtitle: 'Vista Ultimate reference profile' },
  { id: 'nexora-xp', name: 'NEXORA XP', subtitle: 'Windows XP generation profile' },
  { id: 'nexora-xp-home', name: 'NEXORA XP Home', subtitle: 'XP Home reference profile' },
  { id: 'nexora-xp-professional', name: 'NEXORA XP Professional', subtitle: 'XP Professional reference profile' },
  { id: 'nexora-xp-media-center', name: 'NEXORA XP Media Center', subtitle: 'XP Media Center reference profile' },
  { id: 'nexora-xp-tablet', name: 'NEXORA XP Tablet PC', subtitle: 'XP Tablet PC reference profile' },
  { id: 'nexora-xp-starter', name: 'NEXORA XP Starter', subtitle: 'XP Starter reference profile' },
  { id: 'nexora-xp-x64', name: 'NEXORA XP Professional x64', subtitle: 'XP Professional x64 reference profile' },
  { id: 'nexora-2000', name: 'NEXORA 2000', subtitle: 'Windows 2000 generation profile' },
  { id: 'nexora-2000-professional', name: 'NEXORA 2000 Professional', subtitle: 'Windows 2000 Professional reference profile' },
  { id: 'nexora-2000-server', name: 'NEXORA 2000 Server', subtitle: 'Windows 2000 Server reference profile' },
  { id: 'nexora-2000-advanced-server', name: 'NEXORA 2000 Advanced Server', subtitle: 'Windows 2000 Advanced Server reference profile' },
  { id: 'nexora-2000-datacenter', name: 'NEXORA 2000 Datacenter Server', subtitle: 'Windows 2000 Datacenter reference profile' },
  { id: 'nexora-me', name: 'NEXORA ME', subtitle: 'Windows ME generation profile' },
  { id: 'nexora-98', name: 'NEXORA 98', subtitle: 'Windows 98 generation profile' },
  { id: 'nexora-95', name: 'NEXORA 95', subtitle: 'Windows 95 generation profile' },
  { id: 'nexora-nt', name: 'NEXORA NT', subtitle: 'Windows NT generation profile' },
  { id: 'nexora-3', name: 'NEXORA 3.x', subtitle: 'Windows 3.x generation profile' },
  { id: 'nexora-classic', name: 'NEXORA Classic', subtitle: 'Original minimal retro workspace' },
];

const applications: { id: AppId; name: string; icon: string; description: string }[] = [
  { id: 'explorer', name: 'NEXORA Explorer', icon: '▣', description: 'Browse your NEXORA workspace' },
  { id: 'settings', name: 'Settings', icon: '⚙', description: 'Personalize your environment' },
  { id: 'notepad', name: 'Notepad', icon: '▤', description: 'Write and save local notes' },
  { id: 'calculator', name: 'Calculator', icon: '＋', description: 'Perform quick calculations' },
  { id: 'task-manager', name: 'Task Manager', icon: '▥', description: 'View open NEXORA windows' },
  { id: 'about', name: 'About NEXORA', icon: '✦', description: 'System information and capabilities' },
  { id: 'clock', name: 'Clock', icon: '◷', description: 'Local clock, stopwatch and countdown timer' },
  { id: 'calendar', name: 'Calendar', icon: '▦', description: 'Calendar and personal event reminders' },
  { id: 'paint', name: 'Paint', icon: '▧', description: 'Draw with mouse, pointer or touch and export PNG' },
  { id: 'photos', name: 'Photos', icon: '▣', description: 'Browse, preview and manage workspace images' },
  { id: 'media-player', name: 'Media Player', icon: '♫', description: 'Play audio and video from your workspace' },
  { id: 'camera', name: 'Camera', icon: '◎', description: 'Take photos and record videos' },
  { id: 'snipping-tool', name: 'Snipping Tool', icon: '▧', description: 'Capture a screen, window or tab' },
  { id: 'voice-recorder', name: 'Voice Recorder', icon: '🎙', description: 'Record audio to your Music folder' }
];

const notesKey = 'nexora.workspace.notes.v1';
const tikoraOrigin = 'https://tikora-frontend-v2-tgs5.onrender.com';
type BridgeSession = { userId: string; displayName: string; username: string; avatarUrl: string };

function readNotes(userId?: string): string {
  try { return localStorage.getItem(userId ? `${notesKey}:${userId}` : `${notesKey}:guest`) ?? ''; } catch { return ''; }
}

function readAppearance(userId?: string): AppearanceSettings {
  try {
    const saved = localStorage.getItem(appearanceStorageKey(userId));
    return normalizeAppearanceSettings(saved ? JSON.parse(saved) : null);
  } catch { return { ...DEFAULT_APPEARANCE }; }
}

function editionStorageKey(userId?: string): string { return 'nexora.workspace.edition.v1:' + (userId || 'guest'); }

function readEdition(userId?: string): EditionId {
  try {
    const value = localStorage.getItem(editionStorageKey(userId));
    return editions.some((edition) => edition.id === value) ? value as EditionId : 'nexora-11';
  } catch { return 'nexora-11'; }
}

export default function App() {
  const [edition, setEdition] = useState<EditionId>(readEdition);
  const [bridgeSession, setBridgeSession] = useState<BridgeSession | null>(null);
  const [standaloneUser, setStandaloneUser] = useState<NexoraAuthUser | null>(null);
  const [standaloneAuthReady, setStandaloneAuthReady] = useState(window.parent !== window);
  const [settingsLoadedFor, setSettingsLoadedFor] = useState<string | null>(null);
  const [settingsSyncStatus, setSettingsSyncStatus] = useState('Checking cloud preferences…');
  const [loadedWorkspaceOwner, setLoadedWorkspaceOwner] = useState('guest');
  const [appearance, setAppearance] = useState<AppearanceSettings>(() => readAppearance());
  const [loadedAppearanceOwner, setLoadedAppearanceOwner] = useState('guest');
  const [loadedEditionOwner, setLoadedEditionOwner] = useState('guest');
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [nextId, setNextId] = useState(1);
  const [desktops, setDesktops] = useState<VirtualDesktop[]>([{ id: 1, name: 'Desktop 1' }]);
  const [activeDesktopId, setActiveDesktopId] = useState(1);
  const [nextDesktopId, setNextDesktopId] = useState(2);
  const desktopRef = useRef<HTMLElement | null>(null);
  const pointerOperationRef = useRef<PointerOperation | null>(null);
  const [startOpen, setStartOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [notes, setNotes] = useState(() => readNotes());
  const [calculatorValue, setCalculatorValue] = useState('0');
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [quickSettings, setQuickSettings] = useState({ network: false, bluetooth: false, focus: false, nightLight: false, batterySaver: false });
  const [brightness, setBrightness] = useState(80);
  const [isFullscreen, setIsFullscreen] = useState(Boolean(document.fullscreenElement));
  const activeUserId = bridgeSession?.userId ?? standaloneUser?.id ?? null;

  async function toggleFullscreen() {
    const enabled = !document.fullscreenElement;
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'NEXORA_FULLSCREEN_REQUEST', enabled }, tikoraOrigin);
    }
    try {
      if (enabled) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
      else await document.exitFullscreen();
    } catch {
      // The TIKORA host can provide immersive iframe mode when browser fullscreen is unavailable.
      if (window.parent !== window) {
        window.parent.postMessage({ type: 'NEXORA_FULLSCREEN_REQUEST', enabled }, tikoraOrigin);
      }
    }
  }

  useEffect(() => {
    const syncFullscreen = () => {
      const enabled = Boolean(document.fullscreenElement);
      setIsFullscreen(enabled);
      if (window.parent !== window) {
        window.parent.postMessage({ type: 'NEXORA_FULLSCREEN_REQUEST', enabled }, tikoraOrigin);
      }
    };
    document.addEventListener('fullscreenchange', syncFullscreen);
    return () => document.removeEventListener('fullscreenchange', syncFullscreen);
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => { if (startOpen) searchInputRef.current?.focus(); }, [startOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { setStartOpen(false); setQuickOpen(false); setNotificationsOpen(false); }
      if (event.altKey && event.key === 'Tab') {
        event.preventDefault();
        const ids = windows.filter((item) => item.desktopId === activeDesktopId && !item.minimized).map((item) => item.id);
        const next = cycleWindowId(ids, activeId);
        if (next !== null) setActiveId(next);
      }
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'e') { event.preventDefault(); launch('explorer'); }
      if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 's') { event.preventDefault(); setStartOpen((value) => !value); setQuickOpen(false); setNotificationsOpen(false); }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [windows, activeId, activeDesktopId]);

  useEffect(() => {
    if (window.parent !== window) return;
    let active = true;
    void restoreStandaloneSession().then((user) => { if (active) { setStandaloneUser(user); setStandaloneAuthReady(true); } }).catch(() => { if (active) { setStandaloneUser(null); setStandaloneAuthReady(true); } });
    const handleStorage = (event: StorageEvent) => {
      if (event.key === 'nexora.auth.session.v1') void restoreStandaloneSession().then((user) => { if (active) setStandaloneUser(user); }).catch(() => { if (active) setStandaloneUser(null); });
    };
    const handleAuthChange = (event: Event) => {
      if (active) setStandaloneUser((event as CustomEvent<NexoraAuthUser | null>).detail ?? null);
    };
    const handleFocus = () => {
      void restoreStandaloneSession().then((user) => { if (active) setStandaloneUser(user); }).catch(() => { if (active) setStandaloneUser(null); });
    };
    window.addEventListener('storage', handleStorage);
    window.addEventListener('nexora-auth-changed', handleAuthChange);
    window.addEventListener('focus', handleFocus);
    return () => {
      active = false;
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('nexora-auth-changed', handleAuthChange);
      window.removeEventListener('focus', handleFocus);
    };
  }, []);

  useEffect(() => {
    if (window.parent === window) return;
    const handleBridgeMessage = (event: MessageEvent) => {
      if (event.origin !== tikoraOrigin || event.source !== window.parent) return;
      const message = event.data as { type?: string; payload?: Partial<BridgeSession> & { accessToken?: string; expiresAt?: number } };
      if (message?.type === 'TIKORA_SIGNED_OUT') {
        clearTikoraBridgeSession();
        setBridgeSession(null);
        return;
      }
      if (message?.type === 'TIKORA_SESSION' && message.payload) {
        const payload = message.payload;
        if (typeof payload.userId !== 'string' || !payload.userId || typeof payload.accessToken !== 'string' || !payload.accessToken) return;
        if (typeof payload.expiresAt !== 'number' || payload.expiresAt <= Math.floor(Date.now() / 1000)) return;
        void verifyTikoraBridgeSession(payload.accessToken, payload.userId).then(() => {
          setBridgeSession({ userId: payload.userId!, displayName: typeof payload.displayName === 'string' ? payload.displayName : 'TIKORA user', username: typeof payload.username === 'string' ? payload.username : '', avatarUrl: typeof payload.avatarUrl === 'string' ? payload.avatarUrl : '' });
          window.parent.postMessage({ type: 'NEXORA_SESSION_VERIFIED', userId: payload.userId }, tikoraOrigin);
        }).catch(() => {
          clearTikoraBridgeSession();
          setBridgeSession(null);
          window.parent.postMessage({ type: 'NEXORA_SESSION_REJECTED' }, tikoraOrigin);
        });
      }
    };
    window.addEventListener('message', handleBridgeMessage);
    window.parent.postMessage({ type: 'NEXORA_READY', version: 1 }, tikoraOrigin);
    return () => window.removeEventListener('message', handleBridgeMessage);
  }, []);

  useEffect(() => {
    setNotes(readNotes(activeUserId ?? undefined));
    setLoadedWorkspaceOwner(activeUserId ?? 'guest');
    setAppearance(readAppearance(activeUserId ?? undefined));
    setLoadedAppearanceOwner(activeUserId ?? 'guest');
    setEdition(readEdition(activeUserId ?? undefined));
    setLoadedEditionOwner(activeUserId ?? 'guest');
  }, [activeUserId]);

  useEffect(() => {
    if (loadedWorkspaceOwner !== (activeUserId ?? 'guest')) return;
    try { localStorage.setItem(activeUserId ? `${notesKey}:${activeUserId}` : `${notesKey}:guest`, notes); } catch { /* Storage may be unavailable in private or restricted contexts. */ }
  }, [notes, activeUserId, loadedWorkspaceOwner]);

  useEffect(() => {
    if (loadedEditionOwner !== (activeUserId ?? 'guest')) return;
    try { localStorage.setItem(editionStorageKey(activeUserId ?? undefined), edition); } catch { /* Edition remains active for this session. */ }
  }, [edition, activeUserId, loadedEditionOwner]);

  useEffect(() => {
    if (loadedAppearanceOwner !== (activeUserId ?? 'guest')) return;
    try { localStorage.setItem(appearanceStorageKey(activeUserId ?? undefined), JSON.stringify(appearance)); } catch { /* Appearance remains active for this session. */ }
  }, [appearance, activeUserId, loadedAppearanceOwner]);

  useEffect(() => {
    if (!activeUserId) { setSettingsLoadedFor(null); setSettingsSyncStatus('Sign in to sync NEXORA preferences.'); return; }
    let active = true;
    setSettingsLoadedFor(null);
    setSettingsSyncStatus('Loading cloud preferences…');
    void loadNexoraSettings(activeUserId).then((record) => {
      if (!active) return;
      if (record) {
        if (editions.some((item) => item.id === record.edition)) setEdition(record.edition);
        setAppearance(normalizeAppearanceSettings(record.appearance));
      }
      setSettingsLoadedFor(activeUserId);
      setSettingsSyncStatus('Cloud preferences synced');
    }).catch(() => { if (active) setSettingsSyncStatus('Cloud preferences unavailable; existing browser preferences are retained.'); });
    return () => { active = false; };
  }, [activeUserId]);

  useEffect(() => {
    if (!activeUserId || settingsLoadedFor !== activeUserId) return;
    const timer = window.setTimeout(() => {
      void saveNexoraSettings(activeUserId, edition, appearance as unknown as Record<string, unknown>)
        .then(() => setSettingsSyncStatus('Cloud preferences synced'))
        .catch(() => setSettingsSyncStatus('Cloud save failed; browser preferences are retained.'));
    }, 650);
    return () => window.clearTimeout(timer);
  }, [activeUserId, settingsLoadedFor, edition, appearance]);

  const activeEdition = useMemo(() => editions.find((item) => item.id === edition) ?? editions[0], [edition]);

  function launch(app: AppId) {
    const existing = windows.find((item) => item.app === app);
    if (existing) {
      setActiveDesktopId(existing.desktopId);
      setWindows((items) => items.map((item) => item.id === existing.id ? { ...item, minimized: false } : item));
      setActiveId(existing.id);
    } else {
      const id = nextId;
      const title = applications.find((item) => item.id === app)?.name ?? 'Application';
      const bounds = desktopRef.current?.getBoundingClientRect();
      const viewportWidth = bounds?.width ?? window.innerWidth;
      const viewportHeight = bounds?.height ?? Math.max(280, window.innerHeight - 124);
      const width = Math.min(760, Math.max(320, viewportWidth - 140));
      const height = Math.min(560, Math.max(280, viewportHeight - 60));
      const index = windows.filter((item) => item.desktopId === activeDesktopId).length;
      const x = Math.min(110 + (index % 4) * 34, Math.max(0, viewportWidth - width - 12));
      const y = Math.min(76 + (index % 4) * 30, Math.max(0, viewportHeight - 100));
      setWindows((items) => [...items, { id, app, title, minimized: false, maximized: false, x, y, width, height, desktopId: activeDesktopId }]);
      setActiveId(id);
      setNextId((value) => value + 1);
    }
    setStartOpen(false);
    setQuickOpen(false);
    setNotificationsOpen(false);
  }

  function updateWindow(id: number, patch: Partial<WindowState>) {
    setWindows((items) => items.map((item) => item.id === id ? { ...item, ...patch } : item));
  }

  function closeWindow(id: number) {
    const remaining = windows.filter((item) => item.id !== id);
    setWindows(remaining);
    setActiveId((current) => current === id ? remaining.filter((item) => item.desktopId === activeDesktopId && !item.minimized).slice(-1)[0]?.id ?? null : current);
  }

  function beginWindowPointer(event: ReactPointerEvent<HTMLElement>, item: WindowState, mode: 'move' | 'resize') {
    if (mode === 'move' && (item.maximized || (event.target as HTMLElement).closest('button'))) return;
    event.preventDefault();
    event.stopPropagation();
    event.currentTarget.setPointerCapture(event.pointerId);
    pointerOperationRef.current = { id: item.id, pointerId: event.pointerId, mode, startX: event.clientX, startY: event.clientY, originX: item.x, originY: item.y, originWidth: item.width, originHeight: item.height };
    setActiveId(item.id);
  }

  function moveWindowPointer(event: ReactPointerEvent<HTMLElement>) {
    const operation = pointerOperationRef.current;
    const bounds = desktopRef.current?.getBoundingClientRect();
    if (!operation || operation.pointerId !== event.pointerId || !bounds) return;
    const deltaX = event.clientX - operation.startX;
    const deltaY = event.clientY - operation.startY;
    if (operation.mode === 'move') {
      const position = clampWindowPosition(operation.originX + deltaX, operation.originY + deltaY, bounds.width, bounds.height, operation.originWidth);
      updateWindow(operation.id, position);
    } else {
      const size = clampWindowSize(operation.originWidth + deltaX, operation.originHeight + deltaY, operation.originX, operation.originY, bounds.width, bounds.height);
      updateWindow(operation.id, size);
    }
  }

  function endWindowPointer(event: ReactPointerEvent<HTMLElement>) {
    if (pointerOperationRef.current?.pointerId === event.pointerId) pointerOperationRef.current = null;
  }

  function switchDesktop(id: number) {
    setActiveDesktopId(id);
    setActiveId(windows.filter((item) => item.desktopId === id && !item.minimized).slice(-1)[0]?.id ?? null);
  }

  function createDesktop() {
    if (desktops.length >= 4) return;
    const id = nextDesktopId;
    setDesktops((items) => [...items, { id, name: 'Desktop ' + id }]);
    setNextDesktopId((value) => value + 1);
    setActiveDesktopId(id);
    setActiveId(null);
  }

  function removeDesktop(id: number) {
    if (desktops.length <= 1) return;
    const fallback = desktops.find((item) => item.id !== id);
    if (!fallback) return;
    setWindows((items) => items.map((item) => item.desktopId === id ? { ...item, desktopId: fallback.id } : item));
    setDesktops((items) => items.filter((item) => item.id !== id));
    if (activeDesktopId === id) {
      setActiveDesktopId(fallback.id);
      setActiveId(windows.find((item) => item.desktopId === id && !item.minimized)?.id ?? null);
    }
  }

  function updateAppearance<K extends keyof AppearanceSettings>(key: K, value: AppearanceSettings[K]) {
    setAppearance((current) => ({ ...current, [key]: value }));
  }

  function toggleQuickSetting(key: keyof typeof quickSettings) {
    const nextValue = !quickSettings[key];
    setQuickSettings((current) => ({ ...current, [key]: !current[key] }));
    if (key === 'focus' && nextValue) setNotificationsOpen(false);
  }

  function openStartSearch() {
    setSearchQuery('');
    setStartOpen(true);
    setQuickOpen(false);
    setNotificationsOpen(false);
  }

  function evaluateCalculator() {
    try { setCalculatorValue(String(evaluateExpression(calculatorValue))); }
    catch { setCalculatorValue('Invalid expression'); }
  }

  if (window.parent === window && !standaloneAuthReady) return <main className="nexora-auth-screen"><p>Restoring your secure NEXORA session…</p></main>;
  if (window.parent === window && !standaloneUser) return <StandaloneAuthScreen onAuthenticated={(user) => { setStandaloneUser(user); setStandaloneAuthReady(true); }} />;
  if (window.parent !== window && !bridgeSession) return <main className="nexora-auth-screen"><section className="nexora-auth-card"><div className="nexora-auth-mark">N</div><h1>Connecting to TIKORA</h1><p className="nexora-auth-copy">Verifying your shared TIKORA account session securely…</p></section></main>;

  return (
    <main className={`nexora-shell ${edition}`}>
      <div className="desktop-topline">
        <div className="brand-lockup"><span className="brand-mark">N</span><span><b>NEXORA</b><small>OPERATING ENVIRONMENT</small></span></div>
        <div className="topline-actions">
          {bridgeSession ? <span className="identity-chip" title={bridgeSession.username ? '@' + bridgeSession.username : bridgeSession.userId}>{bridgeSession.avatarUrl ? <img src={bridgeSession.avatarUrl} alt="" /> : <span className="identity-initial">{bridgeSession.displayName.slice(0, 1).toUpperCase()}</span>}<span>{bridgeSession.displayName}</span><button onClick={() => window.parent.postMessage({ type: 'NEXORA_SIGNOUT_REQUEST' }, tikoraOrigin)}>Sign out</button></span> : standaloneUser ? <span className="identity-chip" title={standaloneUser.email || standaloneUser.id}><span className="identity-initial">{String(standaloneUser.user_metadata?.display_name ?? standaloneUser.email ?? 'N').slice(0,1).toUpperCase()}</span><span>{String(standaloneUser.user_metadata?.display_name ?? standaloneUser.email ?? 'NEXORA user')}</span><button onClick={() => { void signOutStandalone().finally(() => setStandaloneUser(null)); }}>Sign out</button></span> : <span className="identity-chip">Connecting to TIKORA…</span>}
          <div className="edition-pill">{activeEdition.name}</div><button className="desktop-fullscreen-toggle" onClick={toggleFullscreen} aria-label={isFullscreen ? "Exit full screen" : "Enter full screen"} title={isFullscreen ? "Exit full screen" : "Enter full screen"}>{isFullscreen ? "↙" : "⛶"}</button>
        </div>
      </div>

      <section ref={desktopRef} className="desktop" style={{ filter: "brightness(" + ((quickSettings.batterySaver ? Math.min(brightness, 60) : brightness) / 100) + ")" + (quickSettings.nightLight ? " sepia(.14)" : "") }} aria-label={"NEXORA desktop — " + (desktops.find((item) => item.id === activeDesktopId)?.name ?? "Desktop " + activeDesktopId)} onClick={() => { setStartOpen(false); setQuickOpen(false); setNotificationsOpen(false); }}>
        <div className="desktop-icons">
          {applications.slice(0, 5).map((app) => (
            <button className="desktop-icon" key={app.id} onClick={(event) => { event.stopPropagation(); launch(app.id); }}>
              <span>{app.icon}</span><small>{app.name}</small>
            </button>
          ))}
        </div>

        {windows.filter((item) => item.desktopId === activeDesktopId).map((item, index) => !item.minimized && (
          <section
            className={`app-window ${item.maximized ? 'maximized' : ''} ${activeId === item.id ? 'focused' : ''}`}
            key={item.id}
            style={{ zIndex: activeId === item.id ? 50 : 10 + index, left: item.maximized ? 12 : item.x, top: item.maximized ? 12 : item.y, width: item.maximized ? undefined : item.width, height: item.maximized ? undefined : item.height }}
            onPointerDown={() => setActiveId(item.id)}
            aria-label={item.title}
          >
            <header className="window-titlebar" onPointerDown={(event) => beginWindowPointer(event, item, "move")} onPointerMove={moveWindowPointer} onPointerUp={endWindowPointer} onPointerCancel={endWindowPointer} onDoubleClick={(event) => { if (!(event.target as HTMLElement).closest("button")) updateWindow(item.id, { maximized: !item.maximized }); }}>
              <span>{applications.find((app) => app.id === item.app)?.icon}　{item.title}</span>
              <div className="window-actions">
                <button aria-label="Minimize" onClick={() => updateWindow(item.id, { minimized: true })}>−</button>
                <button aria-label="Maximize or restore" onClick={() => updateWindow(item.id, { maximized: !item.maximized })}>□</button>
                <button className="close-window" aria-label="Close" onClick={() => closeWindow(item.id)}>×</button>
              </div>
            </header>
            <div className="window-content">
              {item.app === 'explorer' && <ExplorerApp userId={activeUserId ?? undefined} />}
              {item.app === 'clock' && <ClockApp />}
              {item.app === 'calendar' && <CalendarApp userId={activeUserId ?? undefined} />}
              {item.app === 'paint' && <PaintApp />}
              {item.app === 'photos' && <PhotosApp userId={activeUserId ?? undefined} />}
              {item.app === 'media-player' && <MediaPlayerApp userId={activeUserId ?? undefined} />}
              {item.app === 'camera' && <CameraApp userId={activeUserId ?? undefined} />}
              {item.app === 'snipping-tool' && <SnippingToolApp userId={activeUserId ?? undefined} />}
              {item.app === 'voice-recorder' && <VoiceRecorderApp userId={activeUserId ?? undefined} />}
              {item.app === 'settings' && <div className="settings-view"><h2>Personalization</h2><p>Choose how NEXORA looks in this browser workspace.</p><section className="settings-section"><h3>Theme</h3><div className="setting-choice-row"><button className={appearance.theme === 'dark' ? 'setting-choice selected' : 'setting-choice'} aria-pressed={appearance.theme === 'dark'} onClick={() => updateAppearance('theme', 'dark')}>Dark</button><button className={appearance.theme === 'light' ? 'setting-choice selected' : 'setting-choice'} aria-pressed={appearance.theme === 'light'} onClick={() => updateAppearance('theme', 'light')}>Light</button></div></section><section className="settings-section"><h3>Wallpaper</h3><div className="wallpaper-choice-grid">{([{id:'aurora',label:'Aurora'},{id:'midnight',label:'Midnight'},{id:'ocean',label:'Ocean'},{id:'sunrise',label:'Sunrise'}] as const).map((option) => <button key={option.id} className={appearance.wallpaper === option.id ? 'wallpaper-choice selected' : 'wallpaper-choice'} aria-pressed={appearance.wallpaper === option.id} onClick={() => updateAppearance('wallpaper', option.id)}><span className={'wallpaper-swatch wallpaper-swatch-' + option.id} /><b>{option.label}</b></button>)}</div></section><section className="settings-section"><h3>Accent color</h3><div className="accent-choice-row">{([{id:'blue',label:'Blue'},{id:'violet',label:'Violet'},{id:'teal',label:'Teal'},{id:'orange',label:'Orange'}] as const).map((option) => <button key={option.id} className={'accent-choice accent-swatch-' + option.id + (appearance.accent === option.id ? ' selected' : '')} aria-label={option.label + ' accent'} aria-pressed={appearance.accent === option.id} onClick={() => updateAppearance('accent', option.id)} />)}</div></section><section className="settings-section"><h3>NEXORA edition</h3><p>Switch the original NEXORA edition profile. Your workspace files remain available.</p><div className="edition-grid">{editions.map((option) => <button className={edition === option.id ? 'edition-card selected' : 'edition-card'} key={option.id} onClick={() => setEdition(option.id)}><b>{option.name}</b><small>{option.subtitle}</small></button>)}</div></section><p className="muted-note">{settingsSyncStatus}. Appearance and edition preferences sync to your TIKORA account when connected; workspace files remain in this browser. They do not change your phone's system theme or wallpaper. Native device controls require a separately installed trusted companion.</p></div>}
              {item.app === 'notepad' && <div className="notepad-view"><div className="notepad-toolbar"><span>Saved automatically in this browser</span><button onClick={() => setNotes('')}>Clear note</button></div><textarea aria-label="NEXORA Notepad" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Start writing..." /></div>}
              {item.app === 'calculator' && <div className="calculator-view"><input aria-label="Calculator display" value={calculatorValue} onChange={(event) => setCalculatorValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') evaluateCalculator(); }} /><div className="calculator-keys">{['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','C','+','%','='].map((key) => <button key={key} onClick={() => key === '=' ? evaluateCalculator() : key === 'C' ? setCalculatorValue('0') : setCalculatorValue((value) => value === '0' ? key : value + (key === '×' ? '*' : key === '÷' ? '/' : key === '−' ? '-' : key))}>{key}</button>)}</div></div>}
              {item.app === 'task-manager' && <div className="task-view"><h2>Running applications</h2>{windows.map((entry) => <div className="task-row" key={entry.id}><span>{entry.title} · {desktops.find((desktop) => desktop.id === entry.desktopId)?.name ?? "Desktop"}</span><span>{entry.minimized ? 'Minimized' : 'Running'}</span><button onClick={() => closeWindow(entry.id)}>End task</button></div>)}</div>}
              {item.app === 'about' && <div className="about-view"><div className="about-symbol">N</div><h2>NEXORA OS</h2><p>{activeEdition.name} · Browser environment foundation</p><p>NEXORA is an original operating environment. Windows generations are references for interaction patterns, not bundled Microsoft software.</p><div className="capability-note"><b>Browser capability boundary</b><span>Physical shutdown, kernel drivers, unrestricted disk access, and native antivirus are not available to a normal web page. This build does not pretend otherwise.</span></div></div>}
            </div>
            {!item.maximized && <div className="window-resize-handle" role="separator" aria-label={"Resize " + item.title} onPointerDown={(event) => beginWindowPointer(event, item, "resize")} onPointerMove={moveWindowPointer} onPointerUp={endWindowPointer} onPointerCancel={endWindowPointer} />}
          </section>
        ))}
      </section>

      <footer className="taskbar">
        <button className={startOpen ? 'start-button active' : 'start-button'} onClick={() => { setStartOpen((value) => !value); setQuickOpen(false); setNotificationsOpen(false); }} aria-label="Open Start menu"><span className="start-glyph">✦</span></button>
        <button className="taskbar-search" onClick={openStartSearch}>⌕ <span>Search</span></button>
        <div className="virtual-desktop-switcher">{desktops.map((desktop) => <div className={desktop.id === activeDesktopId ? "virtual-desktop active" : "virtual-desktop"} key={desktop.id}><button aria-label={"Switch to " + desktop.name} onClick={() => switchDesktop(desktop.id)}>{desktop.name}</button>{desktops.length > 1 && <button className="remove-desktop" aria-label={"Close " + desktop.name} onClick={() => removeDesktop(desktop.id)}>×</button>}</div>)}<button className="add-desktop" aria-label="Add virtual desktop" title={desktops.length >= 4 ? "Maximum of four desktops" : "Add virtual desktop"} disabled={desktops.length >= 4} onClick={createDesktop}>+</button></div>
        <div className="taskbar-running">{windows.filter((item) => item.desktopId === activeDesktopId).map((item) => <button key={item.id} className={activeId === item.id ? 'taskbar-app active' : 'taskbar-app'} onClick={() => { updateWindow(item.id, { minimized: false }); setActiveId(item.id); }}>{applications.find((app) => app.id === item.app)?.icon}<span>{item.title}</span></button>)}</div>
        <div className="system-tray">
          <button onClick={() => { setQuickOpen((value) => !value); setStartOpen(false); setNotificationsOpen(false); }} aria-label="Quick settings">⌁</button>
          <button className="clock-button" disabled={quickSettings.focus} title={quickSettings.focus ? "Focus mode is on" : "Open notifications"} onClick={() => { setNotificationsOpen((value) => !value); setQuickOpen(false); setStartOpen(false); }}><span>{clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><small>{clock.toLocaleDateString()}</small></button>
        </div>
      </footer>

      {startOpen && <div className="start-panel" onClick={(event) => event.stopPropagation()}><div className="start-heading"><div><span className="avatar">N</span><div><b>NEXORA</b><small>{activeEdition.name}</small></div></div><button onClick={() => launch('settings')}>⚙</button></div><input ref={searchInputRef} className="start-search-input" aria-label="Search NEXORA apps" value={searchQuery} onChange={(event) => setSearchQuery(event.target.value)} placeholder="Search apps and settings" /><h3>{searchQuery.trim() ? "Search results" : "Pinned"}</h3><div className="start-app-grid">{filterApplications(applications, searchQuery).map((app) => <button key={app.id} onClick={() => launch(app.id)}><span>{app.icon}</span><small>{app.name}</small></button>)}</div>{filterApplications(applications, searchQuery).length === 0 && <p className="start-empty">No NEXORA apps match that search.</p>}<div className="start-bottom"><span>Workspace session</span><button onClick={() => { setStartOpen(false); setNotificationsOpen(true); }}>Power & session</button></div></div>}

      {quickOpen && <div className="quick-panel" aria-label="NEXORA session quick settings"><h3>Quick settings</h3><div className="quick-grid"><button aria-pressed={quickSettings.network} onClick={() => toggleQuickSetting("network")}>◉<small>Network</small></button><button aria-pressed={quickSettings.bluetooth} onClick={() => toggleQuickSetting("bluetooth")}>◌<small>Bluetooth</small></button><button aria-pressed={quickSettings.focus} onClick={() => toggleQuickSetting("focus")}>◐<small>Focus</small></button><button aria-pressed={quickSettings.nightLight} onClick={() => toggleQuickSetting("nightLight")}>☾<small>Night light</small></button><button aria-pressed={quickSettings.batterySaver} onClick={() => toggleQuickSetting("batterySaver")}>▰<small>Battery saver</small></button></div><label className="brightness-control">Desktop brightness <input type="range" min="20" max="100" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} /></label><p>Network and Bluetooth are session indicators only; they do not control host hardware. Brightness, Night Light, Focus, and Battery Saver affect the NEXORA interface only. Host volume and system device controls are unavailable in browser-only mode.</p></div>}

      {notificationsOpen && <div className="notification-panel"><div className="panel-heading"><h3>Notifications</h3><button onClick={() => setNotificationsOpen(false)}>×</button></div><div className="notification-empty">✦<b>You're all caught up</b><span>System alerts will appear here when available.</span></div><div className="power-actions"><button onClick={() => { setNotificationsOpen(false); launch('about'); }}>About this session</button><button onClick={() => { setWindows([]); setActiveId(null); setNotificationsOpen(false); }}>Close NEXORA windows</button>{window.parent !== window ? <button onClick={() => window.parent.postMessage({ type: 'NEXORA_CLOSE_REQUEST' }, tikoraOrigin)}>Exit NEXORA and return to TIKORA</button> : <p className="power-exit-note">Close this browser tab to exit standalone NEXORA.</p>}</div></div>}

      <div className="desktop-watermark">NEXORA OS · {activeEdition.name}</div>
    </main>
  );
}
