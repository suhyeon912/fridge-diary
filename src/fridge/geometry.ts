// 냉장고 3D 치수와 칸 배치 계산 (단위: m, 원점 = 바닥 가운데, +z = 앞쪽)
// 칸(Zone)의 위치는 데이터(층·좌우·높이)에서 계산해요. 구조를 바꿔도 재료 좌표(0~1)는 그대로예요.
import type { Fridge, Zone } from '@/lib/types';

export const DIM = {
  W: 0.72, // 폭
  D: 0.66, // 깊이 (문 제외)
  H: 1.8, // 높이
  wall: 0.035,
  base: 0.07, // 바닥 받침
  divider: 0.05, // 냉동실·냉장실 사이 칸막이
  doorT: 0.06, // 문 두께
  pocketDepth: 0.1,
  pocketClear: 0.13, // 포켓이 들어갈 앞쪽 여유
  openAngle: 1.92, // 문 열림 각도 (rad, 약 110°)
};

const IW = DIM.W - DIM.wall * 2; // 안쪽 폭
const BACK = -DIM.D / 2 + DIM.wall; // 안쪽 뒷벽 z
const FRONT = DIM.D / 2; // 앞 열린 면 z
const SHELF_FRONT = FRONT - DIM.pocketClear;

/** 칸막이·냉동실 높이는 칸 높이 합으로 정해요 */
export function compartmentRanges(f: Fridge) {
  const levelsH = (c: 'fridge' | 'freezer') => {
    const byLevel = new Map<number, number>();
    for (const z of f.zones) if (z.compartment === c && z.kind !== 'pocket') byLevel.set(z.level, Math.max(byLevel.get(z.level) ?? 0, z.height));
    return [...byLevel.entries()].sort((a, b) => a[0] - b[0]);
  };
  const fr = levelsH('fridge');
  const fz = levelsH('freezer');
  const fridgeBottom = DIM.base + DIM.wall;
  const fridgeTop = fridgeBottom + fr.reduce((s, [, h]) => s + h, 0);
  const freezerBottom = fridgeTop + DIM.divider;
  const freezerTop = freezerBottom + fz.reduce((s, [, h]) => s + h, 0);
  return {
    fridge: { bottom: fridgeBottom, top: fridgeTop, levels: fr },
    freezer: { bottom: freezerBottom, top: freezerTop, levels: fz },
    height: freezerTop + DIM.wall,
    /** 문 경계 (칸막이 가운데) */
    split: fridgeTop + DIM.divider / 2,
  };
}

export type ZoneBox = {
  /** 어느 물체에 붙어 있나: 몸체 또는 문 (문이면 좌표는 문 기준) */
  parent: 'body' | 'freezerDoor' | 'fridgeDoor';
  /** 바닥 가운데 (parent 좌표) */
  floor: [number, number, number];
  /** 배치 가능한 폭(x) · 깊이(z) · 높이(y) */
  w: number;
  d: number;
  h: number;
};

export function zoneBox(f: Fridge, z: Zone): ZoneBox {
  const r = compartmentRanges(f);
  if (z.kind === 'pocket') {
    // 문 안쪽 포켓. 문 기준 좌표: 경첩(오른쪽 앞 모서리)이 원점, 문 판은 x -W~0
    const pockets = f.zones.filter((p) => p.kind === 'pocket' && p.compartment === z.compartment).sort((a, b) => a.level - b.level);
    const doorBottom = z.compartment === 'fridge' ? DIM.base : r.split + 0.005;
    let y = doorBottom + 0.12;
    for (const p of pockets) {
      if (p.id === z.id) break;
      y += p.height;
    }
    return { parent: z.compartment === 'fridge' ? 'fridgeDoor' : 'freezerDoor', floor: [-DIM.W / 2, y, -0.012 - DIM.pocketDepth / 2], w: IW - 0.06, d: DIM.pocketDepth - 0.02, h: Math.min(0.2, z.height - 0.04) };
  }
  const c = r[z.compartment === 'freezer' ? 'freezer' : 'fridge'];
  let y = c.bottom;
  for (const [lv, h] of c.levels) {
    if (lv === z.level) break;
    y += h;
  }
  const half = IW / 2;
  const [x0, x1] = z.side === 'left' ? [-half, -0.006] : z.side === 'right' ? [0.006, half] : [-half, half];
  const front = z.kind === 'drawer' ? FRONT - 0.02 : SHELF_FRONT;
  const plate = z.level === 0 ? 0 : 0.012; // 유리 선반 두께
  return { parent: 'body', floor: [(x0 + x1) / 2, y + plate, (BACK + front) / 2], w: x1 - x0 - 0.04, d: front - BACK - 0.04, h: z.height - plate - 0.02 };
}

/** 칸 안 정규화 좌표 (x 0~1 왼→오, z 0 앞~1 뒤) → parent 좌표 */
export function zonePoint(b: ZoneBox, x: number, z: number): [number, number, number] {
  return [b.floor[0] + (x - 0.5) * b.w, b.floor[1], b.floor[2] + (0.5 - z) * b.d];
}

/** parent 좌표 → 정규화 좌표 (칸 밖이면 가장자리로) */
export function zoneNorm(b: ZoneBox, px: number, pz: number, margin = 0.06) {
  const clamp = (v: number) => Math.min(1 - margin, Math.max(margin, v));
  return { x: clamp((px - b.floor[0]) / b.w + 0.5), z: clamp(0.5 - (pz - b.floor[2]) / b.d) };
}

/** 문 경첩 위치 (오른쪽 앞) */
export const HINGE: [number, number] = [DIM.W / 2, DIM.D / 2];

/** 문 기준 좌표 → 세계 좌표 (문 열림 각도 a) */
export function doorToWorld([x, y, z]: [number, number, number], a: number): [number, number, number] {
  const c = Math.cos(a);
  const s = Math.sin(a);
  return [HINGE[0] + x * c + z * s, y, HINGE[1] - x * s + z * c];
}
