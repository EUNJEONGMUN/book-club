# 독서모임 앱 디자인(UI/UX) 검토 — 2026-12-05

> 초기 코드 검토 결과와 이후 적용한 작업을 기록합니다. 로컬 화면 점검 결과는 아래 체크리스트에 반영했습니다.

## 0. 작업 맥락 (다음 세션용)

- **기술 스택**: Next.js 16 (App Router, 서버 컴포넌트) · React 19 · Tailwind CSS v4 · shadcn/ui (`@base-ui/react` 기반) · lucide-react 아이콘 · sonner(토스트) · next-themes · Supabase
- **화면 구조**: 모바일 우선(`max-w-md`), 하단 탭 4개 — 홈(`/`), 모임(`/meetings`), 멤버(`/members`), 설정(`/more`)
- **테마**: `기본`, `크리스마스` 두 가지 (`lib/theme.ts`, `app/themes/christmas.css`)
- **주요 파일**
  - 전역 스타일·색상 토큰: `app/globals.css`
  - 루트 레이아웃: `app/layout.tsx` / 앱 레이아웃: `app/(app)/layout.tsx`
  - 하단 탭: `components/layout/BottomNav.tsx`
  - 모임 상세: `app/(app)/meetings/[meetingId]/(detail)/page.tsx`, `components/meeting/*`
  - 공통 UI: `components/ui/*`

---

## 1. 잘 되어 있는 점

1. **모바일 우선 구조**
   - 휴대폰 폭 고정 + 하단 탭바 4개 → 익숙한 모바일 앱 패턴
   - 아이폰 하단 홈 바 영역(safe-area) 처리 (`--safe-bottom`)
   - 입력칸 16px로 아이폰 자동 확대 방지
2. **색상을 역할 이름으로 관리 (디자인 토큰)**
   - `globals.css`에서 `primary`, `info`, `warning`, `danger` 등으로 정의하고 화면은 이름만 사용
   - 덕분에 크리스마스 테마가 변수 값만 바꿔서 적용됨. 직접 적은 색은 1곳뿐
3. **사용자 흐름을 세심하게 챙김**
   - 참석 버튼 낙관적 업데이트(`useOptimistic`) → 누르는 즉시 반영
   - 뒤로가기가 출발지(홈 / 목록 / 책장)를 기억
   - 모임 작성 중 취소 시 확인 팝업
   - 빈 상태 안내 + "모임 만들기" 버튼, D-day 표시, 멤버 목록에서 본인 카드 최상단
4. **접근성 기본기**
   - `aria-label`, `aria-current`, label–input 연결, 에러 메시지 `aria-describedby`, `sr-only` 사용
5. **개성 있는 화면**
   - "모아보기" 책장 화면(월별 표지, Cormorant Garamond 이탤릭 연도, 반짝이 장식)

---

## 2. 개선할 점

### 🔴 우선순위 높음

**[1] 화면 확대(핀치 줌) 막혀 있음**
- 위치: `app/layout.tsx` → `viewport`의 `maximumScale: 1`, `userScalable: false`
- 문제: 저시력 사용자 불편, 접근성 기준 위반
- 해결: 두 줄 삭제 (자동 확대 방지는 `globals.css`의 16px 규칙이 이미 처리)

**[2] 삭제 확인창이 두 방식으로 섞임**
- 모임 삭제(`MeetingHeaderMenu.tsx`)만 디자인된 Dialog 사용
- 나머지 7곳은 브라우저 기본 `confirm()`:
  - `components/settings/DangerZoneSection.tsx` (탈퇴)
  - `components/settings/InviteLinkPanel.tsx` (초대링크 폐기)
  - `components/settings/PendingApplicantsList.tsx` (가입 거절)
  - `components/meeting/AttendanceSummary.tsx` (참석 기록 삭제)
  - `components/meeting/DiscussionQuestionList.tsx` (발제문 삭제)
  - `components/meeting/DiscussionFileUploader.tsx` (파일 삭제)
  - `components/meeting/MeetingReviews.tsx` (한줄평 삭제)
- 해결: 공통 `ConfirmDialog` 컴포넌트를 만들어 모두 교체

**[3] 로딩 표시 없음**
- `loading.tsx` 파일이 하나도 없음, `components/ui/skeleton.tsx`는 있으나 미사용
- 문제: 탭 이동 시 서버 응답 전까지 화면이 멈춘 것처럼 보임
- 해결: 주요 라우트(홈, 모임 목록, 모임 상세, 멤버, 설정)에 `loading.tsx` + Skeleton 추가
- 참고(백엔드): `app/(app)/members/page.tsx`가 멤버마다 `getMemberHistory`를 개별 호출(N+1) → 멤버 수 늘면 가장 먼저 느려질 화면

**[4] 앱 아이콘 없음 / 상단 바 색 불일치**
- `public/manifest.json`의 `icons: []` → 홈 화면 추가 시 기본 아이콘
- `theme_color`: manifest는 `#0f172a`, `app/layout.tsx` viewport는 `#ffffff`
- 해결: 192px·512px 아이콘 추가, `theme_color` 한 값으로 통일

### 🟡 우선순위 중간

**[5] 모임 상세 화면 정보 순서**
- 현재: 표지 → 공유 버튼(큰 버튼) → 발제 자료 → 참석 여부 → 발제문 → 한줄평
- 제안: 다가오는 모임은 **참석 토글을 표지 바로 아래로**, 공유는 헤더 우측 아이콘으로 이동

**[6] 페이지 제목 규칙이 탭마다 다름**
- 모임·설정: `h1` `text-2xl` ("모임", "설정")
- 홈: 인사말 `text-xl`
- 멤버: 제목 없이 "멤버 N명" 텍스트만
- 제안: 모든 탭 상단에 같은 크기의 제목 규칙 하나로 통일

**[7] 섹션 제목 스타일 제각각**
- "발제 자료", "참석 현황", "발제문 N개" → `<p className="text-sm font-medium">`
- "한줄 평" → `<h2 className="text-sm font-semibold">`
- 모임 폼 섹션 → `text-xs` muted
- 제안: 공통 `SectionTitle`(h2) 컴포넌트로 통일 (스크린리더 제목 탐색도 개선)

**[8] 모서리 둥글기 6~7종 혼재**
- `rounded`(20), `rounded-lg`(22), `rounded-xl`(16), `rounded-md`(14), `rounded-2xl`(9), `rounded-full`(12) 등
- 제안: 카드 = `xl`, 버튼·입력칸 = `lg`, 배지 = `full` 처럼 2~3단계로 정리

**[9] 작은 버튼 크기 — 실제 화면 확인 필요**
- 참석 기록 삭제 X 버튼 `w-5 h-5`(20px), 수정 버튼 `h-7`(28px), 한줄평 공개범위 pill 등
- `globals.css`의 `button { min-height: 44px }`(레이어 밖 전역 규칙)가 우선 적용되어 **폭은 좁고 높이만 44px인 버튼**이 될 가능성 → 개발 서버에서 확인
- 제안: 터치 영역은 44px 확보하되 모양은 의도대로 보이게 정리

**[10] 이모지와 선 아이콘 혼용**
- 📚 📍 📄 🖼️ 이모지 + lucide 아이콘 혼재 → 기기마다 이모지 모양이 달라 통일감 저하
- 제안: lucide 아이콘으로 통일 (`SeasonalIcon` 래핑 구조는 유지)

### 🟢 소소한 다듬기

**[11] 말투 통일** — "저장되었습니다" vs "저장됐어요.", "없습니다" vs "없어요" 혼재 → 해요체로 통일 추천

**[12] 로그인 에러가 영어** — `app/(auth)/login/login-form.tsx`에서 Supabase `error.message`를 그대로 토스트 → 자주 나오는 에러 한국어 매핑

**[13] 테마에서 튀는 색 / 미사용 다크모드**
- `components/meeting/MeetingReviews.tsx`의 익명 배지만 `bg-violet-100 text-violet-700` 하드코딩 → 토큰 색으로 교체
- `globals.css`의 `.dark` 변수는 정의돼 있으나 테마 선택지에 없음 → 추가할지 삭제할지 결정

**[14] 참석자 명단이 접혀 있음** — `AttendanceSummary.tsx`에서 숫자만 보이고 "명단 보기"를 눌러야 함 → 소규모 모임이면 아바타 줄로 바로 노출 고려

---

## 3. 작업 우선순위 (체크리스트)

- [x] 1. 화면 확대 허용 (`app/layout.tsx` 2줄 삭제) — 아주 쉬움
- [x] 2. 앱 아이콘 추가 + `theme_color` 통일 — 쉬움
- [x] 3. 주요 라우트에 `loading.tsx` + Skeleton — 쉬움
- [x] 4. `confirm()` 7곳 → 공통 `ConfirmDialog` — 보통
- [x] 5. 모임 상세: 참석 토글 위로, 공유 버튼 헤더로 — 쉬움
- [x] 6. 모임 상세에 한해 페이지 제목 / 섹션 제목 / 모서리 규칙 통일 — 로컬 검증 완료
- [x] 7. 말투·로그인 에러 문구·아이콘·익명 배지 색 다듬기 — 쉬움
- [x] (확인) 로컬 모바일 320px·390px에서 여백, 글자 크기, 작은 버튼과 하단바 점검. 발제 파일·참석 기록 삭제 및 명단 보기의 터치 영역 보완

## 4. 다음 세션 시작 방법

이 파일을 열고 "디자인 검토 이어서 진행해줘, 체크리스트 1번부터"처럼 요청하면 됩니다.
