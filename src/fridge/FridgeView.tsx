'use no memo'; // 3D·제스처 코드는 ref 를 직접 다뤄서 React Compiler 최적화에서 빼요
// 3D 캔버스 + 손가락/마우스 입력.
// 모드: 둘러보기(빈 곳 끌기 = 시점 회전, 두 손가락/휠 = 확대) · 위치 편집(재료 끌기 = 선반 위에서 이동) · 요리 재료 고르기(누르기 = 바구니)
import { useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import { PanResponder, Platform, View, type GestureResponderEvent } from 'react-native';
import * as THREE from 'three';

import type { Fridge, Ingredient, Lot, Sticker } from '@/lib/types';

import { zoneBox, zoneNorm } from './geometry';
import { Canvas as R3FCanvas } from './r3f';
import { LIMITS, type Doors, type Rig, type View as FView } from './rig';
import { FridgeScene, type DragState, type SceneApi } from './Scene';

export type Hit = { lotId?: string; zoneId?: string; door?: 'freezer' | 'fridge' } | null;

type Props = {
  fridge: Fridge;
  lots: Lot[];
  ingredient: (id: string) => Ingredient | undefined;
  stickers: Sticker[];
  view: FView;
  doors: Doors;
  rig: React.MutableRefObject<Rig>;
  selectedId: string | null;
  picked: Set<string>;
  urgent: Set<string>;
  accent: string;
  /** 위치 편집 모드 */
  editing: boolean;
  onTap: (hit: Hit) => void;
  onLongPress: (hit: Hit) => void;
  /** 끌어서 놓은 위치 저장 */
  onMove: (lotId: string, x: number, z: number) => void;
  onNoGL?: () => void;
  /** 주방 화면: 돌리기·확대 없이 누르기만 */
  locked?: boolean;
  /** 3D 바탕색 */
  bg?: string;
  /** 조명 없이 평평한 색 (톤 매핑 끄기) */
  flat?: boolean;
  /** 끌기 = 시점 옮기기(정면 유지). 없으면 끌기 = 돌리기 */
  pan?: boolean;
};

// 웹(dpr 지원)·앱 Canvas 의 props 타입이 조금 달라서 공통으로 묶어요
const Canvas = R3FCanvas as unknown as React.ComponentType<Record<string, unknown> & { children: React.ReactNode }>;

const ray = new THREE.Raycaster();

function visibleChain(o: THREE.Object3D | null): boolean {
  for (let n = o; n; n = n.parent) if (!n.visible) return false;
  return true;
}

export function FridgeView(p: Props) {
  const api = useRef<SceneApi | null>(null);
  const drag = useRef<DragState>(null);
  const [ok, setOk] = useState(true);
  const latest = useRef(p);
  latest.current = p;

  // 화면 좌표 → 레이
  const cast = (x: number, y: number) => {
    const a = api.current;
    if (!a) return [];
    const ndc = new THREE.Vector2((x / a.size.width) * 2 - 1, -(y / a.size.height) * 2 + 1);
    ray.setFromCamera(ndc, a.camera);
    return ray.intersectObjects(a.scene.children, true).filter((h) => visibleChain(h.object) || h.object.userData.zoneId || h.object.userData.floorOf);
  };

  const pick = (x: number, y: number): Hit => {
    let zone: string | undefined;
    for (const h of cast(x, y)) {
      const u = h.object.userData;
      if (u.lotId && visibleChain(h.object)) {
        // 투명한 여백을 누른 건 넘겨요
        const uv = h.uv;
        const mat = (h.object as THREE.Mesh).material as THREE.MeshBasicMaterial;
        if (uv && mat.map && alphaAt(mat.map, uv) < 0.3) continue;
        return { lotId: u.lotId };
      }
      if (u.door) return { door: u.door };
      if (u.zoneId && !zone) zone = u.zoneId;
    }
    return zone ? { zoneId: zone } : null;
  };

  /** 끄는 중: 그 칸 바닥 평면과 만나는 점 → 칸 좌표 (칸 밖으로는 못 나가요) */
  const dragTo = (x: number, y: number) => {
    const d = drag.current;
    if (!d) return;
    const lot = latest.current.lots.find((l) => l.id === d.id);
    const zone = lot && latest.current.fridge.zones.find((z) => z.id === lot.zoneId);
    if (!lot || !zone) return;
    const box = zoneBox(latest.current.fridge, zone);
    const h = cast(x, y).find((i) => i.object.userData.floorOf === zone.id);
    if (!h) return;
    const local = h.object.parent!.worldToLocal(h.point.clone());
    drag.current = { id: d.id, ...zoneNorm(box, local.x, local.z) };
  };

  const g = useRef({ x: 0, y: 0, t: 0, moved: false, mode: 'none' as 'none' | 'orbit' | 'drag' | 'pinch', pinch: 0, zoom0: 1, yaw0: 0, pitch0: 0, panX0: 0, panY0: 0, long: null as ReturnType<typeof setTimeout> | null });

  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderTerminationRequest: () => false,
        onPanResponderGrant: (e: GestureResponderEvent) => {
          const s = g.current;
          const { locationX: x, locationY: y } = e.nativeEvent;
          s.x = x;
          s.y = y;
          s.t = Date.now();
          s.moved = false;
          s.yaw0 = latest.current.rig.current.yaw;
          s.pitch0 = latest.current.rig.current.pitch;
          s.panX0 = latest.current.rig.current.panX;
          s.panY0 = latest.current.rig.current.panY;
          s.mode = 'orbit';
          const hit = pick(x, y);
          if (latest.current.editing && hit?.lotId) {
            s.mode = 'drag';
            const lot = latest.current.lots.find((l) => l.id === hit.lotId)!;
            drag.current = { id: lot.id, x: lot.x, z: lot.z };
            latest.current.onTap(hit);
          }
          if (s.long) clearTimeout(s.long);
          s.long = setTimeout(() => {
            if (!s.moved && s.mode !== 'drag' && hit?.lotId) {
              s.mode = 'none';
              latest.current.onLongPress(hit);
            }
          }, 480);
        },
        onPanResponderMove: (e, gs) => {
          const s = g.current;
          const touches = e.nativeEvent.touches ?? [];
          if (latest.current.locked) {
            if (Math.abs(gs.dx) + Math.abs(gs.dy) > 6) s.moved = true;
            return;
          }
          if (touches.length >= 2) {
            const dist = Math.hypot(touches[0].pageX - touches[1].pageX, touches[0].pageY - touches[1].pageY);
            if (s.mode !== 'pinch') {
              s.mode = 'pinch';
              s.pinch = dist;
              s.zoom0 = latest.current.rig.current.zoom;
            }
            const z = s.zoom0 * (s.pinch / Math.max(1, dist));
            latest.current.rig.current.zoom = Math.min(LIMITS.zoomMax, Math.max(LIMITS.zoomMin, z));
            s.moved = true;
            return;
          }
          if (Math.abs(gs.dx) + Math.abs(gs.dy) > 6) s.moved = true;
          if (s.mode === 'drag') {
            dragTo(e.nativeEvent.locationX, e.nativeEvent.locationY);
          } else if (s.mode === 'orbit' && s.moved) {
            const r = latest.current.rig.current;
            if (latest.current.pan) {
              // 손가락을 따라 화면이 움직이게 (확대할수록 조금씩)
              const k = 0.0028 * r.zoom;
              r.panX = Math.min(LIMITS.panX[1], Math.max(LIMITS.panX[0], s.panX0 - gs.dx * k));
              r.panY = Math.min(LIMITS.panY[1], Math.max(LIMITS.panY[0], s.panY0 + gs.dy * k));
            } else {
              r.yaw = Math.min(LIMITS.yaw, Math.max(-LIMITS.yaw, s.yaw0 - gs.dx * 0.006));
              r.pitch = Math.min(LIMITS.pitchUp, Math.max(-LIMITS.pitchDown, s.pitch0 + gs.dy * 0.005));
            }
          }
        },
        onPanResponderRelease: () => {
          const s = g.current;
          if (s.long) clearTimeout(s.long);
          if (s.mode === 'drag' && drag.current) {
            const d = drag.current;
            if (s.moved) latest.current.onMove(d.id, d.x, d.z);
            drag.current = null;
          } else if (!s.moved && s.mode === 'orbit' && Date.now() - s.t < 450) {
            latest.current.onTap(pick(s.x, s.y));
          }
          s.mode = 'none';
        },
        onPanResponderTerminate: () => {
          drag.current = null;
          g.current.mode = 'none';
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // 웹: 마우스 휠로 확대
  const overlay = useRef<ComponentRef<typeof View>>(null);
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    const el = overlay.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const onWheel = (e: WheelEvent) => {
      if (latest.current.locked) return;
      e.preventDefault();
      const r = latest.current.rig.current;
      r.zoom = Math.min(LIMITS.zoomMax, Math.max(LIMITS.zoomMin, r.zoom * (1 + e.deltaY * 0.0012)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // WebGL 이 없는 기기 (웹)
  useEffect(() => {
    if (Platform.OS !== 'web') return;
    try {
      const c = document.createElement('canvas');
      if (!(c.getContext('webgl2') || c.getContext('webgl'))) {
        setOk(false);
        p.onNoGL?.();
      }
    } catch {
      setOk(false);
      p.onNoGL?.();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!ok) return null;

  return (
    <View style={{ flex: 1 }}>
      <Canvas dpr={[1, 2]} flat={!!(p.flat ?? p.locked)} camera={{ fov: 38, near: 0.05, far: 30, position: [0, 1, 4] }} gl={{ antialias: true }} style={{ flex: 1 }}>
        <FridgeScene
          fridge={p.fridge}
          lots={p.lots}
          ingredient={p.ingredient}
          stickers={p.stickers}
          view={p.view}
          doors={p.doors}
          rig={p.rig}
          drag={drag}
          selectedId={p.selectedId}
          picked={p.picked}
          urgent={p.urgent}
          accent={p.accent}
          bg={p.bg}
          onReady={(a) => (api.current = a)}
        />
      </Canvas>
      <View ref={overlay} style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0, cursor: p.editing ? 'grab' : 'pointer'} as never} {...responder.panHandlers} />
    </View>
  );
}

/* 투명 픽셀 판정: 웹은 이미지에서 읽고, 앱은 알 수 없으니 항상 통과 */
const alphaCache = new WeakMap<object, { w: number; h: number; data: Uint8ClampedArray } | null>();
function alphaAt(tex: THREE.Texture, uv: THREE.Vector2) {
  const img = tex.image as (HTMLImageElement & { width: number; height: number }) | undefined;
  if (Platform.OS !== 'web' || !img || !('naturalWidth' in img)) return 1;
  let a = alphaCache.get(img);
  if (a === undefined) {
    try {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d')!;
      ctx.drawImage(img, 0, 0, 64, 64);
      a = { w: 64, h: 64, data: ctx.getImageData(0, 0, 64, 64).data };
    } catch {
      a = null;
    }
    alphaCache.set(img, a);
  }
  if (!a) return 1;
  const x = Math.min(a.w - 1, Math.max(0, Math.floor(uv.x * a.w)));
  const y = Math.min(a.h - 1, Math.max(0, Math.floor((1 - uv.y) * a.h)));
  return a.data[(y * a.w + x) * 4 + 3] / 255;
}
