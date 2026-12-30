// 旧演出的"表演指纹"：确认引擎/导演升级没有动到用旧表演层（acting 1、2）的演出（它们的声音和视频都是按旧时间轴做的）。
//   node tools/golden.mjs --write   重新记录（只有在有意改变旧演出时才用）
import fs from 'fs'; import path from 'path'; import crypto from 'crypto'; import { fileURLToPath } from 'url';
import { compile } from '../director/compile.js'; import { CAST } from '../engine/cast.js'; import { SETS } from '../sets/index.js';
const ROOT = path.dirname(path.dirname(fileURLToPath(import.meta.url))); export const FILE = path.join(ROOT, 'tests/golden-acting1.json');
const round = (k, v) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 + 0 : v);
export function fingerprint(S) {
  const r = compile(S, { sets: SETS, cast: CAST }); const h = crypto.createHash('sha1'); h.update(JSON.stringify([r.dur, r.shots, r.subs], round));
  for (let t = 0.37; t < r.dur; t += 0.73) h.update(JSON.stringify([r.cam.at(t), ...r.order.map((id) => { const p = r.actors[id].pose(t); return [p.sk.head, p.sk.armL.wr, p.sk.armR.wr, p.P.footL, p.P.footR, p.P.headYaw, p.face.smile, p.face.lid, p.face.gaze]; })], round));
  return h.digest('hex').slice(0, 16);
}
if (process.argv.includes('--write')) {
  const list = JSON.parse(fs.readFileSync(path.join(ROOT, 'shows/index.json'), 'utf8')); const o = {};
  for (const s of list) { const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'shows', s.id + '.json'), 'utf8')); if (!(S.acting >= 3)) o[s.id] = fingerprint(S); }
  fs.writeFileSync(FILE, JSON.stringify(o, null, 1) + '\n'); console.log(o);
}
