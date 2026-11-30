// 2027년 시행계획에 명시된 날짜만 사용한다. 미확정 날짜는 달력/알림에서 제외.
const MOEL = 'https://www.moel.go.kr/news/notice/noticeView.do?bbs_seq=20261100752';
const QNET = 'https://www.q-net.or.kr/man004.do?ARTL_SEQ=5283125&BOARD_ID=Q001&gSite=Q&id=man00402';
const DATAQ = 'https://www.dataq.or.kr/www/accept/schedule.do';

const date = (md) => md ? `2027-${md}` : null;
const schedule = (number, [wa, wae, we, wee, wr, pa, pae, pe, pee, fr]) => ({
  round: `2027년 제${number}회`,
  year: 2027,
  written_apply_start: date(wa), written_apply_end: date(wae),
  written_exam_start: date(we), written_exam_end: date(wee), written_result_date: date(wr),
  practical_apply_start: date(pa), practical_apply_end: date(pae),
  practical_exam_start: date(pe), practical_exam_end: date(pee), final_result_date: date(fr),
});

export const plans2027 = {
  정보처리기사: {
    url: QNET, source: '큐넷 공식 시행계획',
    rows: [
      schedule(1, ['01-18','01-21','02-12','03-02','03-10','03-22','03-25','04-18',null,'06-11']),
      schedule(2, ['04-12','04-15','05-07','05-26','06-02','06-15','06-18','07-10',null,'09-10']),
      schedule(3, ['07-20','07-23','08-13','09-01','09-08','09-21','09-24','11-06',null,'12-31']),
    ],
  },
  정보보안기사: {
    url: MOEL, source: '고용노동부·KCA 시행계획',
    rows: [
      schedule(1, ['01-25','01-28','02-10','03-05','03-12','03-15','03-18','04-10','04-25','05-07']),
      schedule(2, ['05-10','05-14','05-24','06-14','06-18','06-21','06-24','07-24','08-06','08-27']),
      schedule(4, ['08-30','09-02','09-13','10-08','10-15','10-18','10-21','11-13','11-28','12-10']),
    ],
  },
  빅데이터분석기사: {
    url: MOEL, source: '고용노동부·한국데이터산업진흥원 시행계획',
    note: '최종 발표일은 시행계획의 연도 표기가 시험일보다 앞서 있어 공식 정정 확인 후 반영합니다.',
    rows: [
      schedule(14, ['03-08','03-12','04-10',null,'04-30','05-24','05-28','06-26',null,null]),
      schedule(15, ['08-02','08-06','09-04',null,'09-24','10-25','10-29','11-27',null,null]),
    ],
  },
  DAsP: {
    url: DATAQ, source: 'DataQ 공식 일정',
    note: '2027년 공식 일정 미확인 · 2026년 첫 회차 참고: 접수 2/9~2/13, 시험 3/21',
    rows: [],
  },
};

export const scheduleKey2027 = (name, row) => {
  const year = row.year ?? Number(/20\d{2}/.exec(row.round ?? '')?.[0]);
  const round = /(\d+)\s*회/.exec(row.round ?? '')?.[1];
  return year === 2027 && round ? `${name}:${round}` : null;
};

// DB에 동기화되기 전에도 화면에 공식 일정 표시. 기존 DB 행이 있다면 ID를 유지.
export const with2027Schedules = (database = []) => {
  const official = Object.entries(plans2027).flatMap(([name, plan]) =>
    plan.rows.map(row => [scheduleKey2027(name, row), name, plan, row]));
  const keys = new Set(official.map(([key]) => key));
  const matched = new Map();
  const others = database.filter(row => {
    const key = scheduleKey2027(row.certifications?.name, row);
    const name = row.certifications?.name;
    if (row.source === 'qnet' && ['정보보안기사', '빅데이터분석기사', 'DAsP', 'ADsP'].includes(name)) return false;
    if (!keys.has(key)) return true;
    if (!matched.has(key) || row.source === 'manual') matched.set(key, row);
    return false;
  });
  return [...others, ...official.map(([key, name, plan, row]) => {
    const db = matched.get(key);
    const bundledId = `official-2027:${key}`;
    return {
      ...row, id: db?.id ?? bundledId, bundledId, certifications: { name },
      sourceUrl: plan.url, sourceLabel: plan.source, scheduleNote: plan.note, bundledOnly: !db,
    };
  })];
};
