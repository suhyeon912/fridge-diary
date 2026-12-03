// 단위 바꾸기: 무게(g·kg) · 부피(ml·L) 만 서로 바꿔요. 나머지(개·모·단…)는 같은 단위끼리만.
const BASE: Record<string, [string, number]> = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], L: ['ml', 1000], l: ['ml', 1000] };

export function convert(qty: number, from: string, to: string): number | null {
  if (from === to) return qty;
  const a = BASE[from];
  const b = BASE[to];
  if (!a || !b || a[0] !== b[0]) return null;
  return (qty * a[1]) / b[1];
}
