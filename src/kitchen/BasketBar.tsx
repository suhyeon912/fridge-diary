// 열린 화면(냉장고 · 선반 · 밥솥) 아래에 붙는 바구니: 담긴 재료 스티커 + 레시피 보기
import { router } from 'expo-router';
import { ChefHat } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useBasket } from '@/lib/basket';
import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import { Txt, useBottomPad } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';

import { Basket } from './art';

export function BasketBar() {
  const { data } = useStore();
  const basket = useBasket();
  const bottom = useBottomPad();
  const picked = data.lots.filter((l) => basket.ids.has(l.id));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 10, paddingHorizontal: 16, paddingBottom: bottom + 10, backgroundColor: kitsch.butter, borderTopWidth: 2, borderTopColor: kitsch.ink }}>
      <Pressable accessibilityRole="button" accessibilityLabel={`바구니 · ${picked.length}개`} onPress={() => router.push('/pick')} style={{ width: 72, height: 61 }}>
        <Basket width={72} />
        <View pointerEvents="none" style={{ position: 'absolute', left: 8, right: 8, top: 4, height: 24, flexDirection: 'row', justifyContent: 'center', alignItems: 'flex-end' }}>
          {picked.slice(0, 4).map((l, i) => (
            <View key={l.id} style={{ marginLeft: i ? -8 : 0, transform: [{ rotate: `${((i * 37) % 17) - 8}deg` }] }}>
              <StickerImage id={l.stickerId} stickers={data.stickers} size={24} />
            </View>
          ))}
        </View>
      </Pressable>
      <View style={{ flex: 1 }} />
      <Pressable
        accessibilityRole="button"
        disabled={!picked.length}
        onPress={() => router.navigate('/recipes')}
        style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 48, paddingHorizontal: 18, borderRadius: 24, backgroundColor: picked.length ? kitsch.ink : 'rgba(43,35,64,0.25)', opacity: pressed ? 0.85 : 1 })}>
        <ChefHat size={18} color="#FFFFFF" strokeWidth={1.75} />
        <Txt size={15} weight="bold" color="#FFFFFF" num>{picked.length ? `레시피 보기 · ${picked.length}` : '레시피 보기'}</Txt>
      </Pressable>
    </View>
  );
}
