// 自动剪辑（表演层 4）：整场戏一次算出"哪一刻看谁、多近、什么时候切"。
// 做法：1) 每一刻给每个人打"现在有多值得看"的分（在说话、刚被一句话打中、手里在做事、包袱响了……）；
//      2) 每一刻列出一批候选镜头（每个人的中景/近景、两两双人、三人、全身、全景、桌面），用真实取景算出"看得清多少该看的东西"；
//      3) 动态规划在所有可切的点（句首、重音之后、句尾、动作起点、包袱落地）里挑一条总分最高的剪法。
// 剪辑的规矩写成代价：镜头别太短、别拖太久、同一个人同样大小不硬切、切要有理由。剧本写了 shot 的地方当作硬性要求。
import { clamp, lerp } from '../engine/math.js';
import { makeCamera, W, H } from '../engine/render.js';

const DT = 0.25, MIN = 1.5, MAX = 13;
const BODY = { walk: 1, enter: 1.1, exit: 1.1, step: 0.4, sit: 0.7, stand: 0.7, press: 1, form: 1.2, give: 0.8, offer: 0.8, take: 0.8, take_out: 0.6, show: 0.7, put_down: 0.7, pick_up: 0.7, touch: 0.9, hug: 1.2, spin: 1.2, pick: 0.8, toast: 0.9, inspect: 0.6 };
const FACE = { big_take: 1.6, double_take: 1.4, slow_burn: 1.3, deadpan: 1.5, hold_laugh: 1, smile_drop: 1.4, gulp: 1, eye_roll: 1.2, signal: 1.2 };

export function interest(C, dur) { // 每一刻、每个人：脸有多值得看、身体有多值得看
  const N = Math.ceil(dur / DT) + 1, ids = Object.keys(C.actors), F = {}, B = {}; for (const id of ids) { F[id] = new Float32Array(N); B[id] = new Float32Array(N); } const tab = new Float32Array(N), calm = new Float32Array(N), hot = new Float32Array(N);
  const span = (arr, t0, t1, v) => { if (!arr) return; for (let i = Math.max(0, Math.ceil(t0 / DT)); i <= Math.min(N - 1, t1 / DT); i++) arr[i] = Math.max(arr[i], v); };
  C.says.forEach((s) => { const late = clamp(0.25 + 0.1 * (s.still ? 5 : s.tone === 'shout' || s.tone === 'loud' ? 3 : 0)); span(F[s.who], s.t0 - 0.2, s.t1 + 0.2, s.aside ? 1.5 : s.ear ? 0.95 : 1.1); span(hot, s.t0, s.t1, late);
    const o = s.ear || (C.actors[s.to] ? s.to : null); if (o) { span(F[o], s.t0, s.t1, s.ear ? 0.85 : 0.45); const h = s.t0 + (s.stressT ?? (s.t1 - s.t0) * 0.7) + 0.35; span(F[o], h, s.t1 + 0.7, 0.95); } if (s.still) span(calm, s.t0, s.t1 + 0.6, 1); });
  for (const p of C.punches) { const t0 = p.t + 0.12, t1 = p.t + p.hold; if (p.react === 'all') for (const id of ids) span(F[id], t0, t1, 0.75); else if (C.actors[p.react]) { span(F[p.react], t0, t1, 1.5 + 0.35 * p.k); span(hot, t0, t1, 0.9); } else { span(F[p.who], t0, t1, 0.8); if (C.actors[p.to]) span(F[p.to], t0, t1, 1.0); } }
  for (const s of C.stills) { for (const id of ids) span(F[id], s.t0, s.t1, 0.55); span(calm, s.t0, s.t1, 1); }
  for (const x of C.timeline) { if (!C.actors[x.who]) continue; if (BODY[x.act]) { span(B[x.who], x.t0 - 0.1, x.t1, BODY[x.act]); if (x.act === 'spin') span(tab, x.t0 + 0.3, x.t1 + 0.4, 1.5); if (x.act === 'pick') span(tab, x.t0 + 0.3, x.t1 - 0.3, 0.6); } else if (x.act === 'gesture') { span(F[x.who], x.t0, x.t1, FACE[x.arg] || 0.5); span(B[x.who], x.t0, x.t1, 0.35); } else if (x.act === 'feel') span(F[x.who], x.t0, x.t0 + 1.3, 0.75); else if (FACE[x.act]) span(F[x.who], x.t0, x.t1 + 0.4, FACE[x.act]); }
  (C.steals || []).forEach((s, i) => { span(F[s.who], s.t0, s.t1 + 1, i === 0 ? 1.9 : 0.4); span(B[s.who], s.t0, s.t1, i === 0 ? 0.9 : 0.3); });
  return { F, B, tab, calm, hot, N };
}

export function planEdit(C, beats, dur, { parseShot, frameAt, onStage }) {
  const I = interest(C, dur), ids = Object.keys(C.actors); const cand = []; const add = (sh) => { const k = `${sh.type}|${sh.on || ''}`; if (!cand.some((c) => c.key === k)) cand.push({ key: k, sh, pin: false }); return cand.findIndex((c) => c.key === k); };
  add({ type: 'wide' }); add({ type: 'full' }); if (C.set.table) add({ type: 'table' }); for (const id of ids) { add({ type: 'medium', on: [id] }); add({ type: 'close', on: [id] }); }
  const pairs = new Set(); for (const s of C.says) { const o = s.ear || s.to; if (C.actors[o]) pairs.add([s.who, o].sort().join('|')); } for (const x of C.punches) if (C.actors[x.react]) pairs.add([x.who, x.react].sort().join('|')); for (const p of pairs) add({ type: 'two', on: p.split('|') });
  // —— 剧本写死的镜头 ——
  const pins = []; beats.forEach((b) => { if (b.shot && !/^cover/.test(String(b.shot))) pins.push({ t: b === beats[0] ? 0 : b.t0, sh: parseShot(b.shot) }); }); for (const c of C.cuts) pins.push({ t: c.t, sh: parseShot(c.spec) }); pins.sort((a, b) => a.t - b.t); for (const p of pins) { p.k = add({ type: p.sh.type, on: p.sh.on }); p.len = p.sh.type === 'insert' ? 1.8 : 1.6; }
  // —— 可以切的点 ——
  const pts = new Map(); const at = (t, bonus) => { if (t < 0.05 || t > dur - MIN) return; const q = Math.round(t * 20) / 20; for (const k of pts.keys()) if (Math.abs(k - q) < 0.13) { pts.set(k, Math.max(pts.get(k), bonus)); return; } pts.set(q, bonus); };
  for (const p of pins) pts.set(p.t, 0.3); pts.set(0, 0);
  for (const s of C.says) { at(s.t0 - 0.12, 0.4); if (s.stressT != null && s.t1 - s.t0 > 1.6) at(s.t0 + s.stressT + 0.4, 0.15); at(s.t1 + 0.12, 0.1); } for (const p of C.punches) { at(p.t + 0.16, 0.8); at(p.t + p.hold, 0.2); } for (const x of C.timeline) if (['walk', 'enter', 'exit', 'spin', 'pick', 'toast', 'touch', 'gesture', 'form', 'take_out', 'signal'].includes(x.act)) at(x.t0 - 0.05, 0.15); for (const b of beats) at(b.t0, 0.35); for (const s of C.stills) at(s.t0 + 0.05, 0.1); for (const s of C.steals || []) at(s.t0 - 0.3, 0.3);
  const T = [...pts.keys()].sort((a, b) => a - b); T.push(dur);
  // —— 每个候选镜头、每一刻的得分 ——
  const table = C.set.table, S = cand.map(() => new Float32Array(I.N + 1)); const heads = [...Array(I.N)].map((_, i) => Object.fromEntries(onStage(C, i * DT).map((id) => [id, C.actors[id].approxHead(i * DT)])));
  cand.forEach((c, k) => { for (let i = 0; i < I.N; i++) { const t = i * DT; let v = 0; const present = !c.sh.on || c.sh.on.every((id) => heads[i][id] || C.props[id]); if (!present || c.sh.type === 'insert' || c.sh.type === 'low') { S[k][i + 1] = S[k][i] - 2.5 * DT; continue; }
      const P = makeCamera(frameAt(C, c.sh, t)); const hot = I.hot[i]; let faces = 0, lead = null, idle = 0; for (const id in heads[i]) if (!lead || I.F[id][i] + 0.4 * I.B[id][i] > I.F[lead][i] + 0.4 * I.B[lead][i]) lead = id;
      for (const id in heads[i]) { const h = heads[i][id], q = P(h), R = C.actors[id].body.headR * q[2], f = I.F[id][i], b = I.B[id][i]; const inX = q[0] > R * 0.55 && q[0] < W - R * 0.55 && q[1] > R * 0.6 && q[1] < H - R * 0.6; const cut = !inX && q[0] > -R && q[0] < W + R && q[1] > -R; const size = clamp((2 * R) / H / 0.42); // 0.42：近景里头占画面高度的比例
        if (inX) { faces++; v += f * (0.22 + 0.95 * size + 0.6 * hot * (size - 0.4)) * (id === lead ? 1 - 0.9 * Math.max(0, Math.abs(q[0] / W - 0.5) - 0.17) : 0.72); if (f < 0.3) idle++; const y0 = P([h[0], Math.max(0.05, h[1] - 0.85), h[2]])[1]; v += b * (y0 < H + 60 ? 0.62 : y0 < H + 320 ? 0.38 : 0.12); } else if (cut) v -= (table ? 0.1 : 0.35) + 0.3 * f; }
      if (table && I.tab[i] > 0) { const q = P([table.x, table.h, table.z]); const on = q[0] > 120 && q[0] < W - 120 && q[1] > 0 && q[1] < H - 40; if (on) v += I.tab[i] * (c.sh.type === 'table' ? 1.25 : 0.5); } else if (c.sh.type === 'table') v -= 0.8;
      if (!faces) v -= 0.6; if (lead && I.F[lead][i] > 0.6) v -= 0.07 * idle; // 主角偏在画边、旁边坐着一排没事的人：分散注意 if (c.sh.type === 'wide') v -= 0.12; if (I.calm[i] && c.sh.type === 'close' && c.sh.on[0] === lead) v += 0.55; // 动情的话：只看这一张脸
      if (c.sh.on && c.sh.on.length === 1) { if (c.sh.on[0] === lead) v += 0.18; if (C.punches.some((p) => p.react === c.sh.on[0] && t >= p.t + 0.1 && t <= p.t + p.hold)) v += 0.7; } // 单人镜头就该以此刻的主角为中心；包袱响了，给剧本点名的那个人
      S[k][i + 1] = S[k][i] + v * DT; } });
  const sum = (k, a, b) => { const ia = clamp(a / DT, 0, I.N - 1), ib = clamp(b / DT, 0, I.N - 1); const g = (u) => { const i = Math.floor(u); return lerp(S[k][i], S[k][Math.min(I.N, i + 1)], u - i); }; return g(ib) - g(ia); };
  const widthOf = (sh) => ({ close: 1.5, medium: 2.25, two: 3, three: 3.6, full: 4.4, wide: 6, table: 2.6, insert: 1, low: 2.6 }[sh.type] || 3); const calmAt = (a, b) => { let s = 0, n = 0; for (let i = Math.ceil(a / DT); i <= b / DT && i < I.N; i++) { s += I.calm[i]; n++; } return n ? s / n : 0; }; const tempoAt = (t) => { const b = beats.find((q) => t >= q.t0 && t < q.t1); return b ? [].concat(b.tempo ?? 1).reduce((x, y) => x + y, 0) / [].concat(b.tempo ?? 1).length : 1; };
  const join = (p, q) => { if (p === q) return 9; const a = cand[p].sh, b = cand[q].sh; const oa = a.on || ids, ob = b.on || ids; const r = widthOf(a) / widthOf(b), z = Math.max(r, 1 / r); const same = oa.length === ob.length && oa.every((x) => ob.includes(x)); if (same) return z < 1.4 ? 3 : 0.35; const share = oa.some((x) => ob.includes(x)); if (share && a.type === b.type) return 0.8; return share && z < 1.25 ? 0.6 : 0; }; // 同一个人、差不多大小：跳切，不许
  // —— 动态规划 ——
  const n = T.length, K = cand.length, best = [...Array(n)].map(() => new Float64Array(K).fill(-1e9)), from = [...Array(n)].map(() => new Array(K).fill(null)); best[0].fill(0); const pinAt = (t) => pins.find((p) => Math.abs(p.t - t) < 1e-6);
  for (let j = 1; j < n; j++) for (let i = j - 1; i >= 0; i--) {
    const len = T[j] - T[i]; if (len > MAX && i < j - 1) break; const pin = pinAt(T[i]); const inner = pins.some((p) => p.t > T[i] + 1e-6 && p.t < T[j] - 1e-6); if (inner) break; const nextPin = pinAt(T[j]); const min = nextPin || pin ? 0.45 : MIN; if (len < min && j < n - 1) continue; if (i === 0 && len < 4.2 && pts.size > 12 && !nextPin) continue; // 开场先让观众看清是哪儿、有谁
    const c = calmAt(T[i], T[j]), tp = tempoAt(T[i]), soft = (4.6 + 3.5 * c) / tp, fat = len > soft ? 0.05 * (len - soft) ** 2 : 0, cost = i === 0 ? 0 : (1.25 - pts.get(T[i])) / Math.sqrt(tp);
    for (let k = 0; k < K; k++) { if (pin && k !== pin.k) continue; if (!pin && (cand[k].sh.type === 'insert' || cand[k].sh.type === 'low')) continue; if (cand[k].sh.type === 'table' && len > 4) continue; let base = -1e9, bp = -1; if (i === 0) { base = cand[k].sh.type === 'wide' || pin ? 0 : -3; } else for (let q = 0; q < K; q++) { if (best[i][q] < -1e8) continue; const v = best[i][q] - join(q, k) * (pin ? 0.2 : 1); if (v > base) { base = v; bp = q; } }
      const v = base + (pin ? Math.max(0, sum(k, T[i], T[j])) : sum(k, T[i], T[j])) - cost - fat; if (v > best[j][k]) { best[j][k] = v; from[j][k] = [i, bp]; } } }
  let k = best[n - 1].indexOf(Math.max(...best[n - 1])), j = n - 1; const out = []; while (j > 0 && k >= 0 && from[j][k]) { const [i, q] = from[j][k]; out.unshift({ t: T[i], t1: T[j], k }); j = i; k = q; }
  C.actingStats.edit = { 候选镜头: K, 可切点: n, 自动: out.filter((s) => !pinAt(s.t)).length, 剧本指定: out.filter((s) => pinAt(s.t)).length };
  return out.map((s) => { const pin = pinAt(s.t), sh = { ...cand[s.k].sh, move: null }; if (pin) return { t: s.t, sh: { ...pin.sh, move: pin.sh.move }, auto: false, pin: true };
    const hit = C.punches.find((p) => Math.abs(p.t + 0.16 - s.t) < 0.12 && p.k >= 2 && sh.on && sh.on.length === 1); const moving = sh.on && C.timeline.some((x) => sh.on.includes(x.who) && ['walk', 'enter', 'exit', 'press'].includes(x.act) && x.t0 < s.t1 && x.t1 > s.t); sh.move = hit ? 'snap' : moving ? null : calmAt(s.t, s.t1) > 0.4 || s.t === 0 ? 'push' : s.t1 - s.t > 5 ? 'push' : 'static'; return { t: s.t, sh, auto: false, cover: true }; });
}
