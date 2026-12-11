// 실온 선반 (크게): 주방에서 선반을 누르면 열려요. 재료 누르기 = 바구니, 길게 = 재료 정보
import { router } from 'expo-router';
import { ChevronLeft, Plus } from 'lucide-react-native';
import { ScrollView, useWindowDimensions, View } from 'react-native';

import { ShelfBoard } from '@/kitchen/art';
import { BasketBar } from '@/kitchen/BasketBar';
import { PickSticker } from '@/kitchen/PickSticker';
import { PANTRY } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import { IconBtn, useTopPad } from '@/ui/kit';

export default function Shelf() {
  const top = useTopPad();
  const { data } = useStore();
  const { width } = useWindowDimensions();
  const w = Math.min(width, 560) - 32;
  return (
    <View style={{ flex: 1, backgroundColor: kitsch.wall }}>
      <View style={{ paddingTop: top }}>
        <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8 }}>
          <IconBtn icon={ChevronLeft} label="주방으로" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
          <View style={{ flex: 1 }} />
          <IconBtn icon={Plus} label="선반에 재료 넣기" onPress={() => router.push({ pathname: '/add', params: { zoneId: PANTRY[0].id } })} />
        </View>
      </View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 24, gap: 40 }}>
        {PANTRY.map((z) => {
          const lots = data.lots.filter((l) => l.zoneId === z.id);
          return (
            <View key={z.id} accessibilityLabel={`실온 ${z.name}`} style={{ width: w }}>
              <View style={{ minHeight: 96, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 12, gap: 4 }}>
                {lots.map((l, i) => <PickSticker key={l.id} lot={l} size={64} i={i} />)}
              </View>
              <ShelfBoard width={w} />
            </View>
          );
        })}
      </ScrollView>
      <BasketBar />
    </View>
  );
}
