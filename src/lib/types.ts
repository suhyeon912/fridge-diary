// 냉장고 다이어리 데이터 모델.
// 원칙: 식재료 종류(Ingredient) · 스티커 그림(Sticker) · 재고 묶음(Lot) · 공간 배치(Lot 의 zoneId/x/z) · 꾸미기(Decoration)는 분리.
// 배열 항목은 모두 id 와 u(마지막으로 고친 시각)를 가져요 → 기기 간 합치기(merge.ts).

/** freezer · fridge = 냉장고 안. pantry = 주방 실온 선반, cooker = 밥솥 (냉장고 밖) */
export type CompartmentId = 'freezer' | 'fridge' | 'pantry' | 'cooker';
export type ZoneKind = 'shelf' | 'drawer' | 'pocket';

/** 보관 칸: 선반 · 서랍 · 도어 포켓 */
export type Zone = {
  id: string;
  compartment: CompartmentId;
  kind: ZoneKind;
  name: string;
  /** 칸이 놓인 층 (아래에서 0부터). 포켓은 문 안쪽 층 */
  level: number;
  /** 같은 층을 좌우로 나눌 때 */
  side: 'full' | 'left' | 'right';
  /** 층 높이 (m). 포켓은 포켓 사이 간격 */
  height: number;
};

export type FridgeTemplate = 'top-freezer'; // 추후 'bottom-freezer' | 'side-by-side' | 'four-door'

export type Fridge = {
  id: string;
  u?: number;
  name: string;
  template: FridgeTemplate;
  bodyColor: string;
  zones: Zone[];
  createdAt: number;
};

/** 식재료 종류 (두부, 달걀 …). 기본 목록은 코드(catalog.ts), 직접 만든 종류는 데이터에 */
export type Ingredient = {
  id: string;
  u?: number;
  name: string;
  category: string;
  defaultUnit: string;
  /** 기본 스티커 */
  stickerId: string;
  /** 3D 에서 스티커 높이 (m) */
  size: number;
  aliases?: string[];
};

/** 스티커 그림. source: 기본(앱 에셋) · 사진 · AI */
export type Sticker = {
  id: string;
  u?: number;
  name: string;
  source: 'default' | 'photo' | 'ai';
  /** 사진·AI 스티커의 이미지 (data URL 또는 저장소 경로) */
  uri?: string;
  ingredientId?: string;
  favorite?: boolean;
  createdAt: number;
};

/** 재고 묶음: 같은 재료라도 구매일·소비기한이 다르면 따로 */
export type Lot = {
  id: string;
  u?: number;
  ingredientId: string;
  stickerId: string;
  name: string;
  productName?: string;
  qty: number;
  unit: string;
  purchasedAt?: string; // YYYY-MM-DD, 없으면 미설정
  openedAt?: string;
  expiresAt?: string;
  memo?: string;
  /** 처음 써 보기용 예시 재료 (실제 재고 아님) */
  sample?: boolean;
  /** 공간 배치 */
  fridgeId: string;
  zoneId: string;
  /** 칸 안 정규화 좌표: x 0(왼쪽)~1(오른쪽), z 0(앞)~1(뒤) */
  x: number;
  z: number;
  scale: number;
  createdAt: number;
  updatedAt: number;
};

/** 장보기 항목 */
export type ShoppingItem = {
  id: string;
  u?: number;
  name: string;
  ingredientId?: string;
  qty?: number;
  unit?: string;
  checked: boolean;
  /** 어느 레시피의 부족 재료였는지 */
  recipeId?: string;
  createdAt: number;
};

/** 저장한 레시피 (id = 레시피 id) */
export type SavedRecipe = { id: string; u?: number; savedAt: number };

/** 소비 기록: 요리 · 직접 사용 · 폐기 */
export type ConsumptionLog = {
  id: string;
  u?: number;
  lotId: string;
  ingredientId: string;
  name: string;
  amount: number;
  unit: string;
  reason: 'cooked' | 'used' | 'discarded';
  recipeId?: string;
  at: number;
};

export type Settings = {
  onboarded: boolean;
  /** kit.tsx 의 useColors 가 읽어요 — 꼭 유지 */
  theme: 'system' | 'light' | 'dark';
  /** 소비기한 며칠 전부터 '임박' */
  soonDays: number;
  /** 기본 양념 목록 · 레시피 찾을 때 있다고 볼지 */
  seasonings: string[];
  assumeSeasoning: boolean;
};

export type Data = {
  version: 1;
  fridges: Fridge[];
  ingredients: Ingredient[]; // 직접 만든 종류만
  stickers: Sticker[]; // 사진·AI 스티커만 (기본 스티커는 코드)
  lots: Lot[];
  shopping: ShoppingItem[];
  saved: SavedRecipe[];
  logs: ConsumptionLog[];
  settings: Settings;
  /** 지운 항목 id → 지운 시각 (기기 간 합치기용) */
  deleted?: Record<string, number>;
  settingsU?: number;
};
