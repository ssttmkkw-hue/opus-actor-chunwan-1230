// 道具库：每种道具是一个在"米"为单位的局部坐标里绘制的纸片。位置/归属由导演层的道具轨决定。
import { sub, norm, addScaled, TAU, clamp, lerp } from './math.js';

const sh = (ctx, on = true) => { if (on) { ctx.shadowColor = 'rgba(8,10,30,0.35)'; ctx.shadowBlur = 5; ctx.shadowOffsetY = 2; } else { ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0; } };
const rr = (ctx, x, y, w, h, r) => { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); };

// grip: 手里拿着时相对手腕的摆法 { k: 沿前臂伸出的距离(×手长), rot: 基础转角, follow: 跟随前臂转动的比例, dy: 垂直偏移(米), under: 画在手的下面 }
export function dumpling(ctx, x, y, r, col = '#f6ead0') { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - r, y + r * 0.4); ctx.quadraticCurveTo(x, y - r * 1.25, x + r, y + r * 0.4); ctx.quadraticCurveTo(x, y + r * 0.75, x - r, y + r * 0.4); ctx.fill(); ctx.strokeStyle = 'rgba(150,110,60,0.6)'; ctx.lineWidth = r * 0.14; ctx.beginPath(); ctx.moveTo(x - r * 0.8, y + r * 0.1); ctx.quadraticCurveTo(x, y - r * 0.85, x + r * 0.8, y + r * 0.1); ctx.stroke(); } // 一个饺子
export const PROPS = {
  envelope: {
    name: '信封', size: 0.21, grip: { k: 1.5, rot: 0.3, follow: 0.35, under: true },
    draw(ctx, st) {
      const w = 0.21, h = 0.135; sh(ctx); ctx.fillStyle = '#f1e7cf'; ctx.fillRect(-w / 2, -h / 2, w, h); sh(ctx, false);
      ctx.strokeStyle = 'rgba(150,120,80,0.55)'; ctx.lineWidth = 0.008; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2); ctx.lineTo(0, h * 0.08); ctx.lineTo(w / 2, -h / 2); ctx.stroke();
      ctx.fillStyle = '#c9463a'; ctx.fillRect(w * 0.22, -h * 0.34, w * 0.17, h * 0.3);
      if (st.open) { ctx.fillStyle = '#f7b955'; ctx.fillRect(-w * 0.3, -h / 2 - h * 0.42 * st.open, w * 0.5, h * 0.44 * st.open + 0.002); ctx.fillStyle = '#c9463a'; ctx.fillRect(-w * 0.3, -h / 2 - h * 0.42 * st.open, w * 0.5, h * 0.09 * st.open); }
    },
  },
  ticket: {
    name: '车票', size: 0.16, grip: { k: 1.4, rot: -0.2, follow: 0.3, under: true },
    draw(ctx, st) {
      const w = 0.16, h = 0.085; sh(ctx); ctx.fillStyle = st.color || '#f7c66b'; rr(ctx, -w / 2, -h / 2, w, h, 0.008); ctx.fill(); sh(ctx, false);
      ctx.fillStyle = '#c9463a'; ctx.fillRect(-w / 2, -h / 2, w, h * 0.24);
      ctx.fillStyle = 'rgba(70,45,30,0.75)'; ctx.fillRect(-w * 0.38, -h * 0.08, w * 0.3, h * 0.13); ctx.fillRect(w * 0.08, -h * 0.08, w * 0.3, h * 0.13);
      ctx.fillRect(-w * 0.04, -h * 0.04, w * 0.08, h * 0.05); ctx.fillStyle = 'rgba(70,45,30,0.4)'; ctx.fillRect(-w * 0.38, h * 0.2, w * 0.76, h * 0.07);
      if (st.crumple) { ctx.strokeStyle = 'rgba(120,80,40,0.35)'; ctx.lineWidth = 0.004; ctx.beginPath(); ctx.moveTo(-w * 0.2, -h / 2); ctx.lineTo(-w * 0.05, h / 2); ctx.moveTo(w * 0.25, -h / 2); ctx.lineTo(w * 0.12, h / 2); ctx.stroke(); }
    },
  },
  lid: { // 锅盖
    name: '锅盖', size: 0.24, grip: { k: 1.2, rot: 0.15, follow: 0.3, under: true }, ground: 0.03,
    draw(ctx) { sh(ctx); ctx.fillStyle = '#9aa6b8'; ctx.beginPath(); ctx.ellipse(0, 0, 0.15, 0.13, 0, 0, TAU); ctx.fill(); sh(ctx, false); ctx.strokeStyle = '#6d788b'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.ellipse(0, 0, 0.15, 0.13, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.ellipse(0, 0, 0.1, 0.085, 0, 2.6, 4.4); ctx.stroke(); ctx.fillStyle = '#b8362e'; ctx.beginPath(); ctx.arc(0, 0, 0.028, 0, TAU); ctx.fill(); },
  },
  potful: { // 一口锅：state.burnt 0..1 糊的程度（冒黑烟）
    name: '锅', size: 0.34, big: 0.12, grip: { k: 1.25, rot: 0, follow: 0, dy: -0.02, under: false }, ground: 0.1, twoHands: true, upright: true,
    draw(ctx, st) { sh(ctx); ctx.fillStyle = '#4d5666'; ctx.beginPath(); ctx.moveTo(-0.17, -0.07); ctx.lineTo(0.17, -0.07); ctx.quadraticCurveTo(0.17, 0.1, 0.09, 0.1); ctx.lineTo(-0.09, 0.1); ctx.quadraticCurveTo(-0.17, 0.1, -0.17, -0.07); ctx.fill(); sh(ctx, false); ctx.fillStyle = '#2a2628'; ctx.beginPath(); ctx.ellipse(0, -0.07, 0.17, 0.035, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#6f4a32'; for (const x of [-0.08, 0, 0.08]) { ctx.beginPath(); ctx.ellipse(x, -0.077, 0.034, 0.014, 0, 0, TAU); ctx.fill(); } ctx.strokeStyle = '#4d5666'; ctx.lineWidth = 0.022; for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 0.18, -0.03, 0.03, 0, TAU); ctx.stroke(); }
      const k = st.burnt ?? 1; if (k > 0) for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(60,55,58,${0.42 * k})`; ctx.lineWidth = 0.02; ctx.beginPath(); ctx.moveTo(-0.08 + i * 0.08, -0.1); ctx.bezierCurveTo(-0.13 + i * 0.08, -0.17, -0.02 + i * 0.08, -0.2, -0.08 + i * 0.08, -0.29); ctx.stroke(); } },
  },
  redpack: { // 红包：state.thick 0..1 鼓不鼓
    name: '红包', size: 0.19, grip: { k: 1.4, rot: 0.12, follow: 0.35, under: true },
    draw(ctx, st) { const w = 0.125, h = 0.19, k = st.thick || 0; if (k > 0) { ctx.fillStyle = '#7d1814'; rr(ctx, -w / 2 + 0.012 * k, -h / 2 + 0.01 * k, w + 0.01 * k, h, 0.012); ctx.fill(); } sh(ctx); ctx.fillStyle = '#d5342b'; rr(ctx, -w / 2, -h / 2, w, h, 0.012); ctx.fill(); sh(ctx, false);
      if (st.open) { ctx.fillStyle = '#f4efe2'; ctx.fillRect(-w * 0.36, -h / 2 - 0.045 * st.open, w * 0.72, 0.05 * st.open); }
      ctx.fillStyle = '#b4231d'; ctx.beginPath(); ctx.moveTo(-w / 2, -h / 2 + 0.004); ctx.quadraticCurveTo(0, -h / 2 + 0.075, w / 2, -h / 2 + 0.004); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#f3c454'; ctx.beginPath(); ctx.arc(0, 0.012, 0.031, 0, TAU); ctx.fill();
      ctx.save(); ctx.scale(0.01, 0.01); ctx.font = '700 4.4px "Noto Serif CJK SC","Noto Serif SC","Songti SC",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#b4231d'; ctx.fillText('福', 0, 1.3); ctx.restore(); },
  },
  coin: { // 一枚硬币（画得比真的大一圈，远处也看得见）
    name: '硬币', size: 0.09, grip: { k: 2.75, rot: 0, follow: 0, under: false }, ground: 0.012,
    draw(ctx, st) { const r = 0.043; sh(ctx); ctx.fillStyle = '#e9c25a'; ctx.beginPath(); ctx.ellipse(0, 0, r, r * (st.flat ? 0.45 : 1), 0, 0, TAU); ctx.fill(); sh(ctx, false); ctx.strokeStyle = '#a97a1e'; ctx.lineWidth = 0.006; ctx.stroke(); ctx.strokeStyle = 'rgba(255,246,200,0.9)'; ctx.lineWidth = 0.005; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.76, r * 0.76 * (st.flat ? 0.45 : 1), 0, 3.4, 5.2); ctx.stroke();
      if (!st.flat) { ctx.save(); ctx.scale(0.01, 0.01); ctx.font = '700 5px "Noto Serif CJK SC","Songti SC",serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8a5f12'; ctx.fillText('1', 0, 0.3); ctx.restore(); } },
  },
  button: { // 扣子
    name: '扣子', size: 0.09, grip: { k: 2.75, rot: 0, follow: 0, under: false }, ground: 0.012,
    draw(ctx) { sh(ctx); ctx.fillStyle = '#7fb2d6'; ctx.beginPath(); ctx.arc(0, 0, 0.04, 0, TAU); ctx.fill(); sh(ctx, false); ctx.strokeStyle = '#2f5a7a'; ctx.lineWidth = 0.007; ctx.stroke(); ctx.fillStyle = '#e8e2cf'; for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { ctx.beginPath(); ctx.arc(x * 0.012, y * 0.012, 0.0065, 0, TAU); ctx.fill(); } },
  },
  tray: { // 盖帘：高粱秆编的圆帘子，上面码着生饺子。state.n = 几个
    name: '盖帘', size: 0.44, big: 0.05, upright: true, twoHands: true, grip: { k: 1.4, rot: 0, follow: 0, dy: -0.01, under: false }, ground: 0.03,
    draw(ctx, st) { sh(ctx); ctx.fillStyle = '#d9b777'; ctx.beginPath(); ctx.ellipse(0, 0, 0.23, 0.068, 0, 0, TAU); ctx.fill(); sh(ctx, false); ctx.strokeStyle = 'rgba(120,82,34,0.6)'; ctx.lineWidth = 0.004; for (let i = -4; i <= 4; i++) { const y = i * 0.0135, x = 0.22 * Math.sqrt(Math.max(0, 1 - (y / 0.066) ** 2)); ctx.beginPath(); ctx.moveTo(-x, y); ctx.lineTo(x, y); ctx.stroke(); }
      const n = Math.round(st.n ?? 0); for (let i = 0; i < n; i++) { const row = Math.floor(i / 7), x = -0.15 + (i % 7) * 0.05 + (row % 2) * 0.02, y = -0.034 + row * 0.026; dumpling(ctx, x, y, 0.028); } },
  },
  dove: { // 鸽子：state.flap 扇翅膀的相位（0 = 收着），state.dir 朝向
    name: '鸽子', size: 0.24, upright: true, grip: { k: 1.4, rot: 0, follow: 0, dy: 0, under: false }, ground: 0.1,
    draw(ctx, st) { const f = st.flap || 0, w = f ? Math.sin(f) : -0.2; ctx.save(); ctx.scale(st.dir || 1, 1); sh(ctx); ctx.fillStyle = '#e9edf4'; ctx.beginPath(); ctx.moveTo(-0.06, 0.02); ctx.lineTo(-0.17, 0.05); ctx.lineTo(-0.15, -0.005); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fbfcff'; ctx.beginPath(); ctx.ellipse(0, 0.015, 0.095, 0.06, -0.15, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.arc(0.085, -0.055, 0.042, 0, TAU); ctx.fill(); sh(ctx, false); ctx.fillStyle = '#e8963c'; ctx.beginPath(); ctx.moveTo(0.122, -0.062); ctx.lineTo(0.158, -0.05); ctx.lineTo(0.122, -0.04); ctx.fill(); ctx.fillStyle = '#26202a'; ctx.beginPath(); ctx.arc(0.095, -0.064, 0.008, 0, TAU); ctx.fill();
      ctx.fillStyle = '#d5dce8'; ctx.beginPath(); if (f) { ctx.moveTo(0.04, 0); ctx.quadraticCurveTo(0.0, -0.17 * w - 0.02, -0.09, -0.2 * w); ctx.quadraticCurveTo(-0.07, -0.05 * w, -0.05, 0.02); } else ctx.ellipse(-0.02, 0.015, 0.07, 0.035, 0.1, 0, TAU); ctx.fill(); ctx.restore(); },
  },
  gong: { // 铜锣：state.ring 0..1 余震
    name: '铜锣', size: 0.34, big: 0.1, upright: true, grip: { k: 1.0, rot: 0, follow: 0, dy: -0.16, under: false }, ground: 0.17,
    draw(ctx, st) { const k = st.ring || 0, dx = k * 0.012 * Math.sin((st.ring || 0) * 90); ctx.strokeStyle = '#b8261f'; ctx.lineWidth = 0.012; ctx.beginPath(); ctx.moveTo(-0.09, -0.11); ctx.quadraticCurveTo(0, -0.24, 0.09, -0.11); ctx.stroke(); ctx.save(); ctx.translate(dx, 0); sh(ctx); ctx.fillStyle = '#c98f2e'; ctx.beginPath(); ctx.arc(0, 0.01, 0.155, 0, TAU); ctx.fill(); sh(ctx, false); ctx.strokeStyle = '#7d5413'; ctx.lineWidth = 0.012; ctx.stroke(); ctx.fillStyle = '#e4b44d'; ctx.beginPath(); ctx.arc(0, 0.01, 0.115, 0, TAU); ctx.fill(); ctx.fillStyle = '#f4d47c'; ctx.beginPath(); ctx.arc(-0.01, 0, 0.045, 0, TAU); ctx.fill(); ctx.fillStyle = '#c8322b'; ctx.fillRect(0.088, -0.12, 0.02, 0.13); ctx.restore();
      if (k > 0.05) { ctx.strokeStyle = `rgba(255,226,140,${0.75 * k})`; ctx.lineWidth = 0.01; for (let i = 0; i < 3; i++) { const r = 0.19 + i * 0.05 + (1 - k) * 0.12; for (const s of [0, Math.PI]) { ctx.beginPath(); ctx.arc(0, 0.01, r, s - 0.5, s + 0.5); ctx.stroke(); } } } },
  },
  mallet: { name: '锣槌', size: 0.2, grip: { k: 1.2, rot: 0.2, follow: 0.9, under: true }, ground: 0.03, draw(ctx) { ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 0.018; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, -0.03); ctx.lineTo(0, 0.12); ctx.stroke(); ctx.fillStyle = '#c8322b'; ctx.beginPath(); ctx.ellipse(0, 0.14, 0.03, 0.036, 0, 0, TAU); ctx.fill(); } },
  cuecard: { name: '手卡', size: 0.14, grip: { k: 1.4, rot: 0.1, follow: 0.3, under: true }, draw(ctx) { sh(ctx); ctx.fillStyle = '#c23a31'; ctx.fillRect(-0.055, -0.08, 0.11, 0.16); sh(ctx, false); ctx.fillStyle = '#f3c454'; ctx.beginPath(); ctx.arc(0, -0.01, 0.028, 0, TAU); ctx.fill(); } }, // 主持人 / 舞台监督手里的卡
  dumplings: { // 一盘饺子（冒热气）
    name: '饺子', size: 0.26, upright: true, grip: { k: 1.4, rot: 0, follow: 0, dy: -0.01, under: false }, ground: 0.035,
    draw(ctx, st) { sh(ctx); ctx.fillStyle = '#f7f4ec'; ctx.beginPath(); ctx.ellipse(0, 0.02, 0.15, 0.034, 0, 0, TAU); ctx.fill(); sh(ctx, false); ctx.strokeStyle = '#4b7fb0'; ctx.lineWidth = 0.007; ctx.beginPath(); ctx.ellipse(0, 0.02, 0.138, 0.028, 0, 0, TAU); ctx.stroke();
      const n = st.left ?? 7; [[-0.085, 0], [-0.03, 0.006], [0.03, 0.006], [0.085, 0], [-0.055, -0.03], [0.0, -0.034], [0.055, -0.03]].slice(0, n).forEach(([x, y]) => { ctx.fillStyle = '#f3e4c4'; ctx.beginPath(); ctx.moveTo(x - 0.036, y + 0.014); ctx.quadraticCurveTo(x, y - 0.044, x + 0.036, y + 0.014); ctx.quadraticCurveTo(x, y + 0.026, x - 0.036, y + 0.014); ctx.fill(); ctx.strokeStyle = 'rgba(150,110,60,0.55)'; ctx.lineWidth = 0.005; ctx.beginPath(); ctx.moveTo(x - 0.028, y + 0.003); ctx.quadraticCurveTo(x, y - 0.03, x + 0.028, y + 0.003); ctx.stroke(); });
      ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 0.009; ctx.lineCap = 'round'; for (const x of [-0.05, 0.02, 0.07]) { ctx.beginPath(); ctx.moveTo(x, -0.06); ctx.quadraticCurveTo(x + 0.02, -0.09, x, -0.12); ctx.quadraticCurveTo(x - 0.02, -0.15, x + 0.005, -0.175); ctx.stroke(); } },
  },
  fish: { // 整条的红烧鱼：立在盘子里，头朝 state.heading（和演员的 face 同一套角度）。state.eaten 0..1：左半边被吃掉多少（露出鱼刺）
    name: '红烧鱼', size: 0.4, upright: true, turn: true, twoHands: true, grip: { k: 1.4, rot: 0, follow: 0, dy: -0.01, under: false }, ground: 0.03,
    draw3(ctx, P, pos, st) {
      const h = st.heading || 0, f = [Math.sin(h), Math.cos(h)], r = [-f[1], f[0]], L = 0.27; const at = (u, y, v = 0) => [pos[0] + f[0] * u + r[0] * v, pos[1] + y, pos[2] + f[1] * u + r[1] * v];
      { const q = P(at(0, 0)), rx = Math.hypot(f[0] * 0.32, f[1] * 0.2) * q[2], ry = 0.052 * q[2]; ctx.fillStyle = 'rgba(40,10,6,0.35)'; ctx.beginPath(); ctx.ellipse(q[0] + 3, q[1] + 4, rx, ry, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#f4efe4'; ctx.beginPath(); ctx.ellipse(q[0], q[1], rx, ry, 0, 0, TAU); ctx.fill(); ctx.strokeStyle = '#3f77a8'; ctx.lineWidth = 0.008 * q[2]; ctx.beginPath(); ctx.ellipse(q[0], q[1], rx * 0.9, ry * 0.8, 0, 0, TAU); ctx.stroke(); ctx.fillStyle = '#7a3418'; ctx.beginPath(); ctx.ellipse(q[0], q[1] - 1, rx * 0.72, ry * 0.55, 0, 0, TAU); ctx.fill(); }
      const seeLeft = -r[1] > 0.12, eat = seeLeft ? st.eaten || 0 : 0; // 观众这时看见的是不是被吃的那一面（r = 鱼的右侧）
      const rad = (u) => u > 0.62 ? 0.085 * Math.sqrt(Math.max(0.05, 1 - ((u - 0.62) / 0.42) ** 2)) : 0.03 + 0.057 * Math.sin(clamp((u + 1) / 1.62) * Math.PI * 0.5) ** 1.2; const arch = (u) => 0.035 + 0.05 * Math.max(0, u) ** 2 + 0.05 * Math.max(0, -u) ** 2;
      const N = 15, seg = [...Array(N)].map((_, i) => { const u = -0.86 + (1.86 * i) / (N - 1); return { u, R: rad(u), p: at(u * L, arch(u) + rad(u)) }; }).sort((a, b) => a.p[2] - b.p[2]);
      const tail = () => { ctx.beginPath(); [[-0.8, 0.0], [-1.28, 0.1], [-1.14, 0.02], [-1.26, -0.055]].forEach(([u, y], i) => { const q = P(at(u * L, arch(-0.85) + rad(-0.85) + y)); i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }); ctx.closePath(); ctx.fillStyle = '#6e2f17'; ctx.fill(); };
      const disc = (s, k, c) => { const q = P(s.p); ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(q[0], q[1], s.R * k * q[2], s.R * k * q[2], 0, 0, TAU); ctx.fill(); };
      if (f[1] >= 0) tail(); const bone = (u) => eat > 0 && u < 0.5 && u > 0.5 - 1.3 * eat;
      for (const s of seg) if (!bone(s.u)) disc(s, 1.07, '#5e2712'); for (const s of seg) if (!bone(s.u)) disc(s, 0.96, s.u > 0.55 ? '#a2512a' : '#b8622f');
      if (eat > 0) { ctx.strokeStyle = '#f5ecd8'; ctx.lineCap = 'round'; const u0 = 0.52, u1 = 0.5 - 1.3 * eat; const a = P(at(u0 * L, arch(u0) + 0.075)), b = P(at(u1 * L, arch(u1) + rad(u1))); ctx.lineWidth = 0.013 * a[2]; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); ctx.lineWidth = 0.007 * a[2];
        for (let u = 0.42; u > u1; u -= 0.14) { const y = arch(u) + rad(u); for (const e of [1, -1]) { const p = P(at(u * L, y)), q = P(at((u - 0.13) * L, y + e * rad(u) * 0.95)); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } } }
      const side = seeLeft ? -1 : 1, prof = Math.abs(r[1]); // 花刀、葱丝
      if (prof > 0.25) { ctx.strokeStyle = 'rgba(250,214,150,0.75)'; ctx.lineCap = 'round'; for (const u of [0.32, 0.06, -0.2, -0.46]) { if (bone(u)) continue; const y = arch(u) + rad(u), p = P(at(u * L, y + rad(u) * 0.6, side * rad(u) * 0.8)), q = P(at((u - 0.12) * L, y - rad(u) * 0.55, side * rad(u) * 0.8)); ctx.lineWidth = 0.011 * p[2]; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); } }
      ctx.lineCap = 'round'; for (const [u, d, c] of [[0.2, 0.05, '#6fb04f'], [0.05, -0.06, '#8cc764'], [-0.12, 0.05, '#d6382c'], [-0.3, -0.04, '#6fb04f']]) { if (bone(u)) continue; const y = arch(u) + rad(u) * 2, p = P(at(u * L - 0.02, y + 0.004)), q = P(at(u * L + 0.03, y + 0.016 + d * 0.1, d)); ctx.strokeStyle = c; ctx.lineWidth = 0.009 * p[2]; ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      const eye = (sd) => { const q = P(at(0.74 * L, arch(0.74) + rad(0.74) * 1.3, sd * 0.062)), s = q[2]; ctx.fillStyle = '#fff7e6'; ctx.beginPath(); ctx.arc(q[0], q[1], 0.019 * s, 0, TAU); ctx.fill(); ctx.fillStyle = '#1d1512'; ctx.beginPath(); ctx.arc(q[0], q[1], 0.01 * s, 0, TAU); ctx.fill(); };
      if (r[1] > -0.75 && f[1] > -0.8) eye(1); if (-r[1] > -0.75 && f[1] > -0.8) eye(-1);
      { const m = P(at(1.0 * L, arch(1) + rad(1) * 0.9)), s = m[2]; if (f[1] > -0.5) { ctx.strokeStyle = '#4a1c0c'; ctx.lineWidth = 0.011 * s; ctx.beginPath(); ctx.moveTo(m[0] - f[0] * 0.035 * s - 0.012 * s * Math.max(0, f[1]), m[1] + 0.008 * s); ctx.lineTo(m[0] + 0.012 * s * Math.max(0, f[1]), m[1]); ctx.stroke(); } }
      if (f[1] < 0) tail();
      { const q = P(at(0.66 * L, arch(0.66) + rad(0.66) * 2 + 0.012)), s = q[2]; for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU; ctx.fillStyle = i % 2 ? '#e2402f' : '#f06a4a'; ctx.beginPath(); ctx.ellipse(q[0] + Math.cos(a) * 0.022 * s, q[1] - 0.012 * s + Math.sin(a) * 0.017 * s, 0.018 * s, 0.013 * s, a, 0, TAU); ctx.fill(); } ctx.fillStyle = '#ffd66a'; ctx.beginPath(); ctx.arc(q[0], q[1] - 0.012 * s, 0.01 * s, 0, TAU); ctx.fill(); } // 鱼头上的萝卜花：远处也认得出哪头是头
    },
    draw(ctx) { ctx.fillStyle = '#b8622f'; ctx.beginPath(); ctx.ellipse(0, 0, 0.2, 0.07, 0, 0, TAU); ctx.fill(); },
  },
  letter: {
    name: '信纸', size: 0.2, grip: { k: 1.4, rot: 0.1, follow: 0.3, under: true },
    draw(ctx, st) { const w = 0.17, h = 0.22; sh(ctx); ctx.fillStyle = st.color || '#f4efe2'; ctx.fillRect(-w / 2, -h / 2, w, h); sh(ctx, false); ctx.fillStyle = 'rgba(60,60,90,0.45)'; for (let i = 0; i < 6; i++) ctx.fillRect(-w * 0.36, -h * 0.34 + i * h * 0.12, w * (i === 5 ? 0.4 : 0.72), h * 0.03); },
  },
  photo: {
    name: '照片', size: 0.14, grip: { k: 1.4, rot: 0.1, follow: 0.3, under: true },
    draw(ctx, st) { const w = 0.13, h = 0.15; sh(ctx); ctx.fillStyle = '#f6f2e8'; ctx.fillRect(-w / 2, -h / 2, w, h); sh(ctx, false); ctx.fillStyle = '#7a8fa8'; ctx.fillRect(-w * 0.4, -h * 0.42, w * 0.8, h * 0.66); ctx.fillStyle = '#e9c9a8'; ctx.beginPath(); ctx.arc(-w * 0.12, -h * 0.12, w * 0.12, 0, TAU); ctx.arc(w * 0.15, -h * 0.08, w * 0.1, 0, TAU); ctx.fill(); },
  },
  suitcase: {
    name: '行李箱', size: 0.46, big: 0.2, upright: true, grip: { k: 0.6, rot: 0, follow: 0, dy: -0.27, under: true }, ground: 0.23,
    draw(ctx) {
      const w = 0.34, h = 0.46; sh(ctx); ctx.fillStyle = '#7b4a3a'; rr(ctx, -w / 2, -h / 2, w, h, 0.04); ctx.fill(); sh(ctx, false);
      ctx.fillStyle = '#5e372b'; ctx.fillRect(-w / 2, -h / 2 + 0.13, w, 0.03); ctx.fillRect(-w / 2, -h / 2 + 0.3, w, 0.03);
      ctx.strokeStyle = '#3a221b'; ctx.lineWidth = 0.025; ctx.beginPath(); ctx.moveTo(-0.05, -h / 2); ctx.quadraticCurveTo(0, -h / 2 - 0.1, 0.05, -h / 2); ctx.stroke();
      ctx.fillStyle = '#d7b46a'; for (const k of [-0.11, 0.08]) ctx.fillRect(k, -h / 2 + 0.06, 0.03, 0.05);
    },
  },
  umbrella: {
    name: '伞', size: 1.0, big: 0.75, upright: true, top: true, grip: { k: 0.9, rot: 0, follow: 0, dy: 0, under: false },
    draw(ctx, st) {
      const open = st.open ?? 1; const col = st.color || '#d9503f', dark = st.dark || '#a8362b';
      // 伞柄（从手往上）
      ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 0.022; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0.1); ctx.lineTo(0, -0.62); ctx.stroke();
      ctx.beginPath(); ctx.arc(0.035, 0.1, 0.035, 0, Math.PI); ctx.stroke();
      const R = lerp(0.1, 0.58, open), top = -0.66, dip = lerp(0.5, 0.2, open);
      sh(ctx); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-R, top + dip);
      ctx.bezierCurveTo(-R * 0.9, top - dip * 0.5, R * 0.9, top - dip * 0.5, R, top + dip);
      const n = 4; for (let i = 0; i < n; i++) { const x1 = R - (2 * R * (i + 1)) / n, x0 = R - (2 * R * i) / n; ctx.quadraticCurveTo((x0 + x1) / 2, top + dip - 0.07 * open, x1, top + dip); }
      ctx.closePath(); ctx.fill(); sh(ctx, false);
      ctx.strokeStyle = dark; ctx.lineWidth = 0.008; for (const k of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(0, top - dip * 0.38); ctx.quadraticCurveTo(k * R * 0.7, top, k * R, top + dip - 0.03); ctx.stroke(); }
      ctx.fillStyle = '#3a2a22'; ctx.beginPath(); ctx.arc(0, top - dip * 0.4, 0.018, 0, TAU); ctx.fill();
    },
  },
  flower: {
    name: '花', size: 0.3, upright: true, grip: { k: 1.0, rot: 0, follow: 0.5, dy: 0.0, under: true },
    draw(ctx, st) {
      ctx.strokeStyle = '#4d7a4a'; ctx.lineWidth = 0.012; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(0, 0.08); ctx.quadraticCurveTo(0.02, -0.08, 0, -0.2); ctx.stroke();
      ctx.fillStyle = '#4d7a4a'; ctx.beginPath(); ctx.ellipse(0.035, -0.06, 0.04, 0.016, -0.6, 0, TAU); ctx.fill();
      sh(ctx); ctx.fillStyle = st.color || '#f0b23e'; for (let i = 0; i < 7; i++) { const a = (i / 7) * TAU; ctx.beginPath(); ctx.ellipse(Math.cos(a) * 0.045, -0.22 + Math.sin(a) * 0.045, 0.035, 0.022, a, 0, TAU); ctx.fill(); } sh(ctx, false);
      ctx.fillStyle = '#7a4a2a'; ctx.beginPath(); ctx.arc(0, -0.22, 0.026, 0, TAU); ctx.fill();
    },
  },
  gift: {
    name: '礼物盒', size: 0.2, upright: true, grip: { k: 1.3, rot: 0, follow: 0, dy: -0.02, under: false }, ground: 0.09,
    draw(ctx, st) { const w = 0.2, h = 0.17; sh(ctx); ctx.fillStyle = st.color || '#3f7fbf'; ctx.fillRect(-w / 2, -h / 2, w, h); sh(ctx, false); ctx.fillStyle = '#f4d35e'; ctx.fillRect(-0.016, -h / 2, 0.032, h); ctx.fillRect(-w / 2, -0.014, w, 0.028); ctx.beginPath(); ctx.ellipse(-0.035, -h / 2 - 0.02, 0.04, 0.022, -0.4, 0, TAU); ctx.ellipse(0.035, -h / 2 - 0.02, 0.04, 0.022, 0.4, 0, TAU); ctx.fill(); },
  },
  cup: {
    name: '杯子', size: 0.1, upright: true, grip: { k: 1.1, rot: 0, follow: 0, dy: 0, under: false }, ground: 0.05,
    draw(ctx, st) { const w = 0.085, h = 0.1; sh(ctx); ctx.fillStyle = st.color || '#f3efe6'; rr(ctx, -w / 2, -h / 2, w, h, 0.012); ctx.fill(); sh(ctx, false); ctx.strokeStyle = st.color || '#f3efe6'; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.arc(w / 2 + 0.008, 0, 0.026, -1.2, 1.2); ctx.stroke(); ctx.fillStyle = '#c9463a'; ctx.fillRect(-w / 2, -0.01, w, 0.02); if (st.steam) { ctx.strokeStyle = `rgba(255,255,255,${0.35 * st.steam})`; ctx.lineWidth = 0.01; for (const k of [-0.015, 0.02]) { ctx.beginPath(); ctx.moveTo(k, -h / 2 - 0.01); ctx.bezierCurveTo(k + 0.03, -h / 2 - 0.04, k - 0.03, -h / 2 - 0.07, k + 0.01, -h / 2 - 0.11); ctx.stroke(); } } },
  },
  phone: {
    name: '手机', size: 0.1, grip: { k: 1.3, rot: -0.2, follow: 0.6, under: true },
    draw(ctx, st) { const w = 0.07, h = 0.13; sh(ctx); ctx.fillStyle = '#1f2330'; rr(ctx, -w / 2, -h / 2, w, h, 0.012); ctx.fill(); sh(ctx, false); ctx.fillStyle = st.on === false ? '#2c3344' : '#bfe1ff'; ctx.fillRect(-w / 2 + 0.006, -h / 2 + 0.012, w - 0.012, h - 0.026); },
  },
  book: {
    name: '书', size: 0.2, grip: { k: 1.3, rot: 0.1, follow: 0.4, under: true }, ground: 0.02,
    draw(ctx, st) { const w = 0.16, h = 0.21; sh(ctx); ctx.fillStyle = st.color || '#5a6fae'; rr(ctx, -w / 2, -h / 2, w, h, 0.01); ctx.fill(); sh(ctx, false); ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.fillRect(-w * 0.3, -h * 0.3, w * 0.6, h * 0.14); ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-w / 2, -h / 2, w * 0.1, h); },
  },
  placard: { // 接站的纸板牌：state.text 写在上面的字
    name: '接站牌', size: 0.3, upright: true, grip: { k: 0.7, rot: 0, follow: 0, dy: 0.22, under: false }, ground: 0.13,
    draw(ctx, st) { const w = 0.38, h = 0.23; ctx.fillStyle = '#8a6a48'; ctx.fillRect(-0.012, 0, 0.024, 0.27); sh(ctx); ctx.fillStyle = '#e9d8b4'; rr(ctx, -w / 2, -h / 2, w, h, 0.012); ctx.fill(); sh(ctx, false); ctx.strokeStyle = 'rgba(120,85,45,0.5)'; ctx.lineWidth = 0.006; ctx.strokeRect(-w / 2 + 0.012, -h / 2 + 0.012, w - 0.024, h - 0.024);
      const s = st.text || '接站'; ctx.fillStyle = '#1f1a18'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = `700 ${Math.min(0.13, 0.33 / s.length)}px "LXGW WenKai","Noto Serif CJK SC","Noto Serif SC","WenQuanYi Zen Hei",serif`; ctx.fillText(s, 0, 0.005); },
  },
  key: {
    name: '钥匙', size: 0.09, grip: { k: 1.6, rot: 0.6, follow: 0.4, under: true },
    draw(ctx) { sh(ctx); ctx.strokeStyle = '#d9b54a'; ctx.lineWidth = 0.014; ctx.beginPath(); ctx.arc(-0.03, 0, 0.022, 0, TAU); ctx.moveTo(-0.008, 0); ctx.lineTo(0.055, 0); ctx.moveTo(0.035, 0); ctx.lineTo(0.035, 0.022); ctx.moveTo(0.052, 0); ctx.lineTo(0.052, 0.018); ctx.stroke(); sh(ctx, false); },
  },
  cake: {
    name: '蛋糕', size: 0.2, upright: true, grip: { k: 1.3, rot: 0, follow: 0, dy: -0.01, under: false }, ground: 0.05,
    draw(ctx, st) {
      sh(ctx); ctx.fillStyle = '#f2f0ea'; ctx.beginPath(); ctx.ellipse(0, 0.045, 0.12, 0.022, 0, 0, TAU); ctx.fill(); sh(ctx, false);
      const eaten = st.eaten || 0; if (eaten < 0.95) {
        ctx.fillStyle = '#f6e3c5'; ctx.beginPath(); ctx.moveTo(-0.075, 0.04); ctx.lineTo(-0.075, -0.03); ctx.lineTo(0.08 - eaten * 0.1, -0.03); ctx.lineTo(0.08 - eaten * 0.1, 0.04); ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#fff8f0'; ctx.fillRect(-0.08, -0.045, 0.165 - eaten * 0.1, 0.022); ctx.fillStyle = '#e8748a'; ctx.fillRect(-0.075, 0.0, 0.155 - eaten * 0.1, 0.012);
        ctx.fillStyle = '#d93b4a'; ctx.beginPath(); ctx.arc(-0.02, -0.06, 0.02, 0, TAU); ctx.fill();
      } else { ctx.fillStyle = '#e9d6b8'; for (const [x, y] of [[-0.03, 0.035], [0.02, 0.04], [0.05, 0.032]]) { ctx.beginPath(); ctx.arc(x, y, 0.008, 0, TAU); ctx.fill(); } }
    },
  },
  bag: {
    name: '包', size: 0.26, upright: true, grip: { k: 0.6, rot: 0, follow: 0, dy: -0.2, under: true }, ground: 0.12,
    draw(ctx, st) { const w = 0.26, h = 0.2; ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 0.016; ctx.beginPath(); ctx.moveTo(-0.07, -h / 2); ctx.quadraticCurveTo(0, -h / 2 - 0.14, 0.07, -h / 2); ctx.stroke(); sh(ctx); ctx.fillStyle = st.color || '#8a6a4a'; rr(ctx, -w / 2, -h / 2, w, h, 0.03); ctx.fill(); sh(ctx, false); ctx.fillStyle = 'rgba(0,0,0,0.18)'; ctx.fillRect(-w / 2, -h / 2 + 0.04, w, 0.02); ctx.fillStyle = '#d7b46a'; ctx.fillRect(-0.015, -h / 2 + 0.03, 0.03, 0.04); },
  },
  lantern: {
    name: '灯笼', size: 0.2, upright: true, glow: '#ffb060', grip: { k: 0.8, rot: 0, follow: 0, dy: -0.2, under: true }, ground: 0.1,
    draw(ctx, st) { ctx.strokeStyle = '#3a2a22'; ctx.lineWidth = 0.01; ctx.beginPath(); ctx.moveTo(0, -0.2); ctx.lineTo(0, -0.1); ctx.stroke(); sh(ctx); ctx.fillStyle = '#e8553a'; ctx.beginPath(); ctx.ellipse(0, 0, 0.085, 0.1, 0, 0, TAU); ctx.fill(); sh(ctx, false); ctx.fillStyle = 'rgba(255,220,140,0.75)'; ctx.beginPath(); ctx.ellipse(0, 0, 0.045, 0.07, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#3a2a22'; ctx.fillRect(-0.04, -0.105, 0.08, 0.016); ctx.fillRect(-0.04, 0.09, 0.08, 0.016); },
  },
  casket: { // 带盖的小木盒：state.open 0→1 盖子向后掀开
    name: '木盒', size: 0.3, upright: true, grip: { k: 1.1, rot: 0, follow: 0, dy: -0.02, under: false }, ground: 0.085, container: true,
    draw(ctx, st) {
      const w = 0.3, h = 0.15, o = st.open || 0;
      sh(ctx); ctx.fillStyle = st.color || '#7a4a2c'; rr(ctx, -w / 2, -h / 2 + 0.03, w, h - 0.03, 0.012); ctx.fill(); sh(ctx, false);
      ctx.fillStyle = 'rgba(255,220,170,0.14)'; ctx.fillRect(-w / 2 + 0.012, -h / 2 + 0.05, w - 0.024, 0.012);
      ctx.fillStyle = '#c9a25a'; ctx.fillRect(-0.016, -h / 2 + 0.035, 0.032, 0.045); // 铜扣
      // 盖子：合上时是一条压在盒口的厚边；打开时向后立起
      ctx.save(); ctx.translate(0, -h / 2 + 0.03);
      if (o > 0.02) { ctx.fillStyle = '#2a1810'; ctx.fillRect(-w / 2 + 0.015, -0.004, w - 0.03, 0.012); ctx.fillStyle = '#8a5734'; const lh = 0.11 * o; rr(ctx, -w / 2 + 0.004, -lh - 0.004, w - 0.008, lh, 0.01); ctx.fill(); ctx.fillStyle = '#5e3620'; ctx.fillRect(-w / 2 + 0.02, -lh + 0.008, w - 0.04, Math.max(0.002, lh - 0.022)); }
      else { ctx.fillStyle = '#8a5734'; rr(ctx, -w / 2 - 0.006, -0.03, w + 0.012, 0.04, 0.012); ctx.fill(); }
      ctx.restore();
    },
  },
  rolling_pin: {
    name: '擀面杖', size: 0.36, grip: { k: 1.9, rot: 0, follow: 1, under: true },
    draw(ctx, st) { sh(ctx); ctx.fillStyle = '#d9b27a'; rr(ctx, -0.028, -0.13, 0.056, 0.26, 0.02); ctx.fill(); sh(ctx, false); ctx.fillStyle = '#b98d5a'; rr(ctx, -0.014, -0.19, 0.028, 0.07, 0.01); ctx.fill(); rr(ctx, -0.014, 0.12, 0.028, 0.07, 0.01); ctx.fill(); },
  },
  box: {
    name: '纸箱', size: 0.4, upright: true, big: 0.1, grip: { k: 1.2, rot: 0, follow: 0, dy: -0.02, under: false }, ground: 0.15, twoHands: true,
    draw(ctx, st) { const w = 0.36, h = 0.3; sh(ctx); ctx.fillStyle = st.color || '#b98d5a'; ctx.fillRect(-w / 2, -h / 2, w, h); sh(ctx, false); ctx.fillStyle = 'rgba(0,0,0,0.15)'; ctx.fillRect(-w / 2, -h / 2, w, 0.035); ctx.fillStyle = '#d9c9a0'; ctx.fillRect(-0.03, -h / 2, 0.06, h); },
  },
};

// 手里物件的位置：手腕沿前臂再往前一点
export function gripPoint(arm, body, k = 1.3) { const fd = norm(sub(arm.wr, arm.el)); return addScaled(arm.wr, fd, body.hand * k); }

// 在世界位置 pos 画一个道具。rot: 屏幕内转角；state: 道具自身状态（open 等）；alpha: 可见度
export function drawProp(ctx, P, type, pos, rot = 0, state = {}, alpha = 1) {
  const D = PROPS[type]; if (!D || alpha <= 0.01) return;
  if (D.draw3) { ctx.save(); ctx.globalAlpha *= alpha; D.draw3(ctx, P, pos, state); ctx.restore(); return; }
  const q = P(pos); ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(q[0], q[1]); ctx.rotate(rot); ctx.scale(q[2], q[2]);
  D.draw(ctx, state); ctx.restore();
}
