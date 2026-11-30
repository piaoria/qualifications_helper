// 자격증 시험 일정 수집 및 공식 시행계획 동기화
// GitHub Actions cron에서 실행. service_role 키로 Supabase에 upsert.
//
// 필요 env:
//   SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, DATA_GO_KR_KEY
//   DRY_RUN=1 이면 DB 쓰기 없이 콘솔 출력만 (로컬 테스트용)

import { plans2027, scheduleKey2027 } from '../src/data/schedules-2027.mjs';

const {
  SUPABASE_URL,
  SUPABASE_SERVICE_ROLE_KEY,
  DATA_GO_KR_KEY,
  DRY_RUN,
} = process.env;

const dry = DRY_RUN === '1';

// ---- Supabase REST 헬퍼 ----
const sb = (path, init = {}) =>
  fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });

const upsert = async (table, rows, onConflict) => {
  if (rows.length === 0) return 0;
  if (dry) {
    console.log(`[DRY] ${table} upsert ${rows.length}건`, JSON.stringify(rows[0]).slice(0, 200));
    return rows.length;
  }
  const res = await sb(`${table}?on_conflict=${onConflict}`, {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(rows),
  });
  if (!res.ok) throw new Error(`${table} upsert 실패 ${res.status}: ${await res.text()}`);
  return rows.length;
};

const logSync = async (source, status, count, error) => {
  if (dry) return;
  await sb('sync_logs', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify([{ source, status, items_fetched: count, error_message: error ?? null }]),
  }).catch(() => {});
};

// 자격증 종목이 없으면 추가 (수동 일정 종목 자동 시드). 이미 있으면 무시.
const ensureCert = async (name) => {
  const r = await sb(`certifications?select=id&name=eq.${encodeURIComponent(name)}`);
  if (!r.ok) throw new Error(`자격증 확인 실패: ${r.status}`);
  const existing = await r.json();
  if (Array.isArray(existing) && existing.length) return;
  if (dry) {
    console.log(`[DRY] certification 추가: ${name}`);
    return;
  }
  const created = await sb('certifications', {
    method: 'POST',
    headers: { Prefer: 'return=minimal' },
    body: JSON.stringify([{ name, is_active: true }]),
  });
  if (!created.ok) throw new Error(`자격증 추가 실패(${name}): ${created.status}`);
  console.log(`certification 추가: ${name}`);
};

// YYYYMMDD → YYYY-MM-DD (빈 값이면 null)
const toDate = (s) => {
  if (!s || String(s).length < 8) return null;
  const v = String(s);
  return `${v.slice(0, 4)}-${v.slice(4, 6)}-${v.slice(6, 8)}`;
};

// ============================================================
// 1. 큐넷 — 국가자격 시험일정
// ============================================================
// 큐넷(인력공단) API에 없는 별도 시행 종목의 2026 일정 (직접 입력).
// 출처: 데이터자격검정 / KCA 공고 기준. 연 1회 갱신 필요.
const MANUAL_SCHEDULES = {
  빅데이터분석기사: [
    {
      round: '2026년 제12회', year: 2026,
      written_apply_start: '2026-03-03', written_apply_end: '2026-03-09',
      written_exam_start: '2026-04-04', written_result_date: '2026-04-24',
      practical_apply_start: '2026-05-18', practical_apply_end: '2026-05-22',
      practical_exam_start: '2026-06-20', final_result_date: '2026-07-10',
    },
    {
      round: '2026년 제13회', year: 2026,
      written_apply_start: '2026-08-03', written_apply_end: '2026-08-07',
      written_exam_start: '2026-09-05', written_result_date: '2026-09-23',
      practical_apply_start: '2026-10-26', practical_apply_end: '2026-10-30',
      practical_exam_start: '2026-11-28', final_result_date: '2026-12-18',
    },
  ],
  정보보안기사: [
    {
      round: '2026년 제1회', year: 2026,
      written_apply_start: '2026-01-26', written_apply_end: '2026-01-29',
      written_exam_start: '2026-02-09', written_exam_end: '2026-03-06', written_result_date: '2026-03-13',
      practical_apply_start: '2026-03-16', practical_apply_end: '2026-03-19',
      practical_exam_start: '2026-04-11', practical_exam_end: '2026-04-26', final_result_date: '2026-05-08',
    },
    {
      round: '2026년 제2회', year: 2026,
      written_apply_start: '2026-05-11', written_apply_end: '2026-05-14',
      written_exam_start: '2026-05-22', written_exam_end: '2026-06-15', written_result_date: '2026-06-19',
      practical_apply_start: '2026-06-22', practical_apply_end: '2026-06-25',
      practical_exam_start: '2026-07-25', practical_exam_end: '2026-08-09', final_result_date: '2026-08-28',
    },
    {
      round: '2026년 제4회', year: 2026,
      written_apply_start: '2026-08-31', written_apply_end: '2026-09-03',
      written_exam_start: '2026-09-14', written_exam_end: '2026-10-08', written_result_date: '2026-10-16',
      practical_apply_start: '2026-10-19', practical_apply_end: '2026-10-22',
      practical_exam_start: '2026-11-14', practical_exam_end: '2026-11-29', final_result_date: '2026-12-18',
    },
  ],
  // 데이터자격검정(dataq.or.kr) — 단일 시험(실기 없음). 출처: 공식 시행일정.
  ADsP: [
    { round: '2026년 제48회', year: 2026, written_apply_start: '2026-01-05', written_apply_end: '2026-01-09', written_exam_start: '2026-02-07', written_result_date: '2026-03-06' },
    { round: '2026년 제49회', year: 2026, written_apply_start: '2026-04-13', written_apply_end: '2026-04-17', written_exam_start: '2026-05-17', written_result_date: '2026-06-05' },
    { round: '2026년 제50회', year: 2026, written_apply_start: '2026-07-06', written_apply_end: '2026-07-10', written_exam_start: '2026-08-08', written_result_date: '2026-08-28' },
    { round: '2026년 제51회', year: 2026, written_apply_start: '2026-09-28', written_apply_end: '2026-10-02', written_exam_start: '2026-10-31', written_result_date: '2026-11-20' },
  ],
  DAsP: [
    { round: '2026년 제60회', year: 2026, written_apply_start: '2026-02-09', written_apply_end: '2026-02-13', written_exam_start: '2026-03-21', written_result_date: '2026-04-10' },
    { round: '2026년 제61회', year: 2026, written_apply_start: '2026-08-14', written_apply_end: '2026-08-21', written_exam_start: '2026-09-19', written_result_date: '2026-10-08' },
  ],
};

const collectQnet = async () => {
  if (!DATA_GO_KR_KEY) {
    console.log('DATA_GO_KR_KEY 없음 → 큐넷 수집 건너뜀');
    return;
  }
  const certRes = await sb('certifications?select=id,name,category&is_active=eq.true');
  if (!certRes.ok) throw new Error(`자격증 조회 실패: ${certRes.status}`);
  const certs = await certRes.json();
  const year = new Date().getFullYear();

  // 키 형태 자동 판별: 이미 인코딩된 키(% 포함)면 그대로, 아니면 인코딩
  const keyParam = DATA_GO_KR_KEY.includes('%') ? DATA_GO_KR_KEY : encodeURIComponent(DATA_GO_KR_KEY);

  // 올해+내년 일정 수집 (numOfRows 최대 50 → 페이지네이션)
  const PAGE = 50;
  let items = [];
  for (const yy of [year, year + 1]) {
    for (let pageNo = 1; pageNo <= 40; pageNo++) {
      const url =
        `http://apis.data.go.kr/B490007/qualExamSchd/getQualExamSchdList` +
        `?serviceKey=${keyParam}` +
        `&dataFormat=json&numOfRows=${PAGE}&pageNo=${pageNo}&implYy=${yy}&qualgbCd=T`;
      const res = await fetch(url);
      const text = await res.text();
      let json;
      try {
        json = JSON.parse(text);
      } catch {
        throw new Error(`큐넷 응답이 JSON 아님(키 미인증 가능): "${text.slice(0, 80)}"`);
      }
      // 응답 구조: { header, body: { items: [...] | { item: [...] } } }
      const body = json?.body ?? json?.response?.body;
      const got = body?.items?.item ?? body?.items ?? [];
      const arr = Array.isArray(got) ? got : got ? [got] : [];
      items.push(...arr);
      if (arr.length < PAGE) break; // 마지막 페이지
    }
  }

  // 이 API는 등급별(기사/산업기사/기능사) 정기시험 일정만 제공 (종목 구분 없음).
  // description 예: "국가기술자격 기사 (2026년도 제3회)" → 등급 "기사" 추출
  const gradeOf = (desc) => {
    const m = /국가기술자격\s+(\S+?)\s*\(/.exec(desc || '');
    return m ? m[1] : '';
  };

  const now = new Date().toISOString();
  const rows = [];

  for (const cert of certs) {
    const manual = MANUAL_SCHEDULES[cert.name];
    if (manual) {
      // 큐넷 API에 없는 종목(별도 시행) → 직접 입력한 일정 사용
      for (const m of manual) {
        rows.push({ certification_id: cert.id, source: 'manual', raw: { manual: true }, fetched_at: now, ...m });
      }
    } else {
      // 정기검정 따르는 종목(예: 정보처리기사) → 큐넷 등급 매칭
      const grade = cert.category || '기사';
      const matched = items.filter((it) => gradeOf(it.description) === grade);
      for (const it of matched) {
        if (Number(it.implYy) === 2027 && plans2027[cert.name]?.rows.length) continue;
        rows.push({
          certification_id: cert.id,
          source: 'qnet',
          round: it.description || `${it.implYy} ${it.implSeq}회`,
          year: Number(it.implYy) || null,
          written_apply_start: toDate(it.docRegStartDt),
          written_apply_end: toDate(it.docRegEndDt),
          written_exam_start: toDate(it.docExamStartDt),
          written_exam_end: toDate(it.docExamEndDt),
          written_result_date: toDate(it.docPassDt),
          practical_apply_start: toDate(it.pracRegStartDt),
          practical_apply_end: toDate(it.pracRegEndDt),
          practical_exam_start: toDate(it.pracExamStartDt),
          practical_exam_end: toDate(it.pracExamEndDt),
          final_result_date: toDate(it.pracPassDt),
          raw: it,
          fetched_at: now,
        });
      }
    }
  }

  // (certification_id, round) 중복 제거 — API가 같은 회차를 여러 번 반환
  const seen = new Map();
  for (const r of rows) seen.set(`${r.certification_id}|${r.round}`, r);
  // 모든 행을 동일 컬럼 셋으로 정규화 (PostgREST 일괄 upsert는 키 구성이 같아야 함)
  const COLS = [
    'certification_id', 'source', 'round', 'year',
    'written_apply_start', 'written_apply_end', 'written_exam_start', 'written_exam_end', 'written_result_date',
    'practical_apply_start', 'practical_apply_end', 'practical_exam_start', 'practical_exam_end', 'final_result_date',
    'raw', 'fetched_at',
  ];
  const deduped = [...seen.values()].map((r) => Object.fromEntries(COLS.map((c) => [c, r[c] ?? null])));

  const n = await upsert('exam_schedules', deduped, 'certification_id,round');
  console.log(`큐넷: ${items.length}건 수신 → ${n}건 저장`);
  await logSync('qnet', 'success', n);
};

const syncOfficial = async () => {
  const names = new Set([...Object.keys(MANUAL_SCHEDULES), ...Object.keys(plans2027)]);
  for (const name of names) await ensureCert(name);

  const certRes = await sb('certifications?select=id,name');
  if (!certRes.ok) throw new Error(`자격증 조회 실패: ${certRes.status}`);
  const certs = new Map((await certRes.json()).map(({ name, id }) => [name, id]));
  const existingRes = await sb('exam_schedules?select=certification_id,round,year,source&year=eq.2027');
  if (!existingRes.ok) throw new Error(`기존 2027 일정 조회 실패: ${existingRes.status}`);
  const existing = await existingRes.json();
  const fetched_at = new Date().toISOString();
  const rows = Object.entries(plans2027).flatMap(([name, plan]) => {
    const certification_id = certs.get(name);
    if (!plan.rows.length) return [];
    if (!certification_id) {
      if (dry) return [];
      throw new Error(`자격증 ID 없음: ${name}`);
    }
    return plan.rows.map(row => {
      const candidates = existing.filter(old =>
        String(old.certification_id) === String(certification_id)
        && scheduleKey2027(name, old) === scheduleKey2027(name, row));
      const match = candidates.find(old => old.source === 'manual') ?? candidates[0];
      return { ...row, round: match?.round ?? row.round, certification_id, source: 'manual',
        raw: { official_plan: plan.url }, fetched_at };
    });
  });
  const n = await upsert('exam_schedules', rows, 'certification_id,round');
  console.log(`2027 공식 일정: ${n}건 동기화`);
  await logSync('official', 'success', n);
};

const main = async () => {
  if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error('SUPABASE_URL 또는 SUPABASE_SERVICE_ROLE_KEY가 없습니다.');
  }
  await syncOfficial();
  if (process.env.SCHEDULES_ONLY !== '1') await collectQnet();
};

main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
