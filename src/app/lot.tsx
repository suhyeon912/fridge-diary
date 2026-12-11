// 재료 상세 (전체 화면): 수량 차감 · 정보 수정 · 다른 칸으로 옮기기 · 삭제
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { UNITS } from '@/lib/catalog';
import { canCook, expiryOf, freeSpot, zoneLabel, zoneOf } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { OptionalDate, QtyField, ZonePicker } from '@/ui/fields';
import { BottomBar, Button, Card, Field, Group, Label, Screen, TextBtn, TopBar, Txt, useColors, FORM_MAX } from '@/ui/kit';
import { ExpiryPill, StickerImage, qtyText } from '@/ui/lot';
import { useToast } from '@/ui/parts';

export default function LotDetail() {
  const c = useColors();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, saveLot, deleteLot, restoreLot, consumeLot } = useStore();
  const fridge = data.fridges[0];
  const lot = data.lots.find((l) => l.id === id);

  const [name, setName] = useState(lot?.name ?? '');
  const [productName, setProductName] = useState(lot?.productName ?? '');
  const [qty, setQty] = useState(lot ? String(lot.qty) : '1');
  const [unit, setUnit] = useState(lot?.unit ?? '개');
  const [zoneId, setZoneId] = useState(lot?.zoneId ?? '');
  const [purchasedAt, setPurchasedAt] = useState(lot?.purchasedAt);
  const [openedAt, setOpenedAt] = useState(lot?.openedAt);
  const [expiresAt, setExpiresAt] = useState(lot?.expiresAt);
  const [memo, setMemo] = useState(lot?.memo ?? '');

  if (!lot || !fridge) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <TopBar left={<TextBtn label="닫기" onPress={() => router.back()} />} />
        <Txt size={15} muted center style={{ marginTop: 40 }}>다 쓴 재료예요</Txt>
      </View>
    );
  }
  const zone = zoneOf(fridge, lot.zoneId);

  const save = () => {
    const n = Math.max(0, Number(qty) || 0);
    if (n === 0) {
      const gone = deleteLot(lot.id);
      router.back();
      if (gone) toast(`${lot.name}을(를) 다 썼어요`, () => restoreLot(gone));
      return;
    }
    // 다른 칸으로 옮기면 그 칸의 빈 자리에
    const moved = zoneId !== lot.zoneId ? freeSpot(data.lots, zoneId) : { x: lot.x, z: lot.z };
    saveLot({ ...lot, name: name.trim() || lot.name, productName: productName.trim() || undefined, qty: n, unit, zoneId, ...moved, purchasedAt, openedAt, expiresAt, memo: memo.trim() || undefined, sample: lot.sample });
    toast('저장했어요');
    router.back();
  };

  const useOne = () => {
    const step = ['g', 'ml'].includes(lot.unit) ? Math.min(lot.qty, 100) : 1;
    const before = consumeLot(lot.id, step);
    if (lot.qty - step <= 0) {
      router.back();
      if (before) toast(`${lot.name}을(를) 다 썼어요`, () => restoreLot(before));
    } else {
      setQty(String(+(lot.qty - step).toFixed(2)));
      toast(`${step}${lot.unit} 썼어요`, () => before && restoreLot(before));
    }
  };

  const remove = () => {
    const gone = deleteLot(lot.id);
    router.back();
    if (gone) toast('삭제했어요', () => restoreLot(gone));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<TextBtn label="취소" onPress={() => router.back()} />} title={lot.name} right={<TextBtn label="삭제" color={c.danger} onPress={remove} />} />
      <Screen max={FORM_MAX}>
        <Card style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <StickerImage id={lot.stickerId} stickers={data.stickers} size={72} />
          <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
            <Txt size={20} weight="bold" num>{qtyText(lot)}</Txt>
            <Txt size={13} muted lines={1}>{zone ? zoneLabel(zone) : '위치 없음'}</Txt>
            <View style={{ flexDirection: 'row' }}>
              <ExpiryPill e={expiryOf(lot, data.settings.soonDays)} />
            </View>
          </View>
        </Card>
        <Button label={`${['g', 'ml'].includes(lot.unit) ? Math.min(lot.qty, 100) : 1}${lot.unit} 쓰기`} kind="ghost" onPress={useOne} />

        <Field label="이름" value={name} maxLength={20} onChangeText={setName} />
        <Field label="제품명" value={productName} maxLength={30} onChangeText={setProductName} placeholder="선택" />
        <QtyField qty={qty} unit={unit} onQty={setQty} units={UNITS} onUnit={setUnit} />
        <ZonePicker fridge={fridge} value={zoneId} onChange={setZoneId} allowCooker={canCook(lot.ingredientId)} />
        <View style={{ gap: 8 }}>
          <Label>날짜</Label>
          <Group>
            <OptionalDate label="구매일" value={purchasedAt} onChange={setPurchasedAt} />
            <OptionalDate label="개봉일" value={openedAt} onChange={setOpenedAt} />
            <OptionalDate label="소비기한" value={expiresAt} onChange={setExpiresAt} suggest={7} last />
          </Group>
        </View>
        <Field label="메모" value={memo} maxLength={100} onChangeText={setMemo} placeholder="선택" />
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button label="저장" onPress={save} />
      </BottomBar>
    </View>
  );
}
