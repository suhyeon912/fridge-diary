# 식약처 조리식품의 레시피 DB(all.json) → 우리 레시피 형식 + 재료 연결 보고서
# 실행: python3 tools/recipes/parse.py <all.json> <out-dir>
import json, re, sys, collections, os

src, outdir = sys.argv[1], sys.argv[2]
rows = json.load(open(src))
cat = open(os.path.join(os.path.dirname(__file__), '../../src/lib/catalog.ts'), encoding='utf-8').read()

# ── 카탈로그 (id, 이름, 다른 이름, 분류)
CAT = []
for m in re.finditer(r"\{ id: '([^']+)', name: '([^']+)', category: '([^']+)'([^}]*)\}", cat):
    am = re.search(r"aliases: \[([^\]]*)\]", m.group(4))
    al = re.findall(r"'([^']+)'", am.group(1) if am else '')
    CAT.append({'id': m.group(1), 'name': m.group(2), 'category': m.group(3), 'aliases': al})
norm = lambda s: re.sub(r'\s+', '', s)
INDEX = {}
for c in CAT:
    for n in [c['name']] + c['aliases']:
        INDEX[norm(n)] = c
# 데이터에 자주 나오는 다른 이름 (카탈로그 밖에서 보충)
EXTRA = {
  '계란': 'in-egg', '달걀흰자': 'in-egg', '달걀노른자': 'in-egg', '계란흰자': 'in-egg', '계란노른자': 'in-egg', '메추리알': 'in-quailegg',
  '닭다릿살': 'in-chicken', '닭다리': 'in-chicken', '닭': 'in-chicken', '닭날개': 'in-chicken', '닭봉': 'in-chicken',
  '돼지안심': 'in-pork', '돼지등심': 'in-pork', '다진돼지고기': 'in-pork', '돼지갈비': 'in-pork', '돼지고기목살': 'in-pork',
  '쇠고기': 'in-beef', '다진소고기': 'in-beef', '다진쇠고기': 'in-beef', '소고기양지': 'in-beef', '우둔살': 'in-beef', '차돌박이': 'in-beef', '소불고기': 'in-beef',
  '후춧가루': 'in-pepper', '흰후춧가루': 'in-pepper', '백후춧가루': 'in-pepper', '통후추': 'in-pepper',
  '참깨': 'in-sesame', '통깨': 'in-sesame', '깨소금': 'in-sesame', '검은깨': 'in-sesame',
  '정종': 'in-cheongju', '맛술': 'in-mirin', '미림': 'in-mirin',
  '배춧잎': 'in-napacabbage', '알배기배추': 'in-napacabbage', '양배춧잎': 'in-cabbage', '적양배추': 'in-cabbage',
  '홍고추': 'in-chili', '풋고추': 'in-chili', '꽈리고추': 'in-chili', '붉은고추': 'in-chili', '청고추': 'in-chili', '건고추': 'in-chili', '빨간고추': 'in-chili',
  '청양고추': 'in-hotchili', '마늘': 'in-garlic', '통마늘': 'in-garlic', '편마늘': 'in-garlic', '다진마늘': 'in-mincedgarlic',
  '다진파': 'in-greenonion', '실파': 'in-jjokpa', '송송썬파': 'in-greenonion',
  '간장': 'in-soysauce', '진간장': 'in-soysauce', '저염간장': 'in-soysauce', '양조간장': 'in-soysauce', '국간장': 'in-soupsoy',
  '물엿': 'in-oligo', '조청': 'in-oligo', '감자전분': 'in-starch', '녹말가루': 'in-starch', '전분가루': 'in-starch',
  '밀가루': 'in-flour', '물': None,
  '토마토소스': None, '방울토마토': 'in-tomato', '참치캔': 'in-tuna', '참치': 'in-tuna',
  '느타리버섯': 'in-mushroom', '표고버섯': 'in-mushroom', '양송이버섯': 'in-mushroom', '건표고버섯': 'in-mushroom', '새송이': 'in-kingoyster',
  '애호박': 'in-zucchini', '단호박': 'in-kabocha', '파프리카': 'in-paprika', '노란파프리카': 'in-paprika', '빨간파프리카': 'in-paprika', '붉은파프리카': 'in-paprika', '피망': 'in-paprika',
  '밥': 'in-rice', '쌀밥': 'in-rice', '현미밥': 'in-rice', '잡곡밥': 'in-rice', '흰쌀밥': 'in-rice',
  '두부': 'in-tofu', '연두부': 'in-tofu', '순두부': 'in-tofu',
  '새우': 'in-shrimp', '칵테일새우': 'in-shrimp', '건새우': 'in-shrimp', '중하': 'in-shrimp',
  '오징어': 'in-squid', '연어': 'in-salmon', '고등어': 'in-mackerel',
  '우유': 'in-milk', '저지방우유': 'in-milk', '생크림': 'in-cream', '버터': 'in-butter', '무염버터': 'in-butter', '모짜렐라치즈': 'in-mozzarella', '슬라이스치즈': 'in-cheese', '체다치즈': 'in-cheese', '파마산치즈': 'in-cheese', '플레인요구르트': 'in-yogurt', '요구르트': 'in-yogurt',
  '식용유': 'in-oil', '포도씨유': 'in-oil', '카놀라유': 'in-oil', '튀김기름': 'in-oil', '올리브오일': 'in-oliveoil', '엑스트라버진올리브유': 'in-oliveoil',
  '양파': 'in-onion', '적양파': 'in-onion', '자색양파': 'in-onion', '대파': 'in-greenonion', '쪽파': 'in-jjokpa', '부추': 'in-buchu',
  '레몬즙': 'in-lemon', '사과': 'in-apple', '배': 'in-pear', '귤': 'in-tangerine', '오렌지': 'in-tangerine',
  '감자': 'in-potato', '고구마': 'in-sweetpotato', '당근': 'in-carrot', '무': 'in-radish', '오이': 'in-cucumber', '가지': 'in-eggplant', '시금치': 'in-spinach', '콩나물': 'in-beansprout', '숙주': 'in-sukju',
  '매실액': 'in-maesil', '매실청': 'in-maesil', '꿀': 'in-honey', '설탕': 'in-sugar', '흑설탕': 'in-sugar', '황설탕': 'in-sugar', '소금': 'in-salt', '천일염': 'in-salt', '꽃소금': 'in-salt', '굵은소금': 'in-salt',
  '식초': 'in-vinegar', '사과식초': 'in-vinegar', '현미식초': 'in-vinegar', '레드와인식초': 'in-vinegar', '발사믹식초': 'in-vinegar',
  '고춧가루': 'in-chilipowder', '고운고춧가루': 'in-chilipowder', '고추장': 'in-gochujang', '된장': 'in-doenjang', '쌈장': 'in-ssamjang',
  '참기름': 'in-sesameoil', '들기름': 'in-perillaoil', '들깻가루': 'in-perillapowder', '들깨가루': 'in-perillapowder',
  '멸치액젓': 'in-fishsauce', '까나리액젓': 'in-fishsauce', '액젓': 'in-fishsauce', '새우젓': 'in-saeujeot', '굴소스': 'in-oystersauce', '다시마': 'in-dasima', '멸치': 'in-anchovy', '국물용멸치': 'in-anchovy', '마른멸치': 'in-anchovy',
  '생강': 'in-ginger', '다진생강': 'in-ginger', '생강즙': 'in-ginger', '생강가루': 'in-ginger',
  '떡': 'in-tteok', '가래떡': 'in-tteok', '떡볶이떡': 'in-tteok', '어묵': 'in-fishcake', '김': 'in-seaweed', '김치': 'in-kimchi', '배추김치': 'in-kimchi', '묵은지': 'in-kimchi', '깍두기': 'in-kkakdugi',
  '베이컨': 'in-bacon', '햄': 'in-ham', '소시지': 'in-sausage', '식빵': 'in-bread', '만두피': 'in-dumplingwrap', '스파게티면': 'in-pasta', '소면': 'in-somen', '라면': 'in-ramen',
  '마요네즈': 'in-mayo', '케첩': 'in-ketchup', '토마토케첩': 'in-ketchup', '머스터드': 'in-mustard', '홀그레인머스터드': 'in-mustard', '연겨자': 'in-mustard', '카레가루': 'in-curry',
  '깻잎': 'in-perilla', '상추': 'in-lettuce', '미나리': 'in-minari', '연근': 'in-lotusroot', '우엉': 'in-burdock', '도라지': 'in-doraji', '고사리': 'in-gosari', '팽이버섯': 'in-enoki', '쑥갓': 'in-ssukgat', '청경채': 'in-bokchoy', '열무': 'in-yeolmu',
  '옥수수': 'in-corn', '옥수수콘': 'in-corn', '아보카도': 'in-avocado', '바나나': 'in-banana', '딸기': 'in-strawberry', '블루베리': 'in-blueberry', '키위': 'in-kiwi', '포도': 'in-grape', '수박': 'in-watermelon',
  '브로콜리': 'in-broccoli', '브로컬리': 'in-broccoli', '청피망': 'in-paprika', '홍피망': 'in-paprika', '쇠고기등심': 'in-beef', '소고기등심': 'in-beef', '닭육수': None, '사골육수': None, '양배추': 'in-cabbage', '토마토': 'in-tomato', '레몬': 'in-lemon',
}
BYID = {c['id']: c for c in CAT}
PREFIX = ['다진', '냉동', '생', '건', '말린', '삶은', '데친', '볶은', '깐', '손질한', '손질된', '국산', '통', '무염', '저염', '저지방', '슬라이스', '채썬', '송송썬', '어린', '유기농', '찐', '구운', '불린', '마른']
SEASON_NAMES = {'물', '육수', '다시마물', '멸치육수', '채수'}

def match(name):
    n = norm(name)
    if n in EXTRA: return BYID.get(EXTRA[n]) if EXTRA[n] else None, n in ('물', '토마토소스', '닭육수', '사골육수')
    if n in INDEX: return INDEX[n], False
    for p in PREFIX:
        if n.startswith(p) and len(n) > len(p) + 1:
            r, _ = match(n[len(p):])
            if r: return r, False
    # 가장 긴 카탈로그 이름이 들어 있으면 연결 (예: 꽈리고추 → 고추)
    best = None
    for k, c in INDEX.items():
        if len(k) >= 2 and k in n and (best is None or len(k) > len(best[0])): best = (k, c)
    return (best[1] if best else None), False

FRAC = {'½': '0.5', '⅓': '0.33', '⅔': '0.67', '¼': '0.25', '¾': '0.75', '⅛': '0.125'}
UNIT_MAP = {'Ts': '큰술', 'T': '큰술', 'ts': '작은술', 't': '작은술', 'tbsp': '큰술', 'tsp': '작은술', 'C': '컵', 'cup': '컵', 'cc': 'ml', 'mL': 'ml', 'Kg': 'kg', 'G': 'g'}
COUNT_UNITS = ['개', '모', '마리', '쪽', '장', '큰술', '작은술', '컵', '줌', '대', '단', '줄기', '송이', '알', '조각', '포기', '봉', '캔', '공기', '꼬집', '톨', '뿌리', '덩이', '토막', '잎']
AMT = re.compile(r'(\d+(?:\.\d+)?(?:/\d+)?)\s*([a-zA-Z가-힣]+)?')

def num(s):
    if '/' in s:
        a, b = s.split('/'); return float(a) / float(b) if float(b) else None
    return float(s)

def amounts(txt):
    # "1⅓" 처럼 숫자 뒤에 붙은 분수는 더해요
    txt = re.sub(r'(\d+)\s*([½⅓⅔¼¾⅛])', lambda m: f"{int(m.group(1)) + float(FRAC[m.group(2)]):g}", txt)
    for k, v in FRAC.items(): txt = txt.replace(k, v)
    out = []
    for m in AMT.finditer(txt):
        try: q = num(m.group(1))
        except Exception: continue
        u = m.group(2) or ''
        u = UNIT_MAP.get(u, u)
        out.append((q, u))
    return out

HEADER = re.compile(r'^(재료|주재료|부재료|양념|양념장|소스|드레싱|육수|고명|곁들임[가-힣]*|반죽|토핑|필링|[가-힣]*소스|[가-힣]*양념|[가-힣]*드레싱)\s*[:：]?\s*')

def parse_parts(text, title):
    t = text.replace('\r', '')
    lines = [l.strip(' -•●·▶') for l in t.split('\n') if l.strip()]
    if lines and norm(lines[0]) == norm(title): lines = lines[1:]
    joined = ', '.join(lines)
    joined = re.sub(r'\[\s*\d+\s*인분\s*\]', '', joined)
    items = []
    # 괄호 안 쉼표는 나누지 않게
    depth = 0; cur = ''
    for ch in joined:
        if ch in '([': depth += 1
        if ch in ')]': depth = max(0, depth - 1)
        if ch == ',' and depth == 0: items.append(cur); cur = ''
        else: cur += ch
    items.append(cur)
    out = []
    for raw in items:
        s = raw.strip()
        if not s: continue
        s = HEADER.sub('', s)
        s = re.sub(r'^[가-힣 ]{1,8}\s*:\s*', '', s)  # "소스 : 토마토소스" 같은 머리말
        # 이름 = 숫자/괄호 전까지
        m = re.match(r'^([^\d(（½⅓⅔¼¾⅛]+)(.*)$', s)
        if not m: continue
        name = m.group(1).strip(' :')
        rest = m.group(2)
        if not name or len(name) > 15: continue
        am = amounts(rest)
        # 개수형 단위를 우선 (스티커 개수로 보여주기 좋음), 없으면 첫 번째
        cnt = [a for a in am if a[1] in COUNT_UNITS]
        g = [a for a in am if a[1] in ('g', 'kg', 'ml', 'L')]
        qty, unit = (cnt[0] if cnt else (g[0] if g else (am[0] if am else (None, None))))
        out.append({'raw': s.strip(), 'name': name, 'qty': qty, 'unit': unit or None, 'grams': (g[0][0] if g and g[0][1] == 'g' else None)})
    return out

def steps(r):
    out = []
    for i in range(1, 21):
        t = (r.get(f'MANUAL{i:02d}') or '').strip()
        if not t: continue
        t = re.sub(r'^\d+\.\s*', '', t)
        t = re.sub(r'[a-z]$', '', t).strip()
        out.append({'text': t, 'img': (r.get(f'MANUAL_IMG{i:02d}') or '').strip() or None})
    return out

recipes, unmatched, matched_cnt, total_cnt = [], collections.Counter(), 0, 0
for r in rows:
    title = r['RCP_NM'].strip()
    parts = parse_parts(r.get('RCP_PARTS_DTLS') or '', title)
    ings = []
    for p in parts:
        c, skip = match(p['name'])
        if norm(p['name']) in SEASON_NAMES or skip and not c: continue
        total_cnt += 1
        if c: matched_cnt += 1
        else: unmatched[norm(p['name'])] += 1
        ings.append({'name': c['name'] if c else p['name'], 'id': c['id'] if c else None, 'qty': p['qty'], 'unit': p['unit'], 'seasoning': bool(c and c['category'] == '양념'), 'raw': p['raw']})
    # 같은 재료가 여러 줄이면: 양 없는 줄은 빼고, 단위가 같으면 더해요
    merged = []
    for i in ings:
        key = i['id'] or i['name']
        same = [m for m in merged if (m['id'] or m['name']) == key]
        if same and i['qty'] is None: continue
        if same and same[0]['qty'] is None: merged.remove(same[0]); same = []
        if same and same[0]['unit'] == i['unit']: same[0]['qty'] = round(same[0]['qty'] + i['qty'], 2); continue
        if same: continue
        merged.append(i)
    ings = merged
    st = steps(r)
    serv = re.search(r'(\d+)\s*인분', r.get('RCP_PARTS_DTLS') or '')
    recipes.append({'id': 'fs-' + r['RCP_SEQ'], 'title': title, 'kind': r['RCP_PAT2'], 'method': r['RCP_WAY2'], 'servings': int(serv.group(1)) if serv else 1,
        'stepsCount': len(st), 'ingredients': ings, 'steps': st, 'image': r.get('ATT_FILE_NO_MAIN') or None, 'kcal': r.get('INFO_ENG'), 'sodium': r.get('INFO_NA'), 'tip': r.get('RCP_NA_TIP')})

os.makedirs(outdir, exist_ok=True)
json.dump(recipes, open(os.path.join(outdir, 'foodsafety-recipes.json'), 'w'), ensure_ascii=False, indent=0)
json.dump(unmatched.most_common(), open(os.path.join(outdir, 'unmatched.json'), 'w'), ensure_ascii=False)
full = sum(1 for x in recipes if x['ingredients'] and all(i['id'] for i in x['ingredients']))
print(f'레시피 {len(recipes)} · 재료 줄 {total_cnt} · 연결 {matched_cnt} ({matched_cnt/total_cnt:.0%}) · 모든 재료 연결된 레시피 {full}')
print('연결 안 된 재료 종류', len(unmatched))
print(unmatched.most_common(80))

# ── 앱에 넣을 형식 (src/recipes/foodsafety.json)
BASE = {'끓이기': 25, '굽기': 20, '볶기': 15, '찌기': 25, '튀기기': 25, '기타': 15}
COLOR = {'반찬': 'matcha', '국&찌개': 'cherry', '밥': 'butter', '일품': 'soda', '후식': 'cream', '기타': 'butter'}
app = []
for x in recipes:
    if not x['ingredients'] or not x['steps']: continue
    n_steps, n_ings = x['stepsCount'], len(x['ingredients'])
    mins = BASE.get(x['method'], 15) + 3 * max(0, n_steps - 3)
    mins = int(min(60, max(10, round(mins / 5) * 5)))
    level = '쉬움' if n_steps <= 4 and n_ings <= 8 else ('어려움' if n_steps >= 7 or n_ings >= 15 else '보통')
    ings = []
    for i in x['ingredients']:
        o = {'name': i['name']}
        if i['id']: o['id'] = i['id']
        if i['qty'] is not None: o['qty'] = round(i['qty'], 2)
        if i['unit']: o['unit'] = i['unit']
        if i['seasoning']: o['seasoning'] = True
        ings.append(o)
    app.append({'id': x['id'], 'title': x['title'], 'kind': '간식' if x['kind'] == '후식' else '한식', 'category': x['kind'], 'servings': x['servings'],
        'minutes': mins, 'minutesEstimated': True, 'level': level, 'color': COLOR.get(x['kind'], 'butter'),
        'ingredients': ings, 'steps': [s_['text'] for s_ in x['steps']], 'source': '식약처'})
appdir = os.path.join(os.path.dirname(__file__), '../../src/recipes/foodsafety.json')
json.dump(app, open(appdir, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('앱용', len(app), '개 ·', os.path.getsize(appdir) // 1024, 'KB')
