/**
 * Loads bundled local planet textures with procedural canvas fallback
 * so the globe remains recognizable even if image assets fail to load.
 */

import * as THREE from 'three';

function createFallbackEarthCanvas() {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Deep ocean gradient
  const ocean = ctx.createLinearGradient(0, 0, 0, h);
  ocean.addColorStop(0, '#132a46');
  ocean.addColorStop(0.25, '#0b2545');
  ocean.addColorStop(0.5, '#0d315c');
  ocean.addColorStop(0.75, '#0b2545');
  ocean.addColorStop(1, '#18324d');
  ctx.fillStyle = ocean;
  ctx.fillRect(0, 0, w, h);

  // Subtle graticule lines
  ctx.strokeStyle = 'rgba(110, 180, 255, 0.14)';
  ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 30) {
    const x = ((lon + 180) / 360) * w;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  for (let lat = -60; lat <= 60; lat += 30) {
    const y = ((90 - lat) / 180) * h;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }

  // Stylized fallback land silhouettes (equirectangular approx)
  const polys = [
    [[-168, 66], [-140, 70], [-95, 68], [-64, 52], [-76, 35], [-82, 25], [-98, 22], [-112, 32], [-125, 48], [-152, 60]],
    [[-80, 10], [-62, 6], [-36, -6], [-42, -23], [-58, -38], [-70, -54], [-74, -36], [-81, -5]],
    [[-10, 36], [4, 44], [14, 54], [28, 60], [42, 64], [38, 46], [24, 38], [8, 40]],
    [[-16, 16], [-10, 32], [12, 34], [32, 30], [44, 12], [50, 2], [38, -22], [20, -34], [12, -16], [-4, 6]],
    [[34, 42], [44, 68], [96, 72], [148, 66], [164, 60], [142, 46], [122, 38], [120, 22], [104, 10], [88, 22], [72, 10], [60, 24], [48, 28]],
    [[114, -22], [128, -14], [142, -12], [154, -26], [146, -38], [130, -34], [116, -32]],
    [[-52, 78], [-22, 82], [-20, 66], [-44, 60], [-56, 68]],
    [[-180, -68], [180, -68], [180, -90], [-180, -90]],
  ];

  ctx.fillStyle = '#204a3d';
  ctx.strokeStyle = 'rgba(130, 210, 185, 0.35)';
  ctx.lineWidth = 1.5;
  for (const poly of polys) {
    ctx.beginPath();
    poly.forEach(([lon, lat], idx) => {
      const x = ((lon + 180) / 360) * w;
      const y = ((90 - lat) / 180) * h;
      if (idx === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function loadTextureSafe(loader, url, isColor = false) {
  return new Promise((resolve) => {
    loader.load(
      url,
      (tex) => {
        if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 4;
        resolve(tex);
      },
      undefined,
      () => resolve(null)
    );
  });
}

export async function loadEarthTextures(basePath = './assets/textures') {
  const loader = new THREE.TextureLoader();
  const [map, specularMap, normalMap, cloudMap] = await Promise.all([
    loadTextureSafe(loader, `${basePath}/earth_atmos_2048.jpg`, true),
    loadTextureSafe(loader, `${basePath}/earth_specular_2048.jpg`, false),
    loadTextureSafe(loader, `${basePath}/earth_normal_2048.jpg`, false),
    loadTextureSafe(loader, `${basePath}/earth_clouds_1024.png`, true),
  ]);

  const usedFallback = !map;
  return {
    map: map ?? createFallbackEarthCanvas(),
    specularMap,
    normalMap,
    cloudMap,
    usedFallback,
  };
}
