# 자격증 도우미 (취준이)

[앱 열기](https://piaoria.github.io/qualifications_helper/)

서버 DB 없이 GitHub Pages에서 작동하는 시험 일정 PWA입니다. 시험 일정, 달력, 고정, 진행 체크와 앱을 열 때의 알림을 지원합니다. 고정·진행·알림은 브라우저에 저장되며 기기 간 동기화하지 않습니다.

- 일정 수정: `src/data/schedules-2027.mjs`의 공식 공고와 일정. 바꾼 뒤 `sw.js`의 캐시 버전을 갱신합니다.
- DAsP처럼 공식 날짜가 확인되지 않은 회차는 달력·알림에 임의로 넣지 않습니다.
- 공고, AI 학습, 서버 푸시와 Supabase 연결 및 데이터 수집 작업은 앱에서 제거했습니다. 기존 원격 데이터는 삭제하지 않았습니다.
- 로컬 미리보기: `python -m http.server 3000`. 테스트: `node --test tests/*.test.mjs`.
