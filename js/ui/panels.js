/**
 * Sidebar tabbed drawer, live search & tag filtering, inspector detail card
 * (including click-anywhere live environmental report), hover tooltip, and native <dialog> settings.
 */

import { classifyAqi, classifyQuake, NEWS_TAGS, TAG_COLORS } from '../config.js';
import { formatCoord } from '../geo.js';
import { clearNode, el, safeHttpUrl } from './sanitize.js';

function relativeTime(timestampMs) {
  if (!timestampMs) return '';
  const diffMin = Math.round((Date.now() - timestampMs) / 60000);
  if (diffMin < 1) return '刚刚';
  if (diffMin < 60) return `${diffMin} 分钟前`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 48) return `${diffHr} 小时前`;
  return new Date(timestampMs).toLocaleDateString('zh-CN');
}

export function createPanelsController({
  onFocusItem,
  onClearSelection,
  onSaveSettings,
  getSettings,
}) {
  const sidebar = document.getElementById('sidebar');
  const sidebarToggle = document.getElementById('sidebar-toggle');
  const sidebarClose = document.getElementById('sidebar-close');
  const searchInput = document.getElementById('sidebar-search');
  const tabButtons = Array.from(document.querySelectorAll('[data-tab-target]'));
  const tabPanels = Array.from(document.querySelectorAll('[data-tab-panel]'));
  const listContainers = {
    quake: document.getElementById('quake-list'),
    fire: document.getElementById('fire-list'),
    aqi: document.getElementById('aqi-list'),
    news: document.getElementById('news-list'),
  };
  const newsTagBar = document.getElementById('news-tags');

  const inspector = document.getElementById('info-panel');
  const inspectorIcon = document.getElementById('panel-icon');
  const inspectorTitle = document.getElementById('panel-title');
  const inspectorBody = document.getElementById('panel-content');
  const inspectorBadge = document.getElementById('panel-badge');
  const inspectorMeta = document.getElementById('panel-meta');
  const inspectorLink = document.getElementById('panel-link');
  const inspectorClose = document.getElementById('panel-close');

  const tooltip = document.getElementById('hover-tooltip');
  const settingsDialog = document.getElementById('settings-dialog');
  const settingsOpenBtn = document.getElementById('open-settings');
  const settingsForm = document.getElementById('settings-form');
  const firmsKeyInput = document.getElementById('firms-key-input');
  const firmsClearBtn = document.getElementById('firms-key-clear');
  const autoRefreshCheckbox = document.getElementById('auto-refresh-toggle');
  const refreshIntervalSelect = document.getElementById('refresh-interval-select');
  const quakeSortWrap = document.getElementById('quake-sort');

  let activeTab = 'quake';
  let activeNewsTag = 'all';
  let quakeSortMode = 'newest';
  let searchQuery = '';
  let state = { quakes: [], fires: [], aqi: [], news: [] };
  let activeInspectorId = null;

  if (quakeSortWrap) {
    quakeSortWrap.querySelectorAll('button[data-sort]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quakeSortMode = btn.dataset.sort === 'mag' ? 'mag' : 'newest';
        quakeSortWrap.querySelectorAll('button[data-sort]').forEach((b) => {
          const active = b.dataset.sort === quakeSortMode;
          b.classList.toggle('is-active', active);
          b.setAttribute('aria-pressed', String(active));
        });
        renderQuakeList();
      });
    });
  }

  // --- Sidebar open/close & responsive body flag ---
  function setSidebarOpen(open) {
    sidebar.classList.toggle('is-open', open);
    sidebar.setAttribute('aria-hidden', String(!open));
    sidebarToggle.setAttribute('aria-expanded', String(open));
    document.body.classList.toggle('sidebar-open', open);
    if (open) {
      renderActiveTabList();
    }
  }

  sidebarToggle.addEventListener('click', () => {
    setSidebarOpen(!sidebar.classList.contains('is-open'));
  });
  sidebarClose.addEventListener('click', () => {
    setSidebarOpen(false);
    sidebarToggle.focus();
  });

  // --- Tabs ---
  function switchTab(name) {
    activeTab = name;
    tabButtons.forEach((btn) => {
      const selected = btn.dataset.tabTarget === name;
      btn.setAttribute('aria-selected', String(selected));
      btn.tabIndex = selected ? 0 : -1;
    });
    tabPanels.forEach((panel) => {
      panel.hidden = panel.dataset.tabPanel !== name;
    });
    renderActiveTabList();
  }

  tabButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tabTarget));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const next = tabButtons[(idx + dir + tabButtons.length) % tabButtons.length];
        switchTab(next.dataset.tabTarget);
        next.focus();
      }
    });
  });

  // --- Search ---
  searchInput.addEventListener('input', () => {
    searchQuery = searchInput.value.trim().toLowerCase();
    renderActiveTabList();
  });

  // --- News tag chips ---
  clearNode(newsTagBar);
  NEWS_TAGS.forEach((tag) => {
    const label = tag === 'all' ? '全部' : tag;
    const btn = el(
      'button',
      {
        type: 'button',
        className: `tag-chip${tag === 'all' ? ' is-active' : ''}`,
        dataset: { tag },
        'aria-pressed': String(tag === 'all'),
        onClick: () => {
          activeNewsTag = tag;
          newsTagBar.querySelectorAll('.tag-chip').forEach((node) => {
            const active = node.dataset.tag === tag;
            node.classList.toggle('is-active', active);
            node.setAttribute('aria-pressed', String(active));
          });
          renderNewsList();
        },
      },
      label
    );
    newsTagBar.appendChild(btn);
  });

  function matchesQuery(fields) {
    if (!searchQuery) return true;
    return fields.some((f) => String(f || '').toLowerCase().includes(searchQuery));
  }

  function renderEmptyState(container, text) {
    clearNode(container);
    container.appendChild(el('p', { className: 'empty-hint' }, text));
  }

  function renderQuakeList() {
    const container = listContainers.quake;
    const filtered = state.quakes
      .filter((q) => matchesQuery([q.place, `M${q.mag}`, q.source]))
      .slice()
      .sort((a, b) => (quakeSortMode === 'mag' ? b.mag - a.mag : b.time - a.time));
    if (filtered.length === 0) {
      return renderEmptyState(container, searchQuery ? '没有匹配的地震记录。' : '暂无地震数据。');
    }
    clearNode(container);
    filtered.forEach((q) => {
      const cls = classifyQuake(q.mag);
      const item = el(
        'button',
        {
          type: 'button',
          className: 'list-item quake-row',
          onClick: () => onFocusItem({ type: 'quake', ...q, levelLabel: cls.label, color: cls.color }),
        },
        el('span', { className: 'mag-badge', style: { color: cls.color, borderColor: `${cls.color}55` } }, `M${q.mag.toFixed(1)}`),
        el(
          'span',
          { className: 'list-main' },
          el('span', { className: 'list-title' }, q.place),
          el('span', { className: 'list-sub' }, `${relativeTime(q.time)} · 震源 ${q.depth.toFixed(1)} km`)
        )
      );
      container.appendChild(item);
    });
  }

  function renderFireList() {
    const container = listContainers.fire;
    const filtered = state.fires.filter((f) => matchesQuery([f.title, f.source, f.date]));
    if (filtered.length === 0) {
      return renderEmptyState(container, searchQuery ? '没有匹配的火点记录。' : '暂无活跃火点数据。');
    }
    clearNode(container);
    filtered.forEach((f) => {
      const meta = f.magnitude || (f.brightness ? `亮温 ${f.brightness.toFixed(0)}K` : f.confidence);
      const age = f.timeMs ? relativeTime(f.timeMs) : '';
      const subParts = [age, meta || '热异常', formatCoord(f.lat, f.lon)].filter(Boolean).join(' · ');
      const item = el(
        'button',
        {
          type: 'button',
          className: 'list-item',
          onClick: () => onFocusItem({ type: 'fire', ...f, color: '#fb923c' }),
        },
        el('span', { className: 'accent-dot', style: { backgroundColor: '#fb923c' }, 'aria-hidden': 'true' }),
        el(
          'span',
          { className: 'list-main' },
          el('span', { className: 'list-title' }, f.title),
          el('span', { className: 'list-sub' }, subParts)
        )
      );
      container.appendChild(item);
    });
  }

  function renderAqiList() {
    const container = listContainers.aqi;
    const filtered = state.aqi
      .filter((c) => matchesQuery([c.name, c.country, c.region, c.cityId]))
      .sort((a, b) => b.aqi - a.aqi);

    if (filtered.length === 0) {
      return renderEmptyState(container, searchQuery ? '没有匹配的城市。' : '暂无空气质量数据。');
    }
    clearNode(container);
    const grid = el('div', { className: 'aqi-grid' });
    filtered.forEach((c) => {
      const cls = classifyAqi(c.aqi);
      const card = el(
        'button',
        {
          type: 'button',
          className: 'aqi-card',
          dataset: { cityId: c.cityId },
          onClick: () => onFocusItem({ type: 'aqi', ...c, levelLabel: cls.label, color: cls.color }),
        },
        el('span', { className: 'aqi-value', style: { color: cls.color } }, String(c.aqi)),
        el('span', { className: 'aqi-city' }, c.name),
        el('span', { className: 'aqi-level' }, `${cls.label} · ${c.country}`)
      );
      grid.appendChild(card);
    });
    container.appendChild(grid);
  }

  function renderNewsList() {
    const container = listContainers.news;
    const filtered = state.news.filter((n) => {
      const tagOk = activeNewsTag === 'all' || n.tag === activeNewsTag;
      return tagOk && matchesQuery([n.title, n.city, n.country, n.tag, n.desc]);
    });
    if (filtered.length === 0) {
      return renderEmptyState(container, '当前筛选下暂无简报。');
    }
    clearNode(container);
    filtered.forEach((n) => {
      const color = TAG_COLORS[n.tag] || '#38bdf8';
      const isLive = n.status === 'live';
      const sub = isLive
        ? `${n.timeMs ? relativeTime(n.timeMs) + ' · ' : ''}${n.city} · NASA EONET`
        : `${n.city} · ${n.country} · 演示简报`;
      const item = el(
        'button',
        {
          type: 'button',
          className: 'list-item news-row',
          onClick: () => onFocusItem({ type: 'news', ...n, color }),
        },
        el(
          'span',
          { className: 'list-main' },
          el(
            'span',
            { className: 'list-title' },
            el('span', { className: 'news-chip', style: { color, borderColor: `${color}66`, backgroundColor: `${color}1f` } }, n.tag),
            n.title
          ),
          el('span', { className: 'list-sub' }, sub)
        )
      );
      container.appendChild(item);
    });
  }

  function renderActiveTabList() {
    if (activeTab === 'quake') renderQuakeList();
    else if (activeTab === 'fire') renderFireList();
    else if (activeTab === 'aqi') renderAqiList();
    else if (activeTab === 'news') renderNewsList();
  }

  function setData(nextState) {
    state = nextState;
    renderQuakeList();
    renderFireList();
    renderAqiList();
    renderNewsList();
  }

  // --- Inspector Detail Card ---
  function kvRow(label, value, valueColor) {
    return el(
      'div',
      { className: 'kv-row' },
      el('span', { className: 'kv-key' }, label),
      el('span', { className: 'kv-val', style: valueColor ? { color: valueColor } : {} }, value)
    );
  }

  function openInspector(data) {
    activeInspectorId = data.id || null;
    inspector.hidden = false;
    inspector.classList.add('is-open');

    clearNode(inspectorBody);
    inspectorMeta.textContent = '';
    inspectorLink.hidden = true;
    inspectorBadge.hidden = true;

    const url = safeHttpUrl(data.url);
    if (url) {
      inspectorLink.href = url;
      inspectorLink.hidden = false;
    }

    if (data.type === 'quake') {
      const cls = classifyQuake(data.mag);
      inspectorIcon.textContent = '◉';
      inspectorIcon.style.color = cls.color;
      inspectorTitle.textContent = `M${data.mag.toFixed(1)} 地震`;
      inspectorBadge.textContent = cls.label;
      inspectorBadge.style.color = cls.color;
      inspectorBadge.style.borderColor = `${cls.color}66`;
      inspectorBadge.hidden = false;
      inspectorBody.append(
        el('p', { className: 'inspector-lead' }, data.place),
        el(
          'div',
          { className: 'kv-grid' },
          kvRow('震源深度', `${data.depth.toFixed(1)} km`),
          kvRow('地理坐标', formatCoord(data.lat, data.lon)),
          kvRow('发生时间', new Date(data.time).toLocaleString('zh-CN')),
          kvRow('海啸提示', data.tsunami ? '存在海啸预警标记' : '无')
        )
      );
      inspectorMeta.textContent = `来源：${data.source || 'USGS'}`;
      inspectorLink.textContent = '查看 USGS 报告';
    } else if (data.type === 'fire') {
      inspectorIcon.textContent = '▲';
      inspectorIcon.style.color = '#fb923c';
      inspectorTitle.textContent = data.title || '活跃山火事件';
      inspectorBadge.textContent = '山火热异常';
      inspectorBadge.style.color = '#fb923c';
      inspectorBadge.style.borderColor = 'rgba(251, 146, 60, 0.45)';
      inspectorBadge.hidden = false;
      const rows = [kvRow('地理坐标', formatCoord(data.lat, data.lon))];
      if (data.magnitude) rows.push(kvRow('事件规模', data.magnitude));
      if (data.brightness) rows.push(kvRow('亮温', `${data.brightness.toFixed(1)} K`));
      if (data.frp) rows.push(kvRow('辐射功率', `${data.frp.toFixed(1)} MW`));
      if (data.date) rows.push(kvRow('观测时间', data.time ? `${data.date} ${data.time}` : data.date));
      rows.push(kvRow('置信说明', data.confidence || '—'));
      inspectorBody.append(el('div', { className: 'kv-grid' }, ...rows));
      inspectorMeta.textContent = `来源：${data.source || 'NASA EONET'}`;
      inspectorLink.textContent = '查看事件来源';
    } else if (data.type === 'aqi') {
      const cls = classifyAqi(data.aqi);
      inspectorIcon.textContent = '◎';
      inspectorIcon.style.color = cls.color;
      inspectorTitle.textContent = `${data.name} 空气质量`;
      inspectorBadge.textContent = cls.label;
      inspectorBadge.style.color = cls.color;
      inspectorBadge.style.borderColor = `${cls.color}66`;
      inspectorBadge.hidden = false;
      inspectorBody.append(
        el(
          'div',
          { className: 'aqi-hero' },
          el('span', { className: 'aqi-hero-num', style: { color: cls.color } }, String(data.aqi)),
          el('span', { className: 'aqi-hero-sub' }, `US AQI · ${cls.labelEn}`)
        ),
        el(
          'div',
          { className: 'kv-grid' },
          kvRow('PM2.5', `${data.pm25 ?? '--'} µg/m³`),
          kvRow('PM10', `${data.pm10 ?? '--'} µg/m³`),
          kvRow('所在地区', `${data.country} · ${data.region}`),
          kvRow('地理坐标', formatCoord(data.lat, data.lon))
        )
      );
      inspectorMeta.textContent = data.updatedAt
        ? `${data.source} · 当地 ${data.updatedAt.slice(11)}`
        : `来源：${data.source}`;
      inspectorLink.textContent = '查看 AQICN 站点';
    } else if (data.type === 'news') {
      const color = TAG_COLORS[data.tag] || '#38bdf8';
      const isLive = data.status === 'live';
      inspectorIcon.textContent = '◆';
      inspectorIcon.style.color = color;
      inspectorTitle.textContent = data.title;
      inspectorBadge.textContent = isLive ? `${data.tag} · 实时` : `${data.tag} · 演示`;
      inspectorBadge.style.color = color;
      inspectorBadge.style.borderColor = `${color}66`;
      inspectorBadge.hidden = false;
      const bodyNodes = [el('p', { className: 'inspector-lead' }, data.desc)];
      if (!isLive) {
        bodyNodes.push(el('p', { className: 'inspector-note' }, '说明：当前为离线演示简报，网络恢复后将自动切换为 NASA EONET 实时事件流。'));
      }
      const rows = [
        kvRow('事件类别', isLive ? data.city : `${data.city} (${data.country})`),
        kvRow('地理坐标', formatCoord(data.lat, data.lon)),
      ];
      if (data.date) rows.push(kvRow('最近观测', `${data.date}${data.timeMs ? `（${relativeTime(data.timeMs)}）` : ''}`));
      bodyNodes.push(el('div', { className: 'kv-grid' }, ...rows));
      inspectorBody.append(...bodyNodes);
      inspectorMeta.textContent = `来源：${data.source || 'NASA EONET'}`;
      inspectorLink.textContent = isLive ? '查看官方事件' : '访问相关机构';
    } else if (data.type === 'point') {
      inspectorIcon.textContent = '⌖';
      inspectorIcon.style.color = '#7dd3fc';
      inspectorTitle.textContent = '任意点位环境速览';
      inspectorBadge.textContent = data.loading ? '查询中' : data.env?.live ? '实时' : '本地态势';
      inspectorBadge.style.color = '#7dd3fc';
      inspectorBadge.style.borderColor = 'rgba(125, 211, 252, 0.45)';
      inspectorBadge.hidden = false;

      const rows = [kvRow('选点坐标', formatCoord(data.lat, data.lon))];
      if (data.loading) {
        rows.push(kvRow('实时气象', '正在拉取 Open-Meteo…'));
      } else if (data.env?.live) {
        if (data.env.weatherLabel) rows.push(kvRow('当前天气', data.env.weatherLabel));
        if (data.env.temperature !== null) rows.push(kvRow('气温', `${data.env.temperature} °C`));
        if (data.env.humidity !== null) rows.push(kvRow('相对湿度', `${data.env.humidity}%`));
        if (data.env.windSpeed !== null) rows.push(kvRow('风速', `${data.env.windSpeed} km/h`));
        if (data.env.aqi !== null) {
          const cls = classifyAqi(data.env.aqi);
          rows.push(kvRow('当地 US AQI', `${data.env.aqi} (${cls.label})`, cls.color));
        }
        if (data.env.pm25 !== null) rows.push(kvRow('PM2.5', `${data.env.pm25} µg/m³`));
      } else {
        rows.push(kvRow('实时气象', '离线或接口超时，已保留邻近监测统计'));
      }

      if (data.nearestCity) {
        rows.push(kvRow('最近监测城市', `${data.nearestCity.item.name}（${Math.round(data.nearestCity.distanceKm)} km）`));
      }
      if (data.nearestQuake) {
        rows.push(kvRow('最近地震事件', `M${data.nearestQuake.item.mag.toFixed(1)}（${Math.round(data.nearestQuake.distanceKm)} km）`));
      }
      rows.push(kvRow('1500 km 内火点', `${data.nearbyFireCount ?? 0} 个`));

      inspectorBody.append(el('div', { className: 'kv-grid' }, ...rows));
      inspectorMeta.textContent = data.env?.live ? '气象与空气来源：Open-Meteo（免 Key 实时）' : '基于当前已加载图层计算';
    }
  }

  function closeInspector() {
    inspector.classList.remove('is-open');
    inspector.hidden = true;
    activeInspectorId = null;
    if (typeof onClearSelection === 'function') onClearSelection();
  }

  inspectorClose.addEventListener('click', closeInspector);

  // --- Hover tooltip ---
  function showTooltip(x, y, data) {
    let text = '';
    if (data.type === 'quake') text = `M${data.mag.toFixed(1)} · ${data.place}`;
    else if (data.type === 'fire') text = `山火 · ${data.title}`;
    else if (data.type === 'aqi') text = `${data.name} · AQI ${data.aqi} (${classifyAqi(data.aqi).label})`;
    else if (data.type === 'news') text = `[${data.tag}] ${data.city} · ${data.title}`;
    if (!text) return hideTooltip();

    tooltip.textContent = text;
    tooltip.hidden = false;
    const tx = Math.min(window.innerWidth - 260, Math.max(12, x + 14));
    const ty = Math.min(window.innerHeight - 44, Math.max(12, y - 34));
    tooltip.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
  }

  function hideTooltip() {
    tooltip.hidden = true;
  }

  // --- Native <dialog> Settings ---
  function openSettings() {
    const current = getSettings();
    firmsKeyInput.value = current.firmsApiKey || '';
    autoRefreshCheckbox.checked = Boolean(current.autoRefresh);
    if (refreshIntervalSelect) {
      refreshIntervalSelect.value = String(current.refreshIntervalMs || 60000);
    }
    settingsDialog.showModal();
  }

  settingsOpenBtn.addEventListener('click', openSettings);

  firmsClearBtn.addEventListener('click', () => {
    firmsKeyInput.value = '';
  });

  settingsForm.addEventListener('submit', (e) => {
    if (e.submitter?.value === 'cancel') return;
    onSaveSettings({
      firmsApiKey: firmsKeyInput.value.trim(),
      autoRefresh: autoRefreshCheckbox.checked,
      refreshIntervalMs: refreshIntervalSelect ? Number(refreshIntervalSelect.value) : 60000,
    });
  });

  settingsDialog.addEventListener('close', () => {
    settingsDialog.returnValue = '';
  });

  // Fallback light dismiss where closedby="any" is unsupported (e.g., Safari)
  if (!('closedBy' in HTMLDialogElement.prototype)) {
    const outside = (e) => {
      const r = settingsDialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    let pressedOutside = false;
    settingsDialog.addEventListener('pointerdown', (e) => {
      pressedOutside = outside(e);
    });
    settingsDialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && outside(e)) settingsDialog.close();
    });
  }

  // Global keyboard shortcuts (avoid hijacking typing inside inputs/dialogs)
  document.addEventListener('keydown', (e) => {
    if (settingsDialog.open) return;
    if (e.key === 'Escape') {
      if (!inspector.hidden) closeInspector();
      else if (sidebar.classList.contains('is-open')) setSidebarOpen(false);
    }
  });

  return {
    setData,
    setSidebarOpen,
    isSidebarOpen: () => sidebar.classList.contains('is-open'),
    switchTab,
    openInspector,
    closeInspector,
    isInspectorOpen: () => !inspector.hidden,
    getActiveInspectorId: () => activeInspectorId,
    showTooltip,
    hideTooltip,
    openSettings,
    isSettingsOpen: () => settingsDialog.open,
  };
}
