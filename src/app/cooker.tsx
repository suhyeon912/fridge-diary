// 밥솥 (크게): 밥만이 아니라 만들어 둔 음식(찐 고구마 · 죽 · 카레 …)을 두는 그릇. 누르기 = 바구니, 길게 = 재료 정보
import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import { ScrollView, View } from 'react-native';

import { RiceCooker } from '@/kitchen/art';
import { BasketBar } from '@/kitchen/BasketBar';
import { PickSticker } from '@/kitchen/PickSticker';
import { COOKER } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import type { Lot } from '@/lib/types';
import { Button, IconBtn, Txt, useTopPad } from '@/ui/kit';
import { qtyText } from '@/ui/lot';
import { useToast } from '@/ui/parts';

export default function Cooker() {
  const top = useTopPad();
  const toast = useToast();
  const { data, deleteLot, restoreLot } = useStore();
  const lots = data.lots.filter((l) => l.zoneId === COOKER);
  const empty = () => {
    const gone = lots.map((l) => deleteLot(l.id)).filter((l): l is Lot => !!l);
    toast('밥솥을 비웠어요', () => gone.forEach((l) => restoreLot(l)));
  };
  return (
    <View style={{ flex: 1, backgroundColor: kitsch.wall }}>
      <View style={{ paddingTop: top }}>
        <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <IconBtn icon={ChevronLeft} label="주방으로" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={{ flex: 1 }} />
          {lots.length ? <Button label="비우기" kind="ghost" onPress={empty} style={{ height: 40, paddingHorizontal: 14 }} /> : null}
        </View>
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 20 }}>
        <View accessibilityLabel="밥솥">
          <RiceCooker width={200} />
        </View>
        {lots.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 16 }}>
            {lots.map((l, i) => (
              <View key={l.id} style={{ alignItems: 'center', gap: 2 }}>
                <PickSticker lot={l} size={72} i={i} />
                <Txt size={13} weight="semibold" color={kitsch.ink} num>{qtyText(l)}</Txt>
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: 8, alignSelf: 'stretch', maxWidth: 420, width: '100%' }}>
          <Button label="밥 지었어" onPress={() => router.push({ pathname: '/add', params: { zoneId: COOKER, ingredientId: 'in-rice', qty: '3', unit: '공기' } })} style={{ flex: 1 }} />
          <Button label="다른 것 넣기" kind="ghost" onPress={() => router.push({ pathname: '/add', params: { zoneId: COOKER } })} style={{ flex: 1 }} />
        </View>
      </ScrollView>
      <BasketBar />
    </View>
  );
}
