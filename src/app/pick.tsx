// 목록에서 요리 재료 고르기 (3D 없이도 같은 바구니)
import { router } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { useBasket } from '@/lib/basket';
import { zoneLabel, zoneOrder } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { BottomBar, Button, Screen, TextBtn, TopBar, Txt, useColors, FORM_MAX } from '@/ui/kit';
import { LotRow } from '@/ui/lot';

export default function Pick() {
  const c = useColors();
  const { data } = useStore();
  const basket = useBasket();
  const fridge = data.fridges[0];
  const groups = useMemo(() => {
    if (!fridge) return [];
    return zoneOrder(fridge)
      .map((z) => ({ z, lots: data.lots.filter((l) => l.zoneId === z.id) }))
      .filter((g) => g.lots.length);
  }, [fridge, data.lots]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<TextBtn label="닫기" onPress={() => router.back()} />} title="요리 재료 고르기" right={basket.ids.size ? <TextBtn label="비우기" color={c.muted} onPress={basket.clear} /> : undefined} />
      <Screen max={FORM_MAX}>
        {groups.length === 0 ? <Txt size={14} muted>냉장고가 비어 있어요</Txt> : null}
        {groups.map(({ z, lots }) => (
          <View key={z.id} style={{ gap: 4 }}>
            <Txt size={13} weight="medium" muted style={{ paddingLeft: 4 }}>{zoneLabel(z)}</Txt>
            {lots.map((l, i) => (
              <LotRow key={l.id} lot={l} soonDays={data.settings.soonDays} stickers={data.stickers} picked={basket.ids.has(l.id)} selected={basket.ids.has(l.id)} last={i === lots.length - 1} onPress={() => basket.toggle(l.id)} />
            ))}
          </View>
        ))}
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button label={basket.ids.size ? `${basket.ids.size}개 고름` : '고른 재료 없음'} disabled={!basket.ids.size} onPress={() => router.back()} />
      </BottomBar>
    </View>
  );
}
