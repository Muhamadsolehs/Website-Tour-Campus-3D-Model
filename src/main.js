import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DObject, CSS2DRenderer } from 'three/addons/renderers/CSS2DRenderer.js';
import { STOPS } from './campus-data.js';

/* ------------------------------------------------------------------ *
 * DOM
 * ------------------------------------------------------------------ */
const canvas = document.querySelector('#scene');
const labelHost = document.querySelector('#labels');
const loader = document.querySelector('#loader');
const loaderBar = document.querySelector('#loader-bar');
const loaderPct = document.querySelector('#loader-pct');
const hero = document.querySelector('#hero');
const card = document.querySelector('#card');
const cardCat = document.querySelector('#card-cat');
const cardTitle = document.querySelector('#card-title');
const cardDesc = document.querySelector('#card-desc');
const cardFacilities = document.querySelector('#card-facilities');
const cardIndex = document.querySelector('#card-index');
const stopsHost = document.querySelector('#tour-stops');

/* ------------------------------------------------------------------ *
 * Renderer, scene, camera
 * ------------------------------------------------------------------ */
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
} catch (error) {
  loader.innerHTML =
    '<div class="loader-inner"><h2>WebGL tidak tersedia</h2><p>Aktifkan akselerasi perangkat keras atau coba browser lain.</p></div>';
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0xdbe7e2, 220, 440);

const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1400);
const HOME = { pos: [84, 72, 126], target: [-4, 8, -16] };
camera.position.set(...HOME.pos);

const controls = new OrbitControls(camera, canvas);
controls.target.set(...HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.enablePan = false;
controls.minDistance = 14;
controls.maxDistance = 340;
controls.maxPolarAngle = Math.PI * 0.47;
controls.update();

const labelRenderer = new CSS2DRenderer({ element: labelHost });

/* ------------------------------------------------------------------ *
 * Sky and light
 * ------------------------------------------------------------------ */
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(700, 32, 16),
  new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      top: { value: new THREE.Color('#7fb4d6') },
      bottom: { value: new THREE.Color('#f4e9d6') },
    },
    vertexShader: /* glsl */ `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 vPos;
      uniform vec3 top;
      uniform vec3 bottom;
      void main() {
        float h = normalize(vPos).y * 0.5 + 0.5;
        vec3 color = mix(bottom, top, smoothstep(0.4, 0.88, h));
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  })
);
scene.add(sky);

scene.add(new THREE.HemisphereLight(0xeaf4ff, 0x8f9f6b, 1.15));

const sun = new THREE.DirectionalLight(0xfff1dd, 2.5);
sun.position.set(90, 130, 70);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -150;
sun.shadow.camera.right = 150;
sun.shadow.camera.top = 150;
sun.shadow.camera.bottom = -150;
sun.shadow.camera.near = 20;
sun.shadow.camera.far = 360;
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.7;
scene.add(sun);

const fill = new THREE.DirectionalLight(0xc3dbe6, 0.55);
fill.position.set(-70, 60, -90);
scene.add(fill);

/* ------------------------------------------------------------------ *
 * Small helpers
 * ------------------------------------------------------------------ */
let seed = 20260501;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}

function meshBox(w, h, d, color, { y = h / 2, roughness = 0.9, metalness = 0 } = {}) {
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color, roughness, metalness })
  );
  mesh.position.y = y;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* Facade textures: 8 window columns x 4 floors per tile. */
const facadeCache = new Map();

function facadeTexture(base, glass) {
  const key = `${base}|${glass}`;
  if (facadeCache.has(key)) return facadeCache.get(key);

  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.05)';
  for (let row = 0; row < 4; row += 1) ctx.fillRect(0, row * 128, size, 2);

  const cols = 8;
  const rows = 4;
  const cw = size / cols;
  const ch = size / rows;

  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const w = cw * 0.52;
      const h = ch * 0.44;
      const x = col * cw + (cw - w) / 2;
      const y = row * ch + (ch - h) / 2;
      ctx.globalAlpha = 0.82 + Math.random() * 0.18;
      ctx.fillStyle = glass;
      ctx.fillRect(x, y, w, h);
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x, y, w, h * 0.34);
      ctx.globalAlpha = 1;
    }
  }

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  facadeCache.set(key, texture);
  return texture;
}

function facadeMaterial(base, glass, spanW, spanH) {
  const texture = facadeTexture(base, glass).clone();
  texture.needsUpdate = true;
  texture.repeat.set(spanW / 12.8, Math.max(0.55, spanH / 13.5));
  return new THREE.MeshStandardMaterial({ map: texture, roughness: 0.9, metalness: 0.02 });
}

function block(w, h, d, pal) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const matX = facadeMaterial(pal.base, pal.glass, d, h);
  const matZ = facadeMaterial(pal.base, pal.glass, w, h);
  const roof = new THREE.MeshStandardMaterial({ color: pal.roof, roughness: 0.92 });
  const mesh = new THREE.Mesh(geo, [matX, matX, roof, roof, matZ, matZ]);
  mesh.position.y = h / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* ------------------------------------------------------------------ *
 * Buildings
 * ------------------------------------------------------------------ */
function buildRektorat() {
  const g = new THREE.Group();
  const pal = { base: '#e7dcc8', glass: '#8ea7a2', roof: '#3f5149' };

  g.add(block(38, 11, 26, pal));

  for (let i = 0; i < 3; i += 1) {
    const step = meshBox(24 - i * 3, 0.45, 3.2, '#d3c8b4', { y: 0.22 + i * 0.45 });
    step.position.z = 14.6 - i * 0.9;
    g.add(step);
  }

  const glazing = meshBox(15, 6.4, 0.5, '#37514c', { y: 3.4, roughness: 0.25, metalness: 0.35 });
  glazing.position.z = 13.05;
  g.add(glazing);

  const canopy = meshBox(17, 0.6, 3.4, pal.roof, { y: 7.4 });
  canopy.position.z = 14.2;
  g.add(canopy);

  const tower = block(18, 20, 15, pal);
  tower.position.y = 21;
  tower.position.z = -1.5;
  g.add(tower);

  for (const x of [-7.2, 7.2]) {
    const fin = meshBox(0.9, 20, 0.9, '#c96a45', { y: 21 });
    fin.position.x = x;
    fin.position.z = 6.4;
    g.add(fin);
  }

  const crown = meshBox(19.6, 1.6, 16.6, pal.roof, { y: 32.2 });
  crown.position.z = -1.5;
  g.add(crown);

  const crownTop = meshBox(12, 1.2, 9, '#c96a45', { y: 33.6 });
  crownTop.position.z = -1.5;
  g.add(crownTop);

  g.position.set(0, 0, -62);
  return g;
}

function buildLibrary() {
  const g = new THREE.Group();
  const pal = { base: '#efe6d6', glass: '#7f9d9b', roof: '#42544c' };

  g.add(block(28, 14, 20, pal));

  const columnMat = new THREE.MeshStandardMaterial({ color: '#e2d7c2', roughness: 0.9 });
  for (let i = 0; i < 6; i += 1) {
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 8.6, 12), columnMat);
    column.position.set(-10 + i * 4, 4.3, 11.6);
    column.castShadow = true;
    column.receiveShadow = true;
    g.add(column);
  }

  const porch = meshBox(30, 1.1, 5.4, pal.roof, { y: 9.3 });
  porch.position.z = 11.6;
  g.add(porch);

  for (let i = 0; i < 3; i += 1) {
    const step = meshBox(30 - i * 2, 0.4, 3.2, '#d6cbb8', { y: 0.2 + i * 0.4 });
    step.position.z = 14.6 - i * 0.8;
    g.add(step);
  }

  const band = meshBox(14, 2.2, 0.6, '#2f6f63', { y: 11.6 });
  band.position.z = 10.25;
  g.add(band);

  g.position.set(-54, 0, -10);
  return g;
}

function buildEngineering() {
  const g = new THREE.Group();
  const pal = { base: '#ded3c0', glass: '#6f8f96', roof: '#3b4d47' };

  g.add(block(32, 17, 22, pal));

  const annex = block(12, 9, 13, { base: '#d6cab5', glass: '#6f8f96', roof: '#3b4d47' });
  annex.position.set(20, 4.5, 3);
  g.add(annex);

  const lab = block(14, 4, 10, { base: '#c9d8d4', glass: '#4c6f72', roof: '#3b4d47' });
  lab.position.set(0, 19, -2);
  g.add(lab);

  for (let i = 0; i < 4; i += 1) {
    const panel = meshBox(2.6, 0.18, 1.6, '#243b4a', { y: 21.3, roughness: 0.35, metalness: 0.5 });
    panel.position.x = -5 + (i % 2) * 3.2;
    panel.position.z = -4 + Math.floor(i / 2) * 2.6;
    panel.rotation.x = -0.28;
    g.add(panel);
  }

  const glazing = meshBox(11, 6, 0.5, '#31504f', { y: 3.2, roughness: 0.25, metalness: 0.4 });
  glazing.position.z = 11.05;
  g.add(glazing);

  const canopy = meshBox(13, 0.5, 3.2, pal.roof, { y: 7 });
  canopy.position.z = 12.4;
  g.add(canopy);

  g.position.set(54, 0, -12);
  return g;
}

function buildAuditorium() {
  const g = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(14, 14.4, 9, 48),
    new THREE.MeshStandardMaterial({ color: '#e4d8c4', roughness: 0.9 })
  );
  body.position.y = 4.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(14.15, 14.15, 2.2, 48, 1, true),
    new THREE.MeshStandardMaterial({
      color: '#4d6f6c',
      roughness: 0.3,
      metalness: 0.4,
      side: THREE.DoubleSide,
    })
  );
  band.position.y = 6.2;
  g.add(band);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(14, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2),
    new THREE.MeshStandardMaterial({ color: '#4e7c73', roughness: 0.35, metalness: 0.55 })
  );
  dome.position.y = 9;
  dome.scale.y = 0.52;
  dome.castShadow = true;
  dome.receiveShadow = true;
  g.add(dome);

  const finial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.7, 2, 12),
    new THREE.MeshStandardMaterial({ color: '#c96a45', roughness: 0.5, metalness: 0.3 })
  );
  finial.position.y = 17.3;
  finial.castShadow = true;
  g.add(finial);

  const entry = block(14, 6.5, 6, { base: '#e0d4c0', glass: '#6c8f8b', roof: '#3b4d47' });
  entry.position.set(0, 3.25, 14.5);
  g.add(entry);

  const entryCanopy = meshBox(16, 0.6, 4, '#3b4d47', { y: 7.2 });
  entryCanopy.position.z = 15.5;
  g.add(entryCanopy);

  const steps = meshBox(16, 0.5, 3, '#d6cbb8', { y: 0.25 });
  steps.position.z = 18;
  g.add(steps);

  g.position.set(-54, 0, 46);
  return g;
}

function buildKantin() {
  const g = new THREE.Group();
  const pal = { base: '#efe4cf', glass: '#4c6f6a', roof: '#c96a45' };

  g.add(block(24, 5.5, 16, pal));

  const roof = new THREE.Mesh(
    new THREE.ConeGeometry(17, 5.2, 4),
    new THREE.MeshStandardMaterial({ color: '#b85d3d', roughness: 0.85, flatShading: true })
  );
  roof.rotation.y = Math.PI / 4;
  roof.position.y = 8.1;
  roof.scale.z = 0.72;
  roof.castShadow = true;
  roof.receiveShadow = true;
  g.add(roof);

  const deck = meshBox(30, 0.3, 9, '#cbb99c', { y: 0.16 });
  deck.position.z = 12;
  g.add(deck);

  const poleMat = new THREE.MeshStandardMaterial({ color: '#8a7a63', roughness: 0.8 });
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#d9a05c', roughness: 0.9 });
  const tableMat = new THREE.MeshStandardMaterial({ color: '#f0e7d5', roughness: 0.9 });

  for (const [x, z] of [
    [-9, 12],
    [-2, 12.5],
    [5, 12],
    [11, 12.5],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 2.6, 8), poleMat);
    pole.position.set(x, 1.6, z);
    g.add(pole);

    const shade = new THREE.Mesh(new THREE.ConeGeometry(2.2, 1.2, 8), shadeMat);
    shade.position.set(x, 3.2, z);
    shade.castShadow = true;
    g.add(shade);

    const table = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 12), tableMat);
    table.position.set(x, 0.85, z + 0.4);
    table.castShadow = true;
    g.add(table);
  }

  g.position.set(46, 0, 44);
  return g;
}

function buildField() {
  const g = new THREE.Group();
  const R = 27;

  const grass = new THREE.Mesh(
    new THREE.CircleGeometry(R, 72),
    new THREE.MeshStandardMaterial({ color: '#7d9f54', roughness: 1 })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.scale.x = 1.42;
  grass.position.y = 0.04;
  grass.receiveShadow = true;
  g.add(grass);

  const track = new THREE.Mesh(
    new THREE.RingGeometry(R, R + 7, 80),
    new THREE.MeshStandardMaterial({ color: '#b5543c', roughness: 0.95 })
  );
  track.rotation.x = -Math.PI / 2;
  track.scale.x = 1.42;
  track.position.y = 0.05;
  track.receiveShadow = true;
  g.add(track);

  const kerb = new THREE.Mesh(
    new THREE.RingGeometry(R + 7, R + 7.6, 80),
    new THREE.MeshStandardMaterial({ color: '#e6ddcd', roughness: 0.9 })
  );
  kerb.rotation.x = -Math.PI / 2;
  kerb.scale.x = 1.42;
  kerb.position.y = 0.06;
  kerb.receiveShadow = true;
  g.add(kerb);

  const innerLine = new THREE.Mesh(
    new THREE.RingGeometry(R - 0.6, R, 80),
    new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.9 })
  );
  innerLine.rotation.x = -Math.PI / 2;
  innerLine.scale.x = 1.42;
  innerLine.position.y = 0.07;
  g.add(innerLine);

  const lineMat = new THREE.MeshStandardMaterial({ color: '#f2efe6', roughness: 0.9 });
  const line = (w, d, x, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), lineMat);
    m.position.set(x, 0.09, z);
    m.receiveShadow = true;
    g.add(m);
  };
  line(34, 0.4, 0, -11);
  line(34, 0.4, 0, 11);
  line(0.4, 22, -17, 0);
  line(0.4, 22, 17, 0);
  line(0.4, 22, 0, 0);

  const circle = new THREE.Mesh(new THREE.RingGeometry(4.6, 5, 48), lineMat);
  circle.rotation.x = -Math.PI / 2;
  circle.position.y = 0.09;
  g.add(circle);

  const goalMat = new THREE.MeshStandardMaterial({ color: '#f6f2e9', roughness: 0.7 });
  for (const x of [-17, 17]) {
    for (const z of [-3.6, 3.6]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.6, 8), goalMat);
      post.position.set(x, 1.3, z);
      post.castShadow = true;
      g.add(post);
    }
    const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 7.2, 8), goalMat);
    bar.rotation.x = Math.PI / 2;
    bar.position.set(x, 2.6, 0);
    g.add(bar);
  }

  const poleMat = new THREE.MeshStandardMaterial({ color: '#8c9791', roughness: 0.7, metalness: 0.3 });
  for (const [x, z] of [
    [-38, -22],
    [38, -22],
    [-38, 22],
    [38, 22],
  ]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.34, 14, 8), poleMat);
    pole.position.set(x, 7, z);
    pole.castShadow = true;
    g.add(pole);

    const head = meshBox(3, 0.7, 1.4, '#e8e2d4', { y: 14.2 });
    head.position.set(x, 14.2, z);
    g.add(head);
  }

  g.position.set(74, 0, 74);
  return g;
}

/* ------------------------------------------------------------------ *
 * Ground, paths, plaza, gate
 * ------------------------------------------------------------------ */
function makeGrassTexture() {
  const size = 512;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');

  ctx.fillStyle = '#8aa563';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 5500; i += 1) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = Math.random() * 2.4 + 0.5;
    ctx.fillStyle = Math.random() > 0.55 ? 'rgba(118,146,84,.55)' : 'rgba(163,183,118,.5)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(c);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(34, 34);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function buildGround() {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(720, 720),
    new THREE.MeshStandardMaterial({ map: makeGrassTexture(), roughness: 1 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
}

function addPath(w, d, x, z, color = '#d2c8b6') {
  const path = meshBox(w, 0.14, d, color, { y: 0.12 });
  path.position.x = x;
  path.position.z = z;
  scene.add(path);
  return path;
}

function buildPaths() {
  addPath(13, 148, 0, 40);
  addPath(184, 10, 0, -30);
  addPath(66, 7, -40, 1.5);
  addPath(62, 7, 33, 2);
  addPath(50, 6.5, -31, 61);
  addPath(34, 6.5, 23, 44);
  addPath(30, 6.5, 21, 74);

  const dashMat = new THREE.MeshStandardMaterial({ color: '#f0e9da', roughness: 0.9 });
  for (let z = -18; z <= 100; z += 10) {
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.04, 3.6), dashMat);
    dash.position.set(0, 0.2, z);
    dash.receiveShadow = true;
    scene.add(dash);
  }
}

function buildPlaza() {
  const g = new THREE.Group();
  g.position.set(0, 0, -46);

  const plaza = new THREE.Mesh(
    new THREE.CircleGeometry(17, 64),
    new THREE.MeshStandardMaterial({ color: '#d7cdbb', roughness: 0.95 })
  );
  plaza.rotation.x = -Math.PI / 2;
  plaza.position.y = 0.05;
  plaza.receiveShadow = true;
  g.add(plaza);

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(10.6, 11.3, 64),
    new THREE.MeshStandardMaterial({ color: '#c3b8a4', roughness: 0.95 })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  ring.receiveShadow = true;
  g.add(ring);

  const basin = new THREE.Mesh(
    new THREE.CylinderGeometry(5, 5.4, 1, 40),
    new THREE.MeshStandardMaterial({ color: '#cfc3ae', roughness: 0.9 })
  );
  basin.position.y = 0.5;
  basin.castShadow = true;
  basin.receiveShadow = true;
  g.add(basin);

  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(4.5, 4.5, 0.14, 40),
    new THREE.MeshStandardMaterial({ color: '#5fa6b5', roughness: 0.18, metalness: 0.25 })
  );
  water.position.y = 0.92;
  g.add(water);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.5, 0.9, 2.4, 16),
    new THREE.MeshStandardMaterial({ color: '#cfc3ae', roughness: 0.9 })
  );
  stem.position.y = 2;
  stem.castShadow = true;
  g.add(stem);

  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(1.9, 1.2, 0.6, 24),
    new THREE.MeshStandardMaterial({ color: '#d8ccb8', roughness: 0.9 })
  );
  bowl.position.y = 3.4;
  bowl.castShadow = true;
  g.add(bowl);

  const bowlWater = new THREE.Mesh(
    new THREE.CylinderGeometry(1.7, 1.7, 0.1, 24),
    new THREE.MeshStandardMaterial({ color: '#6cb2bf', roughness: 0.2, metalness: 0.25 })
  );
  bowlWater.position.y = 3.72;
  g.add(bowlWater);

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.22, 18, 10),
    new THREE.MeshStandardMaterial({ color: '#d9d3c5', roughness: 0.4, metalness: 0.4 })
  );
  pole.position.set(-12, 9, 14);
  pole.castShadow = true;
  g.add(pole);

  const flagRed = meshBox(4.6, 1.15, 0.12, '#c8392f', { y: 17.2 });
  flagRed.position.set(-9.7, 17.2, 14);
  g.add(flagRed);

  const flagWhite = meshBox(4.6, 1.15, 0.12, '#f4f0e6', { y: 16.05 });
  flagWhite.position.set(-9.7, 16.05, 14);
  g.add(flagWhite);

  const benchMat = new THREE.MeshStandardMaterial({ color: '#8a6f52', roughness: 0.9 });
  for (const angle of [0.6, 2.5, 4, 5.6]) {
    const bench = new THREE.Mesh(new THREE.BoxGeometry(3, 0.28, 0.9), benchMat);
    bench.position.set(Math.cos(angle) * 14, 0.75, Math.sin(angle) * 14);
    bench.rotation.y = -angle;
    bench.castShadow = true;
    bench.receiveShadow = true;
    g.add(bench);

    const legMat = new THREE.MeshStandardMaterial({ color: '#5f5a4d', roughness: 0.8 });
    for (const offset of [-1.1, 1.1]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.7, 0.7), legMat);
      leg.position.set(
        Math.cos(angle) * 14 + Math.cos(-angle) * offset,
        0.35,
        Math.sin(angle) * 14 + Math.sin(-angle) * offset
      );
      g.add(leg);
    }
  }

  scene.add(g);
}

function buildGate() {
  const g = new THREE.Group();
  const stone = new THREE.MeshStandardMaterial({ color: '#cdbfa6', roughness: 0.9 });

  for (const x of [-10, 10]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(3, 8, 3), stone);
    pillar.position.set(x, 4, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);

    const cap = meshBox(3.6, 0.4, 3.6, '#3f5149', { y: 8.2 });
    cap.position.x = x;
    g.add(cap);
  }

  const beam = meshBox(23, 1, 1.6, '#3f5149', { y: 7.4 });
  g.add(beam);

  g.position.set(0, 0, 106);
  scene.add(g);
}

/* ------------------------------------------------------------------ *
 * Trees, lamps, pickups
 * ------------------------------------------------------------------ */
function buildTrees() {
  const obstacles = [
    [-8, 8, -34, 114],
    [-92, 92, -37, -23],
    [-73, 0, -3, 5],
    [0, 70, -4, 4],
    [-48, 0, 57, 65],
    [0, 36, 40, 48],
    [0, 34, 70, 78],
    [-20, 20, -64, -28],
    [-21, 21, -76, -48],
    [-71, -37, -24, 4],
    [35, 73, -28, 4],
    [-72, -36, 28, 64],
    [30, 62, 31, 57],
    [20, 128, 46, 102],
  ];

  const blocked = (x, z) => obstacles.some(([x1, x2, z1, z2]) => x > x1 && x < x2 && z > z1 && z < z2);

  const positions = [];
  for (let i = 0; i < 900 && positions.length < 84; i += 1) {
    const x = -108 + rand() * 216;
    const z = -96 + rand() * 220;
    if (blocked(x, z)) continue;
    if (Math.hypot(x, z + 10) > 152) continue;
    if (positions.some(([px, pz]) => Math.hypot(px - x, pz - z) < 7.5)) continue;
    positions.push([x, z]);
  }

  const trunkGeo = new THREE.CylinderGeometry(0.28, 0.42, 3.4, 6);
  trunkGeo.translate(0, 1.7, 0);
  const trunks = new THREE.InstancedMesh(
    trunkGeo,
    new THREE.MeshStandardMaterial({ color: '#6b5340', roughness: 1 }),
    positions.length
  );

  const lowerGeo = new THREE.ConeGeometry(2.5, 5.2, 7);
  lowerGeo.translate(0, 5.2, 0);
  const lower = new THREE.InstancedMesh(
    lowerGeo,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }),
    positions.length
  );

  const upperGeo = new THREE.ConeGeometry(1.65, 3.6, 7);
  upperGeo.translate(0, 7.8, 0);
  const upper = new THREE.InstancedMesh(
    upperGeo,
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95 }),
    positions.length
  );

  const matrix = new THREE.Matrix4();
  const quaternion = new THREE.Quaternion();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const color = new THREE.Color();

  positions.forEach(([x, z], i) => {
    const s = 0.78 + rand() * 0.6;
    position.set(x, 0, z);
    quaternion.setFromAxisAngle(up, rand() * Math.PI * 2);
    scale.set(s, s * (0.88 + rand() * 0.3), s);
    matrix.compose(position, quaternion, scale);
    trunks.setMatrixAt(i, matrix);
    lower.setMatrixAt(i, matrix);
    upper.setMatrixAt(i, matrix);
    color.setHSL(0.25 + rand() * 0.05, 0.3 + rand() * 0.12, 0.28 + rand() * 0.1);
    lower.setColorAt(i, color);
    upper.setColorAt(i, color.clone().offsetHSL(0, 0, 0.03));
  });

  for (const mesh of [trunks, lower, upper]) {
    mesh.instanceMatrix.needsUpdate = true;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
  }
  if (lower.instanceColor) lower.instanceColor.needsUpdate = true;
  if (upper.instanceColor) upper.instanceColor.needsUpdate = true;
}

function buildLamps() {
  const poleMat = new THREE.MeshStandardMaterial({ color: '#4a574f', roughness: 0.7, metalness: 0.35 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff2d2',
    emissive: '#ffdf9e',
    emissiveIntensity: 1.1,
    roughness: 0.4,
  });

  for (const x of [-9, 9]) {
    for (let z = -24; z <= 100; z += 15) {
      if (Math.abs(z) < 6 || Math.abs(z - 44) < 6 || Math.abs(z - 74) < 6) continue;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.18, 5, 8), poleMat);
      pole.position.set(x, 2.5, z);
      pole.castShadow = true;
      scene.add(pole);

      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 10), bulbMat);
      bulb.position.set(x, 5.15, z);
      scene.add(bulb);
    }
  }
}

/* ------------------------------------------------------------------ *
 * Registration, labels, picking
 * ------------------------------------------------------------------ */
const pickables = [];
const groups = {};

let activeId = null;
let hoverId = null;
let tourIndex = -1;

function setEmissive(group, on) {
  group.traverse((object) => {
    if (!object.isMesh || !object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (!material.emissive) continue;
      if (material.userData.baseEmissive === undefined) {
        material.userData.baseEmissive = material.emissive.getHex();
        material.userData.baseIntensity = material.emissiveIntensity;
      }
      if (on) {
        material.emissive.setHex(0xff8a4c);
        material.emissiveIntensity = 0.32;
      } else {
        material.emissive.setHex(material.userData.baseEmissive);
        material.emissiveIntensity = material.userData.baseIntensity;
      }
    }
  });
}

function registerBuilding(stop, group) {
  group.userData.stopId = stop.id;
  group.traverse((object) => {
    if (object.isMesh) {
      object.userData.stopId = stop.id;
      pickables.push(object);
    }
  });

  const labelEl = document.createElement('button');
  labelEl.type = 'button';
  labelEl.className = 'label';
  labelEl.innerHTML = `<span class="label-dot"></span><span>${stop.short}</span>`;
  labelEl.addEventListener('click', (event) => {
    event.stopPropagation();
    selectStop(stop.id);
  });

  const label = new CSS2DObject(labelEl);
  label.position.set(...stop.label);
  group.add(label);

  scene.add(group);
  groups[stop.id] = group;
}

/* ------------------------------------------------------------------ *
 * Camera flights
 * ------------------------------------------------------------------ */
let flight = null;

/* Pull the camera back on narrow (portrait) screens so a whole building fits. */
function frameView(view) {
  const target = new THREE.Vector3(...view.target);
  const position = new THREE.Vector3(...view.pos);
  const aspect = camera.aspect;
  const factor = aspect < 1.2 ? Math.min(1.85, 1.2 / Math.max(aspect, 0.55)) : 1;
  // On portrait screens the info card fills the lower half, so aim lower to keep
  // the building in the visible strip above it.
  if (aspect < 1) target.y = Math.max(0, target.y - 6);
  const offset = position.sub(target).multiplyScalar(factor);
  return { pos: target.clone().add(offset).toArray(), target: target.toArray() };
}

function flyTo(pos, target, duration = 1500) {
  flight = {
    start: performance.now(),
    duration,
    p0: camera.position.clone(),
    p1: new THREE.Vector3(...pos),
    t0: controls.target.clone(),
    t1: new THREE.Vector3(...target),
  };
  controls.enabled = false;
}

/* ------------------------------------------------------------------ *
 * UI
 * ------------------------------------------------------------------ */
function pad(n) {
  return String(n).padStart(2, '0');
}

function setActiveChip(id) {
  for (const chip of stopsHost.querySelectorAll('.stop-chip')) {
    chip.classList.toggle('is-active', chip.dataset.id === id);
  }
}

function showCard(stop) {
  cardCat.textContent = stop.category;
  cardTitle.textContent = stop.name;
  cardDesc.textContent = stop.description;
  cardFacilities.innerHTML = stop.facilities.map((item) => `<li>${item}</li>`).join('');
  cardIndex.textContent = `${pad(tourIndex + 1)} / ${pad(STOPS.length)}`;
  card.classList.add('is-open');
}

function hideCard() {
  card.classList.remove('is-open');
}

function selectStop(id, { fly = true } = {}) {
  const stop = STOPS.find((item) => item.id === id);
  if (!stop) return;

  activeId = id;
  tourIndex = STOPS.findIndex((item) => item.id === id);
  setActiveChip(id);
  showCard(stop);
  hero.classList.add('is-hidden');
  document.body.classList.remove('hero-open');

  if (fly) {
    const framed = frameView(stop.view);
    flyTo(framed.pos, framed.target);
  }
}

function stepTour(direction) {
  const base = tourIndex < 0 ? 0 : tourIndex;
  const next = (base + direction + STOPS.length) % STOPS.length;
  selectStop(STOPS[next].id);
}

function resetView() {
  hideCard();
  activeId = null;
  tourIndex = -1;
  setActiveChip(null);
  hero.classList.remove('is-hidden');
  document.body.classList.add('hero-open');
  flyTo(HOME.pos, HOME.target);
}

STOPS.forEach((stop, index) => {
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'stop-chip';
  chip.dataset.id = stop.id;
  chip.innerHTML = `<span class="chip-num">${pad(index + 1)}</span><span class="chip-name">${stop.short}</span>`;
  chip.addEventListener('click', () => selectStop(stop.id));
  stopsHost.append(chip);
});

document.querySelector('#tour-btn').addEventListener('click', () => selectStop(STOPS[0].id));
document.querySelector('#hero-tour').addEventListener('click', () => selectStop(STOPS[0].id));
document.querySelector('#hero-explore').addEventListener('click', () => {
  hero.classList.add('is-hidden');
  document.body.classList.remove('hero-open');
});
document.querySelector('#tour-prev').addEventListener('click', () => stepTour(-1));
document.querySelector('#tour-next').addEventListener('click', () => stepTour(1));
document.querySelector('#card-close').addEventListener('click', hideCard);
document.querySelector('#card-next').addEventListener('click', () => stepTour(1));
document.querySelector('#reset-btn').addEventListener('click', resetView);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') hideCard();
  if (event.key === 'ArrowRight') stepTour(1);
  if (event.key === 'ArrowLeft') stepTour(-1);
});

/* ------------------------------------------------------------------ *
 * Picking
 * ------------------------------------------------------------------ */
const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2(-2, -2);
let pointerDirty = false;
let lastPick = 0;
let pressOrigin = null;

function pickAt(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hits = raycaster.intersectObjects(pickables, false);
  return hits.length ? hits[0].object.userData.stopId : null;
}

canvas.addEventListener('pointerdown', (event) => {
  pressOrigin = { x: event.clientX, y: event.clientY };
});

canvas.addEventListener('pointerup', (event) => {
  if (!pressOrigin) return;
  const moved = Math.hypot(event.clientX - pressOrigin.x, event.clientY - pressOrigin.y);
  pressOrigin = null;
  if (moved > 8) return;
  const id = pickAt(event.clientX, event.clientY);
  if (id) selectStop(id);
});

canvas.addEventListener('pointermove', (event) => {
  pointer.set(event.clientX, event.clientY);
  pointerDirty = true;
});

canvas.addEventListener('pointerleave', () => {
  pointer.set(-1, -1);
  pointerDirty = true;
});

function setHover(id) {
  if (hoverId === id) return;
  if (hoverId && groups[hoverId]) setEmissive(groups[hoverId], false);
  hoverId = id;
  if (hoverId && groups[hoverId]) setEmissive(groups[hoverId], true);
  canvas.style.cursor = hoverId ? 'pointer' : 'grab';
}

/* ------------------------------------------------------------------ *
 * Sizing
 * ------------------------------------------------------------------ */
function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
  labelRenderer.setSize(width, height);
}

window.addEventListener('resize', resize);
resize();

/* ------------------------------------------------------------------ *
 * Boot
 * ------------------------------------------------------------------ */
function nextFrame() {
  return new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

async function setProgress(value) {
  loaderBar.style.width = `${value}%`;
  loaderPct.textContent = `${Math.round(value)}%`;
  await nextFrame();
}

const builders = {
  rektorat: buildRektorat,
  perpustakaan: buildLibrary,
  teknik: buildEngineering,
  auditorium: buildAuditorium,
  kantin: buildKantin,
  lapangan: buildField,
};

let running = false;

function animate() {
  if (!running) return;
  requestAnimationFrame(animate);

  const now = performance.now();

  if (flight) {
    const k = Math.min(1, (now - flight.start) / flight.duration);
    const eased = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
    camera.position.lerpVectors(flight.p0, flight.p1, eased);
    controls.target.lerpVectors(flight.t0, flight.t1, eased);
    camera.lookAt(controls.target);
    if (k >= 1) {
      flight = null;
      controls.enabled = true;
    }
  }

  controls.update();

  if (pointerDirty && now - lastPick > 90) {
    lastPick = now;
    pointerDirty = false;
    let hovered = null;
    if (pointer.x > -1) {
      const rect = canvas.getBoundingClientRect();
      hovered = pickAt(
        rect.left + ((pointer.x + 1) / 2) * rect.width,
        rect.top + ((1 - pointer.y) / 2) * rect.height
      );
    }
    setHover(hovered);
  }

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
}

async function boot() {
  await setProgress(8);
  buildGround();
  buildPaths();
  buildPlaza();
  buildGate();
  await setProgress(30);

  for (const stop of STOPS) {
    const group = builders[stop.id]();
    registerBuilding(stop, group);
  }
  await setProgress(62);

  buildTrees();
  await setProgress(80);

  buildLamps();
  await setProgress(92);

  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  await setProgress(100);

  loader.classList.add('is-done');
  setTimeout(() => loader.remove(), 900);

  running = true;
  animate();
}

boot();
