'use no memo'; // 3D 냉장고(ref 사용)가 들어 있어서 React Compiler 최적화에서 빼요
// 주방 (메인): 냉장고 · 실온 선반 · 조리대(밥솥 · 바구니) · 벽 달력 · 토글 메뉴.
// 402 × 726 한 장으로 그리고 화면에 맞게 통째로 줄여요. 화면에 설명 글·라벨은 넣지 않아요.
import { router } from 'expo-router';
import { ChefHat, List, ShoppingBag, Utensils, X, type LucideIcon } from 'lucide-react-native';
import { useMemo, useRef, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';

import { FridgeView, type Hit } from '@/fridge/FridgeView';
import { newRig } from '@/fridge/rig';
import { Basket, Counter, Floor, RiceCooker, Shadow, ShelfBoard } from '@/kitchen/art';
import { useBasket } from '@/lib/basket';
import { diffDays, todayKey, toKey } from '@/lib/format';
import { COOKER, expiryOf, ingredientOf, isUrgent, PANTRY } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import { Button, Txt, useColors, useTopPad } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';

/** 디자인 기준 크기 */
const W = 402;
const H = 726;
const FLOOR_Y = 668;
/** 자리 (디자인 단위) */
const FRIDGE = { x: 12, y: 112, w: 200, h: FLOOR_Y - 112 };
const SHELF = { x: 226, w: 164, ys: [256, 372] };
const COUNTER_Y = 560;
const COOKER_AT = { x: 224, w: 78 };
const BASKET = { x: 308, w: 86 };

const FRONT = { kind: 'front' as const };
const CLOSED = { freezer: false, fridge: false };

export default function Kitchen() {
  const c = useColors();
  const top = useTopPad();
  const { data } = useStore();
  const basket = useBasket();
  const fridge = data.fridges[0];
  const rig = useRef(newRig());
  const [box, setBox] = useState({ w: 0, h: 0 });
  const [menu, setMenu] = useState(false);
  const [noGL, setNoGL] = useState(false);

  const s = box.w ? Math.min(box.w / W, box.h / H) : 0;
  const ox = (box.w - W * s) / 2; // 가운데 맞춤 (작은 폰은 양옆이 남아요)
  const oy = Math.max(0, box.h - H * s); // 바닥에 붙여요
  const at = (x: number, y: number, w?: number, h?: number) => ({ position: 'absolute' as const, left: ox + x * s, top: oy + y * s, width: w === undefined ? undefined : w * s, height: h === undefined ? undefined : h * s });
  /** 화면 위쪽에 붙는 것 (달력 · 토글 메뉴): 키 큰 폰에서도 위에 */
  const atTop = (x: number, y: number, w?: number, h?: number) => ({ ...at(x, y, w, h), top: y * s });

  const urgent = useMemo(() => {
    const soon = data.settings.soonDays;
    return data.lots
      .map((l) => ({ l, e: expiryOf(l, soon) }))
      .filter((x) => isUrgent(x.e))
      .sort((a, b) => (a.e.days ?? 0) - (b.e.days ?? 0));
  }, [data.lots, data.settings.soonDays]);
  const urgentIds = useMemo(() => new Set(urgent.map((x) => x.l.id)), [urgent]);
  const picked = data.lots.filter((l) => basket.ids.has(l.id));
  const pantryLots = data.lots.filter((l) => PANTRY.some((z) => z.id === l.zoneId));
  const cookerLots = data.lots.filter((l) => l.zoneId === COOKER);
  // 밥솥에 2일 넘게 둔 음식
  const cookerOld = cookerLots.some((l) => diffDays(l.purchasedAt ?? toKey(new Date(l.createdAt)), todayKey()) >= 2);

  const onLayout = (e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width !== box.w || height !== box.h) setBox({ w: width, h: height });
  };

  // 냉장고 문을 누르면 그 칸이 열린 냉장고 화면으로
  const onFridgeTap = (hit: Hit) => {
    if (!hit) return;
    const door = hit.door ?? 'fridge';
    router.push({ pathname: '/fridge', params: { door } });
  };

  const items: { label: string; icon: LucideIcon; go: () => void }[] = [
    { label: '장 본 것', icon: ShoppingBag, go: () => router.push('/add') },
    { label: '재고 목록', icon: List, go: () => router.push('/inventory') },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: kitsch.wall, paddingTop: top }}>
      <View style={{ flex: 1 }} onLayout={onLayout}>
        {s > 0 ? (
          <>
            {/* 바닥: 화면 폭 전체 */}
            <View style={{ position: 'absolute', left: 0, right: 0, top: oy + FLOOR_Y * s, bottom: 0 }}>
              <Floor width={box.w} height={box.h - (oy + FLOOR_Y * s) + 2} cell={14 * s} />
            </View>

            {/* 조리대 */}
            <View style={at(214, COUNTER_Y, W - 214 + ox / s, FLOOR_Y - COUNTER_Y)}>
              <Counter width={(W - 214) * s + ox} height={(FLOOR_Y - COUNTER_Y) * s} />
            </View>

            {/* 냉장고 (3D) */}
            {fridge ? (
              <>
                <View style={at(FRIDGE.x - 6, FLOOR_Y - 8, FRIDGE.w + 12, 16)}>
                  <Shadow width={(FRIDGE.w + 12) * s} height={16 * s} />
                </View>
                <View style={[at(FRIDGE.x, FRIDGE.y, FRIDGE.w, FRIDGE.h), { overflow: 'hidden' }]} accessibilityLabel="냉장고">
                  {noGL ? (
                    <Pressable accessibilityRole="button" accessibilityLabel="냉장고 열기" onPress={() => router.push('/fridge')} style={{ flex: 1, margin: 8, borderRadius: 14, borderWidth: 2, borderColor: kitsch.ink, backgroundColor: fridge.bodyColor }} />
                  ) : (
                    <FridgeView
                      fridge={fridge}
                      lots={data.lots}
                      ingredient={(id) => ingredientOf(data, id)}
                      stickers={data.stickers}
                      view={FRONT}
                      doors={CLOSED}
                      rig={rig}
                      selectedId={null}
                      picked={basket.ids}
                      urgent={urgentIds}
                      accent={c.accent}
                      editing={false}
                      locked
                      bg={kitsch.wall}
                      onTap={onFridgeTap}
                      onLongPress={() => {}}
                      onMove={() => {}}
                      onNoGL={() => setNoGL(true)}
                    />
                  )}
                </View>

                {/* 문에 붙은 임박 메모 (소비기한 가까운 재료가 있을 때만) */}
                {urgent.length ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`소비기한 임박 ${urgent.length}개`}
                    onPress={() => router.push({ pathname: '/fridge', params: { lotId: urgent[0].l.id } })}
                    style={[at(FRIDGE.x + 26, FRIDGE.y + 262, 96), { padding: 8 * s, backgroundColor: kitsch.butter, transform: [{ rotate: '-4deg' }], shadowColor: kitsch.ink, shadowOpacity: 0.18, shadowRadius: 0, shadowOffset: { width: 2 * s, height: 3 * s }, elevation: 2 }]}>
                    <View style={{ position: 'absolute', top: -5 * s, alignSelf: 'center', width: 12 * s, height: 12 * s, borderRadius: 6 * s, backgroundColor: kitsch.cherry, borderWidth: 1.5, borderColor: kitsch.ink }} />
                    {urgent.slice(0, 3).map(({ l, e }) => (
                      <Txt key={l.id} size={Math.max(10, 12 * s)} weight="semibold" color={kitsch.ink} lines={1}>
                        {l.name} <Txt size={Math.max(10, 12 * s)} weight="bold" color={c.danger}>{e.kind === 'past' ? '지남' : e.kind === 'today' ? '오늘' : e.label}</Txt>
                      </Txt>
                    ))}
                    {urgent.length > 3 ? <Txt size={Math.max(10, 11 * s)} muted>+{urgent.length - 3}</Txt> : null}
                  </Pressable>
                ) : null}
              </>
            ) : (
              <View style={[at(FRIDGE.x, FRIDGE.y + 200, FRIDGE.w), { gap: 10 }]}>
                <Button label="냉장고 들이기" onPress={() => router.push('/welcome')} />
              </View>
            )}

            {/* 벽 달력 */}
            <Calendar style={atTop(24, 16, 60, 70)} s={s} />

            {/* 실온 선반: 누르면 크게 (재료는 열린 선반에서 골라요) */}
            <Pressable accessibilityRole="button" accessibilityLabel={`실온 선반 · ${pantryLots.length}개`} onPress={() => router.push('/shelf')} style={at(SHELF.x, SHELF.ys[0] - 70, SHELF.w, SHELF.ys[1] - SHELF.ys[0] + 92)}>
              {PANTRY.map((z, k) => {
                const lots = data.lots.filter((l) => l.zoneId === z.id);
                return (
                  <View key={z.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: (SHELF.ys[k] - SHELF.ys[0]) * s, width: SHELF.w * s, height: 72 * s }}>
                    <View style={{ position: 'absolute', left: 6 * s, right: 6 * s, bottom: 4 * s, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }}>
                      {lots.slice(0, 5).map((l, i) => (
                        <View key={l.id} style={{ marginLeft: i ? -4 * s : 0 }}>
                          <StickerImage id={l.stickerId} stickers={data.stickers} size={34 * s} />
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
              {PANTRY.map((z, k) => (
                <View key={z.id} pointerEvents="none" style={{ position: 'absolute', left: 0, top: (SHELF.ys[k] - SHELF.ys[0] + 70) * s }}>
                  <ShelfBoard width={SHELF.w * s} />
                </View>
              ))}
            </Pressable>

            {/* 밥솥: 들어 있는 음식 스티커가 뚜껑 위에 · 오래되면 체리 점 */}
            <Pressable accessibilityRole="button" accessibilityLabel={cookerLots.length ? `밥솥 · ${cookerLots.map((l) => l.name).join(', ')}` : '밥솥 · 비어 있음'} onPress={() => router.push('/cooker')} style={at(COOKER_AT.x, COUNTER_Y - 82, COOKER_AT.w, 82)}>
              <RiceCooker width={COOKER_AT.w * s} />
              {cookerLots[0] ? (
                <View pointerEvents="none" style={{ position: 'absolute', left: (COOKER_AT.w / 2 - 15) * s, top: -14 * s }}>
                  <StickerImage id={cookerLots[0].stickerId} stickers={data.stickers} size={30 * s} />
                </View>
              ) : null}
              {cookerOld ? <View pointerEvents="none" style={{ position: 'absolute', right: 6 * s, top: 8 * s, width: 12 * s, height: 12 * s, borderRadius: 6 * s, backgroundColor: kitsch.cherry, borderWidth: 1.5, borderColor: kitsch.ink }} /> : null}
            </Pressable>

            {/* 바구니 + 담긴 재료 */}
            <Pressable accessibilityRole="button" accessibilityLabel={`바구니 · ${picked.length}개`} onPress={() => router.push('/pick')} style={at(BASKET.x, COUNTER_Y - 74, BASKET.w, 76)}>
              <Basket width={BASKET.w * s} />
              <View pointerEvents="none" style={{ position: 'absolute', left: 10 * s, right: 10 * s, top: 6 * s, height: 28 * s, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }}>
                {picked.slice(0, 4).map((l, i) => (
                  <View key={l.id} style={{ marginLeft: i ? -8 * s : 0, transform: [{ rotate: `${((i * 37) % 17) - 8}deg` }] }}>
                    <StickerImage id={l.stickerId} stickers={data.stickers} size={26 * s} />
                  </View>
                ))}
              </View>
            </Pressable>

            {/* 레시피 보기 (바구니에 재료가 있을 때) */}
            {picked.length ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/recipes')}
                style={({ pressed }) => [at(W - 16 - 132, COUNTER_Y - 122, 132, 36), { borderRadius: 18 * s, backgroundColor: kitsch.ink, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 * s, opacity: pressed ? 0.85 : 1 }]}>
                <ChefHat size={16 * s} color="#FFFFFF" strokeWidth={1.75} />
                <Txt size={Math.max(11, 13 * s)} weight="bold" color="#FFFFFF" num>레시피 보기 · {picked.length}</Txt>
              </Pressable>
            ) : null}

            {/* 토글 메뉴 */}
            {menu ? <Pressable accessibilityLabel="메뉴 닫기" onPress={() => setMenu(false)} style={{ position: 'absolute', left: 0, top: -top, right: 0, bottom: 0, backgroundColor: 'rgba(43,35,64,0.22)' }} /> : null}
            {menu
              ? items.map((it, i) => (
                  <Pressable
                    key={it.label}
                    accessibilityRole="button"
                    accessibilityLabel={it.label}
                    onPress={() => {
                      setMenu(false);
                      it.go();
                    }}
                    style={[atTop(W - 18 - 220, 82 + i * 58, 220, 46), { flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 10 }]}>
                    <View style={{ paddingHorizontal: 12, height: 30, borderRadius: 15, justifyContent: 'center', backgroundColor: kitsch.paper, borderWidth: 1.5, borderColor: kitsch.ink }}>
                      <Txt size={13} weight="bold" color={kitsch.ink}>{it.label}</Txt>
                    </View>
                    <View style={{ width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center', backgroundColor: kitsch.cherry, borderWidth: 2, borderColor: kitsch.ink }}>
                      <it.icon size={22} color="#FFFFFF" strokeWidth={1.75} />
                    </View>
                  </Pressable>
                ))
              : null}
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={menu ? '메뉴 닫기' : '메뉴 열기'}
              accessibilityState={{ expanded: menu }}
              onPress={() => setMenu(!menu)}
              style={({ pressed }) => [atTop(W - 16 - 54, 16, 54, 54), { borderRadius: 27 * s, minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', backgroundColor: kitsch.ink, opacity: pressed ? 0.85 : 1 }]}>
              {menu ? <X size={24} color="#FFFFFF" strokeWidth={1.75} /> : <Utensils size={24} color="#FFFFFF" strokeWidth={1.75} />}
            </Pressable>
          </>
        ) : null}
      </View>
    </View>
  );
}

/** 벽 달력: 이번 달 · 오늘 (기록 달력은 다음 단계) */
function Calendar({ style, s }: { style: object; s: number }) {
  const d = new Date();
  return (
    <View accessibilityLabel={`${d.getMonth() + 1}월 ${d.getDate()}일`} style={[style, { backgroundColor: '#FFFFFF', borderRadius: 6 * s, borderWidth: 2, borderColor: kitsch.ink, overflow: 'hidden', shadowColor: kitsch.ink, shadowOpacity: 0.18, shadowRadius: 0, shadowOffset: { width: 2 * s, height: 3 * s }, elevation: 2 }]}>
      <View style={{ backgroundColor: kitsch.cherry, height: 18 * s, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderColor: kitsch.ink }}>
        <Txt size={Math.max(9, 11 * s)} weight="bold" color="#FFFFFF" num>{d.getMonth() + 1}월</Txt>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Txt size={26 * s} weight="bold" color={kitsch.ink} num>{d.getDate()}</Txt>
      </View>
    </View>
  );
}
