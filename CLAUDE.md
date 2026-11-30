# 자격증 도우미

- 빌드·외부 DB 없는 정적 PWA. 런타임 파일은 `index.html`, `manifest.json`, `sw.js`, `src/`, `icons/`.
- 공식 일정은 `src/data/schedules-2027.mjs`에 출처와 함께 유지. 미확정 날짜는 달력·알림에서 제외.
- 공고 수집·문제 자동생성·서버 푸시 제거. 원격에 저장된 옛 기록은 삭제하지 않았다.
- 고정·진행·로컬 알림은 기기별로 유지. 정적 파일을 변경하면 서비스 워커 버전을 갱신하고 `node --test tests/*.test.mjs`를 실행한다.
