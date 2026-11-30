// 앱 진입점 — 하단 nav 라우팅
import { DashboardPage } from './pages/DashboardPage.js';
import { SchedulePage } from './pages/SchedulePage.js';
import { runLocalCheck } from './services/notifyService.js';
import { getExamSchedules } from './data/schedules-2027.mjs';
import { openInbox } from './components/NotifyInbox.js';
import { unreadCount } from './utils/notifyStore.js';

const routes = {
  dashboard: DashboardPage,
  schedule: SchedulePage,
};

const view = document.getElementById('view');
const tabs = document.querySelectorAll('.navbtn');
const ORDER = ['dashboard', 'schedule'];
let current = 'dashboard';

const navigate = (name) => {
  current = routes[name] ? name : 'dashboard';
  tabs.forEach((t) =>
    t.classList.toggle('navbtn--active', t.dataset.route === current)
  );
  (routes[current] ?? DashboardPage)(view);
};

tabs.forEach((tab) =>
  tab.addEventListener('click', () => navigate(tab.dataset.route))
);

// 좌우 스와이프로 탭 이동 (가로 제스처만 인식, 세로 스크롤과 충돌 방지)
let sx = null;
let sy = null;
view.addEventListener('touchstart', (e) => {
  const t = e.changedTouches[0];
  sx = t.clientX;
  sy = t.clientY;
}, { passive: true });
view.addEventListener('touchend', (e) => {
  if (sx === null) return;
  const t = e.changedTouches[0];
  const dx = t.clientX - sx;
  const dy = t.clientY - sy;
  sx = null;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
  const i = ORDER.indexOf(current);
  const next = dx < 0 ? i + 1 : i - 1;
  if (next >= 0 && next < ORDER.length) navigate(ORDER[next]);
}, { passive: true });

// 저장소 영구화 요청 — 공간 부족 시 localStorage/IndexedDB가 삭제되지 않도록.
// WHY: 설치형 PWA에서 고정·알림·진행상태(로컬 저장)가 사라지는 현상 방지.
if (navigator.storage?.persist) {
  navigator.storage.persisted().then((p) => {
    if (!p) navigator.storage.persist();
  });
}

// 초기 화면
navigate('dashboard');

// 알림함(🔔) — 헤더 버튼 + 안 읽음 뱃지
const bellBtn = document.getElementById('inbox-btn');
const badge = document.getElementById('inbox-badge');
const refreshBadge = async () => {
  try {
    const n = await unreadCount();
    badge.hidden = n === 0;
    badge.textContent = n > 9 ? '9+' : String(n);
  } catch {
    badge.hidden = true;
  }
};
bellBtn?.addEventListener('click', () => openInbox(refreshBadge));
refreshBadge();

// Service Worker 등록 (PWA 오프라인/설치)
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).catch((err) =>
      console.error('SW 등록 실패:', err)
    );
  });
}

// 로컬 알림 — 앱을 열 때 임박 일정 검사. 백그라운드 푸시는 사용하지 않는다.
window.addEventListener('load', async () => {
  try {
    const exams = getExamSchedules();
    await runLocalCheck(exams);
    await refreshBadge();
  } catch (err) {
    console.error('로컬 알림 검사 실패:', err);
  }
});
