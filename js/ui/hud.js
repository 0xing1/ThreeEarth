/**
 * HUD clock, source health badges, polite live-region announcements,
 * and visibility-aware auto-refresh controller.
 */

import { DATA_STATUS_META, REFRESH_INTERVAL_MS } from '../config.js';
import { el } from './sanitize.js';

function pad(n) {
  return String(n).padStart(2, '0');
}

export function formatLocalTime(date = new Date(), withSeconds = true) {
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  if (!withSeconds) return `${y}-${m}-${d} ${hh}:${mm}`;
  return `${y}-${m}-${d} ${hh}:${mm}:${pad(date.getSeconds())}`;
}

export function createHudController({ onRefresh }) {
  const clockEl = document.getElementById('current-time');
  const updatedEl = document.getElementById('last-update');
  const healthEl = document.getElementById('source-health');
  const statsEl = document.getElementById('data-stats');
  const announcerEl = document.getElementById('live-announcer');
  const loadingEl = document.getElementById('loading-pill');

  let refreshTimer = null;
  let autoRefreshEnabled = true;

  function tickClock() {
    if (clockEl) clockEl.textContent = formatLocalTime(new Date(), true);
  }
  tickClock();
  setInterval(tickClock, 1000);

  function setLoading(loading) {
    if (!loadingEl) return;
    loadingEl.hidden = !loading;
  }

  function markUpdated() {
    if (updatedEl) updatedEl.textContent = `更新于 ${formatLocalTime(new Date(), false)}`;
  }

  function updateSourceHealth(statuses) {
    if (!healthEl) return;
    const labels = [
      { key: 'quake', name: '地震' },
      { key: 'fire', name: '山火' },
      { key: 'aqi', name: '空气' },
      { key: 'news', name: '简报' },
    ];
    healthEl.replaceChildren(
      ...labels.map(({ key, name }) => {
        const info = statuses[key] || { status: 'loading', source: '' };
        const meta = DATA_STATUS_META[info.status] || DATA_STATUS_META.loading;
        return el(
          'span',
          {
            className: `health-pill ${meta.className}`,
            title: info.source ? `${name}数据源：${info.source}（${meta.text}）` : name,
          },
          el('span', { className: 'health-dot', 'aria-hidden': 'true' }),
          `${name}·${meta.text}`
        );
      })
    );
  }

  function updateStats({ quake = 0, fire = 0, aqi = 0, news = 0 }) {
    if (!statsEl) return;
    const items = [
      { label: '地震', value: quake, accent: '#f59e0b' },
      { label: '山火', value: fire, accent: '#fb923c' },
      { label: '城市 AQI', value: aqi, accent: '#34d399' },
      { label: '简报', value: news, accent: '#38bdf8' },
    ];
    statsEl.replaceChildren(
      ...items.map((item) =>
        el(
          'div',
          { className: 'stat-chip' },
          el('span', { className: 'stat-dot', style: { backgroundColor: item.accent }, 'aria-hidden': 'true' }),
          el('span', { className: 'stat-label' }, item.label),
          el('strong', { className: 'stat-value' }, String(item.value))
        )
      )
    );
  }

  let announceTimer = null;
  function announce(message) {
    if (!announcerEl) return;
    clearTimeout(announceTimer);
    announceTimer = setTimeout(() => {
      announcerEl.textContent = '';
      requestAnimationFrame(() => {
        announcerEl.textContent = message;
      });
    }, 80);
  }

  function scheduleAutoRefresh() {
    clearInterval(refreshTimer);
    if (!autoRefreshEnabled) return;
    refreshTimer = setInterval(() => {
      if (!document.hidden && typeof onRefresh === 'function') {
        onRefresh({ silent: true });
      }
    }, REFRESH_INTERVAL_MS);
  }

  function setAutoRefresh(enabled) {
    autoRefreshEnabled = Boolean(enabled);
    scheduleAutoRefresh();
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && autoRefreshEnabled) {
      scheduleAutoRefresh();
    }
  });

  scheduleAutoRefresh();

  return {
    setLoading,
    markUpdated,
    updateSourceHealth,
    updateStats,
    announce,
    setAutoRefresh,
    isAutoRefreshEnabled: () => autoRefreshEnabled,
  };
}
