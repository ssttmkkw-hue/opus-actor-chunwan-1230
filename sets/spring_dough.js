// 布景：除夕下午包饺子。还是年夜饭那间屋子、那张桌子，转盘撤了，铺上面板：每人面前一块地方干活（包 / 擀），饺子一个一个码在自己跟前。
// cue gather：各人把包好的饺子推到中间的盖帘上，面板撤走，摆上碗筷。
import home from './spring_table.js';
import living from './living_room.js';
import { lantern } from './spring_home.js';
import { T, S, edge, fit, outline, poly, ell, chair, table, placeOf } from './spring_table.js';
import { dumpling } from '../engine/props.js';
import { clamp, hash, lerp, smooth, TAU } from '../engine/math.js';

const SEATS = { seat1: S(-0.27, 0.1, 58), seat2: S(0.55, -0.71, 12), seat3: S(1.45, -0.71, -12), seat4: S(2.27, 0.1, -58) };
// 每个人干活的那一小块地方：p = 正中，d = 往桌子中间，r = 自己的右手边
const FR = {}; for (const n in SEATS) { const s = SEATS[n], f = [Math.sin(s.face), Math.cos(s.face)], e = edge(s.x, s.z, f); FR[n] = { p: [e[0] + f[0] * 0.13, T.h + 0.01, e[1] + f[1] * 0.13], d: f, r: [-f[1], f[0]] }; }
const at = (n, u, v, y = 0) => { const f = FR[n]; return [f.p[0] + f.r[0] * u + f.d[0] * v, f.p[1] + y, f.p[2] + f.r[1] * u + f.d[1] * v]; };
const E = (c, P, p, rx, ry, col, lift = 0) => { const q = P(p); c.fillStyle = col; c.beginPath(); c.ellipse(q[0], q[1] - lift * q[2], rx * q[2], ry * q[2], 0, 0, TAU); c.fill(); return q; };
const spot = (n, i) => at(n, -0.3 + (i % 5) * 0.105 + (Math.floor(i / 5) % 2) * 0.03, 0.17 + Math.floor(i / 5) * 0.065, 0.02);

function board(c, P, t, env) {
  const g = env.cue ? env.cue('gather') : -1, k = g < 0 ? 0 : smooth(clamp(g / 0.9)); // 0 = 在干活，1 = 收拾好了
  if (k < 1) { c.save(); c.globalAlpha = 1 - k; poly(c, P, [...Array(40)].map((_, i) => ell(T.rx * 0.93, T.rz * 0.9, T.h + 0.004, (i / 40) * TAU))); c.fillStyle = '#e2c08a'; c.fill(); c.strokeStyle = '#a97b43'; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < 26; i++) { const a = hash(i * 3.7) * TAU, r = Math.sqrt(hash(i * 7.9)); E(c, P, ell(T.rx * 0.85 * r, T.rz * 0.8 * r, T.h + 0.008, a), 0.05 + 0.09 * hash(i), 0.012 + 0.02 * hash(i), 'rgba(255,252,240,0.55)'); } // 面粉
    for (const x of [-0.13, 0.13]) { const p = [T.x + x, T.h + 0.012, T.z + 0.02]; E(c, P, p, 0.115, 0.036, 'rgba(60,30,10,0.25)'); const q = E(c, P, p, 0.105, 0.05, x < 0 ? '#c8d8e4' : '#f2ece0', 0.035); E(c, P, p, 0.094, 0.034, x < 0 ? '#7f9a4c' : '#f7efdc', 0.056); if (x < 0) for (let i = 0; i < 9; i++) { c.fillStyle = i % 3 ? '#a9bf69' : '#e0a48c'; c.beginPath(); c.ellipse(q[0] + (hash(i) - 0.5) * 0.14 * q[2], q[1] - (0.056 + (hash(i * 5) - 0.5) * 0.03) * q[2], 0.012 * q[2], 0.007 * q[2], i, 0, TAU); c.fill(); } } // 馅盆、面团
    for (const n in FR) for (let i = 0; i < 4; i++) E(c, P, at(n, 0.21, 0.03, 0.006 + i * 0.007), 0.058, 0.02, i % 2 ? '#f9f0dc' : '#efe0c2'); // 摞着的皮
    c.restore(); }
  const cnt = {}; const L = (env.made || []).map((m) => { const i = (cnt[m.seat] = (cnt[m.seat] || 0) + 1) - 1; const a = spot(m.seat, i % 15); const b = [T.x + (hash(m.t * 3) - 0.5) * 0.3, T.h + 0.04, T.z + 0.08 + (hash(m.t * 7) - 0.5) * 0.1]; return { m, p: a.map((v, j) => lerp(v, b[j], k)) }; }); if (k < 1) L.sort((a, b) => a.p[2] - b.p[2]).forEach(({ m, p }) => { const q = P(p), u = clamp((t - m.t) / 0.12), z = q[2] * (1 + 0.25 * (1 - u)); c.save(); c.translate(q[0], q[1]); if (m.ugly) c.rotate((hash(m.t) - 0.5) * 0.9); dumpling(c, 0, -0.01 * z, (m.ugly ? 0.036 : 0.043) * z, m.burst ? '#e4d3a4' : '#f6ead0'); if (m.burst) { c.fillStyle = '#7f9a4c'; c.beginPath(); c.arc(0.012 * z, -0.012 * z, 0.014 * z, 0, TAU); c.fill(); } if (m.mark) { c.strokeStyle = '#c8322b'; c.lineWidth = 0.006 * z; c.beginPath(); for (let i = 0; i <= 12; i++) { const x = -0.04 + i * 0.0067; c[i ? 'lineTo' : 'moveTo'](x * z, (-0.045 + 0.011 * Math.abs(x) / 0.04 * 2 + 0.007 * (i % 2)) * z); } c.stroke(); } c.restore(); });
  const sort = (env.onTable || []).slice().sort((a, b) => a.z - b.z); for (const o of sort) { if (o.pid === 'tray' && k < 0.98) continue; o.draw(c, P); }
}
const seats = {}, marks = {}; for (const n in SEATS) { const s = SEATS[n]; seats[n] = { spots: { [n]: [s.x, s.z] }, face: s.face, h: 0.45, depth: 0.05, fit }; marks[n] = [s.x, s.z]; }
const { seat5: _5, ...base } = home.marks;
const PLATE = { id: 'plate', a: 0, name: '一大盘饺子' };
const surf = {}; for (const n in SEATS) { const p = placeOf(n, 0.15, SEATS), sd = p[0] > T.x ? -1 : 1; surf['by_' + n] = { y: T.h + 0.005, pos: [p[0] + sd * 0.16, p[2] + 0.075] }; }
export default {
  ...home, id: 'spring_dough', name: '包饺子的案板',
  desc: '除夕下午，还是年夜饭那间屋子那张大圆桌，铺上了面板：四个座位从画左到画右 seat1、seat2、seat3、seat4，每人面前一块地方干活——act work（do: wrap 包 / roll 擀）只在这个布景里能用。中间是馅盆和面团。cue gather：各人把饺子推到中间的盖帘（道具 tray，放在 plate 上）里，面板撤走，摆上碗筷；之后厨房（off_right）端来的一大盘饺子放在 plate 上，pick / bite 从 plate 或自己碗里夹。硬币一类的小东西放 by_seat1..4。',
  tableTop: { ...home.tableTop, path: (ctx, P) => poly(ctx, P, outline()) }, tableProps: true, seatNames: Object.keys(SEATS), placeOf: (n) => placeOf(n, 0.15, SEATS), workFrame: (n) => FR[n],
  dishes: [PLATE], dishPos: () => [T.x, T.h + 0.07, T.z + 0.06], dishCol: { ...home.dishCol, plate: '#f6ead0', fish: '#f6ead0' },
  marks: { ...base, ...marks }, seats, surfaces: { plate: { y: T.h, pos: [T.x, T.z + 0.06] }, table: { y: T.h, pos: [T.x, T.z + 0.3] }, ...surf, ground: { y: 0 } },
  cues: { ...home.cues, gather: '各人把包好的饺子推到中间，面板撤走，摆上碗筷（约一秒）' },
  looks: { ...home.looks, plate: [T.x, T.h + 0.08, T.z + 0.06] },
  pieces(P, t, env) { const keep = (p) => ![-0.95, 0.1, -0.92].some((z) => Math.abs(p.z - z) < 1e-6); const g = env.cue ? env.cue('gather') : -1;
    return [...living.pieces(P, t, env).filter(keep), ...Object.values(SEATS).map((s) => ({ z: s.z - 0.28, draw: (c) => chair(c, P, s) })), { z: 0.35, draw: (c) => table(c, P, t, env, { seats: SEATS, bare: g < 0.7, top: board }) },
      { z: -1.9, draw: (c) => { lantern(c, P, -1.95, -1.9, 2.2, 0.34, t, 0); lantern(c, P, 0.32, -1.9, 2.3, 0.28, t, 1); lantern(c, P, 3.2, -1.9, 2.25, 0.34, t, 2); } }]; },
};
