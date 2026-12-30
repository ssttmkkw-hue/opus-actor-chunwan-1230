// 表演层的量化对比：同一个剧本，分别用旧表演（acting 1）和新表演（acting 2）编译，量"演员有没有在演"。
//   node tools/acting.mjs [show ...]        默认：节目单里所有 acting ≥ 2 的演出
// 只是客观量，不等于好看：用来确认新规则真的落到了画面上、几个角色真的不一样。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { compile } from '../director/compile.js'; import { CAST } from '../engine/cast.js'; import { SETS } from '../sets/index.js';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); const D = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
export function measure(S, level) {
  const r = compile({ ...S, acting: level }, { sets: SETS, cast: CAST }); if (!r.ok) throw new Error(r.log.errors.join('\n')); const dt = 0.1;
  let talk = 0, talkHands = 0; const lat = []; const posture = {}; let quiet = 0, quietAlive = 0;
  const rel = (p, s) => { const w = p.sk['arm' + s].wr, c = p.sk.chest; return [w[0] - c[0], w[1] - c[1], w[2] - c[2]]; };
  for (const id of r.order) { const A = r.actors[id]; posture[id] = [0, 0, 0, 0];
    let n = 0; for (let t = 1; t < r.dur - 2; t += dt) { if (A.tr.on.at(t) < 0.9 || Math.abs(A.path.at(t).x) > 3.6) continue; const p = A.pose(t), q = A.pose(t + dt); const v = Math.max(D(rel(p, 'L'), rel(q, 'L')), D(rel(p, 'R'), rel(q, 'R'))) / dt;
      const speaking = r.says.some((s) => s.who === id && s.t0 <= t && s.t1 >= t); if (speaking) { talk++; if (v > 0.12) talkHands++; }
      const busy = r.timeline.some((x) => x.who === id && x.t0 - 0.2 < t && x.t1 + 0.2 > t); if (!busy && !speaking) { quiet++; if (v > 0.06 || D(p.face.gaze, q.face.gaze) > 0.03) quietAlive++; }
      if (!A.path.at(t).moving && A.tr.sit.at(t) < 0.1) { const c = [p.P.lean, p.P.bend, p.P.side, p.P.headPitch]; c.forEach((x, i) => { posture[id][i] += x; }); n++; } }
    posture[id] = posture[id].map((x) => x / (n || 1)); }
  for (const s of r.says) { const ls = []; for (const id of r.order) { if (id === s.who) continue; const k = r.actors[id].tr.gazeE.keys.find((k) => k.t0 > s.t0 && k.t0 < s.t0 + 1.2); if (k) ls.push(k.t0 - s.t0); } if (ls.length > 1) lat.push(Math.max(...ls) - Math.min(...ls)); }
  const ids = r.order; let sep = 0, m = 0; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { sep += D(posture[ids[i]], posture[ids[j]]); m++; }
  const pc = (a, b) => Math.round((100 * a) / (b || 1));
  return { 时长: +r.dur.toFixed(1), '说话时手在动%': pc(talkHands, talk), '没事做时仍有生气%': pc(quietAlive, quiet), '反应错开(秒)': +(lat.reduce((a, b) => a + b, 0) / (lat.length || 1)).toFixed(2), '站姿差异(弧度)': +(sep / (m || 1)).toFixed(3), 自动加的: r.acting };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  let ids = process.argv.slice(2); if (!ids.length) ids = JSON.parse(fs.readFileSync(path.join(ROOT, 'shows/index.json'), 'utf8')).map((s) => s.id).filter((id) => JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', id + '.json'), 'utf8')).acting >= 2);
  for (const id of ids) { const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', id + '.json'), 'utf8')); console.log(`\n== ${id}《${S.title}》`); console.log('  旧', JSON.stringify(measure(S, 1))); console.log('  新', JSON.stringify(measure(S, 2))); }
}
