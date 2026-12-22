/**
 * Cross-browser DOM label overlay with:
 * - Horizon backface culling (zero per-frame Vector3 heap allocation)
 * - Priority-based 2D screen-space bounding-box collision avoidance (zero overlapping soup!)
 * - Respects active layer visibility and user label toggle
 */

import * as THREE from 'three';
import { LAYER_RADII } from '../config.js';
import { latLonToCoords } from '../geo.js';

const _pos = new THREE.Vector3();
const _norm = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _proj = new THREE.Vector3();

function rectsOverlap(a, b, pad = 6) {
  return !(
    a.right + pad < b.left ||
    a.left - pad > b.right ||
    a.bottom + pad < b.top ||
    a.top - pad > b.bottom
  );
}

export function createLabelOverlay(container) {
  let items = [];
  let enabled = true;
  let selectedId = null;

  function setLabels(entries) {
    container.replaceChildren();
    items = [];

    for (const entry of entries) {
      const node = document.createElement('div');
      node.className = 'globe-label';
      node.textContent = entry.text;
      if (entry.dotColor) {
        node.style.setProperty('--label-accent', entry.dotColor);
      }
      container.appendChild(node);

      const p = latLonToCoords(entry.lat, entry.lon, LAYER_RADII.label);
      items.push({
        id: entry.id,
        layer: entry.layer,
        priority: entry.priority ?? 5,
        position: new THREE.Vector3(p.x, p.y, p.z),
        node,
        width: Math.max(44, entry.text.length * 12 + 22),
        height: 22,
      });
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    container.hidden = !enabled;
  }

  function setSelectedId(id) {
    selectedId = id ?? null;
  }

  function update(camera, width, height, layerVisibility) {
    if (!enabled || items.length === 0) return;

    const candidates = [];
    const camPos = camera.position;

    for (const item of items) {
      const layerOn = !item.layer || layerVisibility[item.layer] !== false;
      if (!layerOn) {
        item.node.style.opacity = '0';
        continue;
      }

      _pos.copy(item.position);
      _norm.copy(_pos).normalize();
      _toCam.subVectors(camPos, _pos).normalize();

      // Only show labels clearly on the front hemisphere facing the viewer
      const facing = _norm.dot(_toCam);
      if (facing < 0.24) {
        item.node.style.opacity = '0';
        continue;
      }

      _proj.copy(_pos).project(camera);
      if (_proj.z < -1 || _proj.z > 1) {
        item.node.style.opacity = '0';
        continue;
      }

      const x = (_proj.x * 0.5 + 0.5) * width;
      const y = (-_proj.y * 0.5 + 0.5) * height;

      // Avoid edge clipping behind HUD corners
      if (x < 70 || x > width - 70 || y < 90 || y > height - 86) {
        item.node.style.opacity = '0';
        continue;
      }

      const isSelected = item.id === selectedId;
      candidates.push({
        item,
        x,
        y,
        facing,
        isSelected,
        score: (isSelected ? 1000 : 0) + item.priority * 10 + facing * 6,
      });
    }

    // Highest priority & most front-facing labels win screen space first
    candidates.sort((a, b) => b.score - a.score);

    const accepted = [];
    const maxLabels = width < 700 ? 10 : 18;

    for (const cand of candidates) {
      const { item, x, y, isSelected } = cand;
      const hw = item.width / 2;
      const hh = item.height / 2;
      const rect = { left: x - hw, right: x + hw, top: y - hh, bottom: y + hh };

      const blocked =
        !isSelected && (accepted.length >= maxLabels || accepted.some((r) => rectsOverlap(rect, r)));

      if (blocked) {
        item.node.style.opacity = '0';
        continue;
      }

      accepted.push(rect);
      item.node.classList.toggle('is-selected', isSelected);
      item.node.style.transform = `translate(-50%, -50%) translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
      item.node.style.opacity = isSelected ? '1' : Math.min(0.95, 0.55 + cand.facing * 0.5).toFixed(2);
    }
  }

  return {
    setLabels,
    setEnabled,
    setSelectedId,
    update,
  };
}
