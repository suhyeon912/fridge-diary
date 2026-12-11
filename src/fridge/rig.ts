// 카메라 · 문 상태. 화면(React)과 3D 씬(매 프레임)이 같이 쓰는 값이라 ref 객체로 공유해요.
import type { Fridge } from '@/lib/types';

import { DIM, compartmentRanges, doorToWorld, zoneBox, zonePoint } from './geometry';

export type View =
  | { kind: 'front' } // 주방 화면: 정면 고정, 냉장고가 화면에 꽉 차게
  | { kind: 'door'; door: 'freezer' | 'fridge' } // 열린 문 안쪽 전체 (포켓을 한눈에)
  | { kind: 'whole' } // 냉장고 전체 (문이 닫혀 있으면 외관, 열려 있으면 내부)
  | { kind: 'focus'; zoneId: string; top: boolean }; // 칸 하나에 카메라 집중 (top = 위에서 보기)

export type Doors = { freezer: boolean; fridge: boolean };

/** 사용자가 손으로 돌리고(yaw·pitch) 옮긴(panX·panY, m) 만큼 (뷰가 바뀌면 0으로) */
export type Rig = { yaw: number; pitch: number; zoom: number; panX: number; panY: number; reduceMotion: boolean };

export const newRig = (): Rig => ({ yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0, reduceMotion: false });

export const LIMITS = { yaw: 0.6, pitchUp: 0.35, pitchDown: 0.25, zoomMin: 0.4, zoomMax: 1.7, panX: [-0.5, 1.0] as const, panY: [-0.9, 0.9] as const };

export const FOV = 38;

/** 화면 비율에 맞춰 폭 w · 높이 h 가 다 보이는 거리 */
function fitDist(w: number, h: number, aspect: number) {
  const t = Math.tan(((FOV / 2) * Math.PI) / 180);
  return Math.max(h / 2 / t, w / 2 / (t * aspect));
}

export type CamGoal = { target: [number, number, number]; yaw: number; pitch: number; dist: number };

export function cameraGoal(f: Fridge, view: View, doors: Doors, aspect: number): CamGoal {
  const r = compartmentRanges(f);
  if (view.kind === 'focus') {
    const z = f.zones.find((x) => x.id === view.zoneId);
    if (z) {
      const b = zoneBox(f, z);
      const local = zonePoint(b, 0.5, 0.5);
      if (b.parent === 'body') {
        const target: [number, number, number] = [local[0], local[1] + (view.top ? 0 : b.h * 0.3), local[2]];
        const dist = fitDist(b.w + 0.12, (view.top ? b.d : b.h) + 0.2, aspect) * 1.05;
        return { target, yaw: 0, pitch: view.top ? 1.42 : 0.42, dist };
      }
      // 문 포켓: 열린 문 안쪽 면을 정면으로
      const world = doorToWorld([local[0], local[1] + b.h * 0.4, local[2]], DIM.openAngle);
      const yaw = Math.atan2(-Math.sin(DIM.openAngle), -Math.cos(DIM.openAngle));
      return { target: world, yaw, pitch: view.top ? 1.3 : 0.35, dist: fitDist(b.w + 0.12, b.h + 0.25, aspect) * 1.05 };
    }
  }
  if (view.kind === 'door') {
    // 열린 문 안쪽 면을 정면으로, 문 전체가 화면에 꽉 차게
    const [y0, y1] = view.door === 'fridge' ? [DIM.base, r.split] : [r.split, r.height];
    const center = doorToWorld([-DIM.W / 2, (y0 + y1) / 2, -0.05], DIM.openAngle);
    const yaw = Math.atan2(-Math.sin(DIM.openAngle), -Math.cos(DIM.openAngle));
    return { target: center, yaw, pitch: 0.12, dist: fitDist(DIM.W + 0.08, y1 - y0 + 0.08, aspect) + 0.05 };
  }
  if (view.kind === 'front') {
    // 앞면이 화면에 꽉 차고, 냉장고 바닥이 화면 아래 끝에 닿게
    const front = DIM.D / 2 + DIM.doorT;
    const fit = fitDist(DIM.W + 0.03, r.height + 0.01, aspect);
    const halfH = Math.tan(((FOV / 2) * Math.PI) / 180) * fit;
    return { target: [0, halfH, 0], yaw: 0, pitch: 0, dist: fit + front };
  }
  const open = doors.freezer || doors.fridge;
  if (!open) return { target: [0, r.height / 2, 0], yaw: 0.32, pitch: 0.1, dist: fitDist(DIM.W * 1.6, r.height * 1.38, aspect) };
  // 문이 열리면 열린 칸이 화면 가운데에 꽉 차게 (정면, 살짝 위에서). 열린 문은 오른쪽으로 비켜나요
  const [y0, y1] = doors.freezer && !doors.fridge ? [r.freezer.bottom - 0.04, r.height] : doors.fridge && !doors.freezer ? [0, r.fridge.top + 0.04] : [0, r.height];
  return { target: [0, (y0 + y1) / 2, 0.12], yaw: 0, pitch: 0.08, dist: fitDist(DIM.W + 0.1, y1 - y0 + 0.08, aspect) + DIM.D / 2 };
}
