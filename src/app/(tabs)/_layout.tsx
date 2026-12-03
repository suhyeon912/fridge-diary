import Constants from 'expo-constants';
import { router } from 'expo-router';
import { TabList, TabSlot, TabTrigger, Tabs, type TabListProps, type TabTriggerSlotProps } from 'expo-router/ui';
import { BookHeart, ChefHat, Plus, Refrigerator, ShoppingBasket, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt, useBottomPad, useColors, useWide } from '@/ui/kit';

// 탭 목록: 앱마다 바꿔요 (이름 = src/app/(tabs) 안의 파일 이름)
const TABS: { name: string; href: '/' | '/recipes' | '/shopping' | '/library'; label: string; icon: LucideIcon }[] = [
  { name: 'index', href: '/', label: '냉장고', icon: Refrigerator },
  { name: 'recipes', href: '/recipes', label: '레시피', icon: ChefHat },
  { name: 'shopping', href: '/shopping', label: '장보기', icon: ShoppingBasket },
  { name: 'library', href: '/library', label: '보관함', icon: BookHeart },
];
const APP_NAME = Constants.expoConfig?.name ?? ''; // PC 왼쪽 메뉴 맨 위 (app.json 의 name)
const NEW_LABEL = '재료 넣기'; // PC 왼쪽 메뉴의 + 버튼

export default function TabLayout() {
  const wide = useWide();
  const c = useColors();
  return (
    <Tabs style={{ flex: 1, flexDirection: wide ? 'row-reverse' : 'column', backgroundColor: c.bg }}>
      <TabSlot style={{ flex: 1 }} />
      <TabList asChild>
        <Bar wide={wide}>
          {TABS.map((t) => (
            <TabTrigger key={t.name} name={t.name} href={t.href} asChild>
              <TabButton icon={t.icon} label={t.label} wide={wide} />
            </TabTrigger>
          ))}
        </Bar>
      </TabList>
    </Tabs>
  );
}

function Bar({ wide, children, ...props }: TabListProps & { wide: boolean }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  if (wide) {
    return (
      <View {...props} style={{ width: 220, borderRightWidth: 1, borderRightColor: c.line, paddingTop: insets.top + 24, paddingHorizontal: 16, gap: 4, backgroundColor: c.bg }}>
        <Txt size={20} weight="bold" style={{ paddingHorizontal: 14, paddingBottom: 16 }}>{APP_NAME}</Txt>
        {children}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/add')}
          style={({ pressed }) => ({ marginTop: 16, height: 44, borderRadius: 10, backgroundColor: c.accent, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, opacity: pressed ? 0.85 : 1 })}>
          <Plus size={18} color={c.onAccent} strokeWidth={2.2} />
          <Txt size={14} weight="semibold" color={c.onAccent}>{NEW_LABEL}</Txt>
        </Pressable>
      </View>
    );
  }
  return <NarrowBar {...props}>{children}</NarrowBar>;
}

function NarrowBar({ children, ...props }: TabListProps) {
  const c = useColors();
  const bottom = useBottomPad();
  return (
    <View {...props} style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: c.line, backgroundColor: c.bg, paddingTop: 2, paddingBottom: bottom, height: 54 + bottom }}>
      {children}
    </View>
  );
}

function TabButton({ icon: Icon, label, wide, isFocused, ...rest }: TabTriggerSlotProps & { icon: LucideIcon; label: string; wide: boolean }) {
  const props = rest as object;
  const c = useColors();
  const color = isFocused ? c.accent : c.muted;
  if (wide) {
    return (
      <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={{ height: 44, borderRadius: 10, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: isFocused ? c.accentSoft : 'transparent' }}>
        <Icon size={20} color={isFocused ? c.accent : c.ink} strokeWidth={1.75} />
        <Txt size={15} weight={isFocused ? 'semibold' : 'medium'} color={isFocused ? c.accent : c.ink}>{label}</Txt>
      </Pressable>
    );
  }
  return (
    <Pressable {...props} accessibilityRole="tab" accessibilityState={{ selected: isFocused }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2, paddingTop: 4 }}>
      <Icon size={24} color={color} strokeWidth={1.75} />
      <Txt size={11} weight={isFocused ? 'semibold' : 'medium'} color={color} style={{ lineHeight: 14 }}>{label}</Txt>
    </Pressable>
  );
}
