import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { test } from 'node:test';
import { plans2027, getExamSchedules } from '../src/data/schedules-2027.mjs';
import { pointEvents, rangeEvents } from '../src/utils/calendar.js';
import { listAlarms, toggleAlarm } from '../src/services/alarmService.js';

test('공식 회차 10개와 DataQ 발표일, 정보처리기사 2026 결과일 보존', () => {
  assert.deepEqual(Object.values(plans2027).map(p => p.rows.length), [3, 3, 2, 2]);
  const exams = getExamSchedules();
  assert.equal(exams.filter(e => e.year === 2027).length, 10);
  assert.equal(new Set(exams.map(e => e.id)).size, exams.length);
  const first = name => exams.find(e => e.year === 2027 && e.certifications.name === name);
  assert.equal(first('정보처리기사').practical_exam_start, '2027-04-18');
  assert.equal(first('정보보안기사').written_apply_end, '2027-01-28');
  assert.equal(first('빅데이터분석기사').practical_exam_start, '2027-06-26');
  assert.deepEqual(plans2027.빅데이터분석기사.rows.map(e => e.final_result_date), ['2027-07-16', '2027-12-17']);
  assert.deepEqual(plans2027.DAsP.rows.map(e => [
    e.written_apply_start, e.written_apply_end, e.written_exam_start, e.written_result_date, e.practical_exam_start,
  ]), [
    ['2027-02-22', '2027-02-26', '2027-03-27', '2027-04-23', null],
    ['2027-08-23', '2027-08-27', '2027-09-25', '2027-10-22', null],
  ]);
  assert.ok(exams.some(e => e.year === 2026 && e.certifications.name === '정보처리기사' && e.final_result_date === '2026-12-18'));
});

test('달력은 확인된 시험·접수만 표시', () => {
  const exams = getExamSchedules().filter(e => e.year === 2027);
  const points = pointEvents(exams, [{ due_date: '2027-01-20' }]);
  assert.ok(points.some(e => e.date === '2027-04-18' && e.type === 'exam'));
  assert.ok(!points.some(e => e.type === 'job' || /DAsP 실기/.test(e.label)));
  assert.ok(points.some(e => e.date === '2027-03-27' && e.label === 'DAsP 필기시험'));
  assert.ok(points.some(e => e.date === '2027-04-23' && e.label === 'DAsP 필기발표'));
  assert.ok(points.some(e => e.date === '2027-07-16' && e.label === '빅데이터분석기사 최종발표'));
  assert.ok(rangeEvents(exams).some(e => e.label === 'DAsP 필기접수' && e.start === '2027-02-22' && e.end === '2027-02-26'));
  assert.ok(rangeEvents(exams).some(e => e.start === '2027-01-25' && e.end === '2027-01-28'));
});

test('콜론이 포함된 정적 시험 ID로 기기 알림을 설정할 수 있음', () => {
  const store = new Map();
  globalThis.localStorage = { getItem: k => store.get(k), setItem: (k,v) => store.set(k,v) };
  const { id } = getExamSchedules().find(e => e.year === 2027);
  assert.ok(toggleAlarm('exam', id));
  assert.deepEqual(listAlarms(), [{type:'exam',id,days:3}]);
  assert.equal(toggleAlarm('exam', id), false);
});

const uiFiles = (file, visited = new Set()) => {
  if (visited.has(file)) return visited;
  visited.add(file);
  const code = readFileSync(file,'utf8');
  assert.doesNotMatch(code,/supabase|esm\.sh|fetch\s*\(/i);
  for(const [, ref] of code.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)){
    assert.ok(ref.startsWith('.'), ref);
    uiFiles(path.posix.normalize(path.posix.join(path.posix.dirname(file),ref)),visited);
  }
  return visited;
};

test('앱의 모든 화면 모듈이 로컬이며 오프라인 캐시에 포함됨', () => {
  const cached = readFileSync('sw.js','utf8').split('const SHELL = [')[1].split('];')[0];
  for(const file of uiFiles('src/app.js')) assert.ok(cached.includes("'./"+file+"'"),file);
  for(const [, file] of cached.matchAll(/'\.\/([^']+)'/g)) assert.ok(existsSync(file),file);
  assert.doesNotMatch(readFileSync('src/styles/main.css','utf8'), /https?:/);
  const app = readFileSync('index.html','utf8');
  assert.deepEqual([...app.matchAll(/data-route="([^"]+)"/g)].map(m=>m[1]), ['dashboard','schedule']);
  assert.ok(!existsSync('.github/workflows/collect.yml'));
  assert.ok(!existsSync('.github/workflows/quiz.yml'));
});

test('서비스 워커는 첫 설치 리소스를 캐시하고 오프라인 요청을 처리함', async () => {
  const handlers = {};
  let oldPushRemoved = false;
  let network = 0;
  const data = new Map();
  const cache = {
    addAll: async requests => {
      for(const r of requests) {
        const file = new URL(r.url).pathname.replace('/qualifications_helper/', '') || 'index.html';
        data.set(r.url, readFileSync(file));
      }
    },
    match: async req => data.get(typeof req === 'string' ? new URL(req,'https://example.test/qualifications_helper/').href : req.url),
  };
  const scope = 'https://example.test/qualifications_helper/';
  const deleted = [];
  vm.runInNewContext(readFileSync('sw.js','utf8'), {
    URL, Request, console,
    self: { addEventListener: (n,h)=>{handlers[n]=h}, skipWaiting: async()=>{},
      registration: {scope,pushManager:{getSubscription:async()=>({unsubscribe:async()=>{oldPushRemoved=true}})}},
      clients: {claim:async()=>{}}, location:new URL(scope) },
    caches: {open:async()=>cache, keys:async()=>['qh-v26','qh-v28','qh-v29','unrelated'],delete:async n=>{deleted.push(n)}},
    fetch: async()=>{network++;throw Error('offline')},
  });
  const fire = async (name, context={}) => {
    let result;
    handlers[name]({...context,waitUntil:p=>{result=p},respondWith:p=>{result=p}});
    return result;
  };
  await fire('install');
  await fire('activate');
  assert.equal(oldPushRemoved,true);
  assert.deepEqual(deleted,['qh-v26','qh-v28']);
  const exam = await fire('fetch',{request:{method:'GET',url:scope+'src/data/schedules-2027.mjs'}});
  assert.match(String(exam), /schedule\(62, \['02-22','02-26','03-27'/);
  const home = await fire('fetch',{request:{method:'GET',mode:'navigate',url:scope+'?start=pwa'}});
  assert.match(String(home), /data-route="schedule"/);
  assert.equal(network,0);
});
