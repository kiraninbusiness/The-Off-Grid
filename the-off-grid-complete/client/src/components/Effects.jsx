import React, { useEffect, useRef } from "react";
import { createSpring, springKeyframes } from "../lib/spring";

/*
  Interactive effects for the storefront. All of them are decoration:
  they switch off for "reduce motion", never block clicks, and stop
  running while off-screen or in a hidden tab.
*/

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- 3D hover tilt (spring driven) ---------- */
const tilts = new WeakMap();
function tiltOf(el) {
  let t = tilts.get(el);
  if (!t) {
    t = {
      rx: createSpring({ stiffness: 200, damping: 11, onUpdate: (v) => el.style.setProperty("--rx", `${v.toFixed(2)}deg`) }),
      ry: createSpring({ stiffness: 200, damping: 11, onUpdate: (v) => el.style.setProperty("--ry", `${v.toFixed(2)}deg`) }),
    };
    tilts.set(el, t);
  }
  return t;
}
// Cards lean toward the pointer, a light glare follows it, and on leave the card wobbles back to rest.
export function tiltMove(e) {
  if (e.pointerType !== "mouse" || reduced()) return;
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  const t = tiltOf(el);
  t.rx.to(-y * 16);
  t.ry.to(x * 16);
  el.style.setProperty("--gx", `${((x + 0.5) * 100).toFixed(0)}%`);
  el.style.setProperty("--gy", `${((y + 0.5) * 100).toFixed(0)}%`);
  el.classList.add("is-tilting");
}
export function tiltReset(e) {
  const el = e.currentTarget;
  const t = tilts.get(el);
  if (t) { t.rx.to(0); t.ry.to(0); }
  el.classList.remove("is-tilting");
}

/* ---------- 3D product flip ---------- */
// Spins the element edge-on, calls swap() while it is invisible, then springs it back face-on.
export function flipElement(el, swap, dir = 1) {
  if (!el || reduced() || !el.animate) { swap(); return; }
  const out = el.animate(
    [{ transform: "perspective(900px) rotateY(0deg)" }, { transform: `perspective(900px) rotateY(${90 * dir}deg)` }],
    { duration: 170, easing: "ease-in", fill: "forwards" }
  );
  out.onfinish = () => {
    swap();
    const { values, duration } = springKeyframes(-90 * dir, 0, { stiffness: 190, damping: 13 });
    el.animate(values.map((d) => ({ transform: `perspective(900px) rotateY(${d.toFixed(2)}deg)` })), { duration, easing: "linear" });
    out.cancel();
  };
}

/* ---------- Cursor repel: letters flee the pointer / finger ---------- */
export function RepelText({ text, className = "", radius = 150, strength = 90 }) {
  const root = useRef(null);
  useEffect(() => {
    const host = root.current;
    if (!host || reduced()) return undefined;
    const chars = Array.from(host.querySelectorAll("[data-ch]"));
    const st = chars.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    let mx = -9999;
    let my = -9999;
    let raf = 0;
    let visible = false;
    const tick = () => {
      let moving = false;
      chars.forEach((el, i) => {
        const s = st[i];
        const r = el.getBoundingClientRect();
        const cx = r.left + r.width / 2 - s.x;
        const cy = r.top + r.height / 2 - s.y;
        const dx = cx - mx;
        const dy = cy - my;
        const d = Math.hypot(dx, dy) || 1;
        let tx = 0;
        let ty = 0;
        if (d < radius) {
          const f = (1 - d / radius) ** 1.4;
          tx = (dx / d) * f * strength;
          ty = (dy / d) * f * strength;
        }
        s.vx = (s.vx + (tx - s.x) * 0.14) * 0.74;
        s.vy = (s.vy + (ty - s.y) * 0.14) * 0.74;
        s.x += s.vx;
        s.y += s.vy;
        const off = Math.hypot(s.x, s.y);
        if (off > 0.15 || Math.abs(s.vx) + Math.abs(s.vy) > 0.05) moving = true;
        el.style.transform = off < 0.15 ? "" : `translate3d(${s.x.toFixed(1)}px,${s.y.toFixed(1)}px,0) rotate(${(s.x * 0.18).toFixed(1)}deg)`;
        el.classList.toggle("hot", off > 6);
      });
      raf = moving ? requestAnimationFrame(tick) : 0;
    };
    const kick = () => { if (visible && !raf) raf = requestAnimationFrame(tick); };
    const onMove = (e) => { mx = e.clientX; my = e.clientY; kick(); };
    const onTouch = (e) => { const t = e.touches && e.touches[0]; if (t) { mx = t.clientX; my = t.clientY; kick(); } };
    const onAway = () => { mx = -9999; my = -9999; kick(); };
    const io = new IntersectionObserver((en) => { visible = en[0].isIntersecting; if (!visible) onAway(); }, { threshold: 0.05 });
    io.observe(host);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("touchstart", onTouch, { passive: true });
    window.addEventListener("touchmove", onTouch, { passive: true });
    window.addEventListener("touchend", onAway, { passive: true });
    document.addEventListener("pointerleave", onAway);
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("touchstart", onTouch);
      window.removeEventListener("touchmove", onTouch);
      window.removeEventListener("touchend", onAway);
      document.removeEventListener("pointerleave", onAway);
    };
  }, [text]);
  return (
    <span ref={root} className={`rt ${className}`} aria-hidden="true">
      {text.split("").map((c, i) => <span key={i} data-ch className="rt-ch">{c}</span>)}
    </span>
  );
}

/* ---------- Particle vortex (hero canvas) ---------- */
// Dust that spirals around the pointer. With no pointer (phones) the vortex wanders the hero on its own.
export function HeroParticles() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || reduced()) return undefined;
    const host = canvas.parentElement;
    const ctx = canvas.getContext("2d");
    if (!host || !ctx) return undefined;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let w = 0;
    let h = 0;
    let raf = 0;
    let onScreen = true;
    const mouse = { x: 0, y: 0, on: false };
    let boost = 0;
    const parts = [];
    const size = () => {
      w = host.clientWidth;
      h = host.clientHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const n = window.innerWidth < 700 ? 70 : 150;
    for (let i = 0; i < n; i += 1) {
      parts.push({ x: Math.random() * w, y: Math.random() * h, vx: (Math.random() - 0.5) * 0.4, vy: (Math.random() - 0.5) * 0.4, r: 0.8 + Math.random() * 1.9 });
    }
    const frame = (t) => {
      raf = 0;
      if (!onScreen || document.hidden) return;
      ctx.clearRect(0, 0, w, h);
      const cx = mouse.on ? mouse.x : w * 0.5 + Math.cos(t * 0.00035) * w * 0.3;
      const cy = mouse.on ? mouse.y : h * 0.58 + Math.sin(t * 0.0005) * h * 0.2;
      const R = Math.max(180, Math.min(w, h) * 0.34);
      for (const p of parts) {
        const dx = cx - p.x;
        const dy = cy - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (d < R) {
          const f = (1 - d / R) * (1 + boost * 2.5);
          p.vx += (-dy / d) * f * 0.55 + (dx / d) * f * 0.12;
          p.vy += (dx / d) * f * 0.55 + (dy / d) * f * 0.12;
        }
        p.vx += (Math.random() - 0.5) * 0.03;
        p.vy += (Math.random() - 0.5) * 0.03;
        p.vx *= 0.955;
        p.vy *= 0.955;
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -10) p.x = w + 10; else if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10; else if (p.y > h + 10) p.y = -10;
        const sp = Math.min(1, Math.hypot(p.vx, p.vy) / 4);
        ctx.strokeStyle = `rgba(13,13,13,${(0.22 + sp * 0.55).toFixed(2)})`;
        ctx.lineWidth = p.r;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 3.2, p.y - p.vy * 3.2);
        ctx.stroke();
      }
      boost *= 0.93;
      raf = requestAnimationFrame(frame);
    };
    const start = () => { if (!raf && onScreen && !document.hidden) raf = requestAnimationFrame(frame); };
    const rel = (e) => { const r = host.getBoundingClientRect(); mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top; mouse.on = true; };
    const onMove = (e) => rel(e);
    const onDown = (e) => { rel(e); boost = 1; };
    const onLeave = () => { mouse.on = false; };
    const io = new IntersectionObserver((en) => { onScreen = en[0].isIntersecting; if (onScreen) start(); }, { threshold: 0.02 });
    io.observe(host);
    host.addEventListener("pointermove", onMove, { passive: true });
    host.addEventListener("pointerdown", onDown, { passive: true });
    host.addEventListener("pointerleave", onLeave);
    window.addEventListener("resize", size);
    document.addEventListener("visibilitychange", start);
    start();
    return () => {
      io.disconnect();
      if (raf) cancelAnimationFrame(raf);
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerdown", onDown);
      host.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("resize", size);
      document.removeEventListener("visibilitychange", start);
    };
  }, []);
  return <canvas ref={ref} className="vx-particles" aria-hidden="true" />;
}

/* ---------- Click physics ---------- */
// Buttons squash under the finger, spring back with overshoot, and key actions throw a small burst of dots.
export function useClickPhysics() {
  useEffect(() => {
    if (reduced() || typeof document === "undefined") return undefined;
    const PRESS = ".vx-pill,.product-add-button,.wishlist-button,.quick-view-button,.vx-pick,.vx-video-card,.vx-link,.floating-whatsapp,.nav-right button,.product-flip-btn";
    const BURST = ".product-add-button,.wishlist-button,.vx-pill,.product-flip-btn";
    let held = null;
    let heldAnim = null;
    const down = (e) => {
      const el = e.target.closest ? e.target.closest(PRESS) : null;
      if (!el || el.disabled || !el.animate) return;
      held = el;
      heldAnim = el.animate([{ scale: 1 }, { scale: 0.88 }], { duration: 110, easing: "ease-out", fill: "forwards" });
    };
    const up = () => {
      if (!held) return;
      const el = held;
      const press = heldAnim;
      held = null;
      heldAnim = null;
      const { values, duration } = springKeyframes(0.88, 1, { stiffness: 320, damping: 8 });
      el.animate(values.map((s) => ({ scale: s.toFixed(4) })), { duration, easing: "linear" });
      if (press) press.cancel();
    };
    const burst = (e) => {
      const el = e.target.closest ? e.target.closest(BURST) : null;
      if (!el || el.disabled) return;
      const r = el.getBoundingClientRect();
      const x = e.clientX || r.left + r.width / 2;
      const y = e.clientY || r.top + r.height / 2;
      for (let i = 0; i < 12; i += 1) {
        const dot = document.createElement("span");
        dot.className = "fx-dot";
        dot.style.left = `${x}px`;
        dot.style.top = `${y}px`;
        document.body.appendChild(dot);
        const a = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
        const dist = 34 + Math.random() * 46;
        const dx = Math.cos(a) * dist;
        const dy = Math.sin(a) * dist;
        const anim = dot.animate(
          [
            { transform: "translate(-50%,-50%) scale(1)", opacity: 1 },
            { transform: `translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.9)`, opacity: 1, offset: 0.55 },
            { transform: `translate(calc(-50% + ${dx * 1.15}px),calc(-50% + ${dy * 1.15 + 26}px)) scale(.2)`, opacity: 0 },
          ],
          { duration: 620 + Math.random() * 180, easing: "cubic-bezier(.2,.7,.3,1)" }
        );
        anim.onfinish = () => dot.remove();
      }
    };
    document.addEventListener("pointerdown", down, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    window.addEventListener("pointercancel", up, { passive: true });
    document.addEventListener("click", burst, { passive: true });
    return () => {
      document.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.removeEventListener("click", burst);
    };
  }, []);
}

/* ---------- Fly to bag ---------- */
// A copy of the product photo shrinks and arcs into the bag icon in the header.
export function flyToBag(img) {
  try {
    if (reduced() || !img || !img.getBoundingClientRect) return;
    const bag = document.querySelector('[aria-label="Shopping bag"]');
    if (!bag) return;
    const a = img.getBoundingClientRect();
    const b = bag.getBoundingClientRect();
    if (!a.width || !a.height || !b.width) return;
    const size = 56;
    const sx = a.left + a.width / 2 - size / 2;
    const sy = a.top + a.height / 2 - size / 2;
    const dx = b.left + b.width / 2 - size / 2 - sx;
    const dy = b.top + b.height / 2 - size / 2 - sy;
    const el = document.createElement("img");
    el.src = img.currentSrc || img.src;
    el.alt = "";
    el.className = "fly-photo";
    el.style.cssText = `left:${sx}px;top:${sy}px;width:${size}px;height:${size}px`;
    document.body.appendChild(el);
    const k = Math.max(a.width, a.height) / size;
    const anim = el.animate(
      [
        { transform: `scale(${Math.min(k, 6)})`, opacity: 1, offset: 0 },
        { transform: `translate(${dx * 0.45}px,${dy * 0.45 - 90}px) scale(.7)`, opacity: 1, offset: 0.45 },
        { transform: `translate(${dx}px,${dy}px) scale(.25)`, opacity: 0.1, offset: 1 },
      ],
      { duration: 780, easing: "cubic-bezier(.5,0,.2,1)" }
    );
    anim.onfinish = () => {
      el.remove();
      bag.animate([{ scale: 1 }, { scale: 1.35 }, { scale: 1 }], { duration: 320, easing: "ease-out" });
    };
  } catch { /* decoration only */ }
}

/* ---------- Rolling numbers ---------- */
export function CountUp({ value, format = (n) => String(n), duration = 550 }) {
  const [shown, setShown] = React.useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (reduced() || !Number.isFinite(value) || from.current === value) { from.current = value; setShown(value); return undefined; }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      setShown(Math.round(a + (value - a) * (1 - (1 - t) ** 3)));
      if (t < 1) raf = requestAnimationFrame(tick); else from.current = value;
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); from.current = value; };
  }, [value, duration]);
  return <>{format(shown)}</>;
}
