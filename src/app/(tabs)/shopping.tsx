// 장보기: 직접 추가 · 레시피의 부족 재료 · 구매 체크 → 산 것은 '냉장고에 넣기'로 재고 등록
import { router } from 'expo-router';
import { Check, Refrigerator, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { CATALOG } from '@/lib/catalog';
import { matchIngredient } from '@/recipes/engine';
import { recipeById } from '@/recipes/provider';
import { useStore } from '@/lib/store';
import { font } from '@/lib/theme';
import type { ShoppingItem } from '@/lib/types';
import { Button, IconBtn, Screen, Txt, useColors, useTopPad } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';
import { useToast } from '@/ui/parts';

export default function Shopping() {
  const c = useColors();
  const top = useTopPad();
  const toast = useToast();
  const { data, addShopping, toggleShopping, removeShopping } = useStore();
  const [text, setText] = useState('');
  const todo = data.shopping.filter((x) => !x.checked);
  const done = data.shopping.filter((x) => x.checked);

  const add = () => {
    const name = text.trim();
    if (!name) return;
    addShopping([{ name, ingredientId: matchIngredient(name, undefined) }]);
    setText('');
  };

  const row = (it: ShoppingItem, last: boolean) => {
    const sticker = CATALOG.find((x) => x.id === it.ingredientId)?.stickerId;
    const from = it.recipeId ? recipeById(it.recipeId)?.title : undefined;
    return (
      <View key={it.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 58, borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: it.checked }} accessibilityLabel={`${it.name} 샀어요`} onPress={() => toggleShopping(it.id)} hitSlop={8}>
          <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: it.checked ? 0 : 1.5, borderColor: c.muted, backgroundColor: it.checked ? c.accent : 'transparent', alignItems: 'center', justifyContent: 'center' }}>
            {it.checked ? <Check size={15} color={c.onAccent} strokeWidth={3} /> : null}
          </View>
        </Pressable>
        {sticker ? <StickerImage id={sticker} size={32} /> : <View style={{ width: 32 }} />}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Txt size={15} weight="medium" color={it.checked ? c.muted : c.ink} lines={1}>{it.name}{it.qty !== undefined ? <Txt size={13} muted num>{`  ${it.qty}${it.unit ?? ''}`}</Txt> : null}</Txt>
          {from ? <Txt size={12} muted lines={1}>{from}</Txt> : null}
        </View>
        {it.checked ? (
          <Pressable accessibilityRole="button" onPress={() => router.push({ pathname: '/add', params: { ingredientId: it.ingredientId ?? '', name: it.name, qty: it.qty !== undefined ? String(it.qty) : '', unit: it.unit ?? '', shoppingId: it.id } })} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 10, borderRadius: 17, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 })}>
            <Refrigerator size={15} color={c.accent} strokeWidth={1.75} />
            <Txt size={13} weight="semibold" color={c.accent}>넣기</Txt>
          </Pressable>
        ) : (
          <IconBtn icon={Trash2} label={`${it.name} 지우기`} size={18} color={c.muted} onPress={() => removeShopping([it.id])} />
        )}
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: top }}>
      <View style={{ height: 52, justifyContent: 'center', paddingHorizontal: 20, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <Txt size={20} weight="bold">장보기</Txt>
      </View>
      <Screen>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          <TextInput accessibilityLabel="살 것" value={text} onChangeText={setText} onSubmitEditing={add} placeholder="살 것 추가" placeholderTextColor={c.muted} returnKeyType="done" style={{ flex: 1, minWidth: 0, height: 48, borderRadius: 12, backgroundColor: c.surface, paddingHorizontal: 14, fontSize: 15, fontFamily: font.regular, color: c.ink, outlineStyle: 'none' } as never} />
          <Button label="추가" onPress={add} disabled={!text.trim()} style={{ width: 76, height: 48 }} />
        </View>
        {data.shopping.length === 0 ? <Txt size={14} muted center style={{ paddingVertical: 24 }}>살 것이 없어요</Txt> : null}
        {todo.length ? <View>{todo.map((it, i) => row(it, i === todo.length - 1))}</View> : null}
        {done.length ? (
          <View style={{ gap: 4 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Txt size={13} weight="medium" muted style={{ flex: 1 }}>산 것 {done.length}</Txt>
              <Pressable onPress={() => { removeShopping(done.map((x) => x.id)); toast('산 것을 지웠어요'); }} hitSlop={8}>
                <Txt size={13} muted>모두 지우기</Txt>
              </Pressable>
            </View>
            {done.map((it, i) => row(it, i === done.length - 1))}
          </View>
        ) : null}
      </Screen>
    </View>
  );
}
