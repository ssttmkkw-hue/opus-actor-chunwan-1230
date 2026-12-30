// 围桌坐着演（表演层 4）：转盘、筷子、酒杯。桌子不是背景，是对手戏的一方。
//   spin   推转盘，让鱼头指着某人。手真的搭上去推一把；全桌人的眼睛跟着鱼头走，停在谁那儿，谁先一缩
//   pick   夹菜：给自己吃（接着嚼），或夹到别人碗里（碗会越堆越满）；manner:"sneak" 眼睛装作看别处，手自己去夹
//   toast  举杯，碰一下，喝
//   signal 使眼色 wink / 桌子底下踢一脚 kick
import { HAND } from '../engine/actor.js';
import { clamp, wrapPi } from '../engine/math.js';
import { restore } from './clips.js';

const sgn = (x) => (x < 0 ? -1 : 1);
export const headingTo = (T, x, z) => Math.atan2(x - T.x, z - T.z);
export const seatOf = (C, id) => { const st = C.st[id]; if (st.sit && C.set.seatNames && C.set.seatNames.includes(st.seat)) return st.seat; return null; };
const need = (C, a, what) => { if (C.set.table) return true; C.warn(`${what} 只能在有转盘圆桌的布景里用（spring_table）（${a.id}）`); return false; };
// 鱼头前方一点的位置（大家盯着看的地方）
export const fishHead = (C) => (t) => { const T = C.set.table, h = C.spin.at(t); return [T.x + Math.sin(h) * 0.24, T.h + 0.15, T.z + Math.cos(h) * 0.24]; };
const lie = (C, a, st) => { const s = st.hold.R ? (st.hold.L ? null : 'L') : 'R'; return s; };
// 往桌子中间够：手够不着的距离由上身前探补上
export function reachLean(a, w, t0, t1, t2) { const p = a.path.at(t0), f = a.tr.face.at(t0); const dx = w[0] - p.x, dz = w[2] - p.z; const fwd = dx * Math.sin(f) + dz * Math.cos(f), d = Math.hypot(dx, dz); const k = clamp((d / a.body.scale - 0.42) / 0.45, 0, 1);
  a.pulse('lean', t0, t1, t2, (a.body.scale < 0.8 ? 0.6 : 0.42) * k * clamp(fwd / (d || 1), 0.3, 1), 0, 'inOut', 'inOut'); const side = dx * -Math.cos(f) + dz * Math.sin(f); if (a.tr.sideB) a.tr.sideB.pulse(t0, t1, t2, 0.2 * k * clamp(side / (d || 1), -1, 1), 0, 'inOut', 'inOut'); }

export const TABLE_CLIPS = {
  spin: { chan: 'hands', block: true, fn(C, a, st, t, p) {
    if (!need(C, a, 'spin')) return t; const T = C.set.table; const who = p.at ?? p.to; const o = C.actors[who]; const cur = C.spin.last().v; let h;
    if (o) { const q = o.path.posEnd(); h = headingTo(T, q[0], q[1]); } else if (typeof who === 'number') h = (who * Math.PI) / 180; else { C.warn(`spin 的 at "${who}" 不是演员也不是角度（${a.id}）`); return t; }
    let d = wrapPi(h - cur); if (p.dir === 'left' && d > 0) d -= Math.PI * 2; if (p.dir === 'right' && d < 0) d += Math.PI * 2; if (p.turns) d += Math.PI * 2 * Math.round(p.turns) * sgn(d || 1);
    const sneak = p.manner === 'sneak', hard = p.manner === 'hard'; const s = lie(C, a, st); const me = a.path.posEnd(); const an = Math.atan2((me[0] - T.x) / T.sx, (me[1] - T.z) / T.sz), dr = sgn(d); const push = Math.min(0.75, Math.abs(d) * 0.6);
    const rim = (u) => { const q = an - dr * push * 0.5 + dr * push * u; return [T.x + T.sx * 0.97 * Math.sin(q), T.h + 0.075, T.z + T.sz * 0.97 * Math.cos(q)]; };
    const tc = t + (sneak ? 0.7 : 0.38), dp = sneak ? 1.1 : 0.42; const te = tc + (p.dur ?? (sneak ? 1.3 : hard ? 0.5 : 0.75) + Math.abs(d) * (sneak ? 0.5 : 0.3));
    if (s) { a.hand(s, t, tc - t, { world: rim(0), pole: [-0.3, -0.4, 0.9] }, { ease: 'inOut', grip: 0.5 }); a.shape(s, t + 0.1, sneak ? 'point' : 'flat'); a.hand(s, tc, dp, { world: rim(1), pole: [-0.3, -0.4, 0.9] }, { ease: 'inOut' }); restore(a, st, s, tc + dp + 0.12, 0.55); reachLean(a, rim(0.5), t, tc + dp * 0.5, tc + dp + 0.7); }
    C.spin.to(tc, te, cur + d, sneak ? 'inOut' : 'out'); C.sfx(tc, 'spin', { dur: +(te - tc).toFixed(2), k: sneak ? 0.5 : 1, x: 1 }); C.spins.push({ t0: tc, t1: te, by: a.id, at: o ? who : null, sneak });
    if (sneak) { const h2 = (tt) => { const q = a.approxHead(tt); return [q[0] - sgn(q[0] - T.x || 1) * 0.6, q[1] + 1.2, q[2] + 3]; }; a.gazeAt(t, h2, { headW: 0.6 }); C.markLook(a.id, t, te); } // 推的人看天花板
    // 全桌的眼睛跟着鱼头：各人按自己的反应快慢跟上；停在谁面前，谁先一缩，别人再抬眼看他
    const eye = fishHead(C); for (const id in C.actors) { const b = C.actors[id], bt = C.st[id]; if (b.tr.on.at(t) < 0.5 || bt.off || (sneak && (id === a.id || p.unseen !== false))) continue; const r = b.persona.react * 0.6; if (id !== a.id || !sneak) { b.gazeAt(tc + r, eye, { headW: 0.55, headDur: 0.35 }); C.markLook(id, tc + r, te + 0.2); bt.attnFn = eye; bt.attn = 'fish'; }
      if (id === who) { b.fxPulse(te - 0.12, { wide: 0.75, brow: 0.7, mouthW: -0.3, smile: -0.35 }, 0.1, 0.55, 0.4); b.tr.leanB.pulse(te - 0.14, te + 0.08, te + 1.1, -0.13, 0, 'out', 'inOut'); b.pulse('shrugL', te - 0.12, te + 0.05, te + 0.8, 0.8, 0); b.pulse('shrugR', te - 0.12, te + 0.05, te + 0.8, 0.8, 0); b.blinks.push(te + 0.35, te + 0.6); }
      else if (o) { const f = C.target(who, b, te); b.gazeAt(te + 0.18 + r, f, { headW: 0.7, headDur: 0.4 }); C.markLook(id, te + 0.18 + r, te + 1.4); bt.attn = who; bt.attnFn = f; } }
    return te + 0.1; } },

  pick: { chan: 'hands', block: true, fn(C, a, st, t, p) {
    if (!need(C, a, 'pick')) return t; const S = C.set, T = S.table; const s = lie(C, a, st); if (!s) { C.warn(`${a.id} 没有空手拿筷子`); return t; } const sneak = p.manner === 'sneak', me = a.path.posEnd();
    let from = p.from ?? 'near'; if (from === 'near') { from = S.dishes.map((d) => ({ id: d.id, d: Math.hypot(S.dishPos(d.id, C.spin.at(t + 0.6))[0] - me[0], S.dishPos(d.id, C.spin.at(t + 0.6))[2] - me[1]) })).sort((x, y) => x.d - y.d)[0].id; }
    const own = from === 'bowl' && seatOf(C, a.id), ownP = own && S.placeOf(own); if (from === 'bowl' && !own) { C.warn(`${a.id} 没坐在桌边，没有自己的碗`); return t; }
    if (from !== 'fish' && !own && !S.dishes.some((d) => d.id === from)) { C.warn(`pick 的 from "${from}" 不存在，可用：fish, near, bowl, ${S.dishes.map((d) => d.id).join(', ')}`); return t; }
    const src = (tt) => { if (own) return [ownP[0], ownP[1] + 0.07, ownP[2]]; if (from === 'fish') { const h = C.spin.at(tt); return [T.x - Math.sin(h) * 0.03, T.h + 0.13, T.z - Math.cos(h) * 0.03]; } return S.dishPos(from, C.spin.at(tt)); };
    const col = S.dishCol[from] || '#f3dcc0'; const k = p.manner === 'slow' ? 1.35 : p.manner === 'quick' || sneak ? 0.8 : 1; const d1 = 0.55 * k, d2 = 0.22, d3 = 0.6 * k; const L = 0.2; // 筷子露出手的长度
    const back = (w, tt) => { const c = a.approxChest(tt); const dx = c[0] - w[0], dz = c[2] - w[2], l = Math.hypot(dx, dz) || 1; return [w[0] + (dx / l) * L * 0.85, w[1] + L * 0.42, w[2] + (dz / l) * L * 0.85]; }; const pole = [-0.35, -0.35, 0.95];
    const t1 = t + d1, t2 = t1 + d2; const w0 = src(t1);
    a.tools.push({ t: t + 0.08, v: 'chop', s }); a.tr.aim.to(t, t + 0.2, src, 'linear'); a.shape(s, t + 0.05, 'fist');
    a.hand(s, t, d1, { world: (tt) => { const q = back(src(tt), tt); return [q[0], q[1] + 0.05, q[2]]; }, pole }, { ease: 'inOut', grip: 1 }); a.hand(s, t1, d2 * 0.6, { world: (tt) => back(src(tt), tt), pole }); reachLean(a, w0, t, t1, t2 + d3 * 0.8);
    a.morsels.push({ t: t2 - 0.06, v: col }); C.sfx(t1 + 0.1, 'chop', { who: a.id, k: sneak ? 0.5 : 1 });
    if (from === 'fish') { const F = Object.values(C.props).find((q) => q.type === 'fish'); if (F) { const e = F.state.last().v.eaten || 0; const now = Math.min(1, e + (p.bite ?? (sneak ? 0.25 : 0))); if (now !== e) F.state.to(t2 - 0.08, t2, { eaten: now }, 'linear'); } }
    if (sneak) { const T0 = (tt) => { const q = a.approxHead(tt); return [q[0], q[1] + 0.5, q[2] + 5]; }; const w = src; a.tr.gazeE.to(t, t + 0.12, w, 'out'); a.tr.gazeE.to(t + 0.4, t + 0.52, T0, 'out'); a.tr.gazeH.to(t, t + 0.4, T0, 'inOut'); C.markLook(a.id, t, t2 + 1.2); C.steals.push({ t0: t, t1: t2 + d3 + 0.4, who: a.id }); } else { a.gazeAt(t, src, { headW: 0.6 }); C.markLook(a.id, t, t2 + 0.4); }
    const to = p.to && p.to !== 'self' ? p.to : null; const seat = to && seatOf(C, to);
    if (to && !seat) C.warn(`pick 的 to "${to}" 没有坐在桌边`);
    if (seat) { const b = S.placeOf(seat); const bowl = [b[0], b[1] + 0.09, b[2]]; const t3 = t2 + d3 + 0.1; a.tr.aim.to(t2, t3, bowl, 'inOut'); a.hand(s, t2, t3 - t2, { world: (tt) => back(bowl, tt), pole }, { arc: [0, 0.12, 0] }); reachLean(a, bowl, t2, t3, t3 + 0.8); a.morsels.push({ t: t3 + 0.1, v: null }); C.bowls.push({ t: t3 + 0.1, seat, col, who: a.id, to }); C.sfx(t3 + 0.1, 'chop', { who: a.id, k: 0.7 }); a.gazeAt(t3 - 0.1, C.target(to, a, t3), { headW: 0.75 }); C.markLook(a.id, t3 - 0.1, t3 + 1); st.attn = to; st.attnFn = C.target(to, a, t3);
      restore(a, st, s, t3 + 0.25, 0.6); a.tools.push({ t: t3 + 0.7, v: null, s }); a.tr.aim.to(t3 + 0.4, t3 + 0.7, null, 'linear'); a.shape(s, t3 + 0.7, 'relaxed'); return t3 + 0.55; }
    const mAim = (tt) => { const q = a.approxHead(tt), f = a.tr.face.at(tt) + clamp(a.tr.headYaw.at(tt), -1, 1); return [q[0] + Math.sin(f) * a.body.headR * 0.9, q[1] - a.body.headR * 0.45, q[2] + Math.cos(f) * a.body.headR * 0.9]; };
    const t3 = t2 + d3; a.tr.aim.to(t2, t3 - 0.1, mAim, 'linear'); a.hand(s, t2, d3, { loc: [0.29, -0.03, -0.02], pole: HAND.mouth.pole }, { ease: 'inOut', arc: [0, 0.04, 0] }); a.pulse('headPitch', t2 + d3 * 0.5, t3, t3 + 0.5, 0.12, 0); a.fxPulse(t3 - 0.16, { open: 0.75 }, 0.1, 0.06, 0.1);
    a.morsels.push({ t: t3 + 0.04, v: null }); a.chew(t3 + 0.16, p.chew ?? (sneak ? 1.7 : 1.5), sneak ? 1.15 : 0.85); C.chews.push({ who: a.id, t0: t3, t1: t3 + 1.7 }); restore(a, st, s, t3 + 0.12, 0.55); a.tools.push({ t: t3 + 0.6, v: null, s }); a.tr.aim.to(t3 + 0.3, t3 + 0.6, null, 'linear'); a.shape(s, t3 + 0.6, 'relaxed'); return t3 + 0.5; } },

  toast: { chan: 'hands', block: true, fn(C, a, st, t, p) {
    if (!need(C, a, 'toast')) return t; const s = lie(C, a, st); if (!s) return t; const T = C.set.table; const h = p.hold ?? 0.9, sh = (tt) => { const c = a.approxChest(tt); const dx = T.x - c[0], dz = T.z + 0.1 - c[2], l = Math.hypot(dx, dz) || 1; return [c[0] + (dx / l) * 0.36 * a.body.scale, c[1] + 0.14 * a.body.scale, c[2] + (dz / l) * 0.3 * a.body.scale + 0.1]; };
    a.tools.push({ t: t + 0.3, v: 'cup', s }); a.hand(s, t + 0.3, 0.45, { world: sh, pole: [-0.3, -0.7, 0.6] }, { ease: 'back', grip: 1 }); a.shape(s, t + 0.25, 'fist'); C.sfx(t + 0.75, 'clink', { who: a.id, k: 0.6 }); const x = t + 0.8 + h; if (p.drink !== false) { a.hand(s, x, 0.4, { loc: [0.21, 0.06, -0.09], pole: HAND.mouth.pole }); a.pulse('headPitch', x + 0.2, x + 0.5, x + 1.0, -0.14, 0); a.fxPulse(x + 0.35, { lid: 0.5, pucker: 0.4 }, 0.1, 0.35, 0.2); C.sfx(x + 0.45, 'sip', { who: a.id }); }
    const y = x + (p.drink === false ? 0 : 0.95); restore(a, st, s, y, 0.6); a.tools.push({ t: y + 0.6, v: null, s }); a.shape(s, y + 0.6, 'relaxed'); return y + 0.3; } },

  signal: { chan: 'gaze', block: true, fn(C, a, st, t, p) { // 暗号：只给一个人看的
    const id = p.to ?? p.who2 ?? p.at, o = C.actors[id]; if (!o) { C.warn(`signal 的对象 ${id} 不存在`); return t; } const how = p.how || 'wink', r = o.persona.react; const tg = C.target(id, a, t);
    if (how === 'kick') { a.pulse('hipSide', t, t + 0.18, t + 0.5, 0.03 * sgn(o.path.at(t).x - a.path.at(t).x) * -1, 0); a.tr.gazeE.to(t, t + 0.1, tg, 'out'); C.sfx(t + 0.2, 'thud', { who: id, k: 0.45 }); C.shakes.push({ t: t + 0.2, k: 0.16 }); // 被踢的人整个一颠，先低头看腿，再抬头找是谁
      const x = t + 0.22; o.pulse('hipDy', x, x + 0.09, x + 0.4, 0.05, 0); o.pulse('shrugL', x, x + 0.1, x + 0.7, 1, 0); o.pulse('shrugR', x, x + 0.1, x + 0.7, 1, 0); o.fxPulse(x, { wide: 0.9, brow: 0.8, open: 0.3, mouthW: -0.3 }, 0.07, 0.4, 0.4); o.gazeAt(x + 0.1, C.target('down', o, x), { headW: 0.6, headDur: 0.25 }); const back = C.target(a.id, o, x); o.gazeAt(x + 0.75 + r, back, { headW: 0.8 }); C.markLook(id, x, x + 2 + r); C.st[id].attnFn = back; C.st[id].attn = a.id; return x + 0.9 + r; }
    const L = o.path.at(t).x < a.path.at(t).x; a.gazeAt(t, tg, { headW: 0.7, headDur: 0.35 }); for (let i = 0; i < (p.times ?? 2); i++) a.fxPulse(t + 0.3 + i * 0.42, { [L ? 'lidL' : 'lidR']: 1, [L ? 'browL' : 'browR']: -0.35, squint: 0.25, mouthSkew: L ? -0.6 : 0.6 }, 0.07, 0.12, 0.1); a.pulse('headRoll', t + 0.25, t + 0.4, t + 1.3, 0.09 * (L ? -1 : 1), 0); C.markLook(a.id, t, t + 1.4); st.attn = id; st.attnFn = tg;
    const b = C.target(a.id, o, t); o.gazeAt(t + 0.35 + r, b, { headW: 0.5 }); C.markLook(id, t + 0.35 + r, t + 1.5); return t + 0.35 + 0.42 * (p.times ?? 2) + 0.15; } },
};
