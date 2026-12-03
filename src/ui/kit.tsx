import { ChevronRight, type LucideIcon } from 'lucide-react-native';
import { createContext, useCallback, useContext, useRef, type ComponentRef, type ReactNode } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useColorScheme,
  useWindowDimensions,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/lib/store';
import { font, palette, radius, WIDE, type Colors } from '@/lib/theme';

/* ---------- 색 ---------- */

export function useColors(): Colors & { dark: boolean } {
  const system = useColorScheme();
  const { data } = useStore();
  const mode = data.settings.theme === 'system' ? system ?? 'light' : data.settings.theme;
  return { ...palette[mode === 'dark' ? 'dark' : 'light'], dark: mode === 'dark' };
}

export const useWide = () => useWindowDimensions().width >= WIDE;
/** 하단 여백: 사파리 브라우저처럼 안전영역이 0인 웹에서도 최소 여백 확보 */
export const useBottomPad = (min = 0) => {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, Platform.OS === 'web' ? Math.max(min, 12) : min);
};
/** 상단 안전영역 + 넓은 화면(PC)일 때 추가 여백 */
export const useTopPad = () => {
  const insets = useSafeAreaInsets();
  return insets.top + (useWide() ? 16 : 0);
};

/* ---------- 글자 ---------- */

type Weight = 'regular' | 'medium' | 'semibold' | 'bold';
type TxtProps = {
  children?: ReactNode;
  size?: number;
  weight?: Weight;
  color?: string;
  muted?: boolean;
  num?: boolean;
  center?: boolean;
  lines?: number;
  style?: StyleProp<TextStyle>;
};
export function Txt({ children, size = 15, weight = 'regular', color, muted, num, center, lines, style }: TxtProps) {
  const c = useColors();
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontFamily: font[weight],
          fontSize: size,
          lineHeight: Math.round(size * 1.42),
          color: color ?? (muted ? c.muted : c.ink),
          textAlign: center ? 'center' : undefined,
          fontVariant: num ? ['tabular-nums'] : undefined,
        },
        style,
      ]}>
      {children}
    </Text>
  );
}

/* ---------- 화면 틀 ---------- */

/** 탭 화면이나 전체 화면 페이지의 본문. 폭이 넓어도 가운데 정렬, 가로 스크롤 없음 */
/** 화면 안의 부품이 '나를 다 보이게 스크롤해 줘'를 부탁할 때 쓰는 통로 */
type ViewRef = ComponentRef<typeof View>;
const ScrollCtx = createContext<(target: ViewRef | null) => void>(() => {});
export const useEnsureVisible = () => useContext(ScrollCtx);

/** 탭 화면이나 전체 화면 페이지의 본문. 폭이 넓어도 가운데 정렬, 가로 스크롤 없음 */
export function Screen({ children, scroll = true, max = 640, pad = 20, bottom = 24 }: { children: ReactNode; scroll?: boolean; max?: number; pad?: number; bottom?: number }) {
  const c = useColors();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const innerRef = useRef<ComponentRef<typeof View>>(null);
  const offset = useRef(0);
  const height = useRef(0);

  const ensureVisible = useCallback((target: ViewRef | null) => {
    if (!target) return;
    if (Platform.OS === 'web') {
      (target as unknown as HTMLElement).scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    const inner = innerRef.current;
    if (!inner) return;
    target.measureLayout(inner, (_x: number, y: number, _w: number, h: number) => {
      const margin = 16;
      if (y + h + margin > offset.current + height.current) {
        scrollRef.current?.scrollTo({ y: Math.max(0, Math.min(y - margin, y + h + margin - height.current)), animated: true });
      } else if (y < offset.current) {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - margin), animated: true });
      }
    });
  }, []);

  const inner = (
    <View ref={innerRef} style={{ width: '100%', maxWidth: max, alignSelf: 'center', paddingHorizontal: pad, paddingBottom: bottom, gap: 16 }}>
      {children}
    </View>
  );
  if (!scroll) return <View style={{ flex: 1, backgroundColor: c.bg }}>{inner}</View>;
  return (
    <ScrollCtx.Provider value={ensureVisible}>
      {/* 키보드가 올라오면 내용만 스크롤되고, 저장 버튼(BottomBar)은 화면 아래에 그대로 둬요. */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1, backgroundColor: c.bg }}
        contentContainerStyle={{ flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
        scrollEventThrottle={32}
        onScroll={(e) => (offset.current = e.nativeEvent.contentOffset.y)}
        onLayout={(e) => (height.current = e.nativeEvent.layout.height)}>
        {inner}
      </ScrollView>
    </ScrollCtx.Provider>
  );
}

/** 위쪽 안전 영역 + 제목 줄 */
export function TopBar({ left, title, right, big, max = 640 }: { left?: ReactNode; title?: string; right?: ReactNode; big?: boolean; max?: number }) {
  const c = useColors();
  const top = useTopPad();
  return (
    <View style={{ paddingTop: top, backgroundColor: c.bg }}>
      <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, width: '100%', maxWidth: big ? undefined : max, alignSelf: 'center' }}>
        <View style={{ minWidth: 88, alignItems: 'flex-start' }}>{left}</View>
        <View style={{ flex: 1, alignItems: 'center' }}>{title ? <Txt size={17} weight="semibold" lines={1}>{title}</Txt> : null}</View>
        <View style={{ minWidth: 88, alignItems: 'flex-end' }}>{right}</View>
      </View>
    </View>
  );
}

/* ---------- 버튼 ---------- */

export function IconBtn({ icon: Icon, label, onPress, color, size = 22 }: { icon: LucideIcon; label: string; onPress?: () => void; color?: string; size?: number }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={6} style={({ pressed }) => [s.iconBtn, pressed && { opacity: 0.5 }]}>
      <Icon size={size} color={color ?? c.ink} strokeWidth={1.75} />
    </Pressable>
  );
}

export function TextBtn({ label, onPress, color, weight = 'regular' }: { label: string; onPress?: () => void; color?: string; weight?: Weight }) {
  const c = useColors();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} hitSlop={6} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }, pressed && { opacity: 0.5 }]}>
      <Txt size={16} weight={weight} color={color ?? c.accent}>{label}</Txt>
    </Pressable>
  );
}

export function Button({ label, onPress, kind = 'primary', disabled, icon: Icon, style }: { label: string; onPress?: () => void; kind?: 'primary' | 'ghost' | 'danger'; disabled?: boolean; icon?: LucideIcon; style?: StyleProp<ViewStyle> }) {
  const c = useColors();
  const bg = kind === 'primary' ? c.accent : c.surface;
  const fg = kind === 'primary' ? c.onAccent : kind === 'danger' ? c.danger : c.ink;
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [s.btn, { backgroundColor: bg, opacity: disabled ? 0.4 : pressed ? 0.85 : 1 }, style]}>
      {Icon ? <Icon size={20} color={fg} strokeWidth={1.75} /> : null}
      <Txt size={17} weight="semibold" color={fg}>{label}</Txt>
    </Pressable>
  );
}

/** 하단 고정 버튼 자리 (홈 인디케이터만큼 띄움) */
/** 폰 화면처럼 쓰는 페이지(처음 실행, 입력 화면)의 최대 폭. PC에서도 이 폭을 넘지 않아요. */
export const FORM_MAX = 480;

export function BottomBar({ children, max = 640 }: { children: ReactNode; max?: number }) {
  const c = useColors();
  const bottom = useBottomPad(Platform.OS === 'web' ? 24 : 16);
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: bottom, backgroundColor: c.bg }}>
      <View style={{ width: '100%', maxWidth: max - 40, alignSelf: 'center', gap: 6 }}>{children}</View>
    </View>
  );
}

/* ---------- 작은 부품 ---------- */

export function Dot({ color, size = 10 }: { color: string; size?: number }) {
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color }} />;
}

/** 선택 상태: 연한 accent 바탕 + accent 테두리·글자 */
export function Chip({ label, selected, onPress, dot, style, grow }: { label: string; selected?: boolean; onPress?: () => void; dot?: string; style?: StyleProp<ViewStyle>; grow?: boolean }) {
  const c = useColors();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        s.chip,
        grow && { flex: 1 },
        { backgroundColor: selected ? c.accentSoft : c.bg, borderColor: selected ? c.accent : c.line, opacity: pressed ? 0.7 : 1 },
        style,
      ]}>
      {dot ? <Dot color={dot} size={9} /> : null}
      <Txt size={14} weight={selected ? 'semibold' : 'medium'} color={selected ? c.accent : c.ink} lines={1}>{label}</Txt>
    </Pressable>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void }) {
  const c = useColors();
  return (
    <View style={[s.seg, { backgroundColor: c.surface }]}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} style={[s.segItem, on && { backgroundColor: c.accentSoft }]}>
            <Txt size={14} weight={on ? 'semibold' : 'regular'} color={on ? c.accent : c.muted}>{o.label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Card({ children, style, soft }: { children: ReactNode; style?: StyleProp<ViewStyle>; soft?: boolean }) {
  const c = useColors();
  return <View style={[{ backgroundColor: soft ? c.accentSoft : c.surface, borderRadius: radius.md, padding: 16 }, style]}>{children}</View>;
}

/** 묶음 목록 (설정 화면 스타일) */
export function Group({ children, title }: { children: ReactNode; title?: string }) {
  const c = useColors();
  return (
    <View style={{ gap: 8 }}>
      {title ? <Txt size={13} weight="medium" muted style={{ paddingLeft: 4 }}>{title}</Txt> : null}
      <View style={{ backgroundColor: c.surface, borderRadius: radius.md, overflow: 'hidden' }}>{children}</View>
    </View>
  );
}

export function Row({ label, value, onPress, icon: Icon, last, right, danger }: { label: string; value?: string; onPress?: () => void; icon?: LucideIcon; last?: boolean; right?: ReactNode; danger?: boolean }) {
  const c = useColors();
  const body = (
    <View style={[s.row, !last && { borderBottomWidth: 1, borderBottomColor: c.line }]}>
      {Icon ? <Icon size={20} color={c.muted} strokeWidth={1.75} /> : null}
      <Txt size={15} color={danger ? c.danger : undefined} style={{ flex: 1 }} lines={1}>{label}</Txt>
      {value ? <Txt size={14} muted num lines={1} style={{ maxWidth: '55%' }}>{value}</Txt> : null}
      {right}
      {onPress && !right ? <ChevronRight size={16} color={c.muted} strokeWidth={1.75} /> : null}
    </View>
  );
  return onPress ? (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => pressed && { opacity: 0.6 }}>
      {body}
    </Pressable>
  ) : (
    body
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (v: boolean) => void; label: string }) {
  const c = useColors();
  return <Switch accessibilityLabel={label} value={value} onValueChange={onChange} trackColor={{ true: c.accent, false: c.line }} thumbColor="#FFFFFF" />;
}

export function Field(props: TextInputProps & { label?: string }) {
  const c = useColors();
  const { label, style, ...rest } = props;
  return (
    <View style={{ gap: 6 }}>
      {label ? <Txt size={13} weight="medium" muted>{label}</Txt> : null}
      <TextInput
        placeholderTextColor={c.muted}
        {...rest}
        style={[{ minHeight: 50, borderRadius: 12, borderWidth: 1, borderColor: c.line, backgroundColor: c.bg, paddingHorizontal: 14, fontSize: 16, fontFamily: font.regular, color: c.ink }, style]}
      />
    </View>
  );
}

export function Label({ children }: { children: ReactNode }) {
  return <Txt size={13} weight="medium" muted>{children}</Txt>;
}

/** 예산 막대 */
export function Meter({ pct, marker, over }: { pct: number; marker?: number; over?: boolean }) {
  const c = useColors();
  return (
    <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: Math.round(pct) }} style={{ height: 10, borderRadius: 5, backgroundColor: c.accentSoft }}>
      <View style={{ width: `${Math.min(100, pct)}%`, height: '100%', borderRadius: 5, backgroundColor: over ? c.danger : c.accent }} />
      {marker !== undefined ? <View style={{ position: 'absolute', left: `${marker}%`, top: -3, bottom: -3, width: 2, borderRadius: 1, backgroundColor: c.ink }} /> : null}
    </View>
  );
}

const s = StyleSheet.create({
  iconBtn: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  btn: { height: 54, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 8 },
  chip: { minHeight: 38, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  seg: { flexDirection: 'row', padding: 3, borderRadius: radius.pill },
  segItem: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  row: { minHeight: 50, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
});
