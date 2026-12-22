/**
 * ThreeEarth application entry point.
 * Connects WebGL globe, data services, collision-free labels, raycasting,
 * click-anywhere live queries, keyboard shortcuts, and accessible HUD controls.
 */

import * as THREE from 'three';
import { CAMERA_CONFIG, REFRESH_INTERVAL_MS, STORAGE_KEYS } from './config.js';
import { coordsToLatLon, countWithinRadius, findNearest } from './geo.js';
import { createGlobeScene } from './scene/globe.js';
import { createLabelOverlay } from './scene/labels.js';
import { createLayerManager } from './scene/layers.js';
import {
  fetchEarthquakes,
  fetchGlobalAqi,
  fetchGlobalEvents,
  fetchPointEnvironment,
  fetchWildfires,
} from './services/api.js';
import { createHudController } from './ui/hud.js';
import { createPanelsController } from './ui/panels.js';

const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

function readStorage(key, fallback) {
  try {
    const val = localStorage.getItem(key);
    return val === null ? fallback : val;
  } catch {
    return fallback;
  }
}

function writeStorage(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore storage quota/privacy mode errors
  }
}

function showFatalError(container, message) {
  const box = document.createElement('div');
  box.className = 'fatal-error';
  const title = document.createElement('h2');
  title.textContent = '无法初始化 3D 地球视图';
  const desc = document.createElement('p');
  desc.textContent = message;
  box.append(title, desc);
  container.replaceChildren(box);
}

async function bootstrap() {
  const viewport = document.getElementById('globe-viewport');
  const labelContainer = document.getElementById('label-overlay');
  const legendEl = document.getElementById('legend');

  const savedInterval = Number(readStorage(STORAGE_KEYS.refreshIntervalMs, String(REFRESH_INTERVAL_MS)));
  let settings = {
    firmsApiKey: readStorage(STORAGE_KEYS.firmsKey, ''),
    autoRefresh: readStorage(STORAGE_KEYS.autoRefresh, '1') !== '0',
    refreshIntervalMs: Number.isFinite(savedInterval) && savedInterval >= 60000 ? savedInterval : REFRESH_INTERVAL_MS,
    showLabels: readStorage(STORAGE_KEYS.showLabels, '1') !== '0',
  };

  let globe;
  try {
    globe = await createGlobeScene(viewport, { reducedMotion: reducedMotionQuery.matches });
  } catch (err) {
    console.error('[ThreeEarth] WebGL initialization failed:', err);
    showFatalError(viewport, '当前浏览器或设备未开启 WebGL 支持，请使用最新版 Chrome / Edge / Firefox 访问。');
    document.getElementById('loading-pill').hidden = true;
    return;
  }

  const layerMgr = createLayerManager(globe.scene);
  const labelOverlay = createLabelOverlay(labelContainer);
  labelOverlay.setEnabled(settings.showLabels);

  let latestData = { quakes: [], fires: [], aqi: [], news: [] };
  let activePointToken = 0;

  const hud = createHudController({
    onRefresh: (opts) => refreshAllData(opts),
  });
  hud.setAutoRefresh(settings.autoRefresh, settings.refreshIntervalMs);

  function focusOnItem(item) {
    if (!item || !Number.isFinite(item.lat) || !Number.isFinite(item.lon)) return;
    globe.flyTo(item.lat, item.lon, CAMERA_CONFIG.focusDistance);
    layerMgr.setSelection(item.lat, item.lon, item.color || '#7dd3fc');
    labelOverlay.setSelectedId(item.type === 'aqi' ? `city-${item.cityId}` : null);
    panels.openInspector(item);
    hud.announce(`已定位到${item.name || item.title || item.place || '目标点'}`);
  }

  const panels = createPanelsController({
    onFocusItem: focusOnItem,
    onClearSelection: () => {
      layerMgr.clearSelection();
      labelOverlay.setSelectedId(null);
    },
    getSettings: () => settings,
    onSaveSettings: ({ firmsApiKey, autoRefresh, refreshIntervalMs }) => {
      const keyChanged = firmsApiKey !== settings.firmsApiKey;
      const nextInterval = Number.isFinite(refreshIntervalMs) ? refreshIntervalMs : settings.refreshIntervalMs;
      settings = { ...settings, firmsApiKey, autoRefresh, refreshIntervalMs: nextInterval };
      writeStorage(STORAGE_KEYS.firmsKey, firmsApiKey);
      writeStorage(STORAGE_KEYS.autoRefresh, autoRefresh ? '1' : '0');
      writeStorage(STORAGE_KEYS.refreshIntervalMs, String(nextInterval));
      hud.setAutoRefresh(autoRefresh, nextInterval);
      hud.announce('设置已保存');
      if (keyChanged) refreshAllData();
    },
  });

  // --- Layer Toggle Buttons ---
  const layerBtns = {
    quake: document.getElementById('toggle-quake'),
    fire: document.getElementById('toggle-fire'),
    aqi: document.getElementById('toggle-aqi'),
    news: document.getElementById('toggle-news'),
  };

  Object.entries(layerBtns).forEach(([layerName, btn]) => {
    btn.setAttribute('aria-pressed', 'true');
    btn.classList.add('is-active');
    btn.addEventListener('click', () => {
      const next = !layerMgr.isLayerVisible(layerName);
      layerMgr.setLayerVisible(layerName, next);
      btn.setAttribute('aria-pressed', String(next));
      btn.classList.toggle('is-active', next);
      hud.announce(`${btn.dataset.layerLabel || layerName}图层已${next ? '显示' : '隐藏'}`);
    });
  });

  // --- Label Toggle ---
  const labelsBtn = document.getElementById('toggle-labels');
  const syncLabelsBtn = () => {
    labelsBtn.setAttribute('aria-pressed', String(settings.showLabels));
    labelsBtn.classList.toggle('is-active', settings.showLabels);
    labelOverlay.setEnabled(settings.showLabels);
  };
  syncLabelsBtn();
  labelsBtn.addEventListener('click', () => {
    settings.showLabels = !settings.showLabels;
    writeStorage(STORAGE_KEYS.showLabels, settings.showLabels ? '1' : '0');
    syncLabelsBtn();
    hud.announce(`城市标注已${settings.showLabels ? '显示' : '隐藏'}`);
  });

  // --- Legend Toggle ---
  const legendBtn = document.getElementById('toggle-legend');
  legendBtn.setAttribute('aria-pressed', 'true');
  legendBtn.classList.add('is-active');
  legendBtn.addEventListener('click', () => {
    const nextVisible = legendEl.hidden;
    legendEl.hidden = !nextVisible;
    legendBtn.setAttribute('aria-pressed', String(nextVisible));
    legendBtn.classList.toggle('is-active', nextVisible);
  });

  // --- Auto-Rotate Toggle (label swaps Pause/Play, so intentionally omit aria-pressed per a11y rule) ---
  const rotateBtn = document.getElementById('toggle-rotate');
  const rotateText = document.getElementById('rotate-btn-text');
  const syncRotateBtn = () => {
    const rotating = globe.controls.autoRotate;
    rotateBtn.classList.toggle('is-active', rotating);
    rotateText.textContent = rotating ? '暂停' : '旋转';
    rotateBtn.setAttribute('aria-label', rotating ? '暂停地球自动旋转' : '开启地球自动旋转');
  };
  syncRotateBtn();
  rotateBtn.addEventListener('click', () => {
    globe.controls.autoRotate = !globe.controls.autoRotate;
    syncRotateBtn();
  });

  reducedMotionQuery.addEventListener('change', (e) => {
    if (e.matches) {
      globe.controls.autoRotate = false;
      syncRotateBtn();
    }
  });

  // --- Reset View & Manual Refresh ---
  document.getElementById('reset-view').addEventListener('click', () => {
    globe.resetView();
    hud.announce('已重置地球视角');
  });

  document.getElementById('refresh-all').addEventListener('click', () => {
    refreshAllData({ silent: false });
  });

  // --- Keyboard shortcuts ---
  document.addEventListener('keydown', (e) => {
    if (panels.isSettingsOpen()) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'r' || e.key === 'R') {
      globe.resetView();
    } else if (e.code === 'Space' && e.target === document.body) {
      e.preventDefault();
      globe.controls.autoRotate = !globe.controls.autoRotate;
      syncRotateBtn();
    }
  });

  // --- Data Refresh ---
  let refreshing = false;
  async function refreshAllData({ silent = false } = {}) {
    if (refreshing) return;
    refreshing = true;
    hud.setLoading(true);
    try {
      const [quakeRes, fireRes, aqiRes, newsRes] = await Promise.all([
        fetchEarthquakes(),
        fetchWildfires(settings.firmsApiKey),
        fetchGlobalAqi(),
        fetchGlobalEvents(),
      ]);

      latestData = {
        quakes: quakeRes.items,
        fires: fireRes.items,
        aqi: aqiRes.items,
        news: newsRes.items,
      };

      layerMgr.renderQuakes(latestData.quakes);
      layerMgr.renderFires(latestData.fires);
      layerMgr.renderAqi(latestData.aqi);
      layerMgr.renderNews(latestData.news);

      labelOverlay.setLabels(
        latestData.aqi.map((city) => ({
          id: `city-${city.cityId}`,
          layer: 'aqi',
          lat: city.lat,
          lon: city.lon,
          text: city.name,
          priority: city.priority,
          dotColor: '#38bdf8',
        }))
      );

      panels.setData(latestData);
      hud.updateSourceHealth({
        quake: quakeRes,
        fire: fireRes,
        aqi: aqiRes,
        news: newsRes,
      });
      hud.updateStats({
        quake: quakeRes.totalCount,
        fire: fireRes.totalCount,
        aqi: aqiRes.totalCount,
        news: newsRes.totalCount,
      });
      hud.markUpdated(Date.now());

      if (!silent) {
        hud.announce(`数据已更新：地震 ${quakeRes.totalCount} 条，山火 ${fireRes.totalCount} 条，空气质量 ${aqiRes.totalCount} 城，事件 ${newsRes.totalCount} 条`);
      }

      // Signal readiness for automated visual verification
      window.__THREEEARTH_READY__ = true;
      window.__THREEEARTH_STATE__ = {
        quakeCount: quakeRes.totalCount,
        quakeStatus: quakeRes.status,
        quakeNewestMs: quakeRes.items[0]?.time || null,
        fireCount: fireRes.totalCount,
        fireStatus: fireRes.status,
        aqiCount: aqiRes.totalCount,
        aqiStatus: aqiRes.status,
        aqiSampleUpdated: aqiRes.items[0]?.updatedAt || '',
        newsCount: newsRes.totalCount,
        newsStatus: newsRes.status,
        usedFallbackTexture: globe.usedFallbackTexture,
      };
    } finally {
      refreshing = false;
      hud.setLoading(false);
    }
  }

  // --- Pointer Interactions (strictly bound to canvas + drag threshold) ---
  const raycaster = new THREE.Raycaster();
  const pointerNdc = new THREE.Vector2();
  const canvas = globe.renderer.domElement;
  let downPos = null;
  let hoverQueued = false;
  let lastHoverEvent = null;

  function toNdc(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  }

  canvas.addEventListener('pointerdown', (e) => {
    downPos = { x: e.clientX, y: e.clientY };
  });

  canvas.addEventListener('pointerup', async (e) => {
    if (!downPos) return;
    const dist = Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y);
    downPos = null;
    if (dist > 6) return; // Ignore orbit drags

    toNdc(e.clientX, e.clientY);
    raycaster.setFromCamera(pointerNdc, globe.camera);

    // 1. Check visible markers first
    const markerHits = raycaster.intersectObjects(layerMgr.getVisiblePickables(), false);
    if (markerHits.length > 0) {
      const data = markerHits[0].object.userData;
      focusOnItem(data);
      return;
    }

    // 2. Otherwise query arbitrary surface coordinate on Earth!
    const earthHits = raycaster.intersectObject(globe.earthMesh, false);
    if (earthHits.length > 0) {
      const hitPt = earthHits[0].point;
      const { lat, lon } = coordsToLatLon(hitPt.x, hitPt.y, hitPt.z);
      const token = ++activePointToken;

      const nearestCity = findNearest(lat, lon, latestData.aqi);
      const nearestQuake = findNearest(lat, lon, latestData.quakes);
      const nearbyFireCount = countWithinRadius(lat, lon, latestData.fires, 1500);

      layerMgr.setSelection(lat, lon, '#7dd3fc');
      labelOverlay.setSelectedId(null);
      panels.openInspector({
        type: 'point',
        id: `pt-${lat.toFixed(2)}-${lon.toFixed(2)}`,
        lat,
        lon,
        loading: true,
        nearestCity,
        nearestQuake,
        nearbyFireCount,
      });

      const env = await fetchPointEnvironment(lat, lon);
      if (token !== activePointToken) return; // Ignore stale response
      panels.openInspector({
        type: 'point',
        id: `pt-${lat.toFixed(2)}-${lon.toFixed(2)}`,
        lat,
        lon,
        loading: false,
        env,
        nearestCity,
        nearestQuake,
        nearbyFireCount,
      });
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    lastHoverEvent = e;
    if (hoverQueued) return;
    hoverQueued = true;
    requestAnimationFrame(() => {
      hoverQueued = false;
      if (!lastHoverEvent || downPos) {
        panels.hideTooltip();
        return;
      }
      toNdc(lastHoverEvent.clientX, lastHoverEvent.clientY);
      raycaster.setFromCamera(pointerNdc, globe.camera);
      const hits = raycaster.intersectObjects(layerMgr.getVisiblePickables(), false);
      if (hits.length > 0) {
        canvas.style.cursor = 'pointer';
        panels.showTooltip(lastHoverEvent.clientX, lastHoverEvent.clientY, hits[0].object.userData);
      } else {
        canvas.style.cursor = 'grab';
        panels.hideTooltip();
      }
    });
  });

  canvas.addEventListener('pointerleave', () => panels.hideTooltip());

  // --- Resize handling ---
  window.addEventListener('resize', globe.resize);

  // --- Debug hook for deterministic visual verification ---
  window.__THREEEARTH_VIEW__ = {
    flyTo: (lat, lon, dist) => {
      globe.flyTo(lat, lon, dist ?? CAMERA_CONFIG.initialDistance, 0);
      globe.stepCamera(performance.now() + 100);
      globe.controls.update();
    },
    setAutoRotate: (on) => {
      globe.controls.autoRotate = Boolean(on);
      syncRotateBtn();
    },
    openSidebar: (tab) => {
      if (tab) panels.switchTab(tab);
      panels.setSidebarOpen(true);
    },
    focusCity: (cityId) => {
      const city = latestData.aqi.find((c) => c.cityId === cityId);
      if (city) focusOnItem({ type: 'aqi', ...city });
    },
    openSettings: () => panels.openSettings(),
  };

  // --- Main Render Loop ---
  function animate(nowMs) {
    requestAnimationFrame(animate);
    globe.stepCamera(nowMs);
    globe.controls.update();

    if (globe.cloudMesh && !reducedMotionQuery.matches && globe.controls.autoRotate) {
      globe.cloudMesh.rotation.y += 0.00035;
    }

    layerMgr.updateVisibility(globe.camera.position);
    layerMgr.updateAnimations(nowMs * 0.001, reducedMotionQuery.matches);

    const w = viewport.clientWidth || window.innerWidth;
    const h = viewport.clientHeight || window.innerHeight;
    labelOverlay.update(globe.camera, w, h, {
      quake: layerMgr.isLayerVisible('quake'),
      fire: layerMgr.isLayerVisible('fire'),
      aqi: layerMgr.isLayerVisible('aqi'),
      news: layerMgr.isLayerVisible('news'),
    });

    globe.renderer.render(globe.scene, globe.camera);
  }

  requestAnimationFrame(animate);
  await refreshAllData();
}

bootstrap();
