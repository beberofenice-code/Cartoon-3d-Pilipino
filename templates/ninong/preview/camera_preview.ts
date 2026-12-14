import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, ToneMappingEffect, ToneMappingMode, BloomEffect, BlendFunction } from "postprocessing";
import { InkPass, NOINK } from "../../bridge/ink";
import { buildSet, applyLight, WORLD_LIGHT_U } from "../world_ph";
import { WORLD_TUNE_PH, type LightPH } from "../lights_ph";
import { Character, PRESETS } from "../character";
import { camPlan, frame, checkCam, type Cam, type V3 } from "../camera_ph";

const W = 540, H = 960;
const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
const out = document.createElement("canvas"); out.width = W; out.height = H; document.body.appendChild(out);
const g2 = out.getContext("2d")!;

type World = { scene: THREE.Scene; cam: THREE.PerspectiveCamera; comp: EffectComposer; chars: Character[]; marks: V3[]; light: LightPH };
function world(loc: any, occ: string): World {
  const scene = new THREE.Scene(), set = buildSet(loc, { occasion: occ, seed: 2 });
  scene.add(set.root);
  const cam = new THREE.PerspectiveCamera(40, W / H, 0.3, 600); cam.layers.enable(NOINK);
  const cast = [PRESETS.nora, PRESETS.boyet, PRESETS.bunso];
  const chars = set.marks.actors.map((a, i) => { const c = new Character(cast[i % 3]); c.root.position.set(...a); c.setLayer(NOINK); scene.add(c.root); return c; });
  applyLight(scene, cam, set.light, new THREE.Vector3(...set.marks.actors[0]));
  const px = H / 1920;
  const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
  comp.addPass(new RenderPass(scene, cam));
  comp.addPass(new InkPass(scene, cam, { color: "#2b2024", strength: 0.34, widthNear: 2.2 * px, widthFar: 1.1 * px, creaseScale: 0.65, depthLo: 0.015, depthHi: 0.04, concaveGain: 0.35 }));
  const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.48, luminanceThreshold: 1.05, luminanceSmoothing: 0.22, mipmapBlur: true, radius: 0.62 });
  comp.addPass(new EffectPass(cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
  return { scene, cam, comp, chars, marks: set.marks.actors, light: set.light };
}
const A = world("sari_sari", "ordinary day"), B = world("karinderya", "ordinary day");
const [nora, boyet, bunso] = A.marks;
const setA = buildSet("sari_sari"), setB = buildSet("karinderya");
const plan = camPlan(frame.wide(setA.marks), [
  { hold: 22 },
  { glide: frame.two(boyet, nora, 1.6) },
  { hold: 34 },
  { glide: frame.mcu(boyet, 1.62, 0.3) },
  { hold: 30 },
  { snap: 35 },
  { hold: 20 },
  { whip: frame.mcu(nora, 1.55, -0.35) },
  { hold: 36 },
  { glide: frame.ms(nora, 1.55, -0.2) },
  { hold: 16 },
  { glide: frame.two(nora, bunso, 1.3, -0.2) },
  { hold: 26 },
  { fade: frame.wide(setB.marks) },
  { hold: 24 },
]);
const rep = checkCam(plan);
(window as any).report = { ...rep, end: plan.end, pieces: plan.pieces.map((p) => [p.kind, p.a, p.b]) };
const speaker = (f: number) => (f < 90 ? 0 : f < 150 ? 1 : f < 185 ? 0 : 2);
function setCam(c: THREE.PerspectiveCamera, k: Cam) {
  c.position.set(...k.pos); c.up.set(0, 1, 0); c.lookAt(...k.look); c.rotateZ(k.roll); c.fov = k.fov; c.updateProjectionMatrix();
}
function draw(w: World, k: Cam, f: number) {
  const t = f / 30;
  const T = WORLD_TUNE_PH[w.light];
  WORLD_LIGHT_U.uShadeFloor.value = T.shadeFloor;
  WORLD_LIGHT_U.uSunBoost.value = T.sunBoost;
  WORLD_LIGHT_U.uShadeTint.value.set(T.shadeTint);
  w.chars.forEach((c, i) => {
    const dx = k.pos[0] - w.marks[i][0], dz = k.pos[2] - w.marks[i][2];
    c.update({ t, yaw: Math.atan2(dx, dz) * 0.7 + (i - 1) * 0.3, talking: speaker(f) === i, expr: f > 150 && f < 175 && i === 1 ? "surprised" : i === 2 ? "happy" : "neutral",
      gesture: speaker(f) === i ? (i === 1 ? "point" : "armsOut") : "rest", sparkle: i === 2 ? (f % 60) / 60 : 0 } as any);
  });
  setCam(w.cam, k); w.comp.render();
}
(window as any).renderFrame = (f: number) => {
  const s = plan.at(f);
  const inB = plan.pieces.some((p) => p.kind === "fade" && f >= p.a);
  if (s.from) { draw(A, s.from, f); g2.globalAlpha = 1; g2.drawImage(r.domElement, 0, 0); draw(B, s.cam, f); g2.globalAlpha = s.k!; g2.drawImage(r.domElement, 0, 0); }
  else { draw(inB ? B : A, s.cam, f); g2.globalAlpha = 1; g2.drawImage(r.domElement, 0, 0); }
  return true;
};
(window as any).done = true;
