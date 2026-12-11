# 디자인 시스템 · Figma 작업 가이드

> 냉장고 다이어리의 Figma 디자인 시스템이에요. 원본 지시서(`fridge_figma_design_system_claude.md`)를 이 앱에 맞게 정리했어요. 기능과 UX는 그대로 두고, 디자인만 Figma에서 직접 고치고 넓혀 갈 수 있게 만들었어요.

## 0. 정해진 것

| 항목 | 결정 | 근거 |
|---|---|---|
| 주요 색 | 앱 색 유지: `matcha/700 #43702A` + 흰 글자 | 사용자 결정. 문서 제안(`matcha/300` + 검은 글자)은 Primitive로 남겨 둠 |
| 바텀시트 | 만들지 않음. 하단 고정 패널(`Fridge/ZonePanel`)과 전체 화면 상세로 대체 | 앱 UX 규칙 |
| 화면 프레임 | 402 × 874 (iPhone 17 Pro). mini(375)도 따로 확인 | 실제 기기 |
| Figma 요금제 | Starter (무료) | 아래 제약 참고 |
| 원본 데이터 | `design/tokens/build-src.mjs` → `tokens.json` · `tokens.css` | 코드와 Figma가 같은 이름을 씀 |

**Starter 요금제에서 막히는 것:** 아래 두 가지는 플러그인이 알아서 처리해요.

- **모드:** 컬렉션마다 모드를 1개만 쓸 수 있어요. 그래서 Dark 모드는 Figma에 만들지 않아요(값은 `tokens.json`에 있어요).
- **페이지 수:** 파일당 페이지가 3개까지예요. 이때는 `00. Cover` · `01. Design System`(Foundations·Components·Graphic Assets) · `02. Screens`(화면·Wireframes·Prototype·Archive)로 만들고, 안을 Section으로 나눠요.

**Figma 연동(MCP) 호출:** 한 달에 약 20번이에요. 그래서 Figma 작업은 플러그인으로 해요.

## 1. 폴더

```
design/
  tokens/
    build-src.mjs   ← 토큰 원본 (여기를 고쳐요)
    tokens.json     ← DTCG 형식 (자동 생성)
    tokens.css      ← CSS 변수 (자동 생성, 다크 포함)
  figma-plugin/
    manifest.json   ← Figma에서 불러오는 파일
    code.js         ← 플러그인 (자동 생성, 약 1MB: 스티커·아이콘 포함)
    src/plugin.js   ← 플러그인 원본
    build.mjs       ← code.js 만들기
    assets/         ← 냉장고 렌더 이미지
```

토큰을 바꿀 때는 `build-src.mjs`를 고친 뒤 아래 두 명령으로 다시 만들어요.

```
node design/tokens/build-src.mjs
node design/figma-plugin/build.mjs
```

## 2. 플러그인 실행 (처음 한 번)

1. **Pretendard 설치.** PC에 Pretendard를 설치해요(github.com/orioncactus/pretendard). 없으면 Noto Sans KR로 만들어지고, 나중에 Text Styles의 글꼴만 바꾸면 전체가 바뀌어요.
2. **Figma 데스크톱 앱**에서 새 Design 파일 `냉장고 다이어리 DS`를 만들어요. 브라우저에서는 개발용 플러그인을 불러올 수 없어요.
3. 메뉴에서 **Plugins → Development → Import plugin from manifest…** 를 열고 `design/figma-plugin/manifest.json`을 골라요.
4. **Plugins → Development → Fridge Diary Design System** 을 실행해요. 1분쯤 걸리고, 끝나면 아래에 결과 문구가 떠요.
5. 오류 문구가 뜨면 그대로 Claude에게 알려 주세요.

**다시 실행하면:** 이미 만든 파일에서는 Variables 값과 스타일만 `tokens.json` 기준으로 갱신해요. 직접 고친 컴포넌트와 화면은 건드리지 않아요.

## 3. 만들어지는 것

| 페이지 (무료 요금제에서는 3페이지 안의 Section) | 내용 |
|---|---|
| 00. Cover | 이름, 버전, 작업 순서 |
| 01. Foundations | 색(Primitive · Semantic · 냉장고), 글자, 간격, 모서리, 그림자. 모두 변수와 스타일에 연결돼 있어서 값을 바꾸면 견본도 같이 바뀌어요 |
| 02. Components | 컴포넌트 19종 (아래 표) |
| 03. Graphic Assets | Lucide 아이콘 34개(컴포넌트), 기본 스티커 31개(컴포넌트), 냉장고 렌더(닫힘/열림) |
| 04. Wireframes | 빈 자리 |
| 05. Screens | 예시 화면 3개 + 프로토타입 연결 |
| 06. Prototype · 99. Archive | 빈 자리 |

### 컴포넌트와 속성

| Component | Variants | 속성 (Text · Boolean · Swap) |
|---|---|---|
| Button | Type: Primary/Secondary/Ghost/Danger × Size: SM 40/MD 48/LG 56 × State: Default/Pressed/Disabled | Label, Show icon, Icon |
| TextField | State: Default/Focused/Error/Disabled | Label, Value, Error text |
| Chip | State: Default/Selected | Label, Dot, Remove |
| Segmented · Segmented/Item | Selected: 1/2/3 · true/false | Label |
| Status/Expiration | State: Normal/Soon/Expired/Unknown | Label |
| Status/Need | Need: Have/Short/Check/Missing/Seasoning | — |
| Toggle | On: true/false | — |
| List/Row | Type: Default/Value/Toggle/Danger | Label, Value, Show icon, Divider, Icon |
| TopBar | Type: Back/Title | Title, Action, Show action |
| Navigation/Bottom · TabItem | Active: Fridge/Recipes/Shopping/Library · true/false | Label, Icon |
| FAB | — | — |
| Toast | Undo: true/false | Message |
| Ingredient/Sticker | State: Default/Selected/Dragging | Asset(스티커 교체), Expiry dot |
| Ingredient/Card | State: Default/Selected × Picked | Name, Meta, Asset |
| Recipe/Card | Match: Ready/Missing | Title, Time, Missing, Selected match, Image |
| Recipe/Vat | State: Empty/Filled | — (밧드 바닥 = 가로 10~89% · 세로 25~75%) |
| Recipe/SheetItem | Need: Have/Missing × Count: 1/2/3 | Name, Tag, Asset |
| Recipe/SheetSeasoning | — | Name, Amount, Asset |
| BottomBar | — (Button LG 포함) | — |
| Fridge/Viewport | State: Closed/Open/Loading/Error | — |
| Fridge/ZonePanel | — (바텀시트 대신) | — |
| EmptyState | — | Title, Description, Show description(기본 꺼짐), Icon |
| QtyStepper | — | — |

컴포넌트의 색·간격·모서리·크기는 모두 변수에 묶여 있어요. HEX 값은 직접 들어 있지 않아요.

### 가이드 보드 형식

예전 프로젝트처럼 **카테고리마다 머리띠 + 왼쪽 이름 칸(200) + 오른쪽 예시**로 정리돼요. 보드 안에 있는 것이 **원본 컴포넌트**라서, 여기서 고치면 모든 화면의 인스턴스가 함께 바뀌어요.

| 보드 | 내용 |
|---|---|
| Color System | Primitive(색 계열별) · Semantic(Background/Action/Text/Border/Status/Storage/Selection) · Fridge |
| Typography | Typeface · Type Scale |
| Layout | Space · Radius · Effect · Mobile Frame |
| Button | Button |
| Data Input | TextField · Chip · Segmented · Toggle · QtyStepper |
| Label | Status/Expiration · Status/Need |
| Navigation | TopBar · Navigation/TabItem · Navigation/Bottom · List/Row · FAB · Toast · BottomBar |
| Ingredient | Ingredient/Sticker · Ingredient/Card |
| Recipe | Recipe/Card · Recipe/Vat · Recipe/SheetItem · Recipe/SheetSeasoning · EmptyState |
| Fridge | Fridge/Viewport · Fridge/ZonePanel |
| Graphic Assets | Icon · Sticker · Fridge Render |
| Screens | 머리띠 아래에 화면 프레임 (프로토타입 연결 때문에 보드 밖 최상위 프레임으로 둬요) |

새 컴포넌트를 추가할 때도 같은 방식으로 해요. 해당 보드의 `Body`에 줄(`Row/이름`)을 복제하고, 왼쪽 이름을 바꾼 뒤 오른쪽에 컴포넌트를 넣으면 돼요.

## 4. 변수 등록표

### 01. Primitives (Color · Scope 없음 = 고르기 목록에서 숨김)

★는 앱에서 실제로 쓰는 값이에요. 문서 제안값 사이에 단계를 끼워 넣었어요(예: `matcha/700`, `cream/300`).

| Family | 단계 = 값 |
|---|---|
| cream | 100 #FFFCF7 · 200 #FDF7E9 · 250 #F4EFE3 · ★300 #F5EDD8 · ★400 #E7DCC3 · 500 #D9CBB2 · 600 #A9A492 · 900 #9D8D73 |
| matcha | 100 #F0F5E7 · ★200 #E4ECD3 · 300 #C7D8AB · 400 #9CC47A · 500 #91AE73 · ★700 #43702A · 900 #4A6338 · 950 #2A3322 |
| butter | 100 #FFF9E5 · 200 #FCEBB8 · 300 #F6D687 · 500 #DFB451 · 900 #8A651D |
| cherry | 100 #FFF0EF · ★150 #F9E3E1 · 200 #F8D7D8 · 300 #E99B9E · 400 #FF7A7A · 500 #CC7178 · ★700 #C8323F · 900 #A33B45 · 950 #3A1F1F |
| soda | 100 #EDF6FA · 200 #D9EAF3 · 300 #BDD8E8 · 500 #85B3D0 · 900 #3E6984 |
| sage | 300 #9DB7A5 |
| neutral | 0 #FFFFFF · 100 #F3EEDF · 200 #F4F2EE · 300 #D7D3CB · 500 #706B60 · ★600 #6B6758 · ★800 #34352E · 850 #36342C · 900 #292720 · 930 #26251F · 950 #1C1B17 |

### 02. Semantic (Color · Primitive Alias · 모드 Light, 가능하면 Dark)

| Name | Light → Alias | Dark → Alias | Scope |
|---|---|---|---|
| `color/bg/default` | cream/200 | neutral/950 | Frame · Shape fill |
| `color/bg/surface` | cream/300 | neutral/930 | Frame · Shape fill |
| `color/bg/canvas` | cream/100 | neutral/950 | Frame · Shape fill |
| `color/bg/inverse` | neutral/800 | neutral/100 | Frame · Shape fill |
| `color/action/primary` | matcha/700 | matcha/400 | Frame · Shape fill |
| `color/action/primary-pressed` | matcha/900 | matcha/300 | Frame · Shape fill |
| `color/action/on-primary` | neutral/0 | neutral/950 | Text · Stroke · Shape |
| `color/action/secondary` | butter/300 | butter/300 | Frame · Shape fill |
| `color/action/on-secondary` | neutral/800 | neutral/800 | Text · Stroke · Shape |
| `color/action/ghost` | cream/300 | neutral/930 | Frame · Shape fill |
| `color/text/primary` | neutral/800 | neutral/100 | Text · Stroke · Shape |
| `color/text/secondary` | neutral/600 | cream/600 | Text · Stroke · Shape |
| `color/text/accent` | matcha/700 | matcha/400 | Text · Stroke · Shape |
| `color/text/inverse` | cream/200 | neutral/950 | Text · Stroke · Shape |
| `color/text/inverse-accent` | matcha/300 | matcha/700 | Text · Stroke · Shape |
| `color/text/danger` | cherry/700 | cherry/400 | Text · Stroke · Shape |
| `color/border/default` | cream/400 | neutral/850 | Stroke |
| `color/border/strong` | neutral/600 | cream/600 | Stroke |
| `color/status/success` | matcha/700 | matcha/400 | Text · Stroke · Shape |
| `color/status/success-bg` | matcha/200 | matcha/950 | Frame · Shape fill |
| `color/status/warning` | butter/900 | butter/300 | Text · Stroke · Shape |
| `color/status/warning-bg` | butter/100 | neutral/850 | Frame · Shape fill |
| `color/status/danger` | cherry/700 | cherry/400 | Text · Stroke · Shape |
| `color/status/danger-bg` | cherry/100 | cherry/950 | Frame · Shape fill |
| `color/storage/fridge` | matcha/300 | matcha/950 | Frame · Shape fill |
| `color/storage/freezer` | soda/200 | soda/900 | Frame · Shape fill |
| `color/selection/border` | matcha/700 | matcha/400 | Stroke |
| `color/selection/bg` | matcha/200 | matcha/950 | Frame · Shape fill |

### 03. Dimensions (Number · px 없이)

| Group | 이름 = 값 | Scope |
|---|---|---|
| space | 0 0 · 2 2 · 4 4 · 6 6 · 8 8 · 12 12 · 16 16 · 20 20 · 24 24 · 32 32 · 40 40 · 48 48 · 64 64 | GAP, WIDTH_HEIGHT |
| radius | xs 4 · sm 8 · md 12 · control 14 · lg 16 · xl 24 · 2xl 32 · full 999 | CORNER_RADIUS |
| size | icon/xs 12 · icon/sm 16 · icon/md 24 · icon/lg 32 · button/sm 40 · button/md 48 · button/lg 56 · touch-target 48 · chip 38 · field 50 · row 50 · pill 22 · tabbar 64 · topbar 52 · fab 56 · sticker/list 42 · sticker/card 76 | WIDTH_HEIGHT |
| stroke | default 1 · emphasis 2 · sticker 3 | STROKE_FLOAT |

### 04. Fridge Appearance (Color)

냉장고 몸체 색만 따로 두었어요. 앱 UI 테마와 섞이지 않게 하려는 거예요.

| Name | Alias |
|---|---|
| `fridge/body/matcha` · `butter` · `cherry` · `soda` · `cream` · `sage` | matcha/300 · butter/300 · cherry/300 · soda/300 · cream/250 · sage/300 |
| `fridge/handle` · `fridge/inside` · `fridge/shelf` | neutral/0 · neutral/0 · soda/100 |

### Text Styles (Pretendard, 자간 0)

| Style | Size / Line | Weight |
|---|---|---|
| `display/lg` | 32 / 40 | 700 |
| `heading/lg` | 24 / 32 | 700 |
| `heading/md` | 20 / 28 | 600 |
| `heading/sm` | 18 / 26 | 600 |
| `title/md` | 17 / 24 | 600 |
| `body/lg` | 16 / 24 | 400 |
| `body/base` | 15 / 22 | 400 |
| `body/md` | 14 / 22 | 400 |
| `label/md` | 14 / 20 | 600 |
| `label/base` | 14 / 20 | 500 |
| `label/sm` | 13 / 18 | 500 |
| `caption/sm` | 12 / 18 | 400 |
| `caption/strong` | 12 / 18 | 600 |
| `caption/xs` | 11 / 14 | 500 |

### Effect Styles

| Style | 값 |
|---|---|
| `shadow/card` | 0 2 8 · #34352E 8% |
| `shadow/overlay` | 0 4 10 · #000 18% (FAB · 드래그 중 스티커) |
| `shadow/sticker` | 0 1 2 · #34352E 22% (토글 손잡이) |

**코드 이름:** 모든 변수에 WEB 코드 문법 `var(--color-bg-default)` 를 넣어 두었어요. Dev Mode에서 그대로 보이고, `tokens.css`와 이름이 같아요.

## 5. Figma에서 직접 할 때의 순서

원칙: **토큰 → 스타일 → 컴포넌트 → 패턴 → 화면 → 프로토타입** 순서로 해요. 앞 단계를 고치면 뒤 단계가 따라 바뀌어요.

### 5-1. 토큰 고치기

- 색 값은 **Primitive**만 고쳐요. Semantic은 Alias라서 따라 바뀌어요.
- 역할을 바꿀 때는 Semantic의 Alias를 다른 Primitive로 바꿔요. 예: 주요 버튼을 문서 제안 색으로 바꾸려면 `color/action/primary` → `matcha/300`, `color/action/on-primary` → `neutral/900`.
- 새 색이 필요하면 Primitive에 단계를 추가하고, Semantic에서 연결해요. 화면이나 컴포넌트에 HEX를 직접 넣지 않아요.
- 확정되면 Claude에게 "Figma 변수 값을 tokens에 반영해 줘"라고 알려 주세요. 바뀐 값만 알려 주면 `build-src.mjs`에 반영해요.

### 5-2. 버튼 실습 (이미 만든 Button을 따라 해 보기)

1. `T`를 눌러 "식재료 추가"를 쓰고 Text Style `label/md`를 적용해요. 색은 `color/action/on-primary`예요.
2. `Shift + A`로 Auto Layout을 만들고 아래처럼 설정해요.
   - 방향: Horizontal, 가운데 정렬
   - 크기: 가로 Hug, 세로는 `size/button/md`
   - 간격: Gap `space/8`, 좌우 Padding `space/20`
   - 모양: Radius `radius/control`, Fill `color/action/primary`
   - 값 칸을 누르고 변수 아이콘을 골라 넣어요.
3. 아이콘을 넣어요. Assets 패널에서 `Icon/plus` 인스턴스를 넣고 20×20으로 맞춘 뒤, 선 색을 `color/action/on-primary`로 바꿔요.
4. `Ctrl + Alt + K`로 컴포넌트를 만들어요. 복제한 뒤 Pressed(Fill `color/action/primary-pressed`)와 Disabled(투명도 40%)를 만들고, 모두 선택해서 **Combine as variants**로 묶어요.
5. 오른쪽 패널의 Properties `+`에서 속성 3개를 만들어요.
   - Label (Text)
   - Show icon (Boolean, 아이콘 레이어 눈 아이콘에 연결)
   - Icon (Instance swap)
6. 화면에서는 Assets에서 인스턴스를 꺼내 속성만 바꿔요. Detach는 하지 않아요.

### 5-3. 식재료 카드 (`Ingredient/Card`)

- 스티커(42), 이름·정보, 소비기한을 가로 Auto Layout(Gap `space/12`, 좌우 Padding `space/12`)으로 놓아요.
- 가운데 글자 묶음은 **Fill container**로 두어 긴 이름이 말줄임되게 해요.
- 소비기한 표시는 `Status/Expiration` **인스턴스**를 넣어요. 재료마다 바뀌는 스티커는 **Asset** 속성으로 바꿔요.
- 선택 상태는 accent만 써요: 바탕 `color/selection/bg`, 글자 `color/text/accent`.

### 5-4. 하단 탭 (`Navigation/Bottom`)

- 하나짜리 `Navigation/TabItem`(Active true/false)을 먼저 만들고, 4개를 넣은 묶음을 Active 탭마다 variant로 만들어요.
- 아래 padding 24는 홈 인디케이터 자리예요. 위 경계선은 Absolute position으로 넣어요.

### 5-5. 화면 만들기 (Auto Layout)

- 프레임은 402 × 874, 세로 Auto Layout으로 만들어요. 위 padding 54(상태 표시줄)를 두고, 바탕은 `color/bg/default`예요.
- 화면은 위에서부터 이렇게 쌓아요: 머리(Header/TopBar) → 내용(`Content`) → 아래 고정(Navigation/Bottom 또는 BottomBar).
  - `Content`는 Fill container, Clip content를 켜고 프로토타입 Overflow는 Vertical로 해요.
  - 내용 padding은 좌우 `space/20`, 섹션 사이 `space/24`, 카드 안 `space/16`이에요.
- 가로 스크롤은 없어요. 넘치는 칩은 **Wrap**으로 줄을 바꿔요.
- 3D 영역(`Fridge/Viewport`)은 Fill container로 넣어요. 그 안의 스티커는 **Absolute position**으로 자유롭게 놓아요. Auto Layout으로 줄 세우지 않아요.
- FAB와 Toast는 Absolute position으로 놓아요(오른쪽·아래 16).
- 입력 화면은 전체 화면이에요. 저장 버튼은 `BottomBar`로 맨 아래에 고정해요.
- 화면에는 설명 문장을 넣지 않아요. 날짜 선택은 펼쳐지는 인라인 형태로 그려요.

### 5-6. 그릴 화면과 흐름 (각 상태를 프레임 하나씩)

| 흐름 | 프레임 | 쓰는 컴포넌트 |
|---|---|---|
| 냉장고 | Fridge/Closed → Fridge/Open → Fridge/ShelfFocus → Ingredient/Detail | Viewport, Chip(열기 버튼), ZonePanel, Ingredient/Card, TopBar, Button |
| 위에서 보기 | Fridge/ShelfTop | Viewport(렌더 교체), Ingredient/Sticker |
| 꾸미기·구조 | Fridge/Decorate, Fridge/EditLayout | Fridge Appearance 변수, Chip, Segmented |
| 재고 | Ingredient/List, Ingredient/Add | TextField, Chip, QtyStepper, BottomBar |
| 레시피 | Recipe/Select → Recipe/Filters → Recipe/Results → Recipe/Detail → 요리 완료 확인 | Sticker(Selected), Vat, SheetItem, Segmented, Row, Recipe/Card, Status/Need, Toast |
| 스티커 만들기 | Sticker/Create: 촬영/앨범 → 배경 제거(로딩) → 스타일 → 미리보기 → 저장 · 실패/재시도 | Viewport(Loading/Error), EmptyState, Button |
| 장보기 | Shopping/List | Row, Chip, Button |

예시로 만들어 둔 화면은 **Fridge/Closed**, **Recipe/Results**, **Recipe/Detail**(레시피 종이), **Pick/Vat**(밧드에 담기)이에요. 이걸 복제해서 나머지를 만들면 빨라요.

### 5-7. 프로토타입

1. **05. Screens**의 화면을 고르고 오른쪽 **Prototype** 탭을 열어요.
2. 누를 요소(레시피 카드 등)를 고르고 `+` 연결점을 다음 화면으로 끌어요.
   - 트리거: On click
   - 동작: Navigate to
   - 전환: **Smart animate**, Ease out, 300ms
3. 같은 이름의 레이어끼리 Smart animate가 이어져요. 냉장고 Closed → Open, 선반 확대 같은 상태 전환은 레이어 이름을 맞춰 두세요.
4. 스크롤되는 `Content`의 Overflow는 Vertical이에요. 하단 탭과 BottomBar는 **Fix position when scrolling**으로 고정해요.
5. 미리보기: 오른쪽 위 ▶ 버튼을 눌러요. 폰에서는 Figma 앱의 Mirror로 봐요.
6. 플러그인이 이미 연결해 둔 동작이 있어요: 하단 탭 냉장고 ↔ 레시피, 김치찌개 카드 → 상세, 상세의 뒤로 → 결과.

**Figma에서 할 일과 개발에서 할 일:**

- **Figma 프로토타입:** 화면 이동, 상태 전환, 스크롤, 눌림 상태를 보여줘요.
- **개발(코드):**
  - 실제 3D 회전·깊이·가려짐·드래그 배치(React Three Fiber)
  - 사진에서 배경을 지우고 AI로 스티커를 만드는 기능
  - 재고 차감, 동기화

## 6. 검증 체크리스트

- [ ] 색·간격·모서리·크기에 HEX나 숫자를 직접 넣지 않고 변수만 썼는지
- [ ] 컴포넌트는 인스턴스로 썼는지 (Detach 금지)
- [ ] 글자 대비 4.5:1 이상, 큰 글자·아이콘 3:1 이상인지 (Figma 플러그인 *Stark* 또는 *Contrast*로 확인)
- [ ] 누를 수 있는 곳은 48 이상인지 (작게 보이는 버튼도 터치 영역은 48)
- [ ] 긴 한국어 이름에서 말줄임 처리했는지 ("유기농 무항생제 닭가슴살 슬라이스")
- [ ] 빈 상태와 오류 상태가 있는지 (EmptyState, Viewport Error)
- [ ] mini(375)에서도 넘치지 않는지 (프레임 폭만 375로 바꿔 확인)
- [ ] 색만으로 구분하지 않고 글자·아이콘을 같이 썼는지 (기한, 재료 상태)

## 7. 앱과 다른 값 · 결정이 필요한 것

Figma는 위 토큰을 기준으로 만들었어요. 앱 코드는 아직 그대로예요. 디자인이 확정되면 코드에 반영해요.

| 항목 | 앱 지금 | Figma 토큰 | 메모 |
|---|---|---|---|
| 기한·재료 상태 빨간 바탕 | `#F9E3E1` | `cherry/100 #FFF0EF` | 글자 대비 4.29 → 4.76 (기준 4.5) |
| '단위 확인' 바탕 | 버터 반투명 | `butter/100` + `butter/900` 글자 | 대비 5.03 |
| 큰 버튼 높이 | 54 | LG 56 (`size/button/lg`) | 문서 기준에 맞춤 |
| 목록 줄 좌우 여백 | 14 | `space/16` | 문서 기준에 맞춤 |
| 입력칸 테두리 | `#E7DCC3` (바탕 대비 1.27) | 같음 + Focused는 2px 진한 초록 | 문서가 "연한 테두리만으로 입력칸 표시 금지". 바탕색을 surface로 바꿀지 결정 필요 |
| 임박(Soon) 색 | 빨강(위험과 같음) | 빨강 유지 | 노랑으로 나누려면 `Status/Expiration` Soon의 바탕·글자만 `status/warning`으로 바꾸면 돼요 |
| 제목용 둥근 서체 | 없음 | Pretendard | 후보를 정하면 `display/*`, `heading/*` 스타일만 바꿔요 (상업용·앱 내장 라이선스 확인) |
| 다크 모드 | 있음 | Starter라서 Figma에는 없음 | 요금제를 올리면 플러그인을 다시 실행해 Dark 모드를 추가해요 |

## 8. 코드와 이어 붙이기

| Figma Semantic | 앱 `src/lib/theme.ts` |
|---|---|
| color/bg/default · bg/surface | `bg` · `surface` |
| color/border/default | `line` |
| color/text/primary · text/secondary | `ink` · `muted` |
| color/action/primary · on-primary | `accent` · `onAccent` |
| color/selection/bg | `accentSoft` |
| color/text/inverse-accent | `accentOnInk` |
| color/status/danger · danger-bg | `danger` · `dangerSoft` |
| fridge/body/* | `kitsch.fridgeColors` |

- 다음 단계(선택): `theme.ts`를 `tokens.json`에서 자동으로 만들게 바꾸면, 토큰 하나로 Figma·웹·앱이 같이 바뀌어요.
- `tokens.json`은 DTCG 형식이에요. Figma 기본 기능의 변수 가져오기나 다른 플러그인과 호환되는지는 Figma 버전·요금제에 따라 달라요. 이 프로젝트에서는 위 플러그인으로 넣는 방법을 써요.
