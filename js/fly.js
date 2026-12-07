/* EVO Gear Engineering · volo in drone attraverso il "Settore 7" (base immaginaria)
   v3 · architettura solida con texture procedurali ad alta risoluzione, luci reali,
   riflessi ambientali, ologrammi, MSAA e rendering adattivo fino a 3840×2160. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const sec = document.getElementById('ingresso');
const stage = sec.querySelector('.fly-stage');
const canvas = document.getElementById('fly');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = innerWidth < 820 || !matchMedia('(pointer: fine)').matches;

let renderer;
try {
  if (reduce) throw 0;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
} catch (e) { sec.classList.add('off'); throw new Error('volo disattivato'); }

sec.classList.add('on', 'init');
requestAnimationFrame(() => requestAnimationFrame(() => sec.classList.remove('init')));

/* ---------- qualità: fino a 4K (8,3 megapixel) ---------- */
const MAX_PIX = mobile ? 3.2e6 : 8.3e6;
const DPR_MAX = Math.min(devicePixelRatio || 1, mobile ? 2 : 2);
let DPR = DPR_MAX;
const TS = mobile ? 1024 : 2048;            // lato delle texture procedurali
const ANISO = renderer.capabilities.getMaxAnisotropy();
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.setClearColor(0x020306, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x03060c, 0.026);
const camera = new THREE.PerspectiveCamera(60, 1, 0.05, 320);
scene.add(camera);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;

const C = { cy: 0x00e5ff, bl: 0x1e6bff, rd: 0xff2d3d, or: 0xff7a1a, gr: 0x3dffb4, wh: 0xf2f6fc, vi: 0x7a5cff };
const add = o => (scene.add(o), o);
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const lmat = (c, o = 1) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
const glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, toneMapped: false });
const lineSeg = (arr, c, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(g, lmat(c, o)); };
const loop = (pts, c, o) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lmat(c, o));
const circle = (r, y, n = 96) => Array.from({ length: n }, (_, k) => new THREE.Vector3(Math.cos(k / n * Math.PI * 2) * r, y, Math.sin(k / n * Math.PI * 2) * r));
const boxEdges = (out, x, y, z, w, h, d) => {
  const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2];
  for (const a of Y) for (const b of Z) out.push(X[0], a, b, X[1], a, b);
  for (const a of X) for (const b of Z) out.push(a, Y[0], b, a, Y[1], b);
  for (const a of X) for (const b of Y) out.push(a, b, Z[0], a, b, Z[1]);
};

/* =====================================================================
   TEXTURE PROCEDURALI AD ALTA RISOLUZIONE
   ===================================================================== */
function canvasTex(w, h, draw, { srgb = true, rx = 1, ry = 1 } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = ANISO;
  return t;
}
const MONO = '"JetBrains Mono", ui-monospace, monospace';
function grime(g, w, h, n, a) { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${Math.random() * a})`; g.fillRect(Math.random() * w, Math.random() * h, R(1, 3), R(1, 3)); } }
function scratches(g, w, h, n) { g.lineWidth = 1; for (let i = 0; i < n; i++) { const x = Math.random() * w, y = Math.random() * h, a = R(0, Math.PI), l = R(10, 80); g.strokeStyle = `rgba(200,220,255,${R(.02, .07)})`; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } }
function bevel(g, x, y, w, h, d = 3) {
  g.fillStyle = 'rgba(255,255,255,.07)'; g.fillRect(x, y, w, d); g.fillRect(x, y, d, h);
  g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x, y + h - d, w, d); g.fillRect(x + w - d, y, d, h);
}
function rivet(g, x, y, r) {
  const gr = g.createRadialGradient(x - r * .3, y - r * .3, 0, x, y, r);
  gr.addColorStop(0, '#5b6b80'); gr.addColorStop(.6, '#1c2532'); gr.addColorStop(1, '#05080c');
  g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
}
const LABELS = ['SEC-7 · A12', 'EVO//07', 'LIV. Ω', 'ZONA B-4', 'CTRL 0x3F', 'NODO 19', 'AIR-GAP', 'PERIMETRO', 'R-221', 'CLASSE IV'];

/* pannelli metallici delle pareti */
const panelTex = canvasTex(TS, TS, (g, S) => {
  const bg = g.createLinearGradient(0, 0, S, S); bg.addColorStop(0, '#111823'); bg.addColorStop(1, '#0b1119');
  g.fillStyle = bg; g.fillRect(0, 0, S, S);
  const N = 4, P = S / N, u = S / 512;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = i * P, y = j * P, l = R(14, 24);
    g.fillStyle = `rgb(${l},${l + 6},${l + 14})`; g.fillRect(x + 4 * u, y + 4 * u, P - 8 * u, P - 8 * u);
    bevel(g, x + 4 * u, y + 4 * u, P - 8 * u, P - 8 * u, 3 * u);
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2 * u; g.strokeRect(x + 2 * u, y + 2 * u, P - 4 * u, P - 4 * u);
    g.strokeStyle = 'rgba(150,180,220,.08)'; g.lineWidth = u; g.strokeRect(x + 18 * u, y + 18 * u, P - 36 * u, P - 36 * u);
    for (const [a, b] of [[12, 12], [P / u - 12, 12], [12, P / u - 12], [P / u - 12, P / u - 12]]) rivet(g, x + a * u, y + b * u, 3.2 * u);
    const r = Math.random();
    if (r < .3) { // feritoie di ventilazione
      for (let k = 0; k < 9; k++) { g.fillStyle = '#04070b'; g.fillRect(x + 30 * u, y + (34 + k * 9) * u, P - 60 * u, 4.5 * u); g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(x + 30 * u, y + (38.5 + k * 9) * u, P - 60 * u, u); }
    } else if (r < .5) { // targhetta
      g.fillStyle = '#0a0f16'; g.fillRect(x + 26 * u, y + 30 * u, 70 * u, 18 * u); bevel(g, x + 26 * u, y + 30 * u, 70 * u, 18 * u, u);
      g.fillStyle = 'rgba(160,190,230,.65)'; g.font = `600 ${8 * u}px ${MONO}`; g.fillText(pick(LABELS), x + 31 * u, y + 42 * u);
    } else if (r < .62) { // bande di pericolo
      g.save(); g.beginPath(); g.rect(x + 20 * u, y + P - 40 * u, P - 40 * u, 12 * u); g.clip();
      for (let k = -2; k < 20; k++) { g.fillStyle = k % 2 ? '#c4560f' : '#0b0f15'; g.beginPath(); g.moveTo(x + 20 * u + k * 10 * u, y + P - 40 * u); g.lineTo(x + 30 * u + k * 10 * u, y + P - 40 * u); g.lineTo(x + 20 * u + k * 10 * u, y + P - 28 * u); g.lineTo(x + 10 * u + k * 10 * u, y + P - 28 * u); g.fill(); }
      g.restore();
    } else if (r < .75) { // griglia esagonale
      g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 1.5 * u;
      for (let a = 0; a < 7; a++) for (let b = 0; b < 6; b++) { const cx = x + (30 + a * 11 + (b % 2) * 5.5) * u, cy = y + (32 + b * 9.5) * u; g.beginPath(); for (let k = 0; k < 6; k++) { const an = k * Math.PI / 3; g.lineTo(cx + Math.cos(an) * 5 * u, cy + Math.sin(an) * 5 * u); } g.closePath(); g.stroke(); }
    }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x + P - 30 * u, y + 20 * u, 8 * u, 8 * u);
  }
  scratches(g, S, S, 260); grime(g, S, S, 9000, .08);
});

/* pavimento tecnico a piastrelle */
const floorTex = canvasTex(TS, TS, (g, S) => {
  g.fillStyle = '#080c12'; g.fillRect(0, 0, S, S);
  const N = 4, P = S / N, u = S / 512;
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const x = i * P, y = j * P, l = R(12, 18);
    g.fillStyle = `rgb(${l},${l + 4},${l + 10})`; g.fillRect(x + 3 * u, y + 3 * u, P - 6 * u, P - 6 * u); bevel(g, x + 3 * u, y + 3 * u, P - 6 * u, P - 6 * u, 2 * u);
    if ((i + j) % 3 === 0) { g.fillStyle = '#030508'; for (let a = 0; a < 14; a++) for (let b = 0; b < 14; b++) { g.beginPath(); g.arc(x + (14 + a * 7.6) * u, y + (14 + b * 7.6) * u, 1.8 * u, 0, 7); g.fill(); } }
    else if ((i * 7 + j) % 5 === 0) { g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2 * u; for (let k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x + 10 * u, y + k * P / 6); g.lineTo(x + P - 10 * u, y + k * P / 6); g.stroke(); } }
    rivet(g, x + 8 * u, y + 8 * u, 2.2 * u); rivet(g, x + P - 8 * u, y + P - 8 * u, 2.2 * u);
    if (Math.random() < .25) { g.fillStyle = 'rgba(140,170,210,.35)'; g.font = `500 ${7 * u}px ${MONO}`; g.fillText(`${String.fromCharCode(65 + i)}-${j + 1}${(Math.random() * 9 | 0)}`, x + 14 * u, y + P - 12 * u); }
  }
  scratches(g, S, S, 420); grime(g, S, S, 12000, .09);
}, { rx: 1, ry: 1 });

/* frontale dei server rack (colore + emissione dei LED) */
const RW = mobile ? 512 : 1024, RH = RW * 2;
const rackLed = [];
const rackTex = canvasTex(RW, RH, (g, w, h) => {
  g.fillStyle = '#07090d'; g.fillRect(0, 0, w, h);
  const u = w / 256, U = h / 46; let y = U;
  while (y < h - U * 2) {
    const n = pick([1, 1, 2, 2, 2, 4]), hh = n * U - 2 * u, ty = Math.random();
    g.fillStyle = ty < .5 ? '#11161e' : '#0d1219'; g.fillRect(14 * u, y, w - 28 * u, hh); bevel(g, 14 * u, y, w - 28 * u, hh, u);
    if (ty < .45) { for (let k = 0; k < (n > 1 ? 8 : 4); k++) { const bx = 24 * u + k * 22 * u; g.fillStyle = '#05080b'; g.fillRect(bx, y + 3 * u, 18 * u, hh - 6 * u); g.fillStyle = '#1a2230'; g.fillRect(bx + 2 * u, y + 5 * u, 14 * u, 2 * u); rackLed.push([bx + 14 * u, y + hh - 6 * u, pick(['#3dffb4', '#3dffb4', '#00e5ff', '#ff7a1a'])]); } }
    else { for (let k = 0; k < hh / (3 * u) - 2; k++) { g.fillStyle = '#04060a'; g.fillRect(30 * u, y + (4 + k * 3) * u, 150 * u, 1.6 * u); } }
    g.fillStyle = '#273244'; g.fillRect(18 * u, y + 2 * u, 4 * u, hh - 4 * u); g.fillRect(w - 22 * u, y + 2 * u, 4 * u, hh - 4 * u);
    for (let k = 0; k < 3; k++) rackLed.push([w - 40 * u - k * 7 * u, y + 5 * u, pick(['#3dffb4', '#00e5ff', '#00e5ff', '#ff2d3d', '#ff7a1a'])]);
    g.fillStyle = 'rgba(150,180,220,.4)'; g.font = `${5 * u}px ${MONO}`; g.fillText(`U${String((y / U | 0) + 1).padStart(2, '0')}`, w - 70 * u, y + hh - 3 * u);
    y += n * U;
  }
  g.strokeStyle = '#2a3546'; g.lineWidth = 3 * u; g.strokeRect(6 * u, 6 * u, w - 12 * u, h - 12 * u);
  grime(g, w, h, 3000, .08);
});
const rackEmi = canvasTex(RW, RH, (g, w, h) => {
  g.fillStyle = '#000'; g.fillRect(0, 0, w, h); const u = w / 256;
  for (const [x, y, c] of rackLed) { g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 6 * u; g.fillRect(x, y, 3 * u, 2 * u); }
});

/* porta blindata incisa */
const doorTex = canvasTex(TS, TS, (g, S) => {
  const c = S / 2, u = S / 1024;
  const bg = g.createRadialGradient(c * .8, c * .7, 0, c, c, c); bg.addColorStop(0, '#26303d'); bg.addColorStop(1, '#0b1017'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
  for (const [r, w, col] of [[500, 10, '#05080c'], [470, 3, '#3a4657'], [400, 18, '#0a0e14'], [300, 4, '#3a4657'], [210, 26, '#070a0f'], [120, 6, '#4a5668']]) { g.strokeStyle = col; g.lineWidth = w * u; g.beginPath(); g.arc(c, c, r * u, 0, 7); g.stroke(); }
  for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 5 * u; g.beginPath(); g.moveTo(c + Math.cos(a) * 220 * u, c + Math.sin(a) * 220 * u); g.lineTo(c + Math.cos(a) * 395 * u, c + Math.sin(a) * 395 * u); g.stroke(); }
  for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2; rivet(g, c + Math.cos(a) * 435 * u, c + Math.sin(a) * 435 * u, 11 * u); }
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .2; g.fillStyle = '#c4560f'; g.save(); g.translate(c + Math.cos(a) * 345 * u, c + Math.sin(a) * 345 * u); g.rotate(a); g.fillRect(-30 * u, -6 * u, 60 * u, 12 * u); g.restore(); }
  g.fillStyle = 'rgba(170,200,235,.7)'; g.font = `700 ${34 * u}px ${MONO}`; g.textAlign = 'center'; g.fillText('SETTORE 7', c, c - 150 * u); g.font = `500 ${18 * u}px ${MONO}`; g.fillText('PORTA BLINDATA · CLASSE Ω', c, c + 170 * u);
  scratches(g, S, S, 300); grime(g, S, S, 9000, .1);
});
const doorEmi = canvasTex(TS, TS, (g, S) => {
  const c = S / 2, u = S / 1024; g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#00e5ff'; g.shadowColor = '#00e5ff'; g.shadowBlur = 14 * u;
  for (const r of [470, 300]) { g.lineWidth = 3 * u; g.beginPath(); g.arc(c, c, r * u, 0, 7); g.stroke(); }
  g.strokeStyle = '#ff7a1a'; g.shadowColor = '#ff7a1a'; g.lineWidth = 5 * u; g.beginPath(); g.arc(c, c, 120 * u, 0, 7); g.stroke();
  g.fillStyle = '#00e5ff'; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2; g.fillRect(c + Math.cos(a) * 485 * u - 2 * u, c + Math.sin(a) * 485 * u - 2 * u, 4 * u, 4 * u); }
}, { srgb: true });

/* piano del tavolo olografico */
const tableTex = canvasTex(TS, TS, (g, S) => {
  const c = S / 2, u = S / 1024; g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#00e5ff'; g.fillStyle = '#00e5ff'; g.shadowColor = '#00e5ff'; g.shadowBlur = 6 * u;
  for (const [r, w, a] of [[500, 3, .9], [470, 1, .5], [380, 2, .7], [250, 1.5, .5], [120, 2, .8]]) { g.globalAlpha = a; g.lineWidth = w * u; g.beginPath(); g.arc(c, c, r * u, 0, 7); g.stroke(); }
  for (let k = 0; k < 180; k++) { const a = k / 180 * Math.PI * 2, l = k % 15 ? 10 : 28; g.globalAlpha = k % 15 ? .5 : 1; g.lineWidth = 1.5 * u; g.beginPath(); g.moveTo(c + Math.cos(a) * 470 * u, c + Math.sin(a) * 470 * u); g.lineTo(c + Math.cos(a) * (470 - l) * u, c + Math.sin(a) * (470 - l) * u); g.stroke(); }
  g.globalAlpha = .55; for (let i = 0; i < 2600; i++) { const a = i * 2.399963, r = Math.sqrt(i / 2600) * 360 * u; const x = c + Math.cos(a) * r, y = c + Math.sin(a) * r; if (Math.sin(x * .013) * Math.cos(y * .011) + Math.sin((x + y) * .006) > .25) g.fillRect(x, y, 2.2 * u, 2.2 * u); }
  g.globalAlpha = 1; g.strokeStyle = '#ff2d3d'; g.shadowColor = '#ff2d3d'; g.lineWidth = 2 * u;
  for (let k = 0; k < 5; k++) { const a = k * 1.3, r = (120 + k * 50) * u; g.strokeRect(c + Math.cos(a) * r - 10 * u, c + Math.sin(a) * r - 10 * u, 20 * u, 20 * u); }
  g.font = `600 ${16 * u}px ${MONO}`; g.textAlign = 'center'; g.fillStyle = '#00e5ff';
  ['NORD', 'EST', 'SUD', 'OVEST'].forEach((t, k) => { const a = k * Math.PI / 2 - Math.PI / 2; g.fillText(t, c + Math.cos(a) * 425 * u, c + Math.sin(a) * 425 * u + 6 * u); });
}, { srgb: true });

/* gradiente verticale per i fasci di luce volumetrici */
const shaftTex = canvasTex(4, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(.25, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const dotTex = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
const pmat = (size, opts = {}) => new THREE.PointsMaterial({ size, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, toneMapped: false, ...opts });

/* materiali fisici */
const tex = (t, rx, ry) => { const c = t.clone(); c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
const wallMat = (rx = 1, ry = 1, tint = 0xb8c8de) => new THREE.MeshStandardMaterial({ map: tex(panelTex, rx, ry), color: tint, metalness: .72, roughness: .46, envMapIntensity: .55, side: THREE.DoubleSide });
const floorMat = (rx, ry) => new THREE.MeshStandardMaterial({ map: tex(floorTex, rx, ry), color: 0xaab8cc, metalness: .6, roughness: .3, envMapIntensity: .8 });
const metal = new THREE.MeshStandardMaterial({ color: 0x1b2430, metalness: .85, roughness: .35, envMapIntensity: .7 });
const darkMetal = new THREE.MeshStandardMaterial({ color: 0x0b1017, metalness: .8, roughness: .45, envMapIntensity: .5 });
const glass = new THREE.MeshStandardMaterial({ color: 0x9fd8ff, metalness: .1, roughness: .05, transparent: true, opacity: .12, envMapIntensity: 1.4, side: THREE.DoubleSide, depthWrite: false });
const plane = (w, h, mat) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
function shaft(x, y, z, r, h, c, o = .16) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r * .25, r, h, 32, 1, true), new THREE.MeshBasicMaterial({ color: c, map: shaftTex, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
  m.position.set(x, y - h / 2, z); return add(m);
}
function lightStrip(x, y, z, w, d, c = 0xd8f4ff) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, .05, d), glow(c)); m.position.set(x, y, z); return add(m); }

/* =====================================================================
   SCHERMI OLOGRAFICI (pool di texture animate ad alta risoluzione)
   ===================================================================== */
const SW = mobile ? 512 : 1024, SH = SW * 9 / 16, SK = SW / 512;
const KINDS = ['dna', 'graph', 'map', 'code', 'radar', 'bars', 'id', 'net', 'terrain'];
const CODE = ['> handshake 0x7F3A ... OK', '> decrypt --aes256 payload', '> trace route: 12 hop', '> anomaly score 0.031', '> eva.infer(batch=512)', '> key rotation: kyber-1024', '> perimetro integro', '> sigint feed: attivo', '> match pattern #4471', '> canale cifrato stabilito', '> hash verify sha3-512 OK', '> sandbox-03: isolata'];
const TITLES = ['SIGINT // FLUSSO', 'THREAT MAP', 'EVA-CORE', 'PERIMETRO', 'TRAFFICO RETE', 'ACCESSO', 'RETE NEURALE', 'TARGET LOCK', 'OSINT FEED', 'TELEMETRIA', 'TOPOGRAFIA', 'ANALISI'];
const pool = [];
function makeScreen(kind, col) {
  const c = document.createElement('canvas'); c.width = SW; c.height = SH;
  const s = { g: c.getContext('2d'), tex: new THREE.CanvasTexture(c), kind, col, seed: Math.random() * 10 | 0, title: pick(TITLES), pts: Array.from({ length: 26 }, () => [R(30, 330), R(60, 260)]) };
  s.tex.colorSpace = THREE.SRGBColorSpace; s.tex.anisotropy = ANISO; drawScreen(s, 0); pool.push(s); return s;
}
function drawScreen(s, t) {
  const g = s.g, col = s.col; g.setTransform(SK, 0, 0, SK, 0, 0);
  const W = 512, H = 288;
  g.fillStyle = '#020610'; g.fillRect(0, 0, W, H);
  g.strokeStyle = col; g.globalAlpha = .1; g.lineWidth = .5;
  for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.globalAlpha = .9; g.lineWidth = 1.5; g.strokeRect(3, 3, W - 6, H - 6);
  g.globalAlpha = .15; g.fillStyle = col; g.fillRect(3, 3, W - 6, 26);
  g.globalAlpha = 1; g.fillStyle = col; g.font = `600 13px ${MONO}`; g.fillText(s.title, 12, 21);
  g.textAlign = 'right'; g.fillStyle = '#ff2d3d'; g.fillText('● REC ' + String((t * 10 | 0) % 100000).padStart(5, '0'), W - 12, 21); g.textAlign = 'left';
  // colonna laterale con micro-dati
  g.globalAlpha = .8; g.font = `9px ${MONO}`; g.fillStyle = col;
  for (let i = 0; i < 9; i++) g.fillText(`${(Math.sin(i * 3.1 + t + s.seed) * 99 | 0).toString().padStart(3, '0')}.${(i * 37 + (t * 7 | 0)) % 100}`, W - 62, 48 + i * 15);
  g.globalAlpha = .3; g.fillRect(W - 70, 36, 1, 140);
  g.globalAlpha = 1; g.lineWidth = 1.6; g.strokeStyle = col; g.fillStyle = col;
  const k = s.kind, X0 = 14, X1 = W - 82;
  if (k === 'graph') {
    for (let l = 0; l < 3; l++) { g.globalAlpha = 1 - l * .28; g.beginPath(); for (let x = 0; x <= X1 - X0; x += 4) { const y = 150 + Math.sin(x * .03 + t * (1 + l) + s.seed) * 42 * (1 - l * .25) + Math.sin(x * .13 + t * 3) * 8; x ? g.lineTo(X0 + x, y) : g.moveTo(X0, y); } g.stroke(); }
    g.globalAlpha = .12; g.beginPath(); g.moveTo(X0, 250); for (let x = 0; x <= X1 - X0; x += 4) g.lineTo(X0 + x, 150 + Math.sin(x * .03 + t + s.seed) * 42); g.lineTo(X1, 250); g.fill();
  } else if (k === 'bars') {
    for (let i = 0; i < 30; i++) { const h = 20 + Math.abs(Math.sin(i * .7 + t * 2 + s.seed)) * 170; g.globalAlpha = .35 + (i % 4) * .18; g.fillRect(X0 + 4 + i * 13.5, 250 - h, 9, h); }
  } else if (k === 'map') {
    g.globalAlpha = .55; for (let i = 0; i < 700; i++) { const x = X0 + (i * 53.3) % (X1 - X0), y = 40 + (i * 29.7) % 210; if (Math.sin(x * .03 + s.seed) * Math.cos(y * .045) + Math.sin((x - y) * .02) > .35) g.fillRect(x, y, 1.6, 1.6); }
    g.globalAlpha = 1; g.strokeStyle = '#ff2d3d'; const px = 200 + Math.cos(t + s.seed) * 120, py = 150 + Math.sin(t * .7) * 60;
    g.strokeRect(px - 10, py - 10, 20, 20); g.globalAlpha = .45; g.beginPath(); g.moveTo(px, 34); g.lineTo(px, H - 8); g.moveTo(8, py); g.lineTo(X1, py); g.stroke();
    g.globalAlpha = 1; g.fillStyle = '#ff2d3d'; g.font = `9px ${MONO}`; g.fillText(`LAT ${(41.9 + Math.sin(t) * .02).toFixed(4)} LON ${(12.49 + Math.cos(t) * .02).toFixed(4)}`, px + 14, py - 12);
  } else if (k === 'code') {
    g.font = `11px ${MONO}`; const off = (t * 2 | 0);
    for (let i = 0; i < 16; i++) { g.globalAlpha = .3 + (i / 16) * .7; g.fillStyle = i === 15 ? '#3dffb4' : col; g.fillText(CODE[(i + off + s.seed) % CODE.length], X0, 48 + i * 14); }
  } else if (k === 'radar') {
    const cx = 200, cy = 155, r = 105; g.globalAlpha = .5; for (let i = 1; i <= 4; i++) { g.beginPath(); g.arc(cx, cy, r * i / 4, 0, 7); g.stroke(); }
    g.beginPath(); g.moveTo(cx - r, cy); g.lineTo(cx + r, cy); g.moveTo(cx, cy - r); g.lineTo(cx, cy + r); g.stroke();
    const a = t * 2 + s.seed; g.globalAlpha = .25; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r, a - .6, a); g.fill(); g.globalAlpha = 1; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke();
    g.fillStyle = '#ff2d3d'; for (let i = 0; i < 6; i++) { const b = i * 1.1 + s.seed; g.globalAlpha = .25 + .75 * Math.max(0, Math.cos(a - b)); g.fillRect(cx + Math.cos(b) * r * (.25 + i * .12) - 3, cy + Math.sin(b) * r * (.25 + i * .12) - 3, 6, 6); }
  } else if (k === 'id') {
    g.globalAlpha = .9; g.strokeRect(20, 44, 120, 160); g.beginPath(); g.arc(80, 105, 30, 0, 7); g.stroke(); g.beginPath(); g.arc(80, 200, 56, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.globalAlpha = .35; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(24, 50 + i * 13 + (t * 30 % 13)); g.lineTo(136, 50 + i * 13 + (t * 30 % 13)); g.stroke(); }
    g.globalAlpha = 1; g.font = `11px ${MONO}`; ['SOGGETTO: ████████', 'LIVELLO: OMEGA', 'ACCESSO: CONSENTITO', 'BIOMETRIA: 99.7%', 'IRIDE: OK · VOCE: OK'].forEach((l, i) => { g.fillStyle = i === 2 ? '#3dffb4' : col; g.fillText(l, 158, 70 + i * 26); });
    g.fillStyle = col; g.globalAlpha = .4; g.fillRect(158, 210, 260 * ((t * .3 + s.seed) % 1), 6);
  } else if (k === 'net') {
    const P = s.pts; g.globalAlpha = .3; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 85) { g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[j][0], P[j][1]); g.stroke(); }
    g.globalAlpha = 1; P.forEach((p, i) => { g.fillStyle = (i + (t * 3 | 0)) % 7 ? col : '#ff7a1a'; g.fillRect(p[0] - 2.5, p[1] - 2.5, 5, 5); });
  } else if (k === 'dna') {
    const L = 'ACGT', BC = { A: '#00e5ff', C: '#ff2d3d', G: '#3dffb4', T: '#ff7a1a' }, cols = 30, off = (t * 5 | 0);
    const hs = n => { const v = Math.sin(n * 12.9898 + s.seed * 7.1) * 43758.5453; return v - Math.floor(v); };
    const cur = (t * 9 | 0) % cols;
    g.globalAlpha = .14; g.fillStyle = col; g.fillRect(X0 + cur * 13.6 - 2, 40, 13, 196);
    for (let r = 0; r < 6; r++) {
      const y = 58 + r * 31, blk = r >> 1, ref = r & 1;
      g.globalAlpha = .55; g.fillStyle = col; g.font = `9px ${MONO}`; g.fillText(ref ? 'RIF' : 'SOG', X0, y - 13);
      g.font = `bold 12px ${MONO}`;
      for (let i = 0; i < cols; i++) {
        const n = i + off + blk * 997; let b = L[Math.floor(hs(n) * 4)]; let mm = false;
        if (ref && hs(n + .37) > .92) { b = L[(L.indexOf(b) + 1 + Math.floor(hs(n + .71) * 3)) % 4]; mm = true; }
        g.globalAlpha = i === cur ? 1 : .82; g.fillStyle = mm ? '#ff2d3d' : BC[b]; g.fillText(b, X0 + i * 13.6, y);
        if (mm) { g.globalAlpha = .8; g.fillRect(X0 + i * 13.6, y + 3, 9, 1.5); }
      }
    }
    g.globalAlpha = 1; g.fillStyle = '#3dffb4'; g.font = `10px ${MONO}`; g.fillText(`ALLINEAMENTO ${(99.1 + Math.sin(t) * .5).toFixed(2)}% · VARIANTI ${3 + (t * .5 | 0) % 4}`, X0, 258);
  } else if (k === 'terrain') {
    for (let l = 0; l < 14; l++) { g.globalAlpha = .2 + l / 20; g.beginPath(); for (let x = 0; x <= X1 - X0; x += 4) { const y = 60 + l * 14 + Math.sin(x * .02 + l * .5 + s.seed) * 12 + Math.sin(x * .05 - l + t * .5) * 6; x ? g.lineTo(X0 + x, y) : g.moveTo(X0, y); } g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = '#ff7a1a'; const tx = X0 + ((t * 30) % (X1 - X0)); g.fillRect(tx - 3, 140, 6, 6);
  }
  g.globalAlpha = .7; g.fillStyle = col; g.font = `9px ${MONO}`; g.fillText(`NODO ${String(s.seed).padStart(2, '0')} · CANALE CIFRATO · LAT 12ms`, 12, H - 10);
  g.globalAlpha = 1; s.tex.needsUpdate = true;
}
const POOL_N = mobile ? 8 : 14;
for (let i = 0; i < POOL_N; i++) makeScreen(KINDS[i % KINDS.length], i % 5 === 4 ? '#ff7a1a' : '#00e5ff');
let poolI = 0;
function screen(w, h, kind) {
  let s = kind ? pool.find(p => p.kind === kind) : null; if (!s) s = pool[poolI++ % pool.length];
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, opacity: .95, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, h * 1.08, .06), darkMetal); frame.position.z = -.05; m.add(frame);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w * 1.05, h * 1.08)), lmat(C.cy, .55)));
  return m;
}

/* =====================================================================
   AMBIENTI
   ===================================================================== */
// pavimento generale + griglia olografica
{ const f = plane(60, 240, floorMat(15, 60)); f.rotation.x = -Math.PI / 2; f.position.set(0, 0, -95); add(f); }
const grid = new THREE.GridHelper(240, 120, 0x1e6bff, 0x0d2244); grid.position.set(0, .015, -95); grid.material.transparent = true; grid.material.opacity = .22; grid.material.depthWrite = false; add(grid);

/* ---------- 1 · HANGAR DI ACCESSO ---------- */
const DOOR_Y = 2.25;
{
  const shape = new THREE.Shape(); shape.moveTo(-18, 0); shape.lineTo(18, 0); shape.lineTo(18, 11); shape.lineTo(-18, 11); shape.lineTo(-18, 0);
  const hole = new THREE.Path(); hole.absarc(0, DOOR_Y, 3.3, 0, Math.PI * 2, true); shape.holes.push(hole);
  add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 96), wallMat(.25, .25)));
  // anello della porta in rilievo
  const collar = new THREE.Mesh(new THREE.TorusGeometry(3.5, .28, 24, 128), metal); collar.position.set(0, DOOR_Y, .1); add(collar);
  const collar2 = new THREE.Mesh(new THREE.TorusGeometry(4.15, .1, 12, 128), darkMetal); collar2.position.set(0, DOOR_Y, .08); add(collar2);
  const ring = (r, c, o) => add(loop(circle(r, 0, 160).map(v => new THREE.Vector3(v.x, v.z + DOOR_Y, .4)), c, o));
  ring(3.22, C.cy, 1); ring(3.8, C.bl, .5); ring(4.5, C.cy, .25);
  const ticks = []; for (let k = 0; k < 96; k++) { const a = k / 96 * Math.PI * 2, r1 = 4.3, r2 = k % 8 ? 4.45 : 4.75; ticks.push(Math.cos(a) * r1, DOOR_Y + Math.sin(a) * r1, .2, Math.cos(a) * r2, DOOR_Y + Math.sin(a) * r2, .2); }
  add(lineSeg(ticks, C.cy, .7));
  // pilastri, travi, pareti laterali e soffitto dell'hangar
  for (const x of [-16, -10, 10, 16]) { const p = new THREE.Mesh(new THREE.BoxGeometry(1, 11, 1), metal); p.position.set(x, 5.5, 2); add(p); lightStrip(x, 5.5, 2.52, .12, .02, C.cy).scale.set(1, 1, 1); const s = new THREE.Mesh(new THREE.BoxGeometry(.06, 9, .06), glow(C.cy)); s.position.set(x + .53, 5.5, 2.53); add(s); }
  for (const z of [4, 9, 14]) { const b = new THREE.Mesh(new THREE.BoxGeometry(36, .6, .6), darkMetal); b.position.set(0, 10.6, z); add(b); lightStrip(0, 10.28, z, 24, .14); }
  for (const s of [-1, 1]) { const w = plane(20, 11, wallMat(5, 2.75)); w.rotation.y = s * -Math.PI / 2; w.position.set(s * 18, 5.5, 9); add(w); }
  { const c = plane(36, 20, wallMat(9, 5, 0x8090a8)); c.rotation.x = Math.PI / 2; c.position.set(0, 11, 9); add(c); }
  shaft(0, 10.3, 9, 3.2, 10, C.cy, .1); shaft(-8, 10.3, 5, 2.4, 10, C.rd, .1); shaft(8, 10.3, 5, 2.4, 10, C.rd, .1);
  for (const s of [-1, 1]) { const a = screen(4.4, 2.5, s < 0 ? 'dna' : 'id'); a.position.set(s * 8.4, 5.9, .25); add(a); const b = screen(4.4, 2.5, s < 0 ? 'code' : 'radar'); b.position.set(s * 8.4, 2.9, .25); add(b); }
  // insegna
  const sc = canvasTex(2048, 256, (g) => { g.fillStyle = '#ff2d3d'; g.shadowColor = '#ff2d3d'; g.shadowBlur = 18; g.font = `700 88px ${MONO}`; g.textAlign = 'center'; g.fillText('SETTORE 7  ·  ACCESSO RISERVATO', 1024, 120); g.shadowColor = '#00e5ff'; g.fillStyle = '#00e5ff'; g.font = `500 46px ${MONO}`; g.fillText('LIVELLO OMEGA · SOLO PERSONALE AUTORIZZATO', 1024, 205); });
  const sign = plane(10, 1.25, new THREE.MeshBasicMaterial({ map: sc, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sign.position.set(0, 7.6, .3); add(sign);
  // segnaletica a terra
  const chev = []; for (let z = 3; z < 17; z += 1.4) chev.push(-1, .02, z + .6, 0, .02, z, 0, .02, z, 1, .02, z + .6); add(lineSeg(chev, C.or, .9));
  for (const x of [-2.6, 2.6]) { const s = new THREE.Mesh(new THREE.BoxGeometry(.08, .02, 18), glow(C.cy)); s.position.set(x, .02, 9); add(s); }
}
const doorHalves = [];
for (const s of [-1, 1]) {
  const grp = new THREE.Group(); grp.position.set(0, DOOR_Y, .05);
  const geo = new THREE.CylinderGeometry(3.25, 3.25, .5, 96, 1, false, s < 0 ? Math.PI : 0, Math.PI); geo.rotateX(Math.PI / 2);
  const face = new THREE.MeshStandardMaterial({ map: doorTex, emissiveMap: doorEmi, emissive: 0xffffff, emissiveIntensity: 1.4, metalness: .8, roughness: .38, envMapIntensity: .8 });
  // UV planari per mostrare la texture circolare sulle facce
  const pos = geo.attributes.position, uv = geo.attributes.uv; for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / 6.5 + .5, pos.getY(i) / 6.5 + .5);
  grp.add(new THREE.Mesh(geo, [darkMetal, face, face]));
  const bars = []; for (let k = 0; k < 4; k++) { const b = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .9, 16), metal); b.rotation.z = Math.PI / 2; b.position.set(s * .2, -1.6 + k * 1.05, .3); grp.add(b); }
  const seam = new THREE.Mesh(new THREE.BoxGeometry(.04, 6.4, .05), glow(C.cy)); seam.position.set(s * .02, 0, .3); grp.add(seam);
  doorHalves.push({ grp, s }); add(grp);
}
/* ---------- DNA: sequenziamento del soggetto davanti al caveau ---------- */
const DNA = new THREE.Group(); DNA.position.set(0, 0, 4.6); add(DNA);
const strands = [new THREE.Group(), new THREE.Group()]; strands.forEach(g => DNA.add(g));
const HX = { r: .95, y0: .45, y1: 6.5, turns: 3.25, steps: mobile ? 46 : 66 };
const helixPt = (t, f, o = new THREE.Vector3()) => { const a = t * HX.turns * Math.PI * 2 + f; return o.set(Math.cos(a) * HX.r, HX.y0 + t * (HX.y1 - HX.y0), Math.sin(a) * HX.r); };
class Helix extends THREE.Curve { constructor(f) { super(); this.f = f; } getPoint(t, o = new THREE.Vector3()) { return helixPt(t, this.f, o); } }
const BASE = { A: new THREE.Color(C.cy), T: new THREE.Color(C.or), C: new THREE.Color(C.rd), G: new THREE.Color(C.gr) }, PAIR = { A: 'T', T: 'A', C: 'G', G: 'C' };
const dnaRungs = [], seq = Array.from({ length: HX.steps }, () => 'ACGT'[Math.random() * 4 | 0]);
{
  const PH = [0, Math.PI * .82];                       // solco maggiore e minore, come nel DNA reale
  const rungGeo = new THREE.CylinderGeometry(.032, .032, 1, 10), nodeGeo = new THREE.SphereGeometry(.075, 16, 12);
  const up = new THREE.Vector3(0, 1, 0), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), mid = new THREE.Vector3(), dir = new THREE.Vector3(), P = new THREE.Vector3(), A = new THREE.Vector3();
  PH.forEach((f, k) => {
    const g = strands[k], col = k ? 0x2f8bff : C.cy;
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new Helix(f), 520, .04, 10), glow(col)));
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new Helix(f), 260, .11, 8), glow(col, .12)));
    const nodes = new THREE.InstancedMesh(nodeGeo, glow(0xffffff), HX.steps);
    const rungs = new THREE.InstancedMesh(rungGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), HX.steps);
    for (let i = 0; i < HX.steps; i++) {
      const t = (i + .5) / HX.steps; helixPt(t, f, P); A.set(0, P.y, 0);
      // il punto d'incontro delle due metà è spostato verso il solco minore
      const other = helixPt(t, PH[1 - k], new THREE.Vector3()); A.copy(P).lerp(other, .5);
      mid.copy(P).add(A).multiplyScalar(.5); dir.copy(A).sub(P); const len = dir.length() - .02;
      q.setFromUnitVectors(up, dir.normalize()); sc.set(1, len, 1); m.compose(mid, q, sc); rungs.setMatrixAt(i, m);
      m.makeTranslation(P.x, P.y, P.z); nodes.setMatrixAt(i, m);
      const b = k ? PAIR[seq[i]] : seq[i]; rungs.setColorAt(i, BASE[b]); nodes.setColorAt(i, new THREE.Color(col));
      dnaRungs.push({ mesh: rungs, i, y: P.y, base: BASE[b] });
    }
    g.add(rungs, nodes);
  });
  // asse, emettitori e anelli di scansione
  const axis = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, HX.y1 - HX.y0, 6), glow(C.cy, .35)); axis.position.y = (HX.y0 + HX.y1) / 2; DNA.add(axis);
  for (const [y, fl] of [[0, 1], [6.95, -1]]) {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.9, .22, 64), metal); base.position.y = y + .11 * fl; DNA.add(base);
    for (const [r, c, o] of [[1.45, C.cy, 1], [1.75, C.bl, .6], [2.2, C.cy, .3]]) { const l = loop(circle(r, 0, 128), c, o); l.position.y = y + .24 * fl; DNA.add(l); }
    const tk = []; for (let k = 0; k < 64; k++) { const a = k / 64 * Math.PI * 2, r2 = k % 8 ? 2.3 : 2.5; tk.push(Math.cos(a) * 2.2, y + .24 * fl, Math.sin(a) * 2.2, Math.cos(a) * r2, y + .24 * fl, Math.sin(a) * r2); } DNA.add(lineSeg(tk, C.cy, .7));
  }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, 6.7, 48, 1, true), new THREE.MeshBasicMaterial({ color: C.cy, map: shaftTex, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false })); beam.position.y = 3.45; DNA.add(beam);
}
const scanRing = new THREE.Group(); DNA.add(scanRing);
{ const t1 = new THREE.Mesh(new THREE.TorusGeometry(1.55, .018, 8, 160), glow(C.cy)); t1.rotation.x = Math.PI / 2; scanRing.add(t1);
  const t2 = loop(circle(1.85, 0, 160), C.cy, .45); scanRing.add(t2);
  const disc = new THREE.Mesh(new THREE.RingGeometry(1.0, 1.55, 96), new THREE.MeshBasicMaterial({ color: C.cy, transparent: true, opacity: .12, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false })); disc.rotation.x = -Math.PI / 2; scanRing.add(disc); }
// particelle che risalgono lungo l'elica
const DP = mobile ? 160 : 360, dpPos = new Float32Array(DP * 3), dpCol = new Float32Array(DP * 3), dpT = Float32Array.from({ length: DP }, Math.random), dpF = Float32Array.from({ length: DP }, () => Math.random() < .5 ? 0 : Math.PI * .82), dpR = Float32Array.from({ length: DP }, () => R(1.05, 1.5));
for (let i = 0; i < DP; i++) { const c = new THREE.Color(Math.random() < .2 ? C.or : C.cy); dpCol.set([c.r, c.g, c.b], i * 3); }
const dpGeo = new THREE.BufferGeometry(); dpGeo.setAttribute('position', new THREE.BufferAttribute(dpPos, 3)); dpGeo.setAttribute('color', new THREE.BufferAttribute(dpCol, 3)); DNA.add(new THREE.Points(dpGeo, pmat(.06)));
// lettere delle basi che fluttuano attorno all'elica
const letters = [];
{ const lt = {}; for (const b of 'ACGT') lt[b] = canvasTex(128, 128, g => { g.font = `700 84px ${MONO}`; g.textAlign = 'center'; g.fillStyle = '#' + BASE[b].getHexString(); g.shadowColor = g.fillStyle; g.shadowBlur = 18; g.fillText(b, 64, 94); });
  for (let i = 0; i < (mobile ? 22 : 46); i++) { const b = 'ACGT'[i % 4], sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: lt[b], transparent: true, opacity: .75, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); sp.scale.setScalar(R(.16, .3)); sp.userData = { a: R(0, 6.28), r: R(1.9, 3.2), y: R(.3, 6.8), v: R(.15, .45) }; DNA.add(sp); letters.push(sp); } }
// etichetta olografica con il soggetto in analisi
const dnaLabelC = document.createElement('canvas'); dnaLabelC.width = 1024; dnaLabelC.height = 200;
const dnaLabelT = new THREE.CanvasTexture(dnaLabelC); dnaLabelT.colorSpace = THREE.SRGBColorSpace;
const dnaLabel = plane(4.6, .9, new THREE.MeshBasicMaterial({ map: dnaLabelT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); dnaLabel.position.set(0, 7.55, 4.6); add(dnaLabel);
let dnaLabelKey = '';
function drawDnaLabel(id, pct, done) {
  const key = id + pct + done; if (key === dnaLabelKey) return; dnaLabelKey = key;
  const g = dnaLabelC.getContext('2d'); g.clearRect(0, 0, 1024, 200);
  const col = done ? '#3dffb4' : '#00e5ff'; g.strokeStyle = col; g.fillStyle = col; g.shadowColor = col; g.shadowBlur = 12; g.lineWidth = 3;
  g.strokeRect(8, 8, 1008, 184); g.font = `600 40px ${MONO}`; g.fillText(done ? 'IDENTITÀ ACQUISITA' : 'SEQUENZIAMENTO SOGGETTO', 36, 72);
  g.font = `500 30px ${MONO}`; g.fillText(id, 36, 140); g.textAlign = 'right'; g.font = `700 64px ${MONO}`; g.fillText(String(pct).padStart(3, '0') + '%', 988, 150); g.textAlign = 'left';
  g.globalAlpha = .35; g.fillRect(36, 166, 600, 8); g.globalAlpha = 1; g.fillRect(36, 166, 600 * pct / 100, 8);
  dnaLabelT.needsUpdate = true;
}
// flussi di codice che lavorano attorno al caveau
const streams = [];
function codeStream(kind) {
  const w = mobile ? 256 : 512, h = w * 4, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), u = w / 256;
  g.font = `${11 * u}px ${MONO}`; const hex = '0123456789ABCDEF';
  const ALGO = ['seq = acquisisci(soggetto)', 'for b in seq:', '  m = allinea(b, rif)', '  if m.score < 0.97:', '    segnala(b.pos)', 'h = sha3_512(seq)', 'firma = kyber.sign(h)', 'perimetro.verifica(firma)', 'eva.profilo(soggetto)', 'return ACCESSO_OK', 'k = kmer(seq, 21)', 'idx = bwt(k)', 'score += match(idx)', 'clearance = OMEGA'];
  for (let y = 14 * u, i = 0; y < h; y += 14 * u, i++) {
    if (kind === 'hex') { g.fillStyle = i % 9 ? 'rgba(0,229,255,.75)' : '#3dffb4'; let t = ''; for (let k = 0; k < 8; k++) t += hex[Math.random() * 16 | 0] + hex[Math.random() * 16 | 0] + ' '; g.fillText(t, 6 * u, y); }
    else if (kind === 'seq') { let x = 6 * u; for (let k = 0; k < 16; k++) { const b = 'ACGT'[Math.random() * 4 | 0]; g.fillStyle = '#' + BASE[b].getHexString(); g.fillText(b, x, y); x += 14.5 * u; } }
    else { const l = ALGO[i % ALGO.length]; g.fillStyle = /^\s/.test(l) ? 'rgba(160,200,255,.8)' : /return|clearance/.test(l) ? '#ff7a1a' : '#00e5ff'; g.fillText(String(i).padStart(3, '0') + '  ' + l, 6 * u, y); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, .35); t.anisotropy = ANISO;
  const m = plane(1.25, 5.2, new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: .85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, alphaMap: shaftTex }));
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(1.25, 5.2)), lmat(C.cy, .25)));
  streams.push({ m, t, v: R(.04, .11) }); return m;
}
for (const [x, z, k] of [[-2.7, 4.0, 'algo'], [-3.9, 4.7, 'hex'], [-5.0, 5.6, 'seq'], [2.7, 4.0, 'seq'], [3.9, 4.7, 'algo'], [5.0, 5.6, 'hex']]) {
  const m = codeStream(k); m.position.set(x, 3.1, z); m.rotation.y = -Math.sign(x) * .35; add(m);
}

/* ---------- 2 · CORRIDOIO ESAGONALE ---------- */
const HEX_R = 2.7, HEX_CY = HEX_R * Math.sin(Math.PI / 3);
const hexP = (r = HEX_R) => Array.from({ length: 6 }, (_, k) => [Math.cos(k * Math.PI / 3) * r, HEX_CY + Math.sin(k * Math.PI / 3) * r]);
function corridor(z0, z1, step) {
  const L = z0 - z1, H = hexP(), wm = wallMat(1, 1), fm = floorMat(1, 1);
  for (let k = 0; k < 6; k++) {
    const a = H[k], b = H[(k + 1) % 6], g = new THREE.BufferGeometry(), y = k === 4 ? .012 : 0;
    g.setAttribute('position', new THREE.Float32BufferAttribute([a[0], a[1] + y, z0, b[0], b[1] + y, z0, b[0], b[1] + y, z1, a[0], a[1] + y, z1], 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, L / 2.7, 0, L / 2.7], 2));
    g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals();
    add(new THREE.Mesh(g, k === 4 ? fm : wm));
  }
  // costole strutturali estruse
  const sh = new THREE.Shape(hexP(HEX_R + .05).map(p => new THREE.Vector2(p[0], p[1])));
  sh.holes.push(new THREE.Path(hexP(HEX_R - .28).reverse().map(p => new THREE.Vector2(p[0], p[1]))));
  const rg = new THREE.ExtrudeGeometry(sh, { depth: .28, bevelEnabled: true, bevelThickness: .03, bevelSize: .03, bevelSegments: 2 });
  const n = Math.floor(L / step) + 1, ribs = new THREE.InstancedMesh(rg, metal, n), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) { m.makeTranslation(0, 0, z0 - i * step - .14); ribs.setMatrixAt(i, m); }
  add(ribs);
  const lines = []; for (let i = 0; i < n; i++) { const z = z0 - i * step + .16, h = hexP(HEX_R - .3); for (let k = 0; k < 6; k++) { const a = h[k], b = h[(k + 1) % 6]; lines.push(a[0], a[1], z, b[0], b[1], z); } }
  add(lineSeg(lines, C.cy, .55));
  // strisce luminose lungo gli spigoli e luci a soffitto
  for (const k of [0, 3, 4, 5]) { const p = hexP(HEX_R - .06)[k]; const s = new THREE.Mesh(new THREE.BoxGeometry(.035, .035, L), glow(k === 4 || k === 5 ? C.bl : C.cy, .9)); s.position.set(p[0], p[1] + (k >= 4 ? .03 : 0), (z0 + z1) / 2); add(s); }
  for (let i = 0; i < n - 1; i++) lightStrip(0, HEX_CY * 2 - .05, z0 - (i + .5) * step, .9, 1.2, 0xe6f8ff);
}
corridor(-.4, -60, 3);
for (let z = -8, i = 0; z > -58; z -= 7, i++) {
  const s = i % 2 ? 1 : -1, sc = screen(1.6, .9);
  sc.position.set(s * 2.02, 2.05, z); sc.rotation.y = s < 0 ? Math.PI / 2 - .5 : -(Math.PI / 2 - .5); add(sc);
}
const DATA_N = mobile ? 700 : 1800;
const dataPos = new Float32Array(DATA_N * 3), dataCol = new Float32Array(DATA_N * 3), dataSpd = new Float32Array(DATA_N);
for (let i = 0; i < DATA_N; i++) {
  const H = hexP(HEX_R * .93), k = Math.random() * 6 | 0, f = Math.random(), a = H[k], b = H[(k + 1) % 6];
  dataPos.set([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, R(-60, 0)], i * 3);
  const c = new THREE.Color(Math.random() < .12 ? C.or : Math.random() < .55 ? C.cy : C.bl); dataCol.set([c.r, c.g, c.b], i * 3); dataSpd[i] = R(4, 16);
}
const dataGeo = new THREE.BufferGeometry(); dataGeo.setAttribute('position', new THREE.BufferAttribute(dataPos, 3)); dataGeo.setAttribute('color', new THREE.BufferAttribute(dataCol, 3));
add(new THREE.Points(dataGeo, pmat(.06)));

/* ---------- 3 · SALA SERVER ---------- */
let LEDS;
{
  for (const s of [-1, 1]) { const w = plane(30, 7, wallMat(7.5, 1.75)); w.rotation.y = s * -Math.PI / 2; w.position.set(s * 15, 3.5, -77); add(w); }
  { const c = plane(30, 30, wallMat(7.5, 7.5, 0x8090a8)); c.rotation.x = Math.PI / 2; c.position.set(0, 7, -77); add(c); }
  // portale d'ingresso
  for (const x of [-3, 3]) { const p = new THREE.Mesh(new THREE.BoxGeometry(.6, 6, .6), metal); p.position.set(x, 3, -61.5); add(p); }
  { const b = new THREE.Mesh(new THREE.BoxGeometry(6.6, .6, .6), metal); b.position.set(0, 6, -61.5); add(b); lightStrip(0, 5.68, -61.5, 5.4, .1, C.cy); }
  for (let x = -12; x <= 12; x += 4) for (const z of [-68, -77, -86]) lightStrip(x, 6.95, z, .18, 6.5, 0x8fb8e0);
  for (const z of [-70, -84]) { shaft(4.5, 6.9, z, 2.2, 7, C.bl, .06); shaft(-4.5, 6.9, z, 2.2, 7, C.bl, .05); }
  const xs = [-12, -9, -6, -3, 3, 6, 9, 12], zs = []; for (let z = -64.5; z >= -89.5; z -= 1) zs.push(z);
  const front = new THREE.MeshStandardMaterial({ map: rackTex, emissiveMap: rackEmi, emissive: 0xffffff, emissiveIntensity: 2.2, metalness: .7, roughness: .4, envMapIntensity: .6 });
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, 2.2, .96), [front, front, darkMetal, darkMetal, darkMetal, darkMetal], xs.length * zs.length);
  const m = new THREE.Matrix4(); let n = 0;
  for (const x of xs) for (const z of zs) { m.makeTranslation(x, 1.1, z); inst.setMatrixAt(n++, m); }
  add(inst);
  const edges = []; for (const x of xs) { boxEdges(edges, x, 1.1, -77, .82, 2.22, 26); }
  add(lineSeg(edges, C.bl, .6));
  // canaline e cavi sospesi
  for (const x of xs) {
    const tray = new THREE.Mesh(new THREE.BoxGeometry(.5, .08, 26), darkMetal); tray.position.set(x, 2.9, -77); add(tray);
    const cab = [];
    for (let z = -65; z > -89; z -= 2.2) { const pts = []; for (let k = 0; k <= 10; k++) { const f = k / 10; pts.push(new THREE.Vector3(x + R(-.15, .15) * 0, 2.86 - Math.sin(f * Math.PI) * .45, z - f * 2)); } for (let k = 0; k < pts.length - 1; k++) cab.push(pts[k].x, pts[k].y, pts[k].z, pts[k + 1].x, pts[k + 1].y, pts[k + 1].z); }
    add(lineSeg(cab, Math.random() < .5 ? C.or : C.bl, .5));
  }
  // LED lampeggianti sopra la texture
  const leds = []; for (const x of xs) for (const z of zs) for (const s of [-1, 1]) for (let r = 0; r < 4; r++) leds.push([x + s * .405, .4 + r * .5 + R(0, .2), z + R(-.3, .3)]);
  const P = new Float32Array(leds.length * 3), base = new Float32Array(leds.length * 3), cur = new Float32Array(leds.length * 3);
  const pal = [C.gr, C.cy, C.cy, C.bl, C.or]; leds.forEach((p, i) => { P.set(p, i * 3); const c = new THREE.Color(Math.random() < .04 ? C.rd : pick(pal)); base.set([c.r, c.g, c.b], i * 3); });
  cur.set(base); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(cur, 3));
  add(new THREE.Points(g, pmat(.07))); LEDS = { g, base, cur, n: leds.length };
  for (const [x, z, ry] of [[-14.9, -70, Math.PI / 2], [-14.9, -82, Math.PI / 2], [14.9, -72, -Math.PI / 2], [14.9, -84, -Math.PI / 2]]) { const sc = screen(5, 2.8); sc.position.set(x, 4.2, z); sc.rotation.y = ry; add(sc); }
}

/* ---------- 4 · WAR ROOM ---------- */
const WR = new THREE.Vector3(0, 0, -110);
const globe = new THREE.Group(); globe.position.set(WR.x, 2.95, WR.z); add(globe);
{
  for (const [a0, a1] of [[.38, Math.PI - .38], [Math.PI + .38, Math.PI * 2 - .38]]) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 7.5, 96, 1, true, a0, a1 - a0), wallMat(9, 1.9)); w.position.set(WR.x, 3.75, WR.z); add(w);
  }
  { const c = new THREE.Mesh(new THREE.CircleGeometry(14, 96), wallMat(7, 7, 0x7888a0)); c.rotation.x = Math.PI / 2; c.position.set(WR.x, 7.5, WR.z); add(c); }
  for (const [r, y] of [[13.9, 7.4], [10, 7.45], [6, 7.45]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .05, 8, 192), glow(0xd8f4ff)); t.rotation.x = Math.PI / 2; t.position.set(WR.x, y, WR.z); add(t); }
  for (const [r, y, c, o] of [[14, .03, C.cy, .8], [11, .03, C.bl, .45], [6, .03, C.cy, .55]]) { const l = loop(circle(r, y, 192), c, o); l.position.copy(WR); add(l); }
  // anello di vetro
  { const gl = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, 2.6, 96, 1, true, .5, Math.PI - 1), glass); gl.position.set(WR.x, 1.3, WR.z); add(gl); const g2 = gl.clone(); g2.rotation.y = Math.PI; add(g2); }
  // tavolo
  const table = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, .9, 96), metal); table.position.set(WR.x, .45, WR.z); add(table);
  const top = new THREE.Mesh(new THREE.CircleGeometry(3.35, 96), new THREE.MeshBasicMaterial({ map: tableTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); top.rotation.x = -Math.PI / 2; top.position.set(WR.x, .915, WR.z); add(top);
  window.__top = top;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(3.4, .035, 8, 192), glow(C.cy)); rim.rotation.x = Math.PI / 2; rim.position.set(WR.x, .92, WR.z); add(rim);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.8, .4, 2.1, 64, 1, true), new THREE.MeshBasicMaterial({ color: C.cy, map: shaftTex, transparent: true, opacity: .22, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, toneMapped: false }));
  beam.rotation.x = Math.PI; beam.position.set(WR.x, 1.95, WR.z); add(beam);
  // globo olografico
  const N = mobile ? 1400 : 2600, gp = new Float32Array(N * 3), gc = new Float32Array(N * 3);
  const land = (x, y, z) => Math.sin(x * 3.1) * Math.cos(y * 2.7) + Math.sin(z * 2.3 + x) > .2;
  for (let i = 0; i < N; i++) { const y = 1 - i / (N - 1) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963, x = Math.cos(th) * r, z = Math.sin(th) * r; gp.set([x * 1.45, y * 1.45, z * 1.45], i * 3); const c = new THREE.Color(land(x, y, z) ? C.cy : C.bl).multiplyScalar(land(x, y, z) ? R(.8, 1.2) : R(.25, .45)); gc.set([c.r, c.g, c.b], i * 3); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  globe.add(new THREE.Points(gg, pmat(.05)));
  globe.add(new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.5, 2)), lmat(C.bl, .18)));
  const eq = loop(circle(1.75, 0, 160), C.cy, .7); globe.add(eq);
  const eq2 = loop(circle(1.95, 0, 160), C.or, .55); eq2.rotation.x = .5; globe.add(eq2);
  const ll = (la, lo) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(1.45); };
  const home = ll(41.9, 12.5);
  for (const [la, lo] of [[51.5, 0], [38.9, -77], [25.2, 55.3], [1.3, 103.8], [35.7, 139.7], [59.3, 18], [-33.9, 151], [-23.5, -46.6], [19.4, -99.1]]) {
    const t = ll(la, lo), mid = home.clone().add(t).multiplyScalar(.5).normalize().multiplyScalar(1.45 + home.distanceTo(t) * .35);
    globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(new THREE.QuadraticBezierCurve3(home, mid, t).getPoints(48)), lmat(Math.random() < .3 ? C.rd : C.cy, .9)));
    const d = new THREE.Mesh(new THREE.SphereGeometry(.03, 8, 8), glow(C.cy)); d.position.copy(t); globe.add(d);
  }
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.07, 16, 16), glow(C.rd)); hm.position.copy(home); globe.add(hm);
  // muro di schermi e postazioni
  for (const deg of [34, 62, 90, 118, 146, -34, -62, -90, -118, -146]) {
    const a = deg * Math.PI / 180, sc = screen(4.4, 2.48);
    sc.position.set(WR.x + Math.sin(a) * 13.3, 3.7, WR.z + Math.cos(a) * 13.3); sc.lookAt(WR.x, 3.7, WR.z); add(sc);
    const small = screen(2.1, 1.18); small.position.set(WR.x + Math.sin(a) * 13.3, 1.65, WR.z + Math.cos(a) * 13.3); small.lookAt(WR.x, 1.65, WR.z); add(small);
  }
  for (let k = 0; k < 10; k++) {
    const a = k / 10 * Math.PI * 2 + .31, x = WR.x + Math.sin(a) * 6.6, z = WR.z + Math.cos(a) * 6.6;
    const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, .08, .8), metal); desk.position.set(x, .78, z); desk.lookAt(WR.x, .78, WR.z); add(desk);
    const leg = new THREE.Mesh(new THREE.BoxGeometry(.9, .76, .5), darkMetal); leg.position.set(x, .38, z); leg.lookAt(WR.x, .38, WR.z); add(leg);
    const mon = screen(1.1, .62); mon.position.set(WR.x + Math.sin(a) * 6.95, 1.18, WR.z + Math.cos(a) * 6.95); mon.lookAt(WR.x, 1.0, WR.z); mon.rotateY(Math.PI); add(mon);
    const chair = new THREE.Mesh(new THREE.CylinderGeometry(.28, .3, .5, 24), darkMetal); chair.position.set(WR.x + Math.sin(a) * 5.7, .5, WR.z + Math.cos(a) * 5.7); add(chair);
    const back = new THREE.Mesh(new THREE.BoxGeometry(.55, .7, .08), darkMetal); back.position.set(WR.x + Math.sin(a) * 5.45, 1.0, WR.z + Math.cos(a) * 5.45); back.lookAt(WR.x, 1.0, WR.z); add(back);
  }
  shaft(WR.x, 7.4, WR.z, 4.2, 7.4, C.cy, .08);
}
corridor(-124, -139, 3);

/* ---------- 5 · LAB IA ---------- */
const NN = mobile ? 130 : 220, nodes = [];
for (let i = 0; i < NN; i++) nodes.push(new THREE.Vector3(R(-8, 8), R(.8, 8.6), R(-143, -175)));
const adj = nodes.map(() => []);
const pods = [];
{
  for (const s of [-1, 1]) { const w = plane(36, 10, wallMat(9, 2.5)); w.rotation.y = s * -Math.PI / 2; w.position.set(s * 11, 5, -159); add(w); }
  { const c = plane(22, 36, wallMat(5.5, 9, 0x7a86a0)); c.rotation.x = Math.PI / 2; c.position.set(0, 10, -159); add(c); }
  for (let z = -145; z > -175; z -= 5) { lightStrip(-6, 9.95, z, .2, 3.6, 0xc9c2ff); lightStrip(6, 9.95, z, .2, 3.6, 0xc9c2ff); }
  const seg = [];
  nodes.forEach((a, i) => { nodes.map((b, j) => [a.distanceToSquared(b), j]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([, j]) => { if (!adj[i].includes(j)) { adj[i].push(j); adj[j].push(i); seg.push(a.x, a.y, a.z, nodes[j].x, nodes[j].y, nodes[j].z); } }); });
  add(lineSeg(seg, C.bl, .42));
  const P = new Float32Array(NN * 3), Cc = new Float32Array(NN * 3);
  nodes.forEach((n, i) => { P.set([n.x, n.y, n.z], i * 3); const c = new THREE.Color(Math.random() < .12 ? C.or : Math.random() < .3 ? C.vi : C.cy); Cc.set([c.r, c.g, c.b], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  add(new THREE.Points(g, pmat(.15)));
  // capsule di vetro con colonne di dati
  for (const [x, z] of [[-8.2, -147], [8.2, -151], [-8.2, -163], [8.2, -167], [-8.2, -173], [8.2, -173]]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(.85, .85, 3.4, 48, 1, true), glass); pod.position.set(x, 1.9, z); add(pod);
    for (const y of [.15, 3.65]) { const cap = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, .3, 48), metal); cap.position.set(x, y, z); add(cap); const rr = new THREE.Mesh(new THREE.TorusGeometry(.9, .025, 8, 96), glow(C.vi)); rr.rotation.x = Math.PI / 2; rr.position.set(x, y + (y < 1 ? .17 : -.17), z); add(rr); }
    const n = 140, pp = new Float32Array(n * 3), pc = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R(0, 6.28), r = R(0, .6); pp.set([x + Math.cos(a) * r, R(.4, 3.4), z + Math.sin(a) * r], i * 3); const c = new THREE.Color(Math.random() < .3 ? C.vi : C.cy); pc.set([c.r, c.g, c.b], i * 3); }
    const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3)); pg.setAttribute('color', new THREE.BufferAttribute(pc, 3)); add(new THREE.Points(pg, pmat(.06))); pods.push(pg);
  }
  for (const [x, y, z, ry] of [[-10.9, 4.5, -150, Math.PI / 2], [10.9, 4.5, -158, -Math.PI / 2], [-10.9, 4.5, -167, Math.PI / 2], [10.9, 4.5, -170, -Math.PI / 2]]) { const sc = screen(4.6, 2.6, pick(['net', 'graph', 'code', 'terrain'])); sc.position.set(x, y, z); sc.rotation.y = ry; add(sc); }
  shaft(0, 9.9, -158, 5, 9.9, C.vi, .07);
}
const SIG = mobile ? 50 : 110, sigPos = new Float32Array(SIG * 3), sigCol = new Float32Array(SIG * 3), sigs = [];
for (let i = 0; i < SIG; i++) { const a = Math.random() * NN | 0; sigs.push({ a, b: pick(adj[a].length ? adj[a] : [0]), t: Math.random(), v: R(.6, 1.6) }); const c = new THREE.Color(Math.random() < .2 ? C.or : C.wh); sigCol.set([c.r, c.g, c.b], i * 3); }
const sigGeo = new THREE.BufferGeometry(); sigGeo.setAttribute('position', new THREE.BufferAttribute(sigPos, 3)); sigGeo.setAttribute('color', new THREE.BufferAttribute(sigCol, 3));
add(new THREE.Points(sigGeo, pmat(.18)));

/* ---------- 6 · CORE / EVA ---------- */
const CORE = new THREE.Vector3(0, 3.4, -196);
const core = new THREE.Group(); core.position.copy(CORE); add(core);
const rings = [];
{
  core.add(new THREE.Mesh(new THREE.SphereGeometry(1, 48, 48), glow(0xffc28a)));
  const shell = new THREE.Mesh(new THREE.IcosahedronGeometry(1.25, 3), new THREE.MeshBasicMaterial({ color: C.or, wireframe: true, transparent: true, opacity: .35, toneMapped: false })); core.add(shell); rings.push([shell, .2, .3, 0]);
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.75, 1)), lmat(C.cy, .9)); core.add(ico); rings.push([ico, .3, .5, 0]);
  [[2.7, C.or, .95, .03], [3.5, C.rd, .85, .025], [4.4, C.cy, .75, .02], [5.4, C.bl, .55, .02], [6.3, C.or, .35, .015]].forEach(([r, c, o, tb]) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, tb, 8, 256), glow(c, o)); t.rotation.set(R(0, 3), R(0, 3), 0); core.add(t); rings.push([t, R(-.5, .5), R(-.5, .5), R(-.25, .25)]);
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.14, .14, 18, 24, 1, true), glow(C.or, .6)); beam.position.y = 5.5; core.add(beam);
  for (const r of [3, 5, 7, 9]) { const l = loop(circle(r, .03, 192), r === 5 ? C.or : C.cy, .6); l.position.set(CORE.x, 0, CORE.z); add(l); }
  // sala del nucleo: pareti, pilastri esagonali, condotti
  for (const s of [-1, 1]) { const w = plane(24, 12, wallMat(6, 3)); w.rotation.y = s * -Math.PI / 2; w.position.set(s * 13, 6, -193); add(w); }
  { const w = plane(26, 12, wallMat(6.5, 3)); w.position.set(0, 6, -205); add(w); }
  { const c = plane(26, 24, wallMat(6.5, 6, 0x707c94)); c.rotation.x = Math.PI / 2; c.position.set(0, 12, -193); add(c); }
  for (let k = 0; k < 8; k++) {
    const a = k / 8 * Math.PI * 2 + Math.PI / 8, x = CORE.x + Math.cos(a) * 9.5, z = CORE.z + Math.sin(a) * 9.5;
    const p = new THREE.Mesh(new THREE.CylinderGeometry(.7, .8, 12, 6), metal); p.position.set(x, 6, z); add(p);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(.06, 10, .06), glow(k % 2 ? C.or : C.cy)); strip.position.set(x - Math.cos(a) * .72, 6, z - Math.sin(a) * .72); add(strip);
    const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x, 1.2, z), new THREE.Vector3(CORE.x + Math.cos(a) * 5.5, .4, CORE.z + Math.sin(a) * 5.5), new THREE.Vector3(CORE.x + Math.cos(a) * 1.6, 1.8, CORE.z + Math.sin(a) * 1.6)]);
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .14, 12), metal));
    add(new THREE.Mesh(new THREE.TubeGeometry(curve, 48, .03, 6), glow(k % 2 ? C.or : C.cy, .9))).position.y = .16;
  }
  shaft(CORE.x, 11.9, CORE.z, 3.5, 11.9, C.or, .06);
}
const ON = mobile ? 400 : 900, orbP = new Float32Array(ON * 3), orbC = new Float32Array(ON * 3), orbD = [];
for (let i = 0; i < ON; i++) { orbD.push([R(2, 7.5), R(0, Math.PI * 2), R(-1.4, 1.4), R(.2, .9)]); const c = new THREE.Color(Math.random() < .55 ? C.or : C.cy); orbC.set([c.r, c.g, c.b], i * 3); }
const orbGeo = new THREE.BufferGeometry(); orbGeo.setAttribute('position', new THREE.BufferAttribute(orbP, 3)); orbGeo.setAttribute('color', new THREE.BufferAttribute(orbC, 3));
const orbit = new THREE.Points(orbGeo, pmat(.07)); orbit.position.copy(CORE); add(orbit);

/* polvere sospesa */
{
  const N = mobile ? 1000 : 2600, P = new Float32Array(N * 3), Cc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { P.set([R(-14, 14), R(0, 9), R(-205, 18)], i * 3); const v = R(.12, .4); Cc.set([v * .6, v * .8, v], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  add(new THREE.Points(g, pmat(.04)));
}

/* =====================================================================
   LUCI
   ===================================================================== */
add(new THREE.HemisphereLight(0x2a3d5c, 0x05070a, .55));
const head = new THREE.PointLight(0xcfeaff, 26, 18, 1.6); camera.add(head); head.position.set(0, .3, 0);
const roomLights = [
  [0xff4050, 140, 30, [0, 8, 8]],
  [0x40c8ff, 70, 26, [0, 4, -30]],
  [0x3a78ff, 85, 30, [0, 6.2, -77]],
  [0x2fe0ff, 200, 32, [0, 6.5, -110]],
  [0x7a5cff, 90, 28, [0, 8, -158]],
  [0xff8a30, 190, 34, [0, 7, -194]],
].map(([c, i, d, p]) => { const l = new THREE.PointLight(c, i, d, 1.4); l.position.set(...p); return add(l); });

/* =====================================================================
   PERCORSO DEL DRONE
   ===================================================================== */
const K = [
  [[0, 1.7, 17], [0, 2.1, 0]], [[0, 1.8, 8], [0, 2.1, -4]], [[0, 1.8, -2], [0, 1.9, -20]],
  [[.7, 2.0, -20], [-.3, 1.7, -40]], [[-.5, 1.6, -42], [0, 1.8, -62]], [[0, 2.6, -61], [3.5, 1.4, -74]],
  [[4.5, 1.5, -71], [4.5, 1.6, -90]], [[2.2, 3.8, -88], [0, 1.8, -110]], [[0, 3.4, -97.5], [0, 2.4, -110]],
  [[-9, 3.6, -106], [0, 2.5, -110]], [[-6, 2.8, -117.5], [0, 2.4, -110]], [[0, 2.1, -124], [0, 2.1, -145]],
  [[0, 2.6, -141], [.5, 3.2, -160]], [[.6, 3.6, -159], [0, 3.3, -180]], [[0, 3.2, -177], [0, 3.4, -196]], [[0, 3.3, -184.5], [0, 3.4, -196]],
];
const posCurve = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[0])), false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[1])), false, 'centripetal');

/* =====================================================================
   POST-PRODUZIONE: MSAA + bloom + grading cinematografico
   ===================================================================== */
const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: renderer.capabilities.isWebGL2 ? (mobile ? 2 : 4) : 0 });
const composer = new EffectComposer(renderer, rt);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .8, .55, .72);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const fx = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGlitch: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFade: { value: 0 }, uTint: { value: new THREE.Color(1, 1, 1) } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uGlitch, uFade; uniform vec2 uRes; uniform vec3 uTint; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv = vUv, c = uv - .5;
      uv = .5 + c * (1. - .035 * dot(c, c));                       // leggera distorsione dell'obiettivo
      float row = floor(uv.y * 60. + floor(uTime * 24.) * 7.);
      float band = step(1. - uGlitch * .35, h(vec2(row, floor(uTime * 24.))));
      uv.x += band * (h(vec2(row, 1.)) - .5) * .07 * uGlitch;
      float ab = .0016 + dot(c, c) * .012 + uGlitch * .012;
      vec3 col = vec3(texture2D(tDiffuse, uv + c * ab).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - c * ab).b);
      vec2 px = 1. / uRes;                                          // nitidezza
      vec3 bl = (texture2D(tDiffuse, uv + vec2(px.x, 0.)).rgb + texture2D(tDiffuse, uv - vec2(px.x, 0.)).rgb + texture2D(tDiffuse, uv + vec2(0., px.y)).rgb + texture2D(tDiffuse, uv - vec2(0., px.y)).rgb) * .25;
      col += (col - bl) * .35;
      col *= .95 + .05 * sin(uv.y * uRes.y * 1.2);
      col += (h(uv * uRes + fract(uTime)) - .5) * .035;
      col *= smoothstep(1.2, .3, length(c * vec2(1.0, 1.2)));
      col *= uTint;
      col += band * uGlitch * vec3(.0, .06, .08);
      col *= 1. - uFade;
      gl_FragColor = vec4(col, 1.);
    }`
});
composer.addPass(fx);

/* =====================================================================
   HUD
   ===================================================================== */
const $ = s => stage.querySelector(s);
const hud = { tc: $('#hud-tc'), sec: $('#hud-sec'), lvl: $('#hud-lvl'), dep: $('#hud-dep'), xyz: $('#hud-xyz'), spd: $('#hud-spd'), bar: $('#hud-bar i'), dot: $('#hud-dot'), fov: $('#hud-fov'), pct: $('#hud-pct'), res: $('#hud-res') };
const chapters = [...stage.querySelectorAll('.ch')];
const panels = []; { let nav = ''; chapters.forEach(el => { if (el.id) nav = el.id; panels.push({ el, a: +el.dataset.a, b: +el.dataset.b, nav }); }); }
const navLinks = [...document.querySelectorAll('.menu a[href^="#"]')];
const byId = new Map(panels.filter(p => p.el.id).map(p => [p.el.id, p]));
const goTo = (p, smooth = true) => { const top = sec.getBoundingClientRect().top + scrollY + (p.a + (p.b - p.a) * .4) * (sec.offsetHeight - innerHeight); scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' }); };
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const p = byId.get(a.getAttribute('href').slice(1)); if (!p) return;
  e.preventDefault(); goTo(p); history.replaceState(null, '', '#' + p.el.id);
}, true);
if (byId.has(location.hash.slice(1))) setTimeout(() => goTo(byId.get(location.hash.slice(1)), false), 60);
let pan = -1; const narrow = matchMedia('(max-width: 820px)');
const ticks = [...stage.querySelectorAll('.hud-steps li')];
const BOUNDS = [0, .13, .3, .47, .7, .86, 1.01];
const NAMES = ['ACCESSO', 'CORRIDOIO', 'SALA SERVER', 'WAR ROOM', 'LAB IA', 'CORE'];
const FOG = [0x0c0408, 0x03070e, 0x020814, 0x02090d, 0x06041a, 0x0e0603].map(c => new THREE.Color(c));
const TINT = [[1.06, .96, .97], [.97, 1, 1.06], [.94, 1, 1.1], [.95, 1.04, 1.06], [1, .96, 1.1], [1.1, 1, .92]].map(a => new THREE.Color(...a));
{
  const pts = posCurve.getPoints(200), zs = pts.map(p => p.z);
  const minX = -15, maxX = 15, minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const map = (x, z) => [10 + (x - minX) / (maxX - minX) * 60, 6 + (maxZ - z) / (maxZ - minZ) * 148];
  $('#hud-path').setAttribute('points', pts.map(p => map(p.x, p.z).map(v => v.toFixed(1)).join(',')).join(' '));
  hud.map = map;
  const rooms = [[0, -77, 30, 30], [0, -110, 28, 28], [0, -159, 22, 36], [0, -193, 26, 22]];
  $('#hud-rooms').innerHTML = rooms.map(([x, z, w, d]) => { const [a, b] = map(x - w / 2, z + d / 2), [c2, e] = map(x + w / 2, z - d / 2); return `<rect x="${a}" y="${b}" width="${c2 - a}" height="${e - b}"/>`; }).join('');
}
const GL = '!<>-_/[]{}=+*^?#01ΔΣΩ';
const midW = matchMedia('(max-width: 1180px)');
/* Profilo del visitatore: tutto ciò che il browser espone, letto in locale. Nulla viene salvato o inviato. */
const scan = (() => {
  const el = document.getElementById('scan'); const ua = navigator.userAgent, mm = r => (ua.match(r) || [])[1];
  const os = /iPhone|iPod/.test(ua) ? 'iOS' : /iPad/.test(ua) || (/Mac OS X/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPadOS' : /Android/.test(ua) ? 'Android ' + (mm(/Android (\d+)/) || '') : /Mac OS X/.test(ua) ? 'macOS' : /Windows/.test(ua) ? 'Windows' : /CrOS/.test(ua) ? 'ChromeOS' : /Linux/.test(ua) ? 'Linux' : 'Non identificato';
  const br = mm(/Edg\/(\d+)/) ? 'Edge ' + mm(/Edg\/(\d+)/) : mm(/OPR\/(\d+)/) ? 'Opera ' + mm(/OPR\/(\d+)/) : mm(/Firefox\/(\d+)/) ? 'Firefox ' + mm(/Firefox\/(\d+)/) : mm(/CriOS\/(\d+)/) ? 'Chrome ' + mm(/CriOS\/(\d+)/) : mm(/Chrome\/(\d+)/) ? 'Chrome ' + mm(/Chrome\/(\d+)/) : mm(/Version\/(\d+).*Safari/) ? 'Safari ' + mm(/Version\/(\d+)/) : 'Non identificato';
  let gpu = '—'; try { const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info'); gpu = String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); const m = gpu.match(/ANGLE \((?:[^,]*),\s*([^,(]+)/); if (m) gpu = m[1]; gpu = gpu.replace(/ANGLE Metal Renderer: /, '').replace(/\s*(Direct3D|vs_|ps_|OpenGL).*$/, '').trim().slice(0, 30); } catch (e) {}
  const tz = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return '—'; } })();
  const con = navigator.connection, net = con && con.effectiveType ? con.effectiveType.toUpperCase() + (con.downlink ? ` · ~${con.downlink} Mbps` : '') : 'Non dichiarata';
  let ref = 'Accesso diretto'; try { if (document.referrer) { const h = new URL(document.referrer).hostname; ref = h === location.hostname ? 'Navigazione interna' : h; } } catch (e) {}
  const touch = navigator.maxTouchPoints > 0;
  const raw = [ua, window.screen.width, window.screen.height, devicePixelRatio, tz, navigator.language, gpu, navigator.hardwareConcurrency].join('|');
  let h = 2166136261; for (let i = 0; i < raw.length; i++) { h ^= raw.charCodeAt(i); h = Math.imul(h, 16777619); }
  const hx = (h >>> 0).toString(16).toUpperCase().padStart(8, '0'), id = `EVO-${hx.slice(0, 4)}-${hx.slice(4)}`;
  const t0 = performance.now(), pad = n => String(n).padStart(2, '0');
  const items = [
    ['Identificativo', () => id],
    ['Sistema', () => os],
    ['Browser', () => br],
    ['Schermo', () => `${window.screen.width}×${window.screen.height} · ${+devicePixelRatio.toFixed(2)}x`],
    ['Grafica', () => gpu],
    ['Processore', () => `${navigator.hardwareConcurrency || '?'} core` + (navigator.deviceMemory ? ` · ${navigator.deviceMemory} GB` : '')],
    ['Lingua', () => navigator.language || '—'],
    ['Fuso orario', () => tz],
    ['Ora locale', () => new Date().toLocaleTimeString('it-IT'), 1],
    ['Rete', () => net],
    ['Provenienza', () => ref],
    ['Input', () => touch ? 'Touch' : 'Mouse e tastiera'],
    ['Tema', () => matchMedia('(prefers-color-scheme: dark)').matches ? 'Scuro' : 'Chiaro'],
    [touch ? 'Permanenza' : 'Puntatore', () => { if (touch) { const s = (performance.now() - t0) / 1000 | 0; return `${pad(s / 60 | 0)}:${pad(s % 60)}`; } return `X ${String(Math.round((mx + .5) * innerWidth)).padStart(4, '0')} · Y ${String(Math.round((my + .5) * innerHeight)).padStart(4, '0')}`; }, 1],
  ];
  if (!el) return { id, update() {} };
  const list = el.querySelector('#scan-list');
  list.innerHTML = items.map(([k]) => `<div><dt>${k}</dt><dd>—</dd></div>`).join('');
  const rows = [...list.children], dds = rows.map(r => r.lastChild), shown = items.map(() => false);
  const bar = el.querySelector('#scan-bar'), pctEl = el.querySelector('#scan-pct'), st = el.querySelector('#scan-st');
  el.querySelector('#scan-id').textContent = id;
  let lastState = '', tick = 0;
  return { id, update(sp, done, cur) {
    const lim = midW.matches ? .064 : .15; el.classList.toggle('show', cur < lim);
    if (cur >= lim) return;
    const n = sp * items.length;
    items.forEach(([, f, live], i) => {
      const vis = n > i + .25;
      if (vis !== shown[i]) { shown[i] = vis; rows[i].classList.toggle('on', vis); if (vis) { dds[i].textContent = f(); scramble(dds[i], true); } }
      else if (vis && live && ++tick % 6 === 0) dds[i].textContent = f();
    });
    bar.style.transform = `scaleX(${sp})`; pctEl.textContent = String(Math.round(sp * 100)).padStart(3, '0') + '%';
    const state = done ? 'ok' : sp > 0 ? 'run' : 'idle';
    if (state !== lastState) { lastState = state; el.dataset.state = state;
      st.textContent = state === 'ok' ? 'PROFILO ACQUISITO · ACCESSO CONSENTITO' : state === 'run' ? 'ACQUISIZIONE DATI IN CORSO…' : 'SCORRI PER AVVIARE LA SCANSIONE'; }
  } };
})();
const scramble = (el, fresh) => { const o = fresh ? (el.dataset.t = el.textContent) : el.dataset.t || (el.dataset.t = el.textContent); const t0 = performance.now(); const st = t => { const p = Math.min(1, (t - t0) / 600), k = o.length * p | 0; el.textContent = o.slice(0, k) + [...o.slice(k)].map(c => c === ' ' ? ' ' : GL[Math.random() * GL.length | 0]).join(''); if (p < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); };

/* =====================================================================
   RISOLUZIONE ADATTIVA E CICLO
   ===================================================================== */
let W = 1, H = 1;
function applySize() {
  W = stage.clientWidth; H = stage.clientHeight;
  const cap = Math.sqrt(MAX_PIX / (W * H));
  const d = Math.max(.6, Math.min(DPR, cap));
  renderer.setPixelRatio(d); renderer.setSize(W, H, false);
  composer.setPixelRatio(d); composer.setSize(W, H);
  bloom.resolution.set(W * d * .5, H * d * .5);
  camera.aspect = W / H; camera.fov = W < H ? 76 : 60; camera.updateProjectionMatrix();
  fx.uniforms.uRes.value.set(W * d, H * d);
  if (hud.res) hud.res.textContent = `${Math.round(W * d)}×${Math.round(H * d)}`;
}
applySize(); addEventListener('resize', applySize);

let target = 0, cur = 0, prevCur = 0, chap = -1, glitch = 0, running = false, last = performance.now(), mx = 0, my = 0, smx = 0, smy = 0;
const FORCED = new URLSearchParams(location.search).get('flyp');
const readScroll = () => { if (FORCED !== null) { target = +FORCED; return; } const r = sec.getBoundingClientRect(); target = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;
if (!mobile) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
// la telecamera resta quasi ferma mentre il sistema scansiona il visitatore (0 → 6%), poi riprende il volo
const camMap = x => x <= .06 ? x * (.02 / .06) : .02 + (x - .06) * (.98 / .94);
const fogTarget = new THREE.Color(), tintTarget = new THREE.Color();
let fpsT = 0, fpsN = 0, fps = 60, scrTimer = 0, slow = 0;

function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  cur += (target - cur) * (1 - Math.exp(-dt * 3.2));
  const vel = (cur - prevCur) / Math.max(dt, 1e-3); prevCur = cur;
  const u = Math.min(.9999, Math.max(0, camMap(cur)));
  posCurve.getPointAt(u, P); tgtCurve.getPoint(posCurve.getUtoTmapping(u), T);
  smx += (mx - smx) * .05; smy += (my - smy) * .05;
  P.y += Math.sin(t * 1.4) * .03; P.x += Math.sin(t * .9) * .02;
  T.x += smx * 2.2; T.y -= smy * 1.2;
  camera.position.copy(P); camera.up.copy(UP); camera.lookAt(T);
  camera.rotateZ(Math.sin(t * .6) * .005 - THREE.MathUtils.clamp(vel * .02, -.035, .035) * Math.sign(T.x - P.x || 1));

  const open = ss(.03, .085, u);
  doorHalves.forEach(d => { d.grp.position.x = d.s * open * 3.6; });
  // DNA: scansione, conferma e apertura delle due eliche
  const sp = ss(.004, .058, cur), done = ss(.052, .062, cur), unz = ss(.062, .095, cur);
  DNA.rotation.y += dt * (.35 + unz * 1.4);
  strands[0].position.x = -unz * 3.5; strands[1].position.x = unz * 3.5;
  strands[0].rotation.z = unz * .12; strands[1].rotation.z = -unz * .12;
  const sy = HX.y0 + (Math.sin(t * 1.3) * .5 + .5) * (HX.y1 - HX.y0); scanRing.position.y = sy; scanRing.visible = unz < .6;
  scanRing.scale.setScalar(1 + unz);
  const tmpC = scanRing.userData.c || (scanRing.userData.c = new THREE.Color()), GRN = scanRing.userData.g || (scanRing.userData.g = new THREE.Color(C.gr));
  for (const r of dnaRungs) { const k = Math.exp(-(((r.y - sy) / .45) ** 2)), on = r.y < HX.y0 + sp * (HX.y1 - HX.y0) ? 1 : .25; tmpC.copy(r.base).lerp(GRN, done).multiplyScalar((.3 + k * 1.6) * on + done * .5); r.mesh.setColorAt(r.i, tmpC); }
  strands.forEach(g => { g.children[2].instanceColor.needsUpdate = true; });
  for (let i = 0; i < DP; i++) { dpT[i] = (dpT[i] + dt * .05) % 1; const a = dpT[i] * HX.turns * Math.PI * 2 + dpF[i]; dpPos[i * 3] = Math.cos(a) * dpR[i]; dpPos[i * 3 + 1] = HX.y0 + dpT[i] * (HX.y1 - HX.y0); dpPos[i * 3 + 2] = Math.sin(a) * dpR[i]; }
  dpGeo.attributes.position.needsUpdate = true;
  for (const l of letters) { const d = l.userData; d.a += dt * d.v * .6; d.y += dt * d.v; if (d.y > 7) d.y = .2; l.position.set(Math.cos(d.a) * d.r * (1 + unz), d.y, Math.sin(d.a) * d.r); }
  for (const st of streams) st.t.offset.y = (st.t.offset.y + dt * st.v) % 1;
  drawDnaLabel(scan.id, Math.round(sp * 100), done > .5);
  scan.update(sp, done > .5, cur);
  for (let i = 0; i < DATA_N; i++) { let z = dataPos[i * 3 + 2] + dataSpd[i] * dt; if (z > 0) z -= 60; dataPos[i * 3 + 2] = z; }
  dataGeo.attributes.position.needsUpdate = true;
  const L = LEDS; for (let k = 0; k < 80; k++) { const i = Math.random() * L.n | 0, on = Math.random() < .7 ? 1 : .05; L.cur[i * 3] = L.base[i * 3] * on; L.cur[i * 3 + 1] = L.base[i * 3 + 1] * on; L.cur[i * 3 + 2] = L.base[i * 3 + 2] * on; } L.g.attributes.color.needsUpdate = true;
  globe.rotation.y = t * .22; window.__top.rotation.z = t * .05;
  for (let i = 0; i < SIG; i++) { const s = sigs[i]; s.t += s.v * dt; if (s.t >= 1) { s.a = s.b; s.b = pick(adj[s.a].length ? adj[s.a] : [0]); s.t = 0; } const a = nodes[s.a], b = nodes[s.b]; sigPos[i * 3] = a.x + (b.x - a.x) * s.t; sigPos[i * 3 + 1] = a.y + (b.y - a.y) * s.t; sigPos[i * 3 + 2] = a.z + (b.z - a.z) * s.t; }
  sigGeo.attributes.position.needsUpdate = true;
  for (const pg of pods) { const a = pg.attributes.position.array; for (let i = 1; i < a.length; i += 3) { a[i] += dt * .8; if (a[i] > 3.4) a[i] = .4; } pg.attributes.position.needsUpdate = true; }
  rings.forEach(([m, a, b, c]) => { m.rotation.x += a * dt; m.rotation.y += b * dt; m.rotation.z += c * dt; });
  core.children[0].scale.setScalar(1 + Math.sin(t * 3) * .06);
  for (let i = 0; i < ON; i++) { const d = orbD[i]; d[1] += d[3] * dt; orbP[i * 3] = Math.cos(d[1]) * d[0]; orbP[i * 3 + 1] = d[2] + Math.sin(d[1] * 2) * .3; orbP[i * 3 + 2] = Math.sin(d[1]) * d[0]; }
  orbGeo.attributes.position.needsUpdate = true;
  scrTimer += dt; if (scrTimer > .07) { scrTimer = 0; drawScreen(pool[(Math.random() * pool.length) | 0], t); }

  let c = 0; while (c < 5 && u >= BOUNDS[c + 1]) c++;
  if (c !== chap) {
    if (chap !== -1) glitch = 1;
    chap = c;
    ticks.forEach((el, i) => { el.classList.toggle('act', i === c); el.classList.toggle('done', i < c); });
    hud.sec.textContent = NAMES[c]; scramble(hud.sec); hud.lvl.textContent = `${c + 1}/6`;
  }
  let pi = panels.findIndex(p => cur >= p.a && cur < p.b); if (pi < 0) pi = cur < .5 ? 0 : panels.length - 1;
  if (pi !== pan) {
    if (pan !== -1) glitch = Math.max(glitch, .45);
    pan = pi; const el = panels[pi].el;
    panels.forEach((p, i) => p.el.classList.toggle('act', i === pi));
    scramble(el.querySelector('.ch-h .k'));
    el.querySelectorAll('.rd:not(.in)').forEach((r, k) => setTimeout(() => r.classList.add('in'), 700 + k * 450));
  }
  panels[0].el.classList.toggle('hold', midW.matches && cur < .062);
  { const p = panels[pan], pp = Math.min(1, Math.max(0, (cur - p.a) / (p.b - p.a))); p.el.style.setProperty('--pp', pp.toFixed(3));
    const g = p.el.querySelector('.g2, .specs');
    if (g) { // sul telefono le schede scorrono a pagine
      const per = narrow.matches ? (+p.el.dataset.mp || 2) : 99, its = [...g.children], pages = Math.ceil(its.length / per), pg = Math.min(pages - 1, Math.floor(pp * pages));
      if (g.dataset.pg !== pg + '/' + per) { g.dataset.pg = pg + '/' + per; its.forEach((it, i) => it.classList.toggle('pg-off', Math.floor(i / per) !== pg));
        let lab = p.el.querySelector('.g2-pg'); if (!lab) { lab = document.createElement('div'); lab.className = 'g2-pg'; g.after(lab); } lab.textContent = pages > 1 ? `▸ ${pg + 1} / ${pages} · continua a scorrere` : ''; } }
    const r = sec.getBoundingClientRect(); const inside = r.top <= 1 && r.bottom >= innerHeight - 1;
    navLinks.forEach(l => { const on = inside && l.getAttribute('href') === '#' + p.nav; if (l.classList.contains('act') !== on) l.classList.toggle('act', on); }); }
  fogTarget.copy(FOG[c]); scene.fog.color.lerp(fogTarget, 1 - Math.exp(-dt * 2)); renderer.setClearColor(scene.fog.color);
  tintTarget.copy(TINT[c]); fx.uniforms.uTint.value.lerp(tintTarget, 1 - Math.exp(-dt * 2));
  glitch *= Math.exp(-dt * 3.5);
  fx.uniforms.uGlitch.value = glitch + Math.min(.6, Math.abs(vel) * .02);
  fx.uniforms.uTime.value = t;
  fx.uniforms.uFade.value = ss(.975, 1, cur) * .85;
  hud.tc.textContent = new Date().toISOString().slice(11, 22);
  hud.dep.textContent = `-${Math.max(0, -P.z).toFixed(1)} m`;
  hud.xyz.textContent = `X ${P.x.toFixed(2)}  Y ${P.y.toFixed(2)}  Z ${P.z.toFixed(1)}`;
  hud.spd.textContent = `${(Math.abs(vel) * 210).toFixed(1)} m/s`;
  hud.pct.textContent = String(Math.round(cur * 100)).padStart(3, '0') + '%';
  hud.bar.style.transform = `scaleY(${cur})`;
  const [mxp, myp] = hud.map(P.x, P.z); hud.dot.setAttribute('cx', mxp); hud.dot.setAttribute('cy', myp);
  hud.fov.setAttribute('transform', `translate(${mxp} ${myp}) rotate(${Math.atan2(T.x - P.x, -(T.z - P.z)) * 180 / Math.PI})`);

  composer.render(dt);

  // misura FPS; se il dispositivo fatica scendo di risoluzione, se avanza margine risalgo verso il 4K
  fpsT += dt; fpsN++;
  if (fpsT > 1.5) {
    fps = fpsN / fpsT; fpsT = 0; fpsN = 0;
    if (hud.fps) hud.fps.textContent = fps.toFixed(0);
    if (fps < 42 && DPR > .7) { DPR *= .8; slow++; applySize(); if (slow > 3) bloom.strength = .7; }
    else if (fps > 58 && DPR < DPR_MAX && slow < 2) { DPR = Math.min(DPR_MAX, DPR * 1.12); applySize(); }
  }
  requestAnimationFrame(frame);
}
hud.fps = $('#hud-fps');
new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) { last = performance.now(); requestAnimationFrame(frame); } }, { rootMargin: '100px' }).observe(sec);
document.fonts && document.fonts.ready.then(() => pool.forEach(s => drawScreen(s, 0)));
