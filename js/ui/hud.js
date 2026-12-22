/**
 * HUD clock, live auto-refresh countdown, visibility-aware catch-up refresh,
 * source health badges, and polite live-region announcements.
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

export function formatCountdown(remainingMs) {
  const totalSec = Math.max(0, Math.ceil(remainingMs / 1000));
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${pad(min)}:${pad(sec)}`;
}

export function createHudController({ onRefresh }) {
  const clockEl = document.getElementById('current-time');
  const updatedEl = document.getElementById('last-update');
  const countdownEl = document.getElementById('refresh-countdown');
  const healthEl = document.getElementById('source-health');
  const statsEl = document.getElementById('data-stats');
  const announcerEl = document.getElementById('live-announcer');
  const loadingEl = document.getElementById('loading-pill');

  let autoRefreshEnabled = true;
  let intervalMs = REFRESH_INTERVAL_MS;
  let lastRefreshAtMs = Date.now();
  let isRefreshing = false;

  function updateCountdownDisplay() {
    if (!countdownEl) return;
    if (!autoRefreshEnabled) {
      countdownEl.textContent = '自动更新已暂停';
      return;
    }
    if (isRefreshing) {
      countdownEl.textContent = '正在同步…';
      return;
    }
    const elapsed = Date.now() - lastRefreshAtMs;
    const remain = Math.max(0, intervalMs - elapsed);
    countdownEl.textContent = `下次同步 ${formatCountdown(remain)}`;
  }

  function triggerRefresh({ silent = false } = {}) {
    if (isRefreshing || typeof onRefresh !== 'function') return;
    lastRefreshAtMs = Date.now();
    onRefresh({ silent });
  }

  function tick() {
    if (clockEl) clockEl.textContent = formatLocalTime(new Date(), true);
    if (autoRefreshEnabled && !document.hidden && !isRefreshing) {
      if (Date.now() - lastRefreshAtMs >= intervalMs) {
        triggerRefresh({ silent: true });
      }
    }
    updateCountdownDisplay();
  }

  tick();
  setInterval(tick, 1000);

  function setLoading(loading) {
    isRefreshing = Boolean(loading);
    if (loadingEl) loadingEl.hidden = !loading;
    updateCountdownDisplay();
  }

  function markUpdated(atMs = Date.now()) {
    lastRefreshAtMs = atMs;
    if (updatedEl) {
      const d = new Date(atMs);
      updatedEl.textContent = `更新 ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    }
    updateCountdownDisplay();
  }

  function updateSourceHealth(statuses) {
    if (!healthEl) return;
    const labels = [
      { key: 'quake', name: '地震' },
      { key: 'fire', name: '山火' },
      { key: 'aqi', name: '空气' },
      { key: 'news', name: '事件' },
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
      { label: '全球事件', value: news, accent: '#38bdf8' },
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

  function setAutoRefresh(enabled, nextIntervalMs) {
    autoRefreshEnabled = Boolean(enabled);
    if (Number.isFinite(nextIntervalMs) && nextIntervalMs >= 15000) {
      intervalMs = nextIntervalMs;
    }
    updateCountdownDisplay();
  }

  // Catch up immediately when returning to a tab whose data expired while hidden
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && autoRefreshEnabled && Date.now() - lastRefreshAtMs >= intervalMs) {
      triggerRefresh({ silent: true });
    } else {
      updateCountdownDisplay();
    }
  });

  return {
    setLoading,
    markUpdated,
    updateSourceHealth,
    updateStats,
    announce,
    setAutoRefresh,
    isAutoRefreshEnabled: () => autoRefreshEnabled,
    getIntervalMs: () => intervalMs,
  };
}
