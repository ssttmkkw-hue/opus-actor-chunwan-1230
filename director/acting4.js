// 表演层 4（acting ≥ 4）：在表演层 3 之上。
//   replyGap4   接话之前停多久，看"这句话难不难说"：一口否认、愣一下反问、被问到痛处，三种停法不一样（剧本不用再写 wait）
//   threads     暗线：没台词的人有自己的事（偷吃、夹菜、抿酒），别人说正事的时候他在后面忙，一有人看过来就停
//   earListen   戴着耳机听提词：手扶耳朵、眼神放空、嘴里跟着默念，念出口时照本宣科
import { clamp, hash, strSeed } from '../engine/math.js';
import { replyGap, articulate } from './acting3.js';
import { handFree } from './acting.js';
import { TABLE_CLIPS } from './table.js';
import { standThreads } from './acting5.js';

export function replyGap4(C, a, x) {
  const p = C.says[C.says.length - 1], k = 1 / (C.tempo || 1), text = String(x.text || ''), n = [...text].filter((c) => /[㐀-鿿]/.test(c)).length; const count = (kind, v) => { const R = (C.actingStats.replies = C.actingStats.replies || {}); R[kind] = (R[kind] || 0) + 1; return v; };
  if (x.echo) return count('照念', 0.1); if (!p) return replyGap(a, x, C.tempo); const asked = /[？?]$/.test(p.text.trim());
  if (p.punch) return count('等笑过去', 0.1 * k);
  if (asked && (x.still || x.tone === 'hesitant' || (x.tone === 'soft' && n > 1))) return count('难开口', clamp((0.75 + 1.1 * a.persona.react) * k, 0.4, 1.4)); // 被问到痛处
  if (n <= 4 && /[？?]$/.test(text)) return count('愣一下反问', clamp((0.3 + 0.7 * a.persona.react) * k, 0.2, 0.75));
  if (asked && /^(不|没|别|哪|谁|怎么可能)/.test(text) && x.tone !== 'soft') return count('一口否认', 0.05);
  if (p.still) return count('让那句话落地', clamp(0.55 + 0.5 * a.persona.react, 0.5, 0.95));
  return count('平常', replyGap(a, x, C.tempo));
}

// ---------- 暗线 ----------
export function threads(C, beats, dur) {
  let n = 0; const at = (id, end) => { const b = beats.find((q) => q.id === id); return b ? (end ? b.t1 : b.t0) : null; };
  for (const T of C.script.threads || []) {
    const t0 = T.from ? at(T.from) : 0, t1 = T.to ? at(T.to, true) : dur; if (t0 == null || t1 == null) { C.warn(`threads 引用了不存在的一拍 "${T.from}" / "${T.to}"`); continue; }
    for (const who of [].concat(T.who)) { const a = C.actors[who]; if (!a) { C.warn(`threads 引用了不存在的演员 "${who}"`); continue; } if (Array.isArray(T.do)) { n += standThreads(C, T, t0, t1, who); continue; } let last = -99, i = 0; const every = T.every ?? 7, need = T.do === 'steal' ? 2.6 : 3.0;
      const st = () => ({ hold: { L: null, R: null }, rest: { L: 'hang', R: 'hang' }, shapeRest: { L: 'relaxed', R: 'relaxed' }, busy: {}, sit: true, seat: C.st[who].seat });
      for (let t = t0 + 0.8 + strSeed(who) * 1.5; t < t1 - need && (T.max == null || i < T.max); t += 0.35) {
        if (t - last < every * (0.8 + 0.5 * hash(t + strSeed(who)))) continue; const w1 = t + need;
        if (a.tr.sit.at(t) < 0.9 || a.tr.on.at(t) < 0.9 || !handFree(C, a, 'R', t - 0.3, w1) || !handFree(C, a, 'L', t - 0.3, w1)) continue;
        if (C.acts[who].some((k) => !['look', 'feel'].includes(k.act) && k.t0 < w1 + 0.4 && k.t1 > t - 0.4)) continue;
        if (C.punches.some((p) => p.t - 0.4 < w1 && p.t + p.hold > t)) continue; // 不抢包袱
        if (C.stills.some((s) => s.t0 < w1 && s.t1 > t - 0.5) || C.spins.some((s) => s.t0 < w1 && s.t1 > t - 0.2)) continue; // 全场定格、转盘在转：不动
        if (C.says.some((s) => (s.who === who || s.to === who) && s.t0 < w1 + 0.3 && s.t1 > t - 0.3)) continue; // 自己正被搭话
        if (T.do !== 'steal' && C.says.some((s) => s.still && s.t0 < w1 && s.t1 > t - 1)) continue; // 别人动情的时候不吃东西；小偷不管这个
        if (T.do === 'steal' && !C.says.some((s) => s.who !== who && s.t0 < t + 1.2 && s.t1 > t)) continue; // 只在大人说话、没人看他的时候下手
        const s = st(), nib = i % 3 === 2; let te; if (T.do === 'steal') te = TABLE_CLIPS.pick.fn(C, a, s, t, { from: T.at || 'fish', manner: 'sneak', bite: T.bite }); else if (nib) te = TABLE_CLIPS.toast.fn(C, a, s, t, { hold: -0.35 }); else te = TABLE_CLIPS.pick.fn(C, a, s, t, { from: T.at || 'near', manner: i % 2 ? 'slow' : 'normal' });
        if (T.do === 'steal') { const near = Object.keys(C.actors).filter((k) => k !== who && C.says.some((q) => q.who === k && q.t0 < te + 1.5 && q.t1 > te)); if (near.length) { a.tr.energy.to(te + 0.6, te + 0.7, 0.1); a.tr.energy.to(te + 1.3, te + 1.7, 1); } } // 嚼到一半，僵一下，确认没人看
        C.acts[who].push({ t0: t, t1: te, act: 'thread' }); C.timeline.push({ t0: +t.toFixed(3), t1: +te.toFixed(3), who, act: 'thread', beat: -1, arg: T.do }); last = t; i++; n++; } } }
  C.actingStats.threads = n;
}

// ---------- 耳机提词 ----------
const EAR = { loc: [0.05, 0.16, 0.03], pole: [-0.3, -0.4, 1] };
export function earListen(C) {
  let n = 0;
  for (const s of C.says) { if (!s.ear) continue; const b = C.actors[s.ear]; if (!b) continue; const r = 0.12, t = s.t0; const next = C.says.find((q) => q.who === s.ear && q.t0 >= s.t1 - 0.1 && q.t0 < s.t1 + 1.5 && q.echo);
    const k = b.tr.gazeE.keys.filter((q) => q.t0 <= t).pop(), end = next ? next.t0 - 0.05 : s.t1 + 0.25; const sd = hash(t * 1.3) > 0.5 ? 1 : -1; const far = (tt) => { const h = b.approxHead(tt); return [h[0] + sd * 1.3, h[1] + 0.55, h[2] + 2.6]; };
    b.tr.gazeE.to(t + r, t + r + 0.2, far, 'out'); if (k && end > t + r + 0.4) b.tr.gazeE.to(end, end + 0.14, k.v, 'out'); b.fxPulse(t + r, { brow: 0.3, browL: 0.25, smile: -0.15 }, 0.15, Math.max(0.2, end - t - r - 0.3), 0.25); C.looks[s.ear].push({ t0: t, t1: end, auto: true });
    const sides = ['L', 'R'].filter((h) => handFree(C, b, h, t - 0.05, end + 0.7)); const h = sides[0]; if (h) { b.hand(h, t, 0.28, EAR, { ease: 'out' }); b.shape(h, t + 0.1, 'point'); b.hand(h, end + 0.1, 0.5, 'hang'); b.shape(h, end + 0.3, 'relaxed'); }
    b.pulse('headRoll', t, t + 0.3, end + 0.5, 0.07 * (h === 'L' ? 1 : -1), 0);
    if (next && !C.says.some((q) => q.who === s.ear && q.t0 < s.t1 + 0.1 && q.t1 > s.t0)) { const plan = { ...s.plan, syl: s.plan.syl.filter((y) => s.t0 + y.t + y.d + 0.3 < next.t0 - 0.1) }; articulate(b, s.t0 + 0.24, plan, 0.34); n++; } } // 嘴里跟着默念，慢四分之一拍
  C.actingStats.murmurs = n;
}
