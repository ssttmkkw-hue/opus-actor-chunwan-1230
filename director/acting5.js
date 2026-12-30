// 表演层 5（acting ≥ 5）：不靠台词也能演。
//   mime        哑剧：比划一个词（锅、糊了、开车、明天……），嘴里夸张地做口型但不出声；头顶气泡 = 他想说的
//   guess       看的人猜成了什么：头顶气泡 = 他以为的（两个气泡不一样，就是包袱）
//   sleep/peep  睡着（一呼一吸、打鼾、脖子慢慢歪）/ 装睡时睁开一只眼 / 醒来
//   fumble      手滑：东西在两手之间颠几下，落地之前捞住；身子跟着越蹲越低，然后全身定住
//   spread      传染：哈欠、笑从一个人传到下一个人
//   photo       照相：闪光、全体定格、照片单独亮出来（照片 = 那一刻的真实姿态，不是另画的）
//   suck_belly / smile_hold  憋着的身体：吸肚子憋红了脸、笑久了嘴角发僵抽动
import { HAND } from '../engine/actor.js';
import { PROPS } from '../engine/props.js';
import { clamp, hash, strSeed } from '../engine/math.js';
import { speechPlan, restore, setRest } from './clips.js';
import { articulate } from './acting3.js';
import { handFree } from './acting.js';

const P1 = [-0.3, -0.6, 0.8], P2 = [-0.4, -0.3, 0.9];
const both = (a, t, d, loc, pole = P1, e = 'inOut') => { for (const s of ['L', 'R']) a.hand(s, t, d, { loc, pole }, { ease: e }); };
const shape = (a, t, v) => { for (const s of ['L', 'R']) a.shape(s, t, v); };

const Z5 = (o = {}) => ({ blush: 0, mouthW: 0, open: 0, brow: 0, wide: 0, sweat: 0, smile: 0, teeth: 0, squint: 0, mouthSkew: 0, browAng: 0, ...o });

// ---------- 哑剧词汇：每个词 (a, t, k) → 结束时间。双手都得空着；收手由 mime 统一处理 ----------
export const MIME = {
  pot(a, t, k) { shape(a, t, 'open'); both(a, t, 0.32, [0.27, 0.06, -0.1]); both(a, t + 0.34, 0.34, [0.25, -0.1, 0.2 * k]); both(a, t + 0.68, 0.34, [0.27, -0.27, -0.08]); return t + 1.1; }, // 两手画一个大圆
  stir(a, t) { a.hand('L', t, 0.3, { loc: [0.24, -0.26, 0.02], pole: P2 }); a.shape('R', t, 'fist'); a.hand('R', t, 0.3, { loc: [0.28, -0.08, -0.1], pole: P2 }); for (let i = 0; i < 6; i++) a.hand('R', t + 0.32 + i * 0.16, 0.17, { loc: [0.26 + 0.05 * Math.cos(i * 1.57), -0.09, -0.08 + 0.09 * Math.sin(i * 1.57)], pole: P2 }); return t + 1.35; },
  smoke(a, t, k) { shape(a, t, 'open'); both(a, t, 0.28, [0.26, -0.24, -0.04]); for (let i = 0; i < 5; i++) for (const s of ['L', 'R']) a.hand(s, t + 0.28 + i * 0.2, 0.21, { loc: [0.22, -0.2 + 0.13 * (i + 1) * k, 0.03 + (i % 2 ? 0.09 : -0.05) + i * 0.02], pole: P1 }, { ease: 'linear' }); a.pulse('headPitch', t + 0.3, t + 1.1, t + 1.9, -0.14, 0); return t + 1.45; }, // 烟往上冒
  stink(a, t) { a.hand('L', t, 0.25, { loc: [0.18, 0.1, -0.12], pole: P1 }); a.shape('L', t, 'fist'); a.shape('R', t, 'flat'); a.hand('R', t, 0.25, { loc: [0.24, 0.1, 0.12], pole: P1 }); for (let i = 0; i < 6; i++) a.hand('R', t + 0.27 + i * 0.13, 0.13, { loc: [0.25, 0.1, i % 2 ? 0.14 : -0.04], pole: P1 }); a.fxPulseB(t, { squint: 0.7, smile: -0.7, browAng: -0.5, pucker: 0.4 }, 0.15, 0.9, 0.3); return t + 1.2; }, // 捏鼻子扇风
  belly(a, t, k) { shape(a, t, 'open'); both(a, t, 0.3, [0.24, -0.16, -0.06], P2); both(a, t + 0.32, 0.36, [0.4 * k, -0.24, -0.02], P2); both(a, t + 0.7, 0.32, [0.26, -0.34, -0.06], P2); a.pulse('lean', t + 0.2, t + 0.6, t + 1.3, -0.14, 0); return t + 1.15; },
  drive(a, t) { shape(a, t, 'fist'); both(a, t, 0.3, [0.3, -0.08, 0.02], P2); for (let i = 0; i < 4; i++) { const u = i % 2 ? 1 : -1; a.hand('L', t + 0.32 + i * 0.26, 0.26, { loc: [0.3, -0.08 + 0.09 * u, 0.02], pole: P2 }); a.hand('R', t + 0.32 + i * 0.26, 0.26, { loc: [0.3, -0.08 - 0.09 * u, 0.02], pole: P2 }); a.pulse('side', t + 0.3 + i * 0.26, t + 0.44 + i * 0.26, t + 0.62 + i * 0.26, 0.05 * u, 0); } return t + 1.45; }, // 打方向盘
  sun(a, t) { shape(a, t, 'open'); both(a, t, 0.3, [0.24, -0.2, -0.1]); both(a, t + 0.32, 0.4, [0.14, 0.36, -0.06], [-0.3, -0.3, 0.9]); both(a, t + 0.76, 0.42, [0.1, 0.12, 0.34], [-0.3, -0.5, 0.8]); a.pulse('headPitch', t + 0.3, t + 0.8, t + 1.4, -0.13, 0); return t + 1.3; }, // 太阳升起来：明天
  sleep(a, t) { shape(a, t, 'flat'); a.hand('R', t, 0.35, { loc: [0.13, 0.08, -0.02], pole: P1 }); a.hand('L', t, 0.35, { loc: [0.15, 0.06, -0.24], pole: P1 }); a.key('headRoll', t + 0.1, t + 0.45, 0.22); a.fxPulseB(t + 0.2, { lid: 1, smile: 0.2 }, 0.15, 0.65, 0.2); a.key('headRoll', t + 1.1, t + 1.4, 0); return t + 1.2; },
  wrist(a, t) { a.hand('L', t, 0.3, { loc: [0.24, -0.1, -0.1], pole: P2 }); a.shape('L', t, 'fist'); a.hand('R', t, 0.28, { loc: [0.29, 0.0, -0.1], pole: P1 }); a.shape('R', t, 'point'); for (let i = 0; i < 3; i++) { a.hand('R', t + 0.32 + i * 0.22, 0.09, { loc: [0.27, -0.07, -0.13], pole: P1 }, { ease: 'in' }); a.hand('R', t + 0.42 + i * 0.22, 0.11, { loc: [0.29, 0.0, -0.1], pole: P1 }); } return t + 1.1; }, // 点手腕：几点
  zip(a, t) { a.shape('R', t, 'fist'); a.hand('R', t, 0.3, { loc: [0.19, 0.08, 0.02], pole: P1 }); a.hand('R', t + 0.34, 0.45, { loc: [0.19, 0.08, -0.22], pole: P1 }); a.fxPulseB(t + 0.35, { mouthW: 0.5, open: -0.5, brow: 0.4 }, 0.3, 0.6, 0.2); return t + 1.0; }, // 嘴上拉拉链
  wash(a, t) { shape(a, t, 'open'); both(a, t, 0.3, [0.27, -0.2, -0.08], P2); for (let i = 0; i < 6; i++) a.hand('R', t + 0.32 + i * 0.14, 0.15, { loc: [0.29, -0.18 + 0.05 * Math.sin(i * 1.57), -0.07 + 0.06 * Math.cos(i * 1.57)], pole: P2 }); a.hand('L', t + 0.32, 0.2, { loc: [0.26, -0.24, -0.1], pole: P2 }); return t + 1.25; }, // 刷碗
  phone(a, t) { a.shape('R', t, 'fist'); a.hand('R', t, 0.3, { loc: [0.1, 0.12, 0.02], pole: P1 }); a.pulse('headRoll', t, t + 0.3, t + 1.1, 0.12, 0); for (let i = 0; i < 2; i++) a.pulse('headPitch', t + 0.4 + i * 0.3, t + 0.5 + i * 0.3, t + 0.68 + i * 0.3, 0.12, 0); return t + 1.05; },
  no(a, t) { shape(a, t, 'flat'); for (const [s, h] of [['L', 0], ['R', 0.03]]) { a.hand(s, t, 0.32, { loc: [0.3, 0.02 + h, -0.2], pole: P1 }, { ease: 'back' }); a.hand(s, t + 0.62, 0.2, { loc: [0.29, -0.04, 0.2], pole: P1 }, { ease: 'out' }); } a.key('headYaw', t + 0.1, t + 0.28, 0.18); a.key('headYaw', t + 0.3, t + 0.5, -0.18); a.key('headYaw', t + 0.52, t + 0.72, 0); return t + 0.95; }, // 两臂打叉，再一抹
  three(a, t) { a.shape('R', t, 'open'); a.hand('R', t, 0.3, { loc: [0.27, 0.1, 0.06], pole: P1 }, { ease: 'back' }); for (let i = 0; i < 3; i++) { a.hand('R', t + 0.4 + i * 0.24, 0.1, { loc: [0.31, 0.06, 0.06], pole: P1 }); a.hand('R', t + 0.51 + i * 0.24, 0.12, { loc: [0.27, 0.11, 0.06], pole: P1 }); } return t + 1.25; },
  me(a, t) { a.shape('R', t, 'point'); a.hand('R', t, 0.26, { loc: [0.15, -0.07, -0.12], pole: P1 }, { ease: 'out' }); return t + 0.65; },
  home(a, t) { shape(a, t, 'flat'); both(a, t, 0.32, [0.24, 0.3, -0.13], P1); both(a, t + 0.36, 0.3, [0.24, 0.12, 0.14], P1); both(a, t + 0.68, 0.3, [0.25, -0.18, 0.14], P1); return t + 1.05; }, // 屋顶、两面墙
};
export const ICONS = ['pot', 'burnt', 'moon', 'belly', 'stink', 'car', 'sun', 'clock', 'dish', 'zzz', 'home', 'heart', 'dumpling', 'door', '?', '!', '…'];

const freeHands = (C, a, st) => !st.hold.L && !st.hold.R;
function bubble(C, who, t, dur, icon, kind) { if (icon == null) return; for (const b of C.bubbles) if (b.who === who && b.t1 > t && b.t0 < t) b.t1 = t; C.bubbles.push({ who, t0: t, t1: t + dur, icon: [].concat(icon), kind }); }

export const CLIPS5 = {
  mouth: { chan: 'voice', block: true, fn(C, a, st, t, p) { return CLIPS5.mime.fn(C, a, st, t, { ...p, lips: p.text ?? p.lips, icon: null }); } }, // 只做口型不出声
  mime: { chan: 'hands', block: true, fn(C, a, st, t, p) {
    const words = [].concat(p.word ?? p.words ?? []); const bad = words.filter((w) => !MIME[w]); if (bad.length || (!words.length && !p.lips)) { C.warn(`mime 的 word "${bad}" 不存在，可用：${Object.keys(MIME).join(', ')}（${a.id}）`); return t; }
    if (words.length && !freeHands(C, a, st)) { C.warn(`${a.id} 手里有东西，没法比划`); return t; }
    const k = clamp(p.amount ?? 1, 0.6, 1.3), to = C.actors[p.to]; if (to) { const tg = C.target(p.to, a, t); a.gazeAt(t - 0.05, tg, { headW: 0.8 }); st.attn = p.to; st.attnFn = tg; C.markLook(a.id, t, t + 1.5); C.turnIfNeeded(a, st, t, tg, false); }
    let x = t + 0.12; const marks = []; for (const w of words) { marks.push(x); x = MIME[w](a, x, k) + 0.1; }
    // 不出声的口型：慢、夸张；字幕写成（口型：……）
    if (p.lips) { const pl = speechPlan(p.lips, 0.8); const s0 = t + 0.2; articulate(a, s0, pl, 1.45); for (const y of pl.syl) a.fxPulseB(s0 + y.t, { brow: 0.55, wide: 0.3 }, 0.08, 0.06, 0.12); x = Math.max(x, s0 + pl.dur + 0.1); C.subs.push({ t0: s0 - 0.05, t1: Math.max(x, s0 + pl.dur + 0.5), text: `（口型：${p.lips}）`, who: a.id, color: '#cfd8ea' }); }
    a.pulse('lean', t, t + 0.3, x + 0.4, 0.06, 0); if (p.icon !== null) bubble(C, a.id, t + 0.1, x - t + (p.hold ?? 0.5), p.icon ?? p.means, 'say');
    if (!words.length) return x; // 只动嘴
    for (const s of ['L', 'R']) restore(a, st, s, x + (p.hold ?? 0.15), 0.5); C.mimes.push({ who: a.id, to: p.to, t0: t, t1: x, words }); return x + (p.hold ?? 0.15); } },

  guess: { chan: 'emo', block: true, fn(C, a, st, t, p) { // 恍然大悟（其实猜错了）/ 一头雾水
    const d = p.hold ?? 1.6, r = a.persona.react; if (p.icon == null) { C.warn(`guess 缺少 icon（${a.id}）`); return t; } bubble(C, a.id, t + r, d, p.icon, 'think'); const lost = [].concat(p.icon)[0] === '?';
    a.fxPulse(t, { squint: 0.35, browL: 0.4, brow: -0.15, mouthSkew: 0.4 }, 0.12, r, 0.08); // 先眯眼琢磨
    if (lost) { a.pulse('headRoll', t + r, t + r + 0.3, t + r + d, 0.16, 0); a.fxPulseB(t + r, { browL: 0.7, mouthSkew: 0.6, squint: 0.2 }, 0.15, d - 0.3, 0.3); }
    else { a.fxPulseB(t + r, { brow: 0.75, wide: 0.55, smile: 0.35, open: 0.2 }, 0.08, 0.5, 0.4); a.pulse('headPitch', t + r, t + r + 0.1, t + r + 0.35, -0.12, 0); a.pulse('headPitch', t + r + 0.4, t + r + 0.55, t + r + 0.85, 0.14, 0); a.pulse('y', t + r, t + r + 0.09, t + r + 0.2, st.sit ? 0 : 0.02, 0); }
    C.guesses.push({ who: a.id, t0: t, t1: t + r + d }); return t + r + d * 0.75; } },

  sleep: { chan: 'gaze', block: true, fn(C, a, st, t, p) { // 睡着：眼皮先掉两次，脖子一点一点歪下去
    if (st.asleep) { const s = st.asleep; if (p.snore != null) s.snore.push({ t, on: !!p.snore }); return t + 0.1; } const d = p.dur ?? 1.4, sd = p.side === 'left' ? -1 : 1; const L = a.tr.sleep;
    if (d > 0.5) { L.to(t, t + d * 0.25, 0.7); L.to(t + d * 0.3, t + d * 0.4, 0.2, 'out'); } L.to(t + d * 0.5, t + d, 1); a.gazeAt(t, null, { headW: 0.2 }); a.key('headPitch', t + d * 0.4, t + d, 0.2); a.key('headRoll', t + d * 0.5, t + d * 1.2, 0.17 * sd); a.key('bend', t + d * 0.4, t + d * 1.1, 0.09);
    st.attnFn = null; st.asleep = { who: a.id, t0: t + d * 0.6, t1: Infinity, snore: [{ t: t + d, on: p.snore !== false }], sd }; C.sleeps.push(st.asleep); C.looks[a.id].push(st.asleep); return t + d; } },
  wake: { chan: 'gaze', block: true, fn(C, a, st, t, p) { // manner: quick 一下睁开 / 默认慢慢醒
    const s = st.asleep; if (!s) return t; const q = p.manner === 'quick', d = q ? 0.18 : 0.9; s.t1 = t; st.asleep = null; if (q) a.tr.sleep.to(t, t + d, 0, 'out'); else { a.tr.sleep.to(t, t + 0.3, 0.5); a.tr.sleep.to(t + 0.4, t + 0.5, 0.8); a.tr.sleep.to(t + 0.6, t + d, 0); } a.key('headPitch', t, t + d * 1.2, 0); a.key('headRoll', t, t + d * 1.2, 0); a.key('bend', t, t + d * 1.4, 0); return t + d; } },
  peep: { chan: 'gaze', block: true, fn(C, a, st, t, p) { // 装睡的人睁开一只眼偷看；鼾声停住，看完赶紧合上
    const h = p.hold ?? 1.1, s = p.side === 'left' ? 'L' : 'R'; a.tr['peep' + s].to(t, t + 0.35, 1); a.tr['peep' + s].to(t + 0.35 + h, t + 0.47 + h, 0, 'out'); const tg = p.at != null ? C.target(p.at, a, t) : null; if (tg) { a.tr.gazeE.to(t - 0.05, t, tg); a.tr.gazeE.to(t + 0.6 + h, t + 0.7 + h, null); } a.fxPulseB(t + 0.1, { ['brow' + s]: 0.7, smile: 0.2 }, 0.2, h, 0.15);
    if (st.asleep) { st.asleep.snore.push({ t: t - 0.2, on: false }); if (p.snore !== false) st.asleep.snore.push({ t: t + h + 0.9, on: true }); } C.peeps.push({ who: a.id, t0: t, t1: t + 0.5 + h }); return t + 0.6 + h; } },

  bring: { chan: 'hands', block: false, fn(C, a, st, t, p) { // 在侧幕里就把东西拿好，下一次 enter 端着上场
    const inst = C.props[p.prop], D = PROPS[inst.type]; if (!st.off || !(C.propLoc[p.prop] || {}).backstage) { C.warn(`bring 只能用在下场的人和 backstage 的道具上（${a.id} / ${p.prop}）`); return t; } if (p.leave) for (const h of ['L', 'R']) if (st.hold[h] === p.leave) { C.props[p.leave].tr.set(t, { kind: 'none' }); C.propLoc[p.leave] = { backstage: true }; st.hold[h] = null; setRest(st, h, 'hang', 'relaxed'); } /* 上一趟端走的东西留在后台 */ const s = st.hold.R ? 'L' : 'R', goal = D.twoHands ? 'tray' : 'hold'; inst.tr.set(t, { kind: 'hand', actor: a.id, side: s }); st.hold[s] = p.prop; C.propLoc[p.prop] = { hand: [a.id, s] };
    for (const h of D.twoHands ? ['L', 'R'] : [s]) { a.tr['hand' + h].set(t, HAND[goal]); a.tr['grip' + h].set(t, 0.9); setRest(st, h, goal); } return t; } },
  fumble: { chan: 'hands', block: true, fn(C, a, st, t, p) { // 手滑：颠 times 下，最后一下快到地上才捞住
    const s = C.handHolding(a.id, p.prop), o = s === 'L' ? 'R' : 'L'; if (!s) { C.warn(`${a.id} 手里没有 ${p.prop}，没法手滑`); return t; } const inst = C.props[p.prop], n = p.times ?? 3, me = a.path.posEnd(), f = a.tr.face.last().v, F = [Math.sin(f), Math.cos(f)], R = [-Math.cos(f), Math.sin(f)], b = a.body.scale;
    const at = (u, y, fw = 0.3) => [me[0] + F[0] * fw * b + R[0] * u * b, y * b, me[1] + F[1] * fw * b + R[1] * u * b]; const y0 = 0.62; let x = t, side = s === 'R' ? 1 : -1; a.shape('L', t, 'open'); a.shape('R', t, 'open');
    const under = (h, tt, d, w, e) => a.hand(h, tt, d, { world: [w[0], w[1] - 0.03, w[2]], pole: P2 }, { ease: e || 'out', grip: 0.2 }); a.fxPulse(t, { wide: 1, brow: 1, open: 0.45, mouthW: -0.3 }, 0.08, n * 0.46 + 0.5, 0.4);
    for (let i = 0; i < n; i++) { const up = 0.2 - i * 0.02, y = y0 - i * 0.06; const top = at(side * 0.03, y + up), low = at(-side * (0.1 + 0.03 * i), y); inst.toWorld(x, 0.2, top, side * 0.7, 'out'); inst.toWorld(x + 0.2, 0.22, low, -side * 0.5, 'in'); const h = side > 0 ? 'L' : 'R'; under(h, x + 0.1, 0.3, low); under(h === 'L' ? 'R' : 'L', x + 0.06, 0.3, at(side * 0.2, y + 0.12)); C.sfx(x + 0.42, 'tap', { who: a.id, k: 0.7 + 0.2 * i }); a.pulse('side', x + 0.05, x + 0.3, x + 0.6, 0.07 * side, 0); a.pulse('hipSide', x + 0.05, x + 0.3, x + 0.6, -0.03 * side, 0); a.gazeAt(x, (tt) => inst.at(tt).p, { headW: 0.8, headDur: 0.2, blink: false }); side = -side; x += 0.42; }
    // 最后一下：直往地上掉，整个人跟着蹲下去，离地一拃捞住
    const low = p.fail ? 0.06 : 0.2, end = at(0.02, low, 0.36); inst.toWorld(x, 0.16, at(0, y0 + 0.02, 0.36), 0.2, 'out'); inst.toWorld(x + 0.16, 0.3, end, 0, 'in'); a.key('crouchDy', x + 0.02, x + 0.44, -0.2 * b, 'out'); a.key('lean', x + 0.02, x + 0.44, 0.6, 'out'); a.key('headPitch', x, x + 0.4, -0.1); under('L', x + 0.1, 0.34, at(-0.09, low, 0.34)); under('R', x + 0.1, 0.34, at(0.11, low, 0.34));
    const tc = x + 0.46, hold = p.hold ?? 1.2; if (p.fail) { C.sfx(tc, 'clang', { who: a.id }); C.shakes.push({ t: tc, k: 0.6 }); } else C.sfx(tc, 'cloth', { who: a.id });
    a.tr.energy.to(tc + 0.05, tc + 0.12, 0); a.tr.energy.to(tc + hold, tc + hold + 0.4, 1); C.markLook(a.id, t, tc + hold); // 捞住之后：一动不敢动，只有眼珠转过去看睡觉的人
    if (p.check) { const g = C.target(p.check, a, tc); if (g !== undefined) { a.tr.gazeE.to(tc + 0.35, tc + 0.5, g, 'out'); a.tr.gazeH.to(tc + 0.7, tc + 1.0, g); st.attnFn = g; st.attn = p.check; } }
    inst.toHand(tc, 0.12, a.id, s); const y = tc + hold; a.key('crouchDy', y, y + 0.9, 0); a.key('lean', y, y + 0.9, 0); a.key('headPitch', y, y + 0.7, 0); a.hand(s, y, 0.8, 'hold', { grip: 0.9 }); setRest(st, s, 'hold'); restore(a, st, o, y + 0.1, 0.8); C.propLoc[p.prop] = { hand: [a.id, s] }; C.fumbles.push({ who: a.id, t0: t, t1: tc }); return y + 0.7; } },

  spread: { chan: 'emo', block: true, fn(C, a, st, t, p) { // 传染：自己先来一下，然后离得近、反应快的人先中招
    const name = p.name || 'yawn', act = C.G[name]; if (!act) { C.warn(`spread 的 name "${name}" 不是手势`); return t; } let te = act(C, a, st, t, {}, 1), n = 0; const ids = [].concat(p.to ?? Object.keys(C.actors)).filter((id) => id !== a.id && C.actors[id] && !C.st[id].off).sort((q, r) => dist(C, a, q) - dist(C, a, r));
    for (const id of ids) { const b = C.actors[id], bs = C.st[id]; const x = t + 0.9 + n * 0.8 + b.persona.react; b.fxPulseB(x - 0.5, { mouthW: -0.4, brow: 0.4, open: -0.4, squint: 0.3 }, 0.2, 0.2, 0.1); if (bs.asleep) b.fxPulse(x, { open: 0.7, brow: 0.3 }, 0.4, 0.6, 0.5); else act(C, b, bs, x, {}, 0.9); C.acts[id].push({ t0: x, t1: x + 1.9, act: 'spread' }); C.timeline.push({ t0: +x.toFixed(3), t1: +(x + 1.9).toFixed(3), who: id, act: 'gesture', beat: -1, arg: name }); te = Math.max(te, x + 1.6); n++; } return te; } },
};
const dist = (C, a, id) => Math.hypot(C.actors[id].path.posEnd()[0] - a.path.posEnd()[0], C.actors[id].path.posEnd()[1] - a.path.posEnd()[1]);

// ---------- 憋着的身体（手势） ----------
export const G5 = {
  suck_belly(C, a, st, t, p, k) { // 吸肚子：越憋脸越红、身子发抖；hold 秒之后噗地一下全松了（keep: true 则等 belly_pop）
    const h = p.hold ?? 3; a.tr.belly.to(t, t + 0.5, 1 - 0.42 * k); a.key('shrugL', t, t + 0.5, 0.75); a.key('shrugR', t, t + 0.5, 0.75); a.key('lean', t, t + 0.5, -0.1); a.tr.strain.to(t, t + 0.4, Z5({ blush: 0.15, mouthW: -0.4, open: -0.4, brow: 0.35, wide: 0.15 })); a.tr.strain.to(t + 0.5, t + 0.5 + h, Z5({ blush: 1.5, mouthW: -0.75, open: -0.4, brow: 0.9, wide: 0.8, sweat: 1 }), 'linear'); C.sfx(t, 'breath', { who: a.id });
    let x = t + h * 0.45; const end = t + 0.5 + h; while (x < end) { a.pulse('side', x, x + 0.05, x + 0.1, 0.012 * (hash(x) > 0.5 ? 1 : -1), 0); x += 0.11; } st.belly = true; C.strains.push({ who: a.id, t0: t, t1: end }); if (p.keep) return t + 0.6; return G5.belly_pop(C, a, st, end, {}, 1); },
  belly_pop(C, a, st, t, p, k) { for (const s of C.strains) if (s.who === a.id && s.t1 > t && s.t0 < t) s.t1 = t + 0.5; const B = a.tr.belly; B.to(t, t + 0.09, 1.28, 'out'); B.to(t + 0.09, t + 0.24, 0.93); B.to(t + 0.24, t + 0.4, 1.09); B.to(t + 0.4, t + 0.6, 1); a.tr.strain.to(t, t + 0.12, Z5()); a.key('shrugL', t, t + 0.12, -0.4, 'out'); a.key('shrugR', t, t + 0.12, -0.4, 'out'); a.key('shrugL', t + 0.6, t + 1.1, 0); a.key('shrugR', t + 0.6, t + 1.1, 0); a.pulse('lean', t, t + 0.12, t + 0.8, 0.12, 0); a.key('lean', t + 0.8, t + 0.9, 0); a.fxPulse(t, { open: 0.95, pucker: 0.4, lid: 0.35, brow: 0.6 }, 0.07, 0.6, 0.4); a.puff(t + 0.05, 1.5); C.sfx(t, 'pop', { who: a.id }); st.belly = false; return t + 0.7; },
  smile_hold(C, a, st, t, p, k) { // 对着镜头笑，时间一长：嘴角发僵、一侧抽动、眼神发直
    C.strains.push({ who: a.id, t0: t, t1: t + (p.hold ?? 4), k: 0.6 }); const h = p.hold ?? 4, S = a.tr.strain, r = strSeed(a.id), z = (q) => Z5({ smile: 0.95, teeth: 0.8, squint: 0.35 - 0.4 * q, wide: 0.45 * q, browAng: 0.35 * q }); S.to(t + a.persona.react * 0.5, t + a.persona.react * 0.5 + 0.3, z(0)); S.to(t + 0.9, t + h, z(1), 'linear'); let x = t + 1.4 + r; while (x < t + h - 0.3) { const q = (x - t) / h; a.fxPulseB(x, { mouthSkew: (hash(x) > 0.5 ? 1 : -1) * 0.8 * q, smile: -0.35 * q, squint: 0.3 * q }, 0.05, 0.06, 0.08); x += 1.0 - 0.6 * q + 0.3 * hash(x * 3); } if (!p.keep) S.to(t + h, t + h + 0.5, Z5()); return t + 0.5; },
  smile_off(C, a, st, t) { a.tr.strain.to(t, t + 0.5, Z5()); return t + 0.4; },
};

// ---------- 编译之后：睡着的人的呼吸和鼾声 ----------
export function sleepPass(C, dur) {
  for (const s of C.sleeps) { const a = C.actors[s.who]; if (s.t1 === Infinity) s.t1 = dur + 9; const on = (t) => { let v = false; for (const k of s.snore.sort((p, q) => p.t - q.t)) if (k.t <= t) v = k.on; return v; }; s.puffs = [];
    for (let t = s.t0 + 0.6; t < Math.min(s.t1, dur) - 1; t += 3.3) { a.tr.pitchB.to(t, t + 1.3, -0.05); a.tr.pitchB.to(t + 1.4, t + 2.9, 0.03); a.tr.leanB.to(t, t + 1.3, -0.035); a.tr.leanB.to(t + 1.4, t + 2.9, 0.01); if (on(t) && !C.says.some((q) => q.who === s.who && q.t0 < t + 2.6 && q.t1 > t)) { a.fxPulseB(t + 0.9, { open: 0.2 }, 0.5, 0.2, 0.7); C.sfx(t + 0.2, 'snore', { who: s.who, dur: 2.2 }); s.puffs.push(t + 1.5); } } }
}
export const asleep = (C, id, t) => (C.sleeps || []).some((s) => s.who === id && t >= s.t0 && t < s.t1);

// ---------- 站着的暗线 ----------
// { who, do: ["tuck_hair", "check_watch", …] }：没他什么事的时候，轮流做这几件自己的小事。被搭话、包袱响、定格时不动
export function standThreads(C, T, t0, t1, who) {
  const a = C.actors[who]; let last = -99, i = 0, n = 0; const every = T.every ?? 8, need = 2.4;
  for (let t = t0 + 0.8 + strSeed(who) * 2; t < t1 - need && (T.max == null || i < T.max); t += 0.35) {
    if (t - last < every * (0.8 + 0.5 * hash(t + strSeed(who))) || a.path.segs.some((s) => s.t0 < t + need && s.t1 > t - 0.4) || a.tr.on.at(t) < 0.9 || asleep(C, who, t)) continue;
    if (!handFree(C, a, 'R', t - 0.3, t + need) || !handFree(C, a, 'L', t - 0.3, t + need) || C.acts[who].some((k) => !['look', 'feel'].includes(k.act) && k.t0 < t + need + 0.3 && k.t1 > t - 0.4)) continue;
    if (C.punches.some((p) => p.t - 0.4 < t + need && p.t + p.hold > t) || C.stills.some((s) => s.t0 < t + need && s.t1 > t - 0.5) || C.photos.some((p) => p.t < t + need + 1 && p.t > t - 3) || C.strains.some((s) => s.who === who && s.t0 < t + need && s.t1 > t - 0.5) || C.says.some((s) => (s.who === who || s.to === who || s.still) && s.t0 < t + need && s.t1 > t - 0.3)) continue;
    const st = { hold: { L: null, R: null }, rest: { L: 'hang', R: 'hang' }, shapeRest: { L: 'relaxed', R: 'relaxed' }, busy: {}, sit: C.st[who].sit, attnFn: undefined }; const name = T.do[i % T.do.length]; if (!C.G[name]) { C.warn(`threads 的 do "${name}" 不是手势`); return n; }
    const te = C.G[name](C, a, st, t, {}, a.persona.amp); C.acts[who].push({ t0: t, t1: te, act: 'thread' }); C.timeline.push({ t0: +t.toFixed(3), t1: +te.toFixed(3), who, act: 'thread', beat: -1, arg: name }); last = t; i++; n++; }
  return n;
}
