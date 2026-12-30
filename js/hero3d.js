// Hero 3D centerpiece: Meshy-generated GLB rendered with Three.js.
// Idle float + spin, cursor tilt, drag-to-spin with inertia, scroll-driven spin,
// orbiting particle halo, and a procedural fallback if the model fails to load.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const canvas = document.getElementById('hero3d') || document.querySelector('canvas.hero3d');
const hint = document.querySelector('.hero__hint');
const MODEL_URL = (document.body.dataset.root || '') + 'assets/models/hero.glb';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;

const scene = new THREE.Scene();
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;

const camera = new THREE.PerspectiveCamera(32, 2, 0.1, 100);
camera.position.set(0, 0, 7);

// lights: soft key + lavender rim for that violet glow
scene.add(new THREE.AmbientLight(0xffffff, 0.35));
const key = new THREE.DirectionalLight(0xffffff, 2.2);
key.position.set(3, 4, 5);
scene.add(key);
const rim = new THREE.PointLight(0x9b8cff, 40, 20);
rim.position.set(-3, 1.5, -2.5);
scene.add(rim);
const rim2 = new THREE.PointLight(0xc6b9ff, 25, 20);
rim2.position.set(3, -2, -2);
scene.add(rim2);

// pivot hierarchy: float -> tilt (cursor) -> spin (idle/drag/scroll) -> model
const floatG = new THREE.Group();
const tiltG = new THREE.Group();
const spinG = new THREE.Group();
floatG.add(tiltG);
tiltG.add(spinG);
scene.add(floatG);

// glow disc behind the object
const glowTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(160,145,255,0.85)');
  grd.addColorStop(0.4, 'rgba(160,145,255,0.28)');
  grd.addColorStop(1, 'rgba(160,145,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
})();
const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false }));
glow.scale.set(5.2, 5.2, 1);
glow.position.z = -1.2;
floatG.add(glow);

// orbiting particle halo (two tilted rings)
const halo = new THREE.Group();
const dotTex = (() => {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.3, 'rgba(190,178,255,0.9)');
  grd.addColorStop(1, 'rgba(190,178,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
})();
function ring(count, radius, spread, size, tilt) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + Math.random() * 0.05;
    const r = radius + (Math.random() - 0.5) * spread;
    pos[i * 3] = Math.cos(a) * r;
    pos[i * 3 + 1] = (Math.random() - 0.5) * spread * 0.4;
    pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({
    size, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xb9adff,
  }));
  const holder = new THREE.Group();
  holder.rotation.set(tilt[0], 0, tilt[1]);
  holder.add(pts);
  return holder;
}
const ringA = ring(420, 2.25, 0.35, 0.06, [1.15, 0.25]);
const ringB = ring(260, 2.7, 0.6, 0.045, [1.35, -0.4]);
halo.add(ringA, ringB);
floatG.add(halo);

// ---- load Meshy model ----
const BASE_SCALE = 2.6; // target size (largest dimension) in world units
let model = null;

function fitModel(obj) {
  // face the flattest side of the model toward the camera (+Z)
  const raw = new THREE.Box3().setFromObject(obj).getSize(new THREE.Vector3());
  if (raw.x < raw.y && raw.x < raw.z) obj.rotation.y = Math.PI / 2;
  else if (raw.y < raw.x && raw.y < raw.z) obj.rotation.x = Math.PI / 2;
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  obj.position.sub(center);
  const s = BASE_SCALE / Math.max(size.x, size.y, size.z);
  const wrap = new THREE.Group();
  wrap.add(obj);
  wrap.scale.setScalar(s);
  return wrap;
}

function polish(obj) {
  obj.traverse((m) => {
    if (!m.isMesh) return;
    const mat = m.material;
    if (mat && 'envMapIntensity' in mat) {
      mat.envMapIntensity = 1.6;
      mat.needsUpdate = true;
    }
  });
}

function fallbackModel() {
  const g = new THREE.Group();
  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.85, 0),
    new THREE.MeshPhysicalMaterial({ color: 0x8f6bff, metalness: 0, roughness: 0.05, transmission: 0.6, thickness: 1.2, iridescence: 1, clearcoat: 1, envMapIntensity: 2 })
  );
  gem.scale.set(1, 1, 0.55);
  const torus = new THREE.Mesh(
    new THREE.TorusGeometry(1.15, 0.16, 48, 128),
    new THREE.MeshStandardMaterial({ color: 0xdedbe8, metalness: 1, roughness: 0.12, envMapIntensity: 2 })
  );
  g.add(gem, torus);
  return g;
}

function addModel(obj) {
  model = obj;
  spinG.add(model);
  canvas.classList.add('is-ready');
  setTimeout(() => hint && hint.classList.add('is-on'), 1400);
  setTimeout(() => hint && hint.classList.remove('is-on'), 6000);
}

new GLTFLoader().load(
  MODEL_URL,
  (gltf) => {
    polish(gltf.scene);
    addModel(fitModel(gltf.scene));
  },
  undefined,
  (err) => {
    console.warn('hero.glb failed to load, using procedural fallback', err);
    addModel(fallbackModel());
  }
);

// ---- sizing ----
function resize() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  // keep object a comfortable size on narrow screens
  camera.position.z = w < 640 ? 8.6 : 7;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(canvas);
resize();

// ---- interaction state ----
const pointer = { x: 0, y: 0 }; // -1..1 relative to viewport
let tiltX = 0, tiltY = 0;
let spinVel = 0.0045; // radians per frame (idle)
let spin = 0;
let dragging = false;
let lastX = 0;
let hover = 0, hoverTarget = 0;

addEventListener('pointermove', (e) => {
  pointer.x = (e.clientX / innerWidth) * 2 - 1;
  pointer.y = (e.clientY / innerHeight) * 2 - 1;
  if (dragging) {
    const dx = e.clientX - lastX;
    lastX = e.clientX;
    spinVel = dx * 0.006;
    spin += dx * 0.01;
  }
}, { passive: true });
canvas.addEventListener('pointerdown', (e) => {
  dragging = true;
  lastX = e.clientX;
  canvas.setPointerCapture(e.pointerId);
  hint && hint.classList.remove('is-on');
});
const endDrag = () => { dragging = false; };
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);
canvas.addEventListener('pointerenter', () => { hoverTarget = 1; });
canvas.addEventListener('pointerleave', () => { hoverTarget = 0; });

let scrollSpin = 0;
let lastScroll = scrollY;
addEventListener('scroll', () => {
  scrollSpin += (scrollY - lastScroll) * 0.004;
  lastScroll = scrollY;
}, { passive: true });

// ---- render loop (paused when off-screen) ----
let visible = true;
new IntersectionObserver(([e]) => { visible = e.isIntersecting; }, { threshold: 0 }).observe(canvas);

const clock = new THREE.Clock();
let intro = 0;
function tick() {
  requestAnimationFrame(tick);
  if (!visible) return;
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;

  if (model) intro = Math.min(1, intro + dt * 0.7);
  const e = 1 - Math.pow(1 - intro, 3);

  // spin: idle drift + drag inertia + scroll impulse
  if (!dragging) {
    spinVel += (0.0045 - spinVel) * 0.03;
    spin += reduce ? 0 : spinVel;
  }
  spin += scrollSpin * 0.12;
  scrollSpin *= 0.88;
  spinG.rotation.y = spin + (1 - e) * -3.2;

  // cursor tilt (eased)
  tiltX += (pointer.y * 0.28 - tiltX) * 0.06;
  tiltY += (pointer.x * 0.45 - tiltY) * 0.06;
  tiltG.rotation.x = tiltX;
  tiltG.rotation.z = -tiltY * 0.25;
  tiltG.rotation.y = tiltY * 0.4;

  // float + intro scale + scroll parallax
  hover += (hoverTarget - hover) * 0.08;
  const s = e * (1 + hover * 0.06);
  floatG.scale.setScalar(Math.max(s, 0.0001));
  floatG.position.y = (reduce ? 0 : Math.sin(t * 1.1) * 0.12) + Math.min(scrollY, 900) * 0.0009;

  // halo
  ringA.children[0].rotation.y = t * 0.25;
  ringB.children[0].rotation.y = -t * 0.16;
  halo.scale.setScalar(1 + hover * 0.08 + Math.sin(t * 0.8) * 0.02);
  glow.material.opacity = 0.75 + hover * 0.25 + Math.sin(t * 1.4) * 0.08;

  // slowly orbit rim light for moving reflections
  rim.position.x = Math.cos(t * 0.5) * 3.2;
  rim.position.z = Math.sin(t * 0.5) * 3.2 - 1;

  renderer.render(scene, camera);
}
tick();
