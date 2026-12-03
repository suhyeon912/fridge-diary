import { DEFAULT_SEASONINGS } from './catalog';
import { addDays, todayKey } from './format';
import type { Data, Fridge, Lot, Zone } from './types';

/** 기기 간에 항목 단위로 합칠 배열 이름들 (Data 에 배열을 추가하면 여기에도 추가) */
export const COLLECTIONS = ['fridges', 'ingredients', 'stickers', 'lots', 'shopping', 'saved', 'logs'] as const;

/** 일반형(위 냉동실 · 아래 냉장실) 기본 구조. 층은 아래부터 */
export function defaultZones(): Zone[] {
  return [
    // 냉장실 (층 높이 합 1.06m)
    { id: 'z-veg', compartment: 'fridge', kind: 'drawer', name: '채소 서랍', level: 0, side: 'left', height: 0.22 },
    { id: 'z-fruit', compartment: 'fridge', kind: 'drawer', name: '과일 서랍', level: 0, side: 'right', height: 0.22 },
    { id: 'z-shelf1', compartment: 'fridge', kind: 'shelf', name: '아래 선반', level: 1, side: 'full', height: 0.27 },
    { id: 'z-shelf2', compartment: 'fridge', kind: 'shelf', name: '가운데 선반', level: 2, side: 'full', height: 0.27 },
    { id: 'z-shelf3', compartment: 'fridge', kind: 'shelf', name: '위 선반', level: 3, side: 'full', height: 0.3 },
    // 냉장실 문 포켓
    { id: 'z-dp1', compartment: 'fridge', kind: 'pocket', name: '아래 포켓', level: 0, side: 'full', height: 0.3 },
    { id: 'z-dp2', compartment: 'fridge', kind: 'pocket', name: '가운데 포켓', level: 1, side: 'full', height: 0.3 },
    { id: 'z-dp3', compartment: 'fridge', kind: 'pocket', name: '위 포켓', level: 2, side: 'full', height: 0.28 },
    // 냉동실 (층 높이 합 0.55m)
    { id: 'z-fdrawer', compartment: 'freezer', kind: 'drawer', name: '냉동 서랍', level: 0, side: 'full', height: 0.25 },
    { id: 'z-fshelf', compartment: 'freezer', kind: 'shelf', name: '냉동 선반', level: 1, side: 'full', height: 0.3 },
    { id: 'z-fpocket', compartment: 'freezer', kind: 'pocket', name: '냉동 포켓', level: 0, side: 'full', height: 0.3 },
  ];
}

export const newFridge = (name = '우리집 냉장고', bodyColor = '#C7D8AB'): Fridge => ({
  id: 'fridge-1',
  name,
  template: 'top-freezer',
  bodyColor,
  zones: defaultZones(),
  createdAt: Date.now(),
});

/** 처음 써 보기용 예시 재료 (sample: true) */
export function sampleLots(fridgeId = 'fridge-1'): Lot[] {
  const t = todayKey();
  const now = Date.now();
  const lot = (id: string, ingredientId: string, name: string, qty: number, unit: string, zoneId: string, x: number, z: number, expires?: number): Lot => ({
    id: `sample-${id}`,
    ingredientId,
    stickerId: ingredientId.replace('in-', 'st-'),
    name,
    qty,
    unit,
    purchasedAt: addDays(t, -2),
    expiresAt: expires === undefined ? undefined : addDays(t, expires),
    fridgeId,
    zoneId,
    x,
    z,
    scale: 1,
    sample: true,
    createdAt: now,
    updatedAt: now,
  });
  return [
    // 가운데 선반: 두부는 앞, 달걀은 뒤 (앞뒤 배치 예시)
    lot('tofu', 'in-tofu', '두부', 1, '모', 'z-shelf2', 0.32, 0.18, 2),
    lot('egg', 'in-egg', '달걀', 10, '개', 'z-shelf2', 0.42, 0.75, 12),
    lot('cheese', 'in-cheese', '치즈', 8, '장', 'z-shelf2', 0.78, 0.4, 20),
    // 아래 선반: 김치 뒤쪽, 요거트 앞
    lot('kimchi', 'in-kimchi', '김치', 1, '통', 'z-shelf1', 0.28, 0.7, 30),
    lot('yogurt', 'in-yogurt', '요거트', 4, '개', 'z-shelf1', 0.66, 0.2, -1),
    lot('sausage', 'in-sausage', '소시지', 6, '개', 'z-shelf3', 0.55, 0.45, 5),
    // 문 포켓
    lot('milk', 'in-milk', '우유', 900, 'ml', 'z-dp2', 0.3, 0.5, 4),
    lot('butter', 'in-butter', '버터', 200, 'g', 'z-dp3', 0.6, 0.5),
    // 서랍
    lot('carrot', 'in-carrot', '당근', 3, '개', 'z-veg', 0.4, 0.5, 6),
    lot('greenonion', 'in-greenonion', '대파', 1, '단', 'z-veg', 0.7, 0.3, 3),
    lot('apple', 'in-apple', '사과', 4, '개', 'z-fruit', 0.5, 0.45, 14),
    // 냉동실
    lot('chicken', 'in-chicken', '냉동 닭안심', 500, 'g', 'z-fdrawer', 0.35, 0.45, 60),
    lot('dumpling', 'in-dumpling', '만두', 1, '봉', 'z-fshelf', 0.4, 0.55, 90),
    lot('icecream', 'in-icecream', '아이스크림', 1, '통', 'z-fshelf', 0.72, 0.3),
  ];
}

export const emptyData = (): Data => ({
  version: 1,
  fridges: [],
  ingredients: [],
  stickers: [],
  lots: [],
  shopping: [],
  saved: [],
  logs: [],
  settings: {
    onboarded: false,
    theme: 'system',
    soonDays: 3,
    seasonings: DEFAULT_SEASONINGS,
    assumeSeasoning: true,
  },
});
