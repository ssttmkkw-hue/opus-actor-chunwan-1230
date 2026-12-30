// 布景：小年夜的冬夜小站。车站还是 platform_night 那一个（同样的站位、长椅、列车），过年布置是单独的一层：
// 站台上方的红横幅、两串灯笼、站牌上的福字；远处镇子上空能放烟花（cue: fireworks）。
import base from './platform.js';
import { quad, text, lantern, RED, GOLD, GOLD2 } from './spring_home.js';
import { hash, lerp, TAU } from '../engine/math.js';

const ZB = -2.1, POLES = [-1.72, 1.32], Y = 1.98;
function skyFireworks(ctx, P, tau) { // 山后镇子上空的烟花：大、远、慢
  if (tau < 0) return; ctx.save(); ctx.globalCompositeOperation = 'screen'; const COL = ['255,130,90', '255,214,120', '140,210,255', '255,160,215', '180,255,180'];
  for (let i = Math.max(0, Math.floor(tau / 0.7) - 4); i <= tau / 0.7; i++) { const u = (tau - i * 0.7) / 2.5; if (u < 0 || u > 1) continue; const c = COL[Math.floor(hash(i * 3.1) * 5)], q = P([lerp(-17, 17, hash(i * 7.7)), lerp(-1.5, 1.6, hash(i * 5.3)), -70]); const R = (2.2 + 1.9 * hash(i * 1.3)) * q[2] * (1 - (1 - u) ** 3), al = (1 - u) ** 1.3;
    const g = ctx.createRadialGradient(q[0], q[1], 0, q[0], q[1], R * 1.6 + 1); g.addColorStop(0, `rgba(${c},${0.6 * al})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(q[0] - R * 1.7, q[1] - R * 1.7, R * 3.4, R * 3.4);
    ctx.strokeStyle = `rgba(${c},${al})`; ctx.lineWidth = 3; for (let k = 0; k < 22; k++) { const an = (k / 22) * TAU + i, r = R * (0.8 + 0.2 * hash(k + i)), dy = u * u * 1.1 * q[2]; ctx.beginPath(); ctx.moveTo(q[0] + Math.cos(an) * r * 0.62, q[1] + Math.sin(an) * r * 0.62 + dy * 0.6); ctx.lineTo(q[0] + Math.cos(an) * r, q[1] + Math.sin(an) * r + dy); ctx.stroke(); } }
  ctx.restore(); }
function banner(ctx, P, t) { // 两根杆子拉着的横幅，风里微微鼓动
  for (const x of POLES) quad(ctx, P, [[x - 0.03, 0, ZB], [x + 0.03, 0, ZB], [x + 0.03, Y + 0.25, ZB], [x - 0.03, Y + 0.25, ZB]], '#161c3c');
  const [x0, x1] = POLES, n = 24, dy = (u) => -0.035 * Math.sin(u * Math.PI) + 0.012 * Math.sin(u * 7 + t * 1.6); ctx.beginPath(); for (let i = 0; i <= n; i++) { const u = i / n, q = P([lerp(x0, x1, u), Y + 0.17 + dy(u), ZB]); if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } for (let i = n; i >= 0; i--) { const u = i / n, q = P([lerp(x0, x1, u), Y - 0.17 + dy(u), ZB]); ctx.lineTo(q[0], q[1]); } ctx.closePath(); ctx.fillStyle = RED; ctx.fill(); ctx.strokeStyle = GOLD2; ctx.lineWidth = 2; ctx.stroke();
  [...'欢迎回家过年'].forEach((c, i) => { const u = (i + 0.75) / 6.5; text(ctx, P, c, lerp(x0, x1, u), Y + dy(u), ZB, 0.25); }); quad(ctx, P, [[x0, Y + 0.2, ZB], [x1, Y + 0.2, ZB], [x1, Y + 0.24, ZB], [x0, Y + 0.235, ZB]], 'rgba(200,212,240,0.75)'); }

export default {
  ...base, id: 'spring_platform', name: '过年的冬夜小站',
  desc: '下雪的小镇火车站台，年三十的夜。和 platform_night 是同一个车站（同样的站位、长椅和列车规则），挂着“欢迎回家过年”的红横幅和灯笼。下车出站的人从 off_right 进来，镇上来接站的人从 off_left 进来。站牌“雾溪”在左后方。',
  cues: { ...base.cues, fireworks: '远处镇子上空放烟花（一朵接一朵，直到演出结束）' }, formAt: [-0.35, 0.5],
  looks: { ...base.looks, banner: [-0.2, Y, ZB], fireworks: [2, 6, -30], sign: [-2.9, 1.5, -1.7] },
  lighting(t, env) { const L = base.lighting(t, env); // 灯笼把整个站台照暖：左半边的人脸也要看得清
    return { ...L, amb: ['#d3d3ec', '#a9aede', '#7f86c2'], ambA: [0.6, 0.4], keys: [...L.keys.map((k) => ({ ...k, strength: (k.strength ?? 1) * 0.8 })), ...POLES.map((x) => ({ pos: [x, 1.9, -0.6], color: '#ffb884', rim: '#ffd0a0', radius: 2.7, strength: 0.72 }))] }; },
  vignette: 0.5,
  drawFar(ctx, P, t, env) { base.drawFar(ctx, P, t, env); skyFireworks(ctx, P, env.cue ? env.cue('fireworks') : -1);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; for (const x of POLES) { const c = P([x, 0, -0.6]), r = 2.3 * c[2]; ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, 0.26); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, 'rgba(255,150,90,0.42)'); g.addColorStop(1, 'rgba(255,120,70,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill(); ctx.restore(); } ctx.restore();
    banner(ctx, P, t); },
  pieces(P, t, env) { return [...base.pieces(P, t, env),
    { z: -1.68, draw: (ctx) => { const c = [-3.5, 1.5]; quad(ctx, P, [[c[0], c[1] + 0.17, -1.69], [c[0] + 0.17, c[1], -1.69], [c[0], c[1] - 0.17, -1.69], [c[0] - 0.17, c[1], -1.69]], RED); text(ctx, P, '福', c[0], c[1], -1.69, 0.18, GOLD); } },
    { z: -2.05, draw: (ctx) => { lantern(ctx, P, POLES[0], -2.05, 1.5, 0.26, t, 0); lantern(ctx, P, POLES[1], -2.05, 1.5, 0.26, t, 1); lantern(ctx, P, 2.75, -2.05, 1.72, 0.32, t, 2); } }]; },
};
