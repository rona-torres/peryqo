import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from '../vendor/CSS2DRenderer.js';
import { USE_CASES, OVERVIEW, PUBLIC_URL, JOURNEY_URL } from './content.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = window.matchMedia('(max-width: 820px)').matches;

// ---------- renderer, scene, camera ----------
const container = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
container.appendChild(renderer.domElement);

const labelRenderer = new CSS2DRenderer();
labelRenderer.setSize(window.innerWidth, window.innerHeight);
Object.assign(labelRenderer.domElement.style, { position: 'absolute', top: '0', left: '0', pointerEvents: 'none' });
container.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b16);
scene.fog = new THREE.Fog(0x070b16, 30, 70);

const camera = new THREE.PerspectiveCamera(isMobile ? 55 : 42, window.innerWidth / window.innerHeight, 0.1, 200);
const HOME = { pos: new THREE.Vector3(0, isMobile ? 34 : 28, isMobile ? 44 : 41), target: new THREE.Vector3(0, isMobile ? 1.5 : 3.5, 0) };
camera.position.copy(HOME.pos);

function applyViewOffset() {
  const w = window.innerWidth, h = window.innerHeight;
  if (window.matchMedia('(max-width: 820px)').matches) { const d = Math.round(h * 0.3); camera.setViewOffset(w, h + d, 0, d, w, h); }
  else { const d = 400; camera.setViewOffset(w + d, h, d, 0, w, h); }
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
applyViewOffset();

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(HOME.target);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 8;
controls.maxDistance = 65;
controls.maxPolarAngle = Math.PI * 0.47;
controls.autoRotate = !reduceMotion;
controls.autoRotateSpeed = 0.35;

// ---------- lights ----------
scene.add(new THREE.HemisphereLight(0xbcd2ff, 0x0b1020, 0.9));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(12, 22, 10);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 60 });
scene.add(sun);
const coreLight = new THREE.PointLight(0x60a5fa, 40, 18, 2);
coreLight.position.set(0, 2.5, 0);
scene.add(coreLight);

// ---------- helpers ----------
const mat = (color, opts = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.1, ...opts });
function mesh(geo, material, { x = 0, y = 0, z = 0, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
const labels = [];
function label(text, color, cls = '', owner = null) {
  const el = document.createElement('div');
  el.className = `label3d ${cls}`;
  el.style.setProperty('--c', color);
  el.textContent = text;
  const obj = new CSS2DObject(el);
  labels.push({ obj, owner });
  return { el, obj };
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// ---------- environment ----------
const ground = mesh(new THREE.CircleGeometry(60, 64), mat(0x0a1122, { roughness: 1 }), { cast: false });
ground.rotation.x = -Math.PI / 2;
scene.add(ground);
const grid = new THREE.PolarGridHelper(30, 12, 10, 64, 0x1c2a4a, 0x131d36);
grid.position.y = 0.01;
scene.add(grid);

{ // stars
  const g = new THREE.BufferGeometry();
  const pts = [];
  for (let i = 0; i < 900; i++) {
    const r = 60 + Math.random() * 40, th = Math.random() * Math.PI * 2, ph = Math.random() * Math.PI * 0.45;
    pts.push(r * Math.cos(th) * Math.sin(ph), r * Math.cos(ph), r * Math.sin(th) * Math.sin(ph));
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0x9fb4e8, size: 0.25, fog: false })));
}

// ---------- optimization core ----------
const core = new THREE.Group();
scene.add(core);
core.add(mesh(new THREE.CylinderGeometry(2.8, 3.1, 0.6, 6), mat(0x141d36, { metalness: 0.4 }), { y: 0.3 }));
const coreRim = mesh(new THREE.TorusGeometry(2.85, 0.06, 8, 6), mat(0x60a5fa, { emissive: 0x60a5fa, emissiveIntensity: 2 }), { y: 0.62, cast: false });
coreRim.rotation.x = Math.PI / 2;
core.add(coreRim);
const orb = mesh(new THREE.SphereGeometry(0.85, 48, 32), mat(0x93c5fd, { emissive: 0x3b82f6, emissiveIntensity: 2.2, roughness: 0.2 }), { y: 2.6, cast: false });
core.add(orb);
const shell = mesh(new THREE.IcosahedronGeometry(1.45, 1), new THREE.MeshBasicMaterial({ color: 0x93c5fd, wireframe: true, transparent: true, opacity: 0.45 }), { y: 2.6, cast: false });
core.add(shell);
const rings = [0, 1, 2].map((i) => {
  const r = mesh(new THREE.TorusGeometry(2 + i * 0.25, 0.035, 8, 96), mat(0xe8ecf5, { emissive: [0x2dd4bf, 0xfbbf24, 0xa78bfa][i], emissiveIntensity: 1.6 }), { y: 2.6, cast: false });
  r.rotation.set(Math.PI / 2 + i * 0.6, i * 0.9, 0);
  core.add(r);
  return r;
});
{
  const l = label('OPTIMIZATION CORE', '#60a5fa', 'core', 'core');
  l.obj.position.set(0, 4.7, 0);
  core.add(l.obj);
  l.el.addEventListener('click', () => select('overview'));
}

// ---------- schedule board (the "plan" floating above each island) ----------
// Text is drawn onto canvases so every card says what it is (who / what / where).
function textCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function fitFont(ctx, text, weight, size, maxW) {
  let s = size;
  do { ctx.font = `${weight} ${s}px "Space Grotesk", system-ui, sans-serif`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 20);
}
function cardTexture(title, sub) {
  return textCanvas(512, 256, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0b1222'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(ctx, title, 700, 92, w - 50); ctx.fillText(title, w / 2, h * 0.42);
    ctx.globalAlpha = 0.7; fitFont(ctx, sub, 500, 54, w - 50); ctx.fillText(sub, w / 2, h * 0.76);
  });
}
function headerPlane(text, wUnits, hUnits, align = 'center') {
  const px = 128;
  const tex = textCanvas(Math.round(wUnits * px * 2), Math.round(hUnits * px * 2), (ctx, w, h) => {
    ctx.fillStyle = '#cbd5e1'; ctx.textBaseline = 'middle'; ctx.textAlign = align;
    fitFont(ctx, text, 600, Math.round(h * 0.62), w - 16);
    ctx.fillText(text, align === 'right' ? w - 8 : w / 2, h / 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(wUnits, hUnits), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.renderOrder = 2;
  return m;
}

class Board {
  constructor({ id, spec, color }) {
    this.group = new THREE.Group();
    this.spec = spec;
    const cols = spec.cols.length, rows = spec.rows.length;
    const cw = 1.2, ch = 0.62, gap = 0.08, headW = 1.35, headH = 0.42;
    const gw = cols * (cw + gap) - gap, gh = rows * (ch + gap) - gap;
    const W = gw + headW + 0.5, H = gh + headH + 0.5;
    // grid area is offset right so row headers fit on the left
    const ox = (headW) / 2, oy = -headH / 2;
    this.w = gw; this.h = gh; this.ox = ox; this.oy = oy;
    const back = mesh(new THREE.BoxGeometry(W, H, 0.08), new THREE.MeshStandardMaterial({ color: 0x0e1730, transparent: true, opacity: 0.9, roughness: 0.9 }), { z: -0.12, cast: false });
    this.group.add(back);
    const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(W, H, 0.08)), new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.7 }));
    frame.position.z = -0.12;
    this.group.add(frame);
    const left = ox - gw / 2, top = oy + gh / 2;
    spec.cols.forEach((t, c) => { const p = headerPlane(t, cw, headH); p.position.set(left + cw / 2 + c * (cw + gap), top + headH / 2 + 0.06, -0.06); this.group.add(p); });
    spec.rows.forEach((t, r) => { const p = headerPlane(t, headW - 0.1, ch, 'right'); p.position.set(left - headW / 2 - 0.02, top - ch / 2 - r * (ch + gap), -0.06); this.group.add(p); });
    // faint slot outlines so empty slots read as "gaps"
    const slotGeo = new THREE.PlaneGeometry(cw, ch), slotMat = new THREE.MeshBasicMaterial({ color: 0x1e2b4d, transparent: true, opacity: 0.8 });
    const geo = new THREE.BoxGeometry(cw, ch, 0.14);
    const palette = spec.legend.map(([, hex]) => new THREE.Color(hex));
    this.blocks = [];
    spec.cells.forEach((rowStr, r) => rowStr.split(' ').reduce((acc, tok) => {
      // tokens are "Name:cat", names may contain spaces → re-join until a ":<digit>" token ends
      acc.buf.push(tok); if (/:\d$/.test(tok)) { acc.out.push(acc.buf.join(' ')); acc.buf = []; } return acc;
    }, { buf: [], out: [] }).out.forEach((cell, c) => {
      const [name, catS] = cell.split(/:(?=\d$)/); const cat = +catS;
      const home = new THREE.Vector3(left + cw / 2 + c * (cw + gap), top - ch / 2 - r * (ch + gap), 0);
      const slot = new THREE.Mesh(slotGeo, slotMat); slot.position.copy(home).setZ(-0.07); this.group.add(slot);
      const tex = cardTexture(name, spec.legend[cat][0]);
      const front = new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, color: palette[cat], emissive: palette[cat], emissiveIntensity: 0.35, roughness: 0.5 });
      const side = mat(palette[cat], { emissive: palette[cat], emissiveIntensity: 0.25 });
      const m = new THREE.Mesh(geo, [side, side, side, side, front, side]);
      m.castShadow = true;
      this.blocks.push({ m, front, side, home, color: palette[cat].clone(), name, from: new THREE.Vector3(), to: new THREE.Vector3(), rFrom: 0, rTo: 0, cFrom: new THREE.Color(), cTo: new THREE.Color(), delay: c * 0.06 + r * 0.03 });
      this.group.add(m);
    }));
    const l = label(spec.title, color, 'core', id);
    l.obj.position.set(0, H / 2 + 1.05, 0);
    this.group.add(l.obj);
    const chip = label('', color, 'chip', 'chip:' + id);
    chip.obj.position.set(0, H / 2 + 0.42, 0);
    this.group.add(chip.obj);
    this.chip = chip.el;
    this.anim = null;
    this.scramble(true);
  }
  setChip(state) { this.chip.textContent = state === 'working' ? 'OPTIMIZING…' : this.spec.chip[state]; this.chip.dataset.state = state; }
  scramble(instant = false) {
    const bad = new THREE.Color(0xf87171), dim = new THREE.Color(0x94a3b8);
    this.blocks.forEach((b) => {
      b.from.copy(b.m.position); b.rFrom = b.m.rotation.z; b.cFrom.copy(b.front.color);
      const conflict = Math.random() < 0.3;
      // cards pile up on top of each other: reads as double-booked, and leaves empty slots behind
      const pile = Math.random() < 0.5 ? -1 : 1;
      b.to.set(this.ox + pile * (Math.random() * this.w * 0.4), this.oy + (Math.random() - 0.5) * this.h * 0.8, 0.15 + Math.random() * 1.4);
      b.rTo = (Math.random() - 0.5) * 0.9;
      b.cTo.copy(conflict ? bad : dim);
    });
    this.lift = false; this.onDone = null;
    this.start(instant ? 0 : 0.9);
    this.optimized = false;
    this.setChip('before');
  }
  // knock a few planned slots out of the grid (sick call, breakdown, moved exam…)
  disrupt(indices) {
    const bad = new THREE.Color(0xf87171);
    this.blocks.forEach((b, i) => {
      b.from.copy(b.m.position); b.rFrom = b.m.rotation.z; b.cFrom.copy(b.front.color);
      if (indices.includes(i)) {
        b.to.copy(b.home).add(new THREE.Vector3((Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.5, 1.3));
        b.rTo = (Math.random() - 0.5) * 0.8; b.cTo.copy(bad);
      } else { b.to.copy(b.m.position); b.rTo = b.m.rotation.z; b.cTo.copy(b.front.color); }
    });
    this.lift = false; this.onDone = null;
    this.start(0.45, false);
    this.optimized = false;
    this.setChip('disrupted');
  }
  get busy() { return !!this.anim; }
  optimize() {
    this.blocks.forEach((b) => {
      b.from.copy(b.m.position); b.rFrom = b.m.rotation.z; b.cFrom.copy(b.front.color);
      b.to.copy(b.home); b.rTo = 0; b.cTo.copy(b.color);
    });
    this.lift = true;
    this.start(1.4);
    this.optimized = true;
    this.setChip('working');
    this.onDone = () => this.setChip('after');
  }
  start(duration, stagger = true) { this.anim = { t0: performance.now() / 1000, duration, stagger }; if (duration === 0) this.update(Infinity); }
  update(now) {
    if (!this.anim) return;
    let done = true;
    this.blocks.forEach((b) => {
      const d = this.anim.duration;
      const t = d === 0 ? 1 : Math.min(1, Math.max(0, (now - this.anim.t0 - (this.anim.stagger ? b.delay : 0)) / d));
      if (t < 1) done = false;
      const k = ease(t);
      b.m.position.lerpVectors(b.from, b.to, k);
      if (this.lift) b.m.position.z += Math.sin(k * Math.PI) * 0.8; // little "lift" while settling
      b.m.rotation.z = b.rFrom + (b.rTo - b.rFrom) * k;
      b.front.color.lerpColors(b.cFrom, b.cTo, k);
      b.front.emissive.copy(b.front.color);
      b.side.color.copy(b.front.color); b.side.emissive.copy(b.front.color);
    });
    if (done) { this.anim = null; const f = this.onDone; this.onDone = null; f && f(); }
  }
}

// ---------- islands ----------
const islands = {};
const clickable = [];

function makeIsland(id, pos, color) {
  const g = new THREE.Group();
  g.position.copy(pos);
  g.userData.id = id;
  scene.add(g);
  g.add(mesh(new THREE.CylinderGeometry(4.2, 4.5, 0.7, 48), mat(0x111a31, { metalness: 0.3 }), { y: 0.35 }));
  g.add(mesh(new THREE.CylinderGeometry(4.0, 4.0, 0.06, 48), mat(0x18233f), { y: 0.73 }));
  const rim = mesh(new THREE.TorusGeometry(4.22, 0.05, 8, 96), mat(color, { emissive: color, emissiveIntensity: 2 }), { y: 0.71, cast: false });
  rim.rotation.x = Math.PI / 2;
  g.add(rim);
  const hit = mesh(new THREE.CylinderGeometry(4.5, 4.5, 6, 16), new THREE.MeshBasicMaterial({ visible: false }), { y: 3, cast: false });
  hit.userData.id = id;
  g.add(hit);
  clickable.push(hit);
  const out = pos.clone().setY(0).normalize();
  islands[id] = { group: g, color, out, movers: [] };
  return g;
}

const C = { hospital: 0x2dd4bf, logistics: 0xfbbf24, student: 0xa78bfa };
const R = 11;
const P = {
  hospital: new THREE.Vector3(Math.cos(THREE.MathUtils.degToRad(210)) * R, 0, -Math.sin(THREE.MathUtils.degToRad(210)) * R),
  logistics: new THREE.Vector3(Math.cos(THREE.MathUtils.degToRad(330)) * R, 0, -Math.sin(THREE.MathUtils.degToRad(330)) * R),
  student: new THREE.Vector3(0, 0, -R),
};

// Hospital: building, red cross, staff walking
{
  const g = makeIsland('hospital', P.hospital, C.hospital);
  const white = mat(0xe6edf7), glass = mat(0x7dd3fc, { emissive: 0x0ea5e9, emissiveIntensity: 0.5, roughness: 0.15 });
  g.add(mesh(new THREE.BoxGeometry(2.6, 2.4, 1.8), white, { x: -0.6, y: 1.96, z: -0.6 }));
  g.add(mesh(new THREE.BoxGeometry(1.6, 1.4, 1.6), white, { x: 1.4, y: 1.46, z: -0.7 }));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) g.add(mesh(new THREE.BoxGeometry(0.45, 0.35, 0.04), glass, { x: -1.4 + i * 0.8, y: 1.55 + j * 0.75, z: 0.32, cast: false }));
  const red = mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 1.2 });
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.28, 0.12), red, { x: -0.6, y: 3.55, z: -0.6 }));
  g.add(mesh(new THREE.BoxGeometry(0.28, 0.9, 0.12), red, { x: -0.6, y: 3.55, z: -0.6 }));
  g.add(mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.05, 32), mat(0x334155), { x: 1.4, y: 2.2, z: -0.7 }));
  const staffCols = [0x2dd4bf, 0xe6edf7, 0x5eead4, 0x0f766e, 0x99f6e4];
  staffCols.forEach((c, i) => {
    const p = new THREE.Group();
    p.add(mesh(new THREE.CapsuleGeometry(0.14, 0.3, 4, 8), mat(c), { y: 0.3 }));
    p.add(mesh(new THREE.SphereGeometry(0.12, 16, 12), mat(0xf5d0b0), { y: 0.66 }));
    p.position.y = 0.76;
    g.add(p);
    islands.hospital.movers.push({ obj: p, r: 2.4 + (i % 2) * 0.7, speed: 0.25 + i * 0.05, phase: i * 1.3, cx: 0, cz: 1.9, squash: 0.3 });
  });
}

// Logistics & events: warehouse, road loop with trucks, event stage
{
  const g = makeIsland('logistics', P.logistics, C.logistics);
  const road = mesh(new THREE.TorusGeometry(3.15, 0.28, 4, 64), mat(0x1f2937, { roughness: 0.9 }), { y: 0.78, cast: false });
  road.rotation.x = Math.PI / 2; road.scale.z = 0.15;
  g.add(road);
  g.add(mesh(new THREE.BoxGeometry(2.2, 1.3, 1.6), mat(0x64748b), { x: -0.7, y: 1.4, z: -0.6 }));
  const roof = mesh(new THREE.CylinderGeometry(0.85, 0.85, 2.2, 3, 1), mat(0x94a3b8), { x: -0.7, y: 2.15, z: -0.6 });
  roof.rotation.z = Math.PI / 2; roof.scale.set(1, 1, 1.0);
  g.add(roof);
  g.add(mesh(new THREE.BoxGeometry(0.8, 0.9, 0.05), mat(0xfbbf24, { emissive: 0xfbbf24, emissiveIntensity: 0.4 }), { x: -0.7, y: 1.2, z: 0.22 }));
  // event stage
  g.add(mesh(new THREE.BoxGeometry(1.6, 0.3, 1.1), mat(0x1e293b), { x: 1.3, y: 0.92, z: 0.6 }));
  const truss = mat(0xcbd5e1, { metalness: 0.7, roughness: 0.3 });
  [-0.7, 0.7].forEach((dx) => g.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), truss, { x: 1.3 + dx, y: 1.8, z: 0.15 })));
  const top = mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), truss, { x: 1.3, y: 2.55, z: 0.15 });
  top.rotation.z = Math.PI / 2; g.add(top);
  const spot = mesh(new THREE.ConeGeometry(0.55, 1.4, 24, 1, true), new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.18, side: THREE.DoubleSide, depthWrite: false }), { x: 1.3, y: 1.8, z: 0.45, cast: false });
  g.add(spot);
  // boxes/pallets
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.BoxGeometry(0.35, 0.35, 0.35), mat(0xb45309), { x: -2 + (i % 2) * 0.4, y: 0.94 + Math.floor(i / 2) * 0.36, z: 0.7 }));
  // trucks
  [0xfbbf24, 0xf59e0b, 0xfde68a].forEach((c, i) => {
    const t = new THREE.Group();
    t.add(mesh(new THREE.BoxGeometry(0.7, 0.42, 0.34), mat(0xe2e8f0), { x: -0.12, y: 0.25 }));
    t.add(mesh(new THREE.BoxGeometry(0.28, 0.34, 0.34), mat(c), { x: 0.38, y: 0.21 }));
    t.position.y = 0.76;
    g.add(t);
    islands.logistics.movers.push({ obj: t, r: 3.15, speed: 0.35, phase: (i * Math.PI * 2) / 3, cx: 0, cz: 0, squash: 1, face: true });
  });
}

// Student life: desk + laptop, books, clock, cap
{
  const g = makeIsland('student', P.student, C.student);
  const wood = mat(0x8b5e3c, { roughness: 0.8 });
  g.add(mesh(new THREE.BoxGeometry(2.4, 0.12, 1.2), wood, { y: 1.75, z: 0.3 }));
  [[-1.1, -0.2], [1.1, -0.2], [-1.1, 0.8], [1.1, 0.8]].forEach(([x, z]) => g.add(mesh(new THREE.BoxGeometry(0.1, 1, 0.1), wood, { x, y: 1.25, z })));
  g.add(mesh(new THREE.BoxGeometry(0.9, 0.04, 0.6), mat(0x334155), { x: -0.3, y: 1.83, z: 0.4 }));
  const screen = mesh(new THREE.BoxGeometry(0.9, 0.58, 0.03), mat(0x1e1b4b, { emissive: 0x8b5cf6, emissiveIntensity: 0.9 }), { x: -0.3, y: 2.12, z: 0.1 });
  screen.rotation.x = -0.2; g.add(screen);
  [0xa78bfa, 0xf472b6, 0x60a5fa, 0x34d399].forEach((c, i) => {
    const b = mesh(new THREE.BoxGeometry(0.6, 0.12, 0.45), mat(c), { x: 0.75, y: 1.88 + i * 0.13, z: 0.35 });
    b.rotation.y = (i - 1.5) * 0.18; g.add(b);
  });
  // mug
  g.add(mesh(new THREE.CylinderGeometry(0.1, 0.09, 0.22, 16), mat(0xe2e8f0), { x: 0.25, y: 1.92, z: 0.75 }));
  // wall clock on a post
  g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.6, 8), mat(0x475569), { x: -1.9, y: 2.0, z: -0.9 }));
  const face = mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 40), mat(0xf8fafc), { x: -1.9, y: 3.2, z: -0.82 });
  face.rotation.x = Math.PI / 2; g.add(face);
  const handMat = mat(0x1e293b);
  const hourHand = mesh(new THREE.BoxGeometry(0.05, 0.3, 0.02), handMat, { cast: false });
  hourHand.geometry.translate(0, 0.15, 0);
  const minHand = mesh(new THREE.BoxGeometry(0.035, 0.45, 0.02), handMat, { cast: false });
  minHand.geometry.translate(0, 0.22, 0);
  const hands = new THREE.Group(); hands.position.set(-1.9, 3.2, -0.76); hands.add(hourHand, minHand);
  g.add(hands);
  islands.student.clock = { hourHand, minHand };
  // graduation cap
  const cap = new THREE.Group();
  cap.add(mesh(new THREE.BoxGeometry(0.9, 0.05, 0.9), mat(0x111827)));
  cap.add(mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.22, 20), mat(0x111827), { y: -0.13 }));
  cap.add(mesh(new THREE.SphereGeometry(0.05, 8, 8), mat(0xfbbf24), { x: 0.42, y: -0.08, z: 0.42 }));
  cap.position.set(1.9, 1.2, 1.4); cap.rotation.y = 0.6;
  g.add(cap);
  islands.student.cap = cap;
}

// ---------- boards ----------
const boards = Object.fromEntries(Object.entries(USE_CASES).map(([id, uc]) => [id, new Board({ id, spec: uc.board, color: uc.hex })]));
Object.entries(boards).forEach(([id, b]) => {
  const isl = islands[id];
  b.group.position.copy(isl.group.position).add(new THREE.Vector3(0, 6.3, 0)).addScaledVector(isl.out, -0.6);
  b.group.lookAt(b.group.position.clone().add(isl.out));
  scene.add(b.group);
});

// island labels
Object.entries(USE_CASES).forEach(([id, uc]) => {
  const l = label(uc.short, uc.hex, '', id);
  l.obj.position.copy(islands[id].group.position).add(new THREE.Vector3(0, 0.9, 0)).addScaledVector(islands[id].out, 4.6);
  scene.add(l.obj);
  l.el.addEventListener('click', () => select(id));
});

// ---------- data streams between islands and the core ----------
const streams = [];
Object.entries(islands).forEach(([id, isl]) => {
  const a = isl.group.position.clone().setY(1.2).addScaledVector(isl.out, -3.6);
  const b = new THREE.Vector3(0, 2.6, 0).addScaledVector(isl.out, 1.6);
  const ctrl = a.clone().lerp(b, 0.5).setY(5);
  const curve = new THREE.QuadraticBezierCurve3(a, ctrl, b);
  const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.025, 6), new THREE.MeshBasicMaterial({ color: isl.color, transparent: true, opacity: 0.35 }));
  scene.add(tube);
  const dots = [];
  const inMat = new THREE.MeshBasicMaterial({ color: isl.color });
  const outMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe });
  for (let i = 0; i < 14; i++) {
    const inbound = i % 2 === 0;
    const d = new THREE.Mesh(new THREE.SphereGeometry(inbound ? 0.09 : 0.07, 10, 8), inbound ? inMat : outMat);
    scene.add(d);
    dots.push({ d, inbound, off: i / 14 });
  }
  streams.push({ id, curve, dots, boost: 0 });
});

// ---------- UI ----------
const $ = (s) => document.querySelector(s);
const panel = { tag: $('#p-tag'), title: $('#p-title'), lead: $('#p-lead'), facts: $('#p-facts'), metrics: $('#p-metrics'), actions: $('#p-actions') };
const runBtn = $('#btn-run'), resetBtn = $('#btn-reset'), statusEl = $('#p-status');
let current = 'overview';
const visited = new Set();

function renderFacts(facts) {
  panel.facts.innerHTML = '';
  facts.forEach(([k, v]) => {
    const dt = document.createElement('dt'); dt.textContent = k;
    const dd = document.createElement('dd'); dd.textContent = v;
    panel.facts.append(dt, dd);
  });
}
function renderBoardHelp(uc) {
  const box = $('#p-board'); box.hidden = false;
  $('#p-howto').textContent = uc.board.howto;
  const lg = $('#p-legend'); lg.innerHTML = '';
  [...uc.board.legend, ['Conflict', '#f87171'], ['Not placed yet', '#94a3b8']].forEach(([name, hex]) => {
    const li = document.createElement('li'); const sw = document.createElement('span');
    sw.className = 'sw'; sw.style.background = hex; li.append(sw, document.createTextNode(name)); lg.append(li);
  });
}
function setMetrics(uc, state) {
  uc.metrics.forEach((m, i) => {
    $(`#m${i + 1}-l`).textContent = m.label;
    const el = $(`#m${i + 1}-v`);
    el.textContent = m.fmt(state === 'after' ? m.after : m.before);
    el.className = 'm-val ' + (state === 'after' ? 'good' : 'bad');
  });
}
let countToken = 0;
function countMetrics(uc, from = uc.metrics.map((m) => m.before), dur = 1600) {
  const t0 = performance.now(), token = ++countToken;
  const step = () => {
    if (token !== countToken) return;
    const k = ease(Math.min(1, (performance.now() - t0) / dur));
    uc.metrics.forEach((m, i) => {
      const el = $(`#m${i + 1}-v`);
      el.textContent = m.fmt(from[i] + (m.after - from[i]) * k);
      if (k === 1) el.className = 'm-val good';
    });
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

function select(id) {
  current = id;
  labels.forEach((l) => { const chip = String(l.owner).startsWith('chip:'); l.obj.visible = id === 'overview' ? !chip : l.owner === id || l.owner === 'chip:' + id; });
  document.querySelectorAll('.uc').forEach((b) => b.classList.toggle('active', b.dataset.id === id));
  if (id === 'overview') {
    document.documentElement.style.setProperty('--tagc', '#e8ecf5');
    panel.tag.textContent = OVERVIEW.tag; panel.title.textContent = OVERVIEW.title; panel.lead.textContent = OVERVIEW.lead;
    renderFacts(OVERVIEW.facts);
    $('#p-board').hidden = true;
    panel.metrics.hidden = true; panel.actions.hidden = true;
    flyTo(HOME.pos, HOME.target, () => { controls.autoRotate = !reduceMotion; });
    return;
  }
  const uc = USE_CASES[id];
  document.documentElement.style.setProperty('--tagc', uc.hex);
  panel.tag.textContent = uc.tag; panel.title.textContent = uc.title; panel.lead.textContent = uc.lead;
  renderFacts(uc.facts);
  renderBoardHelp(uc);
  panel.metrics.hidden = false; panel.actions.hidden = false;
  countToken++;
  setMetrics(uc, boards[id].optimized ? 'after' : 'before');
  setStatus(boards[id].optimized ? uc.tip : 'Press the button, or tap the board, to let the engine plan.');
  setRunBtn(boards[id].optimized);
  controls.autoRotate = false;
  const isl = islands[id];
  const focus = isl.group.position.clone().setY(isMobile ? 4.4 : 4.8);
  const camPos = isl.group.position.clone().addScaledVector(isl.out, isMobile ? 27 : 18).setY(isMobile ? 12 : 8);
  flyTo(camPos, focus, () => {
    if (!visited.has(id)) { visited.add(id); setTimeout(() => current === id && runOptimization(), 500); }
  });
}

function runOptimization() {
  const id = current; if (id === 'overview' || boards[id].optimized) return;
  boards[id].optimize();
  streams.find((s) => s.id === id).boost = 1;
  orbPulse = 1;
  countMetrics(USE_CASES[id]);
  setRunBtn(true);
  setStatus('✓ Plan ready. ' + USE_CASES[id].tip);
  buzz(20);
}

// a disruption knocks slots out, then the engine re-plans on its own
let replanTimer = null;
function disrupt(id, indices, message) {
  const b = boards[id], uc = USE_CASES[id];
  if (b.busy || !b.optimized) return;
  if (!indices) {
    const n = 2 + Math.floor(Math.random() * 2), pool = [...b.blocks.keys()];
    indices = Array.from({ length: n }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  b.disrupt(indices);
  buzz([30, 40, 30]);
  countToken++;
  const hit = uc.metrics.map((m) => m.after + (m.before - m.after) * (0.25 + indices.length * 0.07));
  uc.metrics.forEach((m, i) => { const el = $(`#m${i + 1}-v`); el.textContent = m.fmt(hit[i]); el.className = 'm-val bad'; });
  setStatus(`⚠ ${message || uc.disruption.event} Re-planning…`, 'warn');
  runBtn.disabled = true;
  clearTimeout(replanTimer);
  replanTimer = setTimeout(() => {
    b.optimize();
    streams.find((s) => s.id === id).boost = 1; orbPulse = 1;
    if (current === id) {
      countMetrics(uc, hit, 1200);
      setStatus(`✓ ${uc.disruption.fixed} Re-planned in ${(0.4 + Math.random() * 0.6).toFixed(1)} s.`, 'ok');
      setRunBtn(true);
    }
    buzz(20);
  }, 1300);
}
function setStatus(text, kind = '') { statusEl.textContent = text; statusEl.className = 'status ' + kind; }
function buzz(p) { try { navigator.vibrate && navigator.vibrate(p); } catch (_) { /* not allowed here */ } }
function setRunBtn(optimized) {
  runBtn.disabled = false;
  runBtn.dataset.mode = optimized ? 'disrupt' : 'run';
  runBtn.textContent = optimized ? `⚡ ${USE_CASES[current].disruption.button}` : '▶ Run optimization';
}
runBtn.addEventListener('click', () => (runBtn.dataset.mode === 'disrupt' ? disrupt(current) : runOptimization()));
resetBtn.addEventListener('click', () => {
  if (current === 'overview') return;
  clearTimeout(replanTimer); countToken++;
  boards[current].scramble();
  setMetrics(USE_CASES[current], 'before');
  setRunBtn(false);
  setStatus('Back to the messy version. Run it again.');
});
document.querySelectorAll('.uc').forEach((b) => b.addEventListener('click', () => select(b.dataset.id)));
window.addEventListener('keydown', (e) => {
  const map = { '0': 'overview', '1': 'hospital', '2': 'logistics', '3': 'student', Escape: 'overview' };
  if (map[e.key]) select(map[e.key]);
  if (e.key === ' ' && current !== 'overview') { e.preventDefault(); runBtn.click(); }
});

// click on islands (ignore drags)
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  if (current !== 'overview') { // tap a slot on the board to break it
    const b = boards[current];
    const bh = ray.intersectObjects(b.blocks.map((x) => x.m), false)[0];
    if (bh) {
      if (!b.optimized) runOptimization();
      else disrupt(current, [b.blocks.findIndex((x) => x.m === bh.object)], USE_CASES[current].disruption.tap);
      return;
    }
  }
  const hit = ray.intersectObjects(clickable, false)[0];
  if (hit) select(hit.object.userData.id);
});
controls.addEventListener('start', () => { controls.autoRotate = false; tween = null; });
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.pointerType !== 'mouse') return;
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const targets = current === 'overview' ? clickable : boards[current].blocks.map((x) => x.m);
  renderer.domElement.style.cursor = ray.intersectObjects(targets, false).length ? 'pointer' : '';
});

if (!location.hostname.endsWith('github.io')) document.getElementById('link-journey').href = JOURNEY_URL;

// ---------- "open on your phone" QR ----------
{
  const here = location.origin + location.pathname;
  const url = location.hostname.endsWith('github.io') || !PUBLIC_URL ? here : PUBLIC_URL;
  const modal = $('#qr-modal');
  const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
  $('#qr-code').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  $('#qr-url').textContent = url.replace(/^https?:\/\//, '');
  const open = () => { modal.hidden = false; $('#qr-close').focus(); };
  const close = () => { modal.hidden = true; };
  $('#btn-qr').addEventListener('click', open);
  $('#qr-close').addEventListener('click', close);
  modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  $('#qr-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); $('#qr-copy').textContent = 'Copied'; } catch (_) { $('#qr-copy').textContent = 'Copy failed. Select the link above.'; }
    setTimeout(() => { $('#qr-copy').textContent = 'Copy link'; }, 1800);
  });
  if (new URLSearchParams(location.search).has('qr') || location.hash === '#qr') open();
}

// ---------- camera tween ----------
let tween = null;
function flyTo(pos, target, done) {
  tween = { p0: camera.position.clone(), t0: controls.target.clone(), p1: pos.clone(), t1: target.clone(), start: performance.now(), dur: reduceMotion ? 1 : 1400, done };
}

// ---------- loop ----------
let orbPulse = 0;
const clock = new THREE.Clock();
function animate() {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime, now = performance.now() / 1000;
  const motion = reduceMotion ? 0.2 : 1;

  if (tween) {
    const k = ease(Math.min(1, (performance.now() - tween.start) / tween.dur));
    camera.position.lerpVectors(tween.p0, tween.p1, k);
    controls.target.lerpVectors(tween.t0, tween.t1, k);
    if (k === 1) { const d = tween.done; tween = null; d && d(); }
  }

  shell.rotation.y += dt * 0.4 * motion; shell.rotation.x += dt * 0.15 * motion;
  rings.forEach((r, i) => { r.rotation.z += dt * (0.5 + i * 0.25) * motion * (1 + orbPulse * 3); });
  orbPulse = Math.max(0, orbPulse - dt * 0.5);
  const s = 1 + Math.sin(t * 2) * 0.04 + orbPulse * 0.25;
  orb.scale.setScalar(s);
  orb.material.emissiveIntensity = 2.2 + orbPulse * 3;
  coreLight.intensity = 40 + orbPulse * 80;

  Object.values(islands).forEach((isl) => isl.movers.forEach((m) => {
    const a = m.phase + t * m.speed * motion;
    m.obj.position.x = m.cx + Math.cos(a) * m.r;
    m.obj.position.z = m.cz + Math.sin(a) * m.r * m.squash;
    if (m.face) m.obj.rotation.y = -a - Math.PI / 2; // face along the road
  }));
  const ck = islands.student.clock;
  ck.minHand.rotation.z = -t * 0.8 * motion; ck.hourHand.rotation.z = -t * 0.8 * motion / 12;
  islands.student.cap.position.y = 1.2 + Math.sin(t * 1.5) * 0.15; islands.student.cap.rotation.y += dt * 0.5 * motion;

  streams.forEach((st) => {
    st.boost = Math.max(0, st.boost - dt * 0.35);
    const speed = (0.12 + st.boost * 0.6) * motion;
    st.dots.forEach((o) => {
      let u = (o.off + t * speed) % 1;
      if (!o.inbound) u = 1 - u;
      st.curve.getPoint(u, o.d.position);
    });
  });

  Object.values(boards).forEach((b) => b.update(now));

  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(animate);
}

window.addEventListener('resize', () => {
  applyViewOffset();
  renderer.setSize(window.innerWidth, window.innerHeight);
  labelRenderer.setSize(window.innerWidth, window.innerHeight);
});

select('overview');
animate();
document.getElementById('loader').classList.add('done');

// deep links: #hospital, #logistics, #student
const hash = location.hash.slice(1);
if (USE_CASES[hash]) setTimeout(() => select(hash), 400);
