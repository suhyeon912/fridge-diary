// 바구니: 냉장고 · 선반 · 밥솥에서 고른 재료가 모인 곳. 누르면 빼고 다시 누르면 담겨요 → 레시피 보기
import { router } from 'expo-router';
import { ChefHat } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Basket } from '@/kitchen/art';
import { useBasket } from '@/lib/basket';
import { zoneLabel, zoneOf } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import type { Lot } from '@/lib/types';
import { BottomBar, Button, Screen, TextBtn, TopBar, useColors, FORM_MAX } from '@/ui/kit';
import { LotRow } from '@/ui/lot';

export default function BasketScreen() {
  const c = useColors();
  const { data } = useStore();
  const basket = useBasket();
  const fridge = data.fridges[0];
  // 화면을 연 동안은 뺀 재료도 목록에 남겨서 다시 담을 수 있게
  const [shown] = useState(() => [...basket.ids]);
  const lots = shown.map((id) => data.lots.find((l) => l.id === id)).filter((l): l is Lot => !!l);
  const n = basket.ids.size;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<TextBtn label="닫기" onPress={() => router.back()} />} title="바구니" right={n ? <TextBtn label="비우기" color={c.muted} onPress={basket.clear} /> : undefined} />
      <Screen max={FORM_MAX}>
        <View style={{ alignItems: 'center', paddingVertical: 8 }}>
          <Basket width={120} />
        </View>
        {lots.map((l, i) => {
          const z = zoneOf(fridge, l.zoneId);
          return <LotRow key={l.id} lot={l} soonDays={data.settings.soonDays} stickers={data.stickers} sub={z ? zoneLabel(z) : undefined} picked={basket.ids.has(l.id)} selected={basket.ids.has(l.id)} last={i === lots.length - 1} onPress={() => basket.toggle(l.id)} />;
        })}
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button
          label={n ? `레시피 보기 · ${n}` : '레시피 보기'}
          icon={ChefHat}
          disabled={!n}
          onPress={() => {
            router.back();
            router.navigate('/recipes');
          }}
        />
      </BottomBar>
    </View>
  );
}
