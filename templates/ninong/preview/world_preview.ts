import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, ToneMappingEffect, ToneMappingMode, BloomEffect, BlendFunction } from "postprocessing";
import { InkPass, NOINK } from "../../bridge/ink";
import { buildSet, applyLight } from "../world_ph";
import { Character, PRESETS } from "../character";
import { castFromStory, parseCast } from "../cast_ph";
import type { LocId } from "../locations";

const q = new URLSearchParams(location.search);
const W = +(q.get("w") ?? 540), H = +(q.get("h") ?? 960);
const id = (q.get("loc") ?? "sari_sari") as LocId, shot = (q.get("cam") ?? "wide") as "wide" | "ms" | "mcu";
const occ = q.get("occ") ?? "ordinary day";
const r = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
r.setSize(W, H); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(r.domElement);

const scene = new THREE.Scene();
const set = buildSet(id, { occasion: occ, seed: +(q.get("seed") ?? 1), light: (q.get("light") as any) ?? undefined });
scene.add(set.root);

// Optional story-adapted cast when ?storyCast=1 so clothes automatically adapt to the place & occasion!
const cast = q.get("storyCast") === "1"
  ? castFromStory(parseCast("## Cast\n- Kuya Marco | kapitbahay | 34 | m\n- Ate Joy | kapitbahay | 30 | f\n- Bunso | bata | 8 | f"), { seed: id + occ, occasion: occ, setting: id }).map((c) => c.spec)
  : [PRESETS.boyet, PRESETS.nora, PRESETS.bunso];

const cam = new THREE.PerspectiveCamera(shot === "wide" ? 50 : 40, W / H, 0.5, 600); cam.layers.enable(NOINK);
const [cp, cl] = set.marks.cams[shot];
cam.position.set(...cp); cam.lookAt(...cl);
set.marks.actors.forEach((a, i) => {
  const c = new Character(cast[i % cast.length]); c.root.position.set(...a);
  const dx = cp[0] - a[0], dz = cp[2] - a[2];
  c.update({ t: 0.4 + i, yaw: Math.atan2(dx, dz) + (i - 1) * 0.32, expr: (["happy", "excited", "surprised"] as const)[i % 3], gesture: (["hips", "armsOut", "rest"] as const)[i % 3] });
  c.setLayer(NOINK); scene.add(c.root);
});
applyLight(scene, cam, set.light, new THREE.Vector3(...set.marks.actors[0]));

const px = H / 1920;
const comp = new EffectComposer(r, { frameBufferType: THREE.HalfFloatType, multisampling: +(q.get("msaa") ?? 4) });
comp.addPass(new RenderPass(scene, cam));
if (q.get("ink") !== "0") {
  const ip = new InkPass(scene, cam, {
    color: "#2b2024", strength: 0.34, widthNear: 2.2 * px, widthFar: 1.1 * px,
    creaseScale: 0.65, depthLo: +(q.get("dlo") ?? 0.015), depthHi: +(q.get("dhi") ?? 0.04), concaveGain: 0.35,
  });
  ip.debug = +(q.get("dbg") ?? 0);
  comp.addPass(ip);
}
const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.48, luminanceThreshold: 1.05, luminanceSmoothing: 0.22, mipmapBlur: true, radius: 0.62 });
comp.addPass(new EffectPass(cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
comp.render();
(window as any).done = true;
