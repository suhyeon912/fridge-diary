// 재료 입력 화면 공용: 보관 칸 고르기 · 없을 수도 있는 날짜 · 수량
import { Minus, Plus } from 'lucide-react-native';
import { Pressable, TextInput, View } from 'react-native';

import { addDays, todayKey } from '@/lib/format';
import { KITCHEN_ZONES } from '@/lib/inventory';
import { font } from '@/lib/theme';
import type { Fridge } from '@/lib/types';
import { DateField } from '@/ui/datepicker';

import { Chip, Label, Row, TextBtn, Txt, useColors } from './kit';

/** allowCooker: 밥솥에 둘 수 있는 재료일 때만 밥솥 칸을 보여요 */
export function ZonePicker({ fridge, value, onChange, allowCooker }: { fridge: Fridge; value: string; onChange: (id: string) => void; allowCooker?: boolean }) {
  const groups: [string, (z: Fridge['zones'][number]) => boolean][] = [
    ['냉장실', (z) => z.compartment === 'fridge' && z.kind !== 'pocket'],
    ['냉장실 문', (z) => z.compartment === 'fridge' && z.kind === 'pocket'],
    ['냉동실', (z) => z.compartment === 'freezer'],
    ['주방', (z) => z.compartment === 'pantry' || (z.compartment === 'cooker' && (!!allowCooker || value === z.id))],
  ];
  return (
    <View style={{ gap: 10 }}>
      <Label>보관 칸</Label>
      {groups.map(([title, f]) => (
        <View key={title} style={{ gap: 6 }}>
          <Txt size={12} muted>{title}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {[...fridge.zones, ...KITCHEN_ZONES].filter(f).sort((a, b) => b.level - a.level).map((z) => <Chip key={z.id} label={z.name} selected={value === z.id} onPress={() => onChange(z.id)} />)}
          </View>
        </View>
      ))}
    </View>
  );
}

/** 날짜가 없으면 '미설정' — 임의 날짜를 만들지 않아요 */
export function OptionalDate({ label, value, onChange, suggest = 0, last }: { label: string; value?: string; onChange: (v?: string) => void; suggest?: number; last?: boolean }) {
  const c = useColors();
  if (!value) return <Row label={label} value="미설정" onPress={() => onChange(addDays(todayKey(), suggest))} last={last} />;
  return (
    <View style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <DateField label={label} value={value} onChange={onChange} last />
      <View style={{ alignItems: 'flex-end', paddingHorizontal: 6, marginTop: -6 }}>
        <TextBtn label="미설정으로" color={c.muted} onPress={() => onChange(undefined)} />
      </View>
    </View>
  );
}

export function QtyField({ qty, unit, onQty, units, onUnit }: { qty: string; unit: string; onQty: (v: string) => void; units: string[]; onUnit: (u: string) => void }) {
  const c = useColors();
  const n = Number(qty) || 0;
  const step = ['g', 'ml'].includes(unit) ? 50 : 1;
  const set = (v: number) => onQty(String(Math.max(0, +v.toFixed(2))));
  const btn = (Icon: typeof Plus, label: string, on: () => void) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={on} style={({ pressed }) => ({ width: 48, height: 48, borderRadius: 24, backgroundColor: c.surface, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}>
      <Icon size={20} color={c.ink} strokeWidth={2} />
    </Pressable>
  );
  return (
    <View style={{ gap: 10 }}>
      <Label>수량</Label>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
        {btn(Minus, '줄이기', () => set(n - step))}
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'baseline', justifyContent: 'center', gap: 4, borderBottomWidth: 2, borderBottomColor: c.accent, paddingBottom: 4 }}>
          <TextInput
            accessibilityLabel="수량"
            value={qty}
            onChangeText={(t) => onQty(t.replace(/[^0-9.]/g, ''))}
            keyboardType="decimal-pad"
            inputMode="decimal"
            style={{ minWidth: 60, maxWidth: 160, textAlign: 'center', fontSize: 30, fontFamily: font.bold, color: c.ink, paddingVertical: 2, outlineStyle: 'none' } as never}
          />
          <Txt size={18} weight="bold">{unit}</Txt>
        </View>
        {btn(Plus, '늘리기', () => set(n + step))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {units.map((u) => <Chip key={u} label={u} selected={unit === u} onPress={() => onUnit(u)} />)}
      </View>
    </View>
  );
}
