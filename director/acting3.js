// 表演层 3（acting ≥ 3）：在表演层 2 之上，让"身体、嘴、走位、剪辑"都跟着对白走。
//   articulate   真口型：按汉字读音开合（b/p/m 闭唇、f 咬唇、a 大开、u 撮圆），不再是随机开合
//   replyGap     接话的快慢：看人、看语气、看这一拍的 tempo；越短的话接得越快
//   interplay    身体对话：说的人往前送，被吼的人往后仰，轻声细语时两个人凑近
//   midThought   句子中间的"……"：眼睛先飘开、嘴停在半张，想好了再看回来
//   clearLine    夹在两个人中间的闲人自己退到后景，让出对话线
//   formation    队形：一字排开 / 围着一个人（剧本用 {"form": …}）
//   coverage     对白的剪辑：先给说话的人，再在重音之后切听的人；越说越紧
// 所有叠加都写在独立的附加轨（leanB / twistB / rollB / pitchB）上，不和剧本动作抢同一条轨。
import { clamp, lerp, hash, wrapPi } from '../engine/math.js';
import { VISEME_CHARS } from './visemes.js';

const sgn = (x) => (x < 0 ? -1 : 1);
const keyAt = (tr, t) => { const ks = tr.keys; let i = ks.length - 1; while (i > 0 && ks[i].t0 > t) i--; return ks[i]; };

// ---------- 真口型 ----------
const CH = new Map(); for (const k in VISEME_CHARS) for (const c of VISEME_CHARS[k]) CH.set(c, k);
export const visemeOf = (ch) => CH.get(ch) || 'e';
const V = { A: { open: 0.9, mouthW: 0.1, pucker: 0 }, E: { open: 0.45, mouthW: 0.15, pucker: 0 }, I: { open: 0.17, mouthW: 0.6, pucker: 0 }, U: { open: 0.24, mouthW: -0.9, pucker: 0.9 }, Y: { open: 0.17, mouthW: -0.7, pucker: 1 }, O: { open: 0.5, mouthW: -0.6, pucker: 0.65 }, N: { open: 0.2, mouthW: 0.05, pucker: 0 } };
const SEQ = { a: 'A', n: 'AN', w: 'UA', i: 'AI', o: 'AU', u: 'U', v: 'Y', x: 'YE', e: 'E', y: 'I', O: 'UO', N: 'ON', E: 'EI', W: 'UI', r: 'OU' };
export const CLOSED = { open: -0.6, mouthW: -0.05, pucker: 0 }, LIPTEETH = { open: 0.09, mouthW: 0.2, pucker: 0 };
const REST = { open: 0, mouthW: 0, pucker: 0 };
export function articulate(a, t, plan, amp = 1, stress = null) {
  const m = a.tr.mouth; const S = plan.syl;
  S.forEach((s, i) => {
    const code = visemeOf(s.ch), seq = SEQ[code[0]] || 'E', ini = code[1]; const x = t + s.t, nx = S[i + 1], linked = nx && nx.t - (s.t + s.d) < 0.03;
    const k = amp * (stress && s.t >= stress[0] - 1e-6 && s.t < stress[1] ? 1.2 : 0.94); const sh = (c) => ({ open: V[c].open * k, mouthW: V[c].mouthW * lerp(1, k, 0.4), pucker: V[c].pucker });
    let v0 = x; if (ini === 'b') { m.to(x - 0.055, x - 0.012, CLOSED, 'out'); v0 = x + 0.018; } else if (ini === 'f') { m.to(x - 0.05, x - 0.01, LIPTEETH, 'out'); v0 = x + 0.03; } // 双唇音：字头那一下嘴唇必须真的闭上
    m.to(v0, x + s.d * 0.4, sh(seq[0]), 'out'); if (seq[1]) m.to(x + s.d * 0.46, x + s.d * 0.82, sh(seq[1]), 'inOut');
    const e = sh(seq[1] || seq[0]); if (linked && visemeOf(nx.ch)[1]) return; /* 下一个字要闭唇/咬唇：留给它自己的字头键，不然会被这里盖掉 */ if (linked) m.to(x + s.d * 0.84, x + s.d, { open: e.open * 0.6, mouthW: e.mouthW * 0.7, pucker: e.pucker * 0.6 }, 'inOut'); // 连着说：嘴不回到全闭，直接滑向下一个字
    else m.to(x + s.d * 0.86, x + s.d + 0.11, REST, 'out');
  });
}

// ---------- 接话 ----------
export function tempoAt(b, i, n) { const q = b.tempo; if (q == null) return 1; return clamp(Array.isArray(q) ? lerp(q[0], q[1], n > 1 ? i / (n - 1) : 0) : +q || 1, 0.5, 2.2); }
export function replyGap(a, x, tempo) {
  const n = [...String(x.text || '')].filter((c) => /[㐀-鿿]/.test(c)).length; const tone = x.tone || 'normal';
  const k = { quick: 0.55, loud: 0.65, shout: 0.4, soft: 1.5, hesitant: 1.6, whisper: 1.3, cold: 1.4 }[tone] ?? 1;
  return clamp((0.06 + 0.7 * a.persona.react) * k * (n <= 2 ? 0.55 : 1) / (tempo * tempo), 0.03, 0.75); // 平方：快板里先被压掉的是空当，字还得念清楚
}
export const speechTempo = (tempo) => clamp(1 + (tempo - 1) * 0.35, 0.93, 1.14);

// ---------- 身体对话 ----------
const free = (tr, t0, t1) => !tr.keys.some((k) => k.t1 > t0 && k.t0 < t1);
export function bodyPulse(a, name, t0, tp, t1, v) { const tr = a.tr[name]; if (!tr || !free(tr, t0, t1)) return false; tr.pulse(t0, tp, t1, v, 0, 'out', 'inOut'); return true; }
export function interplay(C) {
  let n = 0;
  for (const s of C.says) {
    const a = C.actors[s.who], o = C.actors[s.to]; if (!o || s.aside || a.tr.robot.at(s.t0) > 0.3) continue; const p = a.path.at(s.t0), q = o.path.at(s.t0); const d = Math.hypot(p.x - q.x, p.z - q.z); if (d > 3 || o.tr.on.at(s.t0) < 0.5) continue;
    const near = clamp((3 - d) / 1.6, 0.35, 1), hard = { loud: 0.7, shout: 1.1, cold: 0.45, quick: 0.3 }[s.tone] ?? 0, soft = { soft: 0.7, whisper: 1, hesitant: 0.3 }[s.tone] ?? 0;
    const hit = s.t0 + (s.stressT ?? Math.min(0.35, (s.t1 - s.t0) * 0.4)); const facing = Math.cos(wrapPi(Math.atan2(q.x - p.x, q.z - p.z) - a.tr.face.at(s.t0))) > -0.2 ? 1 : 0;
    if (bodyPulse(a, 'leanB', hit - 0.3, hit + 0.04, s.t1 + 0.45, (0.025 + 0.055 * hard + 0.045 * soft) * near * facing)) n++;
    const r = o.persona.react, back = o.tr.robot.at(s.t0) > 0.3 ? 0 : 1; if (!back) continue;
    if (hard > 0.4) { if (bodyPulse(o, 'leanB', hit + r * 0.6, hit + r * 0.6 + 0.2, s.t1 + 0.9, -0.075 * hard * near)) { o.blinks.push(hit + r * 0.6 + 0.02); n++; } bodyPulse(o, 'pitchB', hit + r * 0.6, hit + r * 0.6 + 0.16, s.t1 + 0.7, -0.07 * hard * near); }
    else if (soft > 0.4) { const sd = sgn(p.x - q.x); if (bodyPulse(o, 'leanB', s.t0 + r, s.t0 + r + 0.7, s.t1 + 1.2, 0.05 * soft * near)) n++; bodyPulse(o, 'rollB', s.t0 + r + 0.1, s.t0 + r + 0.8, s.t1 + 1.1, 0.07 * sd * soft); }
  }
  C.actingStats.interplay = n;
}

// ---------- 句子中间的停顿 ----------
export function midThought(C) {
  let n = 0;
  for (const s of C.says) { const a = C.actors[s.who]; if (s.aside || s.patter || a.tr.robot.at(s.t0) > 0.3) continue; const P = s.plan.phrases;
    for (let i = 0; i + 1 < P.length; i++) { const g = P[i + 1].t0 - P[i].t1; if (P[i].end !== '…' || g < 0.35) continue; const t0 = s.t0 + P[i].t1, t1 = s.t0 + P[i + 1].t0; const k = keyAt(a.tr.gazeE, t0); if (a.tr.gazeE.keys.some((q) => q.t0 > t0 - 0.05 && q.t0 < t1 + 0.1)) continue;
      const sd = hash(t0 * 2.7) > 0.5 ? 1 : -1, off = (t) => { const h = a.approxHead(t); return [h[0] + sd * 1.0, h[1] - 0.75, h[2] + 1.5]; }; // 卡壳时往下找词
      a.tr.gazeE.to(t0 + 0.04, t0 + 0.16, off, 'out'); a.tr.gazeE.to(t1 - 0.12, t1 + 0.02, k.v, 'out'); a.blinks.push(t1 - 0.12); bodyPulse(a, 'pitchB', t0, t0 + 0.22, t1 + 0.25, 0.06);
      a.tr.mouth.to(t0 + 0.1, t0 + 0.24, { open: 0.13, mouthW: 0.05, pucker: 0.1 }, 'out'); a.tr.mouth.to(t1 - 0.14, t1 - 0.06, REST, 'inOut'); n++; } }
  C.actingStats.midThoughts = n;
}

// ---------- 走位 ----------
const onStage = (C, id) => !C.st[id].off && C.actors[id].tr.on.last().v > 0.5 && Math.abs(C.actors[id].path.posEnd()[0]) < 3.6;
// 夹在说话人和听话人中间、又没他什么事的人：退到后景，三个人成一个三角
export function clearLine(C, x, t, doWalk) {
  const a = C.actors[x.who], o = C.actors[x.to]; if (!o || !onStage(C, x.who) || !onStage(C, x.to)) return; const p = a.path.posEnd(), q = o.path.posEnd(); if (Math.abs(p[0] - q[0]) < 1.0) return; C.cleared = C.cleared || {};
  for (const id in C.actors) { if (id === x.who || id === x.to || !onStage(C, id)) continue; const m = C.actors[id], st = C.st[id], c = m.path.posEnd(); if (st.sit || st.crouch || st.touching || st.hugging || st.offering || (st.busy.loco || 0) > t || m.path.timeEnd() > t || t - (C.cleared[id] ?? -99) < 8) continue;
    const u = (c[0] - p[0]) / (q[0] - p[0]); if (u < 0.2 || u > 0.8) continue; const lineZ = lerp(p[1], q[1], u); if (c[1] < lineZ - 0.3) continue;
    const to = [c[0], Math.max(C.set.bounds.z0 + 0.3, lineZ - 0.5)]; if (C.blockedAt(to)) continue;
    st.busy.loco = doWalk(C, m, st, t - 0.1, to, { pace: 'slow', keepFace: true }); C.cleared[id] = t; C.actingStats.cleared = (C.actingStats.cleared || 0) + 1; }
}
// 队形：按各人现在的左右次序分配位置，所以走过去不会互相穿过
export function formation(C, f, t, doWalk, turnTo) {
  const S = C.set, B = S.bounds; const all = Object.keys(C.actors).filter((id) => onStage(C, id)); let ids = Array.isArray(f.who) ? f.who.filter((id) => all.includes(id)) : all.filter((id) => !C.st[id].sit || f.sit); if (!ids.length) return t;
  const X = (id) => C.actors[id].path.posEnd()[0]; ids = f.order ? f.order.filter((id) => ids.includes(id)) : ids.sort((p, q) => X(p) - X(q)); const kind = typeof f.form === 'string' ? f.form : 'line'; const at = f.at || (kind === 'line' ? S.formAt || [(B.x0 + B.x1) / 2 - 0.4, 0.45] : S.formAt || [-0.3, 0.45]); const goal = {};
  if (kind === 'line') { const gap = Math.min(f.gap ?? 0.85, (B.x1 - B.x0 - 0.3) / Math.max(1, ids.length - 1)); ids.forEach((id, i) => { goal[id] = [at[0] + (i - (ids.length - 1) / 2) * gap, at[1] - 0.05 * Math.abs(i - (ids.length - 1) / 2)]; }); }
  else { const c = f.on && ids.includes(f.on) ? f.on : ids[Math.floor(ids.length / 2)]; const L = ids.filter((id) => id !== c && X(id) < X(c)), R = ids.filter((id) => id !== c && X(id) >= X(c)); while (L.length > R.length + 1) R.unshift(L.pop()); while (R.length > L.length + 1) L.push(R.shift());
    goal[c] = [at[0], at[1] + 0.12]; const g = f.gap ?? 0.95; L.reverse().forEach((id, i) => { goal[id] = [at[0] - g - 0.74 * i, at[1] - 0.12 - 0.12 * i]; }); R.forEach((id, i) => { goal[id] = [at[0] + g + 0.74 * i, at[1] - 0.12 - 0.12 * i]; }); }
  const xs = Object.values(goal).map((p) => p[0]), sh = Math.max(0, B.x0 + 0.1 - Math.min(...xs)) - Math.max(0, Math.max(...xs) - B.x1 + 0.1); let end = t; const center = kind === 'line' ? null : f.on;
  for (const id of ids) { const a = C.actors[id], st = C.st[id]; const to = [goal[id][0] + sh, clamp(goal[id][1], B.z0, B.z1)]; if (C.blockedAt(to)) to[1] = C.clearZ(to); const t0 = Math.max(t + a.persona.react * 0.7, st.busy.loco || 0); const c = center && center !== id ? goal[center] : null; const endFace = c ? turnTo(to, [c[0] + sh, c[1]]) : 0;
    const p = a.path.posEnd(), d = Math.hypot(to[0] - p[0], to[1] - p[1]); const te = d < 0.12 ? a.turn(t0, endFace, 0.45) : doWalk(C, a, st, t0, to, { pace: f.pace ?? 'normal', endFace, free: ![...Array(16)].some((_, i) => C.blockedAt([lerp(p[0], to[0], i / 15), lerp(p[1], to[1], i / 15)])) }); st.busy.loco = te; end = Math.max(end, te); C.acts[id].push({ t0, t1: te, act: 'form' }); C.timeline.push({ t0: +t0.toFixed(3), t1: +te.toFixed(3), who: id, act: 'form', beat: -1, arg: kind }); }
  C.actingStats.forms = (C.actingStats.forms || 0) + 1; return end;
}

// ---------- 剪辑：一段对白怎么分镜 ----------
// 规则：动手动脚给全身；一来一回给说话的人；句子的重音一过，切到听的人（反应先于回答）；这一拍越往后景别越紧。
export function coverage(C, b, taken) {
  const L = C.says.filter((s) => s.t0 >= b.t0 - 0.01 && s.t0 < b.t1 && !s.aside); const out = []; if (!L.length) return out; const acts = b.acts || [];
  const physical = (t0, t1) => acts.some((x) => ['walk', 'enter', 'exit', 'give', 'offer', 'take', 'touch', 'hug', 'press', 'pick_up', 'sit', 'stand', 'put_down'].includes(x.act) && x.t0 < t1 && x.t1 > t0);
  const clash = (t) => taken.some((q) => Math.abs(q - t) < 1.4) || t < b.t0 + 1.4 || t > b.t1 - 1.1; let last = b.t0, lastKey = 'open', n = 0;
  const push = (t, spec, key) => { if (key === lastKey || t - last < 1.5 || clash(t)) return false; out.push({ t, spec }); last = t; lastKey = key; n++; return true; };
  const wide = b.wideSpec; L.forEach((s, i) => { const dur = s.t1 - s.t0, late = L.length > 3 && i >= L.length * 0.6; const wild = physical(s.t0 - 0.2, s.t1 + 0.4); const o = C.actors[s.to] ? s.to : null;
    if (wild) { push(s.t0 - 0.12, wide, 'wide'); return; }
    if (n && n % 4 === 3 && o) { push(s.t0 - 0.12, { type: 'two', on: [s.who, o] }, 'two'); return; } // 单人切了几次之后，交代一下两个人的关系
    const alone = physical(s.t1, s.t1 + 0.8) ? null : { type: late ? 'close' : 'medium', on: [s.who], move: late ? 'push' : 'static' }; if (alone && dur > 0.7) push(s.t0 - 0.12, alone, s.who);
    if (o && dur > 2.2 && s.stressT != null && s.stressT < dur - 0.7 && !s.punch) push(s.t0 + s.stressT + 0.35, { type: 'medium', on: [o], move: 'push' }, o); });
  C.actingStats.cover = (C.actingStats.cover || 0) + out.length; return out;
}
// 震一下：跺脚、大惊、重物落地。镜头的附加位移，约 0.4 秒衰减完
export function shaken(track, shakes) {
  if (!shakes.length) return track;
  return Object.assign(Object.create(track), { at(t) { const c = track.at(t); let ox = 0, oy = 0; for (const s of shakes) { const d = t - s.t; if (d < 0 || d > 0.5) continue; const e = Math.exp(-d * 9) * s.k * 13; ox += e * Math.sin(d * 71); oy += e * Math.cos(d * 83); } return ox || oy ? { ...c, ox: (c.ox || 0) + ox, oy: (c.oy || 0) + oy } : c; } });
}
