// 布景：除夕夜的客厅。房子还是 living_room 那一间（同样的家具、站位、灯），过年布置是一层单独的装饰：
// 墙上的大福字、窗花、挂灯笼和彩旗、里屋门的对联、茶几上的果盘和糖盒；窗外能放烟花（cue: fireworks）。
import base from './living_room.js';
import { clamp, hash, TAU, lerp } from '../engine/math.js';

const ZB = -2.3; const WIN = { x0: -1.45, x1: 0.0, y0: 0.95, y1: 2.2 };
const RED = '#c8322b', RED2 = '#a3231f', GOLD = '#f3c454', GOLD2 = '#d99a2c';
const KAI = '"LXGW WenKai","Noto Serif CJK SC","Noto Serif SC","Songti SC",serif';
const quad = (ctx, P, pts, col) => { ctx.beginPath(); pts.forEach((p, i) => { const q = P(p); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fillStyle = col; ctx.fill(); };
const text = (ctx, P, s, x, y, z, size, col = GOLD, w = 700) => { const q = P([x, y, z]); ctx.save(); ctx.font = `${w} ${size * q[2]}px ${KAI}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(s, q[0], q[1]); ctx.restore(); };

function fuDiamond(ctx, P, x, y, r) { // 斗方福字
  const D = (k, c) => quad(ctx, P, [[x, y + r * k, ZB], [x + r * k, y, ZB], [x, y - r * k, ZB], [x - r * k, y, ZB]], c);
  quad(ctx, P, [[x + 0.02, y + r - 0.03, ZB], [x + r + 0.02, y - 0.03, ZB], [x + 0.02, y - r - 0.03, ZB], [x - r + 0.02, y - 0.03, ZB]], 'rgba(40,16,8,0.28)');
  D(1, RED); D(0.9, GOLD2); D(0.865, RED); text(ctx, P, '福', x, y - 0.005, ZB, r * 1.02);
}
function couplet(ctx, P, s, x, y1, w, ch) { const h = s.length * ch + 0.06; quad(ctx, P, [[x - w / 2, y1, ZB], [x + w / 2, y1, ZB], [x + w / 2, y1 - h, ZB], [x - w / 2, y1 - h, ZB]], RED); [...s].forEach((c, i) => text(ctx, P, c, x, y1 - 0.03 - ch * (i + 0.5), ZB, ch * 0.82)); }
function paperCut(ctx, P, x, y, r) { // 窗花：六瓣镂空的圆
  const q = P([x, y, ZB]), R = r * q[2]; ctx.save(); ctx.translate(q[0], q[1]); ctx.fillStyle = RED; ctx.strokeStyle = RED; ctx.lineWidth = R * 0.12; ctx.beginPath(); ctx.arc(0, 0, R * 0.92, 0, TAU); ctx.stroke();
  for (let i = 0; i < 6; i++) { ctx.save(); ctx.rotate((i / 6) * TAU); ctx.beginPath(); ctx.ellipse(0, -R * 0.52, R * 0.17, R * 0.34, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(R * 0.42, -R * 0.68, R * 0.09, 0, TAU); ctx.fill(); ctx.restore(); }
  ctx.beginPath(); ctx.arc(0, 0, R * 0.2, 0, TAU); ctx.fill(); ctx.restore(); }

function fireworks(ctx, P, tau) { // 窗外的烟花：裁在四块玻璃里
  if (tau < 0) return; ctx.save(); ctx.beginPath(); const mx = -0.725, my = 1.73, g = 0.035;
  for (const [x0, x1] of [[WIN.x0 + 0.05, mx - g], [mx + g, WIN.x1 - 0.05]]) for (const [y0, y1] of [[WIN.y0 + 0.05, my - g], [my + g, WIN.y1 - 0.05]]) { const a = P([x0, y1, ZB]), b = P([x1, y0, ZB]); ctx.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  ctx.clip(); ctx.globalCompositeOperation = 'screen'; const COL = ['255,120,90', '255,210,110', '130,210,255', '255,150,210', '170,255,170'];
  for (let i = Math.max(0, Math.floor(tau / 0.8) - 3); i <= tau / 0.8; i++) { const u = (tau - i * 0.8) / 2.1; if (u < 0 || u > 1) continue; const c = COL[Math.floor(hash(i * 3.1) * 5)]; const q = P([lerp(-1.25, -0.2, hash(i * 7.7)), lerp(1.55, 2.05, hash(i * 5.3)), ZB]); const R = (0.2 + 0.18 * hash(i)) * q[2] * (1 - (1 - u) ** 3); const al = (1 - u) ** 1.2;
    const gl = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], R * 1.5 + 1); gl.addColorStop(0, `rgba(${c},${0.5 * al})`); gl.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = gl; ctx.fillRect(q[0] - R * 1.6, q[1] - R * 1.6, R * 3.2, R * 3.2);
    for (let k = 0; k < 18; k++) { const an = (k / 18) * TAU + i, r1 = R * (0.8 + 0.2 * hash(k + i)), dy = u * u * 0.1 * q[2]; ctx.strokeStyle = `rgba(${c},${al})`; ctx.lineWidth = 0.009 * q[2]; ctx.beginPath(); ctx.moveTo(q[0] + Math.cos(an) * r1 * 0.66, q[1] + Math.sin(an) * r1 * 0.66 + dy * 0.6); ctx.lineTo(q[0] + Math.cos(an) * r1, q[1] + Math.sin(an) * r1 + dy); ctx.stroke(); } }
  ctx.restore(); }

function lantern(ctx, P, x, z, y, s, t, i) { // 吊着的灯笼
  const top = P([x, 3.1, z]), q0 = P([x, y, z]), u = q0[2] * s; const sw = Math.sin(t * 0.8 + i * 1.9) * 0.02; const q = [q0[0] + sw * (q0[1] - top[1]), q0[1]];
  ctx.strokeStyle = '#6b3a22'; ctx.lineWidth = Math.max(1, 0.02 * u); ctx.beginPath(); ctx.moveTo(top[0], top[1]); ctx.lineTo(q[0], q[1] - 0.5 * u); ctx.stroke(); ctx.save(); ctx.translate(q[0], q[1]); ctx.rotate(-sw * 2);
  ctx.strokeStyle = GOLD2; ctx.lineWidth = 0.025 * u; for (let k = -2; k <= 2; k++) { ctx.beginPath(); ctx.moveTo(k * 0.035 * u, 0.44 * u); ctx.lineTo(k * 0.05 * u, (0.8 + 0.03 * Math.sin(t * 1.3 + k + i)) * u); ctx.stroke(); }
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 0.62 * u); g.addColorStop(0, '#ffb65c'); g.addColorStop(0.45, '#e8492f'); g.addColorStop(1, '#a8231f'); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 0.56 * u, 0.42 * u, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,110,0.55)'; ctx.lineWidth = 0.014 * u; for (const k of [0.2, 0.4]) { ctx.beginPath(); ctx.ellipse(0, 0, k * u, 0.42 * u, 0, 0, TAU); ctx.stroke(); }
  ctx.fillStyle = GOLD2; ctx.fillRect(-0.2 * u, -0.48 * u, 0.4 * u, 0.09 * u); ctx.fillRect(-0.2 * u, 0.39 * u, 0.4 * u, 0.08 * u); ctx.restore();
  ctx.save(); ctx.globalCompositeOperation = 'screen'; const h = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], 1.5 * u); h.addColorStop(0, 'rgba(255,140,70,0.34)'); h.addColorStop(1, 'rgba(255,140,70,0)'); ctx.fillStyle = h; ctx.fillRect(q[0] - 1.6 * u, q[1] - 1.6 * u, 3.2 * u, 3.2 * u); ctx.restore(); }
function bunting(ctx, P) { const n = 26, x0 = -2.25, x1 = 3.9; const Y = (u) => 2.56 - 0.13 * Math.abs(Math.sin(u * Math.PI * 3)); ctx.strokeStyle = GOLD2; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i <= 90; i++) { const u = i / 90, q = P([lerp(x0, x1, u), Y(u), ZB]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke();
  for (let i = 0; i < n; i++) { const u = (i + 0.5) / n, x = lerp(x0, x1, u), y = Y(u); quad(ctx, P, [[x - 0.055, y, ZB], [x + 0.055, y, ZB], [x, y - 0.13, ZB]], i % 2 ? RED : GOLD); } }
function tableGoods(ctx, P) { // 果盘、糖盒（靠左后，给道具留出右边）
  const y = 0.42, z = 0.2; const q = P([0.78, y, z]), s = q[2]; ctx.fillStyle = '#e9e2d2'; ctx.beginPath(); ctx.ellipse(q[0], q[1] - 0.02 * s, 0.12 * s, 0.03 * s, 0, 0, TAU); ctx.fill();
  for (const [dx, dy] of [[-0.06, 0.05], [0, 0.05], [0.06, 0.05], [-0.03, 0.105], [0.03, 0.105], [0, 0.155]]) { const cx = q[0] + dx * s, cy = q[1] - dy * s; ctx.fillStyle = '#ee8c2a'; ctx.beginPath(); ctx.arc(cx, cy, 0.036 * s, 0, TAU); ctx.fill(); ctx.fillStyle = 'rgba(255,225,160,0.5)'; ctx.beginPath(); ctx.arc(cx - 0.012 * s, cy - 0.012 * s, 0.012 * s, 0, TAU); ctx.fill(); ctx.fillStyle = '#4d8a3f'; ctx.fillRect(cx - 0.004 * s, cy - 0.04 * s, 0.012 * s, 0.01 * s); } }

export { quad, text, lantern, RED, GOLD, GOLD2 }; // 过年的装饰件，别的布景也用（spring_platform）
const lit = (env) => env.lightK ?? 1;
export default {
  ...base, id: 'spring_home', name: '除夕夜的客厅',
  desc: '过年的小客厅，除夕夜，灯亮着。和 living_room 是同一间屋子（同样的家具、站位和灯光规则），布置成过年的样子：大福字、窗花、灯笼、彩旗、对联、果盘。左侧入户门（从 off_left 经 door 进来），右侧是里屋和厨房（从 off_right 进来）。窗外可以放烟花（cue: fireworks，触发后一直放到结束）。站人最宽敞的是沙发左边的空地（x -2.4..0.3），四个人排开没问题；茶几和沙发在右半边。',
  formAt: [-0.55, 0.5], marks: { ...base.marks, off_right: [5.7, 0.4] },
  cues: { ...base.cues, fireworks: '窗外放烟花（一朵接一朵，直到演出结束）' },
  surfaces: { ...base.surfaces, table: { y: 0.42, pos: [1.22, 0.34] } },
  looks: { ...base.looks, fu: [1.12, 1.72, ZB], fireworks: [-0.72, 1.8, ZB] },
  drawFar(ctx, P, t, env) { base.drawFar(ctx, P, t, env); const k = lit(env); ctx.save(); ctx.globalAlpha = 1;
    fireworks(ctx, P, env.cue ? env.cue('fireworks') : -1);
    bunting(ctx, P); fuDiamond(ctx, P, 1.12, 1.76, 0.4); paperCut(ctx, P, -1.09, 1.36, 0.17); paperCut(ctx, P, -0.36, 1.36, 0.17);
    couplet(ctx, P, '春到人间福满堂', 3.77, 2.0, 0.19, 0.22); couplet(ctx, P, '年来喜气乐盈门', 5.03, 2.0, 0.19, 0.22);
    const a = P([3.95, 2.38, ZB]), b = P([4.85, 2.16, ZB]); ctx.fillStyle = RED; ctx.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); text(ctx, P, '阖家欢乐', 4.4, 2.27, ZB, 0.17);
    if (k < 1) { const f = P([-3, 3, ZB]), g = P([6, 0, ZB]); ctx.globalAlpha = 0.6 * (1 - k); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = '#4a55a0'; ctx.fillRect(f[0], f[1], g[0] - f[0], g[1] - f[1]); }
    ctx.restore(); },
  pieces(P, t, env) { return [...base.pieces(P, t, env), { z: 0.11, draw: (ctx) => tableGoods(ctx, P) },
    { z: -1.9, draw: (ctx) => { lantern(ctx, P, -1.95, -1.9, 2.2, 0.34, t, 0); lantern(ctx, P, 0.32, -1.9, 2.3, 0.28, t, 1); lantern(ctx, P, 3.2, -1.9, 2.25, 0.34, t, 2); } }]; },
};
