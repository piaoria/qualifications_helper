// 2027년 시행계획에 명시된 날짜만 사용한다. 미확정 날짜는 달력/알림에서 제외.
const MOEL = 'https://www.moel.go.kr/news/notice/noticeView.do?bbs_seq=20261100752';
const QNET = 'https://www.q-net.or.kr/man004.do?ARTL_SEQ=5283125&BOARD_ID=Q001&gSite=Q&id=man00402';
const DATAQ = 'https://www.dataq.or.kr/www/board/view.do?bbsKey=eyJiYnNhdHRyU2VxIjoxLCJiYnNTZXEiOjU4ODA2NH0%3D&boardKind=notice';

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
    url: DATAQ, source: 'DataQ 2027년도 시행 공고',
    rows: [
      schedule(14, ['03-08','03-12','04-10',null,'04-30','05-24','05-28','06-26',null,'07-16']),
      schedule(15, ['08-02','08-06','09-04',null,'09-24','10-25','10-29','11-27',null,'12-17']),
    ],
  },
  DAsP: {
    url: DATAQ, source: 'DataQ 2027년도 시행 공고',
    rows: [
      schedule(62, ['02-22','02-26','03-27',null,'04-23']),
      schedule(63, ['08-23','08-27','09-25',null,'10-22']),
    ],
  },
};

// 최근 응시 회차의 결과일과 DAsP 참고 일정도 서버 없이 표시한다.
const recent2026 = [
  { id: 'archive-2026-jeongcheogi-3', year: 2026, round: '2026년 제3회',
    practical_exam_start: '2026-10-25', final_result_date: '2026-12-18',
    certifications: { name: '정보처리기사' } },
  { id: 'archive-2026-boan-4', year: 2026, round: '2026년 제4회',
    practical_exam_start: '2026-11-14', practical_exam_end: '2026-11-29',
    final_result_date: '2026-12-18', certifications: { name: '정보보안기사' } },
  { id: 'archive-2026-bigdata-13', year: 2026, round: '2026년 제13회',
    practical_exam_start: '2026-11-28', final_result_date: '2026-12-18',
    certifications: { name: '빅데이터분석기사' } },
  { id: 'archive-2026-dasp-61', year: 2026, round: '2026년 제61회',
    written_apply_start: '2026-08-14', written_apply_end: '2026-08-21',
    written_exam_start: '2026-09-19', written_result_date: '2026-10-08',
    certifications: { name: 'DAsP' } },
];

export const getExamSchedules = () => [
  ...recent2026,
  ...Object.entries(plans2027).flatMap(([name, plan]) => plan.rows.map(row => ({
    ...row, id: `official-2027:${name}:${/([0-9]+)회/.exec(row.round)[1]}`,
    certifications: { name }, sourceUrl: plan.url, sourceLabel: plan.source, scheduleNote: plan.note,
  }))),
];
