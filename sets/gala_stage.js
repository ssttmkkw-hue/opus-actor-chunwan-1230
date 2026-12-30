// 布景：社区春晚的舞台。一开始大幕合着（演员在幕前候场，灯暗），上方一块倒计时牌。
// cue curtain：大幕拉开，露出灯火通明的舞台和大屏；cue c8 / c3 / c1：牌子上的剩余时间；cue count：最后十秒，数字自己往下走，走到 0 放烟花。
// 剧本 env.open = 1：幕一开始就是开的（串场报幕用）。
import { quad, text, lantern, RED, GOLD, GOLD2 } from './spring_home.js';
import { clamp, hash, lerp, smooth, TAU } from '../engine/math.js';

const ZB = -2.3, ZC = -1.92, box = (c, P, x0, x1, y0, y1, z, col) => quad(c, P, [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], col);
const glow = (c, q, r, col, a) => { const g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(q[0] - r, q[1] - r, 2 * r, 2 * r); };
const cue = (env, n) => (env.cue ? env.cue(n) : -1);
const openK = (env) => (env.open ? 1 : (() => { const u = cue(env, 'curtain'); return u < 0 ? 0 : smooth(clamp(u / 2.2)); })());
const left = (env) => { const u = cue(env, 'count'); return u < 0 ? null : Math.max(0, 10 - Math.floor(u + 1e-6)); };
export const boardText = (env) => { const n = left(env); if (n != null) return n > 0 ? String(n).padStart(2, '0') : '新年'; let s = '08:00', b = 1e9; for (const [k, v] of [['c8', '08:00'], ['c3', '03:00'], ['c1', '01:00'], ['c30', '00:30'], ['c10', '00:10']]) { const u = cue(env, k); if (u >= 0 && u < b) { b = u; s = v; } } return s; };

function screen(c, P, t, env) { // 舞台深处的大屏
  box(c, P, -14, 14, 0, 4.2, ZB, '#4a0f14'); const g0 = P([0, 3, ZB]), g1 = P([0, 0, ZB]), g = c.createLinearGradient(0, g0[1], 0, g1[1]); g.addColorStop(0, '#b3241f'); g.addColorStop(1, '#e2602c'); box(c, P, -2.75, 2.75, 0.35, 2.85, ZB, g);
  const q = P([0, 1.7, ZB]); c.save(); const a = P([-2.75, 2.85, ZB]), b = P([2.75, 0.35, ZB]); c.beginPath(); c.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); c.clip(); c.translate(q[0], q[1]); for (let i = 0; i < 20; i++) { c.rotate(TAU / 20); c.fillStyle = 'rgba(255,214,120,0.13)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(3.4 * q[2], -0.22 * q[2]); c.lineTo(3.4 * q[2], 0.22 * q[2]); c.fill(); } c.restore();
  const n = left(env); if (n != null && n > 0) { const u = cue(env, 'count') % 1, s = 1.25 - 0.25 * smooth(clamp(u * 5)); text(c, P, String(n), 0, 1.62, ZB, 1.5 * s, '#fff3c8', 900); } else { text(c, P, n === 0 ? '过年好' : '社区春晚', 0, 1.95, ZB, 0.62, '#fff0bd', 900); if (n !== 0) text(c, P, '欢欢喜喜过大年', 0, 1.25, ZB, 0.27, '#ffd98a'); }
  const u0 = cue(env, 'count') - 10; if (u0 >= 0) { c.save(); c.globalCompositeOperation = 'screen'; for (let i = Math.max(0, Math.floor(u0 / 0.42) - 5); i <= u0 / 0.42; i++) { const u = (u0 - i * 0.42) / 1.9; if (u < 0 || u > 1) continue; const p = P([lerp(-2.4, 2.4, hash(i * 7.7)), lerp(1.2, 2.7, hash(i * 5.3)), ZB]), R = (0.34 + 0.3 * hash(i)) * p[2] * (1 - (1 - u) ** 3), al = (1 - u) ** 1.2, col = ['255,220,120', '255,150,120', '150,220,255', '255,170,220'][i % 4]; glow(c, p, R * 1.4 + 1, col, 0.4 * al); for (let k = 0; k < 20; k++) { const an = (k / 20) * TAU + i; c.strokeStyle = `rgba(${col},${al})`; c.lineWidth = 0.013 * p[2]; c.beginPath(); c.moveTo(p[0] + Math.cos(an) * R * 0.62, p[1] + Math.sin(an) * R * 0.62 + u * u * 8); c.lineTo(p[0] + Math.cos(an) * R, p[1] + Math.sin(an) * R + u * u * 14); c.stroke(); } } c.restore(); }
  for (const x of [-3.05, 3.05]) { box(c, P, x - 0.2, x + 0.2, 0.3, 2.9, ZB, RED); [...(x < 0 ? '锣鼓喧天辞旧岁' : '灯火满堂迎新春')].forEach((k, i) => text(c, P, k, x, 2.68 - i * 0.35, ZB, 0.28)); } }
function drape(c, P, x0, x1, side, t, sway) { // 一扇大幕，side: 靠哪边收
  const N = 18, y0 = 0.03, y1 = 3.6; for (let i = 0; i < N; i++) { const a = lerp(x0, x1, i / N), b = lerp(x0, x1, (i + 1) / N) + 0.004, w = sway * 0.05 * Math.sin(t * 3 + i); const p = P([a, y1, ZC]), q = P([b, y0, ZC]), g = c.createLinearGradient(p[0], 0, q[0], 0); g.addColorStop(0, '#5d1013'); g.addColorStop(0.45, '#b2262a'); g.addColorStop(1, '#6f1417'); quad(c, P, [[a, y1, ZC], [b, y1, ZC], [b + w, y0, ZC], [a + w, y0, ZC]], g); } const h = P([x0, 0.16, ZC]), e = P([x1, 0.06, ZC]); c.fillStyle = GOLD2; c.fillRect(Math.min(h[0], e[0]), h[1], Math.abs(e[0] - h[0]), e[1] - h[1]); void side; }

export default {
  id: 'gala_stage', name: '社区春晚的舞台',
  desc: '社区礼堂的舞台，除夕夜。开场时大幕合着、灯是暗的，演员站在幕前候场（左边 off_left 是化妆间，右边 off_right 是导播台和台口），头顶一块倒计时牌写着离零点还有多久（cue c8 / c3 / c1 / c30 / c10 换数字）。cue curtain 拉开大幕（约 2.2 秒），露出大屏，这时把灯调到 1。cue count 是最后十秒：数字一秒一个，正好和 say 的 count:1 对上，走到 0 时大屏放烟花。剧本写 "env": { "open": 1 } 则幕一直开着（报幕用）。道具箱 crate 可以坐。',
  bounds: { x0: -2.9, x1: 2.9, z0: -1.4, z1: 1.0 },
  marks: { center: [0, 0.2], left: [-1.4, 0.2], right: [1.4, 0.2], far_left: [-2.5, 0.2], far_right: [2.5, 0.2], off_left: [-4.8, 0.1], off_right: [4.8, 0.1], front: [0, 0.8], back: [0, -1.2], line1: [-1.65, 0.3], line2: [-0.75, 0.3], line3: [0.15, 0.3], line4: [1.05, 0.3], monitor: [2.35, 0.35], crate: [-2.45, -0.62] },
  seats: { crate: { spots: { crate: [-2.45, -0.62] }, face: 0.3, h: 0.42, depth: 0.2 } }, surfaces: { ground: { y: 0 }, crate: { y: 0.44, pos: [-2.45, -0.8] } }, formAt: [0, 0.4],
  looks: { clock: [1.72, 2.45, -1.7], curtain: [0, 1.6, ZC], screen: [0, 1.7, ZB], stage: [0.4, 1.4, ZC], door: [4.4, 1.2, 0], far_left: [-12, 1, 0.2], far_right: [12, 1, 0.2] },
  cues: { curtain: '大幕向两边拉开（约 2.2 秒）', c8: '倒计时牌：08:00', c3: '倒计时牌：03:00', c1: '倒计时牌：01:00', c30: '倒计时牌：00:30', c10: '倒计时牌：00:10', count: '最后十秒：10 → 0，一秒一个，然后满屏烟花' },
  dof: 0.7, vignette: 0.55, wide: { x: 0, y: 1.12, w: 6.6 },
  obstacles: [{ x0: -2.75, x1: -2.15, z0: -1.05, z1: -0.65 }],
  lighting(t, env) { const k = clamp(env.lightK ?? 1); return { amb: ['#fff2e0', lerp(0, 1, k) > 0.5 ? '#f0c9a8' : '#c9b4c8', k > 0.5 ? '#c0807a' : '#7d6f98'], ambA: [lerp(0.62, 0.36, k), lerp(0.4, 0.22, k)], keys: [{ pos: [-1.6, 3.0, 1.2], color: '#ffe3b4', rim: '#fff3d8', radius: 4.6, strength: lerp(0.55, 1, k) }, { pos: [2.2, 3.0, 0.8], color: '#ffd09a', rim: '#ffe9c8', radius: 4.2, strength: lerp(0.45, 0.9, k) }], fill: { color: k > 0.5 ? '#ffb9a0' : '#8fa0e0', alpha: 0.3, dir: [0.8, 0.4] }, shadow: { color: '#220a10', alpha: 0.34 } }; },
  drawFar(c, P, t, env) { const { W, H } = env, o = openK(env), k = clamp(env.lightK ?? 1); c.fillStyle = '#23090d'; c.fillRect(0, 0, W, H); if (o > 0.001) screen(c, P, t, env);
    quad(c, P, [[-14, 0, ZB], [14, 0, ZB], [14, 0, 5], [-14, 0, 5]], '#7a4a30'); c.strokeStyle = 'rgba(40,18,10,0.4)'; c.lineWidth = 1.3; c.beginPath(); for (let i = -22; i <= 22; i++) { const p = P([i * 0.42, 0, ZB]), q = P([i * 0.42, 0, 3]); c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); } c.stroke();
    if (o > 0) { c.save(); c.globalCompositeOperation = 'screen'; glow(c, P([0, 0.1, -0.6]), 3.4 * P([0, 0, 0])[2], '255,190,110', 0.28 * o); c.restore(); }
    const mv = cue(env, 'curtain'), sw = mv >= 0 && mv < 3 ? Math.exp(-Math.max(0, mv - 2) * 2) : 0.12; for (const s of [-1, 1]) drape(c, P, s * lerp(-0.02, 2.95, o), s * 5.4, s, t, sw);
    box(c, P, -9, 9, 3.0, 4.6, ZC + 0.02, '#7d181b'); for (let i = -20; i <= 20; i++) { const p = P([i * 0.36, 3.02, ZC + 0.02]); c.fillStyle = GOLD; c.beginPath(); c.ellipse(p[0], p[1], 0.18 * p[2], 0.09 * p[2], 0, 0, Math.PI); c.fill(); } // 幕楣
    if (k < 1) { c.save(); c.globalAlpha = 0.52 * (1 - k); c.globalCompositeOperation = 'multiply'; c.fillStyle = '#3a3568'; c.fillRect(0, 0, W, H); c.restore(); } },
  pieces(P, t, env) { const s = boardText(env), hot = left(env) != null || ['00:30', '00:10'].includes(s); return [
    { z: -1.7, draw: (c) => { const X = 1.72, up = env.open ? 9 : 2.2 * smooth(clamp(cue(env, 'curtain') / 1.1)) - 0.27; if (up > 1.8) return; box(c, P, X - 0.5, X - 0.46, 3.0 + up, 4.6 + up, -1.7, '#2a2024'); box(c, P, X + 0.46, X + 0.5, 3.0 + up, 4.6 + up, -1.7, '#2a2024'); box(c, P, X - 0.86, X + 0.86, 2.4 + up, 3.02 + up, -1.7, '#15121a'); box(c, P, X - 0.81, X + 0.81, 2.45 + up, 2.97 + up, -1.7, '#251318'); text(c, P, '距零点', X, 2.88 + up, -1.7, 0.12, '#f3c9a0', 500); c.save(); c.shadowColor = hot ? '#ff4030' : '#ff8a30'; c.shadowBlur = 16; text(c, P, s, X, 2.64 + up, -1.7, 0.36, hot ? '#ff5a45' : '#ffb04a', 700); c.restore(); } },
    { z: -0.85, draw: (c) => { box(c, P, -2.75, -2.15, 0, 0.42, -0.66, '#6b4a34'); quad(c, P, [[-2.75, 0.42, -1.0], [-2.15, 0.42, -1.0], [-2.15, 0.42, -0.66], [-2.75, 0.42, -0.66]], '#8a6246'); box(c, P, -2.7, -2.2, 0.05, 0.37, -0.65, '#7a563d'); text(c, P, '道具', -2.45, 0.21, -0.64, 0.17, '#e8d3a8', 700); } }, // 道具箱
    { z: -1.6, draw: (c) => { lantern(c, P, -3.0, -1.6, 2.5, 0.36, t, 0); lantern(c, P, 3.0, -1.6, 2.5, 0.36, t, 1); } }]; },
};
