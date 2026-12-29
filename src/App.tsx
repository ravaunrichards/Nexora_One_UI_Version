import { useEffect, useMemo, useState } from 'react';

type EditionId = 'nexora-11' | 'nexora-10' | 'nexora-8' | 'nexora-7' | 'nexora-classic';
type AppId = 'explorer' | 'settings' | 'notepad' | 'calculator' | 'about' | 'task-manager';
type WindowState = { id: number; app: AppId; title: string; minimized: boolean; maximized: boolean };

const editions: { id: EditionId; name: string; subtitle: string }[] = [
  { id: 'nexora-11', name: 'NEXORA 11', subtitle: 'Modern, focused workspace' },
  { id: 'nexora-10', name: 'NEXORA 10', subtitle: 'Familiar productivity desktop' },
  { id: 'nexora-8', name: 'NEXORA 8', subtitle: 'Tile-inspired workspace' },
  { id: 'nexora-7', name: 'NEXORA 7', subtitle: 'Classic glass-inspired desktop' },
  { id: 'nexora-classic', name: 'NEXORA Classic', subtitle: 'Minimal retro workspace' },
];

const applications: { id: AppId; name: string; icon: string; description: string }[] = [
  { id: 'explorer', name: 'NEXORA Explorer', icon: '▣', description: 'Browse your NEXORA workspace' },
  { id: 'settings', name: 'Settings', icon: '⚙', description: 'Personalize your environment' },
  { id: 'notepad', name: 'Notepad', icon: '▤', description: 'Write and save local notes' },
  { id: 'calculator', name: 'Calculator', icon: '＋', description: 'Perform quick calculations' },
  { id: 'task-manager', name: 'Task Manager', icon: '▥', description: 'View open NEXORA windows' },
  { id: 'about', name: 'About NEXORA', icon: '✦', description: 'System information and capabilities' },
];

const notesKey = 'nexora.workspace.notes.v1';
const editionKey = 'nexora.workspace.edition.v1';

function readNotes(): string {
  try { return localStorage.getItem(notesKey) ?? ''; } catch { return ''; }
}

function readEdition(): EditionId {
  try {
    const value = localStorage.getItem(editionKey);
    return editions.some((edition) => edition.id === value) ? value as EditionId : 'nexora-11';
  } catch { return 'nexora-11'; }
}

function evaluateExpression(source: string): number {
  const tokens = source.match(/\\d+(?:\\.\\d+)?|[()+*/%\\-]/g) ?? [];
  if (tokens.join('') !== source.replace(/\\s+/g, '')) throw new Error('Invalid expression');
  let position = 0;
  const expression = (): number => {
    let value = term();
    while (tokens[position] === '+' || tokens[position] === '-') {
      const operator = tokens[position++];
      const right = term();
      value = operator === '+' ? value + right : value - right;
    }
    return value;
  };
  const factor = (): number => {
    const token = tokens[position++];
    if (token === '+') return factor();
    if (token === '-') return -factor();
    if (token === '(') {
      const value = expression();
      if (tokens[position++] !== ')') throw new Error('Missing closing parenthesis');
      return value;
    }
    const value = Number(token);
    if (!token || !Number.isFinite(value)) throw new Error('Invalid number');
    return value;
  };
  const term = (): number => {
    let value = factor();
    while (['*', '/', '%'].includes(tokens[position] ?? '')) {
      const operator = tokens[position++];
      const right = factor();
      if ((operator === '/' || operator === '%') && right === 0) throw new Error('Division by zero');
      value = operator === '*' ? value * right : operator === '/' ? value / right : value % right;
    }
    return value;
  };
  const result = expression();
  if (position !== tokens.length || !Number.isFinite(result)) throw new Error('Invalid result');
  return result;
}

export default function App() {
  const [edition, setEdition] = useState<EditionId>(readEdition);
  const [windows, setWindows] = useState<WindowState[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [nextId, setNextId] = useState(1);
  const [startOpen, setStartOpen] = useState(false);
  const [quickOpen, setQuickOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [clock, setClock] = useState(() => new Date());
  const [notes, setNotes] = useState(readNotes);
  const [calculatorValue, setCalculatorValue] = useState('0');
  const [workspaceFolders, setWorkspaceFolders] = useState<string[]>(['Documents', 'Downloads', 'Pictures', 'Music', 'Videos']);
  const [newFolder, setNewFolder] = useState('');

  useEffect(() => {
    const timer = window.setInterval(() => setClock(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try { localStorage.setItem(notesKey, notes); } catch { /* Storage may be unavailable in private or restricted contexts. */ }
  }, [notes]);

  useEffect(() => {
    try { localStorage.setItem(editionKey, edition); } catch { /* Edition remains active for this session. */ }
  }, [edition]);

  const activeEdition = useMemo(() => editions.find((item) => item.id === edition) ?? editions[0], [edition]);

  function launch(app: AppId) {
    const existing = windows.find((item) => item.app === app);
    if (existing) {
      setWindows((items) => items.map((item) => item.id === existing.id ? { ...item, minimized: false } : item));
      setActiveId(existing.id);
    } else {
      const id = nextId;
      const title = applications.find((item) => item.id === app)?.name ?? 'Application';
      setWindows((items) => [...items, { id, app, title, minimized: false, maximized: false }]);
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
    setWindows((items) => items.filter((item) => item.id !== id));
    setActiveId((current) => current === id ? null : current);
  }

  function evaluateCalculator() {
    try { setCalculatorValue(String(evaluateExpression(calculatorValue))); }
    catch { setCalculatorValue('Invalid expression'); }
  }

  return (
    <main className={`nexora-shell ${edition}`}>
      <div className="desktop-topline">
        <div className="brand-lockup"><span className="brand-mark">N</span><span><b>NEXORA</b><small>OPERATING ENVIRONMENT</small></span></div>
        <div className="edition-pill">{activeEdition.name}</div>
      </div>

      <section className="desktop" aria-label="NEXORA desktop" onClick={() => { setStartOpen(false); setQuickOpen(false); setNotificationsOpen(false); }}>
        <div className="desktop-icons">
          {applications.slice(0, 5).map((app) => (
            <button className="desktop-icon" key={app.id} onClick={(event) => { event.stopPropagation(); launch(app.id); }}>
              <span>{app.icon}</span><small>{app.name}</small>
            </button>
          ))}
        </div>

        {windows.map((item, index) => !item.minimized && (
          <section
            className={`app-window ${item.maximized ? 'maximized' : ''} ${activeId === item.id ? 'focused' : ''}`}
            key={item.id}
            style={{ zIndex: activeId === item.id ? 50 : 10 + index, left: item.maximized ? 12 : 110 + (index % 4) * 34, top: item.maximized ? 12 : 76 + (index % 4) * 30 }}
            onMouseDown={() => setActiveId(item.id)}
            aria-label={item.title}
          >
            <header className="window-titlebar">
              <span>{applications.find((app) => app.id === item.app)?.icon}　{item.title}</span>
              <div className="window-actions">
                <button aria-label="Minimize" onClick={() => updateWindow(item.id, { minimized: true })}>−</button>
                <button aria-label="Maximize or restore" onClick={() => updateWindow(item.id, { maximized: !item.maximized })}>□</button>
                <button className="close-window" aria-label="Close" onClick={() => closeWindow(item.id)}>×</button>
              </div>
            </header>
            <div className="window-content">
              {item.app === 'explorer' && <div className="explorer-view">
                <aside><b>Quick access</b><span>⌂　Home</span>{workspaceFolders.map((folder) => <span key={folder}>▰　{folder}</span>)}<span>▤　This NEXORA workspace</span></aside>
                <div className="explorer-main"><div className="explorer-heading"><div><h2>Home</h2><p>Your browser-based NEXORA workspace</p></div></div>
                  <div className="folder-grid">{workspaceFolders.map((folder) => <div className="folder-tile" key={folder}><span>📁</span>{folder}</div>)}</div>
                  <form className="new-folder" onSubmit={(event) => { event.preventDefault(); const name = newFolder.trim(); if (name && !workspaceFolders.includes(name)) setWorkspaceFolders((items) => [...items, name]); setNewFolder(''); }}>
                    <input aria-label="New workspace folder name" value={newFolder} onChange={(event) => setNewFolder(event.target.value)} placeholder="New folder name" />
                    <button type="submit">Create folder</button>
                  </form>
                  <p className="muted-note">These are workspace folders, not unrestricted access to your device's physical disk.</p>
                </div>
              </div>}
              {item.app === 'settings' && <div className="settings-view"><h2>Personalization</h2><p>Choose a NEXORA edition. Your notes remain in this browser profile.</p><div className="edition-grid">{editions.map((option) => <button className={edition === option.id ? 'edition-card selected' : 'edition-card'} key={option.id} onClick={() => setEdition(option.id)}><b>{option.name}</b><small>{option.subtitle}</small></button>)}</div><h3>System capabilities</h3><p className="muted-note">Browser mode supports this workspace and web applications. Native device controls require a separately installed trusted companion.</p></div>}
              {item.app === 'notepad' && <div className="notepad-view"><div className="notepad-toolbar"><span>Saved automatically in this browser</span><button onClick={() => setNotes('')}>Clear note</button></div><textarea aria-label="NEXORA Notepad" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Start writing..." /></div>}
              {item.app === 'calculator' && <div className="calculator-view"><input aria-label="Calculator display" value={calculatorValue} onChange={(event) => setCalculatorValue(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') evaluateCalculator(); }} /><div className="calculator-keys">{['7','8','9','÷','4','5','6','×','1','2','3','−','0','.','(',')','C','+','%','='].map((key) => <button key={key} onClick={() => key === '=' ? evaluateCalculator() : key === 'C' ? setCalculatorValue('0') : setCalculatorValue((value) => value === '0' ? key : value + (key === '×' ? '*' : key === '÷' ? '/' : key === '−' ? '-' : key))}>{key}</button>)}</div></div>}
              {item.app === 'task-manager' && <div className="task-view"><h2>Running applications</h2>{windows.map((entry) => <div className="task-row" key={entry.id}><span>{entry.title}</span><span>{entry.minimized ? 'Minimized' : 'Running'}</span><button onClick={() => closeWindow(entry.id)}>End task</button></div>)}</div>}
              {item.app === 'about' && <div className="about-view"><div className="about-symbol">N</div><h2>NEXORA OS</h2><p>{activeEdition.name} · Browser environment foundation</p><p>NEXORA is an original operating environment. Windows generations are references for interaction patterns, not bundled Microsoft software.</p><div className="capability-note"><b>Browser capability boundary</b><span>Physical shutdown, kernel drivers, unrestricted disk access, and native antivirus are not available to a normal web page. This build does not pretend otherwise.</span></div></div>}
            </div>
          </section>
        ))}
      </section>

      <footer className="taskbar">
        <button className={startOpen ? 'start-button active' : 'start-button'} onClick={() => { setStartOpen((value) => !value); setQuickOpen(false); setNotificationsOpen(false); }} aria-label="Open Start menu"><span className="start-glyph">✦</span></button>
        <button className="taskbar-search" onClick={() => launch('explorer')}>⌕ <span>Search</span></button>
        <div className="taskbar-running">{windows.map((item) => <button key={item.id} className={activeId === item.id ? 'taskbar-app active' : 'taskbar-app'} onClick={() => { updateWindow(item.id, { minimized: false }); setActiveId(item.id); }}>{applications.find((app) => app.id === item.app)?.icon}<span>{item.title}</span></button>)}</div>
        <div className="system-tray">
          <button onClick={() => { setQuickOpen((value) => !value); setStartOpen(false); setNotificationsOpen(false); }} aria-label="Quick settings">⌁</button>
          <button className="clock-button" onClick={() => { setNotificationsOpen((value) => !value); setQuickOpen(false); setStartOpen(false); }}><span>{clock.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><small>{clock.toLocaleDateString()}</small></button>
        </div>
      </footer>

      {startOpen && <div className="start-panel" onClick={(event) => event.stopPropagation()}><div className="start-heading"><div><span className="avatar">N</span><div><b>NEXORA</b><small>{activeEdition.name}</small></div></div><button onClick={() => launch('settings')}>⚙</button></div><div className="start-search">⌕ <span>Search apps and workspace</span></div><h3>Pinned</h3><div className="start-app-grid">{applications.map((app) => <button key={app.id} onClick={() => launch(app.id)}><span>{app.icon}</span><small>{app.name}</small></button>)}</div><div className="start-bottom"><span>Workspace session</span><button onClick={() => { setStartOpen(false); setNotificationsOpen(true); }}>Power & session</button></div></div>}

      {quickOpen && <div className="quick-panel"><h3>Quick settings</h3><div className="quick-grid"><button>◉<small>Network</small></button><button>◌<small>Bluetooth</small></button><button>◐<small>Focus</small></button><button>☾<small>Night light</small></button></div><label>Brightness <input type="range" min="20" max="100" defaultValue="80" /></label><label>Volume <input type="range" min="0" max="100" defaultValue="55" /></label><p>These controls adjust the NEXORA interface only where browser support allows.</p></div>}

      {notificationsOpen && <div className="notification-panel"><div className="panel-heading"><h3>Notifications</h3><button onClick={() => setNotificationsOpen(false)}>×</button></div><div className="notification-empty">✦<b>You're all caught up</b><span>System alerts will appear here when available.</span></div><div className="power-actions"><button onClick={() => { setNotificationsOpen(false); launch('about'); }}>About this session</button><button onClick={() => { setWindows([]); setActiveId(null); setNotificationsOpen(false); }}>Close NEXORA windows</button></div></div>}

      <div className="desktop-watermark">NEXORA OS · {activeEdition.name}</div>
    </main>
  );
}
