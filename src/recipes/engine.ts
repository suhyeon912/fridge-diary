// 레시피 검색 엔진: 냉장고 재고와 레시피 재료를 맞춰 보고 조건으로 거르고 정렬해요.
// 사용자가 정한 조건은 몰래 무시하지 않아요 — 결과가 없으면 화면에서 조건 완화를 제안해요.
import { CATALOG } from '@/lib/catalog';
import type { Ingredient, Lot } from '@/lib/types';

import type { LineStatus, Query, Recipe, Result } from './types';
import { convert } from './units';

const norm = (s: string) => s.replace(/\s/g, '');

/** 레시피 재료 → 식재료 종류 id (id 가 있으면 그대로, 없으면 이름·별칭으로) */
export function matchIngredient(name: string, id: string | undefined, ingredients: Ingredient[] = CATALOG): string | undefined {
  if (id) return id;
  const n = norm(name);
  return ingredients.find((i) => norm(i.name) === n || i.aliases?.some((a) => norm(a) === n))?.id;
}

/** 보유량 합계를 원하는 단위로 (바꿀 수 없는 묶음이 있으면 null) */
export function haveAmount(lots: Lot[], ingredientId: string, unit?: string): { total: number | null; lots: Lot[] } {
  const mine = lots.filter((l) => l.ingredientId === ingredientId && l.qty > 0);
  if (!unit) return { total: mine.length ? mine.length : 0, lots: mine };
  let total = 0;
  for (const l of mine) {
    const v = convert(l.qty, l.unit, unit);
    if (v === null) return { total: null, lots: mine };
    total += v;
  }
  return { total, lots: mine };
}

export function evaluate(recipe: Recipe, lots: Lot[], q: Query, urgentIds: Set<string>, servingsScale = 1): Result {
  const pickedSet = new Set(q.picked);
  const seasonings = new Set(q.seasonings.map(norm));
  const lines: LineStatus[] = recipe.ingredients.map((ing) => {
    const ingredientId = matchIngredient(ing.name, ing.id);
    const picked = !!ingredientId && pickedSet.has(ingredientId);
    // 기본 양념은 재고가 없어도 "있다고 보기" 설정을 따라요 (양념도 스티커·재고로 넣을 수 있어요)
    const assumed = !!ing.seasoning && q.assumeSeasoning && seasonings.has(norm(ing.name));
    if (!ingredientId) return { ing, need: assumed ? 'seasoning' : 'missing', picked };
    const need = (ing.qty ?? 0) * servingsScale;
    const { total, lots: mine } = haveAmount(lots, ingredientId, ing.unit);
    if (!mine.length) return { ing, ingredientId, need: assumed ? 'seasoning' : 'missing', picked };
    if (total === null) return { ing, ingredientId, need: 'check', picked }; // 단위가 달라 확정 못 함
    if (!ing.qty) return { ing, ingredientId, need: 'have', have: total, picked };
    return { ing, ingredientId, need: total + 1e-9 >= need ? 'have' : 'short', have: total, picked };
  });
  const required = lines.filter((l) => !l.ing.optional && !(l.ing.seasoning && q.assumeSeasoning));
  const ok = (l: LineStatus) => l.need === 'have' || l.need === 'seasoning';
  const usedIds = new Set(lines.map((l) => l.ingredientId).filter(Boolean) as string[]);
  return {
    recipe,
    lines,
    usedPicked: q.picked.filter((id) => usedIds.has(id)).length,
    pickedTotal: q.picked.length,
    haveRequired: required.filter(ok).length,
    required: required.length,
    missing: required.filter((l) => !ok(l)),
    urgentUsed: [...usedIds].filter((id) => urgentIds.has(id)).length,
  };
}

export function search(recipes: Recipe[], lots: Lot[], q: Query, urgentIds: Set<string>): Result[] {
  const owned = new Set(lots.filter((l) => l.qty > 0).map((l) => l.ingredientId));
  const picked = new Set(q.picked);
  const exclude = q.exclude.map(norm).filter(Boolean);
  const out: Result[] = [];
  for (const recipe of recipes) {
    if (q.maxMinutes && recipe.minutes > q.maxMinutes) continue;
    if (q.level && recipe.level !== q.level) continue;
    if (exclude.length && recipe.ingredients.some((i) => exclude.some((x) => norm(i.name).includes(x)))) continue;
    const r = evaluate(recipe, lots, q, urgentIds);
    // 고른 재료를 하나 이상 (모두 사용이면 전부) 써야
    if (q.mode !== 'all' && q.picked.length) {
      if (r.usedPicked === 0) continue;
      if (q.useAll && r.usedPicked < q.picked.length) continue;
    }
    if (q.mode === 'soon' && r.urgentUsed === 0) continue;
    // 추가 재료 범위
    const required = r.lines.filter((l) => !l.ing.optional && !(l.ing.seasoning && q.assumeSeasoning));
    if (q.scope === 'picked' && required.some((l) => !l.ingredientId || !picked.has(l.ingredientId))) continue;
    if (q.scope === 'fridge' && required.some((l) => !l.ingredientId || !owned.has(l.ingredientId))) continue;
    out.push(r);
  }
  return out.sort((a, b) => b.urgentUsed * (q.mode === 'soon' ? 10 : 0) - a.urgentUsed * (q.mode === 'soon' ? 10 : 0) || b.usedPicked - a.usedPicked || a.missing.length - b.missing.length || (a.recipe.source ? 1 : 0) - (b.recipe.source ? 1 : 0) || a.recipe.minutes - b.recipe.minutes);
}

/** 결과가 없을 때 조건 완화 후보 (사용자가 직접 골라요) */
export function relaxations(recipes: Recipe[], lots: Lot[], q: Query, urgentIds: Set<string>) {
  const tries: { label: string; patch: Partial<Query> }[] = [];
  if (q.useAll) tries.push({ label: '고른 재료 일부만 써도 돼요', patch: { useAll: false } });
  if (q.scope === 'picked') tries.push({ label: '냉장고의 다른 재료도 쓰기', patch: { scope: 'fridge' } });
  if (q.scope !== 'any') tries.push({ label: '없는 재료도 포함', patch: { scope: 'any' } });
  if (!q.assumeSeasoning) tries.push({ label: '기본 양념은 있다고 보기', patch: { assumeSeasoning: true } });
  if (q.maxMinutes) tries.push({ label: '조리 시간 제한 풀기', patch: { maxMinutes: undefined } });
  if (q.level) tries.push({ label: '난이도 제한 풀기', patch: { level: undefined } });
  return tries.map((t) => ({ ...t, count: search(recipes, lots, { ...q, ...t.patch }, urgentIds).length })).filter((t) => t.count > 0);
}
