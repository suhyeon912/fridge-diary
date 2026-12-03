# 환경 구성 순서

가계부를 설정하면서 실제로 거친 순서를 정리했어요. `<slug>` 는 앱 영어 이름(예: `habit-tracker`).

## 0. 이름 정하기 (한 번 정하면 바꾸기 어려움)

| 구분 | 규칙 | 예 |
|---|---|---|
| 표시 이름 | 한글 OK, 나중에 변경 가능 | `습관` |
| 폴더 · GitHub 저장소 · Expo slug | 영어 소문자 + 하이픈 | `habit-tracker` |
| scheme | 소문자, 하이픈 없음 (스크립트가 자동) | `habittracker` |
| iOS 번들 ID | `com.suhyeon912.<scheme>` — 출시 후 못 바꿈 (스크립트가 자동) | `com.suhyeon912.habittracker` |

> 가계부 때 Expo 프로젝트를 팀 계정과 개인 계정에 따로 만들어 헷갈렸어요. **Expo는 개인 계정 `suhyeon912` 에 slug와 같은 이름으로 한 번만** 만들어요.

## 1. 앱 폴더 만들기

`D:\100_project\app-template` 에서:

```bash
node scripts/new-app.mjs <slug> "<표시 이름>" "<#primary>"
cd ..\<slug>
npm install
npx expo-doctor          # 18/18 통과해야 함
npx expo start --web     # PC 브라우저에서 확인
```

- 폴더 복사 + 이름·scheme·번들 ID·primary 색(theme.ts, app.json, manifest)까지 자동으로 바뀌어요.
- 앱 아이콘은 템플릿 것이 남아 있어요 → Claude에게 새 아이콘을 만들어 달라고 해요 (docs/DESIGN_TOKENS.md "아이콘").
- 폰: `npx expo start` → Expo Go로 QR (같은 와이파이, 처음 한 번 `npx expo login`). Expo SDK 58 — 앱스토어 Expo Go가 지원하는 버전에 맞춰요 (Expo Go가 올라가면 `npx expo install expo@latest --fix`).

## 2. GitHub

**자동 (추천)**: 앱 폴더에서 `node scripts/github.mjs` — 비공개 저장소 만들기 + 첫 커밋 + push 까지 한 번에. 처음 한 번만 GitHub CLI 설치 (`winget install GitHub.cli`) 후 `gh auth login`.

**직접 할 때**:

1. github.com 에서 새 저장소 `<slug>`, **Private**, README·.gitignore·license **모두 끄고** 만들어요. (켜면 첫 push가 거절돼요)
2. 앱 폴더에서:
   ```bash
   git init -b main
   git add .
   git status            # .env 가 목록에 없는지 확인
   git commit -m "Initial commit: <앱 설명>"
   git remote add origin https://github.com/suhyeon912/<slug>.git
   git push -u origin main
   ```

## 3. Expo (EAS) 프로젝트 + 웹 자동 배포

1. 앱 폴더에서 (app.json 에 `extra.eas.projectId` 가 없는 상태):
   ```bash
   npx eas-cli@latest init        # 계정 suhyeon912 → 새 프로젝트 만들기 (Yes)
   ```
2. expo.dev → 개인 계정 → 프로젝트 → **Settings › GitHub** 에서 `suhyeon912/<slug>` 연결 (Base directory `/`).
3. expo.dev → 프로젝트 → **Environment variables** 에 두 개 (Environment: production, Visibility: Plain text):
   - `EXPO_PUBLIC_SUPABASE_URL`
   - `EXPO_PUBLIC_SUPABASE_ANON_KEY` (`sb_publishable_…`)
4. 처음 한 번 직접 배포해서 주소를 정해요:
   ```bash
   npx expo export --platform web
   npx eas-cli@latest deploy --prod     # 주소 이름: suhyeon912-<slug>
   ```
5. 그다음부터는 `git push` 만 하면 `.eas/workflows/deploy-web.yml` 이 자동 배포해요. (expo.dev › Workflows 에서 확인)

## 4. Supabase (로그인 · 동기화)

무료 플랜은 활성 프로젝트가 2개까지라, **가계부 Supabase 프로젝트(household-budget)를 모든 앱이 같이 써요.** 같은 계정으로 모든 앱에 로그인돼요.

- 템플릿은 `app_data` 표를 써요 (사용자 × 앱마다 한 줄, app = slug). 앱 코드는 고칠 게 없어요.
- **처음 한 번만** SQL Editor 에서 `supabase/schema.sql` 을 실행해요. (이미 만들었으면 건너뛰기)
- `.env` 는 가계부와 같은 값을 써요 (`.env.example` 을 복사해서 `.env`).
- Authentication › URL Configuration › **Redirect URLs** 에 `https://suhyeon912-<slug>.expo.app/**` 를 추가해요. Site URL 은 그대로.

> secret / service_role 키는 절대 넣지 않아요. `.env` 는 GitHub에 안 올라가요.

## 5. 폰에 설치 (PWA)

사파리로 `https://suhyeon912-<slug>.expo.app` → (iOS 26) 주소창 `⋯` → 공유 → **홈 화면에 추가** → "웹 앱으로 열기" 켜고 추가.

## 6. 확인 목록

- [ ] `npx tsc --noEmit` · `npx expo lint` · `npx expo-doctor` 통과
- [ ] 375px · 1440px 에서 가로 넘침 없음, 다크 모드 확인
- [ ] 로그인 → 관리 화면 "동기화됨", 폰에서 쓴 것이 PC에 보임 (창으로 돌아오면 또는 30초 안에)
- [ ] `.env` 가 GitHub에 없음
- [ ] expo.dev › Workflows 의 Deploy web 초록색
