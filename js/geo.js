/**
 * Pure spherical geometry helpers aligned strictly with Three.js SphereGeometry UV mapping.
 *
 * Three.js SphereGeometry maps equirectangular textures with:
 *   u = (lon + 180) / 360  =>  phi   = (lon + 180) * DEG2RAD
 *   v = (lat + 90) / 180   =>  theta = (90 - lat) * DEG2RAD
 *   x = -r * sin(theta) * cos(phi)
 *   y =  r * cos(theta)
 *   z =  r * sin(theta) * sin(phi)
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const EARTH_RADIUS_KM = 6371;

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function latLonToCoords(lat, lon, radius = 3) {
  const safeLat = clamp(Number(lat) || 0, -90, 90);
  const safeLon = Number(lon) || 0;
  const theta = (90 - safeLat) * DEG2RAD;
  const phi = (safeLon + 180) * DEG2RAD;
  const sinTheta = Math.sin(theta);

  return {
    x: -radius * sinTheta * Math.cos(phi),
    y: radius * Math.cos(theta),
    z: radius * sinTheta * Math.sin(phi),
  };
}

export function coordsToLatLon(x, y, z) {
  const r = Math.hypot(x, y, z);
  if (r === 0) return { lat: 0, lon: 0 };

  const lat = 90 - Math.acos(clamp(y / r, -1, 1)) * RAD2DEG;
  let phi = Math.atan2(z, -x);
  if (phi < 0) phi += Math.PI * 2;
  let lon = phi * RAD2DEG - 180;
  if (lon < -180) lon += 360;
  if (lon > 180) lon -= 360;

  return { lat, lon };
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const dLat = (lat2 - lat1) * DEG2RAD;
  const dLon = (lon2 - lon1) * DEG2RAD;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1 * DEG2RAD) * Math.cos(lat2 * DEG2RAD) * Math.sin(dLon / 2) ** 2;
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function findNearest(lat, lon, items, getLat = (d) => d.lat, getLon = (d) => d.lon) {
  let best = null;
  let bestDist = Infinity;
  for (const item of items) {
    const iLat = Number(getLat(item));
    const iLon = Number(getLon(item));
    if (!Number.isFinite(iLat) || !Number.isFinite(iLon)) continue;
    const dist = haversineKm(lat, lon, iLat, iLon);
    if (dist < bestDist) {
      bestDist = dist;
      best = item;
    }
  }
  return best ? { item: best, distanceKm: bestDist } : null;
}

export function countWithinRadius(lat, lon, items, radiusKm, getLat = (d) => d.lat, getLon = (d) => d.lon) {
  let count = 0;
  for (const item of items) {
    const iLat = Number(getLat(item));
    const iLon = Number(getLon(item));
    if (!Number.isFinite(iLat) || !Number.isFinite(iLon)) continue;
    if (haversineKm(lat, lon, iLat, iLon) <= radiusKm) count++;
  }
  return count;
}

export function formatCoord(lat, lon) {
  const ns = lat >= 0 ? 'N' : 'S';
  const ew = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${ns}, ${Math.abs(lon).toFixed(2)}°${ew}`;
}
