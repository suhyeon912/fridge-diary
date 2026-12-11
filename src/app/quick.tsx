// 한 줄로 넣기·빼기: "부추 한 단 두부 한 모" → 칩으로 나눠 보여주고 → 넣기 (자리는 알아서, 칩을 눌러 바꿀 수 있어요)
// "두부 반 모 썼어" → 빼기 · "밥 세 공기 지었어" → 밥솥에 밥 + 쌀 빼기
import { router, useLocalSearchParams } from 'expo-router';
import { Minus, Plus } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { convert } from '@/recipes/units';
import { freeSpot } from '@/lib/inventory';
import { PLACE_LABEL, RICE_PER_BOWL_KG, parseQuick, placesFor, zoneFor, type Place, type QuickItem } from '@/lib/quick';
import { useStore } from '@/lib/store';
import { font } from '@/lib/theme';
import { todayKey } from '@/lib/format';
import type { Lot } from '@/lib/types';
import { BottomBar, Button, Screen, TextBtn, TopBar, Txt, useColors, FORM_MAX } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';
import { useToast } from '@/ui/parts';

const fmt = (n: number) => String(+n.toFixed(2));

export default function Quick() {
  const c = useColors();
  const toast = useToast();
  const params = useLocalSearchParams<{ text?: string; mode?: 'use' }>();
  const { data, saveLot, consumeLot, deleteLot, restoreLot } = useStore();
  const fridge = data.fridges[0];
  const [text, setText] = useState(params.text ?? '');
  const [off, setOff] = useState<Set<string>>(new Set());
  const [places, setPlaces] = useState<Record<string, Place>>({});
  const [qtys, setQtys] = useState<Record<string, number>>({});

  const parsed = useMemo(() => parseQuick(text, data.ingredients, params.mode === 'use' ? 'use' : undefined), [text, data.ingredients, params.mode]);
  const lotsOf = (id: string) => data.lots.filter((l) => l.ingredientId === id).sort((a, b) => ((a.expiresAt ?? '9999') < (b.expiresAt ?? '9999') ? -1 : 1));

  // 밥을 지으면 쌀을 자동으로 빼요 (쌀이 있을 때)
  const items: QuickItem[] = useMemo(() => {
    const list = parsed.items.map((it) => ({ ...it, place: places[it.key] ?? it.place, qty: qtys[it.key] ?? it.qty }));
    if (parsed.mode === 'add') {
      const bowls = list.filter((it) => it.ingredient?.id === 'in-rice' && it.place === 'cooker' && !off.has(it.key)).reduce((s, it) => s + (it.unit === '공기' ? it.qty ?? 0 : 0), 0);
      const rice = data.lots.find((l) => l.ingredientId === 'in-ricegrain');
      if (bowls > 0 && rice) {
        const kg = bowls * RICE_PER_BOWL_KG;
        const unit = convert(kg, 'kg', rice.unit) !== null ? rice.unit : 'kg';
        list.push({ key: 'auto-rice', name: '쌀', ingredient: undefined, qty: +(convert(kg, 'kg', unit) ?? kg).toFixed(2), unit, place: 'pantry', auto: true });
      }
    }
    return list;
  }, [parsed, places, qtys, off, data.lots]);
  const active = items.filter((it) => !off.has(it.key));
  const use = parsed.mode === 'use';

  if (!fridge) return null;

  const cyclePlace = (it: QuickItem) => {
    const order = placesFor(it.ingredient);
    const next = order[(order.indexOf(it.place) + 1) % order.length];
    setPlaces((p) => ({ ...p, [it.key]: next }));
  };
  /** 수량 −/+ (g·ml는 50씩, 나머지는 1씩. 정하지 않은 양은 +를 누르면 1부터) */
  const bump = (it: QuickItem, dir: 1 | -1) => {
    const step = ['g', 'ml'].includes(it.unit) ? 50 : 1;
    const cur = it.qty ?? 0;
    setQtys((q) => ({ ...q, [it.key]: Math.max(step === 1 && cur > 0 && cur < 1 ? 0.5 : step, +(cur + dir * step).toFixed(2)) }));
  };
  const missingQty = !use && active.some((it) => !it.auto && it.qty === undefined);
  const toggle = (key: string) =>
    setOff((s) => {
      const n = new Set(s);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });

  /** 재고에서 빼기 (기한 빠른 것부터). 되돌리기용으로 바뀌기 전 묶음을 돌려줘요 */
  const take = (ingredientId: string, qty: number | undefined, unit: string): Lot[] => {
    const before: Lot[] = [];
    let left = qty;
    for (const l of lotsOf(ingredientId)) {
      if (left !== undefined && left <= 0) break;
      const conv = left === undefined ? l.qty : convert(left, unit, l.unit);
      if (conv === null) continue;
      const amount = Math.min(l.qty, conv);
      const old = consumeLot(l.id, amount);
      if (old) before.push(old);
      if (left !== undefined) left -= convert(amount, l.unit, unit) ?? amount;
    }
    return before;
  };

  const apply = () => {
    const added: Lot[] = [];
    const changed: Lot[] = [];
    const placed: Lot[] = [...data.lots];
    for (const it of active) {
      if (it.auto) {
        changed.push(...take('in-ricegrain', it.qty, it.unit));
        continue;
      }
      if (!it.ingredient) continue;
      if (use) {
        changed.push(...take(it.ingredient.id, it.qty, it.unit));
        continue;
      }
      const zoneId = zoneFor(it.place, it.ingredient, fridge);
      const spot = freeSpot(placed, zoneId);
      const lot = saveLot({ ingredientId: it.ingredient.id, stickerId: it.ingredient.stickerId, name: it.ingredient.name, qty: it.qty ?? 1, unit: it.unit, purchasedAt: todayKey(), fridgeId: fridge.id, zoneId, ...spot, scale: 1 });
      placed.push(lot);
      added.push(lot);
    }
    const n = active.filter((it) => !it.auto).length;
    toast(use ? `${n}개 뺐어요` : `${n}개 넣었어요`, () => {
      added.forEach((l) => deleteLot(l.id));
      changed.forEach((l) => restoreLot(l));
    });
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<TextBtn label="취소" onPress={() => router.back()} />} right={<TextBtn label="자세히" color={c.muted} onPress={() => router.replace('/add')} />} />
      <Screen max={FORM_MAX}>
        <TextInput
          autoFocus
          value={text}
          onChangeText={(t) => {
            setText(t);
            setOff(new Set());
            setPlaces({});
            setQtys({});
          }}
          placeholder={params.mode === 'use' ? '두부 반 모 · 김치 다' : '부추 한 단 두부 한 모'}
          placeholderTextColor={c.muted}
          multiline
          accessibilityLabel="재료를 한 줄로 입력"
          style={{ minHeight: 96, padding: 16, borderRadius: 16, backgroundColor: c.surface, borderWidth: 1.5, borderColor: c.line, fontFamily: font.medium, fontSize: 18, color: c.ink, textAlignVertical: 'top' }}
        />

        {items.length ? (
          <View style={{ gap: 8 }}>
            {items.map((it) => {
              const on = !off.has(it.key);
              const stock = use && it.ingredient ? lotsOf(it.ingredient.id) : [];
              const none = use && !it.auto && !stock.length;
              return (
                <View key={it.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 60, paddingHorizontal: 12, borderRadius: 14, backgroundColor: on ? c.surface : 'transparent', borderWidth: 1, borderColor: on ? c.line : c.line, opacity: on ? 1 : 0.45 }}>
                  <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${it.name} ${on ? '빼기' : '다시 넣기'}`} onPress={() => toggle(it.key)} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56 }}>
                    <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: use || it.auto ? c.accent : c.ink }}>
                      {use || it.auto ? <Minus size={14} color="#FFFFFF" strokeWidth={3} /> : <Plus size={14} color="#FFFFFF" strokeWidth={3} />}
                    </View>
                    {it.ingredient ? <StickerImage id={it.ingredient.stickerId} size={36} /> : <StickerImage id="st-ricegrain" size={36} />}
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Txt size={16} weight="semibold" lines={1}>{it.name} {it.qty === undefined ? (use ? '다' : '') : `${fmt(it.qty)}${it.unit}`}</Txt>
                      {none ? <Txt size={12} color={c.danger}>재고 없음</Txt> : null}
                    </View>
                  </Pressable>
                  {!use && !it.auto && on ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Pressable accessibilityRole="button" accessibilityLabel={`${it.name} 줄이기`} onPress={() => bump(it, -1)} hitSlop={4} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                        <Minus size={18} color={c.ink} strokeWidth={1.75} />
                      </Pressable>
                      {it.qty === undefined ? <Txt size={13} weight="bold" color={c.accent}>몇 {it.unit}?</Txt> : null}
                      <Pressable accessibilityRole="button" accessibilityLabel={`${it.name} 늘리기`} onPress={() => bump(it, 1)} hitSlop={4} style={{ width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                        <Plus size={18} color={c.ink} strokeWidth={1.75} />
                      </Pressable>
                    </View>
                  ) : null}
                  {!use && !it.auto ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`자리 ${PLACE_LABEL[it.place]}, 눌러서 바꾸기`} onPress={() => cyclePlace(it)} hitSlop={6} style={({ pressed }) => ({ height: 36, paddingHorizontal: 12, borderRadius: 18, justifyContent: 'center', backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 })}>
                      <Txt size={13} weight="semibold">{PLACE_LABEL[it.place]}</Txt>
                    </Pressable>
                  ) : null}
                </View>
              );
            })}
          </View>
        ) : null}

        {parsed.unknown.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {parsed.unknown.map((w) => (
              <Pressable key={w} accessibilityRole="button" accessibilityLabel={`${w} 직접 고르기`} onPress={() => router.push({ pathname: '/add', params: { name: w } })} style={({ pressed }) => ({ height: 40, paddingHorizontal: 14, borderRadius: 20, justifyContent: 'center', borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.muted, opacity: pressed ? 0.7 : 1 })}>
                <Txt size={14} weight="semibold" muted>{w} ?</Txt>
              </Pressable>
            ))}
          </View>
        ) : null}
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button label={!active.length ? (use ? '빼기' : '넣기') : `${use ? '빼기' : '넣기'} · ${active.filter((it) => !it.auto).length}`} disabled={missingQty || !active.some((it) => !it.auto && it.ingredient)} onPress={apply} />
      </BottomBar>
    </View>
  );
}
