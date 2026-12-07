/* EVO Gear Engineering · volo in drone attraverso il "Settore 7" (base immaginaria)
   Lo scorrimento della pagina guida la telecamera lungo un percorso 3D. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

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
let DPR = Math.min(devicePixelRatio || 1, mobile ? 1.25 : 1.6);
renderer.setPixelRatio(DPR);
renderer.setClearColor(0x020306, 1);

const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2(0x02050b, 0.032);
const camera = new THREE.PerspectiveCamera(62, 1, 0.05, 320);

let LEDS;
const C = { cy: 0x00e5ff, bl: 0x1e6bff, rd: 0xff2d3d, or: 0xff7a1a, gr: 0x3dffb4, wh: 0xf2f6fc };
const add = o => (scene.add(o), o);
const lmat = (c, o = 1) => new THREE.LineBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false });
const dark = new THREE.MeshBasicMaterial({ color: 0x060a12 });
const R = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];

/* sprite rotondo luminoso per le particelle */
const dotTex = (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.85)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
})();
const pmat = (size, opts = {}) => new THREE.PointsMaterial({ size, map: dotTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, ...opts });
const lineSeg = (arr, c, o) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3)); return new THREE.LineSegments(g, lmat(c, o)); };
const loop = (pts, c, o) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(pts), lmat(c, o));
const circle = (r, y, n = 96) => Array.from({ length: n }, (_, k) => new THREE.Vector3(Math.cos(k / n * Math.PI * 2) * r, y, Math.sin(k / n * Math.PI * 2) * r));
const boxEdges = (out, x, y, z, w, h, d) => {
  const X = [x - w / 2, x + w / 2], Y = [y - h / 2, y + h / 2], Z = [z - d / 2, z + d / 2];
  for (const a of Y) for (const b of Z) out.push(X[0], a, b, X[1], a, b);
  for (const a of X) for (const b of Z) out.push(a, Y[0], b, a, Y[1], b);
  for (const a of X) for (const b of Y) out.push(a, b, Z[0], a, b, Z[1]);
};

/* ===================== schermi olografici (texture disegnate) ===================== */
const screens = [];
const KINDS = ['graph', 'map', 'code', 'radar', 'bars', 'id', 'net'];
const CODE = ['> handshake 0x7F3A ... OK', '> decrypt --aes256 payload', '> trace route: 12 hop', '> anomaly score 0.031', '> eva.infer(batch=512)', '> key rotation: kyber-1024', '> perimetro integro', '> sigint feed: attivo', '> match pattern #4471', '> canale cifrato stabilito'];
function drawScreen(s, t) {
  const g = s.g, W = 512, H = 288, col = s.col;
  g.fillStyle = '#030811'; g.fillRect(0, 0, W, H);
  g.strokeStyle = col; g.globalAlpha = .9; g.lineWidth = 2; g.strokeRect(4, 4, W - 8, H - 8);
  g.globalAlpha = .18; g.lineWidth = 1;
  for (let x = 0; x < W; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = col; g.font = '600 18px "JetBrains Mono", monospace';
  g.fillText(s.title, 16, 30); g.textAlign = 'right'; g.fillStyle = '#ff2d3d'; g.fillText('● ' + (t * 10 | 0) % 10000, W - 16, 30); g.textAlign = 'left';
  g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 2;
  const k = s.kind;
  if (k === 'graph') {
    for (let l = 0; l < 3; l++) { g.globalAlpha = 1 - l * .3; g.beginPath(); for (let x = 0; x <= 480; x += 8) { const y = 170 + Math.sin(x * .03 + t * (1 + l) + s.seed) * 40 * (1 - l * .3) + Math.sin(x * .11 + t * 3) * 10; x ? g.lineTo(16 + x, y) : g.moveTo(16, y); } g.stroke(); }
  } else if (k === 'bars') {
    for (let i = 0; i < 22; i++) { const h = 30 + Math.abs(Math.sin(i * .7 + t * 2 + s.seed)) * 180; g.globalAlpha = .45 + (i % 3) * .2; g.fillRect(20 + i * 22, 270 - h, 14, h); }
  } else if (k === 'map') {
    g.globalAlpha = .55; for (let i = 0; i < 260; i++) { const a = (i * 137.5 + s.seed * 50) % 360, rr = (i * 7.3) % 120; g.fillRect(256 + Math.cos(a) * rr * 1.9, 160 + Math.sin(a) * rr * .9, 2, 2); }
    g.globalAlpha = 1; g.strokeStyle = '#ff2d3d'; const px = 256 + Math.cos(t + s.seed) * 120, py = 160 + Math.sin(t * .7) * 60; g.strokeRect(px - 12, py - 12, 24, 24); g.beginPath(); g.moveTo(px, 50); g.lineTo(px, H - 10); g.moveTo(10, py); g.lineTo(W - 10, py); g.globalAlpha = .4; g.stroke();
  } else if (k === 'code') {
    g.font = '15px "JetBrains Mono", monospace'; const off = (t * 2 | 0);
    for (let i = 0; i < 10; i++) { g.globalAlpha = .4 + (i / 10) * .6; g.fillStyle = i === 9 ? '#3dffb4' : col; g.fillText(CODE[(i + off + s.seed) % CODE.length], 16, 60 + i * 22); }
  } else if (k === 'radar') {
    const cx = 256, cy = 160, r = 110; g.globalAlpha = .5; for (let i = 1; i <= 3; i++) { g.beginPath(); g.arc(cx, cy, r * i / 3, 0, 7); g.stroke(); }
    g.globalAlpha = 1; const a = t * 2 + s.seed; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.stroke();
    g.fillStyle = '#ff2d3d'; for (let i = 0; i < 5; i++) { const b = i * 1.3 + s.seed; g.globalAlpha = .3 + .7 * Math.max(0, Math.cos(a - b)); g.fillRect(cx + Math.cos(b) * r * (.3 + i * .13) - 4, cy + Math.sin(b) * r * (.3 + i * .13) - 4, 8, 8); }
  } else if (k === 'id') {
    g.globalAlpha = .9; g.strokeRect(24, 56, 150, 190); g.beginPath(); g.arc(99, 130, 38, 0, 7); g.stroke(); g.beginPath(); g.arc(99, 245, 70, Math.PI * 1.15, Math.PI * 1.85); g.stroke();
    g.font = '15px "JetBrains Mono", monospace'; ['SOGGETTO: ████████', 'LIVELLO: OMEGA', 'ACCESSO: CONSENTITO', 'BIOMETRIA: 99.7%'].forEach((l, i) => { g.fillStyle = i === 2 ? '#3dffb4' : col; g.fillText(l, 196, 90 + i * 34); });
    g.fillStyle = col; g.globalAlpha = .4; g.fillRect(196, 225, 290 * ((t * .3 + s.seed) % 1), 10);
  } else if (k === 'net') {
    const P = s.pts; g.globalAlpha = .35; for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) if (Math.hypot(P[i][0] - P[j][0], P[i][1] - P[j][1]) < 90) { g.beginPath(); g.moveTo(P[i][0], P[i][1]); g.lineTo(P[j][0], P[j][1]); g.stroke(); }
    g.globalAlpha = 1; P.forEach((p, i) => { g.fillStyle = (i + (t * 3 | 0)) % 7 ? col : '#ff7a1a'; g.fillRect(p[0] - 3, p[1] - 3, 6, 6); });
  }
  g.globalAlpha = 1; s.tex.needsUpdate = true;
}
const TITLES = ['SIGINT // FLUSSO', 'THREAT MAP', 'EVA-CORE', 'PERIMETRO', 'TRAFFICO RETE', 'ACCESSO', 'RETE NEURALE', 'TARGET LOCK', 'OSINT FEED', 'TELEMETRIA'];
function screen(w, h, kind, col = '#00e5ff') {
  const c = document.createElement('canvas'); c.width = 512; c.height = 288;
  const s = { g: c.getContext('2d'), tex: new THREE.CanvasTexture(c), kind: kind || pick(KINDS), col, seed: Math.random() * 10 | 0, title: pick(TITLES), pts: Array.from({ length: 22 }, () => [R(30, 480), R(50, 270)]) };
  s.tex.colorSpace = THREE.SRGBColorSpace; drawScreen(s, 0); screens.push(s);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: s.tex, transparent: true, opacity: .92, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }));
  const edge = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.PlaneGeometry(w * 1.04, h * 1.06)), lmat(C.cy, .7)); m.add(edge);
  return m;
}

/* ===================== pavimento globale ===================== */
const grid = new THREE.GridHelper(420, 210, 0x1e6bff, 0x0d2244); grid.position.set(0, 0, -100); grid.material.transparent = true; grid.material.opacity = .55; add(grid);

/* ===================== 1 · ACCESSO: parete, porta blindata, scanner ===================== */
const DOOR_Y = 2.25;
{
  const shape = new THREE.Shape(); shape.moveTo(-18, 0); shape.lineTo(18, 0); shape.lineTo(18, 13); shape.lineTo(-18, 13); shape.lineTo(-18, 0);
  const hole = new THREE.Path(); hole.absarc(0, DOOR_Y, 3.3, 0, Math.PI * 2, true); shape.holes.push(hole);
  add(new THREE.Mesh(new THREE.ShapeGeometry(shape, 64), new THREE.MeshBasicMaterial({ color: 0x050910 })));
  const ring = (r, c, o) => { const l = loop(circle(r, 0, 128).map(v => new THREE.Vector3(v.x, v.z + DOOR_Y, .02)), c, o); return add(l); };
  ring(3.35, C.cy, 1); ring(3.75, C.bl, .6); ring(4.4, C.cy, .25);
  const ticks = []; for (let k = 0; k < 72; k++) { const a = k / 72 * Math.PI * 2, r1 = 3.8, r2 = k % 6 ? 4.0 : 4.3; ticks.push(Math.cos(a) * r1, DOOR_Y + Math.sin(a) * r1, .03, Math.cos(a) * r2, DOOR_Y + Math.sin(a) * r2, .03); }
  add(lineSeg(ticks, C.cy, .7));
  const pan = []; for (const s of [-1, 1]) { boxEdges(pan, s * 9, 4.5, 0, 6, 9, .1); boxEdges(pan, s * 9, 4.5, 0, 5.4, 8.4, .1); } add(lineSeg(pan, C.bl, .35));
  for (const s of [-1, 1]) { const sc = screen(4.6, 2.6, s < 0 ? 'id' : 'radar'); sc.position.set(s * 9, 5.6, .06); add(sc); const sc2 = screen(4.6, 2.6, s < 0 ? 'code' : 'bars'); sc2.position.set(s * 9, 2.4, .06); add(sc2); }
  // insegna
  const c = document.createElement('canvas'); c.width = 1024; c.height = 128; const g = c.getContext('2d');
  g.fillStyle = '#ff2d3d'; g.font = '600 44px "JetBrains Mono", monospace'; g.textAlign = 'center'; g.fillText('SETTORE 7  ·  ACCESSO RISERVATO', 512, 60);
  g.fillStyle = '#00e5ff'; g.font = '24px "JetBrains Mono", monospace'; g.fillText('LIVELLO OMEGA · PERSONALE AUTORIZZATO', 512, 106);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(9, 1.125), new THREE.MeshBasicMaterial({ map: tx, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); sign.position.set(0, 7.3, .05); add(sign);
  // segnaletica a terra
  const chev = []; for (let z = 3; z < 16; z += 1.6) chev.push(-1, .01, z + .6, 0, .01, z, 0, .01, z, 1, .01, z + .6);
  add(lineSeg(chev, C.or, .8));
  const edgeL = []; for (const x of [-2.6, 2.6]) edgeL.push(x, .01, 0, x, .01, 18); add(lineSeg(edgeL, C.cy, .7));
}
// porta blindata in due metà
const doorHalves = [];
for (const s of [-1, 1]) {
  const grp = new THREE.Group(); grp.position.set(0, DOOR_Y, 0);
  const geo = new THREE.CircleGeometry(3.28, 64, s < 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI);
  grp.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x08101c, side: THREE.DoubleSide })));
  const arc = (r, o, c) => { const pts = []; for (let k = 0; k <= 48; k++) { const a = (s < 0 ? Math.PI / 2 : -Math.PI / 2) + k / 48 * Math.PI; pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, .04)); } grp.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), lmat(c, o))); };
  arc(3.1, .9, C.cy); arc(2.3, .55, C.bl); arc(1.4, .8, C.cy); arc(.6, .9, C.or);
  const rad = []; for (let k = 1; k < 6; k++) { const a = (s < 0 ? Math.PI / 2 : -Math.PI / 2) + k / 6 * Math.PI; rad.push(Math.cos(a) * .6, Math.sin(a) * .6, .04, Math.cos(a) * 3.1, Math.sin(a) * 3.1, .04); }
  rad.push(0, -3.25, .05, 0, 3.25, .05);
  grp.add(lineSeg(rad, C.cy, .55));
  doorHalves.push({ grp, s }); add(grp);
}
// scanner laser
const laser = new THREE.Group(); add(laser);
const laserLines = [];
for (let i = 0; i < 9; i++) { const l = lineSeg([-3.2, 0, 0, 3.2, 0, 0], C.rd, .9); l.userData.o = i / 9; laser.add(l); laserLines.push(l); }
const laserV = lineSeg([0, 0, 0, 0, 4.6, 0], C.rd, .8); laser.add(laserV);
laser.position.set(0, 0, 4.5);

/* ===================== 2 · CORRIDOIO ESAGONALE ===================== */
const HEX_R = 2.7, HEX_CY = HEX_R * Math.sin(Math.PI / 3);
const hex = (z, r = HEX_R) => Array.from({ length: 6 }, (_, k) => new THREE.Vector3(Math.cos(k * Math.PI / 3) * r, HEX_CY + Math.sin(k * Math.PI / 3) * r, z));
function corridor(z0, z1, step) {
  const ribs = [], strips = [];
  for (let z = z0; z >= z1; z -= step) {
    const h = hex(z), h2 = hex(z, HEX_R * .93);
    for (let k = 0; k < 6; k++) { const a = h[k], b = h[(k + 1) % 6]; ribs.push(a.x, a.y, a.z, b.x, b.y, b.z); const c = h2[k], d = h2[(k + 1) % 6]; ribs.push(c.x, c.y, c.z, d.x, d.y, d.z); }
  }
  for (let k = 0; k < 6; k++) { const a = hex(z0)[k], b = hex(z1)[k]; strips.push(a.x, a.y, a.z, b.x, b.y, b.z); }
  add(lineSeg(ribs, C.bl, .5)); add(lineSeg(strips, C.cy, .9));
  // pannelli di luce sul soffitto
  const lights = []; for (let z = z0 - step / 2; z >= z1; z -= step) lights.push(-.5, HEX_CY * 2 - .02, z, .5, HEX_CY * 2 - .02, z);
  add(lineSeg(lights, C.wh, .9));
}
corridor(-0.5, -60, 3);
for (let z = -8, i = 0; z > -58; z -= 7, i++) {
  const s = i % 2 ? 1 : -1, sc = screen(1.7, .96);
  sc.position.set(s * 2.05, 2.0, z); sc.rotation.y = s < 0 ? Math.PI / 2 - .45 : -(Math.PI / 2 - .45); add(sc);
}
// flusso di dati sulle pareti
const DATA_N = mobile ? 700 : 1500;
const dataPos = new Float32Array(DATA_N * 3), dataCol = new Float32Array(DATA_N * 3), dataSpd = new Float32Array(DATA_N);
for (let i = 0; i < DATA_N; i++) {
  const k = Math.random() * 6 | 0, f = Math.random(), h = hex(0, HEX_R * .97), a = h[k], b = h[(k + 1) % 6];
  dataPos[i * 3] = a.x + (b.x - a.x) * f; dataPos[i * 3 + 1] = a.y + (b.y - a.y) * f; dataPos[i * 3 + 2] = R(-60, 0);
  const c = new THREE.Color(Math.random() < .12 ? C.or : Math.random() < .5 ? C.cy : C.bl); dataCol.set([c.r, c.g, c.b], i * 3); dataSpd[i] = R(4, 14);
}
const dataGeo = new THREE.BufferGeometry(); dataGeo.setAttribute('position', new THREE.BufferAttribute(dataPos, 3)); dataGeo.setAttribute('color', new THREE.BufferAttribute(dataCol, 3));
add(new THREE.Points(dataGeo, pmat(.07)));

/* ===================== 3 · SALA SERVER ===================== */
{
  const e = []; boxEdges(e, 0, 3.5, -77, 30, 7, 30); add(lineSeg(e, C.bl, .45));
  const cl = []; for (let x = -12; x <= 12; x += 4) cl.push(x, 6.95, -63, x, 6.95, -91); add(lineSeg(cl, C.cy, .55));
  const xs = [-12, -9, -6, -3, 3, 6, 9, 12], zs = []; for (let z = -64.5; z >= -89.5; z -= 1) zs.push(z);
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(.8, 2.2, .92), dark, xs.length * zs.length);
  const m = new THREE.Matrix4(); let n = 0; const edges = [];
  for (const x of xs) for (const z of zs) { m.makeTranslation(x, 1.1, z); inst.setMatrixAt(n++, m); boxEdges(edges, x, 1.1, z, .8, 2.2, .92); }
  add(inst); add(lineSeg(edges, C.bl, .5));
  const leds = []; for (const x of xs) for (const z of zs) for (const s of [-1, 1]) for (let r = 0; r < 7; r++) for (let c = 0; c < 2; c++) leds.push([x + s * .41, .35 + r * .27, z - .2 + c * .4]);
  const P = new Float32Array(leds.length * 3), base = new Float32Array(leds.length * 3), cur = new Float32Array(leds.length * 3);
  const pal = [C.gr, C.cy, C.cy, C.bl, C.or, C.gr]; leds.forEach((p, i) => { P.set(p, i * 3); const c = new THREE.Color(Math.random() < .03 ? C.rd : pick(pal)); base.set([c.r, c.g, c.b], i * 3); });
  cur.set(base);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(cur, 3));
  add(new THREE.Points(g, pmat(.09)));
  LEDS = { g, base, cur, n: leds.length };
  for (const [x, z, ry] of [[-14.9, -70, Math.PI / 2], [-14.9, -82, Math.PI / 2], [14.9, -72, -Math.PI / 2], [14.9, -84, -Math.PI / 2]]) { const sc = screen(5, 2.8); sc.position.set(x, 4.2, z); sc.rotation.y = ry; add(sc); }
}

/* ===================== 4 · WAR ROOM ===================== */
const WR = new THREE.Vector3(0, 0, -110);
const globe = new THREE.Group(); globe.position.set(WR.x, 2.9, WR.z); add(globe);
{
  for (const [r, y, c, o] of [[14, .01, C.cy, .7], [14, 7, C.bl, .5], [11, .01, C.bl, .35], [6, .01, C.cy, .45]]) { const l = loop(circle(r, y, 160), c, o); l.position.copy(WR); add(l); }
  const v = []; for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; v.push(Math.cos(a) * 14, 0, Math.sin(a) * 14, Math.cos(a) * 14, 7, Math.sin(a) * 14); }
  const vl = lineSeg(v, C.bl, .3); vl.position.copy(WR); add(vl);
  const table = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.7, .9, 72), dark); table.position.set(WR.x, .45, WR.z); add(table);
  for (const [r, c, o] of [[3.4, C.cy, 1], [2.7, C.bl, .6], [1.9, C.cy, .5]]) { const l = loop(circle(r, .92, 128), c, o); l.position.copy(WR); add(l); }
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.8, .35, 2, 48, 1, true), new THREE.MeshBasicMaterial({ color: C.cy, transparent: true, opacity: .07, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false }));
  beam.position.set(WR.x, 1.9, WR.z); add(beam);
  // globo olografico
  const N = 1100, gp = new Float32Array(N * 3), gc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const y = 1 - i / (N - 1) * 2, r = Math.sqrt(1 - y * y), th = i * 2.399963; gp.set([Math.cos(th) * r * 1.45, y * 1.45, Math.sin(th) * r * 1.45], i * 3); const c = new THREE.Color(C.cy).multiplyScalar(.5 + Math.random() * .5); gc.set([c.r, c.g, c.b], i * 3); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(gp, 3)); gg.setAttribute('color', new THREE.BufferAttribute(gc, 3));
  globe.add(new THREE.Points(gg, pmat(.06)));
  const eq = loop(circle(1.75, 0, 128), C.cy, .6); globe.add(eq);
  const eq2 = loop(circle(1.95, 0, 128), C.or, .5); eq2.rotation.x = .5; globe.add(eq2);
  // rotte
  const ll = (la, lo) => { const a = la * Math.PI / 180, b = lo * Math.PI / 180; return new THREE.Vector3(Math.cos(a) * Math.sin(b), Math.sin(a), Math.cos(a) * Math.cos(b)).multiplyScalar(1.45); };
  const home = ll(41.9, 12.5);
  for (const [la, lo] of [[51.5, 0], [38.9, -77], [25.2, 55.3], [1.3, 103.8], [35.7, 139.7], [59.3, 18], [-33.9, 151]]) {
    const t = ll(la, lo), mid = home.clone().add(t).multiplyScalar(.5).normalize().multiplyScalar(1.45 + home.distanceTo(t) * .35);
    const cv = new THREE.QuadraticBezierCurve3(home, mid, t); globe.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(cv.getPoints(40)), lmat(Math.random() < .3 ? C.rd : C.cy, .85)));
  }
  const hm = new THREE.Mesh(new THREE.SphereGeometry(.06, 12, 12), new THREE.MeshBasicMaterial({ color: C.rd })); hm.position.copy(home); globe.add(hm);
  // muro di schermi
  for (const deg of [32, 60, 88, 116, 144, -32, -60, -88, -116, -144]) {
    const a = deg * Math.PI / 180, sc = screen(4.4, 2.5, null, Math.abs(deg) > 100 ? '#ff7a1a' : '#00e5ff');
    sc.position.set(WR.x + Math.sin(a) * 12.6, 3.4, WR.z + Math.cos(a) * 12.6); sc.lookAt(WR.x, 3.4, WR.z); add(sc);
  }
  // postazioni
  const st = []; for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2 + .2; boxEdges(st, WR.x + Math.cos(a) * 6.5, .5, WR.z + Math.sin(a) * 6.5, 1.4, 1, .7); } add(lineSeg(st, C.bl, .6));
}
corridor(-124, -139, 3);

/* ===================== 5 · LAB IA: rete neurale ===================== */
const NN = mobile ? 120 : 190, nodes = [];
for (let i = 0; i < NN; i++) nodes.push(new THREE.Vector3(R(-8, 8), R(.8, 8.5), R(-143, -175)));
const adj = nodes.map(() => []);
{
  const e = []; boxEdges(e, 0, 5, -159, 22, 10, 36); add(lineSeg(e, C.bl, .35));
  const seg = [];
  nodes.forEach((a, i) => { nodes.map((b, j) => [a.distanceToSquared(b), j]).sort((x, y) => x[0] - y[0]).slice(1, 4).forEach(([, j]) => { if (!adj[i].includes(j)) { adj[i].push(j); adj[j].push(i); seg.push(a.x, a.y, a.z, nodes[j].x, nodes[j].y, nodes[j].z); } }); });
  add(lineSeg(seg, C.bl, .4));
  const P = new Float32Array(NN * 3), Cc = new Float32Array(NN * 3);
  nodes.forEach((n, i) => { P.set([n.x, n.y, n.z], i * 3); const c = new THREE.Color(Math.random() < .12 ? C.or : C.cy); Cc.set([c.r, c.g, c.b], i * 3); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  add(new THREE.Points(g, pmat(.26)));
  for (const [x, y, z, ry] of [[-10.9, 4, -150, Math.PI / 2], [10.9, 4, -158, -Math.PI / 2], [-10.9, 4, -167, Math.PI / 2], [10.9, 4, -170, -Math.PI / 2]]) { const sc = screen(4.6, 2.6, pick(['net', 'graph', 'code'])); sc.position.set(x, y, z); sc.rotation.y = ry; add(sc); }
}
const SIG = mobile ? 50 : 90, sigPos = new Float32Array(SIG * 3), sigCol = new Float32Array(SIG * 3), sigs = [];
for (let i = 0; i < SIG; i++) { const a = Math.random() * NN | 0; sigs.push({ a, b: pick(adj[a].length ? adj[a] : [0]), t: Math.random(), v: R(.6, 1.6) }); const c = new THREE.Color(Math.random() < .2 ? C.or : C.wh); sigCol.set([c.r, c.g, c.b], i * 3); }
const sigGeo = new THREE.BufferGeometry(); sigGeo.setAttribute('position', new THREE.BufferAttribute(sigPos, 3)); sigGeo.setAttribute('color', new THREE.BufferAttribute(sigCol, 3));
add(new THREE.Points(sigGeo, pmat(.2)));

/* ===================== 6 · CORE / EVA ===================== */
const CORE = new THREE.Vector3(0, 3.4, -196);
const core = new THREE.Group(); core.position.copy(CORE); add(core);
const rings = [];
{
  core.add(new THREE.Mesh(new THREE.SphereGeometry(1, 32, 32), new THREE.MeshBasicMaterial({ color: 0xffb070 })));
  const ico = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(1.7, 1)), lmat(C.cy, .9)); core.add(ico); rings.push([ico, .3, .5, 0]);
  [[2.7, C.or, .9], [3.5, C.rd, .8], [4.4, C.cy, .7], [5.4, C.bl, .5]].forEach(([r, c, o], i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(r, .025 + (i === 0 ? .02 : 0), 8, 160), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, blending: THREE.AdditiveBlending }));
    t.rotation.set(R(0, 3), R(0, 3), 0); core.add(t); rings.push([t, R(-.6, .6), R(-.6, .6), R(-.3, .3)]);
  });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, 16, 16, 1, true), new THREE.MeshBasicMaterial({ color: C.or, transparent: true, opacity: .5, blending: THREE.AdditiveBlending, depthWrite: false })); beam.position.y = 4.6; core.add(beam);
  for (const r of [3, 5, 7, 9]) { const l = loop(circle(r, .02, 128), r === 5 ? C.or : C.cy, .55); l.position.set(CORE.x, 0, CORE.z); add(l); }
  const e = []; boxEdges(e, 0, 6, -193, 26, 12, 22); add(lineSeg(e, C.bl, .35));
}
const ON = mobile ? 300 : 600, orbP = new Float32Array(ON * 3), orbC = new Float32Array(ON * 3), orbD = [];
for (let i = 0; i < ON; i++) { orbD.push([R(2, 7), R(0, Math.PI * 2), R(-1.2, 1.2), R(.2, .8)]); const c = new THREE.Color(Math.random() < .5 ? C.or : C.cy); orbC.set([c.r, c.g, c.b], i * 3); }
const orbGeo = new THREE.BufferGeometry(); orbGeo.setAttribute('position', new THREE.BufferAttribute(orbP, 3)); orbGeo.setAttribute('color', new THREE.BufferAttribute(orbC, 3));
const orbit = new THREE.Points(orbGeo, pmat(.08)); orbit.position.copy(CORE); add(orbit);

/* polvere sospesa lungo tutto il percorso */
{
  const N = mobile ? 900 : 2000, P = new Float32Array(N * 3), Cc = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { P.set([R(-14, 14), R(0, 8), R(-205, 18)], i * 3); const v = R(.15, .45); Cc.set([v * .6, v * .8, v], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('color', new THREE.BufferAttribute(Cc, 3));
  add(new THREE.Points(g, pmat(.05)));
}

/* ===================== percorso del drone ===================== */
const K = [
  [[0, 1.7, 17], [0, 2.1, 0]],
  [[0, 1.8, 8], [0, 2.1, -4]],
  [[0, 1.8, -2], [0, 1.9, -20]],
  [[.7, 2.0, -20], [-.3, 1.7, -40]],
  [[-.5, 1.6, -42], [0, 1.8, -62]],
  [[0, 2.6, -61], [3.5, 1.4, -74]],
  [[4.5, 1.5, -71], [4.5, 1.6, -90]],
  [[2.2, 3.7, -88], [0, 1.8, -110]],
  [[0, 3.3, -97.5], [0, 2.4, -110]],
  [[-9, 3.6, -106], [0, 2.5, -110]],
  [[-6, 2.8, -117.5], [0, 2.4, -110]],
  [[0, 2.1, -124], [0, 2.1, -145]],
  [[0, 2.6, -141], [.5, 3.2, -160]],
  [[.6, 3.6, -159], [0, 3.3, -180]],
  [[0, 3.2, -177], [0, 3.4, -196]],
  [[0, 3.3, -184], [0, 3.4, -196]],
];
const posCurve = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[0])), false, 'centripetal');
const tgtCurve = new THREE.CatmullRomCurve3(K.map(k => new THREE.Vector3(...k[1])), false, 'centripetal');

/* ===================== post-produzione ===================== */
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 1.1, .55, .08);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const fx = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uTime: { value: 0 }, uGlitch: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) }, uFade: { value: 0 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float uTime, uGlitch, uFade; uniform vec2 uRes; varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv = vUv, c = uv - .5;
      float row = floor(uv.y * 48. + floor(uTime * 24.) * 7.);
      float band = step(1. - uGlitch * .35, h(vec2(row, floor(uTime * 24.))));
      uv.x += band * (h(vec2(row, 1.)) - .5) * .08 * uGlitch;
      float ab = .0035 + dot(c, c) * .018 + uGlitch * .014;
      vec3 col = vec3(texture2D(tDiffuse, uv + c * ab).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - c * ab).b);
      col *= .9 + .1 * sin(uv.y * uRes.y * 1.6);
      col += (h(uv * uRes + uTime) - .5) * .06;
      col *= smoothstep(1.15, .3, length(c * vec2(1.05, 1.25)));
      col = mix(col, col * vec3(.86, 1.02, 1.16), .35);
      col += band * uGlitch * vec3(.0, .08, .1);
      col *= 1. - uFade;
      gl_FragColor = vec4(col, 1.);
    }`
});
composer.addPass(fx);

/* ===================== HUD ===================== */
const $ = s => stage.querySelector(s);
const hud = { tc: $('#hud-tc'), sec: $('#hud-sec'), lvl: $('#hud-lvl'), dep: $('#hud-dep'), xyz: $('#hud-xyz'), spd: $('#hud-spd'), bar: $('#hud-bar i'), dot: $('#hud-dot'), fov: $('#hud-fov'), pct: $('#hud-pct') };
const chapters = [...stage.querySelectorAll('.ch')];
const ticks = [...stage.querySelectorAll('.hud-steps li')];
const BOUNDS = [0, .13, .3, .47, .7, .86, 1.01];
const NAMES = ['ACCESSO', 'CORRIDOIO', 'SALA SERVER', 'WAR ROOM', 'LAB IA', 'CORE'];
// minimappa
{
  const pts = posCurve.getPoints(200), xs = pts.map(p => p.x), zs = pts.map(p => p.z);
  const minX = -15, maxX = 15, minZ = Math.min(...zs), maxZ = Math.max(...zs);
  const map = (x, z) => [10 + (x - minX) / (maxX - minX) * 60, 6 + (maxZ - z) / (maxZ - minZ) * 148];
  $('#hud-path').setAttribute('points', pts.map(p => map(p.x, p.z).map(v => v.toFixed(1)).join(',')).join(' '));
  hud.map = map;
  const rooms = [[0, -77, 30, 30], [0, -110, 28, 28], [0, -159, 22, 36], [0, -193, 26, 22]];
  $('#hud-rooms').innerHTML = rooms.map(([x, z, w, d]) => { const [a, b] = map(x - w / 2, z + d / 2), [c2, e] = map(x + w / 2, z - d / 2); return `<rect x="${a}" y="${b}" width="${c2 - a}" height="${e - b}"/>`; }).join('');
}
const GL = '!<>-_/[]{}=+*^?#01ΔΣΩ';
const scramble = el => { const o = el.dataset.t || (el.dataset.t = el.textContent); const t0 = performance.now(); const st = t => { const p = Math.min(1, (t - t0) / 600), k = o.length * p | 0; el.textContent = o.slice(0, k) + [...o.slice(k)].map(c => c === ' ' ? ' ' : GL[Math.random() * GL.length | 0]).join(''); if (p < 1) requestAnimationFrame(st); }; requestAnimationFrame(st); };

/* ===================== ciclo ===================== */
let W = 1, H = 1;
function resize() {
  W = stage.clientWidth; H = stage.clientHeight;
  renderer.setSize(W, H, false); composer.setSize(W, H); composer.setPixelRatio(DPR);
  bloom.resolution.set(W * (mobile ? .35 : .5), H * (mobile ? .35 : .5));
  camera.aspect = W / H; camera.fov = W < H ? 78 : 62; camera.updateProjectionMatrix();
  fx.uniforms.uRes.value.set(W * DPR, H * DPR);
}
resize(); addEventListener('resize', resize);

let target = 0, cur = 0, prevCur = 0, chap = -1, glitch = 0, running = false, last = performance.now(), mx = 0, my = 0, smx = 0, smy = 0;
const FORCED = new URLSearchParams(location.search).get('flyp');
const readScroll = () => { if (FORCED !== null) { target = +FORCED; return; } const r = sec.getBoundingClientRect(); target = Math.min(1, Math.max(0, -r.top / (r.height - innerHeight))); };
addEventListener('scroll', readScroll, { passive: true }); readScroll(); cur = target;
if (!mobile) addEventListener('pointermove', e => { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const P = new THREE.Vector3(), T = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
let fpsAcc = 0, fpsN = 0, degraded = false, scrTimer = 0;

function frame(now) {
  if (!running) return;
  const dt = Math.min(.05, (now - last) / 1000); last = now; const t = now / 1000;
  cur += (target - cur) * (1 - Math.exp(-dt * 3.2));
  const vel = (cur - prevCur) / Math.max(dt, 1e-3); prevCur = cur;
  const u = Math.min(.9999, Math.max(0, cur));
  posCurve.getPointAt(u, P); tgtCurve.getPoint(posCurve.getUtoTmapping(u), T);
  smx += (mx - smx) * .05; smy += (my - smy) * .05;
  P.y += Math.sin(t * 1.4) * .035; P.x += Math.sin(t * .9) * .025;
  T.x += smx * 2.2; T.y -= smy * 1.2;
  camera.position.copy(P); camera.up.copy(UP); camera.lookAt(T);
  camera.rotateZ(Math.sin(t * .6) * .006 - THREE.MathUtils.clamp(vel * .02, -.04, .04) * Math.sign(T.x - P.x || 1));

  // porta e scanner
  const open = ss(.03, .085, cur);
  doorHalves.forEach(d => { d.grp.position.x = d.s * open * 3.5; });
  laserLines.forEach(l => { l.position.y = ((l.userData.o + t * .35) % 1) * 4.5; l.material.opacity = .9 * (1 - open * .8); });
  laserV.position.x = Math.sin(t * 1.7) * 3; laserV.material.opacity = .8 * (1 - open);
  // flusso dati
  for (let i = 0; i < DATA_N; i++) { let z = dataPos[i * 3 + 2] + dataSpd[i] * dt; if (z > 0) z -= 60; dataPos[i * 3 + 2] = z; }
  dataGeo.attributes.position.needsUpdate = true;
  // led dei server
  const L = LEDS; for (let k = 0; k < 60; k++) { const i = Math.random() * L.n | 0, on = Math.random() < .7 ? 1 : .08; L.cur[i * 3] = L.base[i * 3] * on; L.cur[i * 3 + 1] = L.base[i * 3 + 1] * on; L.cur[i * 3 + 2] = L.base[i * 3 + 2] * on; } L.g.attributes.color.needsUpdate = true;
  // globo, segnali, core
  globe.rotation.y = t * .25;
  for (let i = 0; i < SIG; i++) { const s = sigs[i]; s.t += s.v * dt; if (s.t >= 1) { s.a = s.b; s.b = pick(adj[s.a].length ? adj[s.a] : [0]); s.t = 0; } const a = nodes[s.a], b = nodes[s.b]; sigPos[i * 3] = a.x + (b.x - a.x) * s.t; sigPos[i * 3 + 1] = a.y + (b.y - a.y) * s.t; sigPos[i * 3 + 2] = a.z + (b.z - a.z) * s.t; }
  sigGeo.attributes.position.needsUpdate = true;
  rings.forEach(([m, a, b, c]) => { m.rotation.x += a * dt; m.rotation.y += b * dt; m.rotation.z += c * dt; });
  core.children[0].scale.setScalar(1 + Math.sin(t * 3) * .06);
  for (let i = 0; i < ON; i++) { const d = orbD[i]; d[1] += d[3] * dt; orbP[i * 3] = Math.cos(d[1]) * d[0]; orbP[i * 3 + 1] = d[2] + Math.sin(d[1] * 2) * .3; orbP[i * 3 + 2] = Math.sin(d[1]) * d[0]; }
  orbGeo.attributes.position.needsUpdate = true;
  // schermi: ridisegno a rotazione
  scrTimer += dt; if (scrTimer > .09) { scrTimer = 0; for (let k = 0; k < 3; k++) drawScreen(pick(screens), t); }

  // capitoli + HUD
  let c = 0; while (c < 5 && cur >= BOUNDS[c + 1]) c++;
  if (c !== chap) {
    if (chap !== -1) glitch = 1;
    chap = c;
    chapters.forEach((el, i) => el.classList.toggle('act', i === c));
    ticks.forEach((el, i) => { el.classList.toggle('act', i === c); el.classList.toggle('done', i < c); });
    hud.sec.textContent = NAMES[c]; scramble(hud.sec); hud.lvl.textContent = `${c + 1}/6`;
    const h = chapters[c].querySelector('h3'); if (h) scramble(h);
  }
  glitch *= Math.exp(-dt * 3.5);
  fx.uniforms.uGlitch.value = glitch + Math.abs(vel) * .02;
  fx.uniforms.uTime.value = t;
  fx.uniforms.uFade.value = ss(.975, 1, cur) * .85;
  hud.tc.textContent = new Date().toISOString().slice(11, 22);
  hud.dep.textContent = `-${Math.max(0, -P.z).toFixed(1)} m`;
  hud.xyz.textContent = `X ${P.x.toFixed(2)}  Y ${P.y.toFixed(2)}  Z ${P.z.toFixed(1)}`;
  hud.spd.textContent = `${(Math.abs(vel) * 210).toFixed(1)} m/s`;
  hud.pct.textContent = String(Math.round(cur * 100)).padStart(3, '0') + '%';
  hud.bar.style.transform = `scaleY(${cur})`;
  const [mxp, myp] = hud.map(P.x, P.z); hud.dot.setAttribute('cx', mxp); hud.dot.setAttribute('cy', myp);
  const ang = Math.atan2(T.x - P.x, -(T.z - P.z)) * 180 / Math.PI; hud.fov.setAttribute('transform', `translate(${mxp} ${myp}) rotate(${ang})`);

  composer.render(dt);

  // controllo prestazioni: se il dispositivo fatica, riduco la qualità
  if (!degraded) { fpsAcc += dt; fpsN++; if (fpsAcc > 2.5) { if (fpsN / fpsAcc < 34) { degraded = true; DPR = Math.max(.75, DPR * .65); bloom.strength = .8; resize(); } fpsAcc = 0; fpsN = 0; } }
  requestAnimationFrame(frame);
}
new IntersectionObserver(([e]) => { const was = running; running = e.isIntersecting; if (running && !was) { last = performance.now(); requestAnimationFrame(frame); } }, { rootMargin: '100px' }).observe(sec);
document.fonts && document.fonts.ready.then(() => screens.forEach(s => drawScreen(s, 0)));
