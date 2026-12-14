import * as THREE from "three";
import { Character, type CharSpec } from "../character";
import { castFromStory, parseCast, ARCHETYPES, type CastEntry } from "../cast_ph";
// @ts-ignore
import scriptMd from "../../SCRIPT_example_ninong.md";
const q = new URLSearchParams(location.search), mode = q.get("mode") ?? "arch";
const W = 300, H = 520;
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(W, H); r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.04; r.outputColorSpace = THREE.SRGBColorSpace; r.shadowMap.enabled = true; document.body.appendChild(r.domElement);
let list: { label: string; spec: CharSpec; yaw?: number; expr?: any; gesture?: any }[] = [];
if (mode === "arch") {
  const entries: CastEntry[] = [];
  for (const a of ARCHETYPES) {
    if (!a.words.length) continue;
    const gs = a.gender ? [a.gender] : (["m", "f"] as const);
    for (const g of gs) entries.push({ name: `${a.id}${gs.length > 1 ? " (" + g + ")" : ""}`, role: a.words[0], gender: g });
  }
  list = castFromStory(entries, { seed: "catalogue" }).map((c) => ({ label: c.name, spec: c.spec }));
} else if (mode === "story") {
  const opts = { seed: "Ako Na ang Bahala sa Lechon", occasion: "Piyesta", setting: "barberya karinderya sari_sari palengke basketball piyesta_kalye" };
  list = castFromStory(parseCast(scriptMd), opts).map((c) => ({ label: `${c.name} · ${c.archetype}`, spec: c.spec }));
  (window as any).castJson = castFromStory(parseCast(scriptMd), opts);
} else if (mode === "story2") {
  const md = `## Cast\n- Lola Pacing | lola, uban, tungkod | 78\n- Kiko | estudyante, salamin, apo ni Lola Pacing | 15\n- Ate Joy | nurse, nakapusod | 26\n- Kap Dado | kapitan, bigote, barong | 61\n- Mang Celso | mangingisda, moreno, salakot | 55\n- Bea | vlogger, pink, ponytail | 19 | f\n- Tanod Rey | tanod, matangkad | 40\n- Popoy | bata, kulot | 7 | m\n`;
  list = castFromStory(parseCast(md), { seed: "Ang Huling Bangka", occasion: "ordinary day", setting: "dalampasigan pantalan" }).map((c) => ({ label: `${c.name} · ${c.archetype}`, spec: c.spec }));
}
const tiles: string[] = [];
for (const it of list) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color("#f3e6c8");
  scene.add(new THREE.HemisphereLight("#ffffff", "#c8a878", 1.4));
  const sun = new THREE.DirectionalLight("#fff6e6", 2.2); sun.position.set(2, 5, 4); sun.castShadow = true; scene.add(sun);
  const gr = new THREE.Mesh(new THREE.CircleGeometry(1.2, 32), new THREE.MeshLambertMaterial({ color: "#e8d4a8" })); gr.rotation.x = -Math.PI / 2; gr.receiveShadow = true; scene.add(gr);
  const c = new Character(it.spec); scene.add(c.root);
  c.update({ t: 0.35, yaw: it.yaw ?? 0.35, expr: it.expr ?? "happy", gesture: it.gesture ?? "rest" });
  const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 50); cam.position.set(0, 1.05, 4.6); cam.lookAt(0, 0.86, 0);
  r.render(scene, cam); tiles.push(r.domElement.toDataURL("image/png"));
  c.root.traverse((o: any) => { o.geometry?.dispose?.(); });
}
(window as any).tiles = tiles; (window as any).labels = list.map((x) => x.label); (window as any).done = true;
