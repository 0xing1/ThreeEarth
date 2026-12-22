/**
 * Builds, animates, updates visibility, and properly disposes 3D data layers.
 * Uses reusable scratch vectors so per-frame updates generate zero heap garbage.
 */

import * as THREE from 'three';
import { classifyAqi, classifyQuake, GLOBE_RADIUS, LAYER_RADII, TAG_COLORS } from '../config.js';
import { latLonToCoords } from '../geo.js';

const _toCam = new THREE.Vector3();
const _normal = new THREE.Vector3();
const _worldPos = new THREE.Vector3();
const _up = new THREE.Vector3(0, 1, 0);

export function disposeGroup(group) {
  const geometries = new Set();
  const materials = new Set();

  group.traverse((obj) => {
    if (obj.geometry) geometries.add(obj.geometry);
    if (obj.material) {
      if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
      else materials.add(obj.material);
    }
  });

  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
  group.clear();
}

export function orientTangent(object3d, pos) {
  // Orient local +Z axis along outward surface normal so rings lie tangent to globe
  object3d.position.copy(pos);
  _normal.copy(pos).multiplyScalar(2);
  object3d.lookAt(_normal);
}

export function createLayerManager(scene) {
  const layers = {
    quake: new THREE.Group(),
    fire: new THREE.Group(),
    aqi: new THREE.Group(),
    news: new THREE.Group(),
  };
  Object.entries(layers).forEach(([name, group]) => {
    group.name = `layer-${name}`;
    scene.add(group);
  });

  // Selection reticle ring that glides to the currently clicked point or marker
  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.145, 40),
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    })
  );
  selectionRing.visible = false;
  selectionRing.name = 'selection-reticle';
  scene.add(selectionRing);

  const animatedRings = [];
  const pulsingBeacons = [];
  const pickablesByLayer = {
    quake: [],
    fire: [],
    aqi: [],
    news: [],
  };

  // Shared geometries reduce GPU memory churn and draw-setup cost
  const sharedPinGeo = new THREE.SphereGeometry(1, 14, 14);
  const sharedHaloGeo = new THREE.RingGeometry(0.85, 1.0, 32);

  function rebuildLayer(layerName, buildFn) {
    const group = layers[layerName];
    // Preserve shared geometries from disposal by rebuilding only non-shared mats/geos cleanly
    const materials = new Set();
    const privateGeos = new Set();
    group.traverse((obj) => {
      if (obj.geometry && obj.geometry !== sharedPinGeo && obj.geometry !== sharedHaloGeo) {
        privateGeos.add(obj.geometry);
      }
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => materials.add(m));
        else materials.add(obj.material);
      }
    });
    privateGeos.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    group.clear();

    pickablesByLayer[layerName] = [];
    for (let i = animatedRings.length - 1; i >= 0; i--) {
      if (animatedRings[i].layer === layerName) animatedRings.splice(i, 1);
    }
    for (let i = pulsingBeacons.length - 1; i >= 0; i--) {
      if (pulsingBeacons[i].layer === layerName) pulsingBeacons.splice(i, 1);
    }

    buildFn(group);
  }

  function renderQuakes(quakes) {
    rebuildLayer('quake', (group) => {
      quakes.forEach((eq) => {
        const cls = classifyQuake(eq.mag);
        const posObj = latLonToCoords(eq.lat, eq.lon, LAYER_RADII.quake);
        const pos = new THREE.Vector3(posObj.x, posObj.y, posObj.z);
        const radius = 0.042 + Math.max(0, eq.mag - 2) * 0.015;

        const mat = new THREE.MeshStandardMaterial({
          color: cls.hex,
          emissive: cls.hex,
          emissiveIntensity: 0.95,
          roughness: 0.3,
        });
        const sphere = new THREE.Mesh(sharedPinGeo, mat);
        sphere.scale.setScalar(radius);
        sphere.position.copy(pos);
        sphere.userData = { type: 'quake', ...eq, levelLabel: cls.label, color: cls.color };
        group.add(sphere);
        pickablesByLayer.quake.push(sphere);

        const ringMat = new THREE.MeshBasicMaterial({
          color: cls.hex,
          transparent: true,
          opacity: 0.65,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(sharedHaloGeo, ringMat);
        orientTangent(ring, pos);
        const baseScale = radius * 1.45;
        ring.scale.setScalar(baseScale);
        ring.userData = { isDecoration: true };
        group.add(ring);

        animatedRings.push({
          layer: 'quake',
          mesh: ring,
          mat: ringMat,
          baseScale,
          speed: 0.45 + Math.min(0.45, eq.mag * 0.06),
          phase: ((eq.lat + eq.lon) * 0.17) % 1,
        });
      });
    });
  }

  function renderFires(fires) {
    rebuildLayer('fire', (group) => {
      fires.forEach((f, idx) => {
        const posObj = latLonToCoords(f.lat, f.lon, LAYER_RADII.fire);
        const pos = new THREE.Vector3(posObj.x, posObj.y, posObj.z);
        const intensity = f.brightness ? Math.min(1, Math.max(0.25, (f.brightness - 280) / 140)) : 0.7;
        const size = 0.044 + intensity * 0.025;

        const mat = new THREE.MeshStandardMaterial({
          color: 0xff6b2b,
          emissive: 0xff4500,
          emissiveIntensity: 1.05,
          roughness: 0.35,
        });
        const sphere = new THREE.Mesh(sharedPinGeo, mat);
        sphere.scale.setScalar(size);
        sphere.position.copy(pos);
        sphere.userData = { type: 'fire', ...f, color: '#fb923c' };
        group.add(sphere);
        pickablesByLayer.fire.push(sphere);

        // Short radiant plume perpendicular to surface
        const plumeGeo = new THREE.ConeGeometry(size * 0.55, 0.14 + intensity * 0.16, 10);
        const plumeMat = new THREE.MeshBasicMaterial({
          color: 0xfb923c,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        const plume = new THREE.Mesh(plumeGeo, plumeMat);
        _normal.copy(pos).normalize();
        plume.position.copy(pos).addScaledVector(_normal, 0.06 + intensity * 0.06);
        plume.quaternion.setFromUnitVectors(_up, _normal);
        plume.userData = { isDecoration: true };
        group.add(plume);

        pulsingBeacons.push({
          layer: 'fire',
          mesh: sphere,
          baseScale: size,
          phase: idx * 0.85,
        });
      });
    });
  }

  function renderAqi(cityReadings) {
    rebuildLayer('aqi', (group) => {
      cityReadings.forEach((entry) => {
        const cls = classifyAqi(entry.aqi);
        const posObj = latLonToCoords(entry.lat, entry.lon, LAYER_RADII.aqi);
        const pos = new THREE.Vector3(posObj.x, posObj.y, posObj.z);
        const domeScale = 0.055 + Math.min(0.11, entry.aqi / 2200);

        // Outer translucent air-quality halo dome
        const haloMat = new THREE.MeshBasicMaterial({
          color: cls.hex,
          transparent: true,
          opacity: 0.24,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(sharedPinGeo, haloMat);
        halo.scale.setScalar(domeScale);
        halo.position.copy(pos);
        halo.userData = { type: 'aqi', ...entry, levelLabel: cls.label, color: cls.color };
        group.add(halo);

        // Crisp inner dot so marker position stays accurate and clickable
        const coreMat = new THREE.MeshBasicMaterial({ color: cls.hex });
        const core = new THREE.Mesh(sharedPinGeo, coreMat);
        core.scale.setScalar(0.028);
        core.position.copy(pos);
        core.userData = halo.userData;
        group.add(core);

        pickablesByLayer.aqi.push(halo);
      });
    });
  }

  function renderNews(newsItems) {
    rebuildLayer('news', (group) => {
      newsItems.forEach((item) => {
        const colorStr = TAG_COLORS[item.tag] || '#38bdf8';
        const colorHex = new THREE.Color(colorStr);
        const posObj = latLonToCoords(item.lat, item.lon, LAYER_RADII.news);
        const pos = new THREE.Vector3(posObj.x, posObj.y, posObj.z);

        const mat = new THREE.MeshStandardMaterial({
          color: colorHex,
          emissive: colorHex,
          emissiveIntensity: 0.85,
          roughness: 0.25,
        });
        const pin = new THREE.Mesh(sharedPinGeo, mat);
        pin.scale.setScalar(0.042);
        pin.position.copy(pos);
        pin.userData = { type: 'news', ...item, color: colorStr };
        group.add(pin);
        pickablesByLayer.news.push(pin);
      });
    });
  }

  function setSelection(lat, lon, color = '#7dd3fc') {
    const posObj = latLonToCoords(lat, lon, LAYER_RADII.selection);
    const pos = new THREE.Vector3(posObj.x, posObj.y, posObj.z);
    orientTangent(selectionRing, pos);
    selectionRing.material.color.set(color);
    selectionRing.visible = true;
  }

  function clearSelection() {
    selectionRing.visible = false;
  }

  function getVisiblePickables() {
    const out = [];
    for (const [layerName, list] of Object.entries(pickablesByLayer)) {
      if (!layers[layerName].visible) continue;
      for (const obj of list) {
        if (obj.visible) out.push(obj);
      }
    }
    return out;
  }

  function isPointVisibleFromCamera(worldVec, cameraPos, horizonBias = 0.06) {
    _normal.copy(worldVec).normalize();
    _toCam.subVectors(cameraPos, worldVec).normalize();
    return _normal.dot(_toCam) > horizonBias;
  }

  function updateVisibility(cameraPos) {
    for (const group of Object.values(layers)) {
      if (!group.visible) continue;
      for (const child of group.children) {
        _worldPos.copy(child.position);
        child.visible = isPointVisibleFromCamera(_worldPos, cameraPos, 0.04);
      }
    }
    if (selectionRing.visible) {
      selectionRing.visible = isPointVisibleFromCamera(selectionRing.position, cameraPos, -0.02);
    }
  }

  function updateAnimations(nowSec, reducedMotion = false) {
    if (reducedMotion) return;

    // Gentle expanding shockwave rings (period ~2.6s => well below 3Hz flash limit)
    for (const entry of animatedRings) {
      if (!entry.mesh.visible) continue;
      const t = (nowSec * entry.speed + entry.phase) % 1;
      const scale = entry.baseScale * (1 + t * 2.1);
      entry.mesh.scale.setScalar(scale);
      entry.mat.opacity = (1 - t) * 0.65;
    }

    // Subtle slow breathing pulse on active wildfires (~0.6Hz)
    for (const entry of pulsingBeacons) {
      if (!entry.mesh.visible) continue;
      const factor = 1 + Math.sin(nowSec * 3.2 + entry.phase) * 0.14;
      entry.mesh.scale.setScalar(entry.baseScale * factor);
    }

    if (selectionRing.visible) {
      const s = 1 + Math.sin(nowSec * 3.5) * 0.12;
      selectionRing.scale.setScalar(s);
    }
  }

  function setLayerVisible(name, visible) {
    if (layers[name]) layers[name].visible = Boolean(visible);
  }

  function isLayerVisible(name) {
    return Boolean(layers[name]?.visible);
  }

  return {
    layers,
    renderQuakes,
    renderFires,
    renderAqi,
    renderNews,
    setSelection,
    clearSelection,
    getVisiblePickables,
    updateVisibility,
    updateAnimations,
    setLayerVisible,
    isLayerVisible,
    globeRadius: GLOBE_RADIUS,
  };
}
