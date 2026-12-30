// A real bicycle: parked in the world, mounted, pedalled, braked, leaned and left standing.
import * as THREE from 'three';
import { sfx } from './audio.js';

export function createBike({ scene, body, world }) {
  const bike = new THREE.Group(); bike.rotation.order = 'YXZ'; bike.visible = false; scene.add(bike);
  const mat = (color, metalness = 0.2, roughness = 0.45) => new THREE.MeshStandardMaterial({ color, metalness, roughness });
  const paint = mat(0x8c1f16, 0.55, 0.25), rubber = mat(0x141416, 0, 0.9), chrome = mat(0xcfd4da, 1, 0.22), leather = mat(0x4a2c18);
  const put = (geo, m, x = 0, y = 0, z = 0, parent = bike) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const tube = (a, b, r = 0.018, m = paint, parent = bike) => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b), o = put(new THREE.CylinderGeometry(r, r, va.distanceTo(vb), 10), m, 0, 0, 0, parent);
    o.position.copy(va).lerp(vb, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.sub(va).normalize());
  };
  const ring = (r, t, m, parent, arc = 7) => put(new THREE.TorusGeometry(r, t, 8, 40, Math.min(arc, Math.PI * 2)).rotateY(Math.PI / 2), m, 0, 0, 0, parent);
  const wheels = [-0.85, 0.3].map(z => {
    const w = new THREE.Group(); w.position.set(0, 0.34, z); bike.add(w);
    ring(0.315, 0.028, rubber, w); ring(0.285, 0.011, chrome, w);
    for (let i = 0; i < 10; i++) put(new THREE.CylinderGeometry(0.0022, 0.0022, 0.57, 4), chrome, 0, 0, 0, w).rotation.x = i * Math.PI / 10;
    put(new THREE.CylinderGeometry(0.03, 0.03, 0.09, 12), chrome, 0, 0, 0, w).rotation.z = Math.PI / 2;
    const fender = put(new THREE.TorusGeometry(0.37, 0.013, 6, 24, 2.2).rotateZ(0.45).rotateY(Math.PI / 2), paint, 0, 0.34, z); fender.scale.x = 2.6;
    return w;
  });
  const BB = [0, 0.32, -0.16], HEAD = [0, 0.87, -0.6], SEAT = [0, 0.78, -0.03];
  tube(HEAD, SEAT, 0.02); tube([0, 0.76, -0.62], BB, 0.023); tube(BB, SEAT, 0.02); tube(HEAD, [0, 0.74, -0.63], 0.026); tube(HEAD, [0, 1.0, -0.55], 0.014, chrome);
  for (const s of [-1, 1]) {
    tube([s * 0.04, 0.34, -0.85], [s * 0.025, 0.74, -0.63], 0.012, chrome); tube([s * 0.04, 0.34, 0.3], BB, 0.011); tube([s * 0.04, 0.34, 0.3], SEAT, 0.009);
    tube([0, 1.0, -0.55], [s * 0.2, 1.04, -0.52], 0.012, chrome); tube([s * 0.2, 1.04, -0.52], [s * 0.29, 1.02, -0.4], 0.02, rubber);
    tube([s * 0.22, 1.03, -0.5], [s * 0.24, 0.96, -0.52], 0.006, chrome);
  }
  put(new THREE.SphereGeometry(0.09, 16, 10).scale(0.75, 0.35, 1.6), leather, 0, 0.84, 0);
  put(new THREE.SphereGeometry(0.035, 12, 8, 0, 7, 0, 1.6), chrome, 0.14, 1.055, -0.52);
  put(new THREE.SphereGeometry(0.035, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff1c0 }), 0, 0.9, -0.66);
  const wire = mat(0xa9772f, 0.1, 0.8); // rattan front basket
  for (let i = 0; i < 4; i++) put(new THREE.TorusGeometry(0.12 + i * 0.012, 0.007, 6, 24).rotateX(Math.PI / 2), wire, 0, 0.78 + i * 0.05, -0.79);
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; tube([Math.cos(a) * 0.12, 0.77, -0.79 + Math.sin(a) * 0.12], [Math.cos(a) * 0.156, 0.93, -0.79 + Math.sin(a) * 0.156], 0.005, wire); }
  const crank = new THREE.Group(); crank.position.set(...BB); bike.add(crank); ring(0.085, 0.008, chrome, crank);
  for (const s of [-1, 1]) { tube([s * 0.06, 0, 0], [s * 0.06, s * 0.16, 0], 0.01, chrome, crank); put(new THREE.BoxGeometry(0.09, 0.025, 0.06), rubber, s * 0.11, s * 0.16, 0, crank); }
  tube([0.05, 0.3, 0.02], [0.2, 0.02, 0.08], 0.01, chrome);

  let riding = false, v = 0, lean = 0;
  const last = new THREE.Vector3();
  return {
    get riding() { return riding; }, get lean() { return riding ? lean : 0; }, get position() { return bike.position; },
    own() { bike.visible = true; bike.position.set(6.6, 0, 41.4); bike.rotation.set(0, 0, 0.13); },
    toggle() {
      if (riding) {
        riding = false; scene.attach(bike); bike.rotation.z = 0.13; v = 0;
        const x = body.position.x - Math.cos(body.rotation.y) * 0.7, z = body.position.z + Math.sin(body.rotation.y) * 0.7;
        if (world.free(x, z)) body.position.set(x, 0, z);
      } else if (Math.hypot(body.position.x - bike.position.x, body.position.z - bike.position.z) < 2.5) {
        riding = true; v = 0; body.position.x = bike.position.x; body.position.z = bike.position.z; body.rotation.y = bike.rotation.y;
        body.add(bike); bike.position.set(0, 0, 0); bike.rotation.set(0, 0, 0); last.copy(body.position); sfx('bell');
      } else return false;
      return true;
    },
    // sets the velocity that the game's collision code then applies
    drive(dt, input, vel) {
      const moved = Math.hypot(body.position.x - last.x, body.position.z - last.z); last.copy(body.position);
      if (Math.abs(v) > 2 && moved < Math.abs(v) * dt * 0.3) { v *= -0.25; sfx('bump'); }
      const pedal = Math.max(0, -input.moveY), brake = Math.max(0, input.moveY), steer = -input.moveX;
      if (pedal && v < (input.run ? 11 : 7.5)) v += pedal * (v < 2 ? 5 : 3) * dt;
      v -= Math.sign(v) * Math.min(Math.abs(v), (brake * 9 + (world.wading(body.position.x, body.position.z) ? 4 : 0)) * dt);
      v *= Math.exp(-0.28 * dt);
      if (!pedal && Math.abs(v) < 0.08) v = 0;
      body.rotation.y += steer * Math.min(Math.abs(v), 4) / 4 * 1.9 * dt; // no turning while standing still
      vel.set(-Math.sin(body.rotation.y) * v, -Math.cos(body.rotation.y) * v);
      lean += (steer * v * 0.018 - lean) * Math.min(1, dt * 6); bike.rotation.z = lean;
      for (const w of wheels) w.rotation.x -= v * dt / 0.34;
      if (pedal) crank.rotation.x -= Math.max(1.5, v * 1.3) * dt;
    },
  };
}
