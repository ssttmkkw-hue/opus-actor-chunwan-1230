// 演出回放：把编译好的演出在时刻 t 画出来。render(show, t) 是纯函数，可以任意拖动、逐帧导出。
import { renderFrame, drawSubtitle, drawTitle, drawFade, W, H } from './render.js';
import { PROPS, drawProp, gripPoint } from './props.js';
import { drawPuffs, drawFootprints } from './fx.js';
import { clamp, smooth, sub, mul } from './math.js';
import { drawBubbles, drawViewfinder, drawPhotoCard } from './bubble.js';
import { workInHand, sharpAt } from './work.js';

function evalActor(A, t) {
  const st = A.pose(t); const prev = A._reach(t - 0.1).sk;
  st.lag = mul(sub(st.sk.chest, prev.chest), 10); const hv = mul(sub(st.sk.head, prev.head), 10); st.hairLag = [-hv[0] * 0.035, -hv[1] * 0.02];
  return st;
}

// 照片：把那一刻真的再渲染一遍（用相机的机位）。同一张只画一次；仍然只取决于演出数据和拍照时刻
const _photos = new WeakMap();
function photoOf(show, p, ctx) { let m = _photos.get(show); if (!m) _photos.set(show, (m = new Map())); const k = ctx.canvas.width / W, key = p.t + '@' + k; if (!m.has(key)) { const c = new OffscreenCanvas(W * k, H * k), x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); drawScene(x, show, p.t + 0.04, show.set.lens || show.cam.at(p.t), true); m.set(key, c); } return m.get(key); }

export function drawShow(ctx, show, t, opt = {}) {
  const ph = (show.photos || []).find((p) => t >= p.t && t <= p.t1), img = ph && t >= ph.t0 - 0.05 ? photoOf(show, ph, ctx) : null;
  const shot = show.shots.length && show.script.acting > 4 ? show.shots.filter((s) => s.t0 <= t).pop() : null, lens = !!(shot && shot.type === 'lens');
  const { poses, P } = drawScene(ctx, show, t, show.cam.at(t), lens);
  if (show.script.acting > 4) { if (lens) drawViewfinder(ctx, t); drawBubbles(ctx, show, t, P, poses); if (img && t >= ph.t0) drawPhotoCard(ctx, ph, img, t); for (const p of show.photos) { const d = t - p.t; if (d >= 0 && d < 0.6) drawFade(ctx, d < 0.05 ? 0.95 : 0.95 * Math.exp(-(d - 0.05) * 8), '#ffffff'); } }

  // 标题 / 字幕 / 首尾淡入淡出
  if (!opt.notitle && show.title) drawTitle(ctx, show.title, show.script.subtitle || '', smooth(clamp((t - 0.7) / 1.0)) * smooth(clamp((4.4 - t) / 1.0)));
  if (!opt.nosub) { const s = show.subs.filter((s) => t >= s.t0 && t <= s.t1).pop(); if (s) drawSubtitle(ctx, { text: s.text, color: s.color, band: show.script.acting >= 3, alpha: clamp((t - s.t0) / 0.15) * clamp((s.t1 - t) / 0.25) }); }
  drawFade(ctx, Math.max(1 - t / 1.0, (t - (show.dur - 1.6)) / 1.4));
  if (show.script.endCard && t > show.dur - 1.0) { ctx.save(); ctx.globalAlpha = clamp((t - (show.dur - 1.0)) / 0.5); ctx.fillStyle = '#f6efe0'; ctx.font = '400 28px "LXGW WenKai","Noto Serif SC","WenQuanYi Zen Hei",serif'; ctx.textAlign = 'center'; ctx.fillText(show.script.endCard, W / 2, H / 2); ctx.restore(); }
  return { poses, P };
}

function drawScene(ctx, show, t, cam, lens) {
  const poses = {}; for (const id of show.order) poses[id] = evalActor(show.actors[id], t);
  const env = { lens, cue: (n) => (n in show.cues ? t - show.cues[n] : -1), lightK: show.light.at(t), ...(show.script.env || {}) };
  const extras = {}; for (const id of show.order) { const st = poses[id]; extras[id] = { lag: st.lag, hairLag: st.hairLag, wind: Math.sin(t * 0.9) * 0.4, props: [], gripL: st.gripL, gripR: st.gripR, shapeL: st.shapeL, shapeR: st.shapeR, pad: 0, belly: st.belly }; }
  const items = [], T = show.set.table;
  if (T) { env.spin = show.spin.at(t); env.places = {}; for (const id of show.order) { const n = show.seatOf[id]; if (!n) continue; const A = show.actors[id], tool = A.toolAt(t), B = show.bowls.filter((b) => b.seat === n && b.t <= t); env.places[n] = { bowl: B.length, cols: B.map((b) => b.col), cup: tool !== 'cup', chop: tool !== 'chop' }; } }
  for (const id of show.order) { const A = show.actors[id], k = A.tools.filter((q) => q.t <= t).pop(); if (!k || !k.v) continue; const side = k.s || 'R'; // 手里的筷子 / 酒杯
    extras[id].props.push({ hand: side, under: true, draw: (c, P, arm) => { const g = gripPoint(arm, A.body, 1.1), q = P(g), s = q[2]; if (k.v === 'cup') { c.fillStyle = 'rgba(240,248,255,0.85)'; c.fillRect(q[0] - 0.024 * s, q[1] - 0.07 * s, 0.048 * s, 0.085 * s); c.fillStyle = '#e8a53c'; c.fillRect(q[0] - 0.02 * s, q[1] - 0.04 * s, 0.04 * s, 0.05 * s); return; }
      const w = A.tr.aim.at(t, (v) => (typeof v === 'function' ? v(t) : v) || [g[0], g[1] - 0.2, g[2] + 0.2]); const d = [w[0] - g[0], w[1] - g[1], w[2] - g[2]], l = Math.hypot(...d) || 1, Lc = clamp(l - 0.02, 0.19, 0.38), tip = P([g[0] + (d[0] / l) * Lc, g[1] + (d[1] / l) * Lc, g[2] + (d[2] / l) * Lc]), tail = P([g[0] - (d[0] / l) * 0.07, g[1] - (d[1] / l) * 0.07 + 0.01, g[2] - (d[2] / l) * 0.07]); const nx = -(tip[1] - tail[1]), ny = tip[0] - tail[0], nl = Math.hypot(nx, ny) || 1; const m = A.morselAt(t), gap = m ? 0.012 : 0.007;
      c.strokeStyle = '#5a2d1c'; c.lineCap = 'round'; c.lineWidth = 0.011 * s; for (const e of [-1, 1]) { c.beginPath(); c.moveTo(tail[0] + (nx / nl) * e * 0.012 * s, tail[1] + (ny / nl) * e * 0.012 * s); c.lineTo(tip[0] + (nx / nl) * e * gap * s, tip[1] + (ny / nl) * e * gap * s); c.stroke(); }
      if (m) { c.fillStyle = m; c.beginPath(); c.ellipse(tip[0], tip[1], 0.034 * s, 0.025 * s, 0.4, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(90,40,20,0.5)'; c.lineWidth = 0.005 * s; c.stroke(); } } }); }
  if (show.works && show.works.length) { env.made = show.made.filter((m) => m.t <= t); for (const w of show.works) { const f = workInHand(show, w, poses[w.who], t); if (f) extras[w.who].props.push({ hand: 'R', under: false, draw: f }); } }
  env.onTable = [];
  for (const pid in show.props) {
    const inst = show.props[pid]; const r = inst.at(t); if (r.vis < 0.02) continue; const D = PROPS[inst.type]; const o = r.owner;
    if (o && o.kind === 'hand' && poses[o.actor].on <= 0.01) continue; // 拿着它的人已经不在场
    if (D.turn) { r.state.heading = o && o.kind === 'hand' ? 1.57 * Math.sign(Math.sin(poses[o.actor].P.face) || -1) : show.spin.at(t); if (T && o && o.kind === 'world' && Math.hypot((r.p[0] - T.x) / T.rx, (r.p[2] - T.z) / T.rz) < 1 && r.p[1] < T.h + 0.12) { env.fishZ = r.p[2]; env.fish = (c, P) => drawProp(c, P, inst.type, r.p, 0, r.state, r.vis); continue; } }
    if (show.set.tableProps && o && o.kind === 'world' && r.p[1] > T.h - 0.03 && r.p[1] < T.h + 0.3 && ((r.p[0] - T.x) / T.rx) ** 2 + ((r.p[2] - T.z) / T.rz) ** 2 < 1) { env.onTable.push({ z: r.p[2], pid, draw: (c, P) => drawProp(c, P, inst.type, r.p, r.rot, r.state, r.vis) }); continue; } // 桌上的东西由桌子来画
    if (o && o.kind === 'hand' && D.top && (r.state.open ?? 1) > 0.5) {
      // 撑开的伞：画在撑伞人（以及伞下、伞边的人）身后，伞面不会横切过任何人的脸
      const me = poses[o.actor]; let z = me.P.z; for (const id of show.order) { const q = poses[id]; if (id === o.actor || q.on < 0.5) continue; if (Math.hypot(q.P.x - me.P.x, q.P.z - me.P.z) < 1.2) z = Math.min(z, q.P.z); }
      items.push({ z: z - 0.06, draw: (c, P) => { c.save(); c.filter = 'brightness(0.84) saturate(0.92)'; drawProp(c, P, inst.type, r.p, 0, r.state, r.vis * me.on); c.restore(); } }); extras[o.actor].pad = Math.max(extras[o.actor].pad, D.big || 0);
    } else if (o && o.kind === 'hand') {
      const side = o.side; const sgn = side === 'R' ? 1 : -1;
      extras[o.actor].props.push({ hand: side, under: D.grip.under, top: !!D.top, draw: (c, P, arm) => { const a = P(arm.el), b = P(arm.wr); const ang = Math.atan2(b[1] - a[1], b[0] - a[0]) - Math.PI / 2; const fs = Math.sin(show.actors[o.actor].tr.face.at(t)) >= 0 ? 1 : -1; drawProp(c, P, inst.type, r.p, D.upright ? 0 : ang * D.grip.follow + D.grip.rot * fs, r.state, r.vis); } });
      if (D.big) extras[o.actor].pad = Math.max(extras[o.actor].pad, D.big);
    } else items.push({ z: r.p[2] - (D.upright ? 0.02 : 0), draw: (c, P) => { const q = P([r.p[0], 0, r.p[2]]); if (r.p[1] < 0.6) { c.save(); c.fillStyle = 'rgba(8,10,40,0.3)'; c.beginPath(); c.ellipse(q[0], q[1], D.size * 0.5 * q[2], D.size * 0.12 * q[2], 0, 0, Math.PI * 2); c.fill(); c.restore(); } drawProp(c, P, inst.type, r.p, r.rot, r.state, r.vis); } });
  }
  const cut = show.sharp ? show.shots.filter((s) => s.t0 <= t).pop() : null, subj = cut && cut.on && cut.on.length === 1 ? cut.on[0] : null, soft = show.sharp && !lens ? clamp((3.3 - cam.w) / 1.3) : 0, zs = soft > 0 ? show.order.map((id) => ({ z: poses[id].P.z, s: sharpAt(show.sharp[id], t) })).filter((q) => q.s > 0.85).map((q) => q.z) : []; // 焦点：近景里，没戏的人按离焦点的前后距离虚下去
  const blurOf = (id) => { if (!(soft > 0) || !zs.length || id === subj) return 0; const dz = Math.min(...zs.map((z) => Math.abs(z - poses[id].P.z))); return 4.2 * soft * (1 - sharpAt(show.sharp[id], t)) * clamp(0.35 + dz / 0.6); };
  const actors = show.order.map((id) => ({ A: show.actors[id], st: poses[id], extra: extras[id], blur: blurOf(id) }));
  if (show.set.ground === 'snow') items.push({ z: -1e6, draw: (c, P) => { for (const id of show.order) drawFootprints(c, P, t, show.actors[id], show.set.bounds); } });
  const overlays = []; if (show.cold) overlays.push((c, P) => { for (const id of show.order) if (poses[id].on > 0.5) drawPuffs(c, P, t, show.actors[id]); });
  const P = renderFrame(ctx, t, { cam, set: show.set, env, actors, items, overlays });
  return { poses, P };
}
