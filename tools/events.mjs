// 导出一场演出里与声音有关的全部事件（供离线合成配乐/音效/人声用）：
//   node tools/events.mjs shows/two-tickets.json > /tmp/events.json
// 输出：{ id, title, dur, set, cold, beats[], shots[], says[], sfx[], cues{}, music[], steps[], emotions[] }
// steps 是从演员的实际脚步里测出来的落脚时刻（不是剧本写的），所以脚步声一定对得上画面。
import fs from 'fs';
import path from 'path';
import { compile } from '../director/compile.js';
import { CAST } from '../engine/cast.js';
import { SETS } from '../sets/index.js';

// 配音的"表演"提示：重音落在哪一段、情绪把音高抬高还是压低、是不是机器人腔。只有用得到的台词才带，旧演出的事件指纹不变
const LIFT = { happy: 0.7, surprise: 1.1, playful: 0.5, fear: 0.9, angry: 0.4, proud: 0.2, nervous: 0.4, sad: -0.8, tired: -0.7, resigned: -0.6, guilty: -0.6, moved: -0.3, stern: -0.5, cold: -0.3, relief: -0.2 };
function delivery(r, s) {
  const o = {}, A = r.actors[s.who]; if (A.tr.robot.at((s.t0 + s.t1) / 2) > 0.5) o.robot = 1; if (r.acting.level < 3) return o; // robot 是第 1 轮欠下的：只影响《机器人回家过年》
  if (s.ear) o.phone = 1; let e = {}; for (const k of r.C.emoLog[s.who]) if (k.t <= s.t0 + 0.3) e = k.spec; let l = 0; for (const k in e) l += (LIFT[k] || 0) * e[k]; l += { loud: 0.5, shout: 1, soft: -0.4, cold: -0.4 }[s.tone] || 0; o.lift = +Math.max(-1.2, Math.min(1.6, l)).toFixed(2);
  if (s.stressT != null) o.stress = [+(s.t0 + s.stressT).toFixed(3), +(s.t0 + s.stressEnd).toFixed(3)]; if (s.punch) o.punch = s.punch; return o;
}
export function showEvents(S, id) {
  const r = compile(S, { sets: SETS, cast: CAST });
  if (!r.ok) throw new Error(r.log.errors.join('\n'));
  const steps = [];
  for (const aid of r.order) {
    const A = r.actors[aid]; const prev = { L: 0, R: 0 }; const dt = 1 / 60;
    for (let t = 0; t < r.dur; t += dt) {
      const P = A._bodyPose ? A._reach(t).P || A._reach(t) : null; if (!P) break;
      if (A.tr.on.at(t) < 0.5) { prev.L = prev.R = 0; continue; }
      for (const s of ['L', 'R']) { const y = P['foot' + s][1]; if (prev[s] > 0.012 && y <= 0.012) steps.push({ t: +t.toFixed(3), who: aid, side: s, x: +P.x.toFixed(2), z: +P.z.toFixed(2), k: +(prev.peak ?? 1).toFixed(2) }); prev[s] = y; }
    }
  }
  steps.sort((a, b) => a.t - b.t);
  const audio = r.audio.slice().sort((a, b) => a.t - b.t);
  const x = (t, who) => { const A = r.actors[who]; return A ? +A.path.at(t).x.toFixed(2) : 0; };
  return {
    id, title: r.title, dur: +r.dur.toFixed(3), set: r.set.id, cold: !!r.cold,
    beats: r.beats.map((b) => ({ id: b.id, t0: +b.t0.toFixed(2), t1: +b.t1.toFixed(2), note: b.note || '', mood: b.mood || null })),
    shots: r.shots.map((s) => ({ t0: +s.t0.toFixed(2), t1: +s.t1.toFixed(2), type: s.type, on: s.on })),
    says: r.says.filter((s) => !s.vox).map((s) => ({ who: s.who, name: r.names[s.who], voice: (CAST[S.cast.find((c) => c.id === s.who)?.look || s.who] || {}).voice || null, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3), text: s.text, tone: s.tone || null, x: x(s.t0, s.who), phrases: s.plan.phrases.map((p) => ({ t0: +(s.t0 + p.t0).toFixed(3), t1: +(s.t0 + p.t1).toFixed(3), text: p.text, end: p.end })), ...delivery(r, s) })),
    sfx: audio.filter((a) => a.type === 'sfx').map((a) => ({ ...a, t: +a.t.toFixed(3), x: a.who ? x(a.t, a.who) : (a.x ?? 0) })),
    cues: Object.fromEntries(Object.entries(r.cues).map(([k, v]) => [k, +v.toFixed(3)])),
    music: audio.filter((a) => a.type === 'music').map((a) => ({ t: +a.t.toFixed(3), mood: a.mood, ...a })),
    steps,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const f = process.argv[2]; const S = JSON.parse(fs.readFileSync(f, 'utf8'));
  console.log(JSON.stringify(showEvents(S, path.basename(f, '.json')), null, 1));
}
