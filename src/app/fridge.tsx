'use no memo'; // 3D·제스처 코드는 ref 를 직접 다뤄서 React Compiler 최적화에서 빼요
// 열린 냉장고: 주방에서 냉장고 문을 누르면 열려요.
// 시점은 고정 (끌기·확대 없음) · 닫힌 문 누르기 = 열기 · 열린 문짝 누르기 = 문 안쪽 전체 · 칸 누르기 = 그 칸 크게 · 재료 누르기 = 바구니에 담기/빼기 · 재료 길게 누르기 = 재료 정보
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';

import { FridgeView, type Hit } from '@/fridge/FridgeView';
import { newRig, type Doors, type View as FView } from '@/fridge/rig';
import { BasketBar } from '@/kitchen/BasketBar';
import { useBasket } from '@/lib/basket';
import { expiryOf, ingredientOf, isUrgent, zoneOrder } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import { Button, IconBtn, useColors, useTopPad } from '@/ui/kit';
import { LotRow } from '@/ui/lot';

const openLot = (id: string) => router.push({ pathname: '/lot', params: { id } });

export default function FridgeOpen() {
  const params = useLocalSearchParams<{ door?: string; lotId?: string }>();
  const c = useColors();
  const top = useTopPad();
  const { data } = useStore();
  const fridge = data.fridges[0];
  const rig = useRef(newRig());
  const basket = useBasket();

  // 주방의 임박 메모에서 열면 그 재료 칸으로
  const start = (() => {
    const lot = params.lotId ? data.lots.find((l) => l.id === params.lotId) : undefined;
    const zone = lot && fridge?.zones.find((z) => z.id === lot.zoneId);
    return lot && zone ? { lot, zone } : undefined;
  })();
  const [view, setView] = useState<FView>(!start ? { kind: 'whole' } : start.zone.kind === 'pocket' && (start.zone.compartment === 'fridge' || start.zone.compartment === 'freezer') ? { kind: 'door', door: start.zone.compartment } : { kind: 'focus', zoneId: start.zone.id, top: false });
  const [doors, setDoors] = useState<Doors>(start ? { freezer: start.zone.compartment === 'freezer', fridge: start.zone.compartment === 'fridge' } : { freezer: params.door === 'freezer', fridge: params.door !== 'freezer' });
  const [noGL, setNoGL] = useState(false);
  // 보기가 바뀌면 시점은 처음으로
  useEffect(() => {
    rig.current.yaw = 0;
    rig.current.pitch = 0;
    rig.current.zoom = 1;
    rig.current.panX = 0;
    // 칸을 크게 볼 때 아래 재료 목록에 가리지 않게 칸을 화면 위쪽으로
    const z = view.kind === 'focus' ? fridge?.zones.find((x) => x.id === view.zoneId) : undefined;
    rig.current.panY = z && data.lots.some((l) => l.zoneId === z.id) ? -(Math.min(z.height, 0.3) + 0.25) * 0.22 : 0;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  const urgent = useMemo(() => new Set(data.lots.filter((l) => isUrgent(expiryOf(l, data.settings.soonDays))).map((l) => l.id)), [data.lots, data.settings.soonDays]);

  if (!fridge) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
        <Button label="냉장고 들이기" onPress={() => router.replace('/welcome')} style={{ alignSelf: 'stretch' }} />
      </View>
    );
  }

  const order = zoneOrder(fridge);
  const focusZone = view.kind === 'focus' ? fridge.zones.find((z) => z.id === view.zoneId) : undefined;
  const zoneLots = focusZone ? data.lots.filter((l) => l.zoneId === focusZone.id).sort((a, b) => a.z - b.z) : [];

  const focus = (zoneId: string) => {
    const z = fridge.zones.find((x) => x.id === zoneId);
    if (!z || (z.compartment !== 'fridge' && z.compartment !== 'freezer')) return;
    const comp = z.compartment;
    setDoors((d) => ({ ...d, [comp]: true }));
    setView({ kind: 'focus', zoneId, top: false });
  };
  const back = () => {
    if (view.kind === 'focus' || view.kind === 'door') setView({ kind: 'whole' });
    else if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const onTap = (hit: Hit) => {
    if (!hit) return;
    if (hit.lotId) {
      basket.toggle(hit.lotId);
      return;
    }
    if (hit.door) {
      if (view.kind !== 'whole') return;
      const door = hit.door;
      // 닫힌 문은 열고, 열린 문(오른쪽 문짝)을 누르면 문 안쪽 전체를 정면으로
      if (!doors[door]) setDoors((d) => ({ ...d, [door]: true }));
      else setView({ kind: 'door', door });
      return;
    }
    if (hit.zoneId) {
      if (view.kind !== 'whole' || (!doors.freezer && !doors.fridge)) return;
      const z = fridge.zones.find((x) => x.id === hit.zoneId);
      if (!z || (z.compartment !== 'fridge' && z.compartment !== 'freezer')) return;
      // 문 포켓은 칸별로 따로 보지 않고 문 전체로
      if (z.kind === 'pocket') setView({ kind: 'door', door: z.compartment });
      else focus(z.id);
    }
  };

  const onLongPress = (hit: Hit) => {
    if (hit?.lotId) openLot(hit.lotId);
  };

  return (
    <View style={{ flex: 1, backgroundColor: kitsch.wall }}>
      {/* 머리: 뒤로 (칸 보기면 이전/다음 칸) · 제목 없음 */}
      <View style={{ paddingTop: top }}>
        <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, gap: 4 }}>
          <IconBtn icon={ChevronLeft} label={view.kind === 'whole' ? '주방으로' : '냉장고 전체'} onPress={back} />
          <View style={{ flex: 1 }} />
          <View style={{ width: 44 }} />
        </View>
      </View>

      <View style={{ flex: 1 }}>
        {noGL ? (
          <ScrollView contentContainerStyle={{ padding: 8 }}>
            {order.flatMap((z) => data.lots.filter((l) => l.zoneId === z.id)).map((l, i, all) => (
              <LotRow key={l.id} lot={l} soonDays={data.settings.soonDays} stickers={data.stickers} picked={basket.ids.has(l.id)} last={i === all.length - 1} onPress={() => basket.toggle(l.id)} />
            ))}
          </ScrollView>
        ) : (
          <FridgeView
            fridge={fridge}
            lots={data.lots}
            ingredient={(id) => ingredientOf(data, id)}
            stickers={data.stickers}
            view={view}
            doors={doors}
            rig={rig}
            selectedId={null}
            picked={basket.ids}
            urgent={urgent}
            accent={c.accent}
            editing={false}
            flat
            locked
            bg={kitsch.wall}
            onTap={onTap}
            onLongPress={onLongPress}
            onMove={() => {}}
            onNoGL={() => setNoGL(true)}
          />
        )}
        {/* 칸 보기: 이 칸 재료 목록 (누르기 = 바구니, 길게 = 정보). 3D 위에 겹쳐서 3D 크기가 바뀌지 않게 */}
        {focusZone && zoneLots.length ? (
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, maxHeight: '38%', backgroundColor: c.surface, borderTopWidth: 2, borderTopColor: kitsch.ink }}>
            <ScrollView contentContainerStyle={{ paddingHorizontal: 8, paddingVertical: 6 }}>
              {zoneLots.map((l, i) => (
                <LotRow key={l.id} lot={l} soonDays={data.settings.soonDays} stickers={data.stickers} sub={l.z < 0.34 ? '앞쪽' : l.z > 0.66 ? '뒤쪽' : '가운데'} picked={basket.ids.has(l.id)} last={i === zoneLots.length - 1} onPress={() => basket.toggle(l.id)} onLongPress={() => openLot(l.id)} />
              ))}
            </ScrollView>
          </View>
        ) : null}
      </View>

      <BasketBar />
    </View>
  );
}
