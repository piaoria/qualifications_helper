# 자격증 도우미 (취준이)

[앱 열기](https://piaoria.github.io/qualifications_helper/)

자격증 접수·시험·발표 일정, 달력, 고정, 진행 체크와 알림을 모은 모바일 PWA입니다.
학습 탭에서는 기존에 검수를 마친 문제를 풀 수 있습니다. 신규 공고 수집과 AI 문제 자동 생성은 사용하지 않습니다.

## 일정 갱신

- `src/data/schedules-2027.mjs`: 공식 시행계획과 출처. 확인되지 않은 날짜는 입력하지 않습니다.
- 일정은 웹에 함께 배포되며 GitHub Actions가 Supabase에 별도 동기화합니다. 서버에 행이 생긴 뒤 웹푸시 알림을 설정할 수 있습니다.
- 기존에 저장된 공고와 문제는 삭제하지 않습니다.
- 로컬 미리보기: `python -m http.server 3000`. 테스트: `node --test tests/*.test.mjs`.

변경 내역: [CHANGELOG.md](CHANGELOG.md)
