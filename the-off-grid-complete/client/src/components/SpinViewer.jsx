import React, { useEffect, useMemo, useRef, useState } from "react";
import { createSpring } from "../lib/spring";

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

  const nRef = useRef(n);
  nRef.current = n;
  const show = (p) => { const c = nRef.current || 1; pos.current = p; setIdx((((Math.round(p) % c) + c) % c)); };
  // Spring physics: opening spins the product one turn that settles with a wobble; releasing a drag carries on and eases out.
  const spring = useRef(null);
  if (!spring.current) spring.current = createSpring({ value: 0, stiffness: 55, damping: 9, onUpdate: show });
  const vel = useRef({ x: 0, t: 0, v: 0 });
  useEffect(() => { if (open) list.forEach((u) => { const i = new Image(); i.src = u; }); }, [open, list]);
  useEffect(() => { spring.current.stop(); spring.current.jump(0); setOpen(false); }, [list]);
  useEffect(() => {
    if (!open || !n) return undefined;
    const calm = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!calm) { spring.current.jump(0); spring.current.to(n); }
    return () => spring.current.stop();
  }, [open, n]);

  if (n < 8) return null;
  if (!open) return <button type="button" className="spin-cta" onClick={() => setOpen(true)} aria-label="Open 360 degree view">360° VIEW</button>;

  const down = (e) => {
    spring.current.stop();
    drag.current = { x: e.clientX, start: pos.current };
    vel.current = { x: e.clientX, t: performance.now(), v: 0 };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const move = (e) => {
    if (!drag.current) return;
    const w = box.current?.clientWidth || 1;
    const p = drag.current.start - ((e.clientX - drag.current.x) / w) * n;
    const now = performance.now();
    const dt = Math.max(now - vel.current.t, 1);
    vel.current = { x: e.clientX, t: now, v: (-(e.clientX - vel.current.x) / w) * n * (1000 / dt) };
    spring.current.jump(p);
  };
  const up = () => {
    if (!drag.current) return;
    drag.current = null;
    const v = Math.max(-n * 2, Math.min(n * 2, vel.current.v));
    const flick = performance.now() - vel.current.t < 90 ? v * 0.22 : 0;
    spring.current.to(Math.round(pos.current + flick));
  };
  const key = (e) => { if (e.key === "ArrowLeft") { e.preventDefault(); spring.current.to(Math.round(pos.current) - 1); } if (e.key === "ArrowRight") { e.preventDefault(); spring.current.to(Math.round(pos.current) + 1); } };

  return (
    <div className="spin-viewer" ref={box} tabIndex={0} role="img" aria-label="360 degree product view. Drag or use the left and right arrow keys to rotate."
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
      {list.map((u, i) => <img key={u + i} src={u} alt="" draggable={false} style={{ opacity: i === idx ? 1 : 0 }} />)}
      <span className="spin-hint">DRAG TO ROTATE</span>
      <button type="button" className="spin-close" onClick={() => setOpen(false)} aria-label="Close 360 degree view">CLOSE</button>
    </div>
  );
}
