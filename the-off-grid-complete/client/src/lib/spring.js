// Tiny damped-spring helpers. Shared by the tilt, flip, click and 360° effects.

// A live spring: call .to(target) and onUpdate(value) fires every frame until it settles.
export function createSpring({ value = 0, stiffness = 170, damping = 12, mass = 1, onUpdate } = {}) {
  let x = value;
  let v = 0;
  let target = value;
  let raf = 0;
  let last = 0;
  const step = (t) => {
    const dt = Math.min((t - last) / 1000 || 0.016, 0.032);
    last = t;
    const h = dt / 2;
    for (let i = 0; i < 2; i += 1) {
      v += ((-stiffness * (x - target) - damping * v) / mass) * h;
      x += v * h;
    }
    if (Math.abs(v) < 0.01 && Math.abs(x - target) < 0.01) {
      x = target;
      v = 0;
      raf = 0;
      if (onUpdate) onUpdate(x);
      return;
    }
    if (onUpdate) onUpdate(x);
    raf = requestAnimationFrame(step);
  };
  const kick = () => {
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  };
  return {
    to(t) { target = t; kick(); },
    impulse(dv) { v += dv; kick(); },
    jump(t) { x = t; target = t; v = 0; if (onUpdate) onUpdate(x); },
    get value() { return x; },
    stop() { if (raf) cancelAnimationFrame(raf); raf = 0; },
  };
}

// Pre-computed spring curve for the Web Animations API: { values, duration } from `from` to `to`.
export function springKeyframes(from, to, { stiffness = 220, damping = 14, mass = 1, maxSeconds = 1.4 } = {}) {
  const fps = 60;
  const dt = 1 / fps;
  const range = Math.abs(to - from) || 1;
  let x = from;
  let v = 0;
  const values = [x];
  for (let f = 0; f < fps * maxSeconds; f += 1) {
    for (let i = 0; i < 2; i += 1) {
      v += ((-stiffness * (x - to) - damping * v) / mass) * (dt / 2);
      x += v * (dt / 2);
    }
    values.push(x);
    if (Math.abs(v) < range * 0.02 && Math.abs(x - to) < range * 0.004) break;
  }
  values.push(to);
  return { values, duration: Math.round((values.length - 1) * dt * 1000) };
}
