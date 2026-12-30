# -*- coding: utf-8 -*-
"""点状音效（拟音）：脚步、衣料、纸、呼气/叹气、口哨/远处汽笛、搓手、笑、拍手、啜饮、
闷响、轻敲、提起、挥动、吱呀……全部用噪声/正弦程序合成。
每个生成器返回单声道数组，峰值归一到 1；实际电平由 GAINS 表决定（都很轻，只是托住画面）。"""
import math
import numpy as np
from . import dsp
from .dsp import SR

# 各音效的峰值电平 (dBFS，母带归一之前)。台词峰值大约在 -8 dBFS。
GAINS = {
    'step': -19, 'cloth': -24, 'paper': -23, 'breath': -23, 'sigh': -20, 'whistle': -19, 'rub': -25,
    'laugh': -20, 'clap': -15, 'sip': -24, 'thud': -13, 'tap': -20, 'lift': -19, 'whoosh': -21,
    'creak': -22, 'stomp': -13, 'click': -24, 'door': -17, 'thunder': -11, 'sneeze': -16,
    'audience': -19, 'applause': -18, 'knock': -15, 'beep': -25, 'growl': -17, 'firework': -20, 'cough': -20,
    'snore': -24, 'shh': -21, 'coin': -21, 'crunch': -18, 'roll': -33, 'gong': -15, 'flap': -26, 'shutter': -16, 'pop': -17, 'clang': -12,
    'spin': -23, 'clink': -21, 'chop': -27, 'static': -22,
}


def _n(t):
    return dsp.secs(t)


def _norm(x):
    return x / (np.max(np.abs(x)) + 1e-9)


def _t(n):
    return np.arange(n) / SR


def _bell(n, centre=0.4, width=0.25):
    u = np.linspace(0, 1, n)
    return np.exp(-0.5 * ((u - centre) / width) ** 2)


# ---------- 脚步 ----------
def step(rng, surface='hard', k=1.0, heavy=0.5):
    """一步。surface: snow(踩雪咯吱) / wet(湿地) / wood(木地板) / hard(硬地)。heavy 0..1 越大越沉。"""
    if surface == 'snow':
        n = _n(rng.uniform(0.17, 0.23))
        t = _t(n)
        # 两段受力：脚跟压实 + 前掌碾过；颗粒感来自稀疏随机脉冲调幅
        e = np.exp(-0.5 * ((t - 0.035) / 0.022) ** 2) + 0.65 * np.exp(-0.5 * ((t - 0.105) / 0.035) ** 2)
        g = np.abs(rng.standard_normal(n)) * (rng.random(n) < 0.03)
        g = dsp.lp(g, 420, 1)
        g = g / (np.max(g) + 1e-9)
        crunch = dsp.bp(dsp.noise(n, rng), 650 - 150 * heavy, 4600 - 900 * heavy, 2) * e * (0.3 + 1.2 * g)
        squeak = dsp.reson(dsp.noise(n, rng), rng.uniform(1300, 2100), 7) * e * g * 0.5
        f = np.linspace(72, 48, n) * (1 - 0.15 * heavy)
        thump = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t / 0.035) * (0.35 + 0.35 * heavy)
        x = crunch + squeak + thump
        x = dsp.lp(x, 6500, 1)
    else:
        n = _n(0.22)
        t = _t(n)
        if surface == 'wood':
            fc, ft, dt, dc = 950, 135, 0.055, 0.012
        elif surface == 'wet':
            fc, ft, dt, dc = 1500, 105, 0.04, 0.008
        else:
            fc, ft, dt, dc = 1900, 110, 0.04, 0.007
        fc *= rng.uniform(0.85, 1.15) * (1 - 0.2 * heavy)
        click = dsp.reson(dsp.noise(n, rng) * np.exp(-t / 0.002), fc, 4) * 2.0
        click += dsp.bp(dsp.noise(n, rng), 400, 3000, 1) * np.exp(-t / dc) * 0.5
        thump = np.sin(2 * math.pi * ft * (1 - 0.1 * heavy) * t) * np.exp(-t / dt) * (0.6 + 0.5 * heavy)
        x = click + thump
        if surface == 'wet':
            sp = dsp.bp(dsp.noise(n, rng), 1600, 7500, 1) * env_delay(t, 0.012, 0.055) * 0.7
            x = x + sp
    return dsp.fade(_norm(x), 0.001, 0.02) * float(np.clip(k, 0.3, 1.6))


def env_delay(t, start, decay):
    e = np.where(t >= start, np.exp(-(t - start) / decay), 0.0)
    return e


# ---------- 衣料 / 纸 ----------
def cloth(rng, ev):
    d = float(ev.get('dur') or rng.uniform(0.38, 0.52))
    n = _n(d)
    e = np.zeros(n)
    for _ in range(int(rng.integers(2, 4))):
        e += rng.uniform(0.5, 1.0) * _bell(n, rng.uniform(0.2, 0.8), rng.uniform(0.07, 0.16))
    fc = np.interp(np.linspace(0, 1, n), [0, 0.4, 1], [rng.uniform(700, 1000), rng.uniform(1500, 2100), rng.uniform(800, 1100)])
    x = dsp.sweep_bp(dsp.noise(n, rng, 'pink'), fc, width_oct=1.6, bands=6, fmin=400, fmax=3600)
    x *= e * (0.7 + 0.3 * dsp.smooth_random(n, 35, rng))
    return dsp.fade(_norm(x), 0.01, 0.03)


def paper(rng, ev):
    d = float(ev.get('dur') or rng.uniform(0.28, 0.4))
    n = _n(d)
    t = _t(n)
    e = np.zeros(n)
    for _ in range(int(rng.integers(2, 4))):
        c = rng.uniform(0.02, d * 0.75)
        e += rng.uniform(0.4, 1.0) * np.where(t >= c, np.exp(-(t - c) / rng.uniform(0.015, 0.04)), 0)
    spikes = (rng.random(n) < 0.004) * rng.random(n)
    crack = dsp.reson(spikes, rng.uniform(3200, 5200), 3) * 6
    x = dsp.bp(dsp.noise(n, rng), 1900, 9000, 2) * e + crack * _bell(n, 0.4, 0.3)
    return dsp.fade(_norm(x), 0.002, 0.03)


# ---------- 呼气 / 叹气 / 啜饮 / 笑 ----------
def _formants(x, fs, qs, gs):
    y = np.zeros(len(x))
    for f, q, g in zip(fs, qs, gs):
        y += dsp.reson(x, f, q) * g
    return y


def breath(rng, ev, voice=None):
    """往手上呵气：带一点 “哈” 共振峰的气声。"""
    s = _vt(voice)
    d = float(ev.get('dur') or 0.75)
    n = _n(d)
    src = dsp.noise(n, rng, 'pink')
    x = _formants(src, [850 * s, 1500 * s, 2700 * s], [3, 4, 4], [1.0, 0.7, 0.35]) + dsp.hp(src, 3000, 1) * 0.12
    e = dsp.env_ahd(n, 0.14, d * 0.25, d * 0.22)
    return dsp.fade(_norm(dsp.hp(x * e, 250, 1)), 0.01, 0.05)


def sigh(rng, ev, voice=None):
    """叹气：较长的呼气，共振峰缓缓下滑（噪声为主，不加嗓音）。"""
    s = _vt(voice)
    d = float(ev.get('dur') or 1.15)
    n = _n(d)
    src = dsp.noise(n, rng, 'pink')
    f1 = np.geomspace(1000 * s, 620 * s, n)
    x = dsp.sweep_bp(src, f1, width_oct=1.0, bands=6) + 0.45 * dsp.sweep_bp(src, f1 * 2.1, width_oct=0.9, bands=6)
    x += dsp.bp(src, 2500, 5000, 1) * 0.08
    e = dsp.env_ahd(n, 0.16, 0.12, d * 0.3) * (0.9 + 0.1 * dsp.smooth_random(n, 12, rng))
    return dsp.fade(_norm(dsp.hp(x * e, 200, 1)), 0.01, 0.08)


def sip(rng, ev, voice=None):
    d = float(ev.get('dur') or 0.36)
    n = _n(d)
    fc = np.geomspace(900, 3000, n)
    x = dsp.sweep_bp(dsp.noise(n, rng), fc, width_oct=0.8, bands=6)
    trem = 0.6 + 0.4 * np.sin(2 * math.pi * 38 * _t(n) + rng.uniform(0, 6))
    return dsp.fade(_norm(x * trem * _bell(n, 0.45, 0.25)), 0.01, 0.03)


def _vt(voice):
    """声道缩放：女声共振峰略高、男声略低。"""
    g = (voice or {}).get('gender')
    return 1.13 if g == 'female' else (0.9 if g == 'male' else 1.0)


def laugh(rng, ev, voice=None):
    """轻笑：几下 “哈”——气声为主，叠一点带共振峰的嗓音脉冲。合成的笑声很难自然，所以电平压得很低。"""
    s = _vt(voice)
    f0 = 235.0 if (voice or {}).get('gender') == 'female' else 128.0
    d = float(ev.get('dur') or 0.6)
    k = max(2, int(round(d / 0.2)))
    n = _n(k * 0.2 + 0.1)
    out = np.zeros(n)
    for i in range(k):
        m = _n(0.15)
        t = _t(m)
        e = dsp.env_ahd(m, 0.012, 0.03, 0.05)
        f = f0 * (1.12 - 0.07 * i) * (1 - 0.25 * t / 0.15)
        ph = 2 * math.pi * np.cumsum(f) / SR
        glot = sum(np.sin(h * ph) / h ** 1.3 for h in range(1, 14))
        v = _formants(glot, [800 * s, 1250 * s, 2600 * s], [5, 6, 6], [1, 0.6, 0.25])
        a = _formants(dsp.noise(m, rng, 'pink'), [900 * s, 1500 * s], [3, 3], [1, 0.6])
        seg = (_norm(v) * 0.45 + _norm(a) * 0.8) * e * (1.0 - 0.12 * i)
        i0 = _n(i * 0.2)
        out[i0:i0 + m] += seg
    return dsp.fade(_norm(out), 0.005, 0.03)


# ---------- 口哨 / 汽笛 ----------
def whistle(rng, ev, voice=None, ctx=None):
    """无人物(who)且布景有列车时：远处的列车汽笛（三音和弦，低通+长混响，像隔着山谷）；
    否则是人吹的口哨。汽笛的音高取自配乐的调（主和弦），不会和音乐打架。"""
    ctx = ctx or {}
    if ev.get('who') is None and ctx.get('whistle', 'train') == 'train':
        d = float(ev.get('dur') or 1.9)
        n = _n(d)
        t = _t(n)
        tonic = ctx.get('tonic_midi', 62)
        minor = ctx.get('minor', True)
        notes = [tonic - 5, tonic, tonic + (3 if minor else 4)]      # 5,-1-,3
        x = np.zeros(n)
        for j, m in enumerate(notes):
            f0 = 440 * 2 ** ((m - 69) / 12)
            f = f0 * (1 - 0.03 * np.exp(-t / 0.12)) * (1 + 0.002 * np.sin(2 * math.pi * 4.3 * t + j))
            ph = 2 * math.pi * np.cumsum(f) / SR
            x += sum(np.sin(h * ph + j) / h ** 1.25 for h in range(1, 9)) * (1.0 if j else 0.8)
        e = dsp.env_ahd(n, 0.22, d - 0.9, 0.3) * (0.92 + 0.08 * dsp.smooth_random(n, 6, rng))
        x = dsp.lp(x * e, 1500, 2)
        # 一次较长的回声
        y = np.concatenate([x, np.zeros(_n(0.9))])
        dly = _n(0.41)
        y[dly:dly + n] += dsp.lp(x, 900, 1) * 0.28
        return dsp.fade(_norm(y), 0.02, 0.2)
    d = float(ev.get('dur') or 0.7)
    n = _n(d)
    t = _t(n)
    f = np.interp(t, [0, d * 0.35, d], [1250, 1750, 1500]) * (1 + 0.006 * np.sin(2 * math.pi * 5.5 * t))
    x = np.sin(2 * math.pi * np.cumsum(f) / SR) + dsp.sweep_bp(dsp.noise(n, rng), f, 0.3, 5) * 0.5
    return dsp.fade(_norm(x * _bell(n, 0.45, 0.3)), 0.03, 0.08)


# ---------- 其它 ----------
def rub(rng, ev):
    d = float(ev.get('dur') or 1.0)
    k = max(2, int(d / 0.19))
    n = _n(k * 0.19 + 0.05)
    out = np.zeros(n)
    for i in range(k):
        m = _n(0.17)
        seg = dsp.bp(dsp.noise(m, rng), 1300 + 500 * (i % 2), 5200, 1) * _bell(m, 0.5, 0.22) * rng.uniform(0.7, 1.0)
        i0 = _n(i * 0.19)
        out[i0:i0 + m] += seg
    return dsp.fade(_norm(out), 0.01, 0.03)


def clap(rng, ev):
    n = _n(0.25)
    t = _t(n)
    x = dsp.bp(dsp.noise(n, rng), 900, 3600, 2) * np.exp(-t / 0.018)
    for dl, g in ((0.011, 0.35), (0.023, 0.2), (0.037, 0.12)):
        i = _n(dl)
        x[i:] += dsp.bp(dsp.noise(n - i, rng), 800, 2800, 1) * np.exp(-t[:n - i] / 0.02) * g
    return dsp.fade(_norm(x), 0.0005, 0.03)


def thud(rng, ev):
    n = _n(0.4)
    t = _t(n)
    f = 52 + 38 * np.exp(-t / 0.03)
    x = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-t / 0.085)
    x += dsp.lp(dsp.noise(n, rng), 420, 2) * np.exp(-t / 0.03) * 0.8
    x += dsp.bp(dsp.noise(n, rng), 500, 1800, 1) * np.exp(-t / 0.012) * 0.25
    return dsp.fade(_norm(x), 0.001, 0.05)


def tap(rng, ev):
    n = _n(0.16)
    t = _t(n)
    src = dsp.noise(n, rng) * np.exp(-t / 0.0015)
    x = dsp.reson(src, rng.uniform(950, 1250), 6) + 0.5 * dsp.reson(src, rng.uniform(2100, 2600), 8)
    x += np.sin(2 * math.pi * 185 * t) * np.exp(-t / 0.02) * 0.02
    return dsp.fade(_norm(x), 0.0005, 0.03)


def lift(rng, ev):
    """提起箱子：一下衣料摩擦 + 提手轻响 + 很轻的一声离地。"""
    n = _n(0.7)
    x = np.zeros(n)
    c = cloth(rng, {'dur': 0.34})
    x[:len(c)] += c * 0.7
    for at in (0.12, 0.2):
        k = tap(rng, {})
        i = _n(at)
        x[i:i + len(k)] += dsp.hp(k, 1500, 1) * 0.35
    th = thud(rng, {})
    i = _n(0.26)
    m = min(len(th), n - i)
    x[i:i + m] += th[:m] * 0.45
    return dsp.fade(_norm(x), 0.005, 0.05)


def whoosh(rng, ev):
    d = float(ev.get('dur') or 0.42)
    n = _n(d)
    fc = np.interp(np.linspace(0, 1, n), [0, 0.5, 1], [350, 2400, 800])
    x = dsp.sweep_bp(dsp.noise(n, rng, 'pink'), fc, width_oct=1.2, bands=7) * _bell(n, 0.48, 0.2)
    return dsp.fade(_norm(x), 0.02, 0.05)


def creak(rng, ev):
    """门/盖子吱呀：粘滑摩擦——脉冲率缓慢变化的脉冲串激励几个木质共振。"""
    d = float(ev.get('dur') or 0.5)
    n = _n(d)
    rate = np.interp(np.linspace(0, 1, n), [0, 0.5, 1], [38, 62, 45]) * (1 + 0.08 * dsp.smooth_random(n, 9, rng))
    ph = np.cumsum(rate) / SR
    pulses = np.diff(np.floor(ph), prepend=0.0)
    src = dsp.lp(pulses, 5000, 1)
    x = _formants(src, [620, 1480, 2650], [12, 14, 14], [1.0, 0.7, 0.4])
    return dsp.fade(_norm(x * _bell(n, 0.5, 0.3)), 0.02, 0.08)


def stomp(rng, ev, ctx=None):
    a = thud(rng, ev)
    b = step(rng, (ctx or {}).get('surface', 'hard'), 1.2, 0.8)
    n = max(len(a), len(b))
    x = np.zeros(n)
    x[:len(a)] += a
    x[:len(b)] += b * 0.6
    return _norm(x)


def click(rng, ev):
    """开关“嗒”一声：两下极短的塑料共振。"""
    n = _n(0.09)
    t = _t(n)
    x = np.zeros(n)
    for at, f, g in ((0.0, 2600, 1.0), (0.018, 3900, 0.6)):
        i = _n(at)
        m = n - i
        src = dsp.noise(m, rng) * np.exp(-t[:m] / 0.0008)
        x[i:] += dsp.reson(src, f * rng.uniform(0.9, 1.1), 7) * g
    return dsp.fade(_norm(x), 0.0003, 0.02)


def door(rng, ev):
    """开门：门把手“咔哒” + 合页轻轻吱呀 + 门扇带动的低频。"""
    n = _n(0.95)
    x = np.zeros(n)
    k = click(rng, {})
    x[:len(k)] += dsp.lp(k, 2500, 1) * 0.8
    c = creak(rng, {'dur': 0.45})
    i = _n(0.14)
    x[i:i + len(c)] += c * 0.45
    th = thud(rng, {})
    i = _n(0.1)
    m = min(len(th), n - i)
    x[i:i + m] += th[:m] * 0.35
    return dsp.fade(_norm(x), 0.001, 0.06)


def thunder(rng, ev):
    """窗外的雷：一声闷裂 + 4 秒左右滚动的低频隆隆（整体低通，像隔着窗）。"""
    d = float(ev.get('dur') or 4.6)
    n = _n(d)
    t = _t(n)
    crack = dsp.lp(dsp.noise(n, rng), 2200, 2) * np.exp(-t / 0.12) * 1.2
    roll_env = np.exp(-t / (d * 0.33)) * (0.35 + 0.65 * dsp.smooth_random(n, 5.0, rng) ** 1.5) * np.clip(t / 0.08, 0, 1)
    rumble = dsp.lp(dsp.noise(n, rng, 'brown'), 180, 2) * 3.0 * roll_env
    mid = dsp.bp(dsp.noise(n, rng, 'pink'), 150, 700, 1) * roll_env * 0.6
    return dsp.fade(_norm(dsp.lp(crack + rumble + mid, 1400, 1)), 0.004, 0.8)


def sneeze(rng, ev, voice=None):
    """阿——嚏：一口短吸气，然后一下爆发的气流（共振峰迅速下滑）。纯噪声合成。"""
    s = _vt(voice)
    n1, n2 = _n(0.26), _n(0.34)
    a = dsp.sweep_bp(dsp.noise(n1, rng, 'pink'), np.geomspace(900 * s, 2200 * s, n1), 0.9, 5) * np.linspace(0.1, 1, n1) ** 2
    src = dsp.noise(n2, rng)
    b = dsp.sweep_bp(src, np.geomspace(3600 * s, 1300 * s, n2), 1.3, 7) + dsp.hp(src, 4500, 1) * 0.25 * np.exp(-_t(n2) / 0.05)
    b *= dsp.env_ahd(n2, 0.006, 0.03, 0.09)
    x = np.concatenate([_norm(a) * 0.22, np.zeros(_n(0.05)), _norm(b)])
    return dsp.fade(_norm(x), 0.01, 0.04)


def cough(rng, ev, voice=None):
    """清嗓子的一声“咳”：声门一爆 + 短促的共振气流，尾巴带一点嗓音。"""
    s = _vt(voice)
    n = _n(0.2)
    t = _t(n)
    f = 150 * s ** 3 * (1.15 - 0.9 * t / 0.2 * 0.4)
    glot = sum(np.sin(h * 2 * math.pi * np.cumsum(f) / SR) / h for h in range(1, 12))
    x = _formants(dsp.noise(n, rng) * 1.4 + glot * 0.5 * np.exp(-t / 0.07), [700 * s, 1350 * s, 2700 * s], [3, 4, 4], [1, 0.7, 0.35])
    return dsp.fade(_norm(x * dsp.env_ahd(n, 0.004, 0.03, 0.05)), 0.001, 0.04)


# ---------- 小品现场 ----------
def _crowd(rng, n, k, voices):
    """一片人在笑：几十个人各自的“哈哈哈”，起笑时间、音高、节奏都不同，叠成一片。"""
    out = np.zeros(n)
    total = n / SR
    for _ in range(voices):
        female = rng.random() < 0.55
        s = rng.uniform(1.05, 1.2) if female else rng.uniform(0.85, 0.98)
        f0 = rng.uniform(230, 380) if female else rng.uniform(110, 190)
        rate = rng.uniform(4.2, 6.2)
        t0 = abs(rng.normal(0, 0.16)) + (0.25 if rng.random() < 0.25 else 0)
        life = rng.uniform(0.45, 1.0) * (total - t0 - 0.25)
        amp = rng.uniform(0.3, 1.0)
        for i in range(max(2, int(life * rate))):
            m = _n(rng.uniform(0.09, 0.14))
            tt = _t(m)
            e = dsp.env_ahd(m, 0.012, 0.025, 0.04)
            f = f0 * (1.1 - 0.02 * i) * (1 - 0.2 * tt / 0.14) * rng.uniform(0.97, 1.03)
            ph = 2 * math.pi * f0 * 0 + 2 * math.pi * np.cumsum(f) / SR
            glot = sum(np.sin(h * ph) / h ** 1.35 for h in range(1, 10))
            v = _formants(glot + 0.5 * dsp.noise(m, rng), [820 * s, 1300 * s, 2650 * s], [5, 6, 6], [1, 0.6, 0.22])
            i0 = _n(t0 + i / rate)
            if i0 + m >= n:
                break
            out[i0:i0 + m] += _norm(v) * e * amp * (1 - 0.6 * i / max(1, life * rate))
    return dsp.lp(out, 5200, 1)


def audience(rng, ev):
    """包袱响了：观众席的笑声。k 越大人越多、笑得越久。"""
    d = float(ev.get('dur') or 1.6) + 0.5
    k = float(ev.get('k') or 0.7)
    n = _n(d)
    x = _crowd(rng, n, k, int(14 + 26 * k))
    e = np.interp(np.linspace(0, 1, n), [0, 0.12, 0.45, 1], [0.35, 1, 0.75, 0])
    return dsp.fade(_norm(x * e), 0.02, 0.25)


def applause(rng, ev):
    d = float(ev.get('dur') or 4.0)
    n = _n(d)
    out = np.zeros(n)
    m = _n(0.06)
    tt = _t(m)
    for _ in range(70):
        rate = rng.uniform(3.6, 5.6)
        t = rng.uniform(0, 0.7)
        fc = rng.uniform(900, 2200)
        a = rng.uniform(0.3, 1.0)
        g = dsp.bp(dsp.noise(m, rng), fc * 0.6, fc * 1.9, 1) * np.exp(-tt / rng.uniform(0.006, 0.014))
        while t < d - 0.1:
            i = _n(t)
            out[i:i + m] += (g * a * rng.uniform(0.7, 1.0))[:n - i]
            t += rng.uniform(0.9, 1.1) / rate
    e = np.interp(np.linspace(0, 1, n), [0, 0.12, 0.6, 1], [0.1, 1, 0.8, 0])
    return dsp.fade(_norm(out * e), 0.05, 0.4)


def knock(rng, ev):
    n = _n(0.95)
    out = np.zeros(n)
    for t0, a in ((0.0, 0.85), (0.2, 0.8), (0.42, 1.0)):
        m = _n(0.2)
        tt = _t(m)
        x = np.sin(2 * math.pi * 165 * tt) * np.exp(-tt / 0.03) + 0.6 * dsp.reson(dsp.noise(m, rng) * np.exp(-tt / 0.003), 520, 5)
        i = _n(t0)
        out[i:i + m] += _norm(x) * a
    return dsp.fade(_norm(out), 0.001, 0.05)


def beep(rng, ev):
    n = _n(0.26)
    t = _t(n)
    f = np.where(t < 0.11, 988.0, 1319.0)
    e = np.where((t < 0.1) | ((t > 0.12) & (t < 0.24)), 1.0, 0.0)
    x = np.sin(2 * math.pi * np.cumsum(f) / SR) + 0.25 * np.sin(6 * math.pi * np.cumsum(f) / SR)
    return dsp.fade(_norm(dsp.lp(x * dsp.lp(e, 90, 1), 5000, 1)), 0.003, 0.02)


def growl(rng, ev):
    """肚子叫：低频咕噜，忽高忽低。"""
    d = 1.35
    n = _n(d)
    t = _t(n)
    f = 95 + 45 * np.sin(2 * math.pi * 1.1 * t) + 22 * dsp.smooth_random(n, 9, rng)
    ph = 2 * math.pi * np.cumsum(f) / SR
    gl = sum(np.sin(h * ph) / h for h in range(1, 7)) * (0.55 + 0.45 * np.sin(2 * math.pi * (13 + 5 * np.sin(2 * math.pi * 0.8 * t)) * t))
    x = dsp.bp(gl, 90, 900, 1) * np.interp(t / d, [0, 0.15, 0.5, 0.62, 0.8, 1], [0, 1, 0.6, 0.25, 0.8, 0])
    return dsp.fade(_norm(x), 0.02, 0.1)


def firework(rng, ev):
    """隔着窗户的烟花：闷闷的炸开声 + 远处细碎的噼啪，一共放几秒。"""
    d = float(ev.get('dur') or 9.0)
    n = _n(d)
    out = np.zeros(n)
    t0 = 0.1
    while t0 < d - 1.0:
        m = _n(0.9)
        tt = _t(m)
        b = dsp.lp(dsp.noise(m, rng), rng.uniform(260, 480), 2) * np.exp(-tt / 0.13) * 5
        cr = dsp.bp(dsp.noise(m, rng) * (rng.random(m) < 0.006), 1200, 4200, 1) * np.exp(-tt / 0.3) * (tt > 0.12) * 2.2
        i = _n(t0)
        out[i:i + m] += (b + cr)[:n - i] * rng.uniform(0.5, 1.0)
        t0 += rng.uniform(0.6, 1.0)
    return dsp.fade(_norm(dsp.lp(out, 3000, 1)), 0.02, 0.8)


def spin(rng, ev):
    """转盘：木头轴承的低滚动声，先快后慢，盘子轻轻磕碰。"""
    d = float(ev.get('dur') or 1.0)
    n = _n(d + 0.15)
    u = np.linspace(0, 1, n)
    x = dsp.sweep_bp(dsp.noise(n, rng, 'pink'), np.interp(u, [0, 0.15, 1], [260, 620, 180]), width_oct=1.0, bands=6)
    x = _norm(x) * np.interp(u, [0, 0.08, 0.6, 1], [0, 1, 0.5, 0])
    t = 0.08
    while t < d * 0.85:
        m = _n(0.08)
        tt = _t(m)
        k = np.sin(2 * math.pi * rng.uniform(2300, 3100) * tt) * np.exp(-tt / 0.012) * 0.16
        i = _n(t)
        if i + m < n:
            x[i:i + m] += k
        t += rng.uniform(0.09, 0.2) * (1 + 2 * t / d)
    return dsp.fade(_norm(x), 0.01, 0.1)


def clink(rng, ev):
    """碰杯。"""
    n = _n(0.7)
    t = _t(n)
    f = rng.uniform(2050, 2450)
    x = sum(a * np.sin(2 * math.pi * f * r * t) * np.exp(-t / tau) for r, a, tau in ((1, 1, 0.16), (2.71, 0.5, 0.09), (5.2, 0.25, 0.04)))
    return dsp.fade(_norm(x), 0.0008, 0.1)


def chop(rng, ev):
    """筷子碰到盘子：一短一轻两下。"""
    n = _n(0.2)
    out = np.zeros(n)
    for t0, a in ((0.0, 1.0), (0.07, 0.45)):
        m = _n(0.1)
        tt = _t(m)
        k = dsp.reson(dsp.noise(m, rng) * np.exp(-tt / 0.0012), rng.uniform(1700, 2100), 9) + 0.5 * dsp.reson(dsp.noise(m, rng) * np.exp(-tt / 0.001), 3600, 12)
        i = _n(t0)
        out[i:i + m] += _norm(k) * a
    return dsp.fade(_norm(out), 0.0005, 0.03)


def static(rng, ev):
    """串线的电流声：断断续续的高频噪声 + 一段滑动的啸叫。"""
    d = float(ev.get('dur') or 0.9)
    n = _n(d)
    gate = dsp.lp((np.repeat(rng.random(int(d * 28) + 2), _n(1 / 28.0) + 1)[:n] > 0.42).astype(float), 300, 1)
    x = _norm(dsp.bp(dsp.noise(n, rng), 1200, 6500, 2)) * gate
    f = np.interp(np.linspace(0, 1, n), [0, 0.4, 0.7, 1], [700, 1900, 1200, 2600])
    x += 0.22 * np.sin(2 * math.pi * np.cumsum(f) / SR) * gate
    return dsp.fade(_norm(x), 0.005, 0.05)


def shutter(rng, ev):
    """老相机快门：反光板“咔”、帘幕“嚓”，后面跟一声闪光灯回电的细啸。"""
    n = _n(1.0)
    out = np.zeros(n)
    for t0, a, f in ((0.0, 1.0, 1500), (0.075, 0.8, 2300), (0.12, 0.35, 900)):
        m = _n(0.09)
        tt = _t(m)
        k = dsp.reson(dsp.noise(m, rng) * np.exp(-tt / 0.004), f, 4) + 0.6 * dsp.noise(m, rng) * np.exp(-tt / 0.0025)
        i = _n(t0)
        out[i:i + m] += _norm(k) * a
    tt = _t(n)
    out += 0.035 * np.sin(2 * math.pi * (3200 * tt + 2600 * tt ** 2)) * np.clip(tt / 0.2, 0, 1) * np.exp(-tt / 0.5)
    return dsp.fade(_norm(out), 0.0005, 0.08)


def pop(rng, ev):
    """憋不住的一口气：嘴唇“噗”一声，气泄出来。"""
    n = _n(0.75)
    tt = _t(n)
    f = 260 * np.exp(-tt / 0.05) + 90
    x = np.sin(2 * math.pi * np.cumsum(f) / SR) * np.exp(-tt / 0.05)
    flap = 0.55 + 0.45 * np.sign(np.sin(2 * math.pi * (34 * tt - 14 * tt ** 2)))
    x += 0.55 * dsp.bp(dsp.noise(n, rng), 350, 2600, 1) * flap * np.exp(-tt / 0.22)
    return dsp.fade(_norm(x), 0.001, 0.1)


def clang(rng, ev):
    """锅盖落地：几个不成倍数的金属泛音，边转边停。"""
    n = _n(1.8)
    tt = _t(n)
    x = sum(a * np.sin(2 * math.pi * f * tt + rng.uniform(0, 6)) * np.exp(-tt / d) for f, a, d in ((523, 1, 0.5), (871, 0.8, 0.42), (1397, 0.6, 0.3), (2210, 0.4, 0.2), (3340, 0.25, 0.12)))
    x *= 0.7 + 0.3 * np.sin(2 * math.pi * (6 * tt + 7 * tt ** 2))
    return dsp.fade(_norm(x + 0.4 * dsp.noise(n, rng) * np.exp(-tt / 0.006)), 0.0005, 0.2)


def snore(rng, ev, voice=None):
    """打鼾：吸气时软腭一下一下地颤，呼气时轻轻的“呼——”。"""
    s = _vt(voice)
    d = float(ev.get('dur') or 2.2)
    n = _n(d)
    tt = _t(n)
    fr = 27 + 9 * np.sin(math.pi * np.clip(tt / (d * 0.5), 0, 1))
    flap = np.clip(np.sin(2 * math.pi * np.cumsum(fr) / SR), 0, 1) ** 2
    a = _formants(dsp.noise(n, rng, 'pink'), [420 * s, 1050 * s, 2300 * s], [3, 4, 4], [1.0, 0.5, 0.2]) * flap * _bell(n, 0.24, 0.13)
    b = dsp.bp(dsp.noise(n, rng, 'pink'), 500, 1800, 1) * _bell(n, 0.74, 0.13)
    return dsp.fade(_norm(_norm(a) + 0.28 * _norm(b)), 0.03, 0.1)


def shh(rng, ev, voice=None):
    """嘘——：真的气声，不是念“嘘”这个字。"""
    s = _vt(voice)
    d = float(ev.get('dur') or 0.9)
    n = _n(d)
    x = dsp.bp(dsp.noise(n, rng), 2400 * s, 7200 * s, 1) + 0.35 * dsp.bp(dsp.noise(n, rng), 1500 * s, 2600 * s, 1)
    e = np.interp(np.linspace(0, 1, n), [0, 0.08, 0.7, 1], [0, 1, 0.8, 0])
    return dsp.fade(_norm(x * e), 0.02, 0.12)


def coin(rng, ev):
    """硬币落在碗里 / 案板上：几个不成谐波的高频，叮一声。"""
    n = _n(0.7)
    tt = _t(n)
    x = np.zeros(n)
    for i, t0 in enumerate([0.0, 0.09, 0.15]):
        m = tt >= t0
        u = tt[m] - t0
        for f, a in ((3150, 1.0), (4870, 0.7), (6900, 0.45), (8240, 0.3)):
            x[m] += a * 0.6 ** i * np.sin(2 * math.pi * f * rng.uniform(0.995, 1.005) * u) * np.exp(-u / 0.12)
    return dsp.fade(_norm(x), 0.0005, 0.15)


def crunch(rng, ev):
    """咬到硬东西：咯噔一下。"""
    n = _n(0.16)
    tt = _t(n)
    x = dsp.bp(dsp.noise(n, rng), 1200, 5200, 1) * np.exp(-tt / 0.012) + 0.8 * np.sin(2 * math.pi * 2100 * tt) * np.exp(-tt / 0.02) + 0.6 * np.sin(2 * math.pi * 240 * tt) * np.exp(-tt / 0.03)
    return dsp.fade(_norm(x), 0.0005, 0.03)


def roll(rng, ev):
    """擀面杖在案板上滚一下。"""
    n = _n(0.34)
    tt = _t(n)
    x = dsp.bp(dsp.noise(n, rng, 'pink'), 120, 700, 1) * np.sin(math.pi * tt / 0.34) * (0.7 + 0.3 * np.sin(2 * math.pi * 23 * tt))
    return dsp.fade(_norm(x), 0.03, 0.06)


def gong(rng, ev):
    """小铜锣：一敲下去音高先往上翘（京锣的味道），然后长长地嗡。"""
    d = float(ev.get('dur') or 2.2)
    n = _n(d)
    tt = _t(n)
    damp = 0.09 if d < 0.6 else d * 0.33
    x = np.zeros(n)
    bend = 1 + 0.07 * (1 - np.exp(-tt / 0.12))
    for r, a in ((1.0, 1.0), (1.52, 0.7), (2.03, 0.6), (2.74, 0.5), (3.41, 0.4), (4.18, 0.3), (5.6, 0.2)):
        f = 520 * r * rng.uniform(0.99, 1.01)
        x += a * np.sin(2 * math.pi * np.cumsum(f * bend) / SR + rng.uniform(0, 6)) * np.exp(-tt / (damp / r ** 0.5))
    x += 0.9 * dsp.bp(dsp.noise(n, rng), 900, 6000, 1) * np.exp(-tt / 0.05)
    return dsp.fade(_norm(x), 0.001, min(0.3, d * 0.3))


def flap(rng, ev):
    """鸽子扑棱翅膀。"""
    d = float(ev.get('dur') or 2.0)
    n = _n(d)
    tt = _t(n)
    p = np.clip(np.sin(2 * math.pi * 8.3 * tt), 0, 1) ** 3
    return dsp.fade(_norm(dsp.bp(dsp.noise(n, rng, 'pink'), 300, 2600, 1) * p * np.interp(tt, [0, 0.1, d], [0.4, 1, 0.3])), 0.01, 0.2)


SIMPLE = {'coin': coin, 'crunch': crunch, 'roll': roll, 'gong': gong, 'flap': flap, 'shutter': shutter, 'pop': pop, 'clang': clang, 'spin': spin, 'clink': clink, 'chop': chop, 'static': static, 'audience': audience, 'applause': applause, 'knock': knock, 'beep': beep, 'growl': growl, 'firework': firework, 'click': click, 'door': door, 'thunder': thunder, 'cloth': cloth, 'paper': paper, 'rub': rub, 'clap': clap, 'thud': thud, 'tap': tap, 'lift': lift,
          'whoosh': whoosh, 'creak': creak}
VOCAL = {'shh': shh, 'snore': snore, 'cough': cough, 'breath': breath, 'sigh': sigh, 'sip': sip, 'laugh': laugh, 'sneeze': sneeze}


def build(ev, profile, chars, ctx, warn):
    """生成整场的点状音效 + 脚步两条干声轨（未加混响）。返回 (sfx缓冲, steps缓冲, 报告)。"""
    n = dsp.secs(ev['dur'])
    out = np.zeros((n, 2))
    steps = np.zeros((n, 2))
    surface = profile.get('floor', 'hard')
    ctx = dict(ctx or {}, surface=surface, whistle=profile.get('whistle', 'human'))
    made, skipped = {}, {}
    gain_adj = profile.get('sfxGain', 0.0)
    for i, e in enumerate(list(ev.get('sfx', [])) + list(ctx.get('extra_sfx', []))):
        name = e.get('name')
        rng = dsp.rng_of(ev['id'], 'sfx', i, name)
        voice = chars.get(e.get('who')) if e.get('who') else None
        if name in SIMPLE:
            x = SIMPLE[name](rng, e)
        elif name in VOCAL:
            x = VOCAL[name](rng, e, voice)
        elif name == 'whistle':
            x = whistle(rng, e, voice, ctx)
        elif name == 'step':
            x = step(rng, surface, e.get('k', 1.0), 0.7 if (voice or {}).get('gender') == 'male' else 0.35)
        elif name == 'stomp':
            x = stomp(rng, e, ctx)
        else:
            skipped[name] = skipped.get(name, 0) + 1
            continue
        k = float(e.get('k', 1.0)) if name != 'step' else 1.0
        g = dsp.db(GAINS.get(name, -30) + gain_adj + float(e.get('gain', 0.0))) * float(np.clip(k, 0.3, 1.8))
        t = float(e['t'])  # 注意：编译器给出的 t 已经含 delay
        p = dsp.x_to_pan(float(e.get('x') or 0.0))
        if name == 'whistle' and e.get('who') is None:
            p = 0.35 if ctx.get('whistle') == 'train' else p
        dsp.place(out, dsp.pan(x * g, p), t)
        made[name] = made.get(name, 0) + 1
    for name, c in skipped.items():
        warn(f'未知音效 {name!r} ×{c}，已跳过（可在 audio/audiolib/sfx.py 里补一个生成器）')
    # 脚步：时刻来自演员脚掌真正落地的测量值
    cnt = 0
    for i, s in enumerate(ev.get('steps', [])):
        rng = dsp.rng_of(ev['id'], 'step', i)
        voice = chars.get(s.get('who')) or {}
        heavy = 0.75 if voice.get('gender') == 'male' else 0.35
        x = step(rng, surface, float(s.get('k', 1.0)) * rng.uniform(0.8, 1.0), heavy)
        # z 越靠后（负）越远，稍微轻一点
        dist = dsp.db(float(np.clip(s.get('z', 0.0), -3, 1)) * 1.2)
        g = dsp.db(GAINS['step'] + gain_adj) * dist * (1.0 if heavy > 0.5 else 0.8)
        dsp.place(steps, dsp.pan(x * g, dsp.x_to_pan(float(s.get('x', 0.0)), width=0.6)), float(s['t']) - 0.012)
        cnt += 1
    return out, steps, {'sfx': made, 'skipped': skipped, 'steps': cnt, 'surface': surface}
