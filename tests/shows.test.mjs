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
    const gala = s.S.acting >= 2; assert.ok(m.dur >= 55 && m.dur <= (gala ? 230 : 125), `时长 ${m.dur}s 超出范围（短剧 60–120s，小品可到 230s）`);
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

test('选用旧表演层（acting 1、2）的演出，姿态和时间轴与升级前逐帧一致', async () => {
  const { fingerprint, FILE } = await import('../tools/golden.mjs'); const g = JSON.parse(fs.readFileSync(FILE, 'utf8')); const old = shows.filter((s) => !(s.S.acting >= 3));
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
