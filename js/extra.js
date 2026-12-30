// Bump and water physics, customer chat, sleep time-lapse.
import * as THREE from 'three';
import { say, heartbeat, splash } from './audio.js';
const R = a => a[Math.random() * a.length | 0];
const WALL = [['aray', 'Aray! Pader pala.', 'Ouch! That is a wall.'], ['itlog', 'Dahan-dahan, baka mabasag ang itlog!', 'Careful, the eggs!'], ['dilim', 'Ang dilim kasi.', 'It is so dark.'], ['noo', 'Bukol na naman ito.', 'Another bump on my head.']];
const PERSON = [['pasensya', 'Ay, pasensya na po!', 'Sorry!'], ['tabi', 'Makikiraan po.', 'Excuse me.'], ['nabangga', 'Hindi ko po sinasadya.', 'I did not mean it.']];
const WET = [['lamig', 'Ang lamig ng tubig!', 'The water is cold!'], ['putik', 'Lubog ang tsinelas ko sa putik.', 'My slippers are stuck in mud.']];
const line = (list, tag) => { const [id, tl, en] = R(list); say(`isko_${tag}_${id}`, tl, en); };
let shake = 0, quiet = 0, time = 0, ripple = 0, wet = false, rings, drops;

export function bump(speed, person) {
  if (Math.abs(speed) < 1.2) return;
  if (shake < 0.2) heartbeat(); // thud
  shake = Math.min(1, Math.abs(speed) / 5);
  if (quiet <= 0) { quiet = 5; line(person ? PERSON : WALL, 'bunggo'); }
}

export function physics(dt, { scene, body, camera, eggs, wading, moved }) {
  if (!rings) {
    const geo = new THREE.RingGeometry(0.8, 1, 24).rotateX(-Math.PI / 2);
    rings = Array.from({ length: 10 }, () => { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xaecbff, transparent: true, opacity: 0, depthWrite: false })); scene.add(m); return m; });
    drops = Array.from({ length: 30 }, () => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.018, 4, 3), new THREE.MeshBasicMaterial({ color: 0xcfe4ff })); m.visible = false; m.v = new THREE.Vector3(); scene.add(m); return m; });
  }
  time += dt; quiet -= dt; shake *= Math.exp(-dt * 6);
  camera.position.x = Math.sin(time * 45) * shake * 0.07;
  eggs.forEach((e, i) => e.position.y = -0.02 + Math.abs(Math.sin(time * 28 + i)) * shake * 0.06);
  const p = body.position;
  if (wading && !wet) { splash(); line(WET, 'tubig'); }
  wet = wading;
  if (wading) camera.position.y += Math.sin(time * 2.4) * 0.03 - 0.2; // sink and float
  if (wading && moved > 0.005 && (ripple -= dt) <= 0) {
    ripple = 0.25;
    const r = rings.reduce((a, b) => a.material.opacity < b.material.opacity ? a : b);
    r.position.set(p.x, 0.05, p.z); r.scale.setScalar(0.2); r.material.opacity = 0.7;
    drops.filter(d => !d.visible).slice(0, 6).forEach(d => { d.visible = true; d.position.set(p.x, 0.1, p.z); d.v.set(Math.random() * 2 - 1, 1.5 + Math.random() * 1.5, Math.random() * 2 - 1); });
  }
  for (const r of rings) { r.scale.addScalar(dt * 1.4); r.material.opacity = Math.max(0, r.material.opacity - dt * 0.5); }
  for (const d of drops) if (d.visible) { d.v.y -= 9.8 * dt; d.position.addScaledVector(d.v, dt); if (d.position.y < 0) d.visible = false; }
}

const CHAT = {
  lola: [['Noong bata ako, piso lang ang balut.', 'When I was young, balut was one peso.'], ['Huwag kang dadaan sa balete, apo.', 'Never pass the balete, child.']],
  tsuper: [['Matumal ang pasada ngayon.', 'Few passengers today.'], ['May sumakay sa akin, walang paa.', 'My last passenger had no feet.']],
  bata: [['Kuya, totoo po ba ang duwende?', 'Are dwarves real?'], ['Gising pa po si Nanay, huwag kang maingay.', 'Mom is still up, be quiet.']],
  magsasaka: [['May kumakaluskos sa palayan gabi-gabi.', 'Something rustles in the paddies nightly.'], ['Sana umulan na.', 'I hope it rains.']],
  tindera: [['Tumaas na naman ang bigas.', 'Rice went up again.'], ['Kumusta ang nanay mo, iho?', 'How is your mother?']],
  lasing: [['Pare, dalawa ang buwan, o ako lang?', 'Two moons, or is it me?'], ['Hindi ako lasing, umiikot lang ang daan.', 'I am not drunk, the road is spinning.']],
  tanod: [['Curfew na, pero sige, gutom ako.', 'It is curfew, but I am hungry.']],
  engkanto: [['Ang bango ng gabi, hindi ba?', 'The night smells sweet, no?']],
  multo: [['Anong taon na ba ngayon?', 'What year is it now?']],
  aswang: [['Mag-isa ka lang ba umuuwi?', 'Do you walk home alone?']],
  balatkayo: [['Ang init ng katawan mo... este, ng balut mo.', 'You are so warm... I mean your balut.']],
};
const REPLY = [['oo', 'Ganoon po ba?', 'Is that so?'], ['ingat', 'Ingat po kayo sa daan.', 'Take care on the road.'], ['mainit', 'Bili na po habang mainit.', 'Buy while it is warm.']];
export function chat(c) {
  const key = c.type === 'balatkayo' ? c.type : c.kind || c.type, who = { magsasaka: 'mang', tindera: 'ale' }[key] ?? key, list = CHAT[key] ?? CHAT.tindera, i = (c.said = (c.said ?? -1) + 1) % list.length;
  say(`${who}_chat_${i}`, ...list[i], { pitch: c.pitch });
  setTimeout(() => line(REPLY, 'sagot'), 3800);
}

const PHASES = [ // name, sky, light, id, line, english
  ['Madaling-araw', 0x3b3a5c, 1.2, 'narr_liwayway', 'Tumitilaok na ang manok...', 'The roosters are crowing...'],
  ['Pagsikat ng araw', 0xe8875a, 2.2, 'nanay_pahinga', 'Anak, pahinga ka muna. Ako na ang magluluto.', 'Rest, child. I will cook.'],
  ['Umaga', 0x8fc4ea, 3.2, 'folk_pandesal', 'Pandesal! Mainit na pandesal!', 'Hot bread rolls!'],
  ['Takipsilim', 0xc8553d, 1.8, 'nanay_nilaga', 'Nilaga ko na ang mga balut mo.', 'I boiled your balut.'],
  ['Gabi', 0x0d1730, 1, 'nanay_gising', 'Isko, gising na. Gabi na.', 'Wake up, it is night.'],
];
let ui, sun, saved, phase = -1;
const tint = new THREE.Color();
export function dream(k, { scene, body, camera, rest }) { // k: 0 to 1
  const hemi = scene.children.find(o => o.isHemisphereLight), moon = scene.children.find(o => o.isDirectionalLight);
  if (!ui) {
    ui = document.body.appendChild(document.createElement('div'));
    ui.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2;text-align:center;font-size:34px;text-shadow:0 2px 4px #000';
    ui.innerHTML = '<i></i><i></i><b></b>';
    [...ui.children].slice(0, 2).forEach((e, i) => e.style.cssText = `position:absolute;left:0;right:0;${i ? 'bottom' : 'top'}:0;background:#000`);
    ui.lastChild.style.cssText = 'position:absolute;left:0;right:0;top:14%;font-weight:400';
    sun = new THREE.Mesh(new THREE.SphereGeometry(2.5, 20, 12), new THREE.MeshBasicMaterial({ color: 0xffd27a, fog: false })); scene.add(sun);
  }
  saved ||= { sky: scene.background.clone(), fog: scene.fog.density, h: hemi.intensity, m: moon.intensity };
  const [lid1, lid2, title] = ui.children, out = k > 0.14 && k < 0.88;
  // eyelids shut around the two cuts
  const lid = Math.max(0, 1 - Math.min(Math.abs(k - 0.14), Math.abs(k - 0.88)) / 0.07);
  lid1.style.height = lid2.style.height = `${k === 1 ? 0 : lid * 50.5}%`;
  sun.visible = out && k < 0.74;
  if (out) {
    const q = (k - 0.14) / 0.74 * 5, i = Math.min(4, q | 0), [name, sky, light, id, tl, en] = PHASES[i];
    if (i !== phase) { phase = i; say(id, tl, en); }
    title.textContent = name;
    scene.background.lerp(tint.set(sky), 0.05); scene.fog.color.copy(scene.background); scene.fog.density = 0.009;
    hemi.intensity += (light - hemi.intensity) * 0.05; moon.intensity = hemi.intensity * 0.8;
    const a = (k - 0.14) / 0.6 * Math.PI;
    sun.position.set(-65, Math.sin(a) * 28, 40 + Math.cos(a) * 34);
    body.position.set(5, 0, 40); body.rotation.y = Math.PI / 2; camera.position.set(0, 2.8, 0); camera.rotation.set(0.12, 0, 0);
  } else {
    title.textContent = '';
    if (k >= 0.88) { scene.background.copy(saved.sky); scene.fog.color.copy(saved.sky); scene.fog.density = saved.fog; hemi.intensity = saved.h; moon.intensity = saved.m; }
    // lie back on the bed, then sit up
    const lie = THREE.MathUtils.smoothstep(k < 0.5 ? k / 0.12 : (1 - k) / 0.1, 0, 1);
    body.position.set(-12.1, 0, 41.6); body.rotation.y = 0;
    camera.position.set(0, 1.6 - 0.8 * lie, 0); camera.rotation.set(1.25 * lie, 0, 0.15 * lie);
  }
  if (k === 1) { body.position.copy(rest); saved = null; phase = -1; }
}
