// 手里的活怎么画（表演层 6）：包到一半的饺子、擀面杖。什么时候在做哪一步由 director/acting6.js 的 workPass 决定。
import { clamp, lerp, TAU } from './math.js';
import { dumpling } from './props.js';

// 焦点曲线（每 0.25 秒一个 0..1）在时刻 t 的值
export const sharpAt = (F, t) => { if (!F) return 1; const x = clamp(t / 0.25, 0, F.length - 1), i = Math.floor(x); return lerp(F[i], F[Math.min(F.length - 1, i + 1)], x - i); };

export function workInHand(show, w, pose, t) {
  if (t < w.t0 || t > w.t1 + 0.2 || !w.steps.length || !pose) return null; const s = w.steps.filter((q) => q.t <= t).pop(); if (!s) return null;
  const A = show.actors[w.who]; if (['handL', 'handR'].some((h) => { const k = A.tr[h].keys.filter((q) => q.t0 <= t).pop(); return !(k.v && k.v._work); })) return null; // 手被别的动作借走了
  const f = show.set.workFrame(w.seat), L = pose.sk.armL.wr, R = pose.sk.armR.wr; const off = (h) => Math.hypot(h[0] - f.p[0], h[1] - f.p[1] - 0.06, h[2] - f.p[2]); if (off(L) > 0.26) return null; // 手离开了案板：在做别的事
  if (w.do === 'roll') { if (off(R) > 0.34) return null; return (c, P) => { const a = P(L), b = P(R), dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, u = 0.07 * a[2]; const x0 = a[0] - (dx / l) * u, y0 = a[1] - (dy / l) * u + 0.02 * a[2], x1 = b[0] + (dx / l) * u, y1 = b[1] + (dy / l) * u + 0.02 * a[2]; c.lineCap = 'round'; for (const [k, col] of [[0.05, '#8f6234'], [0.038, '#c89a5e']]) { c.strokeStyle = col; c.lineWidth = k * a[2]; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } }; }
  if (s.name === 'fetch' || (s.name === 'put' && t > s.t + 0.42)) return null; const done = ['squeeze', 'put'].includes(s.name), filled = done || /^p/.test(s.name) || s.i === 3;
  return (c, P) => { const a = P(L), b = P(R), near = Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.16 * a[2]; const x = near ? (a[0] + b[0]) / 2 : a[0] + 0.05 * a[2] * Math.sign(b[0] - a[0]), y = (near ? (a[1] + b[1]) / 2 : a[1]) + 0.012 * a[2], z = a[2]; if (done || /^p/.test(s.name)) { c.save(); c.translate(x, y); dumpling(c, 0, 0, (done ? 0.05 : 0.054) * z); c.restore(); return; }
    c.fillStyle = '#f6ead0'; c.beginPath(); c.ellipse(x, y, 0.058 * z, 0.03 * z, 0, 0, TAU); c.fill(); c.strokeStyle = 'rgba(150,110,60,0.5)'; c.lineWidth = 0.005 * z; c.stroke(); if (filled) { c.fillStyle = '#7f9a4c'; c.beginPath(); c.ellipse(x, y - 0.008 * z, 0.026 * z, 0.017 * z, 0, 0, TAU); c.fill(); } };
}
