// 自动化测试： node --test tests/
// 1) 每部演出都能无错误、无警告地编译；2) 数值质检（脚滑/瞬移/穿人/道具离手/镜头切头/台词重叠）在阈值内；
// 3) 演出是 t 的纯函数（任意顺序取值结果一致）；4) 静态检查能抓住常见的剧本错误；5) 每个手势/动作都能单独执行不抛错。
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'fs';
import { compile, checkScript } from '../director/compile.js';
import { CAST } from '../engine/cast.js';
import { SETS } from '../sets/index.js';
import { GESTURES } from '../director/clips.js';
import { qaShow, listShows } from '../tools/qa.mjs';

const env = { sets: SETS, cast: CAST };
const shows = listShows().map((s) => ({ ...s, S: JSON.parse(fs.readFileSync(s.file, 'utf8')) }));

for (const s of shows) {
  test(`演出《${s.title}》编译无错误无警告，数值质检通过`, () => {
    const q = qaShow(s.S);
    assert.equal(q.ok, true, q.errors.join('\n'));
    assert.deepEqual(q.warnings, [], '编译警告');
    const m = q.metrics;
    const gala = s.S.acting >= 2; assert.ok(m.dur >= 55 && m.dur <= (gala ? 245 : 125), `时长 ${m.dur}s 超出范围（短剧 60–120s，小品可到 245s）`);
    assert.ok(m.maxRootSpeed < 4.2, `位置瞬移 ${m.maxRootSpeed}`);
    assert.ok(m.maxHandSpeed < 9, `手速 ${m.maxHandSpeed}`);
    assert.ok(m.maxHeadSpeed < 4.5, `头速 ${m.maxHeadSpeed}`);
    assert.ok(m.maxFootSlideCm < 2.0, `脚滑 ${m.maxFootSlideCm} cm/帧`);
    assert.ok(m.maxPropSpeed < 9, `道具跳变 ${m.maxPropSpeed}`);
    assert.ok(m.minActorGap > 0.2, `演员重叠 ${m.minActorGap}`);
    assert.equal(m.headCutOffFrames, 0, '镜头把对象的头切出画面');
    assert.equal(m.sayOverlaps, 0, '同一人台词重叠');
    assert.deepEqual(q.issues, []);
  });

  test(`演出《${s.title}》是时间的纯函数`, () => {
    const a = compile(s.S, env), b = compile(s.S, env);
    const ts = [3.3, 41.7, 12.1, 77.7, 12.1, 3.3].map((t) => Math.min(t, a.dur - 1));
    const snap = (r, t) => JSON.stringify(r.order.map((id) => { const p = r.actors[id].pose(t); return [p.sk.head, p.sk.armL.wr, p.sk.armR.wr, p.P.footL, p.face]; }).concat([r.cam.at(t)]));
    const A = ts.map((t) => snap(a, t)); const B = ts.slice().reverse().map((t) => snap(b, t)).reverse();
    assert.deepEqual(A, B); assert.equal(A[0], A[5]); assert.equal(A[2], A[4]);
  });
}

test('静态检查：常见剧本错误会被报出来，并带位置', () => {
  const base = () => JSON.parse(JSON.stringify(shows.find((s) => s.id === 'two-tickets').S));
  const errs = (mut) => { const S = base(); mut(S); return checkScript(S, env).errors.join('\n'); };
  assert.match(errs((S) => { S.set = 'nowhere'; }), /布景|set/);
  assert.match(errs((S) => { S.cast[0].look = 'nobody'; }), /look/);
  assert.match(errs((S) => { S.beats[1].do[0].act = 'teleport'; }), /beats\[1\].*teleport/);
  assert.match(errs((S) => { S.beats[2].do[0].who = 'ghost'; }), /beats\[2\].*ghost/);
  assert.match(errs((S) => { S.beats[1].do[0].prop = 'tiket'; }), /tiket/);
  assert.match(errs((S) => { S.props[0].type = 'sword'; }), /sword/);
  assert.equal(checkScript(base(), env).errors.length, 0);
  assert.match(errs((S) => { S.beats[1].do.unshift({ who: 'all', act: 'gesture', name: 'nod' }); S.beats[1].do[1] = { who: ['xiaoman', 'ghost'], act: 'say', text: '嗯' }; }), /beats\[1\].*do\[1\].*ghost/);
});

test('连续性：手里没有的东西不能递；没有空手不能再拿（给出警告而不是崩溃）', () => {
  const S = { title: 't', set: Object.keys(SETS)[0], cast: [{ id: 'a', look: 'xiaoman', at: 'left' }, { id: 'b', look: 'laozhou', at: 'right' }],
    props: [{ id: 'e', type: 'envelope', holder: 'a' }, { id: 'k', type: 'ticket', holder: 'a', hand: 'L' }, { id: 'c', type: 'cup', at: 'center' }],
    beats: [{ do: [{ who: 'b', act: 'offer', prop: 'e', to: 'a' }, { who: 'a', act: 'pick_up', prop: 'c' }] }] };
  const r = compile(S, env); assert.equal(r.ok, true); assert.ok(r.log.warnings.length >= 2, r.log.warnings.join('|'));
});

test('每个手势都能单独执行', () => {
  for (const g of GESTURES) {
    const S = { title: 'g', set: Object.keys(SETS)[0], cast: [{ id: 'a', look: 'xiaoman', at: 'left' }, { id: 'b', look: 'laozhou', at: 'right' }], props: [{ id: 'c', type: 'cup', holder: 'a' }],
      beats: [{ do: [{ who: 'a', act: 'gesture', name: g, at: 'b' }, { who: 'b', act: 'gesture', name: g, at: 'a' }, { wait: 0.5 }, { who: 'a', act: 'gesture', name: 'lower' }, { who: 'b', act: 'gesture', name: 'relax' }] }] };
    const r = compile(S, env); assert.equal(r.ok, true, g + ': ' + (r.log.errors || []).join());
    for (let t = 0; t < r.dur; t += 0.1) for (const id of r.order) { const p = r.actors[id].pose(t); for (const v of [...p.sk.head, ...p.sk.armL.wr, ...p.sk.armR.wr, ...p.P.footL]) assert.ok(Number.isFinite(v), `${g} 在 t=${t.toFixed(1)} 产生了非有限数`); }
  }
});

test('走位会绕开家具和别的演员', () => {
  const set = SETS.platform_night; const S = { title: 'r', set: 'platform_night', cast: [{ id: 'a', look: 'xiaoman', at: [-1.4, -0.2] }, { id: 'b', look: 'laozhou', at: [-0.6, -0.2] }], props: [],
    beats: [{ do: [{ who: 'a', act: 'walk', to: [1.0, -0.2] }, { who: 'a', act: 'walk', to: [0.6, -1.3] }] }] };
  const r = compile(S, env); assert.equal(r.ok, true);
  let minGap = 9, inBench = 0; const ob = set.obstacles[0];
  for (let t = 0; t < r.dur; t += 1 / 30) { const a = r.actors.a.path.at(t), b = r.actors.b.path.at(t); minGap = Math.min(minGap, Math.hypot(a.x - b.x, a.z - b.z)); if (a.x > ob.x0 + 0.05 && a.x < ob.x1 - 0.05 && a.z > ob.z0 + 0.05 && a.z < ob.z1 - 0.05) inBench++; }
  assert.ok(minGap > 0.3, `穿过了另一个演员（最近 ${minGap.toFixed(2)} m）`); assert.equal(inBench, 0, '穿过了长椅');
});

// —— 以下几条来自模型生成剧本暴露出的真实缺陷（见 shows/gen/README.md、docs/iteration-log.md）——
test('两个人互相从对方手里抢东西（拉扯）不会让求值打转', () => {
  const S = { title: 'tug', set: 'platform_night', cast: [{ id: 'a', look: 'xiaoman', at: 'left' }, { id: 'b', look: 'laozhou', at: 'center' }], props: [{ id: 's', type: 'suitcase', holder: 'b' }],
    beats: [{ do: [{ who: 'a', act: 'take', prop: 's', manner: 'snatch' }, { who: 'b', act: 'take', prop: 's', manner: 'snatch' }, { who: 'a', act: 'take', prop: 's', manner: 'snatch' }, { wait: 0.5 }] }] };
  const q = qaShow(S); assert.equal(q.ok, true); assert.ok(q.metrics.frames > 30);
});

test('同一个门洞：两个人先后下场会排队，不会叠在门口', () => {
  const S = { title: 'door', set: 'platform_night', cast: [{ id: 'a', look: 'xiaoman', at: [-1.0, -0.4] }, { id: 'b', look: 'laozhou', at: [-0.4, -0.4] }], props: [],
    beats: [{ do: [{ cue: 'train' }, { wait: 9 }, { who: 'a', act: 'exit', to: 'train_door' }, { who: 'b', act: 'exit', to: 'train_door', sync: 'with' }] }] };
  const r = compile(S, env); assert.equal(r.ok, true); let minGap = 9;
  for (let t = 0; t < r.dur; t += 1 / 30) { if (r.actors.a.tr.on.at(t) < 0.99 || r.actors.b.tr.on.at(t) < 0.99) continue; const a = r.actors.a.path.at(t), b = r.actors.b.path.at(t); minGap = Math.min(minGap, Math.hypot(a.x - b.x, a.z - b.z)); }
  assert.ok(minGap > 0.35, `两人在门口重叠（最近 ${minGap.toFixed(2)} m）`);
});

test('原地转身：转得越多用时越长（半圈不少于 0.8 秒），跑着起步脚不瞬移', () => {
  const S = { title: 'turn', set: 'platform_night', cast: [{ id: 'a', look: 'xiaoman', at: 'center', facing: 'right' }, { id: 'b', look: 'laozhou', at: 'far_left' }], props: [],
    beats: [{ do: [{ who: 'a', act: 'turn', to: 'left' }, { wait: 0.4 }, { who: 'a', act: 'walk', to: 'right', pace: 'run' }, { wait: 0.4 }] }] };
  const q = qaShow(S); assert.equal(q.ok, true); assert.ok(q.metrics.maxFootSlideCm < 2.0, `脚滑 ${q.metrics.maxFootSlideCm}`);
});

test('手里拿着东西时"抱紧"能演出来（不被静默跳过）', () => {
  const S = { title: 'clutch', set: 'platform_night', cast: [{ id: 'a', look: 'laozhou', at: 'center' }, { id: 'b', look: 'xiaoman', at: 'right' }], props: [{ id: 's', type: 'suitcase', holder: 'a' }],
    beats: [{ do: [{ who: 'a', act: 'gesture', name: 'hug_self', hold: 1 }] }] };
  const r = compile(S, env); assert.equal(r.ok, true); const side = r.props.s.at(0.2).owner.side;
  const y0 = r.actors.a.pose(0.1).sk['arm' + side].wr[1], y1 = r.actors.a.pose(1.0).sk['arm' + side].wr[1]; assert.ok(y1 - y0 > 0.12, `拿着箱子的手应当抬到胸前（抬高了 ${(y1 - y0).toFixed(2)} m）`);
});

test('检查器：脚本写错和检查器自己出错分开报告', async () => {
  const { safeReview } = await import('../tools/generate.mjs');
  assert.match(safeReview(() => JSON.parse('{bad')).r.errors[0], /不是合法的 JSON/);
  const boom = safeReview(() => ({ get cast() { throw new Error('boom'); } })).r; assert.equal(boom.internal, true); assert.match(boom.errors[0], /检查器内部出错/);
});

// —— 表演层 2（小品）——
const duo = (beat, o = {}) => ({ title: 'x', acting: 2, set: 'spring_home', cast: [{ id: 'a', look: 'daliu', at: [-0.4, 0.2] }, { id: 'b', look: 'amei', at: [0.6, 0.7] }, { id: 'c', look: 'nainai', at: [-1.6, 0.2] }], props: [], beats: [{ do: beat }], ...o });

test('选用旧表演层（acting 1–3）的演出，姿态和时间轴与升级前逐帧一致', async () => {
  const { fingerprint, FILE } = await import('../tools/golden.mjs'); const g = JSON.parse(fs.readFileSync(FILE, 'utf8')); const old = shows.filter((s) => !(s.S.acting >= 4));
  assert.equal(old.length, Object.keys(g).length); for (const s of old) assert.equal(fingerprint(s.S), g[s.id], s.id);
});

test('包袱：说完留出笑的时间、有观众笑声、镜头切给指定的人；观众笑完才接下一句', () => {
  const r = compile(duo([{ who: 'a', act: 'say', text: '我就说两句。', to: 'b', punch: 3, react: 'b' }, { who: 'b', act: 'say', text: '一句。', to: 'a' }, { wait: 3 }]), env); assert.equal(r.ok, true);
  assert.ok(r.says[1].t0 - r.says[0].t1 >= 2.0); assert.ok(r.audio.some((x) => x.name === 'audience' && x.t >= r.says[0].t1)); assert.ok(r.shots.some((s) => s.type === 'close' && s.on[0] === 'b' && s.move === 'snap'));
});

test('群体动作按各人的反应快慢错开；旁白时别人不会看过来；抢话压着上一句的尾巴', () => {
  const r = compile(duo([{ who: ['a', 'b', 'c'], act: 'gesture', name: 'startle' }, { wait: 1 }, { who: 'a', act: 'say', text: '她们听不见。', aside: true }, { who: 'b', act: 'say', text: '你说什么？', to: 'a' }, { who: 'a', act: 'say', text: '没有！', to: 'b', cut: true }]), env); assert.equal(r.ok, true);
  const t = Object.fromEntries(r.timeline.filter((x) => x.act === 'gesture').map((x) => [x.who, x.t0])); assert.ok(t.b < t.a && t.a < t.c, JSON.stringify(t));
  const [s0, s1, s2] = r.says; for (const id of ['b', 'c']) assert.ok(!r.actors[id].tr.gazeE.keys.some((k) => k.t0 > s0.t0 && k.t0 < s0.t1), id + ' 在旁白时转头了'); assert.ok(s2.t0 < s1.t1);
});

test('机器人质感：上半身一格一格地动、不眨眼；脚照常走，不滑步', () => {
  const S = duo([{ who: 'a', act: 'robot' }, { who: 'a', act: 'gesture', name: 'wave' }, { who: 'a', act: 'walk', to: [-1.0, 0.8] }, { wait: 5 }]); S.cast.pop(); const r = compile(S, env); assert.equal(r.ok, true); const A = r.actors.a; let still = 0, move = 0, lid = 0;
  for (let t = 1; t < 2.4; t += 1 / 60) { const p = A.pose(t).sk.armR.wr, q = A.pose(t + 1 / 60).sk.armR.wr, p2 = A.pose(t).sk.armL.wr, q2 = A.pose(t + 1 / 60).sk.armL.wr; const v = Math.max(Math.hypot(...p.map((x, i) => x - q[i])), Math.hypot(...p2.map((x, i) => x - q2[i]))) * 60; if (v < 0.03) still++; else if (v > 0.3) move++; }
  for (let t = 2; t < r.dur; t += 1 / 30) lid = Math.max(lid, A.pose(t).face.lid); assert.ok(still > 15 && move > 15, `停 ${still} 动 ${move}`); assert.ok(lid < 0.6, '眨眼了'); assert.ok(qaShow(S).metrics.maxFootSlideCm < 2);
});

test('强颜欢笑：嘴在笑，但会漏出真实情绪，且比真笑更不对称', () => {
  const mk = (hide) => compile(duo([{ wait: 0.5 }, { who: 'a', act: 'feel', emo: 'happy', ...(hide ? { hide } : {}) }, { wait: 9 }]), env).actors.a;
  const f = mk('fear'), h = mk(null); let min = 9, minH = 9; for (let t = 2; t < 9; t += 1 / 30) { min = Math.min(min, f.pose(t).face.smile); minH = Math.min(minH, h.pose(t).face.smile); } assert.ok(f.pose(4).face.squint < h.pose(4).face.squint * 0.4); assert.ok(minH - min > 0.25, `没有漏出来 ${min} ${minH}`);
});

test('下场的人可以再上场；离场期间的动作会警告', () => {
  const r = compile(duo([{ who: 'c', act: 'exit', to: 'off_left' }, { who: 'c', act: 'gesture', name: 'nod' }, { who: 'c', act: 'enter', to: 'left' }, { who: 'c', act: 'say', text: '我又回来了。' }]), env); assert.equal(r.log.warnings.length, 1); assert.equal(r.says.length, 1); assert.ok(r.actors.c.tr.on.at(r.says[0].t0) > 0.9);
});

// —— 表演层 3 ——
const trio = (beat, o = {}) => duo(beat, { acting: 3, ...o });

test('真口型：双唇音字头闭嘴，"啊"张得比"衣""乌"大；说完嘴合上', () => {
  const r = compile(trio([{ wait: 0.5 }, { who: 'a', act: 'say', text: '妈妈买八个面包', to: 'b' }, { who: 'a', act: 'say', text: '他一七五路', to: 'b' }, { wait: 2 }]), env); assert.equal(r.ok, true); const m = r.actors.a.tr.mouth; const [s, q] = r.says;
  for (const y of s.plan.syl) if ('妈买八面包'.includes(y.ch)) assert.ok(m.at(s.t0 + y.t).open < 0.06, `${y.ch} 的字头没有闭嘴 ${m.at(s.t0 + y.t).open}`);
  const o = Object.fromEntries(q.plan.syl.map((y) => [y.ch, m.at(q.t0 + y.t + y.d * 0.4)])); assert.ok(o['他'].open > o['一'].open * 2 && o['他'].open > o['五'].open * 2); assert.ok(o['五'].pucker > 0.5 && o['一'].mouthW > 0.3); assert.ok(Math.abs(m.at(q.t1 + 0.4).open) < 0.02);
});

test('接话：tempo 越快空当越小；反应快的人接得比反应慢的人快；贯口比平常说得快', () => {
  const gap = (who, tempo) => { const S = trio([{ who: 'a', act: 'say', text: '你吃饭了没有？', to: who }, { who, act: 'say', text: '我早就吃过了。', to: 'a' }]); S.beats[0].tempo = tempo; const r = compile(S, env); return r.says[1].t0 - r.says[0].t1; };
  assert.ok(gap('b', 1.6) < gap('b', 1)); assert.ok(gap('b', 1) < gap('c', 1) - 0.1, `${gap('b', 1)} ${gap('c', 1)}`);
  const len = (patter) => { const s = compile(trio([{ who: 'a', act: 'say', text: '有房，有车，会做饭，爱干净。', to: 'b', patter }]), env).says[0]; return s.t1 - s.t0; }; assert.ok(len(true) < len(false) * 0.85);
});

test('步步紧逼：一个往前压，一个往后退，不穿人；队形：一字排开、不换位、不挤', () => {
  const r = compile(trio([{ who: 'a', act: 'press', who2: 'b', steps: 3 }, { wait: 0.5 }]), env); const p0 = r.actors.b.path.at(0), p1 = r.actors.b.path.at(r.dur), a1 = r.actors.a.path.at(r.dur); assert.ok(p1.x > p0.x + 0.4); assert.ok(p1.x - a1.x > 0.45); assert.ok(a1.x > -0.2);
  const S = trio([{ form: 'line' }, { wait: 0.5 }]); const q = qaShow(S); assert.deepEqual(q.issues, []); const f = compile(S, env); const xs = ['c', 'a', 'b'].map((k) => f.actors[k].path.at(f.dur)); assert.ok(xs[1].x - xs[0].x > 0.7 && xs[2].x - xs[1].x > 0.7); for (const k of 'abc') assert.ok(Math.abs(f.actors[k].tr.face.at(f.dur)) < 0.1);
  assert.match(checkScript(trio([{ form: 'blob' }]), env).errors.join(), /form/);
});

test('夹在两个人中间的闲人会自己退到后景', () => {
  const S = trio([{ who: 'c', act: 'say', text: '你听我说一句。', to: 'b' }, { wait: 2 }]); S.cast[0].at = [-0.5, 0.6]; const r = compile(S, env); assert.ok(r.actors.a.path.at(r.dur).z < 0.45, `没有让开 ${r.actors.a.path.at(r.dur).z}`); assert.equal(r.acting.cleared, 1);
});

test('分镜：没写镜头的对白拍会切给说话的人，镜头不短于 1.2 秒；大惊会震镜头但很快停住', () => {
  const L = []; for (let i = 0; i < 6; i++) L.push({ who: 'ab'[i % 2], act: 'say', text: '这句话说得不长也不短。', to: 'ba'[i % 2] }); const r = compile(trio(L), env); const singles = r.shots.filter((s) => s.on && s.on.length === 1); assert.ok(singles.length >= 2); assert.ok(r.shots.every((s) => s.t1 - s.t0 >= 1.2));
  for (const s of singles) assert.ok(r.says.some((q) => (q.who === s.on[0] && Math.abs(q.t0 - 0.12 - s.t0) < 0.05) || (q.to === s.on[0] && s.t0 > q.t0 && s.t0 < q.t1)));
  const k = compile(trio([{ wait: 1 }, { who: 'a', act: 'gesture', name: 'big_take' }, { wait: 2 }]), env); const t = k.C.shakes[0].t; assert.ok(Math.abs(k.cam.at(t + 0.03).ox || 0) > 0.5); assert.ok(!k.cam.at(t + 0.6).ox);
});

test('配音提示：重音时段落在台词之内；机器人腔只标在当时是机器人的台词上；旧演出不带新字段', async () => {
  const { showEvents } = await import('../tools/events.mjs'); const E = (id) => showEvents(shows.find((s) => s.id === id).S, id);
  const e = E('gala-press'); assert.ok(e.says.some((s) => s.stress)); for (const s of e.says) if (s.stress) assert.ok(s.stress[0] >= s.t0 - 0.01 && s.stress[1] <= s.t1 + 0.01 && s.stress[1] > s.stress[0]);
  const b = E('gala-robot').says; assert.ok(b.filter((s) => s.robot).every((s) => s.who === 'ashu')); assert.ok(b.some((s) => s.robot) && b.some((s) => s.who === 'ashu' && !s.robot)); assert.ok(!E('two-tickets').says.some((s) => 'lift' in s || 'robot' in s));
});

// —— 表演层 4 ——
const table = (beat, o = {}) => ({ title: 't', acting: 4, set: 'spring_table', cast: [{ id: 'k', look: 'dou', at: 'seat1', sit: true }, { id: 'g', look: 'nainai', at: 'seat3', sit: true }, { id: 'd', look: 'daliu', at: 'seat4', sit: true }], props: [{ id: 'f', type: 'fish', on: 'turntable' }], beats: [{ do: beat }], ...o });

test('转盘：停下来鱼头正对着那个人；推的人手真的搭在转盘边上；被指到的人往后一缩', () => {
  const r = compile(table([{ wait: 0.5 }, { who: 'g', act: 'spin', at: 'k' }, { wait: 2 }]), env); assert.equal(r.ok, true); assert.deepEqual(r.log.warnings, []); const T = SETS.spring_table.table, k = r.actors.k.path.at(5), sp = r.C.spins[0];
  const want = Math.atan2(k.x - T.x, k.z - T.z), got = r.spin.at(sp.t1 + 0.1); assert.ok(Math.abs(Math.atan2(Math.sin(got - want), Math.cos(got - want))) < 0.02);
  const h = ['armL', 'armR'].map((s) => r.actors.g.pose(sp.t0 + 0.05).sk[s].wr).map((w) => Math.abs(Math.hypot((w[0] - T.x) / T.sx, (w[2] - T.z) / T.sz) - 1)); assert.ok(Math.min(...h) < 0.2, `手离转盘边 ${h}`);
  assert.ok(r.actors.k.pose(sp.t1 + 0.1).P.lean < r.actors.k.pose(sp.t0).P.lean - 0.06);
});

test('围桌坐着：手搁在桌沿上，不穿桌面；夹到别人碗里，碗会多一口；自己吃会嚼', () => {
  const S = table([{ who: 'd', act: 'pick', from: 'fish', to: 'g' }, { who: 'k', act: 'pick', from: 'near' }, { wait: 2.5 }]), r = compile(S, env), T = SETS.spring_table.table; assert.equal(r.bowls.filter((b) => b.seat === 'seat3').length, 1); assert.deepEqual(qaShow(S).issues, []);
  for (let t = 0.2; t < r.dur; t += 0.1) for (const id of r.order) for (const s of ['armL', 'armR']) { const w = r.actors[id].pose(t).sk[s].wr; if (((w[0] - T.x) / T.rx) ** 2 + ((w[2] - T.z) / T.rz) ** 2 < 0.95) assert.ok(w[1] > T.h - 0.02, `${id} 的手穿进桌子 ${w[1].toFixed(2)} @${t.toFixed(1)}`); }
  const c = r.C.chews.find((x) => x.who === 'k'); assert.ok(r.actors.k.pose(c.t0 + 0.8).face.stuff > 0.4); assert.ok(compile({ ...S, set: 'spring_home', cast: S.cast.map((q) => ({ id: q.id, look: q.look, at: 'left' })), props: [] }, env).log.warnings.some((w) => /转盘/.test(w)));
});

test('暗线：只在别人说话时偷吃，自己被搭话、全场定格时不动手；鱼真的变少', () => {
  const S = table([{ who: 'g', act: 'say', text: '今年收成好，大家都辛苦了。', to: 'd' }, { who: 'd', act: 'say', text: '妈，您也辛苦了，多吃一点。', to: 'g' }, { still: 2 }, { who: 'g', act: 'say', text: '豆豆，你怎么不说话呀？', to: 'k' }, { who: 'd', act: 'say', text: '他呀，从来就是这个样子。', to: 'g' }, { wait: 3 }], { threads: [{ who: 'k', do: 'steal', every: 3, bite: 0.4 }] }); const r = compile(S, env); assert.ok(r.C.steals.length >= 1);
  for (const s of r.C.steals) { assert.ok(!r.C.stills.some((q) => q.t0 < s.t1 - 0.5 && q.t1 > s.t0)); assert.ok(!r.says.some((q) => q.to === 'k' && q.t0 < s.t1 - 0.5 && q.t1 > s.t0)); assert.ok(r.says.some((q) => q.who !== 'k' && q.t0 < s.t0 + 1.3 && q.t1 > s.t0)); } assert.ok(r.props.f.at(r.dur).state.eaten > 0.3);
});

test('暗号：眨眼只闭一只；桌下一脚，被踢的人先一颠再抬头找人', () => {
  const r = compile(table([{ wait: 0.5 }, { who: 'g', act: 'signal', to: 'd', how: 'wink' }, { wait: 1 }, { who: 'g', act: 'signal', to: 'd', how: 'kick' }, { wait: 2 }]), env); const w = r.timeline.find((x) => x.act === 'signal'), f = r.actors.g.pose(w.t0 + 0.42).face; assert.ok(Math.abs((f.lidL || 0) - (f.lidR || 0)) > 0.6);
  const k = r.timeline.filter((x) => x.act === 'signal')[1].t0; let hop = 0; for (let t = k; t < k + 0.6; t += 0.03) hop = Math.max(hop, r.actors.d.pose(t).sk.pelvis[1]); assert.ok(hop > r.actors.d.pose(k - 0.1).sk.pelvis[1] + 0.03);
});

test('耳机提词：别人听不见；戴耳机的人跟着默念，念完提词的话立刻照念', () => {
  const S = trio([{ wait: 0.5 }, { who: 'a', act: 'say', ear: 'b', text: '说，叔叔您好，过年好。' }, { who: 'b', act: 'say', echo: true, text: '说，叔叔您好，过年好。', to: 'c' }, { wait: 1 }], { acting: 4 }); const r = compile(S, env), [p, q] = r.says; assert.ok(q.t0 - p.t1 < 0.4); assert.ok(!r.actors.c.tr.gazeE.keys.some((k) => k.t0 > p.t0 && k.t0 < p.t1));
  let m = 0; for (let t = p.t0 + 0.3; t < p.t1; t += 0.05) m = Math.max(m, r.actors.b.tr.mouth.at(t).open); assert.ok(m > 0.1 && m < 0.5, `默念的嘴 ${m}`);
});

test('接话：被问到痛处要停一停，一口否认则抢着答', () => {
  const gap = (x) => { const r = compile(trio([{ who: 'a', act: 'say', text: '钱是不是你拿的？', to: 'b' }, { who: 'b', act: 'say', to: 'a', ...x }], { acting: 4 }), env); return r.says[1].t0 - r.says[0].t1; }; assert.ok(gap({ text: '是我拿的。', tone: 'soft', still: true }) > gap({ text: '不是我！' }) + 0.5);
});

test('自动剪辑：没有跳切、没有碎镜头；包袱响了切给指定的人；剧本写的镜头照办', () => {
  for (const id of ['gala-fish', 'gala-earpiece']) { const r = compile(shows.find((s) => s.id === id).S, env); const L = r.shots; assert.ok(L.filter((s) => s.auto).length > L.length * 0.75);
    L.forEach((s, i) => { if (s.auto && L[i + 1] && L[i + 1].auto) assert.ok(s.t1 - s.t0 >= 1.4, `${id} ${s.t0} 太短`); const n = L[i + 1]; if (n && n.auto) assert.ok(!(n.type === s.type && String(n.on) === String(s.on)), `${id} ${n.t0} 跳切`); }); }
  const r = compile(trio([{ who: 'a', act: 'say', text: '这件事情我可以慢慢解释。', to: 'b', punch: 3, react: 'b' }, { shot: 'close:c' }, { wait: 3 }], { acting: 4 }), env); const p = r.C.punches[0]; assert.ok(r.shots.some((s) => s.on && s.on.includes('b') && s.t0 < p.t + 0.5 && s.t1 > p.t + 1)); assert.ok(r.shots.some((s) => s.type === 'close' && s.on[0] === 'c' && !s.auto));
});

// —— 表演层 5 ——
const mute = (beat, o = {}) => trio(beat, { acting: 5, ...o });

test('哑剧：每个词都能比划、手真的在动、不出声（不进配音）但嘴在动；猜的人头顶是另一个图', async () => {
  const { MIME } = await import('../director/acting5.js');
  for (const w of Object.keys(MIME)) { const r = compile(mute([{ wait: 0.4 }, { who: 'a', act: 'mime', word: w, icon: 'pot', lips: '锅糊了', to: 'b' }, { who: 'b', act: 'guess', icon: 'moon' }, { wait: 1.5 }]), env); assert.deepEqual(r.log.warnings, [], w); assert.equal(r.says.length, 0); const m = r.C.mimes[0]; let mv = 0, open = 0, v = 0;
    for (let t = m.t0; t < m.t1; t += 1 / 30) { const p = r.actors.a.pose(t).sk, q = r.actors.a.pose(t + 1 / 30).sk; const d = Math.max(...['armL', 'armR'].map((k) => Math.hypot(...p[k].wr.map((x, i) => x - q[k].wr[i])))); mv += d; v = Math.max(v, d * 30); open = Math.max(open, r.actors.a.tr.mouth.at(t).open); } assert.ok(mv > 0.4 && open > 0.4 && v < 9, `${w} 动 ${mv.toFixed(2)} 嘴 ${open.toFixed(2)} 手速 ${v.toFixed(1)}`);
    assert.deepEqual(r.bubbles.map((b) => [b.who, b.icon[0], b.kind]), [['a', 'pot', 'say'], ['b', 'moon', 'think']]); }
  const S = mute([{ who: 'a', act: 'mime', word: 'pot', to: 'b' }]); S.props = [{ id: 'l', type: 'lid', holder: 'a' }]; assert.match(compile(S, env).log.warnings.join(), /手里有东西/);
});

test('睡着：闭着眼、有鼾声，别人说话也不看；偷看只睁一只眼且鼾声停住；醒来睁眼', () => {
  const S = mute([{ who: 'c', act: 'sleep', dur: 0.2 }, { wait: 5 }, { who: 'a', act: 'say', text: '小声点，妈睡着了。', to: 'b' }, { who: 'c', act: 'peep', side: 'left', hold: 1.5 }, { wait: 3 }, { who: 'c', act: 'wake' }, { wait: 1 }]), r = compile(S, env); assert.deepEqual(r.log.warnings, []); const A = r.actors.c, s = r.says[0], p = r.C.peeps[0];
  assert.ok(A.pose(s.t0 + 0.5).face.lid > 0.97); assert.ok(!A.tr.gazeE.keys.some((k) => k.t0 > s.t0 && k.t0 < s.t1), '睡着的人转眼看人'); const f = A.pose(p.t0 + 1).face; assert.ok(f.lid + f.lidL < 0.6 && f.lid + f.lidR > 0.97); const sn = r.audio.filter((x) => x.name === 'snore'); assert.ok(sn.length >= 1 && !sn.some((x) => x.t > p.t0 - 0.2 && x.t < p.t1)); assert.ok(A.pose(r.dur - 0.7).face.lid < 0.6);
});

test('手滑：东西颠几下、落到离地很近才捞住，道具不跳变；捞住以后全身定住，东西还在手里', () => {
  const S = mute([{ wait: 0.5 }, { who: 'a', act: 'fumble', prop: 'l', times: 3 }, { wait: 0.5 }]); S.props = [{ id: 'l', type: 'lid', holder: 'a' }]; const r = compile(S, env), f = r.C.fumbles[0]; let lo = 9; for (let t = f.t0; t < f.t1 + 0.2; t += 1 / 60) lo = Math.min(lo, r.props.l.at(t).p[1]); assert.ok(lo < 0.35, `最低 ${lo}`); assert.equal(r.props.l.at(r.dur - 0.5).owner.kind, 'hand');
  assert.equal(r.actors.a.tr.energy.at(f.t1 + 0.5), 0); const q = qaShow(S); assert.deepEqual(q.issues, []);
});

test('照相：快门那一刻全体定格，之前切到相机里、照片亮完之前不切；吸肚子会憋红、会泄', () => {
  const S = mute([{ wait: 5 }, { who: 'a', act: 'gesture', name: 'suck_belly', hold: 4, keep: true }, { wait: 4 }, { who: 'a', act: 'gesture', name: 'belly_pop' }, { photo: 'x' }, { wait: 3 }], { set: 'photo_studio' }), r = compile(S, env), p = r.photos[0]; for (const id of r.order) assert.equal(r.actors[id].tr.energy.at(p.t + 0.2), 0);
  const L = r.shots.find((s) => s.type === 'lens'); assert.ok(L && L.t0 < p.t - 1 && L.t1 > p.t1 - 0.4, JSON.stringify(L)); const A = r.actors.a, g = r.timeline.find((x) => x.arg === 'suck_belly'), b = r.timeline.find((x) => x.arg === 'belly_pop'); assert.ok(A.pose(g.t0 + 1).belly < 0.65); assert.ok(A.pose(g.t0 + 4).face.blush > A.pose(g.t0 + 0.6).face.blush + 0.6); assert.ok(A.pose(b.t0 + 0.09).belly > 1.2);
});

test('自动剪辑（层 5）：特写留给动情的话；大惊先给反应、再给原因；最后一个全身镜头停到落幕', async () => {
  const { measureCut } = await import('../tools/edit.mjs'); for (const id of ['gala-photo', 'gala-hush', 'gala-redpack', 'gala-robot']) { const r = compile(shows.find((s) => s.id === id).S, env), m = measureCut(r); assert.ok(m['动情的话给特写%'] > m['平常的话给特写%'] + 10, id + JSON.stringify(m)); assert.ok(['full', 'lens'].includes(r.shots[r.shots.length - 1].type), id); }
  const r = compile(mute([{ who: 'a', act: 'say', text: '今年总算能歇一歇了，你说是不是。', to: 'b' }, { wait: 3 }, { who: 'b', act: 'gesture', name: 'big_take', at: 'c' }, { wait: 4 }]), env), t = r.timeline.find((x) => x.arg === 'big_take').t0; const { makeCamera, W } = await import('../engine/render.js'); const inFrame = (id, u) => { const q = makeCamera(r.cam.at(u))(r.actors[id].approxHead(u)); return q[0] > 0 && q[0] < W; };
  assert.ok(inFrame('b', t + 0.4) && !inFrame('c', t + 0.4), '先看反应的人'); assert.ok([1.4, 1.8, 2.2, 2.6].some((d) => inFrame('c', t + d)), '再看原因 ' + JSON.stringify(r.shots));
});

test('自动剪辑（层 5）：手滑看得见地面，拉手两个人同框，齐声说话谁也不漏，不留碎镜头', async () => {
  const { makeCamera, W, H } = await import('../engine/render.js'); let nf = 0, nk = 0, nc = 0;
  for (const id of ['gala-photo', 'gala-hush']) { const r = compile(shows.find((s) => s.id === id).S, env), at = (t) => makeCamera(r.cam.at(t)), head = (w, t) => at(t)(r.actors[w].approxHead(t));
    for (const f of r.C.fumbles) { nf++; const h = r.actors[f.who].approxHead(f.t1), g = at(f.t1)([h[0], 0.05, h[2]]); assert.ok(g[1] < H && g[0] > 0 && g[0] < W, `${id} 手滑时看不见地面 ${g}`); }
    for (const k of r.C.contacts) { nk++; const tm = k.t1 - 1.2, ha = ['L', 'R'].flatMap((x) => ['L', 'R'].map((y) => { const u = r.actors[k.a].handPos(x, tm), v = r.actors[k.b].handPos(y, tm); return Math.hypot(...u.map((c, i) => c - v[i])); })); assert.ok(Math.min(...ha) < 0.15, `${id} 说是拉手，两只手差 ${Math.min(...ha).toFixed(2)} 米`); const t = (k.t0 + k.t1) / 2 - 0.8; for (const w of [k.a, k.b]) { const q = head(w, t); assert.ok(q[0] > 0 && q[0] < W, `${id} ${w} 被拉手时在画外`); } }
    const S = r.says; for (const s of S) { const g = S.filter((q) => q.text === s.text && Math.abs(q.t0 - s.t0) < 0.6); if (g.length < 3 || g[0] !== s) continue; nc++; const t = s.t0 + 1.1; if (t < s.t1) for (const q of g) { const x = head(q.who, t); assert.ok(x[0] > 0 && x[0] < W, `${id} “${s.text}” 漏了 ${q.who}`); } }
    for (const s of r.shots.slice(0, -1)) assert.ok(s.t1 - s.t0 > 0.9, `${id} 碎镜头 ${JSON.stringify(s)}`); }
  assert.ok(nf >= 1 && nk >= 1 && nc >= 3, `${nf} ${nk} ${nc}`);
});

test('源码里没有被行尾注释吞掉的语句（这个错让"动情给特写"的规则沉睡了一整轮）', () => {
  for (const d of ['director', 'engine']) for (const f of fs.readdirSync(d)) fs.readFileSync(`${d}/${f}`, 'utf8').split('\n').forEach((l, i) => { const m = /;\s*\/\/ [^;]*?[一-鿿] (if|for|const|let) ?[({\w][^\n]*;/.exec(l.replace(/`[^`]*`/g, '')); assert.ok(!m, `${d}/${f}:${i + 1} ${m && m[0].slice(0, 90)}`); });
});

// —— 表演层 6 ——
const dough = (beat, o = {}) => ({ title: 'd', acting: 6, set: 'spring_dough', cast: [{ id: 'k', look: 'xiaobei', at: 'seat1', sit: true }, { id: 'm', look: 'amei', at: 'seat3', sit: true }], props: [], beats: [{ do: [{ who: 'k', act: 'work', do: 'wrap', clumsy: true }, { who: 'm', act: 'work', do: 'wrap' }, { wait: 5 }, ...beat] }], ...o });
const handSpeed = (r, id, t) => Math.max(...['armL', 'armR'].map((s) => { const p = r.actors[id].pose(t).sk[s].wr, q = r.actors[id].pose(t + 1 / 30).sk[s].wr; return Math.hypot(...p.map((v, i) => v - q[i])) * 30; }));

test('手里有活：说话时手不停；被一句话打中，手停住，别人的手跟着停；回过神来比刚才更快', () => {
  const S = dough([{ who: 'm', act: 'say', text: '今年，工作忙不忙？', to: 'k', stress: '工作', hit: 'k', ripple: true, hitHold: 2 }, { wait: 9 }]), r = compile(S, env); assert.deepEqual(r.log.warnings, []); assert.deepEqual(qaShow(S).issues, []); const h = r.C.hits[0]; const avg = (id, a, b) => { let s = 0, n = 0; for (let t = a; t < b; t += 1 / 15) { s += handSpeed(r, id, t); n++; } return s / n; };
  assert.ok(avg('k', 2.5, h.t - 0.3) > 0.08, '干活时手应该在动'); assert.ok(avg('k', h.t + 0.4, h.t1 - 0.1) < 0.05, `被打中时手没停 ${avg('k', h.t + 0.4, h.t1 - 0.1)}`); const w = r.works.find((x) => x.who === 'm').halts.find((x) => x.why === 'ripple'); assert.ok(w && w.t0 > h.t, '别人的手应当晚一点停');
  const per = (id, a, b) => { const L = r.works.find((x) => x.who === id).steps.filter((s) => s.t > a && s.t < b); return L.length / (b - a); }; assert.ok(per('k', h.t1 + 0.5, h.t1 + 3.8) > per('k', 1.5, h.t - 0.3) * 1.25, '回过神来应当更快'); assert.ok(r.made.length >= 3);
});

test('包进去、咬出来：硬币进了饺子就看不见，咬到时全身一停，硬币回到手里', () => {
  const S = dough([{ who: 'k', act: 'take_out', prop: 'c' }, { who: 'k', act: 'tuck', prop: 'c' }, { wait: 1 }, { who: 'k', act: 'work', off: true }, { who: 'm', act: 'work', off: true }, { cue: 'gather' }, { wait: 1.2 }, { who: 'm', act: 'bite', prop: 'c' }, { wait: 1.5 }], { props: [{ id: 'c', type: 'coin', holder: 'k', in: 'pocket' }, { id: 'x', type: 'coin', at: [0, 0] }] }), r = compile(S, env); assert.deepEqual(r.log.warnings, []); assert.deepEqual(qaShow(S).issues, []); const k = r.C.tucks[0], b = r.C.bites[0]; assert.equal(r.props.c.at((k.t1 + b.t) / 2).vis, 0); assert.equal(r.actors.m.tr.energy.at(b.t + 0.4), 0); const o = r.props.c.at(b.t1).owner; assert.equal(o.actor, 'm');
  assert.match(compile(dough([{ who: 'm', act: 'bite', prop: 'x' }], { props: [{ id: 'x', type: 'coin', at: [0, 0] }] }), env).log.warnings.join(), /tuck/);
});

test('三句半：每个字落在半拍上，下一个人从小节头接，锣敲在拍点上，不说话的人也跟着拍子颠', () => {
  const r = compile(shows.find((s) => s.id === 'gala-ten').S, env); let n = 0; for (const g of r.C.grooves) { const V = r.says.filter((s) => s.verse && s.t0 >= g.t0 && s.t0 < g.t1); assert.ok(V.length >= 4); const off = (t, u) => { const x = (t - g.t0) / (g.b * u); return Math.abs(x - Math.round(x)) * g.b * u; };
    for (const s of V) { n++; assert.ok(off(s.t0, 1) < 0.01, `“${s.text}” 没踩在拍上`); for (const y of s.plan.syl) assert.ok(off(s.t0 + y.t, 0.5) < 0.01); } for (const t of r.C.gongs.filter((t) => t > g.t0 && t < g.t1)) assert.ok(off(t, 1) < 0.01); for (let i = 1; i < 4; i++) assert.ok(V[i].t0 >= V[i - 1].t1 - 0.01); const id = V[3].who, t0 = V[0].t0; let lo = 9, hi = -9; for (let t = t0; t < V[2].t1; t += 0.03) { const y = r.actors[id].tr.hipDy.at(t); lo = Math.min(lo, y); hi = Math.max(hi, y); } assert.ok(hi - lo > 0.02, '等着的人没跟着颠'); } assert.ok(n >= 12);
});

test('倒数：一秒一个数，和大屏上的数字对得上', async () => {
  const { boardText } = await import('../sets/gala_stage.js'); const r = compile(shows.find((s) => s.id === 'gala-ten').S, env), s = r.says.find((x) => x.count); const D = '十九八七六五四三二一'; assert.equal(s.plan.syl.length, 10); s.plan.syl.forEach((y, i) => { assert.equal(y.ch, D[i]); const t = s.t0 + y.t + 0.2; assert.equal(+boardText({ cue: (n) => (n in r.cues ? t - r.cues[n] : -1) }), 10 - i, `第 ${i} 个数和屏幕对不上`); });
});

test('嘘、哈哈、唉是真的声音，不交给配音念字；正常台词不受影响', async () => {
  const { voxOf } = await import('../director/acting6.js'); assert.equal(voxOf('嘘——！'), 'shh'); assert.equal(voxOf('哈哈哈！'), 'laugh'); for (const t of ['哎？小北呢？', '哎呀！', '哎哟！硬币！', '好！']) assert.equal(voxOf(t), null, t);
  const { showEvents } = await import('../tools/events.mjs'); const e = showEvents(shows.find((s) => s.id === 'gala-hush').S, 'gala-hush'); assert.ok(e.sfx.some((x) => x.name === 'shh')); assert.ok(!e.says.some((x) => /^嘘/.test(x.text)));
});

test('自动剪辑（层 6）：大家一起看什么，就给什么；手停的那一下看得见手；焦点总在镜头点名的人身上', async () => {
  const { makeCamera, W, H } = await import('../engine/render.js'); let n = 0, ok = 0, hn = 0, hok = 0; const { lookAt } = await import('../director/camera.js');
  for (const id of ['gala-coin', 'gala-ten']) { const r = compile(shows.find((s) => s.id === id).S, env), at = (t) => makeCamera(r.cam.at(t)); const J = r.C.timeline.filter((x) => x.act === 'look' && ['ceiling', 'clock'].includes(x.arg)); const ts = [...new Set(J.map((x) => Math.round(x.t0 / 2)))]; void ts; let last = -9; for (const x of J) { if (x.t0 - last < 3) continue; last = x.t0; n++; for (const d of [1, 1.5, 2]) { const t = x.t0 + d, q = at(t)(lookAt(r.C, x.arg, t)); if (q[0] > 0 && q[0] < W && q[1] > 0 && q[1] < H) { ok++; break; } } }
    for (const h of r.C.hits) if (r.works.some((w) => w.who === h.who && w.t0 < h.t && w.t1 > h.t)) { hn++; const t = (h.t + h.t1) / 2, q = at(t)(r.actors[h.who].handPos('R', t)); if (q[0] > 0 && q[0] < W && q[1] < H - 40) hok++; } }
  assert.ok(n >= 3 && ok === n, `${ok}/${n}`); assert.ok(hn >= 1 && hok === hn, `${hok}/${hn}`);
});

test('整台晚会：顺序表里的每个节目和每段报幕都在，能编译、质检无问题，报幕念的就是下一个节目的名字', () => {
  const G = JSON.parse(fs.readFileSync('shows/gala.json', 'utf8')); assert.equal(G.order.length, 10); const ids = shows.filter((s) => s.id.startsWith('gala-')).map((s) => s.id).sort(); assert.deepEqual(G.order.map((o) => o.show).sort(), ids);
  for (const o of G.order) { const L = JSON.parse(fs.readFileSync(`shows/${o.link}.json`, 'utf8')), q = qaShow(L); assert.ok(q.ok); assert.deepEqual(q.warnings, []); assert.deepEqual(q.issues, []); assert.ok(q.metrics.dur < 20); const title = shows.find((s) => s.id === o.show).S.title; assert.ok(L.beats[0].do.some((x) => x.act === 'say' && x.text.includes(`《${title}》`)), o.link); }
});
