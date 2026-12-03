// 장보기 탭 — Phase 4 (부족 재료 · 구매 후 재고 등록). 지금은 자리만.
import { ShoppingBasket } from 'lucide-react-native';
import { View } from 'react-native';

import { Txt, useColors, useTopPad } from '@/ui/kit';

export default function Shopping() {
  const c = useColors();
  const top = useTopPad();
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: top }}>
      <View style={{ height: 52, justifyContent: 'center', paddingHorizontal: 20 }}>
        <Txt size={20} weight="bold">장보기</Txt>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 }}>
        <View style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
          <ShoppingBasket size={30} color={c.accent} strokeWidth={1.75} />
        </View>
        <Txt size={15} muted>다음 단계에서 열려요</Txt>
      </View>
    </View>
  );
}
