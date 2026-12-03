// 레시피 제공자. 지금은 앱에 들어 있는 기본 레시피(builtin)만 있어요.
// 외부 레시피 DB · AI 를 붙일 때는 같은 모양으로 provider 를 추가하고, API 키는 서버(중계)에 둬요.
import { BUILTIN_RECIPES } from './data';
import type { Recipe } from './types';

export type RecipeProvider = {
  id: string;
  /** 화면에 보여줄 출처 이름 (실제로 연결된 것만) */
  label: string;
  list: () => Promise<Recipe[]>;
};

export const builtinProvider: RecipeProvider = {
  id: 'builtin',
  label: '기본 레시피',
  list: async () => BUILTIN_RECIPES,
};

export const providers: RecipeProvider[] = [builtinProvider];

export const recipeById = (id: string) => BUILTIN_RECIPES.find((r) => r.id === id);
