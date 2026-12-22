import assert from 'node:assert/strict';
import test from 'node:test';
import { classifyAqi, classifyQuake } from '../js/config.js';
import { CITIES, CITY_BY_ID } from '../js/data/cities.js';
import { coordsToLatLon, countWithinRadius, findNearest, formatCoord, haversineKm, latLonToCoords } from '../js/geo.js';
import { appendCacheBust, formatLocalDateTime, parseFirmsCsv } from '../js/services/api.js';
import { formatCountdown } from '../js/ui/hud.js';
import { safeHttpUrl } from '../js/ui/sanitize.js';

test('latLonToCoords matches Three.js SphereGeometry UV landmarks', () => {
  const r = 3;
  // Equator Prime Meridian (u=0.5, v=0.5) => (+r, 0, 0)
  const g0 = latLonToCoords(0, 0, r);
  assert.ok(Math.abs(g0.x - r) < 1e-9);
  assert.ok(Math.abs(g0.y) < 1e-9);
  assert.ok(Math.abs(g0.z) < 1e-9);

  // Equator 90E => (0, 0, -r)
  const gE = latLonToCoords(0, 90, r);
  assert.ok(Math.abs(gE.x) < 1e-9);
  assert.ok(Math.abs(gE.z + r) < 1e-9);

  // Equator 90W => (0, 0, +r)
  const gW = latLonToCoords(0, -90, r);
  assert.ok(Math.abs(gW.x) < 1e-9);
  assert.ok(Math.abs(gW.z - r) < 1e-9);

  // North Pole => (0, +r, 0)
  const np = latLonToCoords(90, 25, r);
  assert.ok(Math.abs(np.y - r) < 1e-9);
});

test('latLonToCoords <-> coordsToLatLon roundtrip across all hemispheres', () => {
  const samples = [
    [39.9042, 116.4074],   // Beijing
    [35.6762, 139.6503],   // Tokyo
    [51.5074, -0.1278],    // London
    [40.7128, -74.006],    // New York
    [-23.5505, -46.6333],  // Sao Paulo
    [-33.8688, 151.2093],  // Sydney
    [30.0444, 31.2357],    // Cairo
    [0, 179.2],            // Near IDL east
    [0, -179.2],           // Near IDL west
  ];
  for (const [lat, lon] of samples) {
    const p = latLonToCoords(lat, lon, 3.0);
    const back = coordsToLatLon(p.x, p.y, p.z);
    assert.ok(Math.abs(back.lat - lat) < 1e-6, `lat mismatch for ${lat},${lon}: got ${back.lat}`);
    assert.ok(Math.abs(back.lon - lon) < 1e-6, `lon mismatch for ${lat},${lon}: got ${back.lon}`);
  }
});

test('haversineKm and nearest/radius helpers return realistic distances', () => {
  const bjSh = haversineKm(39.9042, 116.4074, 31.2304, 121.4737);
  assert.ok(bjSh > 1050 && bjSh < 1090, `Beijing-Shanghai distance expected ~1068km, got ${bjSh}`);

  const nearest = findNearest(39.9, 116.4, CITIES);
  assert.equal(nearest.item.id, 'beijing');
  assert.ok(nearest.distanceKm < 5);

  const nearbyCount = countWithinRadius(35.68, 139.65, CITIES, 600);
  assert.ok(nearbyCount >= 2); // Tokyo + Osaka
  assert.equal(formatCoord(39.9042, -74.006), '39.90°N, 74.01°W');
});

test('CITIES single source of truth has unique IDs and valid coordinates', () => {
  assert.equal(CITY_BY_ID.size, CITIES.length);
  for (const c of CITIES) {
    assert.ok(c.lat >= -90 && c.lat <= 90);
    assert.ok(c.lon >= -180 && c.lon <= 180);
    assert.ok(typeof c.name === 'string' && c.name.length > 0);
  }
});

test('parseFirmsCsv reads columns by header name regardless of column order', () => {
  const csv = [
    'country_id,longitude,latitude,frp,acq_date,acq_time,bright_ti4,confidence',
    'USA,-118.25,34.05,42.3,2026-12-22,0530,351.2,high',
    'BRA,-55.10,-12.40,18.7,2026-12-22,0612,334.8,nominal',
  ].join('\n');
  const parsed = parseFirmsCsv(csv, 10);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0].lat, 34.05);
  assert.equal(parsed[0].lon, -118.25);
  assert.equal(parsed[0].brightness, 351.2);
  assert.equal(parsed[0].frp, 42.3);
  assert.equal(parsed[0].confidence, 'high');
});

test('safeHttpUrl blocks javascript/data/vbscript URLs and permits http/https', () => {
  assert.equal(safeHttpUrl('https://earthquake.usgs.gov/earthquakes/'), 'https://earthquake.usgs.gov/earthquakes/');
  assert.equal(safeHttpUrl('http://example.com/a'), 'http://example.com/a');
  assert.equal(safeHttpUrl('javascript:alert(1)'), null);
  assert.equal(safeHttpUrl('data:text/html,<script>alert(1)</script>'), null);
  assert.equal(safeHttpUrl(''), null);
});

test('classifyAqi and classifyQuake handle edge values cleanly', () => {
  assert.equal(classifyAqi(20).label, '优');
  assert.equal(classifyAqi(85).label, '良');
  assert.equal(classifyAqi(180).label, '中度污染');
  assert.equal(classifyAqi(350).label, '严重污染');
  assert.equal(classifyQuake(3.2).label, '微震');
  assert.equal(classifyQuake(5.6).label, '中强震');
  assert.equal(classifyQuake(7.1).label, '强震');
});

test('appendCacheBust adds timestamp without corrupting existing query strings', () => {
  assert.equal(appendCacheBust('https://example.com/a.json', 123), 'https://example.com/a.json?_=123');
  assert.equal(appendCacheBust('https://example.com/a?x=1', 456), 'https://example.com/a?x=1&_=456');
});

test('formatCountdown and formatLocalDateTime format cleanly', () => {
  assert.equal(formatCountdown(60000), '01:00');
  assert.equal(formatCountdown(5100), '00:06');
  assert.equal(formatCountdown(0), '00:00');
  assert.ok(formatLocalDateTime('2026-12-22T15:00:00Z').length >= 10);
});
