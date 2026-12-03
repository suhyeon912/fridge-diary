// 재고 계산 도우미 (화면·3D 공용)
import { CATALOG } from './catalog';
import { diffDays, todayKey } from './format';
import type { Data, Fridge, Ingredient, Lot, Zone } from './types';

export const ingredientOf = (data: Data, id: string): Ingredient | undefined =>
  CATALOG.find((x) => x.id === id) ?? data.ingredients.find((x) => x.id === id);

export const allIngredients = (data: Data) => [...data.ingredients, ...CATALOG];

export const zoneOf = (fridge: Fridge | undefined, id: string): Zone | undefined => fridge?.zones.find((z) => z.id === id);

export type ExpiryState = { kind: 'none' | 'ok' | 'soon' | 'today' | 'past'; days?: number; label: string };

/** 소비기한 상태. 날짜가 없으면 '미설정' (임의 날짜를 만들지 않아요) */
export function expiryOf(lot: Lot, soonDays: number): ExpiryState {
  if (!lot.expiresAt) return { kind: 'none', label: '기한 미설정' };
  const d = diffDays(todayKey(), lot.expiresAt);
  if (d < 0) return { kind: 'past', days: d, label: `${-d}일 지남` };
  if (d === 0) return { kind: 'today', days: 0, label: '오늘까지' };
  if (d <= soonDays) return { kind: 'soon', days: d, label: `D-${d}` };
  return { kind: 'ok', days: d, label: `D-${d}` };
}

export const isUrgent = (e: ExpiryState) => e.kind === 'soon' || e.kind === 'today' || e.kind === 'past';

export function summary(data: Data) {
  const lots = data.lots;
  const kinds = new Set(lots.map((l) => l.ingredientId)).size;
  const urgent = lots.filter((l) => isUrgent(expiryOf(l, data.settings.soonDays))).length;
  return { count: lots.length, kinds, urgent };
}

export const zoneLabel = (z: Zone) => `${z.compartment === 'freezer' ? '냉동실' : '냉장실'} · ${z.name}`;

/** 칸 순서 (이전/다음 이동용): 냉동실 위→아래, 냉장실 위→아래, 포켓 */
export function zoneOrder(f: Fridge): Zone[] {
  const rank = (z: Zone) => (z.compartment === 'freezer' ? 0 : 100) + (z.kind === 'pocket' ? 50 : 0) - z.level * 2 + (z.side === 'right' ? 1 : 0);
  return [...f.zones].sort((a, b) => rank(a) - rank(b));
}

/** 새 재료를 놓을 빈 자리: 앞쪽부터 격자로 훑어 다른 재료와 가장 먼 곳 */
export function freeSpot(lots: Lot[], zoneId: string): { x: number; z: number } {
  const here = lots.filter((l) => l.zoneId === zoneId);
  let best = { x: 0.5, z: 0.25, d: -1 };
  for (const z of [0.2, 0.45, 0.7]) for (const x of [0.2, 0.4, 0.6, 0.8]) {
    const d = here.length ? Math.min(...here.map((l) => Math.hypot(l.x - x, (l.z - z) * 0.8))) : 1;
    if (d > best.d + 0.02) best = { x, z, d };
  }
  return { x: best.x, z: best.z };
}
