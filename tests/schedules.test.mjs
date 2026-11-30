import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { test } from 'node:test';
import { plans2027, with2027Schedules } from '../src/data/schedules-2027.mjs';
import { pointEvents, rangeEvents } from '../src/utils/calendar.js';
import { restoreBundledPin, isPinned, togglePin } from '../src/services/pinService.js';
import { restoreBundledProgress, getProgress, toggleStage } from '../src/services/progressService.js';

test('공식 회차 8개와 DAsP 미확정 안내', () => {
  assert.deepEqual(Object.values(plans2027).map(p => p.rows.length), [3, 3, 2, 0]);
  assert.match(plans2027.DAsP.note, /2027년 공식 일정 미확인/);
  const exams = with2027Schedules();
  assert.equal(new Set(exams.map(e => e.id)).size, 8);
  assert.ok(exams.every(e => e.bundledOnly && e.sourceUrl.startsWith('https:')));
  const first = name => exams.find(e => e.certifications.name === name);
  assert.equal(first('정보처리기사').practical_exam_start, '2027-04-18');
  assert.equal(first('정보보안기사').written_apply_end, '2027-01-28');
  assert.equal(first('빅데이터분석기사').practical_exam_start, '2027-06-26');
  assert.equal(first('빅데이터분석기사').final_result_date, null);
});

test('동일 회차는 중복 없이 기존 DB ID 유지, 2026년 이력 보존', () => {
  const exams = with2027Schedules([
    { id: 42, year: 2027, source: 'qnet', round: '국가기술자격 기사 (2027년도 제1회)', certifications: { name: '정보처리기사' } },
    { id: 43, year: 2027, source: 'manual', round: '2027년 제1회', certifications: { name: '정보처리기사' } },
    { id: 12, year: 2026, final_result_date: '2026-12-18', certifications: { name: '정보처리기사' } },
    { id: 55, year: 2027, source: 'qnet', round: '2027년 제1회', certifications: { name: 'DAsP' } },
  ]);
  assert.equal(exams.length, 9);
  assert.ok(exams.some(e => e.id === 12 && e.final_result_date === '2026-12-18'));
  assert.ok(exams.some(e => e.id === 43 && !e.bundledOnly));
  assert.ok(exams.every(e => ![42,55].includes(e.id)));
});

test('달력은 시험만, 미확인일과 공고 마감은 생성하지 않음', () => {
  const exams = with2027Schedules();
  const points = pointEvents(exams, [{ due_date: '2027-01-20' }]);
  assert.ok(points.some(e => e.date === '2027-04-18' && e.type === 'exam'));
  assert.ok(!points.some(e => e.type === 'job' || /DAsP|빅데이터분석기사 최종발표/.test(e.label)));
  assert.ok(rangeEvents(exams).some(e => e.start === '2027-01-25' && e.end === '2027-01-28'));
});

test('동기화 후 일정 고정 및 진행상태 이어가기', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v) };
  togglePin('exam','backup');
  togglePin('job','older');
  toggleStage('backup','written_apply');
  restoreBundledPin('backup',43);
  restoreBundledProgress('backup',43);
  assert.ok(isPinned('exam',43));
  assert.ok(isPinned('job','older'));
  assert.equal(getProgress(43).written_apply,'pass');
});

test('앱과 워크플로에서 공고 및 문제 생성 진입점 제거', () => {
  const app = readFileSync('index.html','utf8');
  assert.doesNotMatch(app, /data-route="jobs"/);
  assert.match(app, /data-route="quiz"/);
  const collector = readFileSync('scripts/collect.mjs','utf8');
  assert.doesNotMatch(collector, /GEMINI|QUIZ_ONLY|job_postings|SARAMIN|wanted.co.kr/);
  assert.throws(() => readFileSync('.github/workflows/quiz.yml'), { code: 'ENOENT' });
});

test('수집기는 큐넷 키 없이 공식 회차만 동기화하고 기존 회차 키 유지', async () => {
  const certs = Object.keys(plans2027).concat('ADsP').map((name,i) => ({id:i+1,name}));
  const posted = [];
  const methods = [];
  const server = createServer(async (req,res) => {
    const u = new URL(req.url,'http://localhost');
    methods.push(req.method + ' ' + u.pathname);
    const body=[];
    for await (const data of req) body.push(data);
    const send = value => res.writeHead(200, {'content-type':'application/json'}).end(JSON.stringify(value));
    if (u.pathname.endsWith('/certifications')) {
      const name = u.searchParams.get('name');
      return send(name ? certs.filter(c => 'eq.'+c.name === name) : certs);
    }
    if (u.pathname.endsWith('/exam_schedules')) {
      if (req.method === 'POST') {
        posted.push(...JSON.parse(Buffer.concat(body)));
        return send([]);
      }
      return send([{ certification_id:1, year:2027, round:'국가기술자격 기사 (2027년도 제1회)', source:'qnet' }]);
    }
    if (u.pathname.endsWith('/sync_logs')) return send([]);
    return res.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
  try {
    await promisify(execFile)(process.execPath,['scripts/collect.mjs'],{
      timeout:10000,
      env: { ...process.env, NODE_USE_ENV_PROXY:'0', NO_PROXY:'127.0.0.1',
        SUPABASE_URL:'http://127.0.0.1:'+server.address().port,
        SUPABASE_SERVICE_ROLE_KEY:'fixture-only', DATA_GO_KR_KEY:'', SCHEDULES_ONLY:'1', DRY_RUN:'0' },
    });
    assert.equal(posted.length,8);
    assert.ok(posted.some(r => r.round === '국가기술자격 기사 (2027년도 제1회)' && r.practical_exam_start === '2027-04-18'));
    assert.ok(posted.every(r => r.certification_id !== 4 && r.raw.official_plan));
    assert.ok(methods.every(m => !m.startsWith('DELETE')));
  } finally { server.close(); }
});
