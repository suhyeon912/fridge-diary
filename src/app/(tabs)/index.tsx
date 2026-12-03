'use no memo'; // 3D·제스처 코드는 ref 를 직접 다뤄서 React Compiler 최적화에서 빼요
// 냉장고 탭: 냉장고 자체가 메인 화면이에요.
// 닫힌 냉장고 → 문 열기 → 칸 누르기(카메라 포커스) → 재료 선택 · 위치 편집. 칸 목록 패널은 화면 아래에 붙어 있어요 (바텀시트 아님).
import { router } from 'expo-router';
import { ChefHat, ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Eye, List, Move, Plus } from 'lucide-react-native';
import { useMemo, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { FridgeView, type Hit } from '@/fridge/FridgeView';
import { newRig, type Doors, type View as FView } from '@/fridge/rig';
import { expiryOf, ingredientOf, isUrgent, summary, zoneLabel, zoneOrder } from '@/lib/inventory';
import { useBasket } from '@/lib/basket';
import { useStore } from '@/lib/store';
import { Button, IconBtn, Txt, useColors, useTopPad, useWide } from '@/ui/kit';
import { LotRow } from '@/ui/lot';
import { useToast } from '@/ui/parts';

export default function FridgeTab() {
  const c = useColors();
  const wide = useWide();
  const top = useTopPad();
  const toast = useToast();
  const { data, placeLot } = useStore();
  const fridge = data.fridges[0];
  const rig = useRef(newRig());

  const [view, setViewState] = useState<FView>({ kind: 'whole' });
  const [doors, setDoors] = useState<Doors>({ freezer: false, fridge: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [noGL, setNoGL] = useState(false);
  const [picking, setPicking] = useState(false);
  const basket = useBasket();

  const s = summary(data);
  const urgent = useMemo(() => new Set(data.lots.filter((l) => isUrgent(expiryOf(l, data.settings.soonDays))).map((l) => l.id)), [data.lots, data.settings.soonDays]);
  const ingredient = (id: string) => ingredientOf(data, id);

  if (!fridge) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
        <Txt size={18} weight="bold">냉장고가 아직 없어요</Txt>
        <Button label="냉장고 만들기" onPress={() => router.push('/welcome')} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const order = zoneOrder(fridge);
  const focusZone = view.kind === 'focus' ? fridge.zones.find((z) => z.id === view.zoneId) : undefined;
  const zoneLots = focusZone ? data.lots.filter((l) => l.zoneId === focusZone.id).sort((a, b) => a.z - b.z) : [];

  const setView = (v: FView) => {
    rig.current.yaw = 0;
    rig.current.pitch = 0;
    rig.current.zoom = 1;
    setViewState(v);
  };
  const focus = (zoneId: string, top = false) => {
    const z = fridge.zones.find((x) => x.id === zoneId);
    if (!z) return;
    setDoors((d) => ({ ...d, [z.compartment]: true }));
    setView({ kind: 'focus', zoneId, top });
    setPanelOpen(true);
  };
  const step = (dir: 1 | -1) => {
    if (!focusZone) return;
    const i = order.findIndex((z) => z.id === focusZone.id);
    const next = order[(i + dir + order.length) % order.length];
    setSelectedId(null);
    setEditing(false);
    focus(next.id, view.kind === 'focus' && view.top);
  };
  const back = () => {
    setEditing(false);
    setSelectedId(null);
    setView({ kind: 'whole' });
  };

  const onTap = (hit: Hit) => {
    if (!hit) {
      if (!editing) setSelectedId(null);
      return;
    }
    if (hit.lotId) {
      const lot = data.lots.find((l) => l.id === hit.lotId);
      if (!lot) return;
      // 요리 재료 고르기: 누르면 바구니에 넣고 빼요 (칸을 옮겨도 유지)
      if (picking) {
        basket.toggle(lot.id);
        setSelectedId(lot.id);
        return;
      }
      setSelectedId(lot.id);
      if (view.kind !== 'focus' || view.zoneId !== lot.zoneId) focus(lot.zoneId, view.kind === 'focus' && view.top);
      setPanelOpen(true);
      return;
    }
    if (hit.door) {
      if (view.kind === 'focus') return;
      setDoors((d) => ({ ...d, [hit.door!]: !d[hit.door!] }));
      return;
    }
    if (hit.zoneId) {
      if (view.kind === 'focus' && view.zoneId === hit.zoneId) return;
      if (view.kind === 'whole' && !doors.freezer && !doors.fridge) return;
      setSelectedId(null);
      setEditing(false);
      focus(hit.zoneId, view.kind === 'focus' && view.top);
    }
  };

  const onLongPress = (hit: Hit) => {
    if (!hit?.lotId) return;
    const lot = data.lots.find((l) => l.id === hit.lotId);
    if (!lot) return;
    setSelectedId(lot.id);
    if (view.kind !== 'focus' || view.zoneId !== lot.zoneId) focus(lot.zoneId);
    setEditing(true);
    toast('위치 편집 중');
  };

  const anyOpen = doors.freezer || doors.fridge;
  const pill = (label: string, onPress: () => void, on?: boolean, icon?: ReactNode) => (
    <Pressable
      key={label}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 40, paddingHorizontal: 14, borderRadius: 20, backgroundColor: on ? c.accent : c.bg, borderWidth: 1, borderColor: on ? c.accent : c.line, opacity: pressed ? 0.8 : 1 })}>
      {icon}
      <Txt size={14} weight="semibold" color={on ? c.onAccent : c.ink}>{label}</Txt>
    </Pressable>
  );

  const panel = focusZone ? (
    <View style={{ backgroundColor: c.bg, borderTopWidth: wide ? 0 : 1, borderLeftWidth: wide ? 1 : 0, borderColor: c.line, width: wide ? 360 : undefined, height: wide ? undefined : panelOpen ? '42%' : undefined }}>
      <Pressable accessibilityRole="button" accessibilityLabel={panelOpen ? '목록 접기' : '목록 펼치기'} onPress={() => setPanelOpen(!panelOpen)} disabled={wide} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 52, paddingHorizontal: 16 }}>
        <Txt size={15} weight="bold" lines={1} style={{ flexShrink: 1 }}>{focusZone.name}</Txt>
        <Txt size={13} muted num>{zoneLots.length}개</Txt>
        <View style={{ flex: 1 }} />
        {!wide ? panelOpen ? <ChevronDown size={20} color={c.muted} strokeWidth={1.75} /> : <ChevronUp size={20} color={c.muted} strokeWidth={1.75} /> : null}
      </Pressable>
      {panelOpen || wide ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 16 }}>
          {zoneLots.length === 0 ? (
            <View style={{ alignItems: 'center', gap: 10, paddingVertical: 20 }}>
              <Txt size={14} muted>이 칸은 비어 있어요</Txt>
              <Button label="여기에 재료 넣기" icon={Plus} onPress={() => router.push({ pathname: '/add', params: { zoneId: focusZone.id } })} style={{ height: 44, paddingHorizontal: 16 }} />
            </View>
          ) : (
            zoneLots.map((l, i) => (
              <LotRow
                key={l.id}
                lot={l}
                soonDays={data.settings.soonDays}
                stickers={data.stickers}
                sub={l.z < 0.34 ? '앞쪽' : l.z > 0.66 ? '뒤쪽' : '가운데'}
                selected={selectedId === l.id}
                last={i === zoneLots.length - 1}
                picked={basket.ids.has(l.id)}
                onPress={() => (picking ? basket.toggle(l.id) : selectedId === l.id ? router.push({ pathname: '/lot', params: { id: l.id } }) : setSelectedId(l.id))}
              />
            ))
          )}
        </ScrollView>
      ) : null}
    </View>
  ) : null;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {/* 머리: 냉장고 이름 + 최소 요약 */}
      <View style={{ paddingTop: top, backgroundColor: c.bg }}>
        <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8 }}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt size={18} weight="bold" lines={1}>{fridge.name}</Txt>
            <Txt size={12} muted num lines={1}>
              재료 {s.kinds}종{s.urgent ? <Txt size={12} weight="semibold" color={c.danger}>{` · 임박 ${s.urgent}`}</Txt> : null}
            </Txt>
          </View>
          <IconBtn icon={List} label="전체 재고 목록" onPress={() => router.push('/inventory')} />
          <IconBtn icon={Plus} label="재료 넣기" color={c.accent} onPress={() => router.push({ pathname: '/add', params: focusZone ? { zoneId: focusZone.id } : {} })} />
        </View>
      </View>

      <View style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}>
        <View style={{ flex: 1 }}>
          {noGL ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24 }}>
              <Txt size={15} weight="semibold">이 기기에서는 3D 냉장고를 열 수 없어요</Txt>
              <Button label="재고 목록으로 보기" onPress={() => router.push('/inventory')} style={{ alignSelf: 'stretch' }} />
            </View>
          ) : (
            <FridgeView
              fridge={fridge}
              lots={data.lots}
              ingredient={ingredient}
              stickers={data.stickers}
              view={view}
              doors={doors}
              rig={rig}
              selectedId={selectedId}
              picked={basket.ids}
              urgent={urgent}
              accent={c.accent}
              editing={editing}
              onTap={onTap}
              onLongPress={onLongPress}
              onMove={(id, x, z) => placeLot(id, { x, z })}
              onNoGL={() => setNoGL(true)}
            />
          )}

          {/* 칸 보기 도구 (캔버스 위) */}
          {focusZone ? (
            <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, top: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Pressable accessibilityRole="button" onPress={back} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', height: 40, paddingLeft: 6, paddingRight: 12, borderRadius: 20, backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, opacity: pressed ? 0.8 : 1 })}>
                <ChevronLeft size={20} color={c.ink} strokeWidth={1.75} />
                <Txt size={14} weight="semibold">전체</Txt>
              </Pressable>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', height: 40, borderRadius: 20, backgroundColor: c.bg, borderWidth: 1, borderColor: c.line, minWidth: 0 }}>
                <IconBtn icon={ChevronLeft} label="이전 칸" size={18} onPress={() => step(-1)} />
                <Txt size={13} weight="semibold" lines={1} center style={{ flex: 1, minWidth: 0 }}>{zoneLabel(focusZone)}</Txt>
                <IconBtn icon={ChevronRight} label="다음 칸" size={18} onPress={() => step(1)} />
              </View>
            </View>
          ) : null}

          <View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom: 12, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8 }}>
            {picking ? (
              <>
                {pill('고르기 끝', () => setPicking(false))}
                {pill(basket.ids.size ? `레시피 찾기 · ${basket.ids.size}` : '레시피 찾기', () => router.push('/recipes'), true, <ChefHat size={16} color={c.onAccent} strokeWidth={1.75} />)}
              </>
            ) : view.kind === 'whole' ? (
              anyOpen ? (
                <>
                  {pill('냉동실', () => setDoors((d) => ({ ...d, freezer: !d.freezer })), doors.freezer)}
                  {pill('냉장실', () => setDoors((d) => ({ ...d, fridge: !d.fridge })), doors.fridge)}
                  {pill('문 닫기', () => setDoors({ freezer: false, fridge: false }))}
                  {pill('재료 고르기', () => { setEditing(false); setPicking(true); }, false, <ChefHat size={16} color={c.ink} strokeWidth={1.75} />)}
                </>
              ) : (
                <>
                  {pill('냉동실 열기', () => setDoors({ freezer: true, fridge: false }))}
                  {pill('냉장실 열기', () => setDoors({ freezer: false, fridge: true }))}
                  {pill('모두 열기', () => setDoors({ freezer: true, fridge: true }), false)}
                </>
              )
            ) : (
              <>
                {pill('위에서', () => setView({ kind: 'focus', zoneId: focusZone!.id, top: !(view.kind === 'focus' && view.top) }), view.kind === 'focus' && view.top, <Eye size={16} color={view.kind === 'focus' && view.top ? c.onAccent : c.ink} strokeWidth={1.75} />)}
                {pill(editing ? '편집 끝' : '위치 편집', () => setEditing(!editing), editing, <Move size={16} color={editing ? c.onAccent : c.ink} strokeWidth={1.75} />)}
                {pill('재료 고르기', () => { setEditing(false); setPicking(true); }, false, <ChefHat size={16} color={c.ink} strokeWidth={1.75} />)}
              </>
            )}
          </View>
        </View>
        {panel}
      </View>
    </View>
  );
}
