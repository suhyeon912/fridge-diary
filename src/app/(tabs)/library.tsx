// 보관함 탭: 스티커북 · 재고 목록 · 냉장고 설정 · 화면 모드 · 계정
import { router } from 'expo-router';
import { Check, Cloud, CloudOff, Heart, List, LogOut, Moon, Sticker as StickerIcon, Trash2, X } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { CATALOG, DEFAULT_SEASONINGS } from '@/lib/catalog';
import { minutesLabel, recipeById } from '@/recipes/provider';
import { useStore } from '@/lib/store';
import { cloudEnabled, signOut, useSession } from '@/lib/sync';
import { kitsch } from '@/lib/theme';
import type { Settings } from '@/lib/types';
import { Card, Field, Group, Label, Row, Screen, Segmented, Txt, useColors, useTopPad } from '@/ui/kit';
import { StickerImage } from '@/ui/lot';
import { useToast } from '@/ui/parts';

export default function Library() {
  const c = useColors();
  const topPad = useTopPad();
  const toast = useToast();
  const { data, setSettings, updateFridge, clearSamples, restoreLot } = useStore();
  const session = useSession();
  const s = data.settings;
  const fridge = data.fridges[0];
  const samples = data.lots.filter((l) => l.sample);
  const [seasoning, setSeasoning] = useState('');
  const saved = data.saved.map((x) => recipeById(x.id)).filter((r): r is NonNullable<typeof r> => Boolean(r));
  const cooked = data.logs.filter((l) => l.reason === 'cooked');

  return (
    <View style={{ flex: 1, backgroundColor: c.bg, paddingTop: topPad }}>
      <View style={{ height: 52, justifyContent: 'center', paddingHorizontal: 20, width: '100%', maxWidth: 640, alignSelf: 'center' }}>
        <Txt size={20} weight="bold">보관함</Txt>
      </View>
      <Screen>
        <Card soft={Boolean(session)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          {session ? <Cloud size={24} color={c.accent} strokeWidth={1.75} /> : <CloudOff size={24} color={c.muted} strokeWidth={1.75} />}
          <View style={{ flex: 1, minWidth: 0 }}>
            <Txt size={15} weight="semibold">{session ? '동기화됨' : '이 기기에만 저장'}</Txt>
            {session?.user.email ? <Txt size={12} muted lines={1}>{session.user.email}</Txt> : null}
          </View>
        </Card>

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
            <StickerIcon size={16} color={c.muted} strokeWidth={1.75} />
            <Txt size={13} weight="medium" muted>스티커북</Txt>
            <View style={{ flex: 1 }} />
            <Txt size={12} muted num>{CATALOG.length + data.stickers.length}개</Txt>
          </View>
          <View style={{ backgroundColor: c.surface, borderRadius: 14, padding: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 4 }}>
            {CATALOG.map((i) => (
              <View key={i.id} style={{ width: '12.5%', minWidth: 44, alignItems: 'center' }}>
                <StickerImage id={i.stickerId} size={40} />
              </View>
            ))}
          </View>
        </View>

        {saved.length ? (
          <Group title="저장한 레시피">
            {saved.map((r, i) => <Row key={r.id} icon={Heart} label={r.title} value={minutesLabel(r)} last={i === saved.length - 1} onPress={() => router.push({ pathname: '/recipe', params: { id: r.id } })} />)}
          </Group>
        ) : null}

        <Group title="재고">
          <Row icon={List} label="전체 재고 목록" value={`${data.lots.length}개`} onPress={() => router.push('/inventory')} last={!samples.length && !cooked.length} />
          {cooked.length ? <Row label="요리로 쓴 기록" value={`${cooked.length}건`} last={!samples.length} /> : null}
          {samples.length ? (
            <Row
              icon={Trash2}
              label="예시 재료 지우기"
              value={`${samples.length}개`}
              danger
              last
              onPress={() => {
                clearSamples();
                toast('예시 재료를 지웠어요', () => samples.forEach(restoreLot));
              }}
            />
          ) : null}
        </Group>

        {fridge ? (
          <View style={{ gap: 10 }}>
            <Label>냉장고</Label>
            <Field value={fridge.name} maxLength={16} onChangeText={(t) => updateFridge(fridge.id, { name: t })} placeholder="냉장고 이름" />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {kitsch.fridgeColors.map((col) => {
                const on = fridge.bodyColor === col;
                return (
                  <Pressable key={col} accessibilityRole="button" accessibilityLabel={`냉장고 색 ${col}`} accessibilityState={{ selected: on }} onPress={() => updateFridge(fridge.id, { bodyColor: col })} style={{ flex: 1, aspectRatio: 1, maxWidth: 52, borderRadius: 999, backgroundColor: col, borderWidth: on ? 3 : 1, borderColor: on ? c.accent : c.line, alignItems: 'center', justifyContent: 'center' }}>
                    {on ? <Check size={18} color={c.ink} strokeWidth={2.4} /> : null}
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Label>기본 양념</Label>
            <View style={{ flex: 1 }} />
            <Pressable onPress={() => setSettings({ seasonings: DEFAULT_SEASONINGS })} hitSlop={8}>
              <Txt size={12} muted>처음대로</Txt>
            </Pressable>
          </View>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {s.seasonings.map((x) => (
              <Pressable key={x} accessibilityRole="button" accessibilityLabel={`${x} 빼기`} onPress={() => setSettings({ seasonings: s.seasonings.filter((y) => y !== x) })} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 34, paddingHorizontal: 12, borderRadius: 17, borderWidth: 1, borderColor: c.line }}>
                <Txt size={13}>{x}</Txt>
                <X size={12} color={c.muted} strokeWidth={2} />
              </Pressable>
            ))}
          </View>
          <Field value={seasoning} onChangeText={setSeasoning} placeholder="양념 추가" returnKeyType="done" onSubmitEditing={() => { const v = seasoning.trim(); if (v && !s.seasonings.includes(v)) setSettings({ seasonings: [...s.seasonings, v] }); setSeasoning(''); }} />
        </View>

        <View style={{ gap: 8 }}>
          <Label>임박 기준</Label>
          <Segmented<string>
            value={String(s.soonDays)}
            onChange={(v) => setSettings({ soonDays: Number(v) })}
            options={[
              { value: '1', label: '1일' },
              { value: '3', label: '3일' },
              { value: '5', label: '5일' },
              { value: '7', label: '7일' },
            ]}
          />
        </View>

        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
            <Moon size={16} color={c.muted} strokeWidth={1.75} />
            <Txt size={13} weight="medium" muted>화면 모드</Txt>
          </View>
          <Segmented<Settings['theme']>
            value={s.theme}
            onChange={(v) => setSettings({ theme: v })}
            options={[
              { value: 'system', label: '시스템' },
              { value: 'light', label: '밝게' },
              { value: 'dark', label: '어둡게' },
            ]}
          />
        </View>

        {cloudEnabled ? (
          <Group title="계정">
            {session ? (
              <Row icon={LogOut} label="로그아웃" danger last onPress={async () => { await signOut(); toast('로그아웃했어요'); }} />
            ) : (
              <Row icon={Cloud} label="로그인하고 동기화" last onPress={() => router.push('/login')} />
            )}
          </Group>
        ) : null}
      </Screen>
    </View>
  );
}
