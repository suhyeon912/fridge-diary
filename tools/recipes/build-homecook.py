# homecook.txt → src/recipes/homecook.ts
import re, os, sys
here = os.path.dirname(__file__)
cat = open(os.path.join(here, '../../src/lib/catalog.ts'), encoding='utf-8').read()
IDX = {}
for m in re.finditer(r"\{ id: '([^']+)', name: '([^']+)', category: '([^']+)'([^}]*)\}", cat):
    a = re.search(r"aliases: \[([^\]]*)\]", m.group(4))
    for n in [m.group(2)] + re.findall(r"'([^']+)'", a.group(1) if a else ''):
        IDX[n] = (m.group(1), m.group(2), m.group(3))
out, unknown, ids = [], [], set()
for line in open(os.path.join(here, 'homecook.txt'), encoding='utf-8'):
    line = line.strip()
    if not line or line.startswith('#'): continue
    rid, title, kind, serv, mins, level, color, ings, steps = [x.strip() for x in line.split('|')]
    assert rid not in ids, rid; ids.add(rid)
    items = []
    for raw in ings.split(';'):
        t = raw.strip().split()
        flags = [x for x in t if x in ('!', '?')]; t = [x for x in t if x not in ('!', '?')]
        name, qty, unit = ' '.join(t[:-2]), float(t[-2]), t[-1]
        hit = IDX.get(name)
        if not hit: unknown.append((title, name))
        o = [f"name: '{name}'"]
        if hit: o.insert(0, f"id: '{hit[0]}'")
        o += [f"qty: {qty:g}", f"unit: '{unit}'"]
        if '!' in flags or (hit and hit[2] == '양념'): o.append('seasoning: true')
        if '?' in flags: o.append('optional: true')
        items.append('{ ' + ', '.join(o) + ' }')
    st = [s.strip().replace("'", "\\'") for s in steps.split('/')]
    out.append(f"  r({{ id: 'h-{rid}', title: '{title}', kind: '{kind}', servings: {serv}, minutes: {mins}, level: '{level}', color: '{color}',\n    ingredients: [{', '.join(items)}],\n    steps: [{', '.join(repr(s).replace(chr(34), chr(39)) if False else chr(39) + s + chr(39) for s in st)}] }}),")
ts = "// 자동 생성 — tools/recipes/homecook.txt 를 고치고 python3 tools/recipes/build-homecook.py 를 실행하세요\n// 기본 집밥 레시피 (재료 양은 스티커 개수로 보이기 좋게 개수 단위 우선)\nimport type { Recipe } from './types';\n\nconst r = (x: Recipe) => x;\n\nexport const HOMECOOK_RECIPES: Recipe[] = [\n" + '\n'.join(out) + "\n];\n"
open(os.path.join(here, '../../src/recipes/homecook.ts'), 'w', encoding='utf-8').write(ts)
print(len(out), 'recipes; unknown:', unknown)
