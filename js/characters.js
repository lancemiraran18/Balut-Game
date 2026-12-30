import * as THREE from 'three';
import { face } from './faces.js';
import { sculpt, strands } from './sculpt.js';

const pick = a => a[Math.random() * a.length | 0];
const cap = (r, len) => new THREE.CapsuleGeometry(r, len, 4, 10).translate(0, -len / 2, 0); // hangs from its joint
const G = {
  thigh: cap(0.078, 0.36), shin: cap(0.055, 0.36), upper: cap(0.052, 0.25), fore: cap(0.038, 0.24),
  torso: new THREE.LatheGeometry([[0, 0], [0.16, 0], [0.145, 0.17], [0.175, 0.4], [0.2, 0.52], [0.15, 0.6], [0.05, 0.64]].map(p => new THREE.Vector2(...p)), 16).scale(1, 1, 0.68),
  hips: new THREE.SphereGeometry(0.14, 14, 10).scale(1, 0.8, 0.7),
  neck: new THREE.CylinderGeometry(0.05, 0.062, 0.12, 10),
  head: new THREE.SphereGeometry(0.16, 40, 28).scale(0.9, 1.07, 0.95),
  nose: new THREE.ConeGeometry(0.022, 0.055, 8), ear: new THREE.SphereGeometry(0.03, 8, 8).scale(0.45, 1, 0.8),
  hair: new THREE.SphereGeometry(0.17, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.34).scale(0.92, 1.08, 0.98),
  back: new THREE.SphereGeometry(0.168, 20, 16, Math.PI, Math.PI, Math.PI * 0.2, Math.PI * 0.6).scale(0.92, 1.07, 0.97),
  hand: new THREE.SphereGeometry(0.043, 8, 8).scale(0.7, 1.3, 0.9),
  foot: new THREE.CapsuleGeometry(0.048, 0.12, 4, 8).rotateX(Math.PI / 2).scale(1, 0.7, 1),
  blob: new THREE.CircleGeometry(0.36, 20).rotateX(-Math.PI / 2),
};
function faceTexture(type, skin, kind) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = skin; g.fillRect(0, 0, 1024, 512);
  const oval = (x, y, rx, ry, color) => { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
  const line = (x1, y1, x2, y2, w, color) => { g.strokeStyle = color; g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
  for (const x of [220, 292]) { // the face is centred on x 256
    line(x - 22, 214, x + 22, 212, 7, '#23140c');
    oval(x, 238, 26, 17, '#e9e2d6');
    oval(x, 238, 15, 15, '#170c06');
    // Isko's reflection: upside down means aswang
    g.save(); g.translate(x, 238); if (type === 'aswang') g.rotate(Math.PI);
    oval(0, -7, 4.5, 4.5, '#ffd9a0');
    g.beginPath(); g.moveTo(-9, 10); g.lineTo(9, 10); g.lineTo(0, -4); g.fill();
    g.restore();
  }
  const shade = 'rgba(60,30,15,.7)';
  line(256, 252, 249, 275, 4, shade); line(249, 275, 263, 276, 4, shade);
  if (type !== 'engkanto') for (const x of [249, 263]) line(x, 286, x, 306, 4, shade); // philtrum
  line(232, 320, 280, 320, 8, '#6e2f28');
  for (const x of [205, 307]) { const b = g.createRadialGradient(x, 285, 0, x, 285, 30); b.addColorStop(0, '#b0453a55'); b.addColorStop(1, '#b0453a00'); g.fillStyle = b; g.fillRect(x - 30, 255, 60, 60); }
  for (const x of [220, 292]) { line(x - 24, 227, x, 219, 3, shade); line(x, 219, x + 24, 227, 3, shade); line(x - 18, 260, x + 16, 259, 2, 'rgba(60,30,15,.25)'); }
  oval(256, 317, 20, 5, '#8e453c'); oval(256, 327, 18, 6, '#a5574b'); line(234, 321, 278, 321, 3, '#4a1f1a');
  if (kind === 'lola') { for (const y of [168, 184, 199]) line(212, y, 300, y + 3, 2, shade); for (const s of [-1, 1]) line(256 + s * 24, 290, 256 + s * 42, 334, 2, shade); }
  if (/tsuper|lasing|magsasaka/.test(kind)) for (let i = 0; i < 500; i++) oval(214 + Math.random() * 84, 298 + Math.random() * 62, 1, 1, 'rgba(30,20,15,.45)');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

// one continuous skinned body per outfit plus a sculpted head, so there are no visible joints
const BONES = [[-1, [0, 0.93, 0]], [0, [0, 1.05, 0]], [1, [0, 1.56, 0]]];
for (const s of [-1, 1]) { const n = BONES.length; BONES.push([0, [s * 0.085, 0.9, 0]], [n, [s * 0.09, 0.5, 0]], [1, [s * 0.19, 1.4, 0]], [n + 2, [s * 0.245, 1.13, 0]]); }
// each neighbour keeps one look: skin, shirt. Fewer unique bodies also means fewer build hitches.
const LOOKS = { lola: ['#b98058', 0x6b4a6e], tsuper: ['#a46e48', 0x2f4f6f], bata: ['#c8946a', 0xf1efe6], magsasaka: ['#a46e48', 0x5a6b3a], tindera: ['#c8946a', 0x8a3b2e], lasing: ['#b98058', 0xe9e6dd] };
function outfit(kind, skin, shirt) {
  const pants = kind === 'bata' ? 0x2a4a8a : kind === 'magsasaka' ? 0x5a4a32 : 0x2b2b33, shin = /tsuper|bata|lasing|lola/.test(kind) ? skin : pants;
  const P = [[[-0.06, 0.93, 0], [0.06, 0.93, 0], 0.095, 0.095, pants, 0], [[0, 1, 0], [0, 1.14, 0], 0.118, 0.122, shirt, 1], [[0, 1.14, 0], [0, 1.32, 0.01], 0.122, 0.15, shirt, 1],
    [[-0.13, 1.4, 0], [0.13, 1.4, 0], 0.072, 0.072, shirt, 1], [[0, 1.43, 0], [0, 1.52, -0.01], 0.062, 0.05, skin, 2]];
  [-1, 1].forEach((s, i) => {
    const t = 3 + i * 4, x = s * 0.09;
    P.push([[s * 0.085, 0.9, 0], [x, 0.5, 0], 0.08, 0.055, pants, t], [[x, 0.5, 0], [x, 0.09, 0], 0.052, 0.034, shin, t + 1], [[x, 0.4, -0.015], [x, 0.26, -0.008], 0.054, 0.04, shin, t + 1],
      [[x, 0.055, -0.015], [x, 0.045, 0.11], 0.04, 0.042, skin, t + 1], [[x, 0.018, -0.04], [x, 0.018, 0.14], 0.022, 0.03, 0x1d4a6a, t + 1],
      [[s * 0.19, 1.4, 0], [s * 0.245, 1.13, 0], 0.06, 0.04, shirt, t + 2], [[s * 0.245, 1.13, 0], [s * 0.27, 0.86, 0.02], 0.04, 0.026, skin, t + 3],
      [[s * 0.272, 0.85, 0.022], [s * 0.276, 0.76, 0.032], 0.032, 0.022, skin, t + 3], [[s * 0.262, 0.83, 0.045], [s * 0.25, 0.78, 0.075], 0.015, 0.011, skin, t + 3]);
  });
  return P;
}
function weigh(geo, parts) {
  const p = geo.attributes.position, index = [], weight = [], v = new THREE.Vector3(), q = new THREE.Vector3(), d = new Array(BONES.length);
  const lines = parts.map(([a, b]) => new THREE.Line3(new THREE.Vector3(...a), new THREE.Vector3(...b)));
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); d.fill(9);
    parts.forEach(([, , ra, rb, , bone], k) => { const t = lines[k].closestPointToPointParameter(v, true); d[bone] = Math.min(d[bone], lines[k].at(t, q).distanceTo(v) - ra - (rb - ra) * t); });
    const a = d.indexOf(Math.min(...d)); let b = -1;
    d.forEach((x, k) => { if ((BONES[a][0] === k || BONES[k][0] === a) && (b < 0 || x < d[b])) b = k; });
    const wa = Math.exp(-d[a] / 0.02), wb = b < 0 ? 0 : Math.exp(-d[b] / 0.02);
    index.push(a, Math.max(b, 0), 0, 0); weight.push(wa / (wa + wb), wb / (wa + wb), 0, 0);
  }
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(index, 4)); geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(weight, 4));
}
let headShape;
function headGeometry() { // jaw, chin, cheeks, nose, brow, ears and neck, with the face painted on by angle
  if (headShape) return headShape;
  const P = [[[0, 1.685, -0.012], [0, 1.672, 0], 0.138, 0.138], [[0, 1.652, 0.032], [0, 1.606, 0.052], 0.098, 0.068], [[0, 1.59, 0.078], [0, 1.584, 0.09], 0.036, 0.03],
    [[0, 1.67, 0.132], [0, 1.646, 0.153], 0.011, 0.018], [[-0.052, 1.706, 0.108], [0.052, 1.706, 0.108], 0.024, 0.024], [[0, 1.6, -0.012], [0, 1.49, -0.012], 0.052, 0.06]];
  for (const s of [-1, 1]) P.push([[s * 0.06, 1.64, 0.076], [s * 0.032, 1.632, 0.096], 0.042, 0.035], [[s * 0.134, 1.674, -0.004], [s * 0.138, 1.636, 0.002], 0.022, 0.015]);
  const g = sculpt('head', P.map(p => [...p, 0xffffff]), { cell: 0.0095, blend: 0.022, grain: 0 }).geometry.toNonIndexed(), p = g.attributes.position, uv = [];
  for (let i = 0; i < p.count; i += 3) {
    const t = [0, 1, 2].map(k => { const x = p.getX(i + k), y = p.getY(i + k) - 1.66, z = p.getZ(i + k); return [Math.atan2(x, z) / (Math.PI * 2) + 0.25, 1 - Math.acos(y / Math.hypot(x, y, z)) / Math.PI]; });
    const max = Math.max(...t.map(a => a[0]));
    for (const [u, v] of t) uv.push(max - u > 0.5 ? u + 1 : u, v);
  }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.deleteAttribute('color'); return headShape = g;
}

// Every customer is built here. To use a .glb later, return its scene from this function.
export function createCharacter(type, look = {}) { // look fixes shirt, skin, hair and kind for a copy
  const g = new THREE.Group(), solid = type !== 'multo', kind = look.kind ?? ''; // ghosts cast no shadow
  const mat = color => new THREE.MeshStandardMaterial({ color, roughness: 0.9 });
  const add = (parent, geo, material, x, y, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.castShadow = solid; parent.add(m); return m; };
  const tone = look.skin ?? LOOKS[kind]?.[0] ?? pick(['#b98058', '#a46e48', '#c8946a']);
  const color = type === 'tanod' ? 0x2f4a2a : look.shirt ?? LOOKS[kind]?.[1] ?? pick([0x8a3b2e, 0x2f4f6f, 0xd8cfb8, 0x5a6b3a, 0x6b4a6e]);
  const shirt = mat(color), hair = mat(kind === 'lola' ? 0xc9c6bf : 0x14100e);
  const parts = outfit(kind, tone, color);
  const skinned = sculpt(`body-${kind}-${tone}-${color}`, parts, { cell: 0.0145, blend: 0.028, grain: 0.14 });
  if (!skinned.geometry.attributes.skinIndex) weigh(skinned.geometry, parts);
  const torso = new THREE.SkinnedMesh(skinned.geometry, skinned.material); torso.castShadow = solid; torso.frustumCulled = false;
  const bones = BONES.map(([parent, at]) => { const b = new THREE.Bone(), from = BONES[parent]?.[1] ?? [0, 0, 0]; b.position.set(at[0] - from[0], at[1] - from[1], at[2] - from[2]); return b; });
  BONES.forEach(([parent], i) => (parent < 0 ? torso : bones[parent]).add(bones[i]));
  torso.updateMatrixWorld(true); torso.bind(new THREE.Skeleton(bones)); g.add(torso);
  const [, spine, head] = bones, legs = [[bones[3], bones[4]], [bones[7], bones[8]]], arms = [bones[5], bones[9]];
  const map = faceTexture(type, tone, kind); map.wrapS = THREE.RepeatWrapping;
  add(head, headGeometry(), new THREE.MeshStandardMaterial({ map, roughness: 0.75 }), 0, -1.56);
  add(g, G.hair, hair, 0, 1.672, -0.008).scale.setScalar(0.9);
  const long = look.bun ?? Math.random() < 0.5;
  if (long) add(g, G.back, hair, 0, 1.625, -0.008).scale.set(0.9, 1.45, 0.9);
  const locks = strands(long ? 150 : 70, [0, 0.03, -0.012], 0.132, long ? 0.32 : 0.1, hair.color.getHex(), { from: 1.5, to: 4.8, curl: 0.07, width: 0.016 });
  locks.position.y = 1.7; locks.castShadow = solid; g.add(locks);
  // collar, belt, buttons, then what makes each neighbour recognisable
  const cloth = mat(0xe8dfc8), dark = mat(0x3a2414), straw = mat(0xc9a55c);
  const box = (w, h, d, m, x, y, z) => add(g, new THREE.BoxGeometry(w, h, d), m, x, y, z);
  add(g, new THREE.TorusGeometry(0.06, 0.014, 6, 20), cloth, 0, 1.485).rotation.x = Math.PI / 2;
  const belt = add(g, new THREE.TorusGeometry(0.147, 0.016, 6, 28), dark, 0, 0.945); belt.rotation.x = Math.PI / 2; belt.scale.y = 0.67;
  for (const [y, z] of [[1.08, 0.125], [1.2, 0.137], [1.32, 0.158]]) box(0.018, 0.018, 0.012, cloth, 0, y, z);
  box(0.065, 0.065, 0.012, shirt, 0.072, 1.28, 0.147); // pocket
  if (kind === 'lola') { add(g, new THREE.SphereGeometry(0.065, 16, 12), hair, 0, 1.75, -0.13); add(g, new THREE.CylinderGeometry(0.16, 0.26, 0.6, 24, 1, true), shirt, 0, 0.66).material.side = THREE.DoubleSide; box(0.025, 0.95, 0.025, dark, 0.34, 0.48, 0.12); }
  if (kind === 'tsuper') { add(g, new THREE.SphereGeometry(0.162, 24, 10, 0, 7, 0, 1.15), mat(0x8c1f16), 0, 1.69, -0.008); box(0.15, 0.014, 0.11, mat(0x8c1f16), 0, 1.755, 0.175); box(0.09, 0.3, 0.3, cloth, -0.12, 1.36, 0); }
  if (kind === 'bata') { g.scale.setScalar(0.76); box(0.26, 0.34, 0.14, mat(0x1d4a8a), 0, 1.22, -0.19); }
  if (kind === 'magsasaka') { add(g, new THREE.ConeGeometry(0.32, 0.16, 32), straw, 0, 1.85); add(g, new THREE.TorusGeometry(0.32, 0.012, 6, 32), dark, 0, 1.77).rotation.x = Math.PI / 2; }
  if (kind === 'tindera') { box(0.25, 0.5, 0.02, mat(0x2f5a4a), 0, 0.83, 0.15); box(0.15, 0.2, 0.012, mat(0x2f5a4a), 0, 1.17, 0.152); add(g, new THREE.TorusGeometry(0.143, 0.016, 6, 28), mat(0xd9a520), 0, 1.735).rotation.x = 1.4; for (const s of [-1, 1]) add(g, new THREE.SphereGeometry(0.014, 8, 6), mat(0xe8c24a), s * 0.15, 1.628); }
  if (kind === 'lasing') add(g, new THREE.CylinderGeometry(0.035, 0.04, 0.24, 12), mat(0x3f7a3a), -0.31, 0.76, 0.06);
  // contact shadow, so the "no shadow" clue also works on Low quality
  if (solid) add(g, G.blob, new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.5, depthWrite: false }), 0, 0.035).castShadow = false;
  // walk cycle driven by how far the model really moved; no caller has to animate it
  const last = new THREE.Vector3(); let phase = 0, swing = 0;
  face(g, look.who ?? /^(cust|tanod|engkanto|multo|aswang)/, [1.6, 0.126, 0.022], [0.033, 1.679, 0.138], tone, 'name' in look ? look.name : '', 6);
  for (const o of [...g.children]) if (o.position.y > 1.55) { o.position.y -= 1.56; head.add(o); }
  torso.onBeforeRender = () => {
    const d = Math.min(0.2, Math.hypot(g.position.x - last.x, g.position.z - last.z)); last.copy(g.position);
    phase += d * 4.5; swing += ((d > 0.002 ? 0.5 : 0) - swing) * 0.15;
    const now = performance.now() / 1000, talk = g.userData.talk ?? 0, snap = g.userData.snarl;
    legs.forEach(([leg, knee], i) => {
      const a = phase + i * Math.PI, side = i ? 1 : -1;
      leg.rotation.x = Math.sin(a) * swing; knee.rotation.x = Math.max(0, Math.cos(a)) * swing * 1.4;
      arms[i].rotation.set(-Math.sin(a) * swing * 0.7 - (i ? talk * 0.5 + (g.userData.reach ?? 0) + (g.userData.wave ?? 0) : 0) - (g.userData.raise ?? 0), 0, side * (0.02 + Math.sin(now * 1.6) * 0.01) + (i && g.userData.wave ? Math.sin(now * 8) * 0.35 : 0));
      arms[i].children[0].rotation.x = -0.15 - swing * 0.8 - (i ? talk * 0.4 : 0);
    });
    head.rotation.set(Math.sin(now * 9) * talk * 0.1 + Math.sin(now * 0.7) * 0.04, Math.sin(now * 0.45 + phase) * 0.14, snap ? 0.5 + Math.sin(now * 31) * 0.15 : Math.sin(now * 0.9) * 0.035);
    spine.rotation.set(Math.sin(now * 1.7) * 0.012, Math.sin(phase) * swing * 0.3, 0); // breathing and twist
  };
  return g;
}
export function disposeCharacter(g) {
  g.traverse(o => { o.material?.map?.dispose(); o.material?.dispose(); });
  g.removeFromParent();
}
