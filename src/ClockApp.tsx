import { useEffect, useState } from 'react';

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');
}

export default function ClockApp() {
  const [now, setNow] = useState(() => new Date());
  const [stopwatch, setStopwatch] = useState(0);
  const [stopwatchRunning, setStopwatchRunning] = useState(false);
  const [timerInput, setTimerInput] = useState('5');
  const [timerRemaining, setTimerRemaining] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerMessage, setTimerMessage] = useState('');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!stopwatchRunning) return;
    const id = window.setInterval(() => setStopwatch((value) => value + 1), 1000);
    return () => window.clearInterval(id);
  }, [stopwatchRunning]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setTimerRemaining((value) => Math.max(0, value - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning]);

  useEffect(() => {
    if (timerRunning && timerRemaining === 0) {
      setTimerRunning(false);
      setTimerMessage('Timer finished.');
    }
  }, [timerRunning, timerRemaining]);

  function startTimer() {
    const minutes = Number(timerInput);
    if (!Number.isFinite(minutes) || minutes < 1 || minutes > 1440) {
      setTimerMessage('Enter a duration from 1 to 1,440 minutes.');
      return;
    }
    setTimerRemaining(Math.floor(minutes * 60));
    setTimerMessage('');
    setTimerRunning(true);
  }

  return <div className="nexora-clock-app">
    <section className="clock-current"><span>Current local time</span><strong>{now.toLocaleTimeString()}</strong><small>{now.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</small></section>
    <div className="clock-tools">
      <section className="clock-tool-card"><h3>Stopwatch</h3><strong>{formatDuration(stopwatch)}</strong><div><button onClick={() => setStopwatchRunning((value) => !value)}>{stopwatchRunning ? 'Pause' : 'Start'}</button><button onClick={() => { setStopwatchRunning(false); setStopwatch(0); }}>Reset</button></div></section>
      <section className="clock-tool-card"><h3>Countdown timer</h3><strong>{formatDuration(timerRemaining)}</strong><label>Minutes <input type="number" min="1" max="1440" value={timerInput} onChange={(event) => setTimerInput(event.target.value)} disabled={timerRunning} /></label><div><button onClick={startTimer} disabled={timerRunning}>Start timer</button><button onClick={() => { setTimerRunning(false); setTimerRemaining(0); setTimerMessage(''); }}>Reset</button></div>{timerMessage && <p role="status">{timerMessage}</p>}</section>
    </div>
    <p className="clock-note">Times use your device's local clock. Timers run while this NEXORA page remains open.</p>
  </div>;
}
