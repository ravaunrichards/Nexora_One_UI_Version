import { useRef, useState, type PointerEvent } from 'react';

export default function PaintApp() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [color, setColor] = useState('#1d4ed8');
  const [brushSize, setBrushSize] = useState(6);
  const [message, setMessage] = useState('Draw with your pointer, mouse or touch.');
  const drawingRef = useRef(false);

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return { x: (event.clientX - rect.left) * (canvas.width / rect.width), y: (event.clientY - rect.top) * (canvas.height / rect.height) };
  }
  function start(event: PointerEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    const p = point(event);
    if (!context || !p) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drawingRef.current = true;
    context.beginPath();
    context.moveTo(p.x, p.y);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = color;
    context.lineWidth = brushSize;
    context.lineTo(p.x + 0.01, p.y + 0.01);
    context.stroke();
  }
  function draw(event: PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const context = canvasRef.current?.getContext('2d');
    const p = point(event);
    if (!context || !p) return;
    context.lineTo(p.x, p.y);
    context.stroke();
  }
  function stop() {
    drawingRef.current = false;
    setMessage('Drawing updated. Use Download PNG to save your work.');
  }
  function clear() {
    const canvas = canvasRef.current;
    const context = canvas?.getContext('2d');
    if (!canvas || !context) return;
    context.clearRect(0, 0, canvas.width, canvas.height);
    setMessage('Canvas cleared.');
  }
  function download() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const exportContext = exportCanvas.getContext('2d');
    if (!exportContext) { setMessage('PNG export is unavailable in this browser.'); return; }
    exportContext.fillStyle = '#ffffff';
    exportContext.fillRect(0, 0, exportCanvas.width, exportCanvas.height);
    exportContext.drawImage(canvas, 0, 0);
    const anchor = document.createElement('a');
    anchor.download = 'nexora-paint.png';
    anchor.href = exportCanvas.toDataURL('image/png');
    anchor.click();
    setMessage('PNG download prepared.');
  }

  return <div className="nexora-paint-app">
    <div className="paint-toolbar">
      <label>Brush color <input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></label>
      <label>Brush size <input type="range" min="1" max="40" value={brushSize} onChange={(event) => setBrushSize(Number(event.target.value))} /><span>{brushSize}px</span></label>
      <button onClick={clear}>Clear canvas</button>
      <button onClick={download}>Download PNG</button>
    </div>
    <canvas ref={canvasRef} width={960} height={540} aria-label="NEXORA Paint drawing canvas" onPointerDown={start} onPointerMove={draw} onPointerUp={stop} onPointerCancel={stop} />
    <p role="status">{message}</p>
    <small>Drawing is held in this open browser session. Download a PNG to keep a copy; cloud saving is not configured.</small>
  </div>;
}
