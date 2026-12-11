// 한 줄 입력: "부추 한 단 두부 한 모" · "두부 반 모 썼어" · "밥 세 공기 지었어" → 재료 · 수량 · 단위 · 자리
// 규칙 기반이에요 (AI 없이). 모르는 재료는 '모름'으로 돌려주고 화면에서 직접 고르게 해요.
import { CATALOG, UNITS } from './catalog';
import { canCook, COOKER, PANTRY } from './inventory';
import type { Fridge, Ingredient } from './types';

export type Place = 'fridge' | 'freezer' | 'pantry' | 'cooker';
export type QuickItem = {
  key: string;
  name: string;
  ingredient?: Ingredient;
  /** undefined = 양을 말하지 않음 (빼기에서는 '다') */
  qty?: number;
  unit: string;
  place: Place;
  /** 자동으로 붙은 항목 (밥을 지으면 쌀 빼기) */
  auto?: boolean;
};
export type QuickResult = { mode: 'add' | 'use'; items: QuickItem[]; unknown: string[] };

/** 밥 1공기 = 쌀 약 90g */
export const RICE_PER_BOWL_KG = 0.09;

const NUM: [string, number][] = [
  ['열한', 11], ['열두', 12], ['스무', 20], ['스물', 20], ['다섯', 5], ['여섯', 6], ['일곱', 7], ['여덟', 8], ['아홉', 9],
  ['하나', 1], ['한', 1], ['둘', 2], ['두', 2], ['셋', 3], ['세', 3], ['석', 3], ['넷', 4], ['네', 4], ['열', 10], ['반', 0.5],
];
const UNIT_ALIAS: Record<string, string> = { 킬로: 'kg', 킬로그램: 'kg', 그램: 'g', 리터: 'L', l: 'L', 밀리: 'ml', 미리: 'ml', 밀리리터: 'ml', 알: '개', 덩이: '개', 개입: '개', 판: '판', 공기: '공기', 인분: '인분' };
const UNIT_WORDS = [...new Set([...UNITS, ...Object.keys(UNIT_ALIAS), 'KG', 'G', 'ML', '판', '인분'])].sort((a, b) => b.length - a.length);

const USE_WORDS = ['썼', '먹었', '사용', '뺐', '빼', '버렸', '버림', '다 씀'];
const COOK_WORDS = ['지었', '했어', '만들었'];
const PLACE_WORDS: [string, Place][] = [['냉동실', 'freezer'], ['냉동', 'freezer'], ['냉장실', 'fridge'], ['냉장', 'fridge'], ['실온', 'pantry'], ['선반', 'pantry'], ['밥솥', 'cooker']];

/** 실온 선반에 두는 재료 */
const PANTRY_IDS = new Set(['in-potato', 'in-sweetpotato', 'in-onion', 'in-banana', 'in-ramen', 'in-ricegrain', 'in-flour']);
const PANTRY_SEASONING = new Set(['소금', '설탕', '후추', '식용유', '참기름', '들기름', '올리브유', '식초', '간장', '국간장', '맛술', '물엿', '올리고당', '꿀', '카레', '전분', '빵가루', '부침가루', '깨', '통깨']);

/** 재료마다 기본 자리 */
export function defaultPlace(ing: Ingredient | undefined): Place {
  if (!ing) return 'fridge';
  if (ing.id === 'in-rice') return 'cooker';
  if (PANTRY_IDS.has(ing.id)) return 'pantry';
  if (ing.category === '양념' && PANTRY_SEASONING.has(ing.name)) return 'pantry';
  if (ing.category === '곡류' || ing.category === '견과' || ing.category === '간식') return 'pantry';
  if (ing.category === '냉동식품') return 'freezer';
  return 'fridge';
}

/** 자리 → 실제 칸 id (냉장실은 재료 종류에 맞는 칸) */
export function zoneFor(place: Place, ing: Ingredient | undefined, fridge: Fridge): string {
  const has = (id: string) => fridge.zones.some((z) => z.id === id);
  const pick = (...ids: string[]) => ids.find(has) ?? fridge.zones.find((z) => z.compartment === (place === 'freezer' ? 'freezer' : 'fridge') && z.kind === 'shelf')?.id ?? fridge.zones[0]?.id ?? '';
  if (place === 'cooker') return COOKER;
  if (place === 'pantry') return ing && (ing.category === '양념' || ing.category === '곡류') ? PANTRY[1].id : PANTRY[0].id;
  if (place === 'freezer') return pick(ing?.category === '냉동식품' ? 'z-fdrawer' : 'z-fshelf', 'z-fdrawer');
  const c = ing?.category;
  if (c === '채소' || c === '허브') return pick('z-veg');
  if (c === '과일') return pick('z-fruit');
  if (c === '육류' || c === '해산물') return pick('z-shelf1');
  if (c === '음료') return pick('z-dp1');
  if (c === '양념') return pick('z-dp2');
  if (c === '반찬' || c === '가공식품') return pick('z-shelf3');
  return pick('z-shelf2');
}

/** 이름 사전: 긴 이름부터 (양파가 파보다 먼저) */
function dictionary(extra: Ingredient[]) {
  const out: [string, Ingredient][] = [];
  for (const ing of [...extra, ...CATALOG]) {
    out.push([ing.name, ing]);
    for (const a of ing.aliases ?? []) if (a.length >= 1) out.push([a, ing]);
  }
  out.push(['계란', CATALOG.find((i) => i.id === 'in-egg')!]);
  return out.filter(([, i]) => !!i).sort((a, b) => b[0].length - a[0].length);
}

/** 이름 뒤 글에서 첫 수량·단위 찾기 */
function amountIn(text: string): { qty?: number; unit?: string } {
  const t = text.trim();
  // 숫자 (1, 1.5, 1/2, 300g, 2개)
  const m = t.match(/(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+))?\s*([A-Za-z가-힣]*)/);
  let qty: number | undefined;
  let rest = '';
  let at = Infinity;
  if (m && m.index !== undefined) {
    qty = m[2] ? Number(m[1]) / Number(m[2]) : Number(m[1]);
    rest = m[3];
    at = m.index;
  }
  // 한글 수 (한 단, 두 모, 반 모, 세 공기)
  for (const [w, n] of NUM) {
    const re = new RegExp(`(^|\\s)${w}\\s*([가-힣A-Za-z]*)`);
    const k = t.match(re);
    if (k && k.index !== undefined && k.index < at) {
      // '세'·'네'가 단어 일부(세트, 네모)면 단위가 있어야 수로 봐요
      const u = k[2];
      if ((w === '세' || w === '네' || w === '두' || w === '한') && !UNIT_WORDS.some((x) => u.startsWith(x))) continue;
      qty = n;
      rest = u;
      at = k.index;
    }
  }
  if (qty === undefined) return {};
  const unitWord = UNIT_WORDS.find((u) => rest.startsWith(u) || rest.toLowerCase().startsWith(u.toLowerCase()));
  let unit = unitWord ? (UNIT_ALIAS[unitWord] ?? UNIT_ALIAS[unitWord.toLowerCase()] ?? (UNITS.includes(unitWord) ? unitWord : unitWord === 'KG' ? 'kg' : unitWord === 'G' ? 'g' : unitWord === 'ML' ? 'ml' : unitWord)) : undefined;
  // "한 단 반" → 1.5
  if (unit && new RegExp(`${unitWord}\\s*반`).test(t)) qty += 0.5;
  if (unit === '판') {
    qty *= 30;
    unit = '개';
  }
  return { qty, unit };
}

export function parseQuick(input: string, extra: Ingredient[] = [], force?: 'use'): QuickResult {
  let text = ` ${input.replace(/[,，、·]+/g, ' ').replace(/\s+/g, ' ')} `;
  const mode: QuickResult['mode'] = force ?? (USE_WORDS.some((w) => text.includes(w)) || /(^|\s)-\s*\S/.test(text) ? 'use' : 'add');
  const cooked = COOK_WORDS.some((w) => text.includes(w));
  let place: Place | undefined;
  for (const [w, p] of PLACE_WORDS) {
    if (text.includes(w)) {
      place ??= p;
      text = text.split(w).join(' '.repeat(w.length));
    }
  }
  const dict = dictionary(extra);
  // 이름 위치 찾기 (겹치지 않게 왼쪽부터, 긴 이름 먼저)
  const hits: { at: number; end: number; ing: Ingredient; word: string }[] = [];
  for (let i = 0; i < text.length; ) {
    const hit = dict.find(([w]) => w.length && text.startsWith(w, i));
    if (hit) {
      hits.push({ at: i, end: i + hit[0].length, ing: hit[1], word: hit[0] });
      i += hit[0].length;
    } else i++;
  }
  const items: QuickItem[] = [];
  const unknown: string[] = [];
  // 이름 사이 글에서 모르는 단어 (수량 앞에 있는 한글 단어)
  const gaps = [{ from: 0, to: hits[0]?.at ?? text.length }];
  hits.forEach((h, k) => {
    const gapEnd = hits[k + 1]?.at ?? text.length;
    const { qty, unit } = amountIn(text.slice(h.end, gapEnd));
    const ing = h.ing;
    // 밥솥은 밥솥에 두는 음식만 (밥 · 누룽지 · 카스테라 · 찐 감자 …). 다른 재료는 원래 자리로
    const wantCooker = place === 'cooker' || (cooked && canCook(ing.id));
    const p = wantCooker && canCook(ing.id) ? 'cooker' : place && place !== 'cooker' ? place : defaultPlace(ing);
    const u = unit ?? (p === 'cooker' && ing.id === 'in-rice' ? '공기' : ing.defaultUnit);
    // 양을 말하지 않으면: 빼기는 '다', 밥솥 음식은 물어봐요(정하지 않음), 나머지는 1 (g·ml는 300)
    const q = qty ?? (mode === 'use' || p === 'cooker' ? undefined : ['g', 'ml'].includes(u) ? 300 : 1);
    items.push({ key: `${k}-${ing.id}`, name: ing.name, ingredient: ing, qty: q, unit: u, place: p });
    gaps.push({ from: h.end, to: gapEnd });
  });
  // 모르는 재료: "OOO 두 개" 처럼 수량 바로 앞 단어인데 사전에 없는 것
  for (const g of gaps) {
    const seg = text.slice(g.from, g.to);
    const re = /([가-힣]{2,})\s*(?:\d|한|두|세|네|다섯|여섯|반)\s*[가-힣A-Za-z]*/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(seg))) {
      const w = m[1];
      if (UNIT_WORDS.includes(w) || NUM.some(([n]) => n === w) || USE_WORDS.some((x) => w.includes(x)) || COOK_WORDS.some((x) => w.includes(x)) || ['그리고', '하고', '이랑', '랑'].includes(w)) continue;
      unknown.push(w);
    }
  }
  // 합치기: 같은 재료가 두 번 나오면 하나로
  const merged: QuickItem[] = [];
  for (const it of items) {
    const same = merged.find((x) => x.ingredient?.id === it.ingredient?.id && x.unit === it.unit && x.place === it.place);
    if (same && same.qty !== undefined && it.qty !== undefined) same.qty += it.qty;
    else merged.push(it);
  }
  return { mode, items: merged, unknown: [...new Set(unknown)] };
}

export const PLACE_LABEL: Record<Place, string> = { fridge: '냉장실', freezer: '냉동실', pantry: '실온', cooker: '밥솥' };
export const PLACE_ORDER: Place[] = ['fridge', 'freezer', 'pantry', 'cooker'];
/** 이 재료가 갈 수 있는 자리 (밥솥은 밥솥 음식만) */
export const placesFor = (ing?: Ingredient): Place[] => PLACE_ORDER.filter((p) => p !== 'cooker' || canCook(ing?.id));
