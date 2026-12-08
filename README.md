<div align="center">

<img src="assets/images/icon.png" width="96" alt="냉장고 다이어리 아이콘" />

# 냉장고 다이어리

**우리 집 냉장고를 3D로 열어 보고, 스티커로 붙인 재료로 오늘 요리를 찾는 앱**

[웹에서 열기](https://suhyeon912-fridge-diary.expo.app) · [기획서](docs/SPEC.md) · [진행 상황](docs/PLAN.md) · [디자인 시스템](docs/DESIGN_SYSTEM.md)

![Expo](https://img.shields.io/badge/Expo_SDK-58-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-6-3178C6?logo=typescript&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r187-000000?logo=threedotjs&logoColor=white)
![Supabase](https://img.shields.io/badge/Supabase-sync-3FCF8E?logo=supabase&logoColor=white)
![Platform](https://img.shields.io/badge/iOS_·_Android_·_Web-PWA-43702A)

</div>

<br />

<table>
  <tr>
    <td align="center"><img src="docs/images/01-fridge.png" width="200" /><br /><sub><b>우리집 냉장고</b></sub></td>
    <td align="center"><img src="docs/images/02-open.png" width="200" /><br /><sub><b>문을 열면 3D 내부</b></sub></td>
    <td align="center"><img src="docs/images/03-pick.png" width="200" /><br /><sub><b>칸 확대 · 재료 고르기</b></sub></td>
    <td align="center"><img src="docs/images/04-recipes.png" width="200" /><br /><sub><b>있는 재료로 레시피 찾기</b></sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/images/05-recipe.png" width="200" /><br /><sub><b>재료별 있음 · 없음 확인</b></sub></td>
    <td align="center"><img src="docs/images/06-add.png" width="200" /><br /><sub><b>스티커로 재료 넣기</b></sub></td>
    <td align="center"><img src="docs/images/07-shopping.png" width="200" /><br /><sub><b>부족한 재료는 장보기로</b></sub></td>
    <td align="center"><img src="docs/images/08-inventory.png" width="200" /><br /><sub><b>소비기한 순 전체 재고</b></sub></td>
  </tr>
</table>

---

## 목차

1. [소개](#소개)
2. [주요 기능](#주요-기능)
3. [사용 흐름](#사용-흐름)
4. [기술 스택](#기술-스택)
5. [구조](#구조)
6. [핵심 구현](#핵심-구현)
7. [디자인 시스템](#디자인-시스템)
8. [시작하기](#시작하기)
9. [배포](#배포)
10. [로드맵](#로드맵)
11. [문서](#문서)

---

## 소개

냉장고에 뭐가 있는지 기억나지 않아서 같은 재료를 또 사고, 있는 재료는 기한을 넘겨 버린 적이 있나요?

**냉장고 다이어리**는 냉장고 자체를 화면으로 만들었어요. 목록 대신 실제 냉장고처럼 문을 열고, 선반과 서랍 안에 재료 **스티커**를 앞뒤·좌우로 놓아요. 그렇게 담긴 재료를 골라 바로 **레시피**를 찾고, 요리를 마치면 쓴 만큼 **재고에서 빠져요**.

| 이런 점이 달라요 | |
|---|---|
| 🧊 **냉장고가 곧 화면** | 냉동실 · 냉장실 · 문 포켓 · 서랍이 실제 깊이가 있는 3D 공간이에요 |
| 🏷️ **재료는 스티커** | 키치하고 레트로한 다이컷 스티커 172종. 칸 안 위치까지 기억해요 |
| 🍳 **고른 재료로 레시피** | 레시피 1,258개(기본 집밥 106 + 식약처 1,152) 중에서 고른 재료 · 전체 보유 · 임박 재료로 찾아요 |
| ➖ **요리하면 재고 차감** | 단위를 맞춰 계산하고, 소비기한이 가까운 것부터 빼요 |
| 🔄 **폰 · PC 동기화** | 로그인하면 여러 기기에서 같은 냉장고를 봐요 (오프라인 우선) |

---

## 주요 기능

### 냉장고

- **3D 냉장고:** 처음에 냉장고 이름 · 색 · 유형(일반형 2도어 등)을 고르면 만들어져요.
- **문 열기:** 냉동실 · 냉장실 · 모두 열기. 문은 경첩을 따라 부드럽게 열려요.
- **칸 확대:** 선반 · 서랍 · 문 포켓을 누르면 카메라가 그 칸으로 이동해요. 위에서 보기로 가려진 재료도 찾을 수 있어요.
- **위치 편집:** 스티커를 끌어서 칸 안 앞뒤 · 좌우로 옮겨요.
- **소비기한:** 임박 · 지남은 색과 아이콘으로 함께 보여줘요 (색만으로 구분하지 않아요).

### 재료

- **스티커 172종:** 채소 · 고기 · 해산물 · 양념 · 한국 식재료(부추, 쌈장, 액젓 등)를 포함해요.
- **입력:** 수량 · 단위, 구매일 · 소비기한(없으면 "미설정"), 보관 칸을 정해요.
- **전체 재고:** 칸별 · 기한순 · 이름순 정렬과 검색이 돼요.

### 레시피

- **레시피 1,258개:** 직접 쓴 기본 집밥 106개(김치찌개 · 떡볶이 · 두부조림 …) + 식품의약품안전처 조리식품의 레시피 DB 1,152개.
- **세 가지 찾기:** 고른 재료 / 전체 보유 / 임박 재료.
- **검색 조건:** 고른 재료를 모두 쓸지, 추가 재료를 어디까지 허용할지(고른 것만 · 냉장고 · 없는 것도), 조리 시간 · 난이도 · 빼고 싶은 재료.
- **재료 상태:** 재료마다 `있음` `수량 부족` `단위 확인` `없음` `양념`으로 표시해요.
- **결과가 없을 때:** 조건을 풀어 볼 수 있는 버튼을 보여줘요.
- **인분 조절:** 인분을 바꾸면 필요한 양이 다시 계산돼요.

### 요리 · 장보기

- **요리 완료:** 재료별로 뺄 양을 확인한 뒤 재고에서 빼고, 기록을 남겨요. 실수했으면 바로 되돌릴 수 있어요.
- **장보기:** 부족한 재료를 한 번에 담아요. 산 재료는 "넣기"로 재료 입력 화면이 미리 채워진 채 열려요.
- **보관함:** 저장한 레시피, 기본 양념 설정, 요리 기록을 모아 봐요.

---

## 사용 흐름

```mermaid
flowchart LR
  A[🧊 냉장고] -->|문 열기| B[선반 · 서랍]
  B -->|재료 고르기| C[🥣 밧드]
  S[🛒 장보기] -->|산 재료 넣기| A
  R[📖 레시피 먼저] -->|있는 재료 자동 담기| C
  C -->|레시피 찾기| D[레시피 목록]
  D --> E[레시피 종이]
  E -->|부족한 재료| S
  E -->|요리 완료| F[➖ 재고 차감]
  F --> A
```

> 밧드(재료를 손질해 올려 두는 쟁반)와 레시피 종이(재료 양을 스티커 개수로 보여주기)는 다음 단계에서 화면에 반영해요. → [손그림 기획](docs/SPEC_SKETCH.md)

---

## 기술 스택

| 영역 | 사용 기술 |
|---|---|
| 앱 | **Expo SDK 58** · React Native 0.88 · React 19.3 · TypeScript 6 · Expo Router (파일 기반 라우팅) |
| 3D | **React Three Fiber 9** · three.js r187 · expo-gl (웹과 Expo Go 모두 같은 씬) |
| 데이터 | AsyncStorage(기기 저장) + **Supabase**(로그인 · 동기화) |
| 배포 | **EAS Hosting** (웹 · PWA), Expo Go (폰 개발) |
| 디자인 | Figma Variables · Components (플러그인으로 생성), Pretendard, Lucide 아이콘 |
| 도구 | Playwright (스티커 그림 · 화면 점검), ESLint, React Compiler |

---

## 구조

```
fridge-diary/
├─ src/
│  ├─ app/                 # 화면 (Expo Router)
│  │  ├─ (tabs)/           #   냉장고 · 레시피 · 장보기 · 보관함
│  │  ├─ add.tsx           #   재료 넣기 (전체 화면 + 하단 고정 버튼)
│  │  ├─ lot.tsx           #   재료 상세
│  │  ├─ recipe.tsx        #   레시피 상세
│  │  ├─ cook.tsx          #   요리 완료 · 재고 차감 확인
│  │  └─ pick.tsx          #   목록에서 재료 고르기
│  ├─ fridge/              # 3D 냉장고: 씬 · 치수 · 카메라 · 제스처 · 스티커 텍스처
│  ├─ recipes/             # 기본 레시피 · 식약처 레시피(JSON) · 단위 변환 · 검색 엔진
│  ├─ lib/                 # 저장소 · 동기화 · 재료 카탈로그 · 테마 토큰
│  └─ ui/                  # 공용 컴포넌트 (버튼 · 칩 · 재고 줄 · 레시피 카드 …)
├─ assets/stickers/        # 재료 스티커 PNG 172개
├─ design/
│  ├─ tokens/              # 디자인 토큰 원본 → tokens.json · tokens.css
│  └─ figma-plugin/        # Figma 디자인 시스템 생성 플러그인
├─ tools/
│  ├─ stickers.mjs         # 스티커 그림 (SVG → PNG)
│  └─ recipes/             # 식약처 레시피 변환 · 기본 집밥 레시피 원본
├─ supabase/schema.sql     # 동기화 테이블
└─ docs/                   # 기획 · 설계 · 규칙 문서
```

---

## 핵심 구현

<details>
<summary><b>3D 냉장고 — 웹과 폰에서 같은 씬</b></summary>

<br />

- 냉장고는 몸체 · 문 · 칸을 실제 치수(m)로 정의하고 React Three Fiber로 그려요. 문은 경첩 위치를 기준으로 도는 그룹이에요.
- 재료 스티커는 알파 컷아웃 평면이고, 항상 카메라를 바라봐요(빌보드). 칸 바닥에는 보이지 않는 평면을 깔아서 끌기 위치를 계산해요.
- 터치는 PanResponder로 직접 받아 레이캐스트해요. 탭 · 길게 누르기 · 끌기 · 회전 · 핀치 확대가 한 곳에서 처리돼요.
- Expo Go에서 three.js의 CommonJS 빌드가 `process.emitWarning`에서 멈추는 문제가 있었어요. Metro `resolveRequest`로 ESM 빌드 한 벌만 쓰게 해서 해결했어요.

</details>

<details>
<summary><b>레시피 검색 엔진</b></summary>

<br />

- 레시피 재료는 id → 이름 → 다른 이름(예: 계란 = 달걀) 순서로 냉장고 재료와 연결해요.
- 단위는 g ↔ kg, ml ↔ L 안에서만 바꿔요. 바꿀 수 없으면(예: 김치 "통" vs "g") 추측하지 않고 `단위 확인`으로 표시해요.
- 정렬: (임박 재료 모드면 임박 재료를 쓰는 순 먼저) → 고른 재료를 많이 쓰는 순 → 부족한 재료가 적은 순 → 조리 시간이 짧은 순.
- 레시피 출처는 공급자(provider) 단위로 나뉘어 있어요. 식약처 레시피는 재료 문장("연두부 75g(3/4모)")을 이름 · 양 · 단위로 나누고, 개수 단위를 우선해 스티커와 연결했어요(재료 연결률 91%). 조리 시간은 단계 수로 어림해 "약 N분"으로 보여줘요.

</details>

<details>
<summary><b>오프라인 우선 동기화</b></summary>

<br />

- 모든 변경은 먼저 기기에 저장돼요. 로그인하면 Supabase `app_data` 테이블과 합쳐요.
- 항목마다 수정 시각(`u`)을 두고 지운 항목은 따로 기록(`deleted`)해서, 폰과 PC에서 따로 고쳐도 항목 단위로 최신 것이 남아요.

</details>

<details>
<summary><b>스티커 만들기</b></summary>

<br />

- `tools/stickers.mjs`에 재료마다 SVG를 그리고, 공통 필터(흰 다이컷 테두리 + 그림자)를 씌운 뒤 Playwright로 PNG를 뽑아요.
- 같은 규칙으로 그려서 172개가 한 세트처럼 보여요. 재료를 추가할 때도 그림 한 줄과 카탈로그 한 줄이면 돼요.

</details>

---

## 디자인 시스템

<table>
  <tr>
    <td width="50%">

**키치 · 레트로 스티커 감성**, 하지만 UI는 미니멀하게.

| 토큰 | 값 |
|---|---|
| 바탕 | `#FDF7E9` 크림 |
| 주요 색 | `#43702A` 진한 말차 |
| 글자 | `#34352E` 차콜 |
| 장식 | 말차 · 버터 · 체리 · 소다 파스텔 |
| 글꼴 | Pretendard |
| 아이콘 | Lucide, 선 1.75 |

</td>
<td width="50%">

**화면 규칙**

- 바텀시트 없음 → 입력은 전체 화면 + 하단 고정 버튼
- 가로 스크롤 없음
- 화면에 설명 문장 없음
- 선택 상태는 accent 하나로만 표시
- 날짜 선택은 펼쳐지는 인라인 형태

</td>
  </tr>
</table>

- **토큰 원본:** `design/tokens/build-src.mjs` → `tokens.json`(DTCG) · `tokens.css`
- **Figma:** `design/figma-plugin`을 실행하면 Variables(Primitive → Semantic Alias), Text · Effect Styles, 컴포넌트 19종(Variants · 속성 포함), 예시 화면과 프로토타입이 만들어져요.
- **자세한 안내:** [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md)

---

## 시작하기

**필요한 것:** Node.js 20 이상, npm, 폰에서 볼 때는 Expo Go 앱(SDK 58)

```bash
git clone https://github.com/suhyeon912/fridge-diary.git
cd fridge-diary
npm install
```

로그인 · 동기화를 쓰려면 `.env` 파일을 만들어요. 로그인 없이도 앱은 기기 저장만으로 돌아가요.

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<project>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>
```

| 명령 | 설명 |
|---|---|
| `npx expo start --web` | PC 브라우저에서 실행 |
| `npx expo start` | QR을 찍어 폰(Expo Go)에서 실행 |
| `npx expo start --clear` | 캐시를 지우고 실행 |
| `npm run lint` | 코드 검사 |
| `node tools/stickers.mjs` | 스티커 PNG 다시 만들기 |
| `node design/figma-plugin/build.mjs` | Figma 플러그인 다시 묶기 |

---

## 배포

웹(PWA)은 EAS Hosting으로 배포해요. 폰 홈 화면에 추가하면 앱처럼 열려요.

```bash
npx expo export -p web
eas deploy --prod
```

→ **https://suhyeon912-fridge-diary.expo.app**

처음 설정(GitHub · Expo · Supabase 연결)은 [docs/STACK_SETUP.md](docs/STACK_SETUP.md)를 따라 해요.

---

## 로드맵

| 단계 | 내용 | 상태 |
|---|---|---|
| 1 | 3D 냉장고 · 칸 확대 · 스티커 배치 | ✅ |
| 2 | 재료 입력 · 소비기한 · 전체 재고 · 동기화 | ✅ |
| 3 | 레시피 검색 · 요리 완료 재고 차감 · 저장 | ✅ |
| 4 | 장보기 목록 · 산 재료 넣기 | ✅ |
| 5 | 디자인 시스템 (Figma · 토큰) · 스티커 172종 | ✅ |
| 6 | 밧드 · 레시피 종이(재료 양을 스티커 개수로) · 레시피 먼저 보고 자동 담기 | 🔜 |
| 7 | 공공 레시피 DB(식약처 1,152개) 연결 · 기본 집밥 106개 | ✅ |
| 8 | 냉장고 꾸미기 · 구조 편집 · 사진으로 나만의 스티커 | ⏳ |
| 9 | 임박 알림 · 요리 사진 인증 보상 · 레벨업 | ⏳ |
| 10 | 커뮤니티 (냉장고 구경 · 나만의 레시피 공유) | ⏳ |

---

## 문서

| 문서 | 내용 |
|---|---|
| [SPEC.md](docs/SPEC.md) | 전체 기획서 |
| [SPEC_SKETCH.md](docs/SPEC_SKETCH.md) | 손그림 기획 반영 (밧드 · 레시피 종이 · 보상 · 커뮤니티) |
| [PLAN.md](docs/PLAN.md) | 설계 · 진행 상황 |
| [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Figma 디자인 시스템 · 토큰 등록표 · 작업 순서 |
| [UX_RULES.md](docs/UX_RULES.md) | 화면 · 인터랙션 규칙 |
| [DESIGN_TOKENS.md](docs/DESIGN_TOKENS.md) | 색 · 글꼴 · 간격 토큰 |
| [COMPONENTS.md](docs/COMPONENTS.md) | 공용 컴포넌트와 화면 패턴 |
| [STACK_SETUP.md](docs/STACK_SETUP.md) | GitHub · Expo · Supabase · 배포 설정 |
| [CLAUDE.md](CLAUDE.md) | AI 작업 규칙 |

<br />

<div align="center">
<sub>Made with 🧊 by <a href="https://github.com/suhyeon912">suhyeon912</a></sub>
</div>
