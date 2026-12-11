'use no memo'; // 3D·제스처 코드는 ref 를 직접 다뤄서 React Compiler 최적화에서 빼요
// 3D 냉장고 씬 (웹·앱 공용). 실제 깊이가 있는 칸 · 경첩으로 열리는 문 · 다이컷 스티커.
// 입력(탭·드래그·핀치)은 FridgeView 가 받아서 레이캐스트로 처리하고, 여기서는 그리기와 카메라 이동만 해요.
import { useMemo, useRef, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

import { kitsch } from '@/lib/theme';
import type { Fridge, Ingredient, Lot, Sticker, Zone } from '@/lib/types';

import { DIM, compartmentRanges, zoneBox, zonePoint, type ZoneBox } from './geometry';
import { useFrame, useThree } from './r3f';
import { cameraGoal, FOV, type Doors, type Rig, type View } from './rig';
import { stickerTexture } from './textures';

export type DragState = { id: string; x: number; z: number } | null;

export type SceneApi = {
  camera: THREE.Camera;
  scene: THREE.Scene;
  size: { width: number; height: number };
  doorAngle: { freezer: number; fridge: number };
};

type Props = {
  fridge: Fridge;
  lots: Lot[];
  ingredient: (id: string) => Ingredient | undefined;
  stickers: Sticker[];
  view: View;
  doors: Doors;
  rig: MutableRefObject<Rig>;
  drag: MutableRefObject<DragState>;
  selectedId: string | null;
  picked: Set<string>;
  urgent: Set<string>;
  accent: string;
  bg?: string;
  onReady: (api: SceneApi) => void;
};

const LINING = '#F7F2E6';
const GLASS = kitsch.soda;

const lighten = (hex: string, t: number) => '#' + new THREE.Color(hex).lerp(new THREE.Color('#FFFFFF'), t).getHexString();

export function FridgeScene(p: Props) {
  const { fridge, view } = p;
  const r = useMemo(() => compartmentRanges(fridge), [fridge]);
  const focusZone = view.kind === 'focus' ? fridge.zones.find((z) => z.id === view.zoneId) : undefined;
  const focusBox = focusZone ? zoneBox(fridge, focusZone) : undefined;
  const top = view.kind === 'focus' && view.top;

  // 문 각도 (부드럽게 열고 닫기)
  const angle = useRef({ freezer: 0, fridge: 0 });
  const freezerDoor = useRef<THREE.Group>(null);
  const fridgeDoor = useRef<THREE.Group>(null);
  const want = {
    freezer: p.doors.freezer || focusZone?.compartment === 'freezer' || (view.kind === 'door' && view.door === 'freezer') ? DIM.openAngle : 0,
    fridge: p.doors.fridge || focusZone?.compartment === 'fridge' || (view.kind === 'door' && view.door === 'fridge') ? DIM.openAngle : 0,
  };

  const { camera, scene, size } = useThree();
  const api = useRef<SceneApi | null>(null);
  if (!api.current) {
    api.current = { camera, scene, size, doorAngle: angle.current };
    p.onReady(api.current);
  }
  api.current.size = size;

  // 카메라: 목표 지점을 향해 매 프레임 조금씩
  const cur = useRef<{ target: THREE.Vector3; pos: THREE.Vector3 } | null>(null);
  useFrame((_, dt) => {
    const k = p.rig.current.reduceMotion ? 1 : 1 - Math.exp(-dt * 6);
    angle.current.freezer += (want.freezer - angle.current.freezer) * (p.rig.current.reduceMotion ? 1 : 1 - Math.exp(-dt * 7));
    angle.current.fridge += (want.fridge - angle.current.fridge) * (p.rig.current.reduceMotion ? 1 : 1 - Math.exp(-dt * 7));
    if (freezerDoor.current) freezerDoor.current.rotation.y = angle.current.freezer;
    if (fridgeDoor.current) fridgeDoor.current.rotation.y = angle.current.fridge;

    const g = cameraGoal(fridge, view, p.doors, size.width / Math.max(1, size.height));
    const yaw = g.yaw + p.rig.current.yaw;
    const pitch = Math.min(1.5, Math.max(-0.2, g.pitch + p.rig.current.pitch));
    const dist = g.dist * p.rig.current.zoom;
    const target = new THREE.Vector3(g.target[0] + p.rig.current.panX, g.target[1] + p.rig.current.panY, g.target[2]);
    const pos = new THREE.Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(target);
    if (!cur.current) cur.current = { target: target.clone(), pos: pos.clone() };
    cur.current.target.lerp(target, k);
    cur.current.pos.lerp(pos, k);
    camera.position.copy(cur.current.pos);
    camera.lookAt(cur.current.target);
    const cam = camera as THREE.PerspectiveCamera;
    if (cam.fov !== FOV) {
      cam.fov = FOV;
      cam.updateProjectionMatrix();
    }
  });

  // 칸을 크게 봐도 다른 칸 재료는 그대로 보여요 (손으로 옮겨 다른 칸도 바로 볼 수 있게). 위에서 보기일 때만 가리는 칸을 숨겨요
  const zoneLook = (z: Zone, b: ZoneBox): 'on' | 'dim' | 'off' => {
    if (!focusZone || !focusBox || !top) return 'on';
    if (z.id === focusZone.id) return 'on';
    if (b.parent !== focusBox.parent) return 'off';
    if (b.floor[1] > focusBox.floor[1] + 0.01) return 'off';
    return 'on';
  };

  const body = fridge.bodyColor;
  const doorColor = lighten(body, 0.12);
  const zones = fridge.zones.map((z) => ({ z, b: zoneBox(fridge, z) }));
  const hideTop = top && focusBox?.parent === 'body';

  const sticker = (lot: Lot, b: ZoneBox, look: 'on' | 'dim' | 'off') => (
    <StickerSprite
      key={lot.id}
      lot={lot}
      box={b}
      size={(p.ingredient(lot.ingredientId)?.size ?? 0.1) * (lot.scale || 1)}
      texture={stickerTexture(lot.stickerId, p.stickers)}
      hidden={look !== 'on'}
      selected={p.selectedId === lot.id}
      picked={p.picked.has(lot.id)}
      urgent={p.urgent.has(lot.id)}
      accent={p.accent}
      drag={p.drag}
      top={top}
    />
  );
  const lotsIn = (id: string) => p.lots.filter((l) => l.zoneId === id);

  return (
    <>
      <color attach="background" args={[p.bg ?? kitsch.cream]} />
      <hemisphereLight args={['#FFFDF5', '#E9DFC6', 1.25]} />
      {/* 주방 정면: 하얀 몸체가 회색으로 보이지 않게 밝게 · 평평하게 */}
      {view.kind === 'front' ? <ambientLight intensity={1.1} /> : null}
      <directionalLight position={[1.6, 3, 2.4]} intensity={1.35} />
      <directionalLight position={[-2, 1.5, 1]} intensity={0.35} />
      <pointLight position={[0, r.fridge.top - 0.1, 0.1]} intensity={p.doors.fridge || focusZone?.compartment === 'fridge' ? 0.8 : 0} distance={1.4} color="#FFF6DD" />
      <pointLight position={[0, r.freezer.top - 0.08, 0.1]} intensity={p.doors.freezer || focusZone?.compartment === 'freezer' ? 0.6 : 0} distance={1} color="#EAF6FF" />

      {/* 바닥과 그림자 */}
      {view.kind !== 'front' ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, -0.001, 0]}>
          <circleGeometry args={[3, 48]} />
          <meshStandardMaterial color={p.bg ? kitsch.floor : '#F4EAD2'} />
        </mesh>
      ) : null}
      {view.kind !== 'front' ? (
        <mesh rotation-x={-Math.PI / 2} position={[0, 0.001, 0.05]} scale={[1.25, 0.9, 1]}>
          <circleGeometry args={[0.5, 40]} />
          <meshBasicMaterial color="#34352E" transparent opacity={0.12} depthWrite={false} />
        </mesh>
      ) : (
        // 주방 정면: 문 뒤 잉크색 판 → 문 둘레 · 문 사이에 외곽선처럼 보여요 (2.5D 그림과 어울리게)
        <mesh position={[0, (DIM.base + r.height) / 2, DIM.D / 2 + 0.0005]}>
          <planeGeometry args={[DIM.W + 0.024, r.height - DIM.base + 0.024]} />
          <meshBasicMaterial color={kitsch.ink} />
        </mesh>
      )}

      {/* 몸체 */}
      <group>
        <Box size={[DIM.wall, r.height - DIM.base, DIM.D]} pos={[-DIM.W / 2 + DIM.wall / 2, DIM.base + (r.height - DIM.base) / 2, 0]} color={body} rounded />
        <Box size={[DIM.wall, r.height - DIM.base, DIM.D]} pos={[DIM.W / 2 - DIM.wall / 2, DIM.base + (r.height - DIM.base) / 2, 0]} color={body} rounded />
        <Box size={[DIM.W, r.height - DIM.base, DIM.wall]} pos={[0, DIM.base + (r.height - DIM.base) / 2, -DIM.D / 2 + DIM.wall / 2]} color={body} rounded />
        {!hideTop ? <Box size={[DIM.W, DIM.wall, DIM.D]} pos={[0, r.height - DIM.wall / 2, 0]} color={body} rounded /> : null}
        <Box size={[DIM.W, DIM.wall, DIM.D]} pos={[0, DIM.base + DIM.wall / 2, 0]} color={body} />
        {!(hideTop && focusZone?.compartment === 'fridge') ? <Box size={[DIM.W - DIM.wall * 2, DIM.divider, DIM.D - DIM.wall]} pos={[0, r.fridge.top + DIM.divider / 2, DIM.wall / 2]} color={LINING} /> : null}
        {/* 안쪽 벽 (밝은 색) */}
        <Panel size={[DIM.W - DIM.wall * 2, r.height - DIM.base - DIM.wall * 2]} pos={[0, (r.height + DIM.base) / 2, -DIM.D / 2 + DIM.wall + 0.001]} color={LINING} />
        {/* 받침 · 발 */}
        <Box size={[DIM.W - 0.04, DIM.base, DIM.D - 0.06]} pos={[0, DIM.base / 2, -0.02]} color="#4A4A40" />
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * (DIM.W / 2 - 0.08), 0.02, DIM.D / 2 - 0.08]}>
            <cylinderGeometry args={[0.03, 0.035, 0.04, 16]} />
            <meshStandardMaterial color="#34352E" />
          </mesh>
        ))}

        {/* 선반 · 서랍 (몸체에 붙은 칸) */}
        {zones.filter(({ b }) => b.parent === 'body').map(({ z, b }) => {
          const look = zoneLook(z, b);
          return (
            <group key={z.id}>
              {look !== 'off' ? <ZoneShell zone={z} box={b} dim={look === 'dim'} /> : null}
              <ZoneHit zone={z} box={b} />
              {lotsIn(z.id).map((l) => sticker(l, b, look))}
            </group>
          );
        })}
      </group>

      {/* 냉동실 문 */}
      <group ref={freezerDoor} position={[DIM.W / 2, 0, DIM.D / 2]}>
        <Door y0={r.split + 0.005} y1={r.height} color={doorColor} lining={LINING} kind="freezer" hide={hideTop && focusZone?.compartment === 'fridge'} />
        {zones.filter(({ b }) => b.parent === 'freezerDoor').map(({ z, b }) => {
          const look = zoneLook(z, b);
          return (
            <group key={z.id}>
              {look !== 'off' ? <ZoneShell zone={z} box={b} dim={look === 'dim'} /> : null}
              <ZoneHit zone={z} box={b} />
              {lotsIn(z.id).map((l) => sticker(l, b, look))}
            </group>
          );
        })}
      </group>

      {/* 냉장실 문 */}
      <group ref={fridgeDoor} position={[DIM.W / 2, 0, DIM.D / 2]}>
        <Door y0={DIM.base} y1={r.split - 0.005} color={doorColor} lining={LINING} kind="fridge" />
        {zones.filter(({ b }) => b.parent === 'fridgeDoor').map(({ z, b }) => {
          const look = zoneLook(z, b);
          return (
            <group key={z.id}>
              {look !== 'off' ? <ZoneShell zone={z} box={b} dim={look === 'dim'} /> : null}
              <ZoneHit zone={z} box={b} />
              {lotsIn(z.id).map((l) => sticker(l, b, look))}
            </group>
          );
        })}
      </group>
    </>
  );
}

/* ---------- 부품 ---------- */

const roundedCache = new Map<string, THREE.BufferGeometry>();
function rounded(w: number, h: number, d: number) {
  const key = `${w.toFixed(3)}:${h.toFixed(3)}:${d.toFixed(3)}`;
  let g = roundedCache.get(key);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 3, Math.min(0.03, Math.min(w, h, d) / 2.2));
    roundedCache.set(key, g);
  }
  return g;
}

function Box({ size, pos, color, rounded: r, opacity }: { size: [number, number, number]; pos: [number, number, number]; color: string; rounded?: boolean; opacity?: number }) {
  return (
    <mesh position={pos} geometry={r ? rounded(...size) : undefined}>
      {r ? null : <boxGeometry args={size} />}
      <meshStandardMaterial color={color} roughness={0.55} transparent={opacity !== undefined} opacity={opacity ?? 1} depthWrite={opacity === undefined || opacity > 0.6} />
    </mesh>
  );
}

function Panel({ size, pos, color }: { size: [number, number]; pos: [number, number, number]; color: string }) {
  return (
    <mesh position={pos}>
      <planeGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.8} />
    </mesh>
  );
}

/** 문: 경첩(오른쪽 앞)이 원점, 판은 x -W~0 */
function Door({ y0, y1, color, lining, kind, hide }: { y0: number; y1: number; color: string; lining: string; kind: 'freezer' | 'fridge'; hide?: boolean }) {
  const h = y1 - y0;
  const handleH = Math.min(0.32, h * 0.45);
  const handleY = kind === 'freezer' ? y0 + 0.09 + handleH / 2 : y1 - 0.09 - handleH / 2;
  if (hide) return null;
  return (
    <group>
      <mesh position={[-DIM.W / 2, y0 + h / 2, DIM.doorT / 2]} geometry={rounded(DIM.W, h, DIM.doorT)} userData={{ door: kind }}>
        <meshStandardMaterial color={color} roughness={0.45} />
      </mesh>
      {/* 안쪽 면 · 고무 패킹 */}
      <mesh position={[-DIM.W / 2, y0 + h / 2, -0.001]} rotation-y={Math.PI}>
        <planeGeometry args={[DIM.W - 0.05, h - 0.05]} />
        <meshStandardMaterial color={lining} roughness={0.8} />
      </mesh>
      {/* 손잡이 (왼쪽) */}
      <mesh position={[-DIM.W + 0.06, handleY, DIM.doorT + 0.03]} userData={{ door: kind }}>
        <capsuleGeometry args={[0.016, handleH, 6, 12]} />
        <meshStandardMaterial color={kitsch.cream} roughness={0.3} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[-DIM.W + 0.06, handleY + (s * handleH) / 2, DIM.doorT + 0.012]}>
          <cylinderGeometry args={[0.012, 0.012, 0.03, 10]} />
          <meshStandardMaterial color={kitsch.cream} />
        </mesh>
      ))}
      {kind === 'fridge' ? (
        <mesh position={[-DIM.W / 2, y1 - 0.08, DIM.doorT + 0.002]}>
          <planeGeometry args={[0.16, 0.045]} />
          <meshStandardMaterial color={kitsch.butter} />
        </mesh>
      ) : null}
    </group>
  );
}

/** 칸 모양: 선반은 유리판, 서랍은 상자, 포켓은 바구니 */
function ZoneShell({ zone, box, dim }: { zone: Zone; box: ZoneBox; dim: boolean }) {
  const [cx, y, cz] = box.floor;
  const op = dim ? 0.18 : 1;
  if (zone.kind === 'shelf') {
    if (zone.level === 0) return null;
    return (
      <group>
        <Box size={[box.w + 0.04, 0.012, box.d + 0.04]} pos={[cx, y - 0.006, cz]} color={GLASS} opacity={dim ? 0.12 : 0.45} />
        <Box size={[box.w + 0.04, 0.02, 0.012]} pos={[cx, y - 0.004, cz + box.d / 2 + 0.02]} color={kitsch.cream} opacity={dim ? 0.2 : undefined} />
      </group>
    );
  }
  if (zone.kind === 'drawer') {
    const h = Math.min(box.h, 0.18);
    const fh = h * 0.75;
    const color = zone.compartment === 'freezer' ? GLASS : kitsch.matcha;
    return (
      <group>
        <Box size={[box.w + 0.02, 0.008, box.d + 0.02]} pos={[cx, y + 0.004, cz]} color={lighten(color, 0.4)} opacity={dim ? 0.15 : undefined} />
        <Box size={[0.008, h, box.d]} pos={[cx - box.w / 2 - 0.006, y + h / 2, cz]} color={color} opacity={dim ? 0.1 : 0.55} />
        <Box size={[0.008, h, box.d]} pos={[cx + box.w / 2 + 0.006, y + h / 2, cz]} color={color} opacity={dim ? 0.1 : 0.55} />
        <Box size={[box.w + 0.02, h, 0.008]} pos={[cx, y + h / 2, cz - box.d / 2 - 0.006]} color={color} opacity={dim ? 0.1 : 0.55} />
        <Box size={[box.w + 0.03, fh, 0.012]} pos={[cx, y + fh / 2, cz + box.d / 2 + 0.008]} color={color} opacity={dim ? 0.12 : 0.6} />
      </group>
    );
  }
  // 포켓
  const lip = 0.07;
  return (
    <group>
      <Box size={[box.w + 0.02, 0.01, box.d + 0.02]} pos={[cx, y - 0.005, cz]} color={lighten(GLASS, 0.3)} opacity={op < 1 ? 0.15 : undefined} />
      <Box size={[box.w + 0.02, lip, 0.01]} pos={[cx, y + lip / 2, cz - box.d / 2 - 0.01]} color={GLASS} opacity={dim ? 0.12 : 0.6} />
      <Box size={[0.01, lip, box.d + 0.02]} pos={[cx - box.w / 2 - 0.01, y + lip / 2, cz]} color={GLASS} opacity={dim ? 0.12 : 0.6} />
      <Box size={[0.01, lip, box.d + 0.02]} pos={[cx + box.w / 2 + 0.01, y + lip / 2, cz]} color={GLASS} opacity={dim ? 0.12 : 0.6} />
    </group>
  );
}

const invisible = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });

/** 누르기·끌기용 보이지 않는 칸 상자와 바닥 */
function ZoneHit({ zone, box }: { zone: Zone; box: ZoneBox }) {
  const [cx, y, cz] = box.floor;
  return (
    <group>
      <mesh position={[cx, y + box.h / 2, cz]} material={invisible} userData={{ zoneId: zone.id }}>
        <boxGeometry args={[box.w, box.h, box.d]} />
      </mesh>
      <mesh position={[cx, y, cz]} rotation-x={-Math.PI / 2} material={invisible} userData={{ floorOf: zone.id }}>
        <planeGeometry args={[box.w * 3, box.d * 4]} />
      </mesh>
    </group>
  );
}

const shadowMat = new THREE.MeshBasicMaterial({ color: '#34352E', transparent: true, opacity: 0.2, depthWrite: false });
const circle = new THREE.CircleGeometry(1, 28);
const ringGeo = new THREE.RingGeometry(0.82, 1, 36);
const plane = new THREE.PlaneGeometry(1, 1);

function StickerSprite(p: {
  lot: Lot;
  box: ZoneBox;
  size: number;
  texture: THREE.Texture | null;
  hidden: boolean;
  selected: boolean;
  picked: boolean;
  urgent: boolean;
  accent: string;
  drag: MutableRefObject<DragState>;
  top: boolean;
}) {
  const group = useRef<THREE.Group>(null);
  const card = useRef<THREE.Group>(null);
  const s = p.size * 1.25; // 그림 둘레 여백만큼
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ map: p.texture, transparent: false, alphaTest: 0.45, side: THREE.DoubleSide }), [p.texture]);
  const ring = useMemo(() => new THREE.MeshBasicMaterial({ color: p.picked ? kitsch.butter : p.accent, depthWrite: false, transparent: true, opacity: 0.95 }), [p.accent, p.picked]);
  const tmp = useMemo(() => ({ v: new THREE.Vector3(), q: new THREE.Quaternion() }), []);

  useFrame(({ camera }, dt) => {
    const g = group.current;
    const c = card.current;
    if (!g || !c) return;
    const d = p.drag.current && p.drag.current.id === p.lot.id ? p.drag.current : null;
    const [x, y, z] = zonePoint(p.box, d ? d.x : p.lot.x, d ? d.z : p.lot.z);
    g.position.set(x, y, z);
    // 항상 카메라 쪽을 보게 (좌우로만 돌고, 위에서 볼 때는 눕혀서)
    const parent = g.parent;
    if (parent) {
      tmp.v.copy(camera.position);
      parent.worldToLocal(tmp.v);
      // 위에서 볼 때는 눕혀서 (그림 위쪽이 뒤로) 자리 확인용으로
      const yaw = p.top ? 0 : Math.atan2(tmp.v.x - x, tmp.v.z - z);
      const lay = p.top ? -Math.PI / 2 + 0.12 : 0;
      c.rotation.order = 'YXZ';
      c.rotation.y = yaw;
      c.rotation.x += (lay - c.rotation.x) * Math.min(1, dt * 8);
    }
    const lift = d ? 1.12 : p.selected ? 1.08 : 1;
    c.scale.setScalar(c.scale.x + (lift - c.scale.x) * Math.min(1, dt * 10));
  });

  return (
    <group ref={group} visible={!p.hidden}>
      <mesh geometry={circle} material={shadowMat} rotation-x={-Math.PI / 2} position={[0, 0.003, 0]} scale={[s * 0.34, s * 0.26, 1]} />
      {p.selected || p.picked ? <mesh geometry={ringGeo} material={ring} rotation-x={-Math.PI / 2} position={[0, 0.004, 0]} scale={[s * 0.46, s * 0.36, 1]} /> : null}
      <group ref={card}>
        <mesh geometry={plane} material={mat} position={[0, s / 2 - s * 0.06, 0]} scale={[s, s, 1]} userData={{ lotId: p.lot.id }} />
        {p.urgent ? (
          <mesh position={[s * 0.36, s * 0.92, 0.002]} rotation-z={Math.PI / 4}>
            <planeGeometry args={[s * 0.16, s * 0.16]} />
            <meshBasicMaterial color={kitsch.cherry} side={THREE.DoubleSide} />
          </mesh>
        ) : null}
      </group>
    </group>
  );
}
