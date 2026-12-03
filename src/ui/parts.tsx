import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Txt, useColors, useWide } from './kit';

/* ---------- + 버튼 ---------- */

/** 오른쪽 아래 + 버튼 (PC 레이아웃에서는 왼쪽 메뉴의 버튼을 써서 숨겨요) */
export function Fab({ href = '/add', params, label = '재료 넣기' }: { href?: '/add'; params?: Record<string, string>; label?: string }) {
  const c = useColors();
  const wide = useWide();
  if (wide) return null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={() => router.push({ pathname: href, params: params ?? {} })}
      style={({ pressed }) => ({
        position: 'absolute',
        right: 16,
        bottom: 16,
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: c.accent,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.85 : 1,
        shadowColor: '#000',
        shadowOpacity: 0.18,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 4 },
        elevation: 6,
      })}>
      <Plus size={26} color={c.onAccent} strokeWidth={2.2} />
    </Pressable>
  );
}

/* ---------- 되돌리기 알림 ---------- */

type ToastFn = (msg: string, undo?: () => void) => void;
const ToastCtx = createContext<ToastFn>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: ReactNode }) {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const [t, setT] = useState<{ msg: string; undo?: () => void } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback<ToastFn>((msg, undo) => {
    setT({ msg, undo });
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setT(null), undo ? 5000 : 1800);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {t ? (
        <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: insets.bottom + 96, alignItems: 'center' }}>
          <View accessibilityLiveRegion="polite" style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.ink, borderRadius: 12, paddingLeft: 16, paddingRight: t.undo ? 6 : 16, minHeight: 44, maxWidth: '92%' }}>
            <Txt size={14} color={c.bg}>{t.msg}</Txt>
            {t.undo ? (
              <Pressable accessibilityRole="button" onPress={() => { t.undo?.(); setT(null); }} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}>
                <Txt size={14} weight="bold" color={c.accentOnInk}>되돌리기</Txt>
              </Pressable>
            ) : null}
          </View>
        </View>
      ) : null}
    </ToastCtx.Provider>
  );
}
