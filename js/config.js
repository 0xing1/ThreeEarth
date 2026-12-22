/**
 * ThreeEarth global configuration & shared domain constants.
 * All public endpoints used by default are keyless and CORS-enabled.
 */

export const GLOBE_RADIUS = 3.0;
export const LAYER_RADII = Object.freeze({
  clouds: 3.018,
  atmosphere: 3.24,
  graticule: 3.004,
  news: 3.09,
  quake: 3.065,
  fire: 3.08,
  aqi: 3.05,
  selection: 3.095,
  label: 3.24,
});

export const CAMERA_CONFIG = Object.freeze({
  fov: 42,
  near: 0.1,
  far: 1000,
  initialLat: 26,
  initialLon: 108,
  initialDistance: 10.6,
  minDistance: 4.6,
  maxDistance: 18,
  focusDistance: 7.4,
});

export const REFRESH_INTERVAL_MS = 60 * 1000;
export const REFRESH_INTERVAL_OPTIONS = Object.freeze([
  { value: 60 * 1000, label: '每 1 分钟' },
  { value: 2 * 60 * 1000, label: '每 2 分钟' },
  { value: 5 * 60 * 1000, label: '每 5 分钟' },
]);
export const FETCH_TIMEOUT_MS = 9000;

export const API_ENDPOINTS = Object.freeze({
  usgsQuakes: 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson',
  nasaEonetFires: 'https://eonet.gsfc.nasa.gov/api/v3/events?category=wildfires&status=open&limit=40',
  nasaEonetEvents: 'https://eonet.gsfc.nasa.gov/api/v3/events?status=open&days=30&limit=50',
  openMeteoAqi: 'https://air-quality-api.open-meteo.com/v1/air-quality',
  openMeteoWeather: 'https://api.open-meteo.com/v1/forecast',
  firmsBase: 'https://firms.modaps.eosdis.nasa.gov/api/area/csv',
});

export const STORAGE_KEYS = Object.freeze({
  firmsKey: 'threeearth.firmsApiKey',
  autoRefresh: 'threeearth.autoRefresh',
  refreshIntervalMs: 'threeearth.refreshIntervalMs',
  showLabels: 'threeearth.showLabels',
});

export const AQI_LEVELS = Object.freeze([
  { max: 50, label: '优', labelEn: 'Good', color: '#22c55e', hex: 0x22c55e },
  { max: 100, label: '良', labelEn: 'Moderate', color: '#eab308', hex: 0xeab308 },
  { max: 150, label: '轻度敏感', labelEn: 'USG', color: '#f97316', hex: 0xf97316 },
  { max: 200, label: '中度污染', labelEn: 'Unhealthy', color: '#ef4444', hex: 0xef4444 },
  { max: 300, label: '重度污染', labelEn: 'Very Unhealthy', color: '#a855f7', hex: 0xa855f7 },
  { max: Infinity, label: '严重污染', labelEn: 'Hazardous', color: '#9f1239', hex: 0x9f1239 },
]);

export function classifyAqi(value) {
  const numeric = Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  return AQI_LEVELS.find((lvl) => numeric <= lvl.max) ?? AQI_LEVELS[AQI_LEVELS.length - 1];
}

export function classifyQuake(mag) {
  const m = Number.isFinite(mag) ? mag : 0;
  if (m >= 6.5) return { label: '强震', color: '#ef4444', hex: 0xef4444 };
  if (m >= 5.0) return { label: '中强震', color: '#f97316', hex: 0xf97316 };
  if (m >= 4.0) return { label: '有感地震', color: '#f59e0b', hex: 0xf59e0b };
  return { label: '微震', color: '#facc15', hex: 0xfacc15 };
}

export const NEWS_TAGS = Object.freeze(['all', '风暴', '山火', '火山', '洪水', '海冰', '气候', '地震', '能源', '公共卫生', '经济', '科技']);

export const EONET_CATEGORY_MAP = Object.freeze({
  wildfires: { tag: '山火', label: '山火事件', color: '#fb923c' },
  severeStorms: { tag: '风暴', label: '强风暴 / 气旋', color: '#38bdf8' },
  volcanoes: { tag: '火山', label: '火山活动', color: '#f43f5e' },
  floods: { tag: '洪水', label: '洪涝灾害', color: '#60a5fa' },
  seaLakeIce: { tag: '海冰', label: '海冰 / 冰山', color: '#67e8f9' },
  drought: { tag: '气候', label: '干旱异常', color: '#fbbf24' },
  dustHaze: { tag: '气候', label: '沙尘 / 烟霾', color: '#d97706' },
  landslides: { tag: '地震', label: '滑坡灾害', color: '#f59e0b' },
  tempExtremes: { tag: '气候', label: '极端温度', color: '#fb7185' },
  earthquakes: { tag: '地震', label: '地震事件', color: '#f59e0b' },
});

export const TAG_COLORS = Object.freeze({
  风暴: '#38bdf8',
  山火: '#fb923c',
  火山: '#f43f5e',
  洪水: '#60a5fa',
  海冰: '#67e8f9',
  气候: '#38bdf8',
  地震: '#f59e0b',
  能源: '#34d399',
  公共卫生: '#fb7185',
  经济: '#60a5fa',
  科技: '#a78bfa',
});

export const WMO_WEATHER_LABELS = Object.freeze({
  0: '晴朗',
  1: '大部晴朗',
  2: '局部多云',
  3: '阴天',
  45: '雾',
  48: '雾凇',
  51: '毛毛雨',
  53: '中度毛毛雨',
  55: '密集毛毛雨',
  56: '冻毛毛雨',
  57: '强冻毛毛雨',
  61: '小雨',
  63: '中雨',
  65: '大雨',
  66: '轻度冻雨',
  67: '强冻雨',
  71: '小雪',
  73: '中雪',
  75: '大雪',
  77: '米雪',
  80: '阵雨',
  81: '中阵雨',
  82: '强阵雨',
  85: '阵雪',
  86: '强阵雪',
  95: '雷暴',
  96: '雷暴伴小冰雹',
  99: '雷暴伴强冰雹',
});

export const DATA_STATUS_META = Object.freeze({
  live: { text: '实时', className: 'status-live' },
  demo: { text: '演示', className: 'status-demo' },
  fallback: { text: '兜底', className: 'status-fallback' },
  loading: { text: '加载中', className: 'status-loading' },
});
