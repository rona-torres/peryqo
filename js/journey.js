import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from '../vendor/CSS2DRenderer.js';
import { CASES, STEPS, LINKS } from './journey-content.js';

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

// ---------------------------------------------------------------- renderer
const host = $('#scene');
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
host.appendChild(renderer.domElement);
const labelRenderer = new CSS2DRenderer();
Object.assign(labelRenderer.domElement.style, { position: 'absolute', inset: '0', pointerEvents: 'none' });
host.appendChild(labelRenderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xece7dc);
scene.fog = new THREE.Fog(0xece7dc, 45, 95);
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
camera.position.set(0, 9, 26);
const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true; controls.dampingFactor = 0.07;
controls.minDistance = 6; controls.maxDistance = 60;
controls.maxPolarAngle = Math.PI * 0.48;
controls.enablePan = false;

function resize() {
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h); labelRenderer.setSize(w, h);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);
resize();

scene.add(new THREE.HemisphereLight(0xffffff, 0xd6cdbb, 1.15));
const sun = new THREE.DirectionalLight(0xffffff, 1.5);
sun.position.set(10, 22, 14); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 70 });
sun.shadow.bias = -0.0005;
scene.add(sun);

const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.05, ...o });
function mesh(geo, material, { x = 0, y = 0, z = 0, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = cast; m.receiveShadow = receive; return m;
}
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

{ // floor + podium (permanent)
  const floor = mesh(new THREE.PlaneGeometry(220, 220), mat(0xe9e3d6, { roughness: 1 }), { cast: false });
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  scene.add(mesh(new THREE.CylinderGeometry(17, 17.4, 0.3, 96), mat(0xf3efe6), { y: 0.15, cast: false }));
}

// ---------------------------------------------------------------- text textures
function textCanvas(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return t;
}
function fitFont(ctx, text, weight, size, maxW) {
  let s = size;
  do { ctx.font = `${weight} ${s}px "Space Grotesk", system-ui, sans-serif`; s -= 2; } while (ctx.measureText(text).width > maxW && s > 18);
}
function cardTexture(title, sub) {
  return textCanvas(512, 288, (ctx, w, h) => {
    ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#111827'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(ctx, title, 700, 96, w - 44); ctx.fillText(title, w / 2, h * 0.42);
    ctx.globalAlpha = 0.68; fitFont(ctx, sub, 500, 58, w - 44); ctx.fillText(sub, w / 2, h * 0.76);
  });
}
function headerPlane(text, w, h, align, color) {
  const tex = textCanvas(Math.round(w * 256), Math.round(h * 256), (ctx, cw, ch) => {
    ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.textAlign = align;
    fitFont(ctx, text, 600, Math.round(ch * 0.6), cw - 14);
    ctx.fillText(text, align === 'right' ? cw - 8 : cw / 2, ch / 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.renderOrder = 2;
  return m;
}
function label(cls, build) {
  const div = el('div', `l3 ${cls}`); build(div);
  return { div, obj: new CSS2DObject(div) };
}

// ---------------------------------------------------------------- data helpers
function parseRow(str) {
  const out = []; let buf = [];
  str.split(' ').forEach((tok) => {
    if (!buf.length && tok === '-') { out.push(null); return; }
    buf.push(tok);
    if (/:\d$/.test(tok)) { out.push(buf.join(' ')); buf = []; }
  });
  return out.map((c) => (c ? parseCell(c) : null));
}
function parseCell(str) {
  const [main, cat] = str.split(/:(?=\d$)/);
  const [title, sub] = main.split('|');
  return { title, sub: sub || null, cat: +cat };
}
function optionGrid(c, opt) {
  const grid = c.base.map(parseRow);
  Object.entries(opt.overrides).forEach(([k, v]) => { const [r, col] = k.split(',').map(Number); grid[r][col] = parseCell(v); });
  return grid;
}

// ---------------------------------------------------------------- boards
const CW = 1.0, CH = 0.56, GAP = 0.07, HEADW = 1.2, HEADH = 0.4, PAD = 0.24;
const cardGeo = new THREE.BoxGeometry(CW, CH, 0.12);
const RED = new THREE.Color(0xf87171), GREY = new THREE.Color(0xd4d4d8), NEUTRAL = new THREE.Color(0xe5e7eb);

function buildBoard(c, grid, { dark = false, legH = 1.0 } = {}) {
  const group = new THREE.Group();
  const nc = c.cols.length, nr = c.rows.length;
  const gw = nc * (CW + GAP) - GAP, gh = nr * (CH + GAP) - GAP;
  const W = gw + HEADW + PAD * 2, H = gh + HEADH + PAD * 2;
  const back = mesh(new THREE.BoxGeometry(W, H, 0.12), mat(dark ? 0x1f2937 : 0xffffff, { roughness: 0.85 }), { z: -0.13 });
  group.add(back);
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(back.geometry), new THREE.LineBasicMaterial({ color: dark ? 0x111827 : 0xd6d0c4 }));
  edge.position.z = -0.13; group.add(edge);
  const left = -W / 2 + PAD + HEADW, top = H / 2 - PAD - HEADH;
  const hc = dark ? '#e5e7eb' : '#475569';
  c.cols.forEach((t, i) => { const p = headerPlane(t, CW, HEADH, 'center', hc); p.position.set(left + CW / 2 + i * (CW + GAP), top + HEADH / 2 + 0.03, -0.06); group.add(p); });
  c.rows.forEach((t, i) => { const p = headerPlane(t, HEADW - 0.12, CH, 'right', hc); p.position.set(left - HEADW / 2 - 0.02, top - CH / 2 - i * (CH + GAP), -0.06); group.add(p); });
  const slotMat = new THREE.MeshBasicMaterial({ color: dark ? 0x374151 : 0xf1ede4 });
  const cards = [];
  grid.forEach((row, r) => row.forEach((cell, col) => {
    const home = new THREE.Vector3(left + CW / 2 + col * (CW + GAP), top - CH / 2 - r * (CH + GAP), 0);
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(CW, CH), slotMat); slot.position.copy(home).setZ(-0.065); group.add(slot);
    if (!cell) { cards.push(null); return; }
    const card = makeCard(c, cell, dark);
    card.home = home; card.r = r; card.c = col;
    card.m.position.copy(home);
    group.add(card.m);
    cards.push(card);
  }));
  // easel legs
  const legMat = mat(dark ? 0x374151 : 0xc9bfae);
  [-W / 2 + 0.5, W / 2 - 0.5].forEach((x) => group.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, legH + H / 2, 10), legMat, { x, y: -(legH + H / 2) / 2, z: -0.25 })));
  return { group, cards, W, H, cardAt: (r, col) => cards[r * nc + col] };
}
function catColor(c, cell, dark) { return cell.cat < c.legend.length && !dark ? new THREE.Color(c.legend[cell.cat][1]) : NEUTRAL.clone(); }
function makeCard(c, cell, dark = false) {
  const color = catColor(c, cell, dark);
  const sub = cell.sub || (c.legend[cell.cat] ? c.legend[cell.cat][0] : '');
  const tex = cardTexture(cell.title, sub);
  const front = new THREE.MeshStandardMaterial({ map: tex, color, roughness: 0.6 });
  const side = mat(color);
  const m = new THREE.Mesh(cardGeo, [side, side, side, side, front, side]);
  m.castShadow = true;
  return { m, front, side, base: color.clone(), cell };
}
function setCardColor(card, color) { card.front.color.copy(color); card.side.color.copy(color); }
function retextCard(c, card, cell) {
  const sub = cell.sub || c.legend[cell.cat][0];
  card.front.map.dispose();
  card.front.map = cardTexture(cell.title, sub); card.front.needsUpdate = true;
  card.cell = cell; card.base = catColor(c, cell, false);
}

// ---------------------------------------------------------------- tweens
const tweens = [];
const now = () => performance.now() / 1000;
function tween(dur, fn, { delay = 0, done } = {}) {
  const t = { t0: now() + delay, dur: reduceMotion ? Math.min(dur, 0.15) : dur, fn, done };
  tweens.push(t); return t;
}
function runTweens() {
  const t = now();
  for (let i = tweens.length - 1; i >= 0; i--) {
    const tw = tweens[i]; if (t < tw.t0) continue;
    const k = Math.min(1, (t - tw.t0) / tw.dur);
    tw.fn(ease(k), k);
    if (k >= 1) { tweens.splice(i, 1); tw.done && tw.done(); }
  }
}
const wait = (s) => new Promise((res) => tween(s, () => {}, { done: res }));

let camTween = null;
function flyTo(pos, target, dur = 1.3) {
  const p0 = camera.position.clone(), t0 = controls.target.clone();
  camTween = tween(dur, (k) => { camera.position.lerpVectors(p0, pos, k); controls.target.lerpVectors(t0, target, k); });
}
controls.addEventListener('start', () => { if (camTween) { const i = tweens.indexOf(camTween); if (i >= 0) tweens.splice(i, 1); camTween = null; } });

// ---------------------------------------------------------------- world per use case
const BOARD_X = [-7.6, 0, 7.6], LEG = 1.0, CORE = new THREE.Vector3(-5.2, 1.5, 7.2), TABLE = new THREE.Vector3(5.2, 0, 7.2);
let W = null; // current world
const S = { key: 'hospital', step: 1, selected: 0, status: ['open', 'open', 'open'], approved: null, confirm: false, fixIdx: 0, done: false, busy: false, declinedRound: false };

function disposeWorld() {
  if (!W) return;
  tweens.length = 0; camTween = null;
  scene.remove(W.root);
  W.root.traverse((o) => {
    if (o.isCSS2DObject) o.element.remove();
    if (o.geometry && o.geometry !== cardGeo) o.geometry.dispose();
    const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
    ms.forEach((m) => { if (m.map) m.map.dispose(); m.dispose(); });
  });
  W = null;
}

function buildWorld(key) {
  disposeWorld();
  const c = CASES[key];
  const root = new THREE.Group(); scene.add(root);
  const accent = new THREE.Color(c.accent);
  // accent ring on the podium
  const ring = mesh(new THREE.TorusGeometry(17.05, 0.08, 8, 128), mat(accent, { emissive: accent, emissiveIntensity: 0.4 }), { y: 0.31, cast: false });
  ring.rotation.x = Math.PI / 2; root.add(ring);

  // option boards
  const grids = c.options.map((o) => optionGrid(c, o));
  const boards = grids.map((g, i) => {
    const b = buildBoard(c, g, { legH: LEG });
    b.group.position.set(BOARD_X[i], LEG + b.H / 2 + 0.3, 0);
    b.restY = b.group.position.y;
    b.cards.forEach((card) => card && (card.m.visible = false));
    const lb = label('optlabel', (div) => {
      const chip = el('div', 'chip');
      chip.append(el('span', null, `Option ${'ABC'[i]}`));
      if (i === 0) chip.append(el('span', 'rec', '★ Recommended'));
      chip.append(el('span', 'fitv', `Fit ${c.options[i].fit}%`));
      const n = c.options[i].clashes.length;
      chip.append(el('span', n ? 'clash-n' : 'clash-0', n ? `${n} clash${n > 1 ? 'es' : ''}` : 'No clashes'));
      div.append(chip, el('div'));
    });
    lb.obj.position.set(0, b.H / 2 + 0.55, 0);
    lb.obj.visible = false;
    b.group.add(lb.obj);
    b.label = lb; b.stampEl = lb.div.lastChild;
    b.hit = b.group.children[0]; b.hit.userData.option = i;
    root.add(b.group);
    return b;
  });
  // the other schedule, standing behind
  const otherGrid = c.other.cells.map(parseRow);
  const other = buildBoard(c, otherGrid, { dark: true, legH: 2.4 });
  other.group.position.set(0, 2.4 + other.H / 2 + 0.3, -8.5);
  const ol = label('other', (div) => { const chip = el('div', 'chip'); chip.append(el('span', null, c.other.title), el('span', null, `· ${c.other.note}`)); div.append(chip); });
  ol.obj.position.set(0, other.H / 2 + 0.55, 0); other.group.add(ol.obj);
  root.add(other.group);

  // Peryqo engine
  const engine = new THREE.Group(); engine.position.set(CORE.x, 0, CORE.z);
  engine.add(mesh(new THREE.CylinderGeometry(1.1, 1.3, 0.55, 48), mat(0xffffff), { y: 0.55 }));
  const orb = mesh(new THREE.SphereGeometry(0.62, 40, 28), mat(0x3563e9, { emissive: 0x3563e9, emissiveIntensity: 0.55, roughness: 0.25 }), { y: CORE.y });
  engine.add(orb);
  const halo = mesh(new THREE.TorusGeometry(0.98, 0.045, 10, 72), mat(0x3563e9, { emissive: 0x3563e9, emissiveIntensity: 0.6 }), { y: CORE.y, cast: false });
  halo.rotation.x = Math.PI / 2.4; engine.add(halo);
  const el1 = label('engine', (div) => { const chip = el('div', 'chip', 'Peryqo engine'); div.append(chip); });
  el1.obj.position.set(0, 2.75, 0); engine.add(el1.obj);
  root.add(engine);

  // input table with loose cards
  const table = new THREE.Group(); table.position.copy(TABLE);
  const wood = mat(0xd8c7a6, { roughness: 0.8 });
  table.add(mesh(new THREE.BoxGeometry(4.6, 0.14, 2.6), wood, { y: 1.05 }));
  [[-2.1, -1.1], [2.1, -1.1], [-2.1, 1.1], [2.1, 1.1]].forEach(([x, z]) => table.add(mesh(new THREE.BoxGeometry(0.12, 1.0, 0.12), wood, { x, y: 0.5, z })));
  const it = label('engine', (div) => div.append(el('div', 'chip', 'Inputs')));
  it.obj.position.set(0, 2.0, 0); table.add(it.obj);
  root.add(table);
  const seen = new Set(), inputs = [];
  grids[0].flat().filter(Boolean).forEach((cell) => { if (!seen.has(cell.title)) { seen.add(cell.title); inputs.push(cell); } });
  const inputCards = inputs.map((cell, i) => {
    const card = makeCard(c, cell);
    const col = i % 5, row = Math.floor(i / 5);
    card.m.scale.setScalar(0.74);
    card.m.rotation.set(-Math.PI / 2, 0, (Math.random() - 0.5) * 0.6);
    card.m.position.set(TABLE.x - 1.75 + col * 0.86 + (Math.random() - 0.5) * 0.15, 1.2 + row * 0.02, TABLE.z - 0.75 + row * 0.62 + (Math.random() - 0.5) * 0.12);
    root.add(card.m);
    return card;
  });

  W = { c, root, boards, other, engine, orb, halo, inputCards, clashObjs: [], ghost: null };
}

// ---------------------------------------------------------------- camera views
function fitScale() { return Math.max(1, 1.55 / camera.aspect); }
const VIEWS = {
  inputs: () => [new THREE.Vector3(0, 6.5, 7.2 + 12 * fitScale()), new THREE.Vector3(0, 1.8, 6.2)],
  overview: () => { const s = fitScale(); return [new THREE.Vector3(0, 6.5 + 1.5 * s, 2 + 17.5 * s), new THREE.Vector3(0, 2.9, -0.5)]; },
  compare: (i) => { if (camera.aspect < 1) return VIEWS.focus(i); const s = fitScale(); const x = BOARD_X[i]; return [new THREE.Vector3(x * 0.75, 6.5 + s * 1.5, 7 + 11.5 * s), new THREE.Vector3(x * 0.55, 3.0, -2.6)]; },
  focus: (i) => { const s = Math.max(1, 1.25 / camera.aspect); const x = BOARD_X[i]; return [new THREE.Vector3(x * 0.9, 4.3 + (s - 1) * 1.5, 3 + 8.5 * s), new THREE.Vector3(x, 2.6, 0.8)]; },
};
const go = (name, arg) => { const [p, t] = VIEWS[name](arg); flyTo(p, t); };

// ---------------------------------------------------------------- actions
async function plan() {
  if (S.busy) return; S.busy = true; render();
  const coreWorld = CORE.clone();
  W.inputCards.forEach((card, i) => {
    const p0 = card.m.position.clone(), r0 = card.m.rotation.clone();
    tween(0.9, (k) => {
      card.m.position.lerpVectors(p0, coreWorld, k); card.m.position.y += Math.sin(k * Math.PI) * 2.2;
      card.m.rotation.x = r0.x * (1 - k); card.m.scale.setScalar(0.74 * (1 - k * 0.85));
    }, { delay: i * 0.05, done: () => { card.m.visible = false; } });
  });
  await wait(0.9 + W.inputCards.length * 0.05);
  pulse(1.4);
  go('overview');
  S.step = 2; render();
  W.boards.forEach((b, bi) => {
    const from = b.group.worldToLocal(coreWorld.clone());
    b.cards.forEach((card, ci) => {
      if (!card) return;
      card.m.visible = true; card.m.position.copy(from); card.m.scale.setScalar(0.2);
      tween(1.0, (k) => { card.m.position.lerpVectors(from, card.home, k); card.m.position.z += Math.sin(k * Math.PI) * 1.6; card.m.scale.setScalar(0.2 + 0.8 * k); },
        { delay: 0.25 + bi * 0.35 + ci * 0.035 });
    });
    tween(0.01, () => {}, { delay: 1.1 + bi * 0.35 + 0.5, done: () => { b.label.obj.visible = true; } });
  });
  await wait(2.4);
  S.busy = false; render();
}

function pulse(strength = 1) {
  const o = W.orb, h = W.halo;
  tween(1.2, (k, raw) => { const s = 1 + Math.sin(raw * Math.PI) * 0.35 * strength; o.scale.setScalar(s); o.material.emissiveIntensity = 0.55 + Math.sin(raw * Math.PI) * 1.6; h.rotation.z += 0.12; });
}

function clearClashes() {
  W.clashObjs.forEach((o) => { W.root.remove(o); if (o.isCSS2DObject) o.element.remove(); o.geometry && o.geometry.dispose(); o.material && o.material.dispose(); });
  W.clashObjs = [];
  W.boards.forEach((b, i) => b.cards.forEach((card) => card && S.status[i] !== 'declined' && S.status[i] !== 'notchosen' && setCardColor(card, card.base)));
  W.other.cards.forEach((card) => card && setCardColor(card, NEUTRAL));
}
function showClashes(i) {
  clearClashes();
  const c = W.c, b = W.boards[i];
  W.root.updateMatrixWorld(true);
  c.options[i].clashes.forEach((cl, n) => {
    const card = b.cardAt(...cl.cell), oc = W.other.cardAt(...cl.cell);
    setCardColor(card, RED); if (oc) setCardColor(oc, RED);
    const a = card.m.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0, 0.1));
    const z = oc ? oc.m.getWorldPosition(new THREE.Vector3()) : W.other.group.position.clone();
    const ctrl = a.clone().lerp(z, 0.5).add(new THREE.Vector3(0, 2.2 + n * 0.4, 0));
    const curve = new THREE.QuadraticBezierCurve3(a, ctrl, z);
    const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.045, 8), new THREE.MeshBasicMaterial({ color: 0xdc2626 }));
    tube.geometry.setDrawRange(0, 0);
    const total = tube.geometry.index.count;
    tween(0.7, (k) => tube.geometry.setDrawRange(0, Math.floor(total * k)), { delay: n * 0.15 });
    W.root.add(tube); W.clashObjs.push(tube);
    const tag = new CSS2DObject(el('div', 'l3', null));
    const chip = el('div', 'chip', `Clash ${n + 1}`); chip.style.borderColor = '#dc2626'; chip.style.color = '#dc2626';
    tag.element.append(chip);
    tag.position.copy(curve.getPoint(0.5));
    W.root.add(tag); W.clashObjs.push(tag);
  });
}

function select(i) {
  if (S.busy || S.status[i] === 'declined' || S.step > 3) return;
  if (S.step < 3) S.step = 3;
  S.selected = i; S.confirm = false;
  W.boards.forEach((b, j) => {
    const z0 = b.group.position.z, z1 = j === i ? 1.3 : 0;
    tween(0.5, (k) => { b.group.position.z = z0 + (z1 - z0) * k; });
  });
  showClashes(i);
  go('compare', i);
  render();
}

function stamp(i, kind, text) { const s = W.boards[i].stampEl; s.className = `stamp ${kind}`; s.textContent = text; }
function greyBoard(i, sink) {
  const b = W.boards[i];
  b.cards.forEach((card) => card && setCardColor(card, GREY));
  if (sink) { const y0 = b.group.position.y, z0 = b.group.position.z; tween(0.6, (k) => { b.group.rotation.x = -0.22 * k; b.group.position.y = y0 - 0.25 * k; b.group.position.z = z0 * (1 - k); }); }
}
function restoreBoard(i) {
  const b = W.boards[i];
  b.cards.forEach((card) => card && setCardColor(card, card.base));
  const r0 = b.group.rotation.x, y0 = b.group.position.y;
  tween(0.6, (k) => { b.group.rotation.x = r0 * (1 - k); b.group.position.y = y0 + (b.restY - y0) * k; });
  stamp(i, '', '');
}

function decline(i) {
  if (S.busy) return;
  S.status[i] = 'declined'; S.confirm = false;
  clearClashes();
  greyBoard(i, true); stamp(i, 'declined', 'DECLINED');
  const next = [0, 1, 2].find((j) => S.status[j] === 'open');
  if (next === undefined) {
    // every option declined → Peryqo puts them back for another look
    S.declinedRound = true;
    S.status = ['open', 'open', 'open'];
    tween(0.01, () => {}, { delay: 0.8, done: () => { [0, 1, 2].forEach(restoreBoard); pulse(1); select(0); } });
    render();
    return;
  }
  S.declinedRound = false;
  select(next);
}

function approve(i) {
  if (S.busy) return;
  const n = W.c.options[i].clashes.length;
  if (n && !S.confirm) { S.confirm = true; render(); return; }
  S.confirm = false; S.approved = i; S.status = S.status.map((s, j) => (j === i ? 'approved' : s === 'declined' ? 'declined' : 'notchosen'));
  const keepRed = n > 0;
  if (!keepRed) clearClashes(); else { W.clashObjs.forEach((o) => { if (o.isCSS2DObject) o.element.style.opacity = '0.6'; }); }
  W.boards.forEach((b, j) => { if (j !== i && S.status[j] === 'notchosen') { greyBoard(j, true); stamp(j, 'notchosen', 'NOT CHOSEN'); } });
  stamp(i, 'approved', n ? 'APPROVED · CLASHES FLAGGED' : 'APPROVED ✓');
  pulse(0.8);
  S.step = 4;
  go('focus', i);
  render();
}

function disrupt() {
  if (S.busy) return;
  const c = W.c, d = c.disruption, b = W.boards[S.approved];
  clearClashes();
  const card = b.cardAt(...d.cell);
  retextCard(c, card, parseCell(d.becomes));
  setCardColor(card, RED);
  const z0 = card.home.z;
  tween(0.6, (k, raw) => { card.m.rotation.z = Math.sin(raw * Math.PI * 6) * 0.12 * (1 - raw); card.m.position.z = z0 + Math.sin(raw * Math.PI) * 0.6; });
  S.step = 5; S.fixIdx = 0; S.done = false;
  proposeFix();
  render();
}

function proposeFix() {
  const c = W.c, d = c.disruption, fix = d.fixes[S.fixIdx], b = W.boards[S.approved];
  removeGhost();
  const cellRC = fix.cell || d.cell;
  const target = b.cardAt(...cellRC);
  const g = makeCard(c, parseCell(fix.becomes));
  g.front.transparent = true; g.front.opacity = 0.92;
  const start = target.home.clone().add(new THREE.Vector3(0, 1.6, 1.6));
  const hover = target.home.clone().add(new THREE.Vector3(0.35, 0.72, 1.5));
  g.m.position.copy(start); g.m.scale.setScalar(0.01);
  b.group.add(g.m);
  const tag = new CSS2DObject(el('div', 'l3 proposal')); tag.element.append(el('div', 'chip', 'Proposed by Peryqo'));
  tag.position.set(0, 0.62, 0); g.m.add(tag);
  tween(0.7, (k) => { g.m.position.lerpVectors(start, hover, k); g.m.scale.setScalar(0.01 + 1.09 * k); });
  if (fix.cell) setCardColor(target, new THREE.Color(0xfde68a)); // the slot that would change
  W.ghost = { g, target, cellRC, bob: hover };
  pulse(0.6);
}
function removeGhost() {
  if (!W.ghost) return;
  const { g, target } = W.ghost;
  g.m.traverse((o) => o.isCSS2DObject && o.element.remove());
  g.m.parent && g.m.parent.remove(g.m);
  if (target && target !== W.boards[S.approved].cardAt(...W.c.disruption.cell)) setCardColor(target, target.base);
  W.ghost = null;
}

function approveFix() {
  if (S.busy || !W.ghost) return;
  const c = W.c, d = c.disruption, fix = d.fixes[S.fixIdx], b = W.boards[S.approved];
  const { g, target } = W.ghost;
  const p0 = g.m.position.clone();
  S.busy = true;
  tween(0.6, (k) => { g.m.position.lerpVectors(p0, target.home, k); }, {
    done: () => {
      g.m.traverse((o) => o.isCSS2DObject && o.element.remove());
      b.group.remove(g.m); W.ghost = null;
      retextCard(c, target, parseCell(fix.becomes));
      setCardColor(target, target.base);
      const dc = b.cardAt(...d.cell);
      if (dc !== target) setCardColor(dc, dc.base); // e.g. the moved exam is now part of the plan
      S.done = true; S.busy = false; pulse(0.8);
      stamp(S.approved, 'approved', 'UPDATED & APPROVED ✓');
      render();
    },
  });
}
function declineFix() {
  if (S.busy || !W.ghost) return;
  const { g } = W.ghost;
  const p0 = g.m.position.clone();
  const ghost = W.ghost; W.ghost = null;
  tween(0.5, (k) => { g.m.position.copy(p0).add(new THREE.Vector3(0, 2.5 * k, 1.5 * k)); g.m.scale.setScalar(1.1 * (1 - k) + 0.01); }, {
    done: () => { g.m.traverse((o) => o.isCSS2DObject && o.element.remove()); g.m.parent && g.m.parent.remove(g.m); },
  });
  if (ghost.target !== W.boards[S.approved].cardAt(...W.c.disruption.cell)) setCardColor(ghost.target, ghost.target.base);
  S.fixIdx += 1;
  S.wrapped = S.fixIdx >= W.c.disruption.fixes.length;
  if (S.wrapped) S.fixIdx = 0;
  tween(0.01, () => {}, { delay: 0.45, done: () => { proposeFix(); render(); } });
  render();
}

function startCase(key) {
  Object.assign(S, { key, step: 1, selected: 0, status: ['open', 'open', 'open'], approved: null, confirm: false, fixIdx: 0, done: false, busy: false, declinedRound: false, wrapped: false });
  buildWorld(key);
  document.documentElement.style.setProperty('--accent', CASES[key].accent);
  document.querySelectorAll('.tab').forEach((t) => t.setAttribute('aria-selected', String(t.dataset.key === key)));
  const [p, t] = VIEWS.inputs(); camera.position.copy(p).add(new THREE.Vector3(0, 3, 6)); controls.target.copy(t);
  go('inputs');
  render();
}

// ---------------------------------------------------------------- panel
const tabs = $('#tabs');
Object.entries(CASES).forEach(([key, c]) => {
  const b = el('button', 'tab'); b.dataset.key = key; b.setAttribute('role', 'tab'); b.style.setProperty('--c', c.accent);
  b.append(el('span', 'dot'), el('span', null, c.tab));
  b.addEventListener('click', () => startCase(key));
  tabs.append(b);
});
const stepsEl = $('#steps');
STEPS.forEach((s, i) => { const li = el('li'); li.append(el('b', null, String(i + 1).padStart(2, '0')), el('span', null, s)); stepsEl.append(li); });

function button(text, cls, fn, disabled = false) { const b = el('button', `btn ${cls}`, text); b.disabled = disabled; b.addEventListener('click', fn); return b; }
function box(kind, title, items) {
  const d = el('div', `box ${kind}`); d.append(el('h3', null, title));
  if (typeof items === 'string') d.append(el('div', null, items));
  else { const ul = el('ul'); items.forEach((t) => ul.append(el('li', null, t))); d.append(ul); }
  return d;
}
function optionList() {
  const c = W.c, wrap = el('div', 'opts');
  c.options.forEach((o, i) => {
    const st = S.status[i];
    const b = el('button', `opt${S.selected === i && S.step === 3 ? ' sel' : ''}${st === 'declined' ? ' declined' : ''}`);
    b.disabled = st === 'declined' || S.step !== 3 || S.busy;
    const name = el('span', 'name'); name.append(el('span', null, `Option ${'ABC'[i]}`));
    if (i === 0) name.append(el('span', 'badge', 'Recommended'));
    if (st === 'declined') name.append(el('span', 'badge no', 'Declined'));
    if (st === 'approved') name.append(el('span', 'badge yes', 'Approved'));
    const n = o.clashes.length;
    const meta = el('span', 'meta'); meta.append(el('span', n ? 'clash-n' : 'clash-0', n ? `${n} clash${n > 1 ? 'es' : ''}` : 'No clashes'), document.createTextNode(` · ${o.why}`));
    b.append(el('span', 'letter', 'ABC'[i]), name, el('span', 'fit', `${o.fit}%`), meta);
    b.addEventListener('click', () => select(i));
    wrap.append(b);
  });
  return wrap;
}

function render() {
  if (!W) return;
  const c = W.c, i = S.selected;
  [...stepsEl.children].forEach((li, n) => { li.className = n + 1 < S.step || (S.done && n === 4) ? 'done' : n + 1 === S.step ? 'now' : ''; });
  $('#s-who').textContent = c.who;
  const title = $('#s-title'), text = $('#s-text'), extra = $('#s-extra'), btns = $('#s-btns');
  extra.innerHTML = ''; btns.innerHTML = '';

  if (S.step === 1) {
    title.textContent = 'Collect the inputs';
    text.textContent = c.inputs;
    btns.append(button(S.busy ? 'Planning…' : 'Let Peryqo plan', 'primary', plan, S.busy));
  } else if (S.step === 2) {
    title.textContent = 'Three options, ranked';
    text.textContent = `Peryqo built three complete plans for "${c.boardTitle}" and ranked them by fit. Option A is recommended. Each option has also been checked against ${c.other.title}.`;
    extra.append(optionList());
    btns.append(button('Compare the options', 'primary', () => select(0), S.busy));
  } else if (S.step === 3) {
    const o = c.options[i], L = 'ABC'[i];
    title.textContent = 'Compare and decide';
    text.textContent = S.declinedRound
      ? 'You declined every option, so Peryqo put them back for another look. Pick the one you can live with, or adjust the inputs.'
      : 'Pick an option to inspect it. Red lines link each clash to the schedule it collides with.';
    extra.append(optionList());
    if (o.clashes.length) extra.append(box('bad', `Option ${L} clashes with ${c.other.title}`, o.clashes.map((x) => x.text)));
    else extra.append(box('ok', `Option ${L} has no clashes`, `Checked against ${c.other.title}. ${o.why}`));
    if (S.confirm) {
      extra.append(box('warn', 'Approve anyway?', `Option ${L} has ${o.clashes.length} clash${o.clashes.length > 1 ? 'es' : ''}. If you approve it, Peryqo flags them and notifies the people affected.`));
      btns.append(button(`Approve anyway`, 'approve', () => approve(i)), button('Go back', 'ghost', () => { S.confirm = false; render(); }));
    } else {
      btns.append(button(`Approve option ${L}`, 'approve', () => approve(i), S.busy), button('Decline', 'decline', () => decline(i), S.busy));
      const others = [0, 1, 2].filter((j) => j !== i && S.status[j] === 'open');
      if (others.length) btns.append(button(`Choose option ${'ABC'[others[0]]} instead`, 'ghost', () => select(others[0]), S.busy));
    }
  } else if (S.step === 4) {
    const L = 'ABC'[S.approved], n = c.options[S.approved].clashes.length;
    title.textContent = `Option ${L} approved`;
    text.textContent = c.publish;
    if (n) extra.append(box('warn', `${n} clash${n > 1 ? 'es' : ''} flagged`, 'You approved with known clashes. Peryqo has notified the people affected so they can sort them out.'));
    else extra.append(box('ok', 'Live and conflict-free', 'Nothing went out until you said yes.'));
    extra.append(box('info', 'Then real life happens', 'Plans change. See how Peryqo handles it, and how you keep the final say.'));
    btns.append(button(c.disruption.button, 'primary', disrupt));
  } else if (S.step === 5) {
    const d = c.disruption, fix = d.fixes[S.fixIdx];
    title.textContent = S.done ? 'Back on track' : 'Something changed';
    text.textContent = d.text;
    if (S.done) {
      extra.append(box('ok', 'Fix approved and shared', `${fix.text} Everyone affected has been updated.`));
      const keys = Object.keys(CASES), next = keys[(keys.indexOf(S.key) + 1) % keys.length];
      btns.append(button(`Next: ${CASES[next].tab}`, 'primary', () => startCase(next)), button('Start over', 'ghost', () => startCase(S.key)));
    } else {
      if (S.wrapped) extra.append(box('warn', 'No better option without new clashes', 'Peryqo is showing its first suggestion again.'));
      extra.append(box('info', `Peryqo suggests (${S.fixIdx + 1} of ${d.fixes.length})`, fix.text));
      btns.append(button('Approve fix', 'approve', approveFix, S.busy || !W.ghost), button('Decline, show another', 'decline', declineFix, S.busy || !W.ghost));
    }
  }
}

// ---------------------------------------------------------------- picking boards
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
let down = null;
renderer.domElement.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6 || !W) return;
  if (S.step < 2 || S.step > 3) return;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(W.boards.map((b) => b.group), true)[0];
  if (!hit) return;
  let o = hit.object; while (o && !W.boards.some((b) => b.group === o)) o = o.parent;
  const idx = W.boards.findIndex((b) => b.group === o);
  if (idx >= 0) select(idx);
});

// ---------------------------------------------------------------- links + QR
{
  const onPages = location.hostname.endsWith('github.io');
  const here = location.origin + location.pathname;
  const world = $('#link-world');
  world.href = onPages ? here.replace(/journey\.html$/, '') : LINKS.world;
  const url = onPages || !LINKS.journey ? here : LINKS.journey;
  const modal = $('#qr-modal');
  const qr = window.qrcode(0, 'M'); qr.addData(url); qr.make();
  $('#qr-code').innerHTML = qr.createSvgTag({ cellSize: 6, margin: 2, scalable: true });
  $('#qr-url').textContent = url.replace(/^https?:\/\//, '');
  $('#btn-qr').addEventListener('click', () => { modal.hidden = false; $('#qr-close').focus(); });
  $('#qr-close').addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape') modal.hidden = true; });
  $('#qr-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(url); $('#qr-copy').textContent = 'Copied'; } catch (_) { $('#qr-copy').textContent = 'Copy failed'; }
    setTimeout(() => { $('#qr-copy').textContent = 'Copy link'; }, 1600);
  });
}

// ---------------------------------------------------------------- loop
const clock = new THREE.Clock();
function loop() {
  const t = clock.getElapsedTime();
  runTweens();
  if (W) {
    W.halo.rotation.z += reduceMotion ? 0 : 0.01;
    if (W.ghost && !S.busy) W.ghost.g.m.position.y = W.ghost.bob.y + Math.sin(t * 2.4) * 0.06;
  }
  controls.update();
  renderer.render(scene, camera);
  labelRenderer.render(scene, camera);
  requestAnimationFrame(loop);
}
const start = Object.keys(CASES).includes(location.hash.slice(1)) ? location.hash.slice(1) : 'hospital';
startCase(start);
loop();
