// 表演层 6（acting ≥ 6）：在表演层 5 之上。
//   work      手里有活：一边包饺子 / 擀皮一边说话。活儿不停，心里一有事，手先停——手比嘴诚实
//   hit       "这句话打中了谁"：听的人在那个字上停住呼吸、垂眼、咽一下，再装作没事；手里有活的，活停下，回过神来反而更快
//   verse     合拍说话（三句半、快板）：每个字落在拍子上，下一个人从下一小节接，身体跟着拍子颠；gong 敲在拍点上
//   count     倒数：每个数隔整整一秒，不再被压成一串
//   tuck/bite 往饺子里塞东西 / 咬到硬东西：嚼到一半硌住，从嘴里拿出来看
//   almost    欲言又止
//   focus     焦点跟着戏走：近一点的镜头里，此刻没戏的人虚下去，戏转到他身上再实起来
// 剪辑部分（大家一起看什么就给什么、手停的那一下看得见手）在 editor.js 的 V6 段。
import { HAND } from '../engine/actor.js';
import { clamp, lerp, strSeed } from '../engine/math.js';
import { restore, setRest } from './clips.js';
import { TABLE_CLIPS, seatOf } from './table.js';
import { bodyPulse } from './acting3.js';

const POLE = [-0.35, -0.35, 0.95];

// ---------- 手里的活 ----------
// 每一步：[秒, 名字]。坐标是面前那块案板上的 [向右, 向前, 离桌面]（米）
const STEPS = {
  wrap: [[0.5, 'fetch'], [0.42, 'home'], [0.42, 'fill'], [0.34, 'home'], [0.21, 'p1'], [0.21, 'p2'], [0.21, 'p1'], [0.21, 'p2'], [0.28, 'squeeze'], [0.5, 'put']],
  roll: [[0.27, 'out'], [0.27, 'in'], [0.27, 'out'], [0.27, 'in'], [0.32, 'turn'], [0.27, 'out'], [0.27, 'in'], [0.45, 'toss']],
};
const AT = {
  fetch: [[-0.05, 0.0, 0.07], [0.19, 0.05, 0.05]], home: [[-0.045, 0, 0.08], [0.05, 0.0, 0.09]], fill: [[-0.045, 0, 0.08], [0.09, 0.17, 0.09]],
  p1: [[-0.035, 0, 0.095], [0.035, 0.01, 0.075]], p2: [[-0.035, 0.01, 0.075], [0.035, 0, 0.095]], squeeze: [[-0.028, 0, 0.07], [0.028, 0, 0.07]], put: [[-0.08, 0.05, 0.07], [0.0, 0.16, 0.06]],
  out: [[-0.13, 0.09, 0.055], [0.13, 0.09, 0.055]], in: [[-0.13, -0.02, 0.055], [0.13, -0.02, 0.055]], turn: [[-0.13, 0.03, 0.07], [0.05, 0.05, 0.05]], toss: [[-0.13, 0.03, 0.06], [0.2, 0.06, 0.12]],
};
export const WORKS = Object.keys(STEPS);
const spotOf = (C, who, h) => { const f = C.set.workFrame(C.st[who].seat || C.works.find((w) => w.who === who).seat); return [f.p[0] + f.r[0] * h[0] + f.d[0] * h[1], f.p[1] + h[2], f.p[2] + f.r[1] * h[0] + f.d[1] * h[1]]; };

function haltsOf(C, who) { // 什么时候手会停：自己被打中、别人被打中（传过来）、全场定格、包袱响了大家在笑
  const r = C.actors[who].persona.react, L = [];
  for (const h of C.hits) { if (h.who === who) L.push([h.t, h.t1 + 0.25, 'hit']); else if (h.ripple) L.push([h.t + 0.35 + r * 0.7, h.t1 + 0.2 + r * 0.6, 'ripple']); }
  for (const s of C.stills) L.push([s.t0 + 0.05 + r * 0.3, s.t1 + r * 0.5, 'still']);
  for (const p of C.punches) if (p.k >= 2) L.push([p.t + 0.1 + r * 0.4, p.t + p.hold * 0.75 + r * 0.3, 'laugh']);
  for (const s of C.says) if (s.still && s.who === who) L.push([s.t0 - 0.1, s.t1 + 0.4, 'own']);
  return L.sort((a, b) => a[0] - b[0]);
}

export function workPass(C, dur) {
  for (const w of C.works) {
    const a = C.actors[w.who], S = STEPS[w.do], halts = haltsOf(C, w.who), end = Math.min(w.t1, dur - 0.5), sides = ['L', 'R']; let x = w.t0 + 0.1 + strSeed(w.who) * 0.5, i = w.do === 'wrap' ? Math.floor(strSeed(w.who) * 4) : 0, prev = null, working = false; w.steps = []; w.halts = [];
    const mine = (k) => k.v && k.v._work; const scripted = (s, t0, t1) => a.tr['hand' + s].keys.some((k) => !mine(k) && k.t0 < t1 && k.t1 > t0);
    const idleAt = (t) => sides.every((s) => { const K = a.tr['hand' + s].keys.filter((k) => !mine(k) && k.t0 <= t); return K[K.length - 1].v === HAND.hang; });
    while (x < end) {
      const h = halts.find((q) => x >= q[0] - 0.03 && x < q[1]); if (h) { if (working && h[2] !== 'laugh') { w.halts.push({ t0: x, t1: h[1], why: h[2] }); } x = h[1]; continue; }
      const own = C.says.some((s) => s.who === w.who && s.t0 < x && s.t1 > x), cover = C.hits.some((q) => q.who === w.who && x >= q.t1 && x < q.t1 + (q.cover ?? 4)), k = (w.speed ?? 1) * (cover ? 1.65 : own ? 0.82 : 1); // 被说中之后：手忙得比刚才还快
      let [d, name] = S[i % S.length]; d /= k; if (!prev) d = Math.max(d, 0.55); if (!idleAt(x) || scripted('L', x - 0.02, x + d + 0.05) || scripted('R', x - 0.02, x + d + 0.05) || a.tr.sit.at(x) < 0.9) { x += 0.1; working = false; prev = null; continue; }
      const nh = halts.find((q) => q[0] > x && q[0] < x + d); if (nh && !prev) { x = nh[0]; continue; } const goal = AT[name], cut = nh ? clamp((nh[0] - x) / d, 0.1, 1) : 1, d1 = d * cut, from = prev || goal; // 做到一半停住：手就停在半路
      sides.forEach((s, j) => { const g = goal[j].map((v, n) => lerp(from[j][n], v, nh ? cut * cut * (3 - 2 * cut) : 1)); a.hand(s, x, d1, { world: spotOf(C, w.who, g), pole: POLE, _work: 1 }, { ease: 'inOut', grip: 0.7 }); a.shape(s, x + d1 * 0.4, w.do === 'roll' || name[0] === 'p' || name === 'squeeze' ? 'fist' : 'open'); if (j) prev = [from[0].map((v, n) => lerp(v, goal[0][n], nh ? cut : 1)), from[1].map((v, n) => lerp(v, goal[1][n], nh ? cut : 1))]; });
      w.steps.push({ t: x, name, i: i % S.length }); working = true; x += d1; if (nh) continue; // 停完之后把这一步重做完
      if (name === 'squeeze') { a.pulse('shrugL', x - d, x - d * 0.4, x + 0.15, 0.25, 0); a.pulse('shrugR', x - d, x - d * 0.4, x + 0.15, 0.25, 0); }
      if (name === 'put') { C.made.push({ t: x, seat: w.seat, who: w.who, ugly: !!w.clumsy, burst: cover && !!w.clumsy }); C.sfx(x, 'tap', { who: w.who, k: 0.3 }); }
      if (name === 'out') C.sfx(x - d, 'roll', { who: w.who, k: 0.5 });
      if (i % S.length === 0 && !C.lookedRecently(w.who, x - 1, x + 1.6) && !C.says.some((s) => (s.who === w.who || s.to === w.who) && s.t0 < x + 1.4 && s.t1 > x - 0.4)) { const g = spotOf(C, w.who, [0, 0.05, 0.05]); a.gazeAt(x, g, { headW: 0.5, headDur: 0.5 }); } // 没人搭话时看着手里的活
      i++; }
    const lk = (s) => { const K = a.tr['hand' + s].keys; return K[K.length - 1]; }; for (const s of sides) if (mine(lk(s))) { a.hand(s, Math.min(x, dur - 0.4), 0.6, 'hang', { grip: 0.3 }); a.shape(s, Math.min(x, dur - 0.4) + 0.2, 'relaxed'); }
  }
  C.made.sort((p, q) => p.t - q.t); if (C.works.length) C.actingStats.work = { 包好: C.made.length, 手停: C.works.reduce((n, w) => n + w.halts.length, 0) };
}

// ---------- 被一句话打中 ----------
export function hitPass(C) {
  for (const s of C.says) { if (!s.hit) continue; for (const id of [].concat(s.hit)) { const a = C.actors[id]; if (!a) { C.warn(`say 的 hit "${id}" 不是演员`); continue; } if (a.tr.on.at(s.t0) < 0.5) continue; const r = a.persona.react, hold = s.hitHold ?? 1.15; const t = s.t0 + (s.stressT ?? (s.t1 - s.t0) * 0.6) + 0.12 + r * 0.35;
    C.hits.push({ who: id, by: s.who, t, t1: t + hold, ripple: !!s.ripple, cover: s.cover }); } }
  for (const h of C.hits) { const a = C.actors[h.who], d = h.t1 - h.t, t = h.t; const spk = C.actors[h.by];
    a.tr.energy.to(t, t + 0.06, 0); a.tr.energy.to(h.t1, h.t1 + 0.4, 1); // 呼吸停一下
    a.fxPulse(t, { wide: 0.45, brow: 0.35, smile: -0.6, mouthW: -0.35, open: -0.35 }, 0.06, d * 0.7, 0.35); a.blinks.push(t + d * 0.75);
    const down = (tt) => { const q = a.approxHead(tt), f = a.tr.face.at(tt); return [q[0] + Math.sin(f) * 0.5, q[1] - 0.7, q[2] + Math.cos(f) * 0.5 + 0.25]; };
    if (!C.lookedRecently(h.who, t + 0.1, h.t1)) { a.tr.gazeE.to(t + 0.16, t + 0.3, down, 'out'); a.tr.gazeE.to(t + d * 0.8, t + d * 0.8 + 0.12, (tt) => spk.approxHead(tt), 'out'); C.looks[h.who].push({ t0: t, t1: h.t1, auto: true }); } // 先垂眼，再抬眼确认对方有没有看出来
    for (const n of ['shrugL', 'shrugR']) a.pulse(n, t, t + 0.12, h.t1 + 0.5, 0.45, 0); bodyPulse(a, 'leanB', t, t + 0.15, h.t1 + 0.6, -0.035);
    const g = t + d * 0.55; a.pulse('headPitch', g, g + 0.14, g + 0.45, -0.06, 0); // 咽一下
    if (h.ripple) for (const id in C.actors) { const b = C.actors[id]; if (id === h.who || b.tr.on.at(t) < 0.5) continue; const x = t + 0.4 + b.persona.react * 0.7; if (C.lookedRecently(id, x, x + 0.6)) continue; b.tr.gazeE.to(x, x + 0.14, (tt) => a.handPos('R', tt), 'out'); b.tr.gazeE.to(x + 0.75, x + 0.9, (tt) => a.approxHead(tt), 'out'); C.looks[id].push({ t0: x, t1: h.t1 + 0.3, auto: true }); } } // 别人先看见他的手停了，再看他的脸
  if (C.hits.length) C.actingStats.hits = C.hits.length;
}

// ---------- 合拍 ----------
export const gridStart = (g, t, unit) => g.t0 + Math.ceil((t - g.t0) / (g.b * unit) - 0.03) * g.b * unit; // 顺延到下一个拍点（unit = 几拍）
export function groovePass(C) {
  let n = 0; for (const G of C.grooves) { const says = C.says.filter((s) => s.verse && s.t0 >= G.t0 - 0.1 && s.t0 < G.t1); if (!says.length) continue; const t0 = says[0].t0 - G.b * 4, t1 = Math.max(...says.map((s) => s.t1)) + G.b * 2; const ids = G.who || [...new Set(says.map((s) => s.who))];
    for (const id of ids) { const a = C.actors[id]; if (!a) { C.warn(`groove 引用了不存在的演员 "${id}"`); continue; } const late = a.persona.react * 0.14, amp = clamp(a.persona.amp, 0.8, 1.2); let i = 0;
      for (let t = gridStart(G, Math.max(t0, G.t0), 1); t < t1; t += G.b, i++) { const x = t + late; if (a.path.at(x).moving || a.path.at(x + 0.3).moving || a.tr.on.at(x) < 0.5 || C.stills.some((s) => s.t0 < x + 0.2 && s.t1 > x) || C.punches.some((p) => p.t < x && p.t + p.hold > x)) continue; const speaking = says.some((s) => s.who === id && s.t0 < x + 0.1 && s.t1 > x);
        a.pulse('hipDy', x - 0.1, x + 0.02, x + G.b * 0.7, -0.03 * amp * (speaking ? 1.35 : 1), 0, 'in', 'inOut'); const sd = i % 2 ? 1 : -1; if (!a.tr.sideB.keys.some((k) => k.t1 > x - 0.05 && k.t0 < x + G.b * 0.9)) a.tr.sideB.to(x - 0.05, x + G.b * 0.6, 0.055 * sd * amp, 'inOut'); n++; }
      a.tr.sideB.to(t1 + 0.1, t1 + 0.6, 0, 'inOut'); } }
  if (n) C.actingStats.groove = n;
}

export const CLIPS6 = {
  work: { chan: 'none', block: false, fn(C, a, st, t, p) { // 开始 / 换 / 停下手里的活（off: true）
    for (const w of C.works) if (w.who === a.id && w.t1 === Infinity) w.t1 = t; if (p.off || p.on === false) return t; if (!C.set.workFrame) { C.warn(`work 只能在有案板的布景里用（spring_dough）（${a.id}）`); return t; } if (!st.sit || !seatOf(C, a.id)) { C.warn(`${a.id} 没坐在案板边，没法干活`); return t; }
    const kind = p.do ?? p.kind ?? 'wrap'; if (!STEPS[kind]) { C.warn(`work 的 do "${kind}" 不存在，可用：${WORKS.join(', ')}（${a.id}）`); return t; } C.works.push({ who: a.id, do: kind, seat: st.seat, t0: t, t1: Infinity, speed: p.speed, clumsy: !!p.clumsy }); return t; } },

  tuck: { chan: 'hands', block: true, fn(C, a, st, t, p) { // 偷偷把手里的小东西包进饺子：左右看一眼 → 按进馅里 → 捏一个只有自己认得的花边
    const s = C.handHolding(a.id, p.prop); if (!s) { C.warn(`${a.id} 手里没有 ${p.prop}，没法包进去`); return t; } if (!C.set.workFrame || !seatOf(C, a.id)) { C.warn(`tuck 要坐在案板边（${a.id}）`); return t; }
    const W = (h) => { const f = C.set.workFrame(st.seat); return { world: [f.p[0] + f.r[0] * h[0] + f.d[0] * h[1], f.p[1] + h[2], f.p[2] + f.r[1] * h[0] + f.d[1] * h[1]], pole: POLE }; }; const o = s === 'L' ? 'R' : 'L', sg = s === 'R' ? 1 : -1;
    const side = (dx) => (tt) => { const q = a.approxHead(tt); return [q[0] + dx, q[1], q[2] + 1.2]; }; a.tr.gazeE.to(t, t + 0.12, side(-2), 'out'); a.tr.gazeE.to(t + 0.4, t + 0.54, side(2), 'out'); a.tr.gazeE.to(t + 0.85, t + 0.98, W([0, 0.05, 0.05]).world, 'out'); a.tr.gazeH.to(t + 0.7, t + 1.1, W([0, 0.05, 0.05]).world); a.tr.headW.to(t + 0.7, t + 1.1, 0.5); C.markLook(a.id, t, t + 3);
    a.hand(o, t + 0.5, 0.45, W([-0.045 * sg, 0, 0.07])); a.shape(o, t + 0.6, 'open'); a.hand(s, t + 0.55, 0.5, W([0.0, 0.0, 0.14])); a.hand(s, t + 1.1, 0.16, W([0.0, 0.0, 0.08]), { ease: 'in' }); C.props[p.prop].hide(t + 1.2, 0.05, a.id); C.propLoc[p.prop] = { eaten: true }; st.hold[s] = null; setRest(st, s, 'hang', 'relaxed'); C.sfx(t + 1.22, 'coin', { who: a.id, k: 0.45 });
    let x = t + 1.35; for (let i = 0; i < 5; i++) { a.hand('L', x, 0.17, W(i % 2 ? AT.p2[0] : AT.p1[0])); a.hand('R', x, 0.17, W(i % 2 ? AT.p2[1] : AT.p1[1])); x += 0.17; } for (const h of ['L', 'R']) a.shape(h, t + 1.4, 'fist'); a.hand('L', x, 0.45, W(AT.put[0])); a.hand('R', x, 0.45, W(AT.put[1])); C.made.push({ t: x + 0.45, seat: st.seat, who: a.id, mark: p.mark || 'ruffle' }); C.tucks.push({ who: a.id, t0: t, t1: x + 0.5 });
    a.fxPulseB(x + 0.2, { smile: 0.5, squint: 0.3, browL: 0.4 }, 0.15, 0.6, 0.4); for (const h of ['L', 'R']) restore(a, st, h, x + 0.6, 0.5); return x + 0.6; } },

  bite: { chan: 'hands', block: true, fn(C, a, st, t, p) { // 吃到硬东西：嚼两下 → 硌住、全身一停 → 从嘴里拿出来，举到眼前
    if (!(C.propLoc[p.prop] || {}).eaten && !(C.propLoc[p.prop] || {}).backstage) { C.warn(`bite 的 ${p.prop} 要先被 tuck 进饺子里，或写成 backstage 的道具（${a.id}）`); return t; } const te = TABLE_CLIPS.pick.fn(C, a, st, t, { from: p.from ?? 'bowl', chew: 0.9, manner: p.manner }); const tb = te + 0.35;
    a.tr.jaw.to(tb, tb + 0.05, { open: 0.05, mouthW: 0.3, pucker: 0 }); a.tr.energy.to(tb, tb + 0.05, 0); a.tr.energy.to(tb + 0.9, tb + 1.2, 1); a.fxPulse(tb, { squint: 1, browAng: -0.7, brow: -0.3, mouthSkew: 0.8, smile: -0.5, teeth: 0.8 }, 0.05, 0.5, 0.25); a.pulse('shrugL', tb, tb + 0.08, tb + 0.9, 0.9, 0); a.pulse('shrugR', tb, tb + 0.08, tb + 0.9, 0.9, 0); a.pulse('headRoll', tb, tb + 0.1, tb + 1, 0.12, 0); C.sfx(tb, 'crunch', { who: a.id });
    const s = st.hold.R ? 'L' : 'R', inst = C.props[p.prop], hi = { loc: [0.29, -0.01, 0.0], pole: HAND.holdHigh.pole }; a.hand(s, tb + 0.55, 0.32, 'mouth', { ease: 'out' }); a.shape(s, tb + 0.6, 'point'); inst.tr.set(tb + 0.95, { kind: 'hand', actor: a.id, side: s }); st.hold[s] = p.prop; C.propLoc[p.prop] = { hand: [a.id, s] }; a.hand(s, tb + 1.0, 0.45, hi, { ease: 'back', grip: 0.9 }); setRest(st, s, hi); a.shape(s, tb + 1.0, 'fist'); C.sfx(tb + 1.05, 'coin', { who: a.id });
    const see = (tt) => a.handPos(s, tt); a.gazeAt(tb + 1.0, see, { headW: 0.7, headDur: 0.3 }); C.markLook(a.id, tb, tb + 2); st.attn = p.prop; st.attnFn = see; a.fxPulse(tb + 1.1, { wide: 1, brow: 0.9, open: 0.4, mouthW: -0.2 }, 0.08, 0.7, 0.4); C.bites.push({ who: a.id, t: tb, t1: tb + 1.9, prop: p.prop }); return tb + 1.6; } },

  fly: { chan: 'none', block: false, fn(C, a, st, t, p) { // 一只鸟从手里（或场外）飞过台面。path: [[x,y,z], …]，dur 总秒数
    const inst = C.props[p.prop], L = p.path || []; if (!inst || L.length < 2) { C.warn(`fly 需要 prop 和至少两个点的 path（${a.id}）`); return t; } const s = C.handHolding(a.id, p.prop); if (s) { st.hold[s] = null; setRest(st, s, 'hang', 'relaxed'); restore(a, st, s, t + 0.2, 0.5); } const d = (p.dur ?? 2.4) / (L.length - 1); if (!s) inst.toWorld(t, 0, L[0], 0); L.slice(1).forEach((q, i) => inst.toWorld(t + i * d, d, q, 0, 'linear')); inst.state.to(t, t + 0.01, { flap: 0.1, dir: L[L.length - 1][0] >= L[0][0] ? 1 : -1 }, 'linear'); inst.state.to(t + 0.01, t + d * (L.length - 1), { flap: 26 * d * (L.length - 1), dir: L[L.length - 1][0] >= L[0][0] ? 1 : -1 }, 'linear'); C.propLoc[p.prop] = { world: L[L.length - 1] }; C.sfx(t, 'flap', { who: a.id, dur: d * (L.length - 1) }); return t + 0.2; } },

  gong: { chan: 'hands', block: true, fn(C, a, st, t, p) { // 敲锣：一手提锣、一手拿槌，落点就是动作的开始时刻（在有拍子的一拍里自动对准拍点）。manner: damp 敲完一把捂住
    const id = p.prop ?? Object.keys(C.props).find((k) => C.props[k].type === 'gong'), g = id && C.handHolding(a.id, id); if (!g) { C.warn(`${a.id} 手里没有锣`); return t; } const s = g === 'L' ? 'R' : 'L', inst = C.props[id], k = p.amount ?? 1, sg = s === 'R' ? 1 : -1; void sg;
    const up = { loc: [0.27, -0.03, 0.0], pole: HAND.hold.pole }; a.hand(g, t - 0.35, 0.28, up, { ease: 'out', grip: 1 }); setRest(st, g, up); a.hand(s, t - 0.36, 0.2, { loc: [0.21, -0.02, 0.17], pole: HAND.out.pole }, { ease: 'out', grip: 1 }); a.hand(s, t - 0.15, 0.15, { world: (tt) => { const h = a.handSolo(g, tt); return [h[0], h[1] - 0.05, h[2] + 0.09]; }, pole: [-0.3, -0.6, 0.6] }, { ease: 'in' }); a.hand(s, t + 0.02, 0.22, { loc: [0.22, -0.1, 0.2], pole: HAND.out.pole }, { ease: 'out' });
    inst.state.to(t, t + 0.02, { ring: k }, 'linear'); if (p.manner === 'damp') { a.hand(s, t + 0.3, 0.16, { world: (tt) => { const h = a.handSolo(g, tt); return [h[0], h[1] - 0.08, h[2] + 0.06]; }, pole: [-0.3, -0.6, 0.6] }); inst.state.to(t + 0.4, t + 0.46, { ring: 0 }, 'linear'); a.fxPulse(t + 0.4, { wide: 0.8, brow: 0.8, mouthW: -0.4, smile: -0.5 }, 0.08, 0.7, 0.4); } else inst.state.to(t + 0.05, t + 1.4, { ring: 0 }, 'out');
    C.sfx(t, 'gong', { who: a.id, k, dur: p.manner === 'damp' ? 0.45 : p.ring ?? 2.2 }); a.pulse('hipDy', t - 0.2, t, t + 0.4, -0.035 * k, 0); a.pulse('lean', t - 0.15, t, t + 0.4, 0.08 * k, 0); if (k > 1.1) C.shakes.push({ t, k: 0.5 }); C.gongs.push(t); restore(a, st, s, t + 0.55, 0.5); return t + 0.35; } },
};

export const G6 = {
  almost(C, a, st, t, p, k) { // 欲言又止：吸一口气、嘴张开、手抬到一半——又咽回去
    a.pulse('shrugL', t, t + 0.4, t + 1.5, 0.7 * k, 0); a.pulse('shrugR', t, t + 0.4, t + 1.5, 0.7 * k, 0); a.fxPulse(t + 0.15, { open: 0.3, brow: 0.45, browAng: 0.4 }, 0.25, 0.35, 0.12); C.sfx(t + 0.1, 'breath', { who: a.id }); a.pulse('lean', t, t + 0.4, t + 1.2, 0.07 * k, 0); const s = !st.hold.R ? 'R' : !st.hold.L ? 'L' : null; if (s) { a.hand(s, t + 0.15, 0.35, { loc: [0.22, -0.16, 0.0], pole: HAND.hold.pole }); a.shape(s, t + 0.2, 'open'); restore(a, st, s, t + 0.8, 0.7); }
    const x = t + 0.85; a.fxPulse(x, { open: -0.4, mouthW: -0.45, smile: -0.35, lid: 0.25 }, 0.12, 0.6, 0.4); const dn = (tt) => { const q = a.approxHead(tt); return [q[0] + 0.25, q[1] - 0.8, q[2] + 0.8]; }; const back = st.attnFn === undefined ? null : st.attnFn; a.tr.gazeE.to(x, x + 0.14, dn, 'out'); a.tr.gazeE.to(x + 0.9, x + 1.05, back, 'out'); a.pulse('headPitch', x, x + 0.25, x + 1.1, 0.1 * k, 0); C.markLook(a.id, x, x + 1.1); return x + 0.8; },
  press_ear(C, a, st, t, p, k) { // 按着耳机听（导播、保安）：别人听不见，只看见他的脸色一点一点变
    const h = p.hold ?? 1.6, s = !st.hold.L ? 'L' : !st.hold.R ? 'R' : null; if (s) { a.hand(s, t, 0.28, { loc: [0.05, 0.16, 0.03], pole: [-0.3, -0.4, 1] }, { ease: 'out' }); a.shape(s, t + 0.1, 'point'); restore(a, st, s, t + 0.3 + h, 0.5); } const sd = s === 'L' ? -1 : 1, far = (tt) => { const q = a.approxHead(tt); return [q[0] + sd * 1.2, q[1] - 0.25, q[2] + 2.4]; }; const back = st.attnFn === undefined ? null : st.attnFn; a.gazeAt(t + 0.05, far, { headW: 0.4 }); a.gazeAt(t + 0.35 + h, back, { headW: 0.75, headDur: 0.3 }); C.markLook(a.id, t, t + 0.5 + h); a.pulse('headRoll', t, t + 0.3, t + 0.5 + h, -0.08 * sd, 0);
    if (p.bad) { a.fxPulse(t + h * 0.45, { brow: 0.6, wide: 0.55, smile: -0.6, open: 0.15 }, 0.12, h * 0.5, 0.4); a.blinks.push(t + h * 0.45, t + h * 0.45 + 0.24); } else for (let x = t + 0.5; x < t + h; x += 0.7) a.pulse('headPitch', x, x + 0.12, x + 0.35, 0.07, 0); C.sfx(t + 0.05, 'static', { who: a.id, k: 0.35 }); return t + 0.4 + h; },
};

// ---------- 不念字的声音 ----------
const VOX = [[/^嘘/, 'shh'], [/^[哈嘿呵]/, 'laugh'], [/^[唉哎]—/, 'sigh']];
export function voxOf(text) { const t = String(text).replace(/[！!。，,…]/g, ''); if (!/^(嘘|哈|嘿|呵|唉|哎)[嘘哈嘿呵唉哎—]*$/.test(t)) return null; const m = VOX.find(([re]) => re.test(t)); return m ? m[1] : null; }

// ---------- 焦点 ----------
// 每个人、每 0.25 秒一个"实不实"（1 = 清楚）：和此刻最该看的人比，戏越少越虚。画的时候再按景别和前后距离折算
export function focusCurve(C, I) {
  const ids = Object.keys(C.actors), N = I.N, out = {}; const V = (id, i) => I.F[id][i] + 0.4 * I.B[id][i]; for (const id of ids) out[id] = new Float32Array(N);
  let hold = null; for (let i = 0; i < N; i++) { let top = 0; for (const id of ids) top = Math.max(top, V(id, i)); if (top > 0.4) { hold = Object.fromEntries(ids.map((id) => [id, clamp((V(id, i) / top - 0.12) / 0.38)])); } for (const id of ids) out[id][i] = hold ? hold[id] : 1; }
  return out;
}
