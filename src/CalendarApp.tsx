import { useEffect, useMemo, useState } from 'react';

type CalendarEvent = { id: string; date: string; title: string };
const monthNames = ['January','February','March','April','May','June','July','August','September','October','November','December'];
function storageKey(userId?: string) { return 'nexora.calendar.events.v1:' + (userId || 'guest'); }
function readEvents(userId?: string): CalendarEvent[] {
  try {
    const value = JSON.parse(localStorage.getItem(storageKey(userId)) || '[]');
    if (!Array.isArray(value)) return [];
    return value.filter((item): item is CalendarEvent => item && typeof item.id === 'string' && typeof item.date === 'string' && typeof item.title === 'string');
  } catch { return []; }
}
function dateKey(year: number, month: number, day: number) {
  return year + '-' + String(month + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

export default function CalendarApp({ userId }: { userId?: string }) {
  const [cursor, setCursor] = useState(() => { const date = new Date(); return { year: date.getFullYear(), month: date.getMonth() }; });
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate()));
  const [events, setEvents] = useState(() => readEvents(userId));
  useEffect(() => { setEvents(readEvents(userId)); setMessage(''); }, [userId]);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const firstWeekday = new Date(cursor.year, cursor.month, 1).getDay();
  const daysInMonth = new Date(cursor.year, cursor.month + 1, 0).getDate();
  const days = useMemo(() => [...Array(firstWeekday).fill(0), ...Array.from({ length: daysInMonth }, (_, index) => index + 1)], [firstWeekday, daysInMonth]);
  const selectedEvents = events.filter((event) => event.date === selectedDate);
  const today = new Date();
  function persist(next: CalendarEvent[]) {
    setEvents(next);
    try { localStorage.setItem(storageKey(userId), JSON.stringify(next)); setMessage(''); }
    catch { setMessage('Could not save calendar changes in this browser.'); }
  }
  function changeMonth(delta: number) {
    const next = new Date(cursor.year, cursor.month + delta, 1);
    setCursor({ year: next.getFullYear(), month: next.getMonth() });
  }
  function addEvent(event: React.FormEvent) {
    event.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    persist([...events, { id: globalThis.crypto?.randomUUID?.() ?? String(Date.now()), date: selectedDate, title: clean }]);
    setTitle('');
  }
  return <div className="nexora-calendar-app">
    <div className="calendar-heading"><button onClick={() => changeMonth(-1)} aria-label="Previous month">‹</button><h2>{monthNames[cursor.month]} {cursor.year}</h2><button onClick={() => changeMonth(1)} aria-label="Next month">›</button><button onClick={() => { setCursor({ year: today.getFullYear(), month: today.getMonth() }); setSelectedDate(dateKey(today.getFullYear(), today.getMonth(), today.getDate())); }}>Today</button></div>
    <div className="calendar-grid">{['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map((day) => <b key={day}>{day}</b>)}{days.map((day, index) => day === 0 ? <span className="calendar-empty" key={'empty-' + index} /> : <button key={day} className={'calendar-day' + (selectedDate === dateKey(cursor.year,cursor.month,day) ? ' selected' : '') + (today.getFullYear() === cursor.year && today.getMonth() === cursor.month && today.getDate() === day ? ' today' : '')} onClick={() => setSelectedDate(dateKey(cursor.year,cursor.month,day))}><span>{day}</span>{events.some((item) => item.date === dateKey(cursor.year,cursor.month,day)) && <i />}</button>)}</div>
    <section className="calendar-agenda"><h3>{new Date(selectedDate + 'T12:00:00').toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</h3><form onSubmit={addEvent}><input aria-label="Event title" maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Add an event or reminder" /><button type="submit" disabled={!title.trim()}>Add</button></form>{message && <p role="status">{message}</p>}{selectedEvents.length ? selectedEvents.map((item) => <div className="calendar-event" key={item.id}><span>{item.title}</span><button onClick={() => persist(events.filter((entry) => entry.id !== item.id))} aria-label={'Delete ' + item.title}>Delete</button></div>) : <p className="calendar-empty-agenda">No events for this day.</p>}</section>
    <p className="calendar-note">Events are stored locally in this browser for the current NEXORA user. They are not yet synchronized to TIKORA Calendar or other devices.</p>
  </div>;
}
