// 처음 실행: 나의 냉장고 만들기 (기본 템플릿으로 바로 시작)
import { Redirect, router } from 'expo-router';
import { Check, Refrigerator } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useStore } from '@/lib/store';
import { cloudEnabled, useSession } from '@/lib/sync';
import { kitsch } from '@/lib/theme';
import { BottomBar, Button, Field, Label, Row, Screen, TextBtn, Toggle, Txt, useColors, FORM_MAX } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';

export default function Welcome() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const session = useSession();
  const { data, syncing, setupFridge } = useStore();
  const [name, setName] = useState('우리집 냉장고');
  const [color, setColor] = useState(kitsch.fridgeColors[0]);
  const [samples, setSamples] = useState(true);
  if (session && !syncing && data.settings.onboarded) return <Redirect href="/" />;

  const start = () => {
    setupFridge({ name: name.trim() || '우리집 냉장고', color, samples });
    router.replace('/');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: insets.top + 12 }}>
      <Screen max={FORM_MAX}>
        <View style={{ gap: 14, paddingTop: 16 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Refrigerator size={28} color={c.onAccent} strokeWidth={1.75} />
            </View>
            {['st-egg', 'st-carrot', 'st-milk'].map((id) => <StickerImage key={id} id={id} size={40} />)}
          </View>
          <Txt size={28} weight="bold" style={{ lineHeight: 36, letterSpacing: -0.5 }}>{'나의 냉장고\n만들기'}</Txt>
        </View>
        <Field label="냉장고 이름" value={name} maxLength={16} onChangeText={setName} />
        <View style={{ gap: 10 }}>
          <Label>색</Label>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {kitsch.fridgeColors.map((col) => {
              const on = col === color;
              return (
                <Pressable key={col} accessibilityRole="button" accessibilityLabel={`냉장고 색 ${col}`} accessibilityState={{ selected: on }} onPress={() => setColor(col)} style={{ flex: 1, aspectRatio: 1, maxWidth: 56, borderRadius: 999, backgroundColor: col, borderWidth: on ? 3 : 1, borderColor: on ? c.accent : c.line, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <Check size={18} color={c.ink} strokeWidth={2.4} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
        <View style={{ backgroundColor: c.surface, borderRadius: 14 }}>
          <Row label="일반형 2도어 (위 냉동실)" right={<Check size={18} color={c.accent} strokeWidth={2.2} />} />
          <Row label="예시 재료 넣어 보기" last right={<Toggle label="예시 재료 넣어 보기" value={samples} onChange={setSamples} />} />
        </View>
      </Screen>
      <BottomBar max={FORM_MAX}>
        <Button label="이대로 시작" onPress={start} />
        {cloudEnabled ? (
          <View style={{ alignItems: 'center' }}>
            <TextBtn label="로그인해서 이어 쓰기" color={c.muted} onPress={() => router.push('/login')} />
          </View>
        ) : null}
      </BottomBar>
    </View>
  );
}
