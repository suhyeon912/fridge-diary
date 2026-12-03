import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useRef, useState, type ComponentRef } from 'react';
import { Pressable, View } from 'react-native';

import { dayLabel, daysIn, monthLabel, monthOf, pad, parseKey, shiftMonth, todayKey, toKey } from '@/lib/format';

import { Chip, IconBtn, Txt, useColors, useEnsureVisible } from './kit';

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

/** 날짜 줄을 누르면 그 아래에 달력이 펼쳐져요 (바텀시트 없음). */
export function DateField({ value, onChange, last, label = '날짜' }: { value: string; onChange: (k: string) => void; last?: boolean; label?: string }) {
  const c = useColors();
  const [open, setOpen] = useState(false);
  const [ym, setYm] = useState(monthOf(value));
  const today = todayKey();
  const ensureVisible = useEnsureVisible();
  const boxRef = useRef<ComponentRef<typeof View>>(null);
  const justOpened = useRef(false);

  const toggle = () => {
    setYm(monthOf(value));
    justOpened.current = !open;
    setOpen(!open);
  };
  const pick = (k: string) => {
    onChange(k);
    setOpen(false);
  };
  const yesterday = (() => {
    const d = parseKey(today);
    d.setDate(d.getDate() - 1);
    return toKey(d);
  })();

  const first = parseKey(`${ym}-01`).getDay();
  const n = daysIn(ym);
  const cells: (number | null)[] = [...Array(first).fill(null), ...Array.from({ length: n }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  return (
    <View
      ref={boxRef}
      onLayout={() => {
        // 달력이 펼쳐지면 날짜 줄부터 달력 끝까지 화면 안에 들어오게 스크롤해요.
        if (justOpened.current) {
          justOpened.current = false;
          ensureVisible(boxRef.current);
        }
      }}
      style={{ borderBottomWidth: last ? 0 : 1, borderBottomColor: c.line }}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={toggle} style={{ minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <Txt size={15} style={{ flex: 1 }}>{label}</Txt>
        <Txt size={15} num color={open ? c.accent : c.ink} weight={open ? 'semibold' : 'regular'}>{dayLabel(value)}</Txt>
        <CalendarDays size={18} color={open ? c.accent : c.muted} strokeWidth={1.75} />
      </Pressable>
      {open ? (
        <View style={{ paddingHorizontal: 10, paddingBottom: 12, gap: 8 }}>
          <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 4 }}>
            <Chip label="오늘" selected={value === today} onPress={() => pick(today)} />
            <Chip label="어제" selected={value === yesterday} onPress={() => pick(yesterday)} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <IconBtn icon={ChevronLeft} label="이전 달" size={18} color={c.muted} onPress={() => setYm(shiftMonth(ym, -1))} />
            <Txt size={15} weight="semibold" center num style={{ flex: 1 }}>{monthLabel(ym)}</Txt>
            <IconBtn icon={ChevronRight} label="다음 달" size={18} color={c.muted} onPress={() => setYm(shiftMonth(ym, 1))} />
          </View>
          <View style={{ flexDirection: 'row' }}>
            {WEEK.map((w, i) => (
              <Txt key={w} size={12} center color={i === 0 ? c.danger : i === 6 ? c.accent : c.muted} style={{ flex: 1 }}>{w}</Txt>
            ))}
          </View>
          {Array.from({ length: cells.length / 7 }, (_, r) => (
            <View key={r} style={{ flexDirection: 'row' }}>
              {cells.slice(r * 7, r * 7 + 7).map((d, i) => {
                if (!d) return <View key={i} style={{ flex: 1, height: 40 }} />;
                const k = `${ym}-${pad(d)}`;
                const sel = k === value;
                const isToday = k === today;
                return (
                  <Pressable key={i} accessibilityRole="button" accessibilityLabel={dayLabel(k)} accessibilityState={{ selected: sel }} onPress={() => pick(k)} style={{ flex: 1, height: 40, alignItems: 'center', justifyContent: 'center' }}>
                    <View style={{ width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: sel ? c.accent : 'transparent', borderWidth: isToday && !sel ? 1 : 0, borderColor: c.accent }}>
                      <Txt size={14} num weight={sel || isToday ? 'semibold' : 'regular'} color={sel ? c.onAccent : k > today ? c.muted : i === 0 ? c.danger : c.ink}>{d}</Txt>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}
