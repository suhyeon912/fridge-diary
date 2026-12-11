// 재료 넣기: 스티커 고르기 → 수량 · 칸 · (선택) 날짜 → 저장하면 칸의 빈 자리에 놓여요
import { router, useLocalSearchParams } from 'expo-router';
import { Camera, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { UNITS } from '@/lib/catalog';
import { todayKey } from '@/lib/format';
import { allIngredients, canCook, freeSpot } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { font } from '@/lib/theme';
import type { Ingredient } from '@/lib/types';
import { OptionalDate, QtyField, ZonePicker } from '@/ui/fields';
import { BottomBar, Button, Field, Group, Label, Screen, TextBtn, TopBar, Txt, useColors, FORM_MAX } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';
import { useToast } from '@/ui/parts';

const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

export default function Add() {
  const c = useColors();
  const toast = useToast();
  const params = useLocalSearchParams<{ zoneId?: string; ingredientId?: string; name?: string; qty?: string; unit?: string; shoppingId?: string }>();
  const { data, saveLot, removeShopping } = useStore();
  const fridge = data.fridges[0];

  // 최근 넣은 재료를 앞으로
  const ingredients = useMemo(() => {
    const all = allIngredients(data);
    const recent = [...data.lots].sort((a, b) => b.createdAt - a.createdAt).map((l) => l.ingredientId);
    const rank = (i: Ingredient) => {
      const k = recent.indexOf(i.id);
      return k < 0 ? 999 : k;
    };
    return [...all].sort((a, b) => rank(a) - rank(b));
  }, [data]);

  // 장보기에서 넘어오면 재료 · 수량을 미리 채워요
  const preset = params.ingredientId ? ingredients.find((i) => i.id === params.ingredientId) ?? null : null;
  const [q, setQ] = useState(preset ? '' : params.name ?? '');
  const [ing, setIng] = useState<Ingredient | null>(preset);
  const [name, setName] = useState(params.name || preset?.name || '');
  const [qty, setQty] = useState(params.qty || (preset && ['g', 'ml'].includes(preset.defaultUnit) ? '300' : '1'));
  const [unit, setUnit] = useState(params.unit || preset?.defaultUnit || '개');
  const [zoneId, setZoneId] = useState(params.zoneId ?? fridge?.zones.find((z) => z.kind === 'shelf' && z.compartment === 'fridge')?.id ?? '');
  const [purchasedAt, setPurchasedAt] = useState<string | undefined>(todayKey());
  const [expiresAt, setExpiresAt] = useState<string | undefined>();
  const [error, setError] = useState('');

  if (!fridge) return null;
  const shown = ingredients.filter((i) => !q.trim() || i.name.includes(q.trim()) || i.aliases?.some((a) => a.includes(q.trim())));

  const choose = (i: Ingredient) => {
    setIng(i);
    setName(i.name);
    setUnit(i.defaultUnit);
    setQty(['g', 'ml'].includes(i.defaultUnit) ? '300' : '1');
    setError('');
  };

  const save = () => {
    if (!ing) return setError('재료를 골라 주세요');
    const n = Number(qty);
    if (!(n > 0)) return setError('수량을 입력해 주세요');
    const spot = freeSpot(data.lots, zoneId);
    saveLot({ ingredientId: ing.id, stickerId: ing.stickerId, name: name.trim() || ing.name, qty: n, unit, purchasedAt, expiresAt, fridgeId: fridge.id, zoneId, ...spot, scale: 1 });
    if (params.shoppingId) removeShopping([params.shoppingId]);
    toast(`${name.trim() || ing.name}을(를) 넣었어요`);
    router.back();
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar max={FORM_MAX} left={<TextBtn label="취소" onPress={() => router.back()} />} title="재료 넣기" />
      <Screen max={FORM_MAX}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 12, backgroundColor: c.surface, paddingHorizontal: 12 }}>
          <Search size={18} color={c.muted} strokeWidth={1.75} />
          <TextInput accessibilityLabel="재료 검색" value={q} onChangeText={setQ} placeholder="재료 검색" placeholderTextColor={c.muted} style={{ flex: 1, minWidth: 0, fontSize: 15, fontFamily: font.regular, color: c.ink, outlineStyle: 'none' } as never} />
        </View>

        <View style={{ gap: 8 }}>
          {chunk(shown, 4).map((row, ri) => (
            <View key={ri} style={{ flexDirection: 'row', gap: 8 }}>
              {[0, 1, 2, 3].map((k) => {
                const i = row[k];
                if (!i) return <View key={k} style={{ flex: 1 }} />;
                const on = ing?.id === i.id;
                return (
                  <Pressable key={i.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => choose(i)} style={({ pressed }) => ({ flex: 1, minWidth: 0, alignItems: 'center', paddingVertical: 8, borderRadius: 14, borderWidth: 1, borderColor: on ? c.accent : c.line, backgroundColor: on ? c.accentSoft : c.bg, opacity: pressed ? 0.7 : 1 })}>
                    <StickerImage id={i.stickerId} stickers={data.stickers} size={44} />
                    <Txt size={12} weight={on ? 'semibold' : 'medium'} color={on ? c.accent : c.ink} lines={1}>{i.name}</Txt>
                  </Pressable>
                );
              })}
            </View>
          ))}
          {shown.length === 0 ? <Txt size={14} muted>찾는 스티커가 없어요</Txt> : null}
          <Pressable accessibilityRole="button" disabled style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 44, borderRadius: 12, borderWidth: 1, borderStyle: 'dashed', borderColor: c.line, opacity: 0.6 }}>
            <Camera size={18} color={c.muted} strokeWidth={1.75} />
            <Txt size={14} muted>직접 스티커 만들기 · 다음 단계</Txt>
          </Pressable>
        </View>

        {ing ? (
          <>
            <Field label="이름" value={name} maxLength={20} onChangeText={setName} />
            <QtyField qty={qty} unit={unit} onQty={setQty} units={UNITS} onUnit={setUnit} />
            <ZonePicker fridge={fridge} value={zoneId} onChange={setZoneId} allowCooker={canCook(ing?.id)} />
            <View style={{ gap: 8 }}>
              <Label>날짜</Label>
              <Group>
                <OptionalDate label="구매일" value={purchasedAt} onChange={setPurchasedAt} />
                <OptionalDate label="소비기한" value={expiresAt} onChange={setExpiresAt} suggest={7} last />
              </Group>
            </View>
          </>
        ) : null}
        {error ? <Txt size={13} color={c.danger}>{error}</Txt> : null}
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button label="넣기" disabled={!ing} onPress={save} />
      </BottomBar>
    </View>
  );
}
