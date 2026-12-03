// 전체 재고 목록 (3D 없이도 모든 관리가 되게): 검색 · 보관 위치 필터 · 정렬
import { router } from 'expo-router';
import { ChevronLeft, Plus, Search } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { TextInput, View } from 'react-native';

import { expiryOf, zoneLabel, zoneOf } from '@/lib/inventory';
import { useStore } from '@/lib/store';
import { font } from '@/lib/theme';
import { Chip, IconBtn, Screen, TopBar, Txt, useColors } from '@/ui/kit';
import { LotRow } from '@/ui/lot';

type Sort = 'expiry' | 'name' | 'place' | 'qty';
type Where = 'all' | 'fridge' | 'freezer' | 'pocket';

export default function Inventory() {
  const c = useColors();
  const { data } = useStore();
  const fridge = data.fridges[0];
  const [q, setQ] = useState('');
  const [sort, setSort] = useState<Sort>('expiry');
  const [where, setWhere] = useState<Where>('all');

  const list = useMemo(() => {
    const t = q.trim();
    const rank = (d?: number) => (d === undefined ? 99999 : d);
    return data.lots
      .filter((l) => {
        const z = zoneOf(fridge, l.zoneId);
        if (where === 'pocket' && z?.kind !== 'pocket') return false;
        if ((where === 'fridge' || where === 'freezer') && (z?.compartment !== where || z?.kind === 'pocket')) return false;
        return !t || l.name.includes(t) || (l.productName ?? '').includes(t) || (l.memo ?? '').includes(t);
      })
      .sort((a, b) => {
        if (sort === 'name') return a.name.localeCompare(b.name, 'ko');
        if (sort === 'qty') return a.qty - b.qty;
        if (sort === 'place') return (zoneOf(fridge, a.zoneId)?.name ?? '').localeCompare(zoneOf(fridge, b.zoneId)?.name ?? '', 'ko');
        return rank(expiryOf(a, 0).days) - rank(expiryOf(b, 0).days);
      });
  }, [data.lots, q, sort, where, fridge]);

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <TopBar left={<IconBtn icon={ChevronLeft} label="뒤로" onPress={() => router.back()} />} title="전체 재고" right={<IconBtn icon={Plus} label="재료 넣기" color={c.accent} onPress={() => router.push('/add')} />} />
      <Screen>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 46, borderRadius: 12, backgroundColor: c.surface, paddingHorizontal: 12 }}>
          <Search size={18} color={c.muted} strokeWidth={1.75} />
          <TextInput accessibilityLabel="재료 검색" value={q} onChangeText={setQ} placeholder="재료 이름 검색" placeholderTextColor={c.muted} style={{ flex: 1, minWidth: 0, fontSize: 15, fontFamily: font.regular, color: c.ink, outlineStyle: 'none' } as never} />
        </View>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {([['all', '전체'], ['fridge', '냉장실'], ['freezer', '냉동실'], ['pocket', '문 포켓']] as const).map(([k, l]) => <Chip key={k} label={l} grow selected={where === k} onPress={() => setWhere(k)} />)}
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {([['expiry', '기한순'], ['name', '이름순'], ['place', '위치순'], ['qty', '적은 순']] as const).map(([k, l]) => <Chip key={k} label={l} grow selected={sort === k} onPress={() => setSort(k)} />)}
          </View>
        </View>
        {list.length === 0 ? (
          <Txt size={14} muted style={{ paddingVertical: 16 }}>{data.lots.length ? '찾는 재료가 없어요' : '냉장고가 비어 있어요'}</Txt>
        ) : (
          <View>
            {list.map((l, i) => {
              const z = zoneOf(fridge, l.zoneId);
              return <LotRow key={l.id} lot={l} soonDays={data.settings.soonDays} stickers={data.stickers} sub={z ? zoneLabel(z) : '위치 없음'} last={i === list.length - 1} onPress={() => router.push({ pathname: '/lot', params: { id: l.id } })} />;
            })}
          </View>
        )}
      </Screen>
    </View>
  );
}
