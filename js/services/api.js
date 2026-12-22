/**
 * Data acquisition services with AbortController timeouts, strict parsing,
 * honest status reporting ('live' | 'demo' | 'fallback'), and graceful degradation.
 * Zero API keys are hardcoded in source.
 */

import {
  API_ENDPOINTS,
  EONET_CATEGORY_MAP,
  FETCH_TIMEOUT_MS,
  WMO_WEATHER_LABELS,
} from '../config.js';
import { CITIES } from '../data/cities.js';
import { DEMO_NEWS } from '../data/news-demo.js';
import { safeHttpUrl } from '../ui/sanitize.js';

export function appendCacheBust(url, nowMs = Date.now()) {
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}_=${nowMs}`;
}

export async function fetchWithTimeout(url, { timeoutMs = FETCH_TIMEOUT_MS, responseType = 'json', cacheBust = true } = {}) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const requestUrl = cacheBust ? appendCacheBust(url) : url;
  try {
    const res = await fetch(requestUrl, { signal: controller.signal, cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return responseType === 'text' ? await res.text() : await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function formatLocalDateTime(isoOrMs) {
  if (!isoOrMs) return '';
  const dt = new Date(isoOrMs);
  if (Number.isNaN(dt.getTime())) return String(isoOrMs);
  return dt.toLocaleString('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

/**
 * Parse NASA FIRMS CSV by header column names instead of brittle fixed indices.
 */
export function parseFirmsCsv(csvText, limit = 40) {
  if (typeof csvText !== 'string' || !csvText.trim()) return [];
  const lines = csvText.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const idx = (names) => names.map((n) => headers.indexOf(n)).find((i) => i >= 0) ?? -1;

  const latIdx = idx(['latitude', 'lat']);
  const lonIdx = idx(['longitude', 'lon']);
  const brightIdx = idx(['bright_ti4', 'brightness', 'bright_t31']);
  const confIdx = idx(['confidence']);
  const dateIdx = idx(['acq_date']);
  const timeIdx = idx(['acq_time']);
  const frpIdx = idx(['frp']);

  if (latIdx < 0 || lonIdx < 0) return [];

  const results = [];
  for (let i = 1; i < lines.length && results.length < limit; i++) {
    const row = lines[i].split(',').map((v) => v.trim());
    const lat = Number.parseFloat(row[latIdx]);
    const lon = Number.parseFloat(row[lonIdx]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) continue;

    const brightness = brightIdx >= 0 ? Number.parseFloat(row[brightIdx]) : null;
    const frp = frpIdx >= 0 ? Number.parseFloat(row[frpIdx]) : null;
    results.push({
      id: `firms-${i}-${lat.toFixed(2)}-${lon.toFixed(2)}`,
      title: `卫星热异常点 (${lat.toFixed(2)}, ${lon.toFixed(2)})`,
      lat,
      lon,
      brightness: Number.isFinite(brightness) ? brightness : null,
      frp: Number.isFinite(frp) ? frp : null,
      confidence: confIdx >= 0 ? row[confIdx] || 'nominal' : 'nominal',
      date: dateIdx >= 0 ? row[dateIdx] || '' : '',
      time: timeIdx >= 0 ? row[timeIdx] || '' : '',
      source: 'NASA FIRMS',
      url: 'https://firms.modaps.eosdis.nasa.gov/map/',
    });
  }
  return results;
}

function getGeometryPoint(geometry) {
  if (!Array.isArray(geometry) || geometry.length === 0) return null;
  const latest = geometry[geometry.length - 1];
  if (!latest?.coordinates) return null;

  if (latest.type === 'Point' && latest.coordinates.length >= 2) {
    return { lon: Number(latest.coordinates[0]), lat: Number(latest.coordinates[1]), date: latest.date, mag: latest.magnitudeValue, unit: latest.magnitudeUnit };
  }
  if (latest.type === 'Polygon' && Array.isArray(latest.coordinates[0]) && latest.coordinates[0].length > 0) {
    const ring = latest.coordinates[0];
    const sum = ring.reduce((acc, p) => [acc[0] + Number(p[0] || 0), acc[1] + Number(p[1] || 0)], [0, 0]);
    return { lon: sum[0] / ring.length, lat: sum[1] / ring.length, date: latest.date, mag: latest.magnitudeValue, unit: latest.magnitudeUnit };
  }
  return null;
}

function buildFallbackQuakes() {
  const now = Date.now();
  return [
    { id: 'fb-q1', mag: 5.4, place: '日本本州东海岸近海（离线示例）', lat: 36.4, lon: 141.6, depth: 32.0, time: now - 3600 * 1000 * 2, url: 'https://earthquake.usgs.gov/' },
    { id: 'fb-q2', mag: 4.9, place: '智利北部沿海（离线示例）', lat: -22.1, lon: -70.4, depth: 45.2, time: now - 3600 * 1000 * 4, url: 'https://earthquake.usgs.gov/' },
    { id: 'fb-q3', mag: 4.6, place: '印度尼西亚苏门答腊南部（离线示例）', lat: -4.2, lon: 101.8, depth: 28.5, time: now - 3600 * 1000 * 7, url: 'https://earthquake.usgs.gov/' },
    { id: 'fb-q4', mag: 4.2, place: '美国阿拉斯加南部（离线示例）', lat: 58.9, lon: -152.3, depth: 18.0, time: now - 3600 * 1000 * 10, url: 'https://earthquake.usgs.gov/' },
    { id: 'fb-q5', mag: 3.9, place: '希腊克里特岛附近海域（离线示例）', lat: 34.8, lon: 25.1, depth: 22.4, time: now - 3600 * 1000 * 13, url: 'https://earthquake.usgs.gov/' },
    { id: 'fb-q6', mag: 5.1, place: '新西兰北岛以东海域（离线示例）', lat: -36.9, lon: 179.4, depth: 41.0, time: now - 3600 * 1000 * 16, url: 'https://earthquake.usgs.gov/' },
  ];
}

function buildFallbackFires() {
  const today = new Date().toISOString().slice(0, 10);
  return [
    { id: 'fb-f1', title: '加利福尼亚山麓热异常（离线示例）', lat: 34.2, lon: -118.1, brightness: 348, confidence: 'high', date: today, source: '离线示例', url: 'https://eonet.gsfc.nasa.gov/' },
    { id: 'fb-f2', title: '亚马孙南部林区火点（离线示例）', lat: -10.8, lon: -56.4, brightness: 362, confidence: 'high', date: today, source: '离线示例', url: 'https://eonet.gsfc.nasa.gov/' },
    { id: 'fb-f3', title: '澳大利亚东南部林火（离线示例）', lat: -34.5, lon: 149.8, brightness: 339, confidence: 'nominal', date: today, source: '离线示例', url: 'https://eonet.gsfc.nasa.gov/' },
    { id: 'fb-f4', title: '地中海沿岸干燥火点（离线示例）', lat: 39.2, lon: -1.4, brightness: 325, confidence: 'nominal', date: today, source: '离线示例', url: 'https://eonet.gsfc.nasa.gov/' },
    { id: 'fb-f5', title: '非洲中部草原火点（离线示例）', lat: -8.6, lon: 25.3, brightness: 356, confidence: 'high', date: today, source: '离线示例', url: 'https://eonet.gsfc.nasa.gov/' },
    { id: 'fb-f6', title: '西伯利亚泰加林火点（离线示例）', lat: 60.5, lon: 112.8, brightness: 331, confidence: 'nominal', date: today, source: '离线示例', url: 'https://eonet.gsfc.nasa.gov/' },
  ];
}

function buildFallbackAqi() {
  return CITIES.map((city) => ({
    ...city,
    cityId: city.id,
    aqi: city.baseAqi,
    pm25: city.pm25,
    pm10: city.pm10,
    source: '基准示例',
    status: 'fallback',
    url: `https://aqicn.org/city/${encodeURIComponent(city.id)}/`,
  }));
}

export async function fetchEarthquakes() {
  try {
    const json = await fetchWithTimeout(API_ENDPOINTS.usgsQuakes);
    const features = Array.isArray(json?.features) ? json.features : [];
    const quakes = features
      .map((f) => {
        const coords = f?.geometry?.coordinates;
        const props = f?.properties;
        if (!Array.isArray(coords) || coords.length < 2 || !props) return null;
        const lon = Number(coords[0]);
        const lat = Number(coords[1]);
        const depth = Number(coords[2] ?? 0);
        const mag = Number(props.mag ?? 0);
        if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
        return {
          id: String(f.id || `q-${lat}-${lon}-${props.time}`),
          mag,
          place: String(props.place || `${lat.toFixed(2)}, ${lon.toFixed(2)}`),
          lat,
          lon,
          depth: Number.isFinite(depth) ? depth : 0,
          time: Number(props.time) || Date.now(),
          tsunami: Boolean(props.tsunami),
          source: 'USGS',
          url: safeHttpUrl(props.url) || 'https://earthquake.usgs.gov/',
        };
      })
      .filter(Boolean)
      .sort((a, b) => b.time - a.time);

    if (quakes.length === 0) throw new Error('Empty USGS response');
    // Keep freshest 60 plus any significant M4.0+ events so both recency and hazard severity stay visible
    const picked = new Map();
    quakes.slice(0, 55).forEach((q) => picked.set(q.id, q));
    quakes.filter((q) => q.mag >= 4.0).slice(0, 35).forEach((q) => picked.set(q.id, q));
    const items = Array.from(picked.values()).sort((a, b) => b.time - a.time);
    return {
      items,
      totalCount: quakes.length,
      generatedAt: Number(json?.metadata?.generated) || Date.now(),
      status: 'live',
      source: 'USGS (24h 实时)',
    };
  } catch (err) {
    console.warn('[ThreeEarth] USGS earthquakes fallback:', err?.message || err);
    const fallback = buildFallbackQuakes();
    return { items: fallback, totalCount: fallback.length, status: 'fallback', source: '离线示例' };
  }
}

export async function fetchWildfires(firmsApiKey = '') {
  const trimmedKey = typeof firmsApiKey === 'string' ? firmsApiKey.trim() : '';

  // Optional user-supplied NASA FIRMS key (stored only locally in browser)
  if (trimmedKey && /^[A-Za-z0-9]{16,64}$/.test(trimmedKey)) {
    try {
      const url = `${API_ENDPOINTS.firmsBase}/${encodeURIComponent(trimmedKey)}/VIIRS_SNPP_NRT/world/1`;
      const csv = await fetchWithTimeout(url, { responseType: 'text', timeoutMs: 11000 });
      const parsed = parseFirmsCsv(csv, 45);
      if (parsed.length > 0) {
        return { items: parsed, totalCount: parsed.length, status: 'live', source: 'NASA FIRMS' };
      }
    } catch (err) {
      console.warn('[ThreeEarth] User FIRMS key request failed, falling back to EONET:', err?.message || err);
    }
  }

  // Primary keyless live source: NASA EONET v3
  try {
    const json = await fetchWithTimeout(API_ENDPOINTS.nasaEonetFires);
    const events = Array.isArray(json?.events) ? json.events : [];
    const items = events
      .map((ev) => {
        const pt = getGeometryPoint(ev.geometry);
        if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lon)) return null;
        const srcUrl = safeHttpUrl(ev?.sources?.[0]?.url) || safeHttpUrl(ev.link) || 'https://eonet.gsfc.nasa.gov/';
        const ts = pt.date ? Date.parse(pt.date) : NaN;
        return {
          id: String(ev.id || `fire-${pt.lat}-${pt.lon}`),
          title: String(ev.title || '活跃火点事件'),
          lat: pt.lat,
          lon: pt.lon,
          timeMs: Number.isFinite(ts) ? ts : null,
          date: Number.isFinite(ts) ? formatLocalDateTime(ts) : '',
          magnitude: Number.isFinite(pt.mag) ? `${pt.mag} ${pt.unit || ''}`.trim() : null,
          brightness: null,
          confidence: 'EONET 认证事件',
          source: 'NASA EONET',
          url: srcUrl,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.timeMs || 0) - (a.timeMs || 0));

    if (items.length === 0) throw new Error('Empty EONET events');
    return { items, totalCount: items.length, status: 'live', source: 'NASA EONET' };
  } catch (err) {
    console.warn('[ThreeEarth] NASA EONET fallback:', err?.message || err);
    const fallback = buildFallbackFires();
    return { items: fallback, totalCount: fallback.length, status: 'fallback', source: '离线示例' };
  }
}

export async function fetchGlobalAqi() {
  const chunkSize = 28;
  const chunks = [];
  for (let i = 0; i < CITIES.length; i += chunkSize) {
    chunks.push(CITIES.slice(i, i + chunkSize));
  }

  try {
    const responses = await Promise.all(
      chunks.map((chunk) => {
        const lats = chunk.map((c) => c.lat).join(',');
        const lons = chunk.map((c) => c.lon).join(',');
        const url = `${API_ENDPOINTS.openMeteoAqi}?latitude=${lats}&longitude=${lons}&current=us_aqi,pm2_5,pm10&timezone=auto`;
        return fetchWithTimeout(url);
      })
    );

    const merged = [];
    let liveCount = 0;

    chunks.forEach((chunk, chunkIdx) => {
      const payload = responses[chunkIdx];
      const rows = Array.isArray(payload) ? payload : [payload];
      chunk.forEach((city, idx) => {
        const cur = rows[idx]?.current;
        const aqi = Number(cur?.us_aqi);
        const pm25 = Number(cur?.pm2_5);
        const pm10 = Number(cur?.pm10);
        const hasLive = Number.isFinite(aqi);
        if (hasLive) liveCount++;
        merged.push({
          ...city,
          cityId: city.id,
          aqi: hasLive ? Math.round(aqi) : city.baseAqi,
          pm25: Number.isFinite(pm25) ? Number(pm25.toFixed(1)) : city.pm25,
          pm10: Number.isFinite(pm10) ? Number(pm10.toFixed(1)) : city.pm10,
          updatedAt: cur?.time ? String(cur.time).replace('T', ' ') : '',
          timezone: rows[idx]?.timezone || '本地时间',
          source: hasLive ? 'Open-Meteo' : '基准示例',
          status: hasLive ? 'live' : 'fallback',
          url: `https://aqicn.org/city/${encodeURIComponent(city.id)}/`,
        });
      });
    });

    if (liveCount === 0) throw new Error('No live AQI values returned');
    return { items: merged, totalCount: merged.length, status: 'live', source: 'Open-Meteo' };
  } catch (err) {
    console.warn('[ThreeEarth] Open-Meteo AQI fallback:', err?.message || err);
    const fallback = buildFallbackAqi();
    return { items: fallback, totalCount: fallback.length, status: 'fallback', source: '基准示例' };
  }
}

export async function fetchGlobalEvents() {
  try {
    const json = await fetchWithTimeout(API_ENDPOINTS.nasaEonetEvents);
    const events = Array.isArray(json?.events) ? json.events : [];
    const items = events
      .map((ev) => {
        const pt = getGeometryPoint(ev.geometry);
        if (!pt || !Number.isFinite(pt.lat) || !Number.isFinite(pt.lon)) return null;
        const catId = ev?.categories?.[0]?.id || '';
        const catMeta = EONET_CATEGORY_MAP[catId] || { tag: '气候', label: ev?.categories?.[0]?.title || '环境事件', color: '#38bdf8' };
        const ts = pt.date ? Date.parse(pt.date) : NaN;
        const srcUrl = safeHttpUrl(ev?.sources?.[0]?.url) || safeHttpUrl(ev.link) || 'https://eonet.gsfc.nasa.gov/';
        return {
          id: String(ev.id || `ev-${pt.lat}-${pt.lon}`),
          city: catMeta.label,
          country: '全球监测',
          tag: catMeta.tag,
          lat: pt.lat,
          lon: pt.lon,
          timeMs: Number.isFinite(ts) ? ts : null,
          date: Number.isFinite(ts) ? formatLocalDateTime(ts) : '',
          title: String(ev.title || '全球环境事件'),
          desc: `类型：${catMeta.label}${Number.isFinite(pt.mag) ? ` · 观测强度 ${pt.mag} ${pt.unit || ''}`.trim() : ''} · 最近观测：${Number.isFinite(ts) ? formatLocalDateTime(ts) : '近期'}`,
          source: 'NASA EONET',
          status: 'live',
          url: srcUrl,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (b.timeMs || 0) - (a.timeMs || 0));

    if (items.length === 0) throw new Error('Empty EONET events');
    return { items, totalCount: items.length, status: 'live', source: 'NASA EONET' };
  } catch (err) {
    console.warn('[ThreeEarth] NASA EONET events fallback to demo briefings:', err?.message || err);
    return {
      items: DEMO_NEWS.map((item) => ({ ...item, status: 'demo' })),
      totalCount: DEMO_NEWS.length,
      status: 'demo',
      source: '演示简报',
    };
  }
}

export function fetchDemoNews() {
  return {
    items: DEMO_NEWS.map((item) => ({ ...item, status: 'demo' })),
    totalCount: DEMO_NEWS.length,
    status: 'demo',
    source: '演示简报',
  };
}

/**
 * Fetch live weather + air quality for an arbitrary clicked coordinate on Earth.
 */
export async function fetchPointEnvironment(lat, lon) {
  const latStr = lat.toFixed(4);
  const lonStr = lon.toFixed(4);
  const wxUrl = `${API_ENDPOINTS.openMeteoWeather}?latitude=${latStr}&longitude=${lonStr}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`;
  const aqUrl = `${API_ENDPOINTS.openMeteoAqi}?latitude=${latStr}&longitude=${lonStr}&current=us_aqi,pm2_5,pm10&timezone=auto`;

  const [wxRes, aqRes] = await Promise.allSettled([
    fetchWithTimeout(wxUrl, { timeoutMs: 6500 }),
    fetchWithTimeout(aqUrl, { timeoutMs: 6500 }),
  ]);

  const wx = wxRes.status === 'fulfilled' ? wxRes.value?.current : null;
  const aq = aqRes.status === 'fulfilled' ? aqRes.value?.current : null;

  return {
    live: Boolean(wx || aq),
    temperature: Number.isFinite(Number(wx?.temperature_2m)) ? Number(wx.temperature_2m) : null,
    humidity: Number.isFinite(Number(wx?.relative_humidity_2m)) ? Number(wx.relative_humidity_2m) : null,
    windSpeed: Number.isFinite(Number(wx?.wind_speed_10m)) ? Number(wx.wind_speed_10m) : null,
    weatherLabel: wx?.weather_code !== undefined ? WMO_WEATHER_LABELS[wx.weather_code] || `WMO ${wx.weather_code}` : null,
    aqi: Number.isFinite(Number(aq?.us_aqi)) ? Math.round(Number(aq.us_aqi)) : null,
    pm25: Number.isFinite(Number(aq?.pm2_5)) ? Number(Number(aq.pm2_5).toFixed(1)) : null,
    pm10: Number.isFinite(Number(aq?.pm10)) ? Number(Number(aq.pm10).toFixed(1)) : null,
  };
}
