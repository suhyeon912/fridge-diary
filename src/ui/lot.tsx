// 재고 한 줄 · 소비기한 표시 · 스티커 그림 (목록·칸 패널·상세 공용)
import { AlertTriangle, Check } from 'lucide-react-native';
import { Image, Pressable, View } from 'react-native';

import { expiryOf, type ExpiryState } from '@/lib/inventory';
import type { Lot, Sticker } from '@/lib/types';
import { stickerSource } from '@/fridge/textures';

import { Txt, useColors } from './kit';

export function StickerImage({ id, stickers, size = 40 }: { id: string; stickers?: Sticker[]; size?: number }) {
  const src = stickerSource(id, stickers);
  if (!src) return <View style={{ width: size, height: size }} />;
  return <Image source={src} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />;
}

/** 색만으로 구분하지 않게 글자 + 아이콘 */
export function ExpiryPill({ e }: { e: ExpiryState }) {
  const c = useColors();
  if (e.kind === 'none') return <Txt size={12} muted>{e.label}</Txt>;
  const urgent = e.kind !== 'ok';
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 7, height: 22, borderRadius: 11, backgroundColor: urgent ? c.dangerSoft : c.surface }}>
      {urgent ? <AlertTriangle size={12} color={c.danger} strokeWidth={2} /> : null}
      <Txt size={12} weight={urgent ? 'semibold' : 'medium'} color={urgent ? c.danger : c.muted} num>{e.label}</Txt>
    </View>
  );
}

export const qtyText = (l: Lot) => `${+l.qty.toFixed(2)}${l.unit}`;

export function LotRow({ lot, soonDays, stickers, sub, selected, picked, onPress, onLongPress, last }: { lot: Lot; soonDays: number; stickers: Sticker[]; sub?: string; selected?: boolean; picked?: boolean; onPress?: () => void; onLongPress?: () => void; last?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      onLongPress={onLongPress}
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 60, paddingHorizontal: 12, borderRadius: 12, backgroundColor: selected ? c.accentSoft : 'transparent', borderBottomWidth: last || selected ? 0 : 1, borderBottomColor: c.line, opacity: pressed ? 0.7 : 1 })}>
      <View>
        <StickerImage id={lot.stickerId} stickers={stickers} size={42} />
        {picked ? (
          <View style={{ position: 'absolute', right: -4, top: -4, width: 18, height: 18, borderRadius: 9, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
            <Check size={12} color={c.onAccent} strokeWidth={3} />
          </View>
        ) : null}
      </View>
      <View style={{ flex: 1, minWidth: 0 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Txt size={15} weight="semibold" lines={1} style={{ flexShrink: 1 }} color={selected ? c.accent : c.ink}>{lot.name}</Txt>
          {lot.sample ? <Txt size={11} muted>예시</Txt> : null}
        </View>
        <Txt size={12} muted lines={1}>{[qtyText(lot), sub].filter(Boolean).join(' · ')}</Txt>
      </View>
      <ExpiryPill e={expiryOf(lot, soonDays)} />
    </Pressable>
  );
}
