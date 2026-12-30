// 表演层（acting ≥ 2）：剧本没有写、但一个好演员会自己加进去的东西。
// 都在逐拍编译之后运行：先看清楚手/眼此刻有没有剧本安排的事，空着才加；所以永远不会和剧本抢同一只手。
//   speechGestures 说话带手势（按词义选、落点对准重音）     gazeAversion 长句开头先想一下再看回对方
//   microLeaks     强颜欢笑时真实情绪的一闪                  punchReactions 包袱响了之后各人错开的反应
//   habits         闲下来时每个人自己的小动作
import { HAND, emoMix } from '../engine/actor.js';
import { clamp, hash, strSeed, wrapPi } from '../engine/math.js';

const sgn = (x) => (x < 0 ? -1 : 1);
const keyAt = (tr, t) => { const ks = tr.keys; let i = ks.length - 1; while (i > 0 && ks[i].t0 > t) i--; return ks[i]; };
// [t0,t1] 之间这只手是否"垂着没事做"
export function handFree(C, a, side, t0, t1) {
  const k = keyAt(a.tr['hand' + side], t0); if (k.v !== HAND.hang || k.t1 > t0 + 0.05) return false;
  if (a.tr['hand' + side].keys.some((q) => q.t0 > t0 - 0.02 && q.t0 < t1)) return false;
  for (const id in C.props) for (const t of [t0, (t0 + t1) / 2, t1]) { const o = C.props[id].ownerAt(t); if (o && o.kind === 'hand' && o.actor === a.id && o.side === side) return false; }
  return a.tr.on.at(t0) > 0.9 && a.tr.robot.at(t0) < 0.5;
}
const NEG = /[不没别甭]/, SELF = /[我咱俺]/, YOU = /[你您]/, BIG = /[大多全都厚满好]/, NUM = /[一两二三四五六七八九十百千万几]/, THIS = /[这那]/;
const SHAPES = {
  palm: { prep: [0.16, -0.26, 0.05], hit: [0.27, -0.17, 0.12], shape: 'open' }, // 摊手
  chop: { prep: [0.22, -0.07, 0.03], hit: [0.27, -0.21, 0.03], shape: 'flat' }, // 一下一下地劈
  point: { prep: [0.18, -0.2, 0.02], hit: [0.32, -0.09, 0.03], shape: 'point' },
  self: { prep: [0.17, -0.2, -0.05], hit: [0.15, -0.08, -0.13], shape: 'open' }, // 手按胸口
  you: { prep: [0.18, -0.22, 0.02], hit: [0.33, -0.13, 0.04], shape: 'flat' },
  neg: { prep: [0.24, -0.16, -0.12], hit: [0.23, -0.18, 0.2], shape: 'flat' }, // 横着一抹：没有的事
  big: { prep: [0.2, -0.2, 0.0], hit: [0.15, -0.09, 0.28], shape: 'open', both: true },
  count: { prep: [0.18, -0.16, 0.02], hit: [0.2, 0.05, 0.05], shape: 'point' }, // 竖起一根手指
};
const POLE = [-0.3, -0.7, 0.6];
function lexical(text) { for (const [re, g] of [[NEG, 'neg'], [SELF, 'self'], [YOU, 'you'], [NUM, 'count'], [THIS, 'point'], [BIG, 'big']]) { const i = text.search(re); if (i >= 0) return { g, i }; } return null; }

export function speechGestures(C) {
  let n = 0; const lastType = {};
  for (const s of C.says) {
    const a = C.actors[s.who], ps = a.persona; if (s.aside || s.still || s.tone === 'whisper' || a.tr.robot.at(s.t0) > 0.3) continue;
    const strokes = []; let lastT = -9; let syl0 = 0;
    s.plan.phrases.forEach((ph, i) => {
      const syls = s.plan.syl.filter((y) => y.t >= ph.t0 - 1e-6 && y.t < ph.t1 - 1e-6); const base = syl0; syl0 += syls.length; if (!syls.length) return;
      const lx = lexical(ph.text); const h = hash(s.t0 * 5.7 + i * 2.3 + strSeed(s.who) * 9);
      const stressHere = s.stressT != null && s.stressT >= ph.t0 && s.stressT <= ph.t1;
      if (h > ps.talk + (lx ? 0.2 : 0) && !stressHere) return;
      let type = lx && h < 0.8 ? lx.g : ps.style[Math.floor(hash(h * 91 + base) * ps.style.length)];
      if (type === lastType[s.who]) type = ps.style.find((x) => x !== type) || type; // 不连着做同一个手势
      const at = stressHere ? s.stressT : lx && type === lx.g ? (syls[Math.min(lx.i, syls.length - 1)] || syls[0]).t : syls[Math.min(1, syls.length - 1)].t;
      const t = s.t0 + at; if (t - lastT < 0.75) return; lastT = t; lastType[s.who] = type; strokes.push({ t, type, end: s.t0 + ph.t1, k: (stressHere ? 1.15 : 1) * ps.amp * ({ soft: 0.7, loud: 1.15, shout: 1.25 }[s.tone] || 1) });
    });
    if (!strokes.length) continue;
    const w0 = strokes[0].t - 0.42, w1 = Math.max(...strokes.map((x) => x.end)) + 0.75;
    const near = wrapPi(a.tr.face.at(s.t0)) >= 0 ? 'R' : 'L'; const free = [near, near === 'L' ? 'R' : 'L'].filter((x) => handFree(C, a, x, w0, w1)); if (!free.length) continue;
    const fold = a.tr.sit.at(s.t0) > 0.5 ? 0.8 : 1;
    strokes.forEach((q, i) => {
      const G = SHAPES[q.type]; const sides = G.both ? free : [free[0]]; const next = strokes[i + 1]; const prev = strokes[i - 1]; const kk = clamp(q.k * fold, 0.5, 1.3);
      const L = (v) => ({ loc: [v[0] * lerpK(kk), v[1] < 0 ? v[1] - (1 - kk) * 0.08 : v[1] * kk, v[2] * kk], pole: POLE });
      for (const sd of sides) {
        a.hand(sd, q.t - 0.36, 0.24, L(G.prep)); a.hand(sd, q.t - 0.11, 0.17, L(G.hit), { ease: 'out' }); a.shape(sd, q.t - 0.2, G.shape); // 预备 → 落点略早于重音（真人的手总是比字先到一点）
        const hold = Math.min(q.end + 0.12, next ? next.t - 0.4 : 1e9);
        if (!next || next.t - q.end > 0.9 || G.both) { a.hand(sd, Math.max(hold, q.t + 0.14), 0.5, 'hang'); a.shape(sd, Math.max(hold, q.t + 0.14) + 0.2, 'relaxed'); }
      }
      if (!prev) for (const sd of sides) a.tr['grip' + sd].to(w0, w0 + 0.2, 0.3);
      a.pulse('twist', q.t - 0.25, q.t + 0.05, q.t + 0.8, 0.07 * kk * (sides.length > 1 ? 0 : sides[0] === 'R' ? 1 : -1), 0); a.pulse('lean', q.t - 0.15, q.t + 0.05, q.t + 0.6, 0.03 * kk, 0);
      if (q.type === 'neg') { a.pulse('headYaw', q.t - 0.1, q.t + 0.08, q.t + 0.26, 0.13, -0.1); a.key('headYaw', q.t + 0.27, q.t + 0.5, 0); }
      n++;
    });
  }
  C.actingStats.gestures = n;
}
const lerpK = (k) => 0.75 + 0.25 * k;

export function gazeAversion(C) {
  let n = 0;
  for (const s of C.says) {
    const a = C.actors[s.who]; if (s.aside || s.punch || !s.to || s.t1 - s.t0 < 1.7 || a.tr.robot.at(s.t0) > 0.3) continue; if (hash(s.t0 * 3.3) < 0.3) continue;
    const k = keyAt(a.tr.gazeE, s.t0 + 0.05); if (k.v == null || a.tr.gazeE.keys.some((q) => q.t0 > s.t0 + 0.06 && q.t0 < s.t0 + 0.9)) continue;
    const sd = hash(s.t0 * 1.9) > 0.5 ? 1 : -1; const off = (t) => { const h = a.approxHead(t); return [h[0] + sd * 1.1, h[1] + (sd > 0 ? 0.5 : -0.4), h[2] + 1.6]; };
    a.tr.gazeE.to(s.t0 + 0.06, s.t0 + 0.18, off, 'out'); a.tr.gazeE.to(s.t0 + 0.55, s.t0 + 0.69, k.v, 'out'); a.blinks.push(s.t0 + 0.56); n++;
  }
  C.actingStats.aversions = n;
}

// 强颜欢笑：真实情绪在换脸之前一闪（约 1/5 秒），之后隔几秒漏一次
export function microLeaks(C, dur) {
  let n = 0;
  for (const m of C.masks) {
    const a = C.actors[m.id]; const next = C.emoLog[m.id].filter((k) => k.t > m.t + 0.05).map((k) => k.t).sort((x, y) => x - y)[0] ?? dur;
    const S = m.shown, H = emoMix(m.hide); const d = {}; for (const c of ['brow', 'browL', 'browAng', 'wide', 'squint', 'smile', 'mouthW', 'mouthSkew', 'open', 'shrug', 'lid']) d[c] = ((H[c] || 0) - (S[c] || 0)) * 0.8;
    a.fxPulse(m.t, d, 0.06, 0.24, 0.22); n++;
    for (let t = m.t + 1.9; t < Math.min(next - 0.6, m.t + 14); t += 2.6 + hash(t) * 1.6) { if (C.says.some((s) => s.who === m.id && s.t0 < t + 0.5 && s.t1 > t - 0.1)) continue; a.fxPulse(t, d, 0.05, 0.12, 0.16); n++; }
    if (m.sweat !== false) { a.tr.sweat.to(m.t + 0.3, m.t + 1.2, 1); a.tr.sweat.to(next, next + 0.8, 0); }
  }
  C.actingStats.leaks = n;
}

export function punchReactions(C) {
  for (const p of C.punches) for (const id in C.actors) {
    const a = C.actors[id]; if (C.sleeps && C.sleeps.some((s) => s.who === id && p.t >= s.t0 && p.t < s.t1)) continue; if (a.tr.on.at(p.t) < 0.5 || Math.abs(a.path.at(p.t).x) > 4) continue;
    if (id === p.who) { a.tr.energy.to(p.t + 0.05, p.t + 0.15, 0.15); a.tr.energy.to(p.t + p.hold, p.t + p.hold + 0.4, 1); continue; } // 抖完包袱的人自己绷住
    const r = a.persona.react, t = p.t + r; const k = p.k / 2; if (a.tr.robot.at(t) > 0.5) continue;
    a.fxPulse(t, { brow: 0.55 * k, wide: 0.35 * k, browL: 0.3 * k * (hash(p.t + r) > 0.5 ? 1 : -1) }, 0.1, 0.35 + 0.2 * k, 0.4); a.blinks.push(t + 0.55, t + 0.8);
    a.pulse('lean', t, t + 0.16, t + 0.9, -0.035 * k, 0); a.pulse('headPitch', t, t + 0.14, t + 0.7, -0.05 * k, 0);
  }
}

// 闲下来时的个人小习惯
export function habits(C, dur, G) {
  let n = 0;
  for (const id in C.actors) {
    const a = C.actors[id], list = a.persona.habits; if (!list.length) continue; let last = -9, i = Math.floor(strSeed(id) * 7); const acts = C.acts[id];
    for (let t = 2.5 + strSeed(id) * 2; t < dur - 3; t += 0.6) {
      if (t - last < 9 + hash(t) * 4) continue; const t1 = t + 2.3;
      if (a.path.at(t).moving || a.path.segs.some((s) => s.t0 < t1 && s.t1 > t - 0.4) || a.tr.sit.at(t) > 0.5 || a.tr.crouchDy.at(t) < -0.02) continue;
      if (acts.some((k) => k.act !== 'look' && k.act !== 'feel' && k.t0 < t1 && k.t1 > t - 0.3)) continue;
      if (C.stills.some((s) => s.t0 < t1 && s.t1 > t) || C.punches.some((p) => p.t < t1 && p.t + p.hold > t)) continue;
      if (C.acting >= 3 && (C.stills.some((s) => t1 > s.t0 && t < s.t1 + 4.5) || C.says.some((s) => s.still && !s.patter && t1 > s.t0 && t < s.t1 + 3))) continue; // 动情、定格的时候不做小动作
      if (Math.abs(a.path.at(t).x) > 3.4 || !handFree(C, a, 'L', t, t1) || !handFree(C, a, 'R', t, t1)) continue;
      const st = { hold: { L: null, R: null }, rest: { L: 'hang', R: 'hang' }, shapeRest: { L: 'relaxed', R: 'relaxed' }, busy: {} };
      G[list[i++ % list.length]](C, a, st, t, {}, a.persona.amp); last = t; n++;
    }
  }
  C.actingStats.habits = n;
}
