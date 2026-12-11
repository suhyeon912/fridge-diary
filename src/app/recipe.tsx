// 레시피 상세: 레시피 종이(재료를 스티커 개수로) 또는 목록 · 인분 · 조리 순서 · 저장 · 부족 재료 장보기 → 요리 완료(차감 확인)
import { router, useLocalSearchParams } from 'expo-router';
import { ChevronLeft, Clock, Heart, List, Minus, Plus, ScrollText, ShoppingBasket } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { useStore } from '@/lib/store';
import { kitsch } from '@/lib/theme';
import { evaluate } from '@/recipes/engine';
import { minutesLabel, recipeById, SOURCE_NOTE } from '@/recipes/provider';
import { BottomBar, Button, IconBtn, Screen, TopBar, Txt, useColors } from '@/ui/kit';
import { NeedPill } from '@/ui/recipe';
import { RecipeSheet } from '@/ui/sheet';
import { useToast } from '@/ui/parts';

const fmt = (n?: number) => (n === undefined ? '' : String(+n.toFixed(2)));

export default function RecipeDetail() {
  const c = useColors();
  const toast = useToast();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, addShopping, toggleSaved } = useStore();
  const recipe = recipeById(id);
  const [servings, setServings] = useState(recipe?.servings ?? 1);
  const [paper, setPaper] = useState(true);
  const { width: winW } = useWindowDimensions();

  if (!recipe) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg }}>
        <TopBar left={<IconBtn icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />} />
      </View>
    );
  }
  const scale = servings / recipe.servings;
  const q = { mode: 'all' as const, picked: [], useAll: false, scope: 'any' as const, assumeSeasoning: data.settings.assumeSeasoning, seasonings: data.settings.seasonings, exclude: [] };
  const r = evaluate(recipe, data.lots, q, new Set(), scale);
  const saved = data.saved.some((s) => s.id === recipe.id);
  const lacking = r.lines.filter((l) => !l.ing.optional && (l.need === 'missing' || l.need === 'short'));

  const toShopping = () => {
    const n = addShopping(
      lacking.map((l) => ({ name: l.ing.name, ingredientId: l.ingredientId, qty: l.ing.qty !== undefined ? +((l.ing.qty * scale - (l.need === 'short' ? l.have ?? 0 : 0)).toFixed(2)) : undefined, unit: l.ing.unit, recipeId: recipe.id })),
    );
    toast(n ? `장보기에 ${lacking.length}개 담았어요` : '이미 장보기에 있어요');
  };

  const sheetW = Math.min(winW, 640) - 40;

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar
        left={<IconBtn icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />}
        title={recipe.title}
        right={
          <View style={{ flexDirection: 'row' }}>
            <IconBtn icon={paper ? List : ScrollText} label={paper ? '목록으로 보기' : '레시피 종이로 보기'} onPress={() => setPaper(!paper)} />
            <IconBtn icon={Heart} label={saved ? '저장 취소' : '저장'} color={saved ? c.danger : c.ink} onPress={() => { toggleSaved(recipe.id); toast(saved ? '저장을 취소했어요' : '저장했어요'); }} />
          </View>
        }
      />
      <Screen>
        {paper ? null : <View style={{ borderRadius: 18, backgroundColor: kitsch[recipe.color], padding: 18, gap: 6 }}>
          <Txt size={24} weight="bold" color={kitsch.charcoal}>{recipe.title}</Txt>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Clock size={14} color={kitsch.charcoal} strokeWidth={1.75} />
            <Txt size={13} color={kitsch.charcoal}>{minutesLabel(recipe)} · {recipe.level} · {recipe.category ?? recipe.kind}</Txt>
          </View>
        </View>}

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <Txt size={15} weight="semibold" style={{ flex: 1 }}>재료 <Txt size={13} muted num>{`필수 ${r.haveRequired}/${r.required} 있음`}</Txt></Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="인분 줄이기" onPress={() => setServings(Math.max(1, servings - 1))} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Minus size={16} color={c.ink} strokeWidth={2} />
          </Pressable>
          <Txt size={15} weight="semibold" num>{servings}인분</Txt>
          <Pressable accessibilityRole="button" accessibilityLabel="인분 늘리기" onPress={() => setServings(Math.min(8, servings + 1))} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center' }}>
            <Plus size={16} color={c.ink} strokeWidth={2} />
          </Pressable>
        </View>

        {paper ? (
          <RecipeSheet title={recipe.title} sub={`${minutesLabel(recipe)} · ${recipe.level} · ${servings}인분`} lines={r.lines} scale={scale} stickers={data.stickers} ingredients={data.ingredients} width={sheetW} />
        ) : <View style={{ backgroundColor: c.surface, borderRadius: 14 }}>
          {r.lines.map((l, i) => (
            <View key={l.ing.name} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 14, paddingVertical: 8, borderBottomWidth: i === r.lines.length - 1 ? 0 : 1, borderBottomColor: c.line }}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Txt size={15} weight="medium">{l.ing.name}{l.ing.optional ? <Txt size={12} muted>{'  선택'}</Txt> : null}</Txt>
                <Txt size={12} muted num>
                  {l.ing.qty !== undefined ? `필요 ${fmt(l.ing.qty * scale)}${l.ing.unit ?? ''}` : '적당량'}
                  {l.have !== undefined && l.ingredientId ? ` · 보유 ${fmt(l.have)}${l.ing.unit ?? ''}` : ''}
                </Txt>
              </View>
              <NeedPill need={l.need} />
            </View>
          ))}
        </View>}
        {lacking.length ? <Button label={`부족한 재료 ${lacking.length}개 장보기에 담기`} kind="ghost" icon={ShoppingBasket} onPress={toShopping} /> : null}

        <View style={{ gap: 10 }}>
          <Txt size={15} weight="semibold">만드는 법</Txt>
          {recipe.steps.map((s, i) => (
            <View key={i} style={{ flexDirection: 'row', gap: 12 }}>
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
                <Txt size={13} weight="bold" color={c.accent} num>{i + 1}</Txt>
              </View>
              <Txt size={15} style={{ flex: 1, lineHeight: 23 }}>{s}</Txt>
            </View>
          ))}
        </View>
        {recipe.source ? <Txt size={12} muted>출처 · {SOURCE_NOTE[recipe.source] ?? recipe.source}</Txt> : null}
      </Screen>
      <BottomBar>
        <Button label="요리 완료 · 재료 차감" onPress={() => router.push({ pathname: '/cook', params: { id: recipe.id, servings: String(servings) } })} />
      </BottomBar>
    </View>
  );
}
