// 일정 탭 — 자격증 단계 타임라인 + 달력 (세그먼트 전환)
import { html, esc } from '../utils/dom.js';
import { Icon } from '../components/Icon.js';
import { LoadingState, ErrorState } from '../components/EmptyState.js';
import { DdayBadge } from '../components/DdayBadge.js';
import { CertTimeline } from '../components/CertTimeline.js';
import { nextMilestone } from '../utils/exam.js';
import { daysUntil } from '../utils/date.js';
import { isPinned, togglePin } from '../services/pinService.js';
import { isAlarmOn, toggleAlarm } from '../services/alarmService.js';
import { ensurePermission } from '../services/notifyService.js';
import { subscribePush, syncAlarms } from '../services/pushService.js';
import { getExamSchedules } from '../services/certificationService.js';
import { plans2027 } from '../data/schedules-2027.mjs';
import { mountCalendar } from './CalendarPage.js';

export const SchedulePage = async (mount) => {
  const view = html(`
    <section class="page">
      <h2 class="page__title">${Icon('calendar')}<span>일정</span></h2>
      <div class="seg" id="sched-seg">
        <button class="seg__btn seg__btn--active" data-seg="timeline">타임라인</button>
        <button class="seg__btn" data-seg="calendar">달력</button>
      </div>
      <div id="sched-body"></div>
    </section>
  `);
  const body = view.querySelector('#sched-body');
  body.append(LoadingState());
  mount.replaceChildren(view);

  let exams = [];
  try {
    exams = await getExamSchedules();
  } catch (err) {
    body.replaceChildren(ErrorState('데이터를 불러오지 못했어요'));
    console.error(err);
    return;
  }

  let seg = 'timeline';

  const renderTimeline = () => {
    // 고정 우선 → 가장 가까운 다음 단계 순 → 지난(종료) 일정은 맨 아래
    const sorted = [...exams].sort((a, b) => {
      const pa = isPinned('exam', a.id);
      const pb = isPinned('exam', b.id);
      if (pa !== pb) return pa ? -1 : 1;
      const da = nextMilestone(a);
      const db = nextMilestone(b);
      if (!da && !db) return 0;
      if (!da) return 1;
      if (!db) return -1;
      return daysUntil(da.date) - daysUntil(db.date);
    });

    const list = html('<div class="list"></div>');
    const pending = Object.entries(plans2027).filter(([name, plan]) =>
      !plan.rows.length && !exams.some(e => e.year === 2027 && e.certifications?.name === name));
    for (const [name, plan] of pending) {
      list.append(html(`<article class="card card--exam"><h3 class="card__title">${esc(name)}</h3>
        <p class="card__round">${esc(plan.note)}</p>
        <a href="${esc(plan.url)}" target="_blank" rel="noopener noreferrer">${esc(plan.source)}</a></article>`));
    }
    sorted.forEach((e) => {
      const name = e.certifications?.name ?? '자격증';
      const next = nextMilestone(e);
      const dday = next
        ? `<span class="card__next">${next.label}</span>${DdayBadge(next.date)}`
        : e.scheduleNote ? '<span class="badge">발표일 미확인</span>' : '<span class="badge badge--past">종료</span>';
      const pinned = isPinned('exam', e.id);
      const alarmOn = isAlarmOn('exam', e.id);
      const card = html(`
        <article class="card card--exam ${pinned ? 'card--pinned' : ''}">
          <header class="card__head">
            <h3 class="card__title">${esc(name)}</h3>
            <div class="card__dday">
              <button ${e.bundledOnly ? 'disabled title="서버 동기화 후 알림 사용 가능"' : 'title="시험 일정 알림"'} class="alarm ${alarmOn ? 'alarm--on' : ''}" data-alarm aria-label="알림">${Icon('bell', { fill: alarmOn })}</button>
              <button class="pin ${pinned ? 'pin--on' : ''}" data-pin>${pinned ? '고정됨' : '고정'}</button>
              ${dday}
            </div>
          </header>
          <p class="card__round">${esc(e.round || '')}</p>
          ${e.sourceUrl ? `<p class="card__round"><a href="${esc(e.sourceUrl)}" target="_blank" rel="noopener noreferrer">${esc(e.sourceLabel)}</a></p>` : ''}
          ${e.scheduleNote ? `<p class="card__round">${esc(e.scheduleNote)}</p>` : ''}
          ${e.bundledOnly ? '<p class="card__round">서버 동기화 후 알림을 켤 수 있어요.</p>' : ''}
        </article>
      `);
      card.querySelector('[data-pin]').addEventListener('click', () => {
        togglePin('exam', e.id);
        renderTimeline();
      });
      card.querySelector('[data-alarm]').addEventListener('click', async () => {
        if (!alarmOn) {
          await ensurePermission();
          await subscribePush(); // VAPID 미설정 시 no-op (A만 동작)
        }
        toggleAlarm('exam', e.id);
        syncAlarms(); // 서버 푸시 대상 갱신 (push 미설정 시 no-op)
        renderTimeline();
      });
      card.append(CertTimeline(e));
      list.append(card);
    });
    body.replaceChildren(list);
  };

  const renderBody = () => {
    if (seg === 'calendar') {
      body.replaceChildren();
      mountCalendar(body, exams);
    } else {
      renderTimeline();
    }
  };

  view.querySelectorAll('.seg__btn').forEach((btn) =>
    btn.addEventListener('click', () => {
      seg = btn.dataset.seg;
      view.querySelectorAll('.seg__btn').forEach((b) =>
        b.classList.toggle('seg__btn--active', b.dataset.seg === seg)
      );
      renderBody();
    })
  );

  renderBody();
};
