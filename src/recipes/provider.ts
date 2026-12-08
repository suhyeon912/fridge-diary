// 레시피 제공자. 기본 레시피(앱에 직접 쓴 집밥) + 식약처 조리식품의 레시피 DB(앱에 넣어 둔 변환본).
// 식약처 데이터: 공공데이터포털 "이용허락범위 제한 없음". tools/recipes/parse.py 로 다시 만들 수 있어요.
import { BUILTIN_RECIPES } from './data';
import { HOMECOOK_RECIPES } from './homecook';
import type { Recipe } from './types';

// eslint-disable-next-line @typescript-eslint/no-require-imports
const FOODSAFETY_RECIPES: Recipe[] = require('./foodsafety.json');

export type RecipeProvider = {
  id: string;
  /** 화면에 보여줄 출처 이름 */
  label: string;
  list: () => Promise<Recipe[]>;
};

const BASIC = [...BUILTIN_RECIPES, ...HOMECOOK_RECIPES];

export const builtinProvider: RecipeProvider = { id: 'builtin', label: '기본 레시피', list: async () => BASIC };
export const foodsafetyProvider: RecipeProvider = { id: 'foodsafety', label: '식약처 레시피', list: async () => FOODSAFETY_RECIPES };

export const providers: RecipeProvider[] = [builtinProvider, foodsafetyProvider];

export const ALL_RECIPES: Recipe[] = [...BASIC, ...FOODSAFETY_RECIPES];
const byId = new Map(ALL_RECIPES.map((r) => [r.id, r]));
export const recipeById = (id: string) => byId.get(id);

/** 카드 · 상세에 쓰는 조리 시간 글자 */
export const minutesLabel = (r: Recipe) => `${r.minutesEstimated ? '약 ' : ''}${r.minutes}분`;
export const SOURCE_NOTE: Record<string, string> = { 식약처: '식품의약품안전처 조리식품의 레시피 DB' };
