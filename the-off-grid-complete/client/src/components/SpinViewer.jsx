import React, { useEffect, useMemo, useRef, useState } from "react";

// 360° product view: drag (mouse, touch or pen) or use the arrow keys to rotate through an ordered photo set.
// Renders nothing unless the product has 8+ https frames.
export default function SpinViewer({ frames }) {
  const list = useMemo(() => (Array.isArray(frames) ? frames.filter((u) => typeof u === "string" && u.startsWith("https://")) : []), [frames]);
  const n = list.length;
  const [open, setOpen] = useState(false);
  const [idx, setIdx] = useState(0);
  const box = useRef(null);
  const pos = useRef(0);
  const drag = useRef(null);

  const show = (p) => { pos.current = ((p % n) + n) % n; setIdx(Math.round(pos.current) % n); };
  useEffect(() => { if (open) list.forEach((u) => { const i = new Image(); i.src = u; }); }, [open, list]);
  useEffect(() => { pos.current = 0; setIdx(0); setOpen(false); }, [list]);

  if (n < 8) return null;
  if (!open) return <button type="button" className="spin-cta" onClick={() => setOpen(true)} aria-label="Open 360 degree view">360° VIEW</button>;

  const down = (e) => { drag.current = { x: e.clientX, start: pos.current }; e.currentTarget.setPointerCapture?.(e.pointerId); };
  const move = (e) => {
    if (!drag.current) return;
    const w = box.current?.clientWidth || 1;
    show(drag.current.start - ((e.clientX - drag.current.x) / w) * n);
  };
  const up = () => { drag.current = null; };
  const key = (e) => { if (e.key === "ArrowLeft") { e.preventDefault(); show(pos.current - 1); } if (e.key === "ArrowRight") { e.preventDefault(); show(pos.current + 1); } };

  return (
    <div className="spin-viewer" ref={box} tabIndex={0} role="img" aria-label="360 degree product view. Drag or use the left and right arrow keys to rotate."
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      {list.map((u, i) => <img key={u + i} src={u} alt="" draggable={false} style={{ opacity: i === idx ? 1 : 0 }} />)}
      <span className="spin-hint">DRAG TO ROTATE</span>
      <button type="button" className="spin-close" onClick={() => setOpen(false)} aria-label="Close 360 degree view">CLOSE</button>
    </div>
  );
}
