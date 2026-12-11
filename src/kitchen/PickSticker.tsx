// 열린 선반 · 밥솥에서 재료 스티커 한 장: 누르기 = 바구니에 담기/빼기, 길게 = 재료 정보
import { router } from 'expo-router';
import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { useBasket } from '@/lib/basket';
import { expiryOf, isUrgent } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import type { Lot } from '@/lib/types';
import { StickerImage, qtyText } from '@/ui/lot';

export function PickSticker({ lot, size, i = 0 }: { lot: Lot; size: number; i?: number }) {
  const { data } = useStore();
  const basket = useBasket();
  const on = basket.ids.has(lot.id);
  const urgent = isUrgent(expiryOf(lot, data.settings.soonDays));
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${lot.name} ${qtyText(lot)}`}
      accessibilityState={{ selected: on }}
      onPress={() => basket.toggle(lot.id)}
      onLongPress={() => router.push({ pathname: '/lot', params: { id: lot.id } })}
      hitSlop={4}
      style={({ pressed }) => ({ width: size + 8, height: size + 8, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1, transform: [{ translateY: on ? -6 : 0 }, { rotate: `${((i * 29) % 11) - 5}deg` }] })}>
      <StickerImage id={lot.stickerId} stickers={data.stickers} size={size} />
      {urgent ? <View style={{ position: 'absolute', left: 2, top: 2, width: 12, height: 12, borderRadius: 6, backgroundColor: kitsch.cherry, borderWidth: 2, borderColor: '#FFFFFF' }} /> : null}
      {on ? (
        <View style={{ position: 'absolute', right: 0, top: 0, width: 22, height: 22, borderRadius: 11, backgroundColor: kitsch.ink, alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#FFFFFF' }}>
          <Check size={13} color="#FFFFFF" strokeWidth={3} />
        </View>
      ) : null}
    </Pressable>
  );
}
