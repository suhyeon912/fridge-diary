// 레시피 종이: 재료를 "스티커 개수"로 늘어놓아 무엇을 얼마나 넣는지 한눈에 보여줘요.
// 가운데 = 개수가 가장 많은 주재료 · 아래 = 나머지 재료 · 맨 아래 = 양념. 냉장고에 없는 재료는 윤곽선만 남겨요.
import { Image, View } from 'react-native';

import { CATALOG } from '@/lib/catalog';
import type { Ingredient, Sticker } from '@/lib/types';
import { stickerSource } from '@/fridge/textures';
import type { LineStatus } from '@/recipes/types';

import { Txt, useColors } from './kit';

/** 개수로 셀 수 있는 단위 (스티커를 그 수만큼 놓아요) */
const COUNTABLE = new Set(['개', '모', '마리', '쪽', '장', '대', '줄기', '토막', '송이', '알', '조각', '캔', '공기', '봉', '단', '포기', '뿌리', '줄', '줌', '인분', '덩이', '잎', '톨']);
const SPOON = new Set(['큰술', '작은술']);
const PAPER = '#FFFCF7';
const fmt = (n: number) => String(+n.toFixed(2)).replace(/^0\./, '0.');

type Item = { line: LineStatus; qty?: number; count: number; sticker?: string };

function stickerFor(line: LineStatus, ingredients: Ingredient[]) {
  const id = line.ingredientId ?? line.ing.id;
  return (ingredients.find((i) => i.id === id) ?? CATALOG.find((i) => i.id === id))?.stickerId;
}

function countOf(qty: number | undefined, unit?: string) {
  if (qty === undefined || !unit) return 1;
  if (COUNTABLE.has(unit) || SPOON.has(unit)) return Math.max(1, Math.round(qty));
  return 1;
}

/** 스티커 한 장 (없는 재료면 흐린 윤곽만) */
function Piece({ sticker, stickers, size, ghost, rotate = 0 }: { sticker?: string; stickers: Sticker[]; size: number; ghost: boolean; rotate?: number }) {
  const c = useColors();
  const src = sticker ? stickerSource(sticker, stickers) : undefined;
  if (!src) {
    return <View style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1.5, borderStyle: 'dashed', borderColor: c.line }} />;
  }
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: `${rotate}deg` }] }}>
      {ghost ? (
        <>
          <Image source={src} style={{ position: 'absolute', width: size, height: size, tintColor: c.muted, opacity: 0.45 }} resizeMode="contain" />
          <Image source={src} style={{ position: 'absolute', width: size - 6, height: size - 6, left: 3, top: 3, tintColor: PAPER }} resizeMode="contain" />
        </>
      ) : (
        <Image source={src} style={{ width: size, height: size }} resizeMode="contain" accessibilityIgnoresInvertColors />
      )}
    </View>
  );
}

function Label({ item, center }: { item: Item; center?: boolean }) {
  const c = useColors();
  const { line, qty } = item;
  const amount = qty !== undefined ? `${fmt(qty)}${line.ing.unit ?? ''}` : '적당량';
  const tag = line.need === 'missing' ? '없음' : line.need === 'short' ? '부족' : line.need === 'check' ? '단위 확인' : '';
  return (
    <View style={{ alignItems: center ? 'center' : 'flex-start' }}>
      <Txt size={12} weight="medium" lines={1} center={center}>{line.ing.name} {amount}{line.ing.optional ? ' · 선택' : ''}</Txt>
      {tag ? <Txt size={11} weight="semibold" color={line.need === 'check' ? c.muted : c.danger}>{tag}</Txt> : null}
    </View>
  );
}

export function RecipeSheet({ title, sub, lines, scale, stickers, ingredients, width }: { title: string; sub: string; lines: LineStatus[]; scale: number; stickers: Sticker[]; ingredients: Ingredient[]; width: number }) {
  const c = useColors();
  const items: Item[] = lines.map((line) => {
    const qty = line.ing.qty !== undefined ? line.ing.qty * scale : undefined;
    return { line, qty, count: countOf(qty, line.ing.unit), sticker: stickerFor(line, ingredients) };
  });
  const ghost = (it: Item) => it.line.need === 'missing' || (it.line.need === 'short' && !it.line.have);
  const main = items.filter((it) => !it.line.ing.seasoning);
  const seasoning = items.filter((it) => it.line.ing.seasoning);
  // 주재료: 개수로 세는 재료 중 가장 많은 것 (2개 이상일 때)
  const hero = [...main].filter((it) => it.line.ing.unit && COUNTABLE.has(it.line.ing.unit) && it.count >= 2).sort((a, b) => b.count - a.count)[0];
  const rest = main.filter((it) => it !== hero);

  const inner = width - 32;
  const heroCols = hero ? (hero.count <= 4 ? 2 : hero.count <= 9 ? 3 : 4) : 0;
  const heroShown = hero ? Math.min(hero.count, 12) : 0;
  const heroSize = hero ? Math.min(78, (inner - 40) / heroCols - 8) : 0;
  const tileW = (inner - 12) / 2;
  const seasonW = (inner - 16) / 3;

  return (
    <View style={{ backgroundColor: PAPER, borderRadius: 6, padding: 16, gap: 18, shadowColor: '#34352E', shadowOpacity: 0.1, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: 3 }}>
      {/* 머리말 */}
      <View style={{ gap: 2, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: c.ink }}>
        <Txt size={11} weight="semibold" muted>RECIPE</Txt>
        <Txt size={24} weight="bold">{title}</Txt>
        <Txt size={12} muted>{sub}</Txt>
      </View>

      {/* 주재료: 개수만큼 줄 맞춰 */}
      {hero ? (
        <View style={{ alignItems: 'center', gap: 8 }}>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', width: heroCols * (heroSize + 8), gap: 8 }}>
            {Array.from({ length: heroShown }).map((_, i) => (
              <Piece key={i} sticker={hero.sticker} stickers={stickers} size={heroSize} ghost={ghost(hero)} rotate={((i * 23) % 11) - 5} />
            ))}
          </View>
          {hero.count > heroShown ? <Txt size={12} weight="bold" muted>×{hero.count}</Txt> : null}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'stretch' }}>
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
            <Label item={hero} center />
            <View style={{ flex: 1, height: 1, backgroundColor: c.line }} />
          </View>
        </View>
      ) : null}

      {/* 나머지 재료 */}
      {rest.length ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {rest.map((it) => {
            const n = Math.min(it.count, 4);
            const size = n === 1 ? 52 : n === 2 ? 44 : 36;
            return (
              <View key={it.line.ing.name} style={{ width: tileW, gap: 6, paddingVertical: 4 }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', minHeight: 52 }}>
                  {Array.from({ length: n }).map((_, i) => (
                    <View key={i} style={{ marginLeft: i ? -size * 0.25 : 0 }}>
                      <Piece sticker={it.sticker} stickers={stickers} size={size} ghost={ghost(it)} rotate={((i * 31) % 13) - 6} />
                    </View>
                  ))}
                  {it.count > n ? <Txt size={12} weight="bold" muted style={{ marginLeft: 4 }}>×{it.count}</Txt> : null}
                </View>
                <Label item={it} />
              </View>
            );
          })}
        </View>
      ) : null}

      {/* 양념 */}
      {seasoning.length ? (
        <View style={{ gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.line, borderStyle: 'dashed' }}>
          <Txt size={11} weight="semibold" muted>SEASONING</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {seasoning.map((it) => (
              <View key={it.line.ing.name} style={{ width: seasonW, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Piece sticker={it.sticker} stickers={stickers} size={32} ghost={ghost(it)} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Txt size={11} weight="medium" lines={1}>{it.line.ing.name}</Txt>
                  <Txt size={11} muted lines={1}>{it.qty !== undefined ? `${fmt(it.qty)}${it.line.ing.unit ?? ''}` : '적당량'}</Txt>
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}
    </View>
  );
}
