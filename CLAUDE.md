# CLAUDE.md — 냉장고 다이어리 (fridge-diary)

Claude는 이 앱 작업을 시작하면 이 파일과 `docs/` 를 먼저 읽어요.

## 프로젝트

- 앱 이름(표시): `냉장고 다이어리` · 영어 이름(slug·저장소·폴더): `fridge-diary` · primary: `#4D7A2E`
- 하는 일: 실제 냉장고 구조를 3D로 재현하고, 식재료를 스티커처럼 칸 안 앞뒤·좌우에 배치·관리하며, 고른 재료로 레시피를 찾는 앱. 전체 기획서: `docs/SPEC.md` (+ 손그림 반영 `docs/SPEC_SKETCH.md` 우선), 설계·진행: `docs/PLAN.md`
- `D:\100_project\app-template` 으로 만든 앱이에요. 환경 · 컴포넌트 · 디자인 토큰은 모든 앱이 같고, **primary 색과 앱 내용만 달라요.** 기준이 된 앱은 `household-budget`(가계부).
- 사용자: 혼자 쓰는 개인 앱. 아이폰 17 Pro가 주 기기, 아이폰 mini에서도 깨지지 않아야 함. 윈도우·맥 PC 브라우저에서도 씀.

## 꼭 지킬 것

1. **결정은 먼저 물어보기**: 색, 글꼴, 화면 구성, 기능 범위처럼 사용자가 고를 일은 만들기 전에 AskUserQuestion으로 물어봐요. 마음대로 정하지 않아요.
2. **디자인 먼저**: 새 화면·큰 변경은 Claude Design 캔버스에 시안을 그리고 확인받은 뒤 개발해요 (가계부 디자인 시스템 기준, primary만 교체).
3. **공통 부분은 바꾸지 않기**: `src/ui/kit.tsx`, `src/ui/datepicker.tsx`, `src/lib/theme.ts`(accent 토큰 제외), `src/lib/merge.ts`, `src/lib/sync.ts`, `src/global.css`, `public/index.html` 구조. 바꿔야 하면 이유를 말하고 먼저 물어봐요. 바꾸면 app-template 에도 같이 반영해요.
4. **UX 규칙**: `docs/UX_RULES.md`. 특히 바텀시트 금지, 입력은 전체 화면 + 하단 고정 버튼, 가로 스크롤 금지, 화면에 설명 문장 금지, 선택은 accent 하나로, 마커는 원.
5. **데이터 규칙**: 배열 항목은 `id` + `u?` 를 갖고, `Data` 에 배열을 추가하면 `defaults.ts` 의 `COLLECTIONS` 에도 추가. `settings.theme` 유지.
6. **확인하고 넘기기**: `npx tsc --noEmit`, `npx expo lint`, 웹 빌드(`npx expo export --platform web`)와 375px(아이폰 mini)·1440px(PC) 스크린샷. 가로 넘침(`scrollWidth > innerWidth`)이 없어야 해요.
7. **사용자 폴더에 직접 반영**: 고친 파일은 사용자의 앱 폴더에 넣고 어떤 파일을 바꿨는지 알려줘요. 넣기 전에 사용자가 그 사이 고쳤는지(마지막으로 넘긴 버전과 같은지) 확인해요.
8. **git**: 커밋·push는 사용자가 직접 해요. 필요한 명령만 알려줘요. 커밋 메시지는 영어로 (`Add ...`, `Fix ...`, `Update ...`).
9. **비밀 값**: `.env` 에는 Supabase URL과 publishable 키만. secret/service_role 키는 절대 앱에 넣지 않아요.
10. **말투**: 사용자에게는 한국어로, 짧고 쉽게. 전문 용어는 풀어서.

## 기술 스택

- Expo SDK 58 · expo-router (`src/app`) · React Native 0.88 · React 19.3 · TypeScript strict
- 웹: react-native-web, `web.output: "single"`, PWA(홈 화면에 추가) — EAS Hosting
- 글꼴: Pretendard (앱 otf, 웹 woff2 서브셋) · 아이콘: lucide-react-native `strokeWidth={1.75}`
- 데이터: AsyncStorage(기기) + Supabase `app_data` 표(가계부 프로젝트 공유, app = slug), 항목 단위 합치기
- 배포: GitHub `main` push → EAS Workflows → `https://suhyeon912-fridge-diary.expo.app`

## 문서

| 파일 | 내용 |
|---|---|
| `docs/UX_RULES.md` | 화면·인터랙션 규칙 |
| `docs/DESIGN_TOKENS.md` | 색·글꼴·간격 토큰, primary 바꾸기, 아이콘 |
| `docs/DESIGN_SYSTEM.md` | Figma 디자인 시스템: 토큰(design/tokens) · 플러그인(design/figma-plugin) · 작업 순서 |
| `docs/COMPONENTS.md` | kit 컴포넌트와 화면 패턴 |
| `docs/STACK_SETUP.md` | GitHub · Expo · Supabase · 배포 설정 순서 |
| `docs/MODULES.md` | 가계부에서 가져다 쓸 수 있는 기능 |

## 명령

```bash
npm install
npx expo start --web          # PC 브라우저
npx expo start                # 폰 Expo Go (QR)
npx tsc --noEmit && npx expo lint
```

## 이 앱만의 내용

- 탭: 냉장고 · 레시피 · 장보기 · 보관함 (냉장고가 첫 화면이자 메인 인터페이스)
- 데이터 모델 (`src/lib/types.ts`): Fridge(칸 구조 포함) · Ingredient · Sticker · Lot(재고 묶음 + 칸 좌표 x,z 0~1) — 그림·재고·배치·꾸미기 분리
- 3D: `src/fridge/` (React Three Fiber, 웹 = WebGL, 앱 = expo-gl). 입력은 FridgeView 의 PanResponder → 직접 레이캐스트

### 결정해 둔 것 (사용자)

- **토큰 예외**: 이 앱은 바탕·글자색까지 크림 계열 (bg #FDF7E9, ink #34352E, accent #43702A). 키치 팔레트(말차·버터·체리·소다)는 `theme.ts` 의 `kitsch` — 3D 씬·스티커·꾸미기에만
- **바텀시트 금지 유지**: 기획서의 Bottom Sheet 대신 칸 보기 아래(PC는 오른쪽)에 붙은 접이식 패널 + 자세히 보기는 전체 화면 `/lot`
- **3D 플랫폼**: 웹(PWA)과 Expo Go 둘 다. 3D가 안 되는 기기는 재고 목록으로
- 기본 스티커 그림은 `tools/stickers.mjs` 로 만든 SVG→PNG (이모지 사용 안 함). 예시 재료는 `sample: true` (보관함에서 지우기)
