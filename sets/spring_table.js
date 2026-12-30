// 布景：年夜饭。还是那间过年的客厅，沙发和茶几挪走，中间摆一张带转盘的大圆桌，五个座位朝观众围成半圈。
// 桌子参与表演：转盘会转（剧本的 spin）、菜会被夹走（pick）、碗会满、鱼头会指着人。
// 约定：转盘的角度 env.spin（弧度）；鱼头的朝向 = env.spin（0 = 朝观众，正 = 朝画右），和演员的 face 同一套。
import home from './spring_home.js';
import living from './living_room.js';
import { lantern } from './spring_home.js';
import { clamp, hash, lerp, TAU } from '../engine/math.js';

export const T = { x: 1.0, z: 0.02, rx: 1.14, rz: 0.6, h: 0.56, sx: 0.78, sz: 0.43 }; // 桌面椭圆、转盘椭圆
const ell = (rx, rz, y, a) => [T.x + rx * Math.sin(a), y, T.z + rz * Math.cos(a)];
const poly = (ctx, P, pts) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); };
const ring = (rx, rz, y, n = 48) => [...Array(n)].map((_, i) => ell(rx, rz, y, (i / n) * TAU));
const HEM = 0.14;
const outline = () => [...[...Array(25)].map((_, i) => ell(T.rx, T.rz, T.h, Math.PI / 2 + (i / 24) * Math.PI)), ...[...Array(25)].map((_, i) => ell(T.rx + 0.03, T.rz + 0.03, HEM, -Math.PI / 2 + (i / 24) * Math.PI))];

// 座位：站位点在椅子前；table 描述"手搁在哪儿、碗放在哪儿"
export { edge, fit, outline, poly, ell };
export const S = (x, z, deg) => ({ x, z, face: (deg * Math.PI) / 180 });
const SEATS = { seat1: S(-0.27, 0.1, 58), seat2: S(0.36, -0.66, 20), seat3: S(1.0, -0.76, 0), seat4: S(1.64, -0.66, -20), seat5: S(2.27, 0.1, -58) };
const edge = (x, z, f) => { let lo = 0, hi = 1.4; const inside = (d) => ((x + f[0] * d - T.x) / T.rx) ** 2 + ((z + f[1] * d - T.z) / T.rz) ** 2 < 1; if (!inside(hi)) hi = 0.9; for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (inside(m)) hi = m; else lo = m; } return [x + f[0] * (hi + 0.05), z + f[1] * (hi + 0.05)]; };
export const placeOf = (n, inset = 0.15, seats = SEATS) => { const s = seats[n]; const e = edge(s.x, s.z, [Math.sin(s.face), Math.cos(s.face)]); const dx = T.x - e[0], dz = T.z - e[1], l = Math.hypot(dx, dz); return [e[0] + (dx / l) * inset + (n === 'seat3' && seats === SEATS ? 0.27 : 0), /* 主位的碗往旁边放：正前方有鱼挡着 */ T.h + 0.01, e[1] + (dz / l) * inset]; };
const TABLE = { h: T.h, half: 0.15, edge };
// 每个人坐多高、离桌多近按身量调：孩子垫高、往前挪，肩膀都露出桌面差不多高
const fit = (b) => ({ h: clamp(T.h + 0.19 - b.spine1 - 0.72 * b.spine2, 0.36, 0.62), depth: 0.05 - Math.max(0, 0.98 - b.scale) * 0.62, table: TABLE });

// 转盘上的菜（鱼是道具，不在这里）：角度 a、种类
export const DISHES = [{ id: 'meatball', a: 0.55, name: '狮子头' }, { id: 'greens', a: 1.6, name: '青菜' }, { id: 'shrimp', a: 2.65, name: '大虾' }, { id: 'tofu', a: 3.7, name: '豆腐' }, { id: 'rolls', a: 4.75, name: '春卷' }, { id: 'beef', a: 5.8, name: '酱牛肉' }];
export const dishPos = (id, spin) => { const d = DISHES.find((q) => q.id === id); return d ? ell(T.sx * 0.76, T.sz * 0.76, T.h + 0.06, d.a + spin) : [T.x, T.h + 0.1, T.z]; };
export const DISH_COL = { fish: '#f3dcc0', meatball: '#8a4a26', greens: '#4f9a4a', shrimp: '#e8704a', tofu: '#f3e6c4', rolls: '#d99a48', beef: '#7a3a2c' };
function dish(ctx, P, d, spin) {
  const p = dishPos(d.id, spin), q = P([p[0], T.h + 0.035, p[2]]), s = q[2]; const E = (x, y, rx, ry, c, r = 0) => { ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(q[0] + x * s, q[1] - y * s, rx * s, ry * s, r, 0, TAU); ctx.fill(); };
  E(0.01, -0.012, 0.128, 0.036, 'rgba(40,10,6,0.35)'); E(0, 0, 0.125, 0.036, '#f4efe4'); E(0, 0.006, 0.1, 0.026, '#dfe7ec');
  const c = DISH_COL[d.id], hi = 'rgba(255,240,210,0.45)';
  if (d.id === 'meatball') for (const [x, y] of [[-0.045, 0.035], [0.045, 0.035], [0, 0.028], [0, 0.085]]) { E(x, y, 0.042, 0.04, c); E(x - 0.012, y + 0.014, 0.012, 0.009, hi); }
  if (d.id === 'greens') for (let i = 0; i < 9; i++) E(lerp(-0.07, 0.07, hash(i * 3.1)), 0.02 + 0.035 * hash(i * 1.7), 0.034, 0.013, i % 3 ? c : '#7fbf62', (hash(i) - 0.5) * 1.6);
  if (d.id === 'shrimp') for (const x of [-0.055, -0.018, 0.02, 0.058]) { ctx.strokeStyle = c; ctx.lineWidth = 0.026 * s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.arc(q[0] + x * s, q[1] - 0.026 * s, 0.026 * s, Math.PI * 0.9, TAU * 0.98); ctx.stroke(); E(x + 0.026, 0.02, 0.008, 0.008, '#fbe1cf'); }
  if (d.id === 'tofu') for (const [x, y] of [[-0.05, 0.02], [0.005, 0.018], [0.058, 0.022], [-0.022, 0.056], [0.034, 0.056]]) { ctx.fillStyle = c; ctx.fillRect(q[0] + (x - 0.024) * s, q[1] - (y + 0.018) * s, 0.048 * s, 0.034 * s); ctx.fillStyle = 'rgba(190,70,40,0.6)'; ctx.fillRect(q[0] + (x - 0.024) * s, q[1] - (y + 0.018) * s, 0.048 * s, 0.009 * s); }
  if (d.id === 'rolls') for (const [x, y] of [[-0.05, 0.022], [0.0, 0.018], [0.05, 0.022], [-0.024, 0.054], [0.026, 0.054]]) { E(x, y, 0.046, 0.017, c, -0.25); E(x - 0.01, y + 0.006, 0.02, 0.005, hi, -0.25); }
  if (d.id === 'beef') for (let i = 0; i < 6; i++) { E(-0.06 + i * 0.024, 0.026 + 0.004 * (i % 2), 0.03, 0.026, i % 2 ? c : '#934a38'); E(-0.06 + i * 0.024, 0.03, 0.012, 0.005, 'rgba(240,200,170,0.4)'); }
}
export function chair(ctx, P, s) { const f = [Math.sin(s.face), Math.cos(s.face)], c = [s.x - f[0] * 0.3, s.z - f[1] * 0.3], r = [-f[1], f[0]]; const at = (u, y) => [c[0] + r[0] * u, y, c[1] + r[1] * u];
  poly(ctx, P, [at(-0.2, 0), at(0.2, 0), at(0.2, 0.9), at(-0.2, 0.9)]); ctx.strokeStyle = '#4a2a1c'; const w = P(at(0, 0.5))[2]; ctx.lineJoin = 'round'; ctx.fillStyle = '#7a452b'; ctx.fill(); ctx.lineWidth = 0.02 * w; ctx.stroke();
  if (Math.abs(s.face) > 0.8) { const g = (u, v, y) => [c[0] + r[0] * u + f[0] * v, y, c[1] + r[1] * u + f[1] * v], H = 0.4; ctx.strokeStyle = '#4a2a1c'; ctx.lineCap = 'round'; for (const [u, v] of [[-0.17, 0.34], [0.17, 0.34]]) { const a = P(g(u, v, H)), b = P(g(u, v, 0)); ctx.lineWidth = 0.035 * a[2]; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); } poly(ctx, P, [g(-0.2, 0, H), g(0.2, 0, H), g(0.2, 0.38, H), g(-0.2, 0.38, H)]); ctx.fillStyle = '#c23f34'; ctx.fill(); ctx.lineWidth = 0.02 * w; ctx.stroke(); } // 两侧的椅子看得见椅面
  poly(ctx, P, [at(-0.14, 0.52), at(0.14, 0.52), at(0.14, 0.82), at(-0.14, 0.82)]); ctx.fillStyle = '#93583a'; ctx.fill(); }
export function table(ctx, P, t, env, o = {}) { // o：别的布景借这张桌子用 —— seats 座位、top 桌面中间画什么、bare 桌上先不摆碗筷
  const seats = o.seats || SEATS;
  // 地上的影子、桌布
  ctx.fillStyle = 'rgba(42,22,16,0.4)'; poly(ctx, P, ring(T.rx + 0.06, T.rz + 0.12, 0)); ctx.fill();
  poly(ctx, P, outline()); const a = P(ell(T.rx, T.rz, T.h, 0)), b = P(ell(T.rx, T.rz, HEM, 0)); const g = ctx.createLinearGradient(0, a[1], 0, b[1]); g.addColorStop(0, '#b9332b'); g.addColorStop(1, '#7c1f1d'); ctx.fillStyle = g; ctx.fill();
  for (let i = 0; i <= 14; i++) { const an = -Math.PI / 2 + ((i + 0.5) / 15) * Math.PI, p = P(ell(T.rx, T.rz, T.h - 0.03, an)), q = P(ell(T.rx + 0.03, T.rz + 0.03, HEM, an + 0.03)); ctx.strokeStyle = i % 2 ? 'rgba(60,8,10,0.28)' : 'rgba(255,170,120,0.13)'; ctx.lineWidth = 0.03 * p[2]; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
  for (const [y, w, c] of [[HEM + 0.03, 0.026, '#e6b34a'], [HEM + 0.085, 0.01, '#e6b34a']]) { ctx.strokeStyle = c; ctx.lineWidth = w * a[2]; ctx.beginPath(); for (let i = 0; i <= 24; i++) { const q = P(ell(T.rx + 0.027, T.rz + 0.027, y, -Math.PI / 2 + (i / 24) * Math.PI)); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke(); }
  // 桌面
  poly(ctx, P, ring(T.rx, T.rz, T.h)); const k = ctx.createRadialGradient(a[0], P([T.x, T.h, T.z])[1], 0, a[0], P([T.x, T.h, T.z])[1], T.rx * a[2]); k.addColorStop(0, '#d9503f'); k.addColorStop(1, '#ad2f28'); ctx.fillStyle = k; ctx.fill(); ctx.strokeStyle = '#e6b34a'; ctx.lineWidth = 0.014 * a[2]; ctx.stroke();
  // 每个座位的碗、酒杯、筷子：手里拿着的就不画在桌上
  const places = (o.bare ? [] : Object.keys(seats)).map((n) => ({ n, p: placeOf(n, 0.15, seats), st: (env.places || {})[n] || {} })).sort((q, r) => q.p[2] - r.p[2]);
  const place = ({ n, p, st }) => { const q = P(p), s = q[2], sd = p[0] > T.x + 0.1 ? -1 : 1; ctx.fillStyle = 'rgba(40,8,6,0.35)'; ctx.beginPath(); ctx.ellipse(q[0] + 0.01 * s, q[1], 0.078 * s, 0.024 * s, 0, 0, TAU); ctx.fill();
    const full = Math.min(st.bowl || 0, 6); for (let i = 0; i < full; i++) { ctx.fillStyle = st.cols[i] || DISH_COL.fish; ctx.beginPath(); ctx.ellipse(q[0] + [-0.03, 0.03, 0, -0.018, 0.02, 0][i] * s, q[1] - (0.06 + [0, 0, 0.02, 0.034, 0.036, 0.058][i]) * s, 0.032 * s, 0.021 * s, i * 0.7, 0, TAU); ctx.fill(); ctx.strokeStyle = 'rgba(120,70,40,0.35)'; ctx.lineWidth = 0.004 * s; ctx.stroke(); }
    ctx.fillStyle = '#f6f3ea'; ctx.beginPath(); ctx.moveTo(q[0] - 0.068 * s, q[1] - 0.058 * s); ctx.quadraticCurveTo(q[0] - 0.05 * s, q[1] + 0.012 * s, q[0], q[1] + 0.012 * s); ctx.quadraticCurveTo(q[0] + 0.05 * s, q[1] + 0.012 * s, q[0] + 0.068 * s, q[1] - 0.058 * s); ctx.quadraticCurveTo(q[0], q[1] - 0.04 * s, q[0] - 0.068 * s, q[1] - 0.058 * s); ctx.fill(); ctx.strokeStyle = '#c23a30'; ctx.lineWidth = 0.007 * s; ctx.beginPath(); ctx.moveTo(q[0] - 0.061 * s, q[1] - 0.036 * s); ctx.quadraticCurveTo(q[0], q[1] - 0.02 * s, q[0] + 0.061 * s, q[1] - 0.036 * s); ctx.stroke();
    if (st.cup !== false) { const x = q[0] - sd * 0.125 * s, y = q[1]; ctx.fillStyle = 'rgba(240,248,255,0.75)'; ctx.fillRect(x - 0.021 * s, y - 0.068 * s, 0.042 * s, 0.07 * s); ctx.fillStyle = '#e8a53c'; ctx.fillRect(x - 0.018 * s, y - 0.042 * s, 0.036 * s, 0.04 * s); }
    if (st.chop !== false) { ctx.strokeStyle = '#5a2d1c'; ctx.lineWidth = 0.009 * s; ctx.lineCap = 'round'; for (const o of [0, 0.014]) { ctx.beginPath(); ctx.moveTo(q[0] + sd * 0.1 * s, q[1] + (0.006 + o) * s); ctx.lineTo(q[0] + sd * 0.27 * s, q[1] + (o - 0.006) * s); ctx.stroke(); } } };
  for (const p of places.filter((q) => q.p[2] < T.z - 0.1)) place(p);
  if (o.top) { o.top(ctx, P, t, env); for (const p of places.filter((q) => q.p[2] >= T.z - 0.1)) place(p); return; }
  // 转盘
  poly(ctx, P, ring(T.sx + 0.01, T.sz + 0.01, T.h + 0.005)); ctx.fillStyle = 'rgba(50,10,8,0.45)'; ctx.fill(); poly(ctx, P, ring(T.sx, T.sz, T.h + 0.028)); ctx.fillStyle = '#8a4f2f'; ctx.fill(); poly(ctx, P, ring(T.sx - 0.02, T.sz - 0.015, T.h + 0.032)); ctx.fillStyle = '#b57446'; ctx.fill();
  const sp = env.spin || 0; ctx.strokeStyle = 'rgba(80,40,20,0.3)'; ctx.lineWidth = 0.008 * a[2]; for (let i = 0; i < 6; i++) { const u = P(ell(T.sx - 0.03, T.sz - 0.02, T.h + 0.033, sp + (i / 6) * TAU)), v = P(ell(0.2, 0.11, T.h + 0.033, sp + (i / 6) * TAU)); ctx.beginPath(); ctx.moveTo(u[0], u[1]); ctx.lineTo(v[0], v[1]); ctx.stroke(); }
  const items = DISHES.map((d) => ({ z: dishPos(d.id, sp)[2], f: () => dish(ctx, P, d, sp) })); if (env.fish) items.push({ z: env.fishZ, f: () => env.fish(ctx, P) }); items.sort((q, r) => q.z - r.z).forEach((q) => q.f());
  for (const p of places.filter((q) => q.p[2] >= T.z - 0.1)) place(p);
}

const { sofa: _s, behind_sofa: _b, cabinet: _c, ...looks } = home.looks;
const keep = (p) => ![-0.95, 0.1, -0.92].some((z) => Math.abs(p.z - z) < 1e-6); // 去掉沙发、茶几和边柜（给上菜的人留出过道）
const seats = {}, marks = {}; for (const n in SEATS) { const s = SEATS[n]; seats[n] = { spots: { [n]: [s.x, s.z] }, face: s.face, h: 0.45, depth: 0.05, fit }; marks[n] = [s.x, s.z]; }
export default {
  ...home, id: 'spring_table', name: '年夜饭的圆桌',
  desc: '除夕夜，还是那间过年的客厅，中间摆着一张带转盘的大圆桌，五个座位朝观众围成半圈：从画左到画右 seat1（左侧，适合孩子）、seat2、seat3（正中主位）、seat4、seat5（右侧）。厨房在右（off_right），入户门在左（off_left）。上菜的人站在 serve_right / serve_left。转盘会转、鱼头会指着人：spin / pick / toast 只在这个布景里能用（格式文档 5.8 节）。窗外能放烟花（cue: fireworks）。',
  formAt: [0.3, 0.9], tableTop: { z: 0.35, over: (w) => w[1] > T.h - 0.04 && ((w[0] - T.x) / (T.rx + 0.05)) ** 2 + ((w[2] - T.z) / (T.rz + 0.06)) ** 2 < 1, path: (ctx, P) => poly(ctx, P, outline()) },
  table: T, seatNames: Object.keys(SEATS), placeOf, dishPos, dishes: DISHES, dishCol: DISH_COL, pitchAdd: 0.1,
  marks: { center: [-0.9, 0.3], left: [-1.6, 0.1], right: [2.95, 0.55], far_left: [-2.3, 0.2], far_right: [3.05, 0.5], off_left: [-4, -0.4], off_right: [5.7, 0.4], front: [0.2, 0.95], back: [1, -1.4], door: [-2.1, -0.4], window: [-0.78, -1.4], serve_right: [2.62, -0.5], serve_left: [-0.7, -0.5], behind_table: [1.0, -1.35], ...marks },
  seats, surfaces: { turntable: { y: T.h + 0.02, pos: [T.x, T.z] }, table: { y: T.h, pos: [T.x - 0.2, T.z + 0.45] }, ground: { y: 0 } },
  looks: { ...looks, table: [T.x, T.h + 0.1, T.z] },
  obstacles: [{ x0: T.x - T.rx + 0.06, x1: T.x + T.rx - 0.06, z0: T.z - T.rz + 0.04, z1: T.z + T.rz - 0.04 }, ...living.obstacles.filter((o) => o.x0 > 2.9 || o.x1 < -2)],
  wide: { x: 0.7, y: 0.86, w: 5.6 },
  pieces(P, t, env) { const base = living.pieces(P, t, env).filter(keep);
    return [...base, ...Object.values(SEATS).map((s) => ({ z: s.z - 0.28, draw: (ctx) => chair(ctx, P, s) })), { z: 0.35, draw: (ctx) => table(ctx, P, t, env) },
      { z: -1.9, draw: (ctx) => { lantern(ctx, P, -1.95, -1.9, 2.2, 0.34, t, 0); lantern(ctx, P, 0.32, -1.9, 2.3, 0.28, t, 1); lantern(ctx, P, 3.2, -1.9, 2.25, 0.34, t, 2); } }]; },
};
