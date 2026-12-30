// 角色个性：同一个动词，不同的人做出来不一样。只在剧本写了 "acting": 2 时启用（旧演出的时间轴和声音不受影响）。
//   react    听到/看到一件事之后多久才有反应（秒）——几个人的反应自然错开，像多米诺
//   amp      手势幅度      talk  说话时带手势的频率 0..1     style 说话手势的偏好
//   stance   站着不动时的身体（加在情绪体态上）            hang  手自然垂下时的位置 [前,上,外]
//   habits   闲下来时的小习惯（手势名）                     blink 眨眼间隔的倍数   sway 重心漂移的倍数
// 以下只在 acting ≥ 3 时起作用：
//   walk     走路的味道：各项步态参数的倍数（sway 左右晃、bob 起伏、stride 步幅、arm 摆臂、lift 抬脚）+ speed 速度倍数 + lean 走路时的前倾
//   seat     坐下时的身体（加在情绪体态上）
//   brow     惯用的那条眉毛：情绪越大越往上挑（正 = 画左，负 = 画右）
// 剧本里可以按角色覆盖：cast[].persona = { "talk": 0.2, "react": 0.6, ... }
const BASE = { react: 0.26, amp: 1, talk: 0.55, style: ['palm', 'chop'], stance: {}, hang: null, habits: [], blink: 1, sway: 1, walk: {}, seat: {}, brow: 0 };
export const PERSONA = {
  daliu: { react: 0.34, amp: 1.12, talk: 0.75, style: ['chop', 'big', 'palm'], stance: { lean: -0.07, bend: -0.03 }, hang: [0.07, -0.37, 0.12], habits: ['rub_belly', 'scratch_head'], sway: 1.5, walk: { sway: 2.1, bob: 1.3, stride: 0.92, arm: 1.6, lean: -0.05 }, seat: { lean: -0.13 }, brow: 0.3 },
  amei: { react: 0.14, amp: 1.1, talk: 0.85, style: ['chop', 'point', 'palm'], stance: { lean: 0.03, hipSide: 0.012, side: -0.02 }, hang: [0.08, -0.37, 0.07], habits: ['smooth_apron', 'hand_on_hip_beat'], sway: 0.8, blink: 0.9, walk: { stride: 0.9, bob: 0.8, arm: 1.25, speed: 1.12, lean: 0.03 }, seat: { lean: 0.03, bend: -0.03 }, brow: -0.35 },
  nainai: { react: 0.52, amp: 0.8, talk: 0.6, style: ['palm'], stance: { lean: 0.1, bend: 0.13, headPitch: -0.12 }, hang: [0.13, -0.34, -0.01], habits: ['hands_folded', 'nod_slow'], blink: 1.2, sway: 0.7, walk: { sway: 1.5, arm: 0.5, stride: 0.9 }, seat: { bend: 0.08, headPitch: -0.08 } },
  dou: { react: 0.1, amp: 1.25, talk: 0.8, style: ['big', 'point'], stance: { lean: 0.02, headPitch: -0.06 }, hang: [0.0, -0.38, 0.13], habits: ['bounce', 'swing_arms'], sway: 2.4, blink: 0.8, walk: { bob: 2, lift: 1.5, arm: 1.6, speed: 1.12 }, seat: { bend: 0.06, side: 0.03 }, brow: 0.25 },
  xiaoman: { react: 0.18, amp: 1, talk: 0.6, style: ['palm', 'point'], stance: { hipSide: -0.008, headRoll: 0.03 }, habits: ['tuck_hair', 'swing_arms'], walk: { bob: 1.2, arm: 1.1 }, seat: { bend: 0.04 }, brow: 0.2 },
  ashu: { react: 0.3, amp: 0.75, talk: 0.35, style: ['palm'], stance: { bend: 0.08, shrug: 0.14, headPitch: 0.03 }, hang: [0.05, -0.39, 0.02], habits: ['push_glasses', 'scratch_head'], sway: 0.8, walk: { arm: 0.5, bob: 1.2, stride: 0.95, lean: 0.03 }, seat: { bend: 0.12, shrug: 0.1 } },
  laozhou: { react: 0.42, amp: 0.8, talk: 0.3, style: ['chop'], stance: { bend: 0.07, lean: 0.02 }, habits: ['hands_folded'], sway: 0.6, blink: 1.2, walk: { sway: 1.6, arm: 0.7 }, seat: { bend: 0.07 }, brow: -0.15 },
  xiaohe: { react: 0.22, amp: 0.85, talk: 0.5, style: ['palm'], stance: { headRoll: 0.05 }, habits: ['tuck_hair', 'hands_folded'], walk: { bob: 1.2, stride: 0.92, arm: 0.8 }, seat: { bend: 0.03, headRoll: 0.03 } },
  alan: { react: 0.2, amp: 0.8, talk: 0.4, style: ['chop'], stance: { lean: -0.02, bend: -0.03 }, habits: ['hands_folded'], sway: 0.5, walk: { sway: 0.4, bob: 0.6, stride: 1.08, arm: 1.2, speed: 1.14, lean: 0.02 }, seat: { bend: -0.05 }, brow: -0.4 },
  xiaobei: { react: 0.38, amp: 1.05, talk: 0.65, style: ['palm', 'big'], stance: { lean: -0.05, hipSide: 0.02, side: 0.03, bend: 0.05 }, hang: [0.0, -0.39, 0.1], habits: ['scratch_head', 'swing_arms'], sway: 1.3, walk: { sway: 2, bob: 1.4, arm: 1.5, speed: 0.93, lean: -0.05 }, seat: { lean: -0.16, twist: 0.12 }, brow: 0.3 },
};
export function personaOf(look, override) { const p = PERSONA[look] || {}; return { ...BASE, ...p, ...(override || {}), stance: { ...(p.stance || {}), ...((override && override.stance) || {}) } }; }
