// 레시피 타입 · 검색 조건 · 결과
export type RecipeIngredient = {
  name: string;
  /** 식재료 종류 id (catalog). 없으면 이름으로 맞춰요 */
  id?: string;
  qty?: number;
  unit?: string;
  /** 기본 양념 (설정에 따라 보유로 볼 수 있어요) */
  seasoning?: boolean;
  /** 없어도 되는 재료 */
  optional?: boolean;
};

export type Recipe = {
  id: string;
  title: string;
  kind: '한식' | '양식' | '중식' | '일식' | '간식';
  servings: number;
  minutes: number;
  level: '쉬움' | '보통' | '어려움';
  /** 카드 색 (kitsch 팔레트 이름) */
  color: 'cream' | 'matcha' | 'butter' | 'cherry' | 'soda';
  ingredients: RecipeIngredient[];
  steps: string[];
  /** 출처 (없으면 기본 레시피) */
  source?: string;
  /** 반찬 · 국&찌개 · 밥 … (외부 레시피) */
  category?: string;
  /** 조리 시간이 단계 수로 어림한 값이면 true → '약 N분' */
  minutesEstimated?: boolean;
};

export type SearchMode = 'picked' | 'all' | 'soon';
/** 추가 재료 범위: 고른 재료만 · 냉장고 재료까지 · 없는 재료도 */
export type ExtraScope = 'picked' | 'fridge' | 'any';

export type Query = {
  mode: SearchMode;
  /** 바구니(고른 재료)의 식재료 종류 id */
  picked: string[];
  /** 고른 재료를 모두 써야 하는지 */
  useAll: boolean;
  scope: ExtraScope;
  assumeSeasoning: boolean;
  seasonings: string[];
  maxMinutes?: number;
  level?: Recipe['level'];
  exclude: string[];
};

export type Need = 'have' | 'short' | 'check' | 'missing' | 'seasoning';

export type LineStatus = {
  ing: RecipeIngredient;
  /** 맞는 식재료 종류 id */
  ingredientId?: string;
  need: Need;
  /** 같은 단위로 바꾼 보유량 (바꿀 수 없으면 없음) */
  have?: number;
  picked: boolean;
};

export type Result = {
  recipe: Recipe;
  lines: LineStatus[];
  usedPicked: number;
  pickedTotal: number;
  /** 필수 재료(양념·선택 제외) 중 보유 */
  haveRequired: number;
  required: number;
  missing: LineStatus[];
  urgentUsed: number;
};
