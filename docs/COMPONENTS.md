# 컴포넌트와 화면 패턴

공통 컴포넌트는 `src/ui/kit.tsx` 한 파일에 있어요. 앱에서는 **고치지 않고** 그대로 써요 (고칠 일이 생기면 app-template 에서 고치고 각 앱에 옮겨요).
kit.tsx는 `useStore()` 의 `data.settings.theme` 를 읽어요 → 새 앱의 store도 `settings.theme: 'system' | 'light' | 'dark'` 를 가져야 해요.

## 훅

| 이름 | 하는 일 |
|---|---|
| `useColors()` | 현재 테마 색 + `dark` 여부. 화면 코드의 색은 전부 여기서 |
| `useWide()` | 폭 900 이상이면 true (PC 레이아웃) |
| `useTopPad()` | 위 안전영역 + PC면 16 |
| `useBottomPad(min)` | 아래 안전영역, 웹은 최소 12 보장 |
| `useEnsureVisible()` | `Screen` 안에서 펼친 요소가 보이게 스크롤 (DateField가 씀) |
| `useToast()` (parts.tsx) | `toast('저장했어요')`, `toast('삭제했어요', () => 되돌리기)` |

## 컴포넌트

| 이름 | 주요 props | 쓰임 |
|---|---|---|
| `Txt` | `size` `weight` `color` `muted` `num` `center` `lines` | 모든 글자 |
| `Screen` | `max=640` `pad=20` `bottom=24` `scroll` | 화면 본문 (세로 스크롤, 키보드 대응, 가운데 정렬 최대 폭) |
| `TopBar` | `left` `title` `right` `max` | 하위 화면 위 막대 (52 높이) |
| `IconBtn` | `icon` `label`(필수, 접근성) `color` `size` | 44×44 아이콘 버튼 |
| `TextBtn` | `label` `color` `weight` | 취소·완료·편집 같은 글자 버튼 |
| `Button` | `label` `kind: primary·ghost·danger` `icon` `disabled` | 54 높이 큰 버튼 |
| `BottomBar` | `max` | 하단 고정 버튼 자리 |
| `Chip` | `label` `selected` `dot` `grow` | 고르기 (선택 = accentSoft 바탕 + accent 테두리·글자) |
| `Segmented` | `value` `options` `onChange` | 2~3개 중 하나 (지출/수입/이체 등) |
| `Card` | `soft` | 묶음 상자 (soft = accentSoft 바탕) |
| `Group` + `Row` | Group `title` · Row `label` `value` `icon` `onPress` `right` `last` `danger` | 설정 화면식 목록 |
| `Toggle` | `value` `onChange` `label` | 스위치 |
| `Field` | TextInput props + `label` | 글자 입력 칸 |
| `Label` | — | 섹션 라벨 (13 medium muted) |
| `Dot` | `color` `size=10` | 색 원 마커 |
| `Meter` | `pct` `marker` `over` | 진행 막대 (예산·목표) |
| `DateField` (datepicker.tsx) | `value` `onChange` `label` `last` | 날짜 행 + 아래로 펼쳐지는 달력 |

`src/ui/parts.tsx`: `Fab`(오른쪽 아래 + 버튼, `href` `params` `label`), `ToastProvider` / `useToast`.

가계부에만 있는 것(필요하면 docs/MODULES.md 보고 가져오기): `TxRow` · `PaymentPicker` · `AccountPicker` · `ReceiptField` · `GoalCard` · `MonthBar/useMonth`

## 화면 패턴

### 1. 탭 화면 (`src/app/(tabs)/*.tsx`) — 예시: `index.tsx`, `manage.tsx`

```tsx
<View style={{ flex: 1, backgroundColor: c.bg }}>
  <View style={{ paddingTop: useTopPad() }}>   {/* 제목 막대: 높이 52, 20 bold (월 이동이 있으면 가계부 MonthBar) */}
    ...
  </View>
  <Screen bottom={96}>...</Screen>            {/* Fab 가리지 않게 bottom 96 */}
  <Fab />
</View>
```

탭 레이아웃 `src/app/(tabs)/_layout.tsx`: expo-router/ui 의 헤드리스 `Tabs`. 좁으면 하단 탭(높이 54 + 아래 여백), 넓으면 왼쪽 220px 메뉴(맨 위 앱 이름 = app.json name) + `NEW_LABEL` 버튼. `TABS` 배열만 바꿔서 써요.

### 2. 입력 화면 (전체 화면, 아래에서 올라옴) — 예시: `entry.tsx`

```tsx
<View style={{ flex: 1, backgroundColor: c.bg }}>
  <TopBar max={FORM_MAX} left={<TextBtn label="취소" onPress={router.back} />} title="새 기록"
          right={old ? <TextBtn label="삭제" color={c.danger} onPress={remove} /> : undefined} />
  <Screen max={FORM_MAX}>
    <Segmented ... />
    금액 입력 (TextInput 36 bold, 아래 2px accent 선)
    <Label>…</Label> + Chip 격자 (4개씩 끊어서, 빈 칸은 flex:1 View)
    <Group><DateField .../> 메모 행 · Toggle 행</Group>
    {error ? <Txt size={13} color={c.danger}>{error}</Txt> : null}
  </Screen>
  <BottomBar max={FORM_MAX}><Button label="저장" onPress={save} /></BottomBar>
</View>
```

`src/app/_layout.tsx` 의 Stack 에 `options={{ animation: 'slide_from_bottom', gestureEnabled: false }}` 로 등록해요.

### 3. 편집 화면 (작은 설정)

TopBar `취소 / 제목 / 완료` + `Screen max={FORM_MAX}` + `Field` · 색 고르기(12색 원 6개×2줄) · `Group` · 맨 아래 `Button kind="danger"` (누르면 그 자리에서 취소/삭제 두 버튼으로 바뀜).

### 4. 목록 화면

TopBar `뒤로(ChevronLeft) / 제목 / +(accent)` + 요약 `Card` + 행 목록(높이 56~60, 아래 1px line). 빈 상태는 한 줄 + `Button`.

### 5. 처음 실행

`welcome` → (로그인 또는 로그인 없이 쓰기) → 홈. 처음 설정 단계가 필요하면 `setup` 화면을 만들고(가계부 setup.tsx 참고), 처음 실행 중에 열 수 있는 화면은 `_layout.tsx` 의 `ONBOARD` 목록에 넣어야 홈으로 튕기지 않아요.

## 격자 만들기 (가로 스크롤 없이)

```tsx
const chunk = <T,>(a: T[], n: number) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

{chunk(items, 4).map((row, i) => (
  <View key={i} style={{ flexDirection: 'row', gap: 8 }}>
    {[0, 1, 2, 3].map((k) => row[k]
      ? <View key={k} style={{ flex: 1, minWidth: 0 }}><Chip ... style={{ alignSelf: 'stretch' }} /></View>
      : <View key={k} style={{ flex: 1 }} />)}
  </View>
))}
```

칸 너비가 꼭 같아야 하면 위처럼 `View` 로 감싸요 (Chip에 바로 flex를 주면 글자 길이에 따라 폭이 조금 달라져요).
