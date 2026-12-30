// 自动剪辑和手工分镜的对比：同一出戏、同一条时间轴，一次用剧本里写的镜头，一次把镜头全删掉让导演自己剪（director/editor.js）。
//   node tools/edit.mjs [show ...]     默认：gala-station gala-press gala-fish gala-earpiece
// 量的是"看得清该看的人没有"，不是"剪得好不好看"。
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
import { compile } from '../director/compile.js'; import { CAST } from '../engine/cast.js'; import { SETS } from '../sets/index.js'; import { makeCamera, W, H } from '../engine/render.js';
import { planCamera } from '../director/camera.js';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const strip = (S) => ({ ...S, beats: S.beats.map((b) => { const { shot, ...r } = b; void shot; return { ...r, do: b.do.filter((x) => !('shot' in x && x.who == null)) }; }) });
export function autoCut(S) { // 时间轴按原来的表演层编译，只把镜头换成自动剪辑
  const r = compile(strip(S), { sets: SETS, cast: CAST }), C = r.C; if (!(S.acting >= 4)) { C.acting = 4; C.cuts = []; } const cam = planCamera(C, r.beats, r.dur); return { ...r, cam: cam.track, shots: cam.shots };
}
export function measureCut(r) {
  const see = (id, t) => { const P = makeCamera(r.cam.at(t)), h = r.actors[id].approxHead(t), q = P(h), R = r.actors[id].body.headR * q[2]; return q[0] > R * 0.4 && q[0] < W - R * 0.4 && q[1] > R * 0.4 && q[1] < H - R * 0.4 ? (2 * R) / H : 0; };
  let n = 0, on = 0, size = 0, ln = 0, lon = 0, inWord = 0; for (const s of r.says) { for (let t = s.t0; t < s.t1; t += 0.2) { const v = see(s.who, t); n++; if (v) { on++; size += v; } } const o = r.actors[s.ear || s.to] ? s.ear || s.to : null; if (o) for (let t = s.t0 + (s.stressT ?? (s.t1 - s.t0) * 0.7) + 0.35; t < s.t1 + 0.5; t += 0.2) { ln++; if (see(o, t) > 0.16) lon++; } }
  let hit = 0, hn = 0; for (const p of r.C.punches) { const o = r.actors[p.react] ? p.react : null; if (!o) continue; hn++; if (see(o, p.t + Math.min(0.8, p.hold * 0.6)) > 0.24) hit++; }
  // 特写花在哪儿：动情的话（still）里说话人占画面高 ≥ 45% 的时间，和平常的话比
  const near = (L) => { let a = 0, b = 0; for (const s of L) for (let t = s.t0; t < s.t1; t += 0.2) { b++; if (see(s.who, t) >= 0.45) a++; } return Math.round((100 * a) / (b || 1)); }; const heavy = near(r.says.filter((s) => s.still)), plain = near(r.says.filter((s) => !s.still && !s.punch));
  for (const c of r.shots.slice(1)) if (r.says.some((s) => s.plan.syl.some((y) => c.t0 > s.t0 + y.t + 0.05 && c.t0 < s.t0 + y.t + y.d - 0.05))) inWord++;
  const L = r.shots.map((s) => s.t1 - s.t0), m = L.reduce((a, b) => a + b, 0) / L.length, pc = (a, b) => Math.round((100 * a) / (b || 1));
  return { 镜头数: L.length, 平均秒: +m.toFixed(1), 长短波动秒: +Math.sqrt(L.reduce((a, b) => a + (b - m) ** 2, 0) / L.length).toFixed(1), '说话的人在画面里%': pc(on, n), '说话人的脸占画面高%': pc(size, on), '重音后看得清听的人%': pc(lon, ln), '包袱响后看得清指定的人%': pc(hit, hn), '动情的话给特写%': heavy, '平常的话给特写%': plain, '切在字中间%': pc(inWord, L.length - 1) };
}
if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.argv[2] === '--v5') { for (const id of ['gala-fish', 'gala-earpiece', 'gala-redpack', 'gala-robot', 'gala-photo', 'gala-hush']) { const S = strip(JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', id + '.json'), 'utf8'))); if (S.acting >= 5 && ['gala-photo', 'gala-hush'].includes(id)) { console.log(`\n== ${id} 层5`, JSON.stringify(measureCut(compile(S, { sets: SETS, cast: CAST })))); continue; } console.log(`\n== ${id}《${S.title}》同一剧本，镜头全删`); for (const v of [4, 5]) console.log(`  层${v}`, JSON.stringify(measureCut(compile({ ...S, acting: v }, { sets: SETS, cast: CAST })))); } process.exit(0); } // 表演层 4 和 5 的剪法对比
  if (process.argv[2] === '--v6') { for (const id of ['gala-station', 'gala-press', 'gala-photo', 'gala-fish']) { const S = strip(JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', id + '.json'), 'utf8'))); console.log(`\n== ${id}《${S.title}》同一剧本，镜头全删`); for (const v of [5, 6]) console.log(`  层${v}`, JSON.stringify(measureCut(compile({ ...S, acting: v }, { sets: SETS, cast: CAST })))); } for (const id of ['gala-coin', 'gala-ten']) { const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', id + '.json'), 'utf8')); console.log(`\n== ${id}《${S.title}》`, JSON.stringify(measureCut(compile(S, { sets: SETS, cast: CAST })))); } process.exit(0); } // 表演层 5 和 6 的剪法对比
  const ids = process.argv.slice(2); for (const id of ids.length ? ids : ['gala-station', 'gala-press', 'gala-fish', 'gala-earpiece']) { const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', id + '.json'), 'utf8')); const a = compile(S, { sets: SETS, cast: CAST }); console.log(`\n== ${id}《${S.title}》`); console.log('  剧本现状', JSON.stringify(measureCut(a))); console.log('  全部自动', JSON.stringify(measureCut(autoCut(S)))); }
}
