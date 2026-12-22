/**
 * Three.js scene, Earth globe, drifting clouds, Fresnel atmosphere halo,
 * subtle graticule lines, OrbitControls, and smooth camera fly-to controller.
 */

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CAMERA_CONFIG, GLOBE_RADIUS, LAYER_RADII } from '../config.js';
import { latLonToCoords } from '../geo.js';
import { loadEarthTextures } from '../services/textures.js';

function createStarfield(count = 2800) {
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const palette = [
    new THREE.Color(0xcbd5f5),
    new THREE.Color(0xffffff),
    new THREE.Color(0x93c5fd),
    new THREE.Color(0xfef3c7),
  ];

  // Deterministic LCG so starfield stays identical across reloads
  let seed = 42197;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < count; i++) {
    const r = 140 + rand() * 140;
    const theta = rand() * Math.PI * 2;
    const phi = Math.acos(rand() * 2 - 1);
    const sinPhi = Math.sin(phi);
    positions[i * 3] = r * sinPhi * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.cos(phi);
    positions[i * 3 + 2] = r * sinPhi * Math.sin(theta);

    const tint = palette[Math.floor(rand() * palette.length)];
    const brightness = 0.55 + rand() * 0.45;
    colors[i * 3] = tint.r * brightness;
    colors[i * 3 + 1] = tint.g * brightness;
    colors[i * 3 + 2] = tint.b * brightness;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.PointsMaterial({
    size: 0.42,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
  });
  return new THREE.Points(geo, mat);
}

function createOuterAtmosphereMesh() {
  const geo = new THREE.SphereGeometry(3.38, 72, 72);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(0x38bdf8) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        // On BackSide sphere, dot is 0 at outer edge and negative toward center behind Earth
        float backFacing = clamp(-dot(vNormal, vViewDir), 0.0, 1.0);
        float intensity = pow(backFacing, 3.0) * 1.45;
        gl_FragColor = vec4(glowColor, intensity);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

function createInnerAtmosphereMesh() {
  const geo = new THREE.SphereGeometry(3.028, 72, 72);
  const mat = new THREE.ShaderMaterial({
    uniforms: {
      glowColor: { value: new THREE.Color(0x60a5fa) },
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 glowColor;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float rim = 1.0 - max(dot(vNormal, vViewDir), 0.0);
        float intensity = pow(rim, 3.8) * 0.62;
        gl_FragColor = vec4(glowColor, intensity);
      }
    `,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide,
    transparent: true,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

function createGraticule(radius = LAYER_RADII.graticule) {
  const group = new THREE.Group();
  const mat = new THREE.LineBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.08,
    depthWrite: false,
  });

  // Parallels every 30 deg
  for (const lat of [-60, -30, 0, 30, 60]) {
    const pts = [];
    for (let lon = -180; lon <= 180; lon += 4) {
      const p = latLonToCoords(lat, lon, radius);
      pts.push(new THREE.Vector3(p.x, p.y, p.z));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.Line(geo, mat));
  }

  // Meridians every 30 deg
  for (let lon = -180; lon < 180; lon += 30) {
    const pts = [];
    for (let lat = -90; lat <= 90; lat += 4) {
      const p = latLonToCoords(lat, lon, radius);
      pts.push(new THREE.Vector3(p.x, p.y, p.z));
    }
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    group.add(new THREE.Line(geo, mat));
  }

  return group;
}

export async function createGlobeScene(container, { reducedMotion = false } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030712);

  const width = container.clientWidth || window.innerWidth;
  const height = container.clientHeight || window.innerHeight;
  const aspect = width / height;

  const responsiveFov = aspect < 1 ? Math.min(72, CAMERA_CONFIG.fov / Math.max(0.55, aspect * 1.05)) : CAMERA_CONFIG.fov;

  const camera = new THREE.PerspectiveCamera(
    responsiveFov,
    aspect,
    CAMERA_CONFIG.near,
    CAMERA_CONFIG.far
  );

  const initialPos = latLonToCoords(
    CAMERA_CONFIG.initialLat,
    CAMERA_CONFIG.initialLon,
    CAMERA_CONFIG.initialDistance
  );
  camera.position.set(initialPos.x, initialPos.y, initialPos.z);

  const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setSize(width, height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.domElement.setAttribute('aria-label', '可交互的三维地球视图，支持拖拽旋转、滚轮缩放与点击查询');
  container.appendChild(renderer.domElement);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.autoRotate = !reducedMotion;
  controls.autoRotateSpeed = 0.32;
  controls.minDistance = CAMERA_CONFIG.minDistance;
  controls.maxDistance = CAMERA_CONFIG.maxDistance;
  controls.rotateSpeed = 0.65;
  controls.zoomSpeed = 0.85;

  // Lighting balanced so dark hemisphere and continents read clearly
  const ambient = new THREE.AmbientLight(0x9bb8e8, 0.92);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.65);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff7ed, 1.65);
  sun.position.set(12, 8, 10);
  scene.add(sun);

  const rim = new THREE.DirectionalLight(0x60a5fa, 0.7);
  rim.position.set(-10, -4, -10);
  scene.add(rim);

  scene.add(createStarfield());

  const textures = await loadEarthTextures('./assets/textures');

  const earthMat = new THREE.MeshPhongMaterial({
    map: textures.map,
    specularMap: textures.specularMap || undefined,
    specular: new THREE.Color(0x284766),
    shininess: 14,
    normalMap: textures.normalMap || undefined,
    normalScale: new THREE.Vector2(0.55, 0.55),
    emissive: new THREE.Color(0x061022),
    emissiveIntensity: 0.45,
  });

  const earthMesh = new THREE.Mesh(new THREE.SphereGeometry(GLOBE_RADIUS, 72, 72), earthMat);
  earthMesh.name = 'earth';
  scene.add(earthMesh);

  let cloudMesh = null;
  if (textures.cloudMap) {
    cloudMesh = new THREE.Mesh(
      new THREE.SphereGeometry(LAYER_RADII.clouds, 64, 64),
      new THREE.MeshPhongMaterial({
        map: textures.cloudMap,
        transparent: true,
        opacity: 0.24,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    scene.add(cloudMesh);
  }

  scene.add(createInnerAtmosphereMesh());
  scene.add(createOuterAtmosphereMesh());
  const graticule = createGraticule();
  scene.add(graticule);

  // Subtle orbital ring
  const orbitRing = new THREE.Mesh(
    new THREE.TorusGeometry(3.52, 0.0045, 8, 220),
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
    })
  );
  orbitRing.rotation.x = Math.PI / 2;
  scene.add(orbitRing);

  // Smooth fly-to animation state
  let flyState = null;
  const startQuat = new THREE.Vector3();
  const targetVec = new THREE.Vector3();

  function flyTo(lat, lon, distance = CAMERA_CONFIG.focusDistance, durationMs = 850) {
    const dest = latLonToCoords(lat, lon, 1);
    targetVec.set(dest.x, dest.y, dest.z).normalize();
    startQuat.copy(camera.position).normalize();

    flyState = {
      startDir: startQuat.clone(),
      endDir: targetVec.clone(),
      startDist: camera.position.length(),
      endDist: THREE.MathUtils.clamp(distance, CAMERA_CONFIG.minDistance, CAMERA_CONFIG.maxDistance),
      startTime: performance.now(),
      duration: reducedMotion ? 0 : durationMs,
    };
  }

  function resetView() {
    flyTo(CAMERA_CONFIG.initialLat, CAMERA_CONFIG.initialLon, CAMERA_CONFIG.initialDistance, 900);
  }

  // Cancel active camera fly-to when user manually drags or zooms
  controls.addEventListener('start', () => {
    flyState = null;
  });

  function stepCamera(now) {
    if (!flyState) return;
    const elapsed = now - flyState.startTime;
    const t = flyState.duration <= 0 ? 1 : Math.min(1, elapsed / flyState.duration);
    // Cubic ease-out
    const eased = 1 - Math.pow(1 - t, 3);

    // Spherical interpolation of direction vector
    const dot = THREE.MathUtils.clamp(flyState.startDir.dot(flyState.endDir), -1, 1);
    const omega = Math.acos(dot);
    const dir = new THREE.Vector3();
    if (omega < 0.0001) {
      dir.copy(flyState.endDir);
    } else {
      const sinOmega = Math.sin(omega);
      dir
        .copy(flyState.startDir)
        .multiplyScalar(Math.sin((1 - eased) * omega) / sinOmega)
        .addScaledVector(flyState.endDir, Math.sin(eased * omega) / sinOmega)
        .normalize();
    }
    const dist = THREE.MathUtils.lerp(flyState.startDist, flyState.endDist, eased);
    camera.position.copy(dir.multiplyScalar(dist));
    controls.target.set(0, 0, 0);

    if (t >= 1) flyState = null;
  }

  function resize() {
    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    const nextAspect = w / h;
    camera.fov = nextAspect < 1 ? Math.min(72, CAMERA_CONFIG.fov / Math.max(0.55, nextAspect * 1.05)) : CAMERA_CONFIG.fov;
    camera.aspect = nextAspect;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  return {
    scene,
    camera,
    renderer,
    controls,
    earthMesh,
    cloudMesh,
    graticule,
    orbitRing,
    usedFallbackTexture: textures.usedFallback,
    flyTo,
    resetView,
    stepCamera,
    resize,
  };
}
