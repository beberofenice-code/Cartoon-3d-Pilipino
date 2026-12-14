import * as THREE from "three";
import { Character, PRESETS, CharState } from "../character";
const q = new URLSearchParams(location.search);
const mode = q.get("mode") ?? "lineup";
const W = +(q.get("w") ?? 1080), H = +(q.get("h") ?? 1920);
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.04; r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color("#3b9df8");
const sun = new THREE.DirectionalLight("#fff8eb", 2.05); sun.position.set(4, 9, 6); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 }); sun.shadow.bias = -0.0005;
scene.add(sun, new THREE.HemisphereLight("#d8f0ff", "#f3d89c", 1.45));
const ground = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: "#f6d88b", roughness: 1 }));
ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
const wall = new THREE.Mesh(new THREE.BoxGeometry(30, 3, 0.3), new THREE.MeshStandardMaterial({ color: "#fae194", roughness: 1 }));
wall.position.set(0, 1.5, -3); wall.receiveShadow = true; scene.add(wall);
const cam = new THREE.PerspectiveCamera(35, W / H, 0.1, 100);
const P = PRESETS;
const add = (spec: any, x: number, z: number, st: CharState) => { const c = new Character(spec); c.root.position.set(x, 0, z); c.update(st); scene.add(c.root); return c; };
if (mode === "lineup") {
  add(P.boyet, -1.3, 0, { t: 0.3, expr: "happy", gesture: "hips" });
  add(P.nora, -0.2, -0.4, { t: 0.2, expr: "excited", gesture: "armsOut", yaw: 0.4, talking: true });
  add(P.cora, 0.9, 0, { t: 1.1, expr: "smug", gesture: "chest", yaw: -0.6 });
  add(P.tambay, 2.0, -0.6, { t: 0.5, expr: "annoyed", gesture: "armUp", yaw: -0.3 });
  add(P.bunso, 0.35, 0.9, { t: 0.7, expr: "surprised", gesture: "rest" });
  cam.position.set(0.3, 1.3, 7.2); cam.lookAt(0.3, 1.0, 0); cam.fov = 40; cam.aspect = W / H;
} else if (mode === "turn") {
  [0, 0.6, 1.2, Math.PI / 2, 2.4, Math.PI].forEach((y, i) => add(P.boyet, -3.2 + i * 1.3, 0, { t: 0.3, yaw: y, expr: "neutral" }));
  cam.position.set(0, 1.2, 9); cam.lookAt(0, 1.0, 0); cam.fov = 32;
} else if (mode === "walk") {
  for (let i = 0; i < 8; i++) add(P.boyet, -4.2 + i * 1.2, 0, { t: 0.3, yaw: Math.PI / 2, walk: i / 8, expr: "happy", sweat: 1 });
  cam.position.set(0, 1.1, 10); cam.lookAt(0, 0.9, 0); cam.fov = 30;
} else if (mode === "faces") {
  const ex: any[] = ["neutral", "happy", "excited", "surprised", "smug", "annoyed", "worried", "laugh", "sad", "sleepy"];
  const who = [P.boyet, P.nora, P.cora, P.tambay, P.bunso];
  ex.forEach((e, i) => {
    const row = Math.floor(i / 5), col = i % 5;
    add(who[col], col * 1.32 - 2.64 + row * 0.62, row * -1.85, { t: 0.3, expr: e, talking: false });
  });
  cam.position.set(0.28, 2.85, 8.2); cam.lookAt(0.28, 1.05, -0.9); cam.fov = 36;
} else if (mode === "anim") {
  const t = +(q.get("t") ?? 0);
  // 0-2 s: Boyet walks in (profile -> turns to camera), Nora talks excitedly, kid reacts
  const walkT = Math.min(t, 1.4);
  add(P.boyet, -2.2 + walkT * 1.0, 0.5, t < 1.4 ? { t, yaw: Math.PI / 2, walk: t * 1.6, expr: "happy", sweat: 1 } : { t, yaw: Math.max(0, Math.PI / 2 - (t - 1.4) * 5), expr: t > 1.6 ? "surprised" : "happy", gesture: t > 1.6 ? "armsOut" : "rest" });
  add(P.nora, 0.75, -0.2, { t, yaw: -0.35, expr: t < 1.0 ? "excited" : "laugh", talking: true, gesture: "wave" });
  add(P.bunso, -0.05, -0.6, { t, expr: t < 1.6 ? "neutral" : "surprised", yaw: 0.2 });
  cam.position.set(-0.2 + t * 0.05, 1.3, 5.6 - t * 0.15); cam.lookAt(-0.2, 1.05, 0); cam.fov = 42;
} else if (mode === "mcu") {
  const whoKey = (q.get("who") ?? "nora") as keyof typeof P;
  const spec = P[whoKey] ?? P.nora;
  add(spec, 0, 0, { t: 0.3, expr: q.get("e") as any ?? "excited", gesture: (q.get("g") as any) ?? "chest", yaw: +(q.get("yaw") ?? 0.35), talking: q.get("talk") !== "0" });
  cam.position.set(0.1, 1.25, 2.6); cam.lookAt(0, 1.15, 0); cam.fov = 40;
}
cam.updateProjectionMatrix();
r.render(scene, cam);
(window as any).done = true;
