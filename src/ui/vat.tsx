// 밧드: 요리할 재료를 올려 두는 스테인리스 쟁반. 고른 재료 스티커가 바닥 위에 놓여요.
import { Image, Pressable, View } from 'react-native';

import type { Lot, Sticker } from '@/lib/types';

import { Txt, useColors } from './kit';
import { StickerImage } from './lot';

const VAT = require('../../assets/images/vat.png');
/** 이미지 비율 (900 × 422) · 바닥 영역 (가로 10~89%, 세로 25~75%) */
const RATIO = 900 / 422;
const FLOOR = { left: 0.1, right: 0.11, top: 0.25, bottom: 0.25 };

export function Vat({ lots, stickers, width, onPress, max = 12 }: { lots: Lot[]; stickers: Sticker[]; width: number; onPress?: (lot: Lot) => void; max?: number }) {
  const c = useColors();
  const h = width / RATIO;
  const floorW = width * (1 - FLOOR.left - FLOOR.right);
  const floorH = h * (1 - FLOOR.top - FLOOR.bottom);
  const shown = lots.slice(0, max);
  const more = lots.length - shown.length;
  // 바닥 넓이에 맞춰 스티커 크기 (많을수록 작게, 두 줄까지)
  const perRow = Math.max(1, Math.ceil(Math.min(shown.length, max) / (shown.length > 6 ? 2 : 1)));
  const size = Math.max(30, Math.min(floorH * (shown.length > 6 ? 0.46 : 0.8), (floorW - 8) / Math.max(perRow, 1) - 6));
  return (
    <View style={{ width, height: h }}>
      <Image source={VAT} style={{ position: 'absolute', width, height: h }} resizeMode="contain" accessibilityIgnoresInvertColors />
      <View style={{ position: 'absolute', left: width * FLOOR.left, top: h * FLOOR.top, width: floorW, height: floorH, flexDirection: 'row', flexWrap: 'wrap', alignContent: 'center', justifyContent: 'center', gap: 4 }}>
        {shown.map((l, i) => (
          <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.name} 빼기`} disabled={!onPress} onPress={() => onPress?.(l)} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1, transform: [{ rotate: `${((i * 37) % 17) - 8}deg` }] })}>
            <StickerImage id={l.stickerId} stickers={stickers} size={size} />
          </Pressable>
        ))}
        {more > 0 ? (
          <View style={{ height: size, justifyContent: 'center', paddingHorizontal: 6 }}>
            <Txt size={13} weight="bold" color={c.muted}>+{more}</Txt>
          </View>
        ) : null}
      </View>
    </View>
  );
}
