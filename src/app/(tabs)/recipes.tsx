// 레시피 탭: 내가 고른 재료(요리 바구니) · 전체 보유 재료 · 임박 재료로 찾기. 자동 추천을 강제하지 않아요.
import { router } from 'expo-router';
import { ChevronDown, ChevronUp, Refrigerator, X } from 'lucide-react-native';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { useBasket } from '@/lib/basket';
import { expiryOf, isUrgent } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { relaxations, search } from '@/recipes/engine';
import { providers } from '@/recipes/provider';
import type { ExtraScope, Query, Recipe, SearchMode } from '@/recipes/types';
import { Button, Chip, Field, Group, Label, Row, Screen, Segmented, Toggle, Txt, useColors, useTopPad } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';
import { RecipeCard } from '@/ui/recipe';

const PAGE = 30;
/** 결과의 출처별 개수 */
const sourceCounts = (rs: { recipe: Recipe }[]) => {
  const n = rs.filter((r) => r.recipe.source).length;
  return [rs.length - n ? `기본 ${rs.length - n}` : '', n ? `식약처 ${n}` : ''].filter(Boolean).join(' · ');
};

export default function Recipes() {
  const c = useColors();
  const top = useTopPad();
  const { data, setSettings } = useStore();
  const basket = useBasket();
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [mode, setMode] = useState<SearchMode>('picked');
  const [useAll, setUseAll] = useState(false);
  const [scope, setScope] = useState<ExtraScope>('any');
  const [maxMinutes, setMaxMinutes] = useState<number | undefined>();
  const [level, setLevel] = useState<Recipe['level'] | undefined>();
  const [exclude, setExclude] = useState('');
  const [showCond, setShowCond] = useState(false);
  const [limit, setLimit] = useState(PAGE);

  useEffect(() => {
    Promise.all(providers.map((p) => p.list())).then((all) => setRecipes(all.flat()));
  }, []);

  const basketLots = data.lots.filter((l) => basket.ids.has(l.id));
  const urgentLots = data.lots.filter((l) => isUrgent(expiryOf(l, data.settings.soonDays)));
  const urgentIds = useMemo(() => new Set(urgentLots.map((l) => l.ingredientId)), [urgentLots]);
  const picked = mode === 'picked' ? [...new Set(basketLots.map((l) => l.ingredientId))] : mode === 'soon' ? [...urgentIds] : [];

  const q: Query = {
    mode,
    picked,
    useAll: mode === 'picked' && useAll,
    scope: mode === 'all' ? (scope === 'picked' ? 'fridge' : scope) : scope,
    assumeSeasoning: data.settings.assumeSeasoning,
    seasonings: data.settings.seasonings,
    maxMinutes,
    level,
    exclude: exclude.split(/[,\s]+/),
  };
  const waiting = mode === 'picked' && !picked.length;
  const results = waiting ? [] : search(recipes, data.lots, q, urgentIds);
  const qKey = JSON.stringify(q);
  const [lastKey, setLastKey] = useState(qKey);
  if (lastKey !== qKey) {
    setLastKey(qKey);
    setLimit(PAGE);
  }
  const relax = !waiting && results.length === 0 ? relaxations(recipes, data.lots, q, urgentIds) : [];
  const apply = (p: Partial<Query>) => {
    if ('useAll' in p) setUseAll(!!p.useAll);
    if (p.scope) setScope(p.scope);
    if ('maxMinutes' in p) setMaxMinutes(p.maxMinutes);
    if ('level' in p) setLevel(p.level);
    if (p.assumeSeasoning) setSettings({ assumeSeasoning: true });
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: top }}>
      <View style={{ height: 52, justifyContent: 'center', paddingHorizontal: 20, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <Txt size={20} weight="bold">레시피</Txt>
      </View>
      <Screen bottom={32}>
        <Segmented<SearchMode>
          value={mode}
          onChange={setMode}
          options={[
            { value: 'picked', label: '고른 재료' },
            { value: 'all', label: '전체 보유' },
            { value: 'soon', label: `임박 재료${urgentLots.length ? ` ${urgentLots.length}` : ''}` },
          ]}
        />

        {mode === 'picked' ? (
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Label>요리 바구니</Label>
              <View style={{ flex: 1 }} />
              {basket.ids.size ? (
                <Pressable onPress={basket.clear} hitSlop={8}>
                  <Txt size={13} muted>비우기</Txt>
                </Pressable>
              ) : null}
            </View>
            {basketLots.length ? (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {basketLots.map((l) => (
                  <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.name} 빼기`} onPress={() => basket.remove(l.id)} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, paddingLeft: 4, paddingRight: 10, borderRadius: 19, borderWidth: 1, borderColor: c.accent, backgroundColor: c.accentSoft, opacity: pressed ? 0.7 : 1 })}>
                    <StickerImage id={l.stickerId} stickers={data.stickers} size={28} />
                    <Txt size={14} weight="semibold" color={c.accent}>{l.name}</Txt>
                    <X size={14} color={c.accent} strokeWidth={2} />
                  </Pressable>
                ))}
              </View>
            ) : null}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Button label="냉장고에서 고르기" kind="ghost" icon={Refrigerator} onPress={() => router.navigate('/')} style={{ flex: 1, height: 46 }} />
              <Button label="목록에서 고르기" kind="ghost" onPress={() => router.push('/pick')} style={{ flex: 1, height: 46 }} />
            </View>
          </View>
        ) : null}

        {/* 검색 조건 */}
        <View style={{ backgroundColor: c.surface, borderRadius: 14 }}>
          <Pressable accessibilityRole="button" onPress={() => setShowCond(!showCond)} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 50, paddingHorizontal: 14, gap: 8 }}>
            <Txt size={15} weight="semibold" style={{ flex: 1 }}>검색 조건</Txt>
            <Txt size={12} muted lines={1} style={{ flexShrink: 1 }}>
              {[mode === 'picked' && useAll ? '모두 사용' : null, { picked: '고른 재료만', fridge: '냉장고 재료까지', any: '없는 재료도' }[q.scope], maxMinutes ? `${maxMinutes}분 이내` : null, level].filter(Boolean).join(' · ')}
            </Txt>
            {showCond ? <ChevronUp size={18} color={c.muted} strokeWidth={1.75} /> : <ChevronDown size={18} color={c.muted} strokeWidth={1.75} />}
          </Pressable>
          {showCond ? (
            <View style={{ padding: 14, paddingTop: 0, gap: 14 }}>
              {mode === 'picked' ? (
                <View style={{ gap: 6 }}>
                  <Label>고른 재료</Label>
                  <View style={{ flexDirection: 'row', gap: 6 }}>
                    <Chip label="일부만 써도 돼요" grow selected={!useAll} onPress={() => setUseAll(false)} />
                    <Chip label="모두 사용" grow selected={useAll} onPress={() => setUseAll(true)} />
                  </View>
                </View>
              ) : null}
              <View style={{ gap: 6 }}>
                <Label>다른 재료</Label>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {mode !== 'all' ? <Chip label="고른 재료만" grow selected={scope === 'picked'} onPress={() => setScope('picked')} /> : null}
                  <Chip label="냉장고 재료까지" grow selected={q.scope === 'fridge'} onPress={() => setScope('fridge')} />
                  <Chip label="없는 재료도" grow selected={q.scope === 'any'} onPress={() => setScope('any')} />
                </View>
              </View>
              <View style={{ gap: 6 }}>
                <Label>조리 시간</Label>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {[undefined, 15, 30, 60].map((m) => <Chip key={String(m)} label={m ? `${m}분` : '전체'} grow selected={maxMinutes === m} onPress={() => setMaxMinutes(m)} />)}
                </View>
              </View>
              <View style={{ gap: 6 }}>
                <Label>난이도</Label>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  {[undefined, '쉬움', '보통'].map((l) => <Chip key={String(l)} label={l ?? '전체'} grow selected={level === l} onPress={() => setLevel(l as Recipe['level'] | undefined)} />)}
                </View>
              </View>
              <Field label="빼고 싶은 재료 (알레르기 등)" value={exclude} onChangeText={setExclude} placeholder="예: 우유, 돼지고기" />
              <Group>
                <Row label="기본 양념은 있다고 보기" last right={<Toggle label="기본 양념은 있다고 보기" value={data.settings.assumeSeasoning} onChange={(v) => setSettings({ assumeSeasoning: v })} />} />
              </Group>
            </View>
          ) : null}
        </View>

        {/* 결과 */}
        {waiting ? (
          <Txt size={14} muted center style={{ paddingVertical: 20 }}>재료를 고르면 레시피가 나와요</Txt>
        ) : results.length ? (
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
              <Txt size={15} weight="bold" style={{ flex: 1 }}>{results.length}개</Txt>
              <Txt size={12} muted>{sourceCounts(results)}</Txt>
            </View>
            {results.slice(0, limit).map((r) => <RecipeCard key={r.recipe.id} r={r} showPicked={mode !== 'all'} onPress={() => router.push({ pathname: '/recipe', params: { id: r.recipe.id } })} />)}
            {results.length > limit ? <Button kind="ghost" label={`더 보기 · ${results.length - limit}개 남음`} onPress={() => setLimit((n) => n + PAGE)} /> : null}
          </View>
        ) : (
          <View style={{ gap: 10, paddingVertical: 12 }}>
            <Txt size={15} weight="semibold" center>조건에 맞는 레시피가 없어요</Txt>
            {relax.map((t) => <Button key={t.label} label={`${t.label} · ${t.count}개`} kind="ghost" onPress={() => apply(t.patch)} />)}
          </View>
        )}
      </Screen>
    </View>
  );
}
