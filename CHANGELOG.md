# CHANGELOG

변경 형식: `[타입] 설명` — 타입: `feat` / `fix` / `style` / `docs` / `refactor` / `chore`

---

## [2026-11-30] — 서버 DB 없는 일정 앱

- GitHub Pages에 일정과 전체 화면 코드를 함께 배포. 첫 로딩 후 오프라인에서도 확인 가능.
- 기존 서버 DB 연결·수집·웹푸시·DB 의존 학습 탭을 제거. 원격 데이터는 보존.
- 일정 고정·진행 체크와 앱을 열 때의 일정 알림은 기기별로 유지.

## [2026-11-30] — 2027 시험 일정 및 기능 정리

- 정보처리기사 1~3회, 정보보안기사 1·2·4회, 빅데이터분석기사 14·15회 공식 시행계획 반영.
- DAsP 2027 날짜와 빅데이터분석기사 최종 발표일은 공식 확인 전까지 알림/달력에 넣지 않음.
- 공고 탭·수집·새 알림 제거, AI 문제 자동 생성 제거. 기존 DB 및 검수된 문제 풀이 유지.

## [2026-08-25] — 접수 일정 D-day 기준 통일

### fix
- 필기·실기 접수 기간의 D-day를 접수 종료일이 아닌 **접수 시작일** 기준으로 변경
- 대시보드·일정 정렬·타임라인·로컬 알림·서버 웹푸시에 동일 기준 적용

### chore
- SW 캐시 `qh-v25` → `qh-v26`

---

## [2026-06-18] — 학습 탭: AI 생성 문제 풀이 (필기/실기)

### feat
- **문제 은행**: `quiz_questions` 테이블 추가 — 필기/실기 4지선다 + 해설, `reviewed` 검수 플래그(통과분만 앱 노출)
- **생성**: `collect.mjs` `collectQuiz()` — Gemini(2.0 Flash, 무료 티어)로 종목·유형별 부족분만 생성 → `reviewed=false` 저장
  - 자정 KST 워크플로 `quiz.yml`(15:00 UTC), `QUIZ_ONLY=1` + `GEMINI_API_KEY` 시크릿 필요
  - `QUIZ_CERTS`로 종목 한정 (현재 ADsP)
- **학습 탭(📖)**: 하단 nav 추가 — 종목→필기/실기 선택→문제 풀이, 보기 즉시 채점·해설, 결과 정답률
  - `quizService` / `QuizRunner` / `QuizPage`, 캐시 `qh-v25`

---

## [2026-06-18] — 저장소 영구화 (로컬 데이터 유실 방지)

### fix
- `navigator.storage.persist()` 요청 추가 — 설치형 PWA에서 고정·알림·진행상태가
  저장소 정리로 사라지던 현상 방지. 캐시 `qh-v24`

---

## [2026-06-18] — 알림 중복 제거 (A/B 동시 발송 방지)

### fix
- 서버 푸시(B) 구독 중이면 앱 열 때 로컬 검사(A)를 건너뜀 — 같은 알림 2번 뜨던 문제 해결
  - `pushService.isPushActive()` 추가 / 캐시 `qh-v23`

---

## [2026-06-18] — 알림함(헤더 🔔) — 받은 알림 다시보기

### feat
- 헤더 우측 **🔔 알림함 버튼 + 안 읽음 뱃지** → 바텀시트로 받은 알림 목록 확인
  - `notifyStore`(IndexedDB) — A(페이지)·B(SW push) 알림을 한 곳에 기록
  - `NotifyInbox` 컴포넌트 — 목록/상대시간/모두 지우기, 닫을 때 읽음 처리
  - 캐시 `qh-v22`

---

## [2026-06-18] — 마감 알림(🔔) — 로컬(A) + 서버 푸시(B)

### feat
- **알림 토글(🔔)**: 일정/공고 카드에 종 버튼 추가 (핀과 동일 패턴)
  - `alarmService` — localStorage에 `{ days: D-N }` 저장
- **로컬 알림(A)**: 앱 열 때 임박 일정 검사 → 시스템 알림 (`notifyService`, 서버 불필요)
- **서버 푸시(B)**: 앱 닫혀 있어도 발송
  - `pushService` — VAPID 구독 → `push_subscriptions` 저장, 알림 대상 `alarm_targets` 동기화
  - `sw.js` — `push` / `notificationclick` 핸들러 (캐시 `qh-v21`)
  - Edge Function `send-reminders` — 매일 cron, D-N 항목 push 발송
  - 스키마: `push_subscriptions`, `alarm_targets` 추가

### 설정 필요 (B 활성화)
- `VAPID_PUBLIC_KEY`(config.js) + Edge Function 시크릿/배포 — `supabase/functions/send-reminders/README.md`

---

## [2026-06-18] — 페이로드 절감(raw 제외) + 앱 셸 스크롤 분리

### perf
- 조회에서 `raw` JSONB 컬럼 제외(프런트 미사용) — 공고/시험 조회 응답 용량 대폭 감소(수 MB↓)
  - `jobService`/`certificationService` 필요한 컬럼만 select

### fix
- 앱 셸 구조로 전환: **헤더·하단 nav 고정 + 본문(.app__view)만 스크롤** (기존엔 문서 전체 스크롤 + nav만 fixed)

### chore
- SW 캐시 `qh-v19` → `qh-v20`

---

## [2026-06-18] — 홈 섹션 라벨 높이 통일

### fix
- 개수 칩 유무로 섹션 라벨 높이가 달라(라벨~카드 간격 불일치)지던 문제 — `min-height`로 통일, 간격 정돈

### chore
- SW 캐시 `qh-v18` → `qh-v19`

---

## [2026-06-18] — 텍스트 레이아웃 다듬기 (홈 중심)

### style
- 홈 히어로/행 타이포 정리: 줄높이·자간·여백 조정, 제목 강조, 숫자 정렬(tabular-nums)
- 섹션 간격 통일, 페이지 타이틀 강조, "필기시험까지" 띄어쓰기 정리

### chore
- SW 캐시 `qh-v17` → `qh-v18`

---

## [2026-06-18] — 핀을 '고정' 토글 칩으로

### style
- 애매하던 핀 아이콘 → **명확한 토글 칩**(`고정` ↔ `고정됨`)으로 교체
- (홈 메인은 고정 항목 중 가장 임박한 것을 하이라이트 — 유지)

### chore
- SW 캐시 `qh-v16` → `qh-v17`

---

## [2026-06-18] — 홈 메인=고정 우선 + 핀 비주얼 리디자인

### feat
- 홈 메인 카드(히어로)를 **내가 고정한 항목 우선**으로 (없을 때만 가장 임박한 것)
  - "가까운 일정"보다 "내가 선택/지원한 일정"을 더 중요하게 노출
  - 히어로에 핀 토글 추가

### style
- 핀 강조를 왼쪽 바 → **따뜻한 톤 카드 + 비스듬히 꽂힌 압정(rotate)** 으로 재디자인

### chore
- SW 캐시 `qh-v15` → `qh-v16`

---

## [2026-06-17] — 핀 UI 개선 (모바일)

### style
- 핀 버튼을 네모 박스 → **테두리 없는 아이콘**(터치 영역 32px, 고정 시 코랄)
- 고정된 카드/행에 **왼쪽 코랄 강조선**으로 상태를 한눈에
- SW 캐시 `qh-v14` → `qh-v15`

---

## [2026-06-17] — 단계 단순 토글 + 핀(고정) 기능

### feat
- **핀(고정)**: 일정/공고를 고정하면 어느 페이지든 **상단 노출** (`pinService`, localStorage)
  - 홈 상단 "고정" 섹션 + 일정/공고 목록 고정 우선 정렬
  - 정렬(가까운 순)이 밀어내도 중요한 항목을 사용자가 직접 상단 유지
- 단계 타임라인을 **단순 토글**(미입력 ↔ ✓합격)로 변경 (불합격 ✕ 단계 제거)

### chore
- SW 캐시 `qh-v13` → `qh-v14`

---

## [2026-06-17] — 홈 히어로/타임라인 라벨 위치 재정렬

### style
- 홈 히어로: 좌(유형·이름·다음단계) / 우(큰 D-day) 좌우 분리로 가독성 개선
- 타임라인 `필기`/`실기` 라벨을 좌측 옆 → **줄 위 헤더**로 이동 (단계 칸 넓게)

### chore
- SW 캐시 `qh-v12` → `qh-v13`

---

## [2026-06-17] — 홈 대시보드 개선 (히어로 + compact 목록)

### feat
- 홈을 **가장 임박 1건 히어로**(큰 D-day + 유형 태그 + 다음 단계) + **나머지 한 줄 compact 목록**으로 재구성
  - 행마다 유형 아이콘(자격증/공고) + 제목 + 부제 + D-day → 한눈에 스캔
  - 공고는 행/히어로 클릭 시 원문 링크

### refactor
- 미사용 `ExamItem.js` 제거 (홈 카드 → Hero/Row로 대체)

### fix
- 긴 자격증명/제목이 카드 헤더를 넘쳐 깨지던 문제 (`card__title` 말줄임)
- 타임라인 단계 라벨/날짜 줄바꿈 방지(`white-space: nowrap`, `min-width: 0`)

### chore
- SW 캐시 `qh-v11` → `qh-v12`

---

## [2026-06-17] — 단계 타임라인 6단계 + 2줄 레이아웃

### feat
- 단계 타임라인을 **6단계**로 정정 (필기 접수·시험·발표 / 실기 접수·시험·발표)
  - 기존 4단계 + 부정확한 날짜 매핑 → 실제 컬럼 기준으로 정확히 매핑
  - **필기/실기 2줄 그룹** 레이아웃으로 정렬 (실기 없으면 줄 생략)
- nextMilestone 라벨 `최종발표` → `실기발표` 통일

### chore
- SW 캐시 `qh-v10` → `qh-v11`

---

## [2026-06-17] — 다음단계 D-day + 타임라인 정렬 + 달력 기간막대

### feat
- **동적 다음단계 D-day**: 시험일 고정이 아니라 다가오는 단계(필기접수→필기시험→필기발표→실기접수→실기시험→최종발표)까지 자동 표시 (`utils/exam.js` nextMilestone)
  - 홈/일정 카드에 `필기시험 D-3` 형태로 라벨+D-day, 모두 지나면 `종료`
- **일정 타임라인 정렬**: 가장 가까운 일정이 위로, 지난 일정은 맨 아래
- **단계 타임라인**: 실기 없는 자격증(ADsP/DAsP 등)은 실기 칸을 빈 칸으로 둠
- **달력 기간 막대**: 접수기간 등 다일 일정을 막대로 표시 (단일일은 점 유지), 상세는 기간 내 모든 날에 노출

### chore
- SW 캐시 `qh-v9` → `qh-v10`

---

## [2026-06-17] — CI 액션 버전 갱신

### chore
- GitHub Actions Node20 경고 대응: `checkout@v4→v5`, `setup-node@v4→v5`(collect/deploy)
- 수집 스크립트 런타임 Node `20 → 22`(LTS)

---

## [2026-06-17] — ADsP/DAsP 일정 + 달력 UI 개선

### feat
- **ADsP·DAsP 자격증 일정 추가** (dataq.or.kr 2026 공식 일정, 수동 입력)
  - ADsP 4회차, DAsP 2회차 / 단일 시험(실기 없음)
  - `collect.mjs` 자동 시드(`ensureCert`): 종목이 없으면 자동 생성
- **달력 UI 개선**: 색상 범례(접수/시험/발표/마감) + "오늘" 버튼 + 상세에 요일 표기

### chore
- SW 캐시 `qh-v8` → `qh-v9`

> ⚠️ ADsP/DAsP 날짜는 dataq.or.kr 기준으로 입력 — 시행처 공고와 한 번 대조 권장.
> 적용: 다음 수집(collect) 실행 시 종목 시드 + 일정 반영됨.

---

## [2026-06-17] — 사람인 공고 수집기 추가

### feat
- `scripts/collect.mjs`에 **사람인 공식 Open API 수집기**(`collectSaramin`) 추가
  - `job_filters` 재사용(키워드/지역), **실제 마감일(expiration-date) → due_date 채움**
  - `SARAMIN_ACCESS_KEY` 없으면 자동 건너뜀(graceful skip)
  - `source='saramin'`, on_conflict `source,external_id`로 원티드와 분리
- `collect.yml`에 `SARAMIN_ACCESS_KEY` 시크릿 전달 추가

> ⚠️ 사람인 Open API엔 "대기업/공채" 전용 필터 파라미터가 없음(직무/키워드/지역/마감일 검색).
> 게시일(posting-date)은 `raw`에 보존 — 카드 표기하려면 `posted_at` 컬럼 추가 고려.

---

## [2026-06-17] — 공고 필터/메타 + 폰 프레임 + 탭 스와이프

### feat
- **공고 직무 필터**: 데이터 기반 직무 칩(가로 스크롤) + 기존 전체/관심 세그먼트와 조합
- **공고 메타 표시**: 총 개수(`총 N건`) + 정렬 기준(`최근 등록순`)
- **카드 등록일**: `fetched_at`을 "등록 YYYY.MM.DD"로 표기, `due_date` 없으면 "상시 채용"
- **탭 스와이프**: 좌우 제스처로 홈/일정/공고 이동 (가로 제스처만 인식)

### refactor
- `jobService`: 정렬을 `due_date` → `fetched_at` 최신순 (원티드 공고는 due_date가 NULL)

### style
- 데스크톱에서 모바일 폭을 '폰처럼' 보이게 양옆 테두리 + 그림자 (480px↑)

### chore
- SW 캐시 `qh-v7` → `qh-v8`

> ⚠️ 한계: 원티드 목록 API는 게시일을 주지 않아 등록일은 수집시각(`fetched_at`) 기준.
> 정확한 최초 게시일/등록순을 원하면 `job_postings.created_at`(최초 insert 1회) 컬럼 추가 필요.

---

## [2026-06-17] — 로고 도트 통일 + 로딩 스켈레톤 + FAB 정리

### feat
- 데이터 로딩 중 **카드 스켈레톤(시머)** 표시 (`LoadingState`) — "불러오는 중…" 텍스트 대체
  - `prefers-reduced-motion` 시 애니메이션 정지

### style
- 헤더 마스코트를 인라인 SVG(벡터) → 아이콘 PNG(도트)로 교체해 아이콘과 통일

### chore
- 동작 없던 우측 하단 FAB(+) 버튼 제거 (HTML + CSS), SW 캐시 `qh-v6` → `qh-v7`

---

## [2026-06-17] — 앱 이름 '취준이' + 마스코트

### feat
- 앱 이름 `취준 일정 헬퍼` → **취준이** (`index.html` 제목/로고, `manifest.json`)
- 안경 쓴 와들디 마스코트 (도트 픽셀아트, 인라인 SVG)
- 로고를 한글 도트 폰트 **갈무리(Galmuri11)** 로 픽셀 렌더링
- 앱 아이콘(192/512)을 마스코트 픽셀아트로 교체 (투명 배경)
  - `scripts/gen-icons.mjs`: 의존성 없이 Node 내장 zlib로 PNG 직접 생성
  - manifest 아이콘 용도 `any maskable` → `any` (투명 배경에 맞춤)

### chore
- SW 캐시 `qh-v5` → `qh-v6`

---

## [2026-06-17] — 하단 nav + 자격증 단계 타임라인 (사용성 우선)

### feat
- **하단 네비게이션**: 상단 텍스트 탭 → 하단 아이콘 nav (홈/일정/공고 3개)
  - 달력·자격증을 '일정' 하나로 통합
- **자격증 단계 타임라인**: 필기지원 → 필기합격 → 실기지원 → 실기합격
  - 날짜로 자동 진행 표시 + 단계 탭하여 합격/불합격 수동 보정
  - `src/components/CertTimeline.js`, `src/services/progressService.js`(localStorage)
- **일정 페이지**: `src/pages/SchedulePage.js` — 세그먼트(타임라인/달력) 전환

### refactor
- `CalendarPage.js`: 달력 렌더를 `mountCalendar(root, exams, jobs)`로 추출해 재사용
- `ExamPage.js` 제거 (자격증 탭 → 일정 타임라인으로 흡수)

### chore
- SW 캐시 `qh-v4` → `qh-v5`

---

## [2026-06-17] — 달력 + UX 개선

### feat
- **달력 탭 추가**: 월별 달력에 일정 표시 + 날짜 탭 시 상세
  - `src/utils/calendar.js`: 월 그리드 생성, 시험/공고 → 이벤트 변환
  - `src/pages/CalendarPage.js`: 달 이동, 오늘/선택일 강조, 색 점 마커
  - 이벤트 색: 시험(코랄)/접수(앰버)/발표(틸)/마감(레드)
- **공고 탭 필터**: 전체 / 관심(북마크) 세그먼트 컨트롤
- 탭 구성: 홈 / 달력 / 공고 / 자격증
- Icon: calendar, chevronLeft/Right 추가

### chore
- SW 캐시 v4

---

## [2026-06-17] — 자격증 일정 정확도 보정

### fix
- 빅데이터분석기사·정보보안기사는 큐넷(인력공단) API에 없는 별도 시행 종목 확인
  - 빅데이터분석기사: 데이터자격검정, 연 2회(제12·13회)
  - 정보보안기사: KCA 시행, 정기 기사와 다른 일정
- 두 종목 2026 실제 일정을 `MANUAL_SCHEDULES`로 직접 입력, 큐넷 매칭에서 제외
- 수동 종목의 기존 오염(정기 기사) 행 자동 삭제
- PostgREST 일괄 upsert 위해 행 컬럼 정규화

### chore
- sync_logs 디버그용 읽기 정책 제거(원복)
- collect.yml 임시 트리거 제거

### 결과 (검증)
- 정보처리기사(큐넷) + 빅데이터/정보보안(수동) = 종목별 정확한 일정 8건

---

## [2026-06-17] — 데이터 수집 스크립트 연결

### feat
- `scripts/collect.mjs`: 큐넷(자격증 일정) + 원티드(공고) 수집기
  - service_role로 Supabase upsert, DRY_RUN 로컬 테스트 모드
- `.github/workflows/collect.yml`: 매일 06:00 KST 자동 수집 + 수동 실행

### 설계 결정 (변경)
- **스케줄러: Supabase pg_cron → GitHub Actions cron** (Edge Function 배포 불필요, 퍼블릭 repo 무료)

### API 스펙 확인
- 큐넷: `apis.data.go.kr/B490007/qualExamSchd/getQualExamSchdList` (implYy, qualgbCd=T, jmCd / doc·prac 일자 필드)
- 원티드: `wanted.co.kr/api/chaos/navigation/v1/results` (job_group_id=518, job_ids=669=Frontend)

### 검증
- 원티드 dry-run 통과: 100건 수신 → 49건 매칭 (프론트·서울·경력≤3)

### 필요 (1회 수동) — 완료
- GitHub Secret 2개: `SUPABASE_SERVICE_ROLE_KEY`, `DATA_GO_KR_KEY` 등록
- data.go.kr "국가자격 시험일정 조회" 활용신청 → 키 발급

### 첫 수집 결과 (검증 완료)
- 원티드 공고 50건 수집
- 큐넷 자격증 일정 9건 수집 (정보처리기사 정기 1·2·3회 등)

### 큐넷 API 동작 정리 (디버깅 끝에 확정)
- numOfRows 최대 50 → 페이지네이션 필요
- 응답 구조는 `json.body.items` (response 래퍼 없음)
- 이 API는 **등급별(기사/산업기사/기능사) 정기시험 일정**만 제공 (종목 구분 없음)
  → cert.category('기사')로 매칭
- 같은 회차 중복 반환 → (종목,회차) dedup 후 upsert
- **주의**: 빅데이터분석기사·정보보안기사는 실제로 별도 일정일 수 있어
  정기 기사 일정으로 채워진 값은 부정확할 수 있음 (추후 종목별 소스 검토)

---

## [2026-06-17] — 마스코트 단순화 + 아이콘화 (이모지 제거)

### feat
- `src/components/Icon.js`: 라인 아이콘 세트(SVG) — bell/cap/briefcase/bookmark/link/x/inbox/alert/plus
- 마스코트 미니멀 리디자인: 둥근 네모 + 점 눈 2개 (적은 도트)

### refactor
- 모든 이모지 → 라인 아이콘 교체 (페이지 타이틀/공고 버튼/빈 상태/FAB)
- 버튼·타이틀·빈상태 아이콘 정렬 CSS

### chore
- SW 캐시 v3

---

## [2026-06-17] — UI 컨셉 적용 (Claude 감성 + 도트)

### feat
- 디자인 컨셉 확정: 크림/코랄 팔레트 + 도트(픽셀) 감성
- `assets/mascot.png`: 오리지널 도트 마스코트 (헤더에 표시)
- `tools/generate-mascot.mjs`: 의존성 없는 마스코트 생성기
- `src/styles/main.css` 전면 리스킨
  - 폰트 Pretendard (CDN)
  - 메인 컬러 `--brand` 단일 토큰 → 나머지 color-mix 자동 파생 (교체 쉬움)
  - 도트 배경 패턴, 각진 뱃지/FAB, 마스코트 pixelated

### chore
- manifest/theme-color 크림(#f5f4ee)으로
- SW 캐시 버전 v2 (새 스타일 반영)

### 참고
- Anthropic 마스코트 직접 복제 대신 동일 감성의 오리지널 캐릭터 제작 (상표 회피)

---

## [2026-06-17] — PWA 완성 (오프라인 + 설치)

### feat
- `sw.js`: Service Worker (앱 셸 캐시, Supabase는 네트워크 우선)
- `src/app.js`: Service Worker 등록 추가
- `icons/icon-192.png`, `icon-512.png`: 앱 아이콘 생성
- `tools/generate-icons.mjs`: 의존성 없는 아이콘 생성기 (Node zlib)
- `manifest.json`: 아이콘 purpose "any maskable" 추가

### 결과
- 이제 "홈 화면에 추가" 설치 가능 (오프라인 동작)

---

## [2026-06-17] — GitHub Pages 배포 설정

### ci
- `.github/workflows/deploy.yml`: master push 시 GitHub Pages 자동 배포
- 빌드 없는 정적 사이트 → 루트 전체 업로드
- 모든 경로 상대경로라 서브경로(/qualifications_helper/)에서도 동작

### 필요 (1회 수동) — 완료
- 저장소 public 전환 (private는 Pages 유료)
- Settings → Pages → Source = "GitHub Actions"
- Settings → Actions → Workflow permissions = Read and write

### 배포 완료
- 라이브: https://piaoria.github.io/qualifications_helper/
- index/JS/CSS/manifest 전부 정상 로드 확인

---

## [2026-06-17] — 와이어프레임 UI 구현

### feat
- `index.html`: 앱 셸 (헤더 / 탭 네비 / 뷰 / FAB)
- `manifest.json`: PWA 매니페스트
- `src/styles/main.css`: 와이어프레임 스타일 (모바일 퍼스트, 점선 박스)
- `src/app.js`: 탭 라우팅 (대시보드/공고/자격증)
- 컴포넌트: `DdayBadge`, `ExamItem`, `JobCard`, `EmptyState`
- 페이지: `DashboardPage`, `ExamPage`, `JobPage`
- 유틸: `date.js`(D-day 계산), `dom.js`(html/esc 헬퍼)

### 확인
- 로컬 서빙 정상 (npx serve)
- 전체 JS 문법 체크 통과
- 자격증 종목 3개 DB→화면 표시 확인

### 참고
- Python 미설치(스토어 더미) → 로컬 서버는 `npx serve` 사용
- 아이콘(icons/) 미생성 → PWA 설치용 추후 추가

---

## [2026-06-17] — Supabase 프론트 연동

### feat
- `src/config.js`: Supabase URL + anon key
- `src/services/supabaseClient.js`: supabase-js 클라이언트 (CDN ESM)
- `src/services/certificationService.js`: 자격증/시험일정 조회
- `src/services/jobService.js`: 공고 조회 + 북마크/숨김 토글

### 확인
- Supabase 프로젝트 생성 (region: ap-northeast-2)
- schema.sql 실행 완료 → 테이블 5종 + 초기 자격증 3종목 생성
- anon key 연결 테스트 통과 (REST 읽기 OK)

---

## [2026-06-16] — DB 스키마 & 아키텍처 확정

### feat
- `db/schema.sql` 추가: Supabase 테이블 5종
  - `certifications` (자격증 종목 마스터)
  - `exam_schedules` (큐넷 시험 회차별 일정, 필기/실기)
  - `job_filters` (원티드 공고 수집 조건)
  - `job_postings` (채용 공고, 북마크/숨김)
  - `sync_logs` (스케줄러 실행 로그)
  - RLS 정책 + updated_at 트리거 포함

### chore
- `.gitignore` 추가
- `.claude/settings.json` 권한/훅 설정

### 설계 결정 (변경)
- **데이터 저장: localStorage → Supabase 전환** (자동 수집/알림 위해 백엔드 필요)
- 배포: GitHub Actions → GitHub Pages (정적, HTTPS)
- 알림 방식: 푸시 X, "열면 최신" pull 방식
- 데이터 소스: 큐넷(공공데이터포털 API), 원티드(비공식 API)
- 타겟 자격증: 정보처리기사, 빅데이터분석기사, 정보보안기사

---

## [2026-06-16] — 프로젝트 초기화

### docs
- `CLAUDE.md` 작성: 프로젝트 규칙, 디렉터리 구조, 컴포넌트 원칙, 기능 우선순위 정의
- `README.md` 작성: 프로젝트 소개, 기술 스택, UI 와이어프레임, 시작 방법
- `CHANGELOG.md` 생성

### 설계 결정 (Claude와 협의)
- 기술 선택: Vanilla JS + PWA (프레임워크 없이 학습 부담 최소화)
- 데이터 저장: localStorage 우선 (MVP 단계), IndexedDB는 추후 전환
- UI 방침: 모바일 퍼스트, 와이어프레임 스타일, 컴포넌트/서비스/페이지 레이어 분리
- 기능 우선순위: 자격증 일정 → 채용공고 → 대시보드 → PWA → 푸시 알림
