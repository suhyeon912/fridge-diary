# 디자인 토큰

원본: `src/lib/theme.ts` (가계부 디자인 시스템 토큰을 코드로 옮긴 것, 가계부와 같은 값). 새 앱은 **accent 계열 8개만** 바꾸고 나머지는 그대로 써요.

## 색 — 바꾸지 않는 것

| 토큰 | light | dark | 쓰임 |
|---|---|---|---|
| `bg` | `#FFFFFF` | `#111418` | 화면 바탕, 칩 기본 바탕 |
| `surface` | `#F4F6FA` | `#1B1F26` | 카드, 묶음 목록, 입력 칸 바탕 |
| `line` | `#E5E8EB` | `#2A303A` | 구분선, 칩 테두리, 빈 막대 |
| `ink` | `#191F28` | `#F2F4F7` | 본문 글자, 토스트 바탕 |
| `muted` | `#5F6B7A` | `#9AA4B2` | 보조 글자, 아이콘 |
| `danger` | `#D92B3A` | `#FF6B6B` | 삭제, 지출 초과, 일요일 |
| `dangerSoft` | `#FDECEE` | `#3A1D22` | 경고 배너 바탕 |

## 색 — 앱마다 바꾸는 것 (primary)

| 토큰 | 가계부 light | 가계부 dark | 쓰임 |
|---|---|---|---|
| `accent` | `#0F766E` | `#2DD4BF` | 주 버튼, 선택 테두리·글자, 막대, 토글 |
| `accentSoft` | `#E3F4F1` | `#12302D` | 선택 바탕, 강조 카드(`Card soft`), 막대 빈 부분 |
| `onAccent` | `#FFFFFF` | `#0B1220` | accent 위 글자 (주 버튼 글자) |
| `accentOnInk` | `#5EEAD4` | `#0F766E` | 토스트처럼 `ink` 바탕 위의 accent 글자 (되돌리기) |

### primary 바꾸는 법

새 앱을 `scripts/new-app.mjs` 로 만들면 **아래 1~4가 자동**이에요. 나중에 색만 바꾸고 싶을 때 손으로 하는 순서:

1. 밝은 테마에서 흰 바탕 대비 4.5:1 이상인 **진한** 색을 골라요 (Tailwind 기준 600~700 정도).
2. `node scripts/palette.mjs "#4F46E5"` — 8개 값이 나와요. 대비가 낮으면 "주의"가 나와요.
3. 결과를 `src/lib/theme.ts` 의 `palette.light` / `palette.dark` 해당 4개씩에 붙여넣어요.
4. 같은 색(light accent)을 아래에도 넣어요.
   - `app.json` → `android.adaptiveIcon.backgroundColor`, `web.themeColor`, `plugins › expo-splash-screen › backgroundColor`
   - `public/manifest.json` → `theme_color`
5. 앱 아이콘을 새 색으로 다시 만들어요 (아래 "아이콘").
6. Claude Design: 가계부 디자인 시스템을 기준으로 accent 토큰만 바꿔 새 앱 시안에 써요.

> 다른 곳에 색을 직접 쓰지 않아요. 화면 코드에서는 항상 `const c = useColors()` 의 `c.accent` 등을 써요. (예외: 사용자가 고르는 데이터 색 `swatches`, 영수증 보기의 검정 바탕)

## 데이터 색 (`swatches`)

카테고리·목표처럼 **사용자가 고르는 색** 12개. primary와 별개라 그대로 둬요.

`#F26B5B` `#FF8A3D` `#F5A524` `#65A30D` `#0EA5E9` `#1E3A8A` `#4C6EF5` `#8B7CF6` `#EC5FA8` `#B45309` `#64748B` `#98A2B3`

## 글꼴

| 토큰 | 값 | 굵기 |
|---|---|---|
| `font.regular` | `Pretendard-Regular` | 400 |
| `font.medium` | `Pretendard-Medium` | 500 |
| `font.semibold` | `Pretendard-SemiBold` | 600 |
| `font.bold` | `Pretendard-Bold` | 700 |

- 앱: `assets/fonts/*.otf` 를 `_layout.tsx` 의 `useFonts` 로 불러와요.
- 웹: `public/fonts/*.subset.woff2` 를 `src/global.css` 의 `@font-face` 로. (한글 2,350자 + 영문·숫자 서브셋이라 가벼워요. 드문 한자·특수문자가 많으면 전체 woff2로 바꿔요)
- `assets/fonts/LICENSE.txt` (Pretendard OFL) 는 꼭 같이 둬요.

### 자주 쓰는 글자 크기 (`Txt size`)

| 쓰임 | 크기 · 굵기 |
|---|---|
| 큰 금액 (홈 합계) | 32 bold, lineHeight 40 |
| 입력 금액 | 36 bold (목표 등 30) |
| 화면 제목(탭) | 20 bold |
| TopBar 제목 | 17 semibold |
| 주 버튼 | 17 semibold |
| 본문·행 | 15 (regular/medium) |
| 칩 | 14 (선택 시 semibold) |
| 라벨·보조 | 13 medium muted |
| 작은 보조 | 12 muted |

## 간격 · 모서리 · 크기

| 토큰 | 값 |
|---|---|
| `space` | 1:4 · 2:8 · 3:12 · 4:16 · 6:24 |
| `radius` | sm 8 · md 14 · pill 999 (칩은 19, 입력 칸 12) |
| 화면 좌우 여백 | 20 (`Screen pad`) · 섹션 사이 gap 20 |
| 최소 터치 영역 | 44 (IconBtn), 행 50, 칩 38, 주 버튼 54 |
| `WIDE` | 900 — 이 폭부터 PC 레이아웃 |
| `FORM_MAX` | 480 — 입력·처음 실행 화면 최대 폭 |

## 아이콘

- 화면 아이콘: lucide-react-native, `strokeWidth={1.75}`.
- 앱 아이콘 파일 (모두 새 색으로 다시 만들기):
  - `assets/images/icon.png` 1024×1024 (iOS · 기본)
  - `assets/images/android-icon-foreground.png` / `-background.png` / `-monochrome.png` 1024×1024
  - `assets/images/splash-icon.png` (흰 그림, 투명 바탕)
  - `assets/images/favicon.png` 48×48
  - `public/apple-touch-icon.png` 180×180, `public/icon-512.png` 512×512
- 만드는 방법: Claude에게 "primary 바탕 + 흰 Lucide 아이콘(`<아이콘 이름>`)으로 아이콘 만들어줘" → 아래 스크립트로 만들어요.

### 아이콘 만들기 스크립트 (Claude 작업 환경용)

```bash
npm pack lucide-static && tar xzf lucide-static-*.tgz -C /tmp     # → /tmp/package/icons/*.svg
node scripts/make-icons.mjs "#4F46E5" <lucide-아이콘-이름> /tmp/package/icons <앱 폴더>
```

Playwright(Chromium)로 그려서 위 8개 파일을 한 번에 만들어요. 사용자 PC에는 Playwright가 없어서, Claude가 클라우드에서 만든 뒤 앱 폴더에 넣어요.
