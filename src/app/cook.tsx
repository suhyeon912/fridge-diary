// 요리 완료: 실제로 쓴 양을 재고 묶음별로 확인하고 확정해야 차감돼요 (검색만으로는 차감하지 않아요).
import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { matchIngredient } from '@/recipes/engine';
import { recipeById } from '@/recipes/provider';
import { convert } from '@/recipes/units';
import { useBasket } from '@/lib/basket';
import { zoneOf } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { font } from '@/lib/theme';
import { BottomBar, Button, Screen, TextBtn, TopBar, Txt, useColors, FORM_MAX } from '@/ui/kit';
import { StickerImage, qtyText } from '@/ui/lot';
import { useToast } from '@/ui/parts';

export default function Cook() {
  const c = useColors();
  const toast = useToast();
  const { id, servings } = useLocalSearchParams<{ id: string; servings?: string }>();
  const { data, cook, restoreLot } = useStore();
  const basket = useBasket();
  const recipe = recipeById(id);
  const fridge = data.fridges[0];
  const scale = recipe ? Number(servings || recipe.servings) / recipe.servings : 1;

  // 레시피 재료마다 내 재고 묶음 (바구니에 담은 것 → 소비기한 빠른 것 순서로 먼저 써요)
  const rows = useMemo(() => {
    if (!recipe) return [];
    const out: { key: string; ing: string; lotId: string; suggest: string; note?: string }[] = [];
    for (const ing of recipe.ingredients) {
      const iid = matchIngredient(ing.name, ing.id);
      if (!iid) continue;
      let need = ing.qty !== undefined ? ing.qty * scale : undefined;
      const inBasket = (l: { id: string }) => (basket.ids.has(l.id) ? 0 : 1);
      const lots = data.lots.filter((l) => l.ingredientId === iid).sort((a, b) => inBasket(a) - inBasket(b) || ((a.expiresAt ?? '9999') < (b.expiresAt ?? '9999') ? -1 : 1));
      for (const l of lots) {
        const conv = need !== undefined && ing.unit ? convert(need, ing.unit, l.unit) : null;
        let suggest = '';
        let note: string | undefined;
        if (conv !== null && need !== undefined && need > 0) {
          const use = Math.min(l.qty, conv);
          suggest = String(+use.toFixed(2));
          need -= convert(use, l.unit, ing.unit!) ?? 0;
        } else if (need === undefined || need > 0) {
          note = ing.unit ? `레시피 ${+((ing.qty ?? 0) * scale).toFixed(2)}${ing.unit} · 단위가 달라요` : undefined;
        }
        out.push({ key: `${ing.name}-${l.id}`, ing: ing.name, lotId: l.id, suggest, note });
      }
    }
    return out;
  }, [recipe, data.lots, scale, basket.ids]);

  const [amounts, setAmounts] = useState<Record<string, string>>(() => Object.fromEntries(rows.map((r) => [r.lotId, r.suggest])));

  if (!recipe) return null;

  const confirm = () => {
    const uses = rows.map((r) => ({ lotId: r.lotId, amount: Number(amounts[r.lotId] ?? 0) || 0 })).filter((u) => u.amount > 0);
    if (!uses.length) {
      router.back();
      return;
    }
    const before = cook(recipe.id, uses);
    // 쓴 재료는 바구니에서 빼요
    const used = new Set(uses.map((u) => u.lotId));
    basket.set([...basket.ids].filter((id) => !used.has(id)));
    router.dismiss(2);
    toast(`${recipe.title} 재료를 뺐어요`, () => before.forEach(restoreLot));
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<TextBtn label="취소" onPress={() => router.back()} />} title="쓴 재료 확인" />
      <Screen max={FORM_MAX}>
        <Txt size={20} weight="bold">{recipe.title}</Txt>
        {rows.length === 0 ? <Txt size={14} muted>냉장고에서 뺄 재료가 없어요</Txt> : null}
        {rows.map((r) => {
          const lot = data.lots.find((l) => l.id === r.lotId);
          if (!lot) return null;
          const z = zoneOf(fridge, lot.zoneId);
          return (
            <View key={r.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, borderBottomWidth: 1, borderBottomColor: c.line }}>
              <StickerImage id={lot.stickerId} stickers={data.stickers} size={40} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={15} weight="semibold" lines={1}>{lot.name}</Txt>
                <Txt size={12} muted lines={1}>{`보유 ${qtyText(lot)}${z ? ` · ${z.name}` : ''}`}</Txt>
                {r.note ? <Txt size={12} color={c.danger} lines={1}>{r.note}</Txt> : null}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4, borderBottomWidth: 2, borderBottomColor: c.accent, paddingBottom: 2 }}>
                <TextInput
                  accessibilityLabel={`${lot.name} 쓴 양`}
                  value={amounts[r.lotId] ?? ''}
                  onChangeText={(t) => setAmounts((a) => ({ ...a, [r.lotId]: t.replace(/[^0-9.]/g, '') }))}
                  keyboardType="decimal-pad"
                  inputMode="decimal"
                  placeholder="0"
                  placeholderTextColor={c.line}
                  style={{ width: 64, textAlign: 'right', fontSize: 18, fontFamily: font.bold, color: c.ink, paddingVertical: 2, outlineStyle: 'none' } as never}
                />
                <Txt size={14} weight="semibold">{lot.unit}</Txt>
              </View>
            </View>
          );
        })}
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button label="이만큼 재고에서 빼기" onPress={confirm} />
      </BottomBar>
    </View>
  );
}
