#!/usr/bin/env python3
"""从语音合成自带的读音词典导出"汉字 → 口型"表 director/visemes.js（口型和配音用的是同一份读音）。
    python3 tools/visemes.py [lexicon-zh.txt]
只收 GB2312 一级字 + 现有剧本里出现过的字；多音字取词典里的第一个读音。词典来自 Kokoro（Apache-2.0），本文件只保留分类结果。"""
import glob, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = os.environ.get('AUDIO_CACHE', os.path.expanduser('~/.cache/ai-theatre-audio'))
LEX = sys.argv[1] if len(sys.argv) > 1 else os.path.join(CACHE, 'models/kokoro-multi-lang-v1_1/lexicon-zh.txt')
FINAL = {}
for k, toks in {'a': 'ㄚ压', 'n': 'ㄢㄤ言阳', 'w': '穵外万王', 'i': 'ㄞ', 'o': 'ㄠ要', 'u': 'ㄨ', 'v': 'ㄩ云', 'x': '月元', 'e': 'ㄜㄥㄣㄦㄝ',
                'y': 'ㄧ应阴十ㄭ', 'O': 'ㄛ我', 'N': '中用瓮文', 'E': 'ㄟ', 'W': '为', 'r': 'ㄡ又'}.items():
    for t in toks: FINAL[t] = k
INIT = {'ㄅ': 'b', 'ㄆ': 'b', 'ㄇ': 'b', 'ㄈ': 'f'}
def common(ch):
    try: b = ch.encode('gb2312')
    except UnicodeEncodeError: return False
    return len(b) == 2 and b[0] <= 0xD7
used = set(''.join(open(f, encoding='utf8').read() for f in glob.glob(os.path.join(ROOT, 'shows/*.json'))))
table, seen = {}, set()
for line in open(LEX, encoding='utf8'):
    p = line.split()
    if len(p) < 3 or len(p[0]) != 1 or p[0] in seen or not (common(p[0]) or p[0] in used): continue
    toks = [t for t in p[1:] if not t.isdigit()]
    if toks[-1] not in FINAL: continue
    seen.add(p[0]); table.setdefault(FINAL[toks[-1]] + INIT.get(toks[0], ''), []).append(p[0])
with open(os.path.join(ROOT, 'director/visemes.js'), 'w', encoding='utf8') as f:
    f.write("// 汉字 → 口型类别。由 tools/visemes.py 从配音词典生成，勿手改。键 = 韵母类（+ b 双唇音 / f 唇齿音）。\nexport const VISEME_CHARS = {\n")
    for k in sorted(table): f.write(f"  {k}: '{''.join(table[k])}',\n")
    f.write('};\n')
print(len(seen), 'chars', {k: len(v) for k, v in table.items()})
