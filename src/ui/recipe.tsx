// 레시피 카드 · 재료 상태 표시 (색만으로 구분하지 않게 글자 함께)
import { Clock } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { CATALOG } from '@/lib/catalog';
import { kitsch } from '@/lib/theme';
import { minutesLabel } from '@/recipes/provider';
import type { LineStatus, Result } from '@/recipes/types';

import { Txt, useColors } from './kit';
import { StickerImage } from './lot';

export const NEED_LABEL: Record<LineStatus['need'], string> = { have: '있음', short: '수량 부족', check: '단위 확인', missing: '없음', seasoning: '양념' };

export function NeedPill({ need }: { need: LineStatus['need'] }) {
  const c = useColors();
  const bad = need === 'missing' || need === 'short';
  const warn = need === 'check';
  return (
    <View style={{ paddingHorizontal: 8, height: 22, borderRadius: 11, justifyContent: 'center', backgroundColor: bad ? c.dangerSoft : warn ? kitsch.butter + '55' : c.accentSoft }}>
      <Txt size={12} weight="semibold" color={bad ? c.danger : warn ? c.ink : c.accent}>{NEED_LABEL[need]}</Txt>
    </View>
  );
}

const stickerOf = (id?: string) => CATALOG.find((x) => x.id === id)?.stickerId;

export function RecipeCard({ r, onPress, showPicked }: { r: Result; onPress: () => void; showPicked: boolean }) {
  const c = useColors();
  const pics = r.lines.filter((l) => l.ingredientId && stickerOf(l.ingredientId)).slice(0, 3);
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, padding: 12, borderRadius: 16, backgroundColor: c.surface, opacity: pressed ? 0.75 : 1 })}>
      <View style={{ width: 76, height: 76, borderRadius: 14, backgroundColor: kitsch[r.recipe.color], alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', width: 64, justifyContent: 'center' }}>
          {pics.map((l) => <StickerImage key={l.ing.name} id={stickerOf(l.ingredientId)!} size={pics.length === 1 ? 52 : 32} />)}
        </View>
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
        <Txt size={16} weight="bold" lines={1}>{r.recipe.title}</Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Clock size={13} color={c.muted} strokeWidth={1.75} />
          <Txt size={12} muted lines={1} style={{ flexShrink: 1 }}>{minutesLabel(r.recipe)} · {r.recipe.level} · {r.recipe.servings}인분{r.recipe.source ? ` · ${r.recipe.source}` : ''}</Txt>
        </View>
        <Txt size={12} num>
          {showPicked && r.pickedTotal ? <Txt size={12} weight="semibold" color={c.accent}>{`고른 재료 ${r.usedPicked}/${r.pickedTotal} · `}</Txt> : null}
          필수 재료 {r.haveRequired}/{r.required} 있음
        </Txt>
        {r.missing.length ? (
          <Txt size={12} color={c.danger} lines={1}>
            {r.missing.map((m) => `${m.ing.name}${m.need === 'short' ? '(부족)' : m.need === 'check' ? '(확인)' : ''}`).join(' · ')}
          </Txt>
        ) : (
          <Txt size={12} weight="semibold" color={c.accent}>지금 바로 만들 수 있어요</Txt>
        )}
      </View>
    </Pressable>
  );
}
