# 가계부에서 가져다 쓸 수 있는 기능

템플릿에는 공통 뼈대만 있어요. 아래 기능이 필요하면 `D:\100_project\household-budget` 에서 해당 파일을 가져와 앱에 맞게 고쳐요.

| 기능 | 파일 (household-budget) | 메모 |
|---|---|---|
| 월 이동 막대 · 월급날 기준 한 달 | `src/ui/month.tsx`, `src/lib/period.ts`, `src/app/month-start.tsx` | `settings.monthStart` 필요 |
| 달력 (월 격자 + 날짜별 목록, PC 2단) | `src/app/(tabs)/calendar.tsx` | 날짜별 합계 표시 부분을 앱 데이터로 |
| 3개월 비교 · 카테고리별 막대 | `src/app/(tabs)/stats.tsx` | |
| 카테고리 관리 (추가·색·순서·숨기기·삭제 시 옮기기) | `src/app/categories.tsx`, `category-edit.tsx` | 12색 `swatches` |
| 즐겨찾기 / 반복 항목 | `favorites.tsx`, `fixed.tsx`, `item-edit.tsx` | |
| 검색 (기간·카테고리 필터) | `src/app/search.tsx` | |
| 처음 설정 단계 | `src/app/setup.tsx` | `ONBOARD` 목록에 관련 화면 추가 |
| 엑셀 내보내기 (월 선택 + 여러 시트) | `src/app/export.tsx` | 템플릿 `xlsx.ts`·`saveFile` 은 이미 있음 |
| 사진 첨부 (Supabase Storage) | `src/lib/receipts.ts`, `src/ui/receipt.tsx`, `src/app/receipt.tsx`, `supabase/receipts.sql` | `expo-image-picker`, `expo-image-manipulator` 설치 · app.json 권한 문구 |
| 문자 붙여넣기 → 여러 건 입력 | `src/lib/sms.ts`, `src/app/paste.tsx` | 글 → 항목 파싱 패턴 |
| 진행률 목표 (넣기/빼기 기록) | `src/ui/goal.tsx`, `goals.tsx`, `goal.tsx`, `goal-edit.tsx` | |
| 계좌·잔액 | `src/ui/account.tsx`, `accounts.tsx`, `account-edit.tsx` | 기준일 이후 기록만 반영 |
| Face ID 잠금 | `src/app/_layout.tsx` 의 `LockGate`, 관리 화면 토글 | `expo-local-authentication` 설치 · app.json 플러그인·권한 |
| 예산 막대 · 알림 배너 | `src/app/(tabs)/index.tsx`, `budget.tsx` | `Meter` 는 kit 에 있음 |

가져올 때 규칙:

- 새 배열을 `Data` 에 추가하면 `src/lib/defaults.ts` 의 `COLLECTIONS` 에도 이름을 넣어요 (기기 간 합치기).
- 항목 타입에는 `id` 와 `u?: number` 를 넣어요.
- 처음 실행 중에 여는 화면은 `_layout.tsx` 의 `ONBOARD` 에 추가.
