// The Pinoy barangay world for the Ninong look: a kit of props, the shared background (sky dome, flat clouds,
// green hills, palms, power poles), occasion decor, and one layout per location id from locations.ts.
//
//   const set = buildSet("sari_sari", { occasion: "Piyesta", seed: 3 });
//   scene.add(set.root);             // already placed at LOCATIONS[id].origin
//   set.marks.actors[0]              // where to stand people (world coords)
//   set.marks.cams.wide / ms / mcu   // suggested camera [position, look-at] pairs (world coords)
//   applyLight(scene, camera, "noon") // simple light rig for previews (the engine's world.ts has its own)
//
// Conventions (set-local): ground y = 0, the action happens around (0, 0, 0), the backdrop is toward -z and the
// camera usually stands at +z looking toward -z. World props use MeshLambertMaterial (the bridge's twoTone() can
// be applied to them) and are inked by the ink pass. Sky, clouds, hills, bunting and light bulbs sit on the NOINK
// layer (3) so they never get outlines, like the reference.
import * as THREE from "three";
import { LOCATIONS, LocId } from "./locations";
import { LIGHTS_PH, LOOK_PH, LightPH } from "./lights_ph";
import { hollowBlock, plaster, dirt, concrete, tiles, corrugated, wood, facadePH, signTex, courtFloor, cloth, skyTex, rep, ctex, rng } from "./paint_ph";

export const NOINK = 3;            // same value as ink.ts
type V3 = [number, number, number];
export type Marks = { actors: V3[]; cams: Record<"wide" | "ms" | "mcu", [V3, V3]> };
export type BuiltSet = { id: LocId; root: THREE.Group; marks: Marks; light: LightPH };
export type SetOptions = { occasion?: string; seed?: number; light?: LightPH };

// ---------------- material + mesh helpers ----------------
const matCache = new Map<string, THREE.MeshLambertMaterial>();
export function lam(c: string | THREE.Texture, opts: { side?: THREE.Side; alphaTest?: number; emissive?: string; ei?: number } = {}) {
  const key = (typeof c === "string" ? c : c.uuid) + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) {
    m = typeof c === "string" ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshLambertMaterial({ map: c });
    if (opts.side !== undefined) m.side = opts.side;
    if (opts.alphaTest) { m.alphaTest = opts.alphaTest; m.transparent = false; }
    if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.ei ?? 1; }
    matCache.set(key, m);
  }
  return m;
}
const basic = (c: string | THREE.Texture, side: THREE.Side = THREE.FrontSide) => typeof c === "string" ? new THREE.MeshBasicMaterial({ color: c, side }) : new THREE.MeshBasicMaterial({ map: c, side });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], pos: V3 = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
/** box resting on y = 0 at (x, z) unless y is given (y = bottom) */
function box(w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) { return mesh(new THREE.BoxGeometry(w, h, d), mat, [x, y + h / 2, z]); }
function cyl(r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 20, r2 = r) { return mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat, [x, y + h / 2, z]); }
function noInk(o: THREE.Object3D) { o.traverse((c) => c.layers.set(NOINK)); return o; }
function group(...kids: THREE.Object3D[]) { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; }
function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T { o.position.set(x, y, z); o.rotation.y = ry; return o; }

/** catenary points between a and b sagging by `sag` metres */
function catenary(a: V3, b: V3, sag: number, n = 16) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t)); }
  return pts;
}
function wire(a: V3, b: V3, sag: number, r = 0.012, col = "#2a2420") {
  return mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(catenary(a, b, sag)), 24, r, 5, false), lam(col), [0, 0, 0], false);
}

// ---------------- kit ----------------
/** a 1-2 storey Pinoy house: painted facade (+z), gable roof (red / teal / corrugated), plinth */
export function house(o: { w: number; d?: number; storeys?: number; wall: string; trim?: string; roof: string; door?: string; windows?: number; sign?: string; corr?: boolean; seed?: number }) {
  const d = o.d ?? 5, storeys = o.storeys ?? 1, h = storeys * 2.9 + 0.3;
  const trim = o.trim ?? "#f4ead8";
  const front = facadePH(`${o.wall}${o.w}${storeys}${o.sign ?? ""}${o.seed ?? 0}`, o.w, h, { wall: o.wall, trim, door: o.door ?? "#7a4a2e", windows: o.windows ?? 2, storeys, sign: o.sign });
  const side = rep(plaster(o.wall), d / 2, h / 2);
  const g = new THREE.Group();
  const wall = lam(side);
  g.add(box(o.w, h, d, [wall, wall, lam(o.wall), lam(o.wall), lam(front), wall], 0, 0, -d / 2));
  // gable roof along x
  const rise = 1.3, over = 0.45, half = d / 2 + over;
  const slope = Math.hypot(half, rise);
  const roofMat = o.corr ? lam(rep(corrugated(o.roof), o.w / 1.2, 1)) : lam(o.roof);
  for (const s of [-1, 1]) {
    const p = box(o.w + 2 * over, 0.12, slope, roofMat);
    p.position.set(0, h + rise / 2, -d / 2 + (s * half) / 2);
    p.rotation.x = s * Math.atan2(rise, half);
    g.add(p);
  }
  // gable ends
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) { const gm = mesh(new THREE.ShapeGeometry(tri), lam(o.wall, { side: THREE.DoubleSide }), [s * o.w / 2, h, -d / 2]); gm.rotation.y = Math.PI / 2; g.add(gm); }
  g.userData.roofTop = [0, h + rise + 0.1, -d / 2];
  g.userData.eave = [o.w / 2 + over, h + 0.1, 0.3];
  return g;
}

/** painted hollow-block wall with a cap */
export function blockWall(w: number, h: number, color: string, cap = "#f4ead8") {
  const g = new THREE.Group();
  const m = lam(rep(hollowBlock(color), w / 2, h / 2));
  g.add(box(w, h, 0.2, [m, m, lam(cap), lam(cap), m, m]));
  g.add(box(w + 0.06, 0.08, 0.28, lam(cap), 0, h, 0));
  return g;
}

/** red steel gate with gold spear finials between two pillars with teal caps */
export function gate(w = 3, h = 2, o: { color?: string; pillar?: string; cap?: string; open?: number } = {}) {
  const g = new THREE.Group();
  const red = lam(o.color ?? "#b3161a"), gold = lam("#e0b23a"), pil = lam(rep(plaster(o.pillar ?? "#f9e7c8"), 0.5, 1.2));
  for (const s of [-1, 1]) {
    g.add(box(0.45, h + 0.3, 0.45, pil, s * (w / 2 + 0.225), 0, 0));
    const cap = mesh(new THREE.ConeGeometry(0.38, 0.35, 4), lam(o.cap ?? "#2fa39a"), [s * (w / 2 + 0.225), h + 0.48, 0]); cap.rotation.y = Math.PI / 4; g.add(cap);
  }
  const open = o.open ?? 0;
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group();
    const lw = w / 2;
    for (let x = 0.06; x < lw; x += 0.13) {
      leaf.add(cyl(0.018, h - 0.05, red, s * -x, 0.05, 0, 8));
      leaf.add(mesh(new THREE.ConeGeometry(0.035, 0.12, 8), gold, [s * -x, h + 0.04, 0]));
    }
    for (const y of [0.12, h * 0.5, h - 0.15]) leaf.add(box(lw, 0.05, 0.04, red, s * -lw / 2, y, 0));
    leaf.add(box(lw - 0.1, 0.5, 0.02, red, s * -lw / 2, 0.15, 0));                  // kick plate
    leaf.position.set(s * w / 2, 0, 0);
    leaf.rotation.y = s * -open;
    g.add(leaf);
  }
  return g;
}

const frondTex = () => ctex("frond", 256, 512, (g) => {
  g.clearRect(0, 0, 256, 512);
  g.strokeStyle = "#3f8a3a"; g.lineWidth = 8; g.beginPath(); g.moveTo(128, 512); g.quadraticCurveTo(140, 250, 128, 0); g.stroke();
  for (let y = 20; y < 500; y += 16) {
    const len = 110 * Math.sin((y / 512) * Math.PI) + 10;
    for (const s of [-1, 1]) { g.fillStyle = s < 0 ? "#4aa04a" : "#3a8f3e"; g.beginPath(); g.moveTo(128, y); g.quadraticCurveTo(128 + s * len * 0.6, y - 8, 128 + s * len, y + 26); g.lineTo(128 + s * len * 0.9, y + 32); g.quadraticCurveTo(128 + s * len * 0.5, y + 8, 128, y + 10); g.fill(); }
  }
}, false);
/** coconut palm: curved trunk + drooping fronds */
export function palm(h = 7, seed = 1) {
  const r = rng(seed), g = new THREE.Group();
  const lean = (r() - 0.5) * 0.6;
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.3, h * 0.4, 0), new THREE.Vector3(lean, h, 0)];
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.16, 10, false), lam(rep(wood("#a88a5a"), 1, 6))));
  const top = pts[2], fm = lam(frondTex(), { side: THREE.DoubleSide, alphaTest: 0.5 });
  for (let i = 0; i < 9; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3.2, 1, 6), fm);
    const p = f.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 1.6; p.setZ(k, -0.18 * y * y); p.setY(k, y); }   // droop
    f.geometry.computeVertexNormals();
    f.castShadow = true;
    const holder = new THREE.Group(); holder.position.copy(top);
    holder.rotation.y = (i / 9) * Math.PI * 2 + r();
    f.rotation.x = -0.9 + r() * 0.3;
    holder.add(f); g.add(holder);
  }
  for (let i = 0; i < 4; i++) g.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), lam("#6a8a2a"), [top.x + Math.cos(i * 1.6) * 0.2, top.y - 0.25, top.z + Math.sin(i * 1.6) * 0.2]));
  return g;
}
/** banana plant: green pseudo-stem + big paddle leaves */
export function banana(h = 2.6, seed = 2) {
  const r = rng(seed), g = new THREE.Group();
  g.add(cyl(0.13, h * 0.55, lam("#6aa04a"), 0, 0, 0, 10, 0.16));
  const leaf = lam(ctex("bananaLeaf", 128, 512, (c) => { c.fillStyle = "#4fae4a"; c.beginPath(); c.ellipse(64, 256, 58, 250, 0, 0, 7); c.fill(); c.strokeStyle = "#3a8a3a"; c.lineWidth = 5; c.beginPath(); c.moveTo(64, 0); c.lineTo(64, 512); c.stroke(); c.lineWidth = 2; for (let y = 30; y < 490; y += 22) { c.beginPath(); c.moveTo(64, y); c.lineTo(10, y + 18); c.moveTo(64, y); c.lineTo(118, y + 18); c.stroke(); } }, false), { side: THREE.DoubleSide, alphaTest: 0.5 });
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.9), leaf); f.castShadow = true;
    const hold = new THREE.Group(); hold.position.y = h * 0.55; hold.rotation.y = (i / 6) * Math.PI * 2 + r();
    f.position.set(0, 0.8, 0.35); f.rotation.x = -0.5 - r() * 0.5;
    hold.add(f); g.add(hold);
  }
  return g;
}
export function pottedPlant(seed = 3, pot = "#c0603a") {
  const r = rng(seed), g = new THREE.Group();
  g.add(cyl(0.2, 0.35, lam(pot), 0, 0, 0, 16, 0.15));
  const green = lam(r() < 0.5 ? "#3f9a4a" : "#4fb04f");
  for (let i = 0; i < 7; i++) { const l = mesh(new THREE.ConeGeometry(0.06, 0.7 + r() * 0.4, 6), green, [Math.cos(i) * 0.08, 0.6, Math.sin(i) * 0.08]); l.rotation.set((r() - 0.5) * 0.9, 0, (r() - 0.5) * 0.9); g.add(l); }
  if (r() < 0.5) for (let i = 0; i < 3; i++) g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), lam(["#ff5a8a", "#ffd36a", "#ff7a3a"][i]), [Math.cos(i * 2) * 0.15, 0.85 + r() * 0.2, Math.sin(i * 2) * 0.15]));
  return g;
}
export function powerPole(h = 8) {
  const g = new THREE.Group();
  g.add(cyl(0.12, h, lam("#a8a29a"), 0, 0, 0, 10, 0.15));
  g.add(box(1.6, 0.12, 0.12, lam("#8a8a80"), 0, h - 0.6, 0));
  g.add(cyl(0.22, 0.6, lam("#7f868c"), 0.35, h - 1.5, 0.2, 12));                     // transformer can
  g.userData.tops = [[-0.7, h - 0.5, 0], [0.7, h - 0.5, 0]] as V3[];
  return g;
}
/** multicolour triangle flags on a sagging rope (NOINK) */
export function bunting(a: V3, b: V3, sag = 0.4, colors = ["#e23b5a", "#ffd36a", "#2f7fd0", "#4fb04f", "#ff8a3a", "#a05ad0", "#ffffff"]) {
  const g = new THREE.Group();
  const pts = catenary(a, b, sag, 40);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.008, 4, false), basic("#3a3030")));
  const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.13, 0, 0), new THREE.Vector3(0.13, 0, 0), new THREE.Vector3(0, -0.3, 0)]);
  tri.computeVertexNormals();
  const curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength();
  const n = Math.floor(len / 0.34);
  for (let i = 1; i < n; i++) {
    const p = curve.getPointAt(i / n), tg = curve.getTangentAt(i / n);
    const f = new THREE.Mesh(tri, new THREE.MeshLambertMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
    f.position.copy(p); f.rotation.y = Math.atan2(-tg.z, tg.x);
    f.castShadow = false;                 // thin flags cast rows of dash-like shadows that read as artifacts
    g.add(f);
  }
  return noInk(g);
}
/** parol: five-point star lantern with a ring; glow > 1 is HDR (bloom picks it up at night) */
export function parol(size = 0.8, color = "#ffd36a", glow = 0) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? size * 0.42 : size, a = (i / 10) * Math.PI * 2 + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  geo.translate(0, 0, -0.05);
  const m = new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: glow });
  const g = group(mesh(geo, m));
  g.add(mesh(new THREE.TorusGeometry(size * 1.15, 0.03, 6, 40), lam("#2fa04a"), [0, 0, 0], false));
  for (const x of [-0.25, 0, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.04, size * 1.2, 0.01), lam(x ? "#e23b5a" : "#ffd36a"), [x * size, -size * 1.5, 0], false));
  return g;
}
export function stringLights(a: V3, b: V3, sag = 0.3, glow = 0.4) {
  const g = new THREE.Group();
  const pts = catenary(a, b, sag, 30);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.006, 4, false), basic("#2a3a2a")));
  const cols = ["#ff5a5a", "#ffd36a", "#5ac8ff", "#7aff7a", "#ff8af0"];
  const curve = new THREE.CatmullRomCurve3(pts), n = Math.floor(curve.getLength() / 0.3);
  for (let i = 1; i < n; i++) { const c = cols[i % cols.length]; g.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: glow }), curve.getPointAt(i / n).toArray() as V3, false)); }
  return noInk(g);
}
export function table(w = 2, d = 0.9, h = 0.76, top: THREE.Material = lam(rep(wood("#b07a44"), 1, 1)), clothMat?: THREE.Material) {
  const g = new THREE.Group();
  g.add(box(w, 0.05, d, clothMat ?? top, 0, h - 0.05, 0));
  if (clothMat) { g.add(box(w + 0.04, 0.22, 0.02, clothMat, 0, h - 0.25, d / 2 + 0.01)); g.add(box(w + 0.04, 0.22, 0.02, clothMat, 0, h - 0.25, -d / 2 - 0.01)); }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cyl(0.025, h - 0.05, lam("#5a5a60"), x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 8));
  return g;
}
/** monobloc plastic chair */
export function monobloc(color = "#f2f2f2") {
  const g = new THREE.Group(), m = lam(color);
  g.add(box(0.46, 0.04, 0.44, m, 0, 0.44, 0));
  const back = box(0.46, 0.45, 0.04, m, 0, 0.46, -0.21); back.rotation.x = -0.12; g.add(back);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cyl(0.025, 0.45, m, x * 0.2, 0, z * 0.19, 8); l.rotation.z = x * 0.08; g.add(l); }
  return g;
}
export function bench(w = 1.8, color = "#8a5a32") {
  const g = new THREE.Group(), m = lam(rep(wood(color), 1, 1));
  g.add(box(w, 0.06, 0.38, m, 0, 0.42, 0));
  g.add(box(w, 0.32, 0.05, m, 0, 0.55, -0.17));
  for (const x of [-1, 1]) { g.add(box(0.06, 0.42, 0.34, m, x * (w / 2 - 0.1), 0, 0)); }
  return g;
}
export const waterDrum = (color = "#2f7fd0") => group(cyl(0.3, 0.88, lam(color), 0, 0, 0, 20), cyl(0.31, 0.04, lam("#1f5f9a"), 0, 0.3, 0), cyl(0.31, 0.04, lam("#1f5f9a"), 0, 0.6, 0));
export const kaldero = (r = 0.22) => group(cyl(r, r * 1.1, lam("#c9ced6"), 0, 0, 0, 20), mesh(new THREE.SphereGeometry(r * 1.02, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam("#d8dde4"), [0, r * 1.1, 0]), cyl(0.025, 0.06, lam("#2a2420"), 0, r * 1.1 + r * 0.95, 0, 8));
export function counter(w: number, h = 0.95, d = 0.7, topMat: THREE.Material = lam(rep(tiles(), w / 1.2, 0.6))) {
  const front = lam(rep(tiles(), w / 1.2, h / 1.2));
  return box(w, h, d, [front, front, topMat, front, front, front]);
}
/** market / sidewalk stall: table + tarp roof on posts */
export function stall(w = 2.4, tarp = "#e14b3a", counterCol = "#d8d0c0") {
  const g = new THREE.Group();
  g.add(box(w, 0.85, 0.9, lam(counterCol), 0, 0, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(cyl(0.035, 2.3, lam("#7f868c"), x * (w / 2 - 0.05), 0, z * 0.6 - 0.1, 8));
  const roof = box(w + 0.4, 0.04, 1.8, lam(rep(cloth(tarp, "#ffffff", "stripes"), 2, 1)), 0, 2.3, -0.1); roof.rotation.x = 0.12; g.add(roof);
  return g;
}
export function fruitPile(color: string, n = 14, r0 = 0.07, seed = 4) {
  const r = rng(seed), g = new THREE.Group(), m = lam(color);
  for (let i = 0; i < n; i++) { const a = r() * 6.28, d = r() * 0.25; g.add(mesh(new THREE.SphereGeometry(r0 * (0.8 + r() * 0.4), 10, 8), m, [Math.cos(a) * d, r0 + (i > n * 0.6 ? r0 * 1.4 : 0), Math.sin(a) * d * 0.6], false)); }
  return g;
}
/** tricycle: motorbike + sidecar with a roof (own colours) */
export function tricycle(color = "#d83a2e", accent = "#2f7fd0") {
  const g = new THREE.Group(), c = lam(color), a = lam(accent), dark = lam("#2a2424");
  const wheel = (x: number, z: number) => { const w = mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 20), dark, [x, 0.3, z]); w.rotation.y = Math.PI / 2; return w; };
  g.add(wheel(0, 0.75), wheel(0, -0.65), wheel(0.95, -0.2));
  g.add(box(0.25, 0.35, 1.3, c, 0, 0.35, 0));                     // bike body
  g.add(box(0.3, 0.12, 0.5, dark, 0, 0.75, -0.2));                 // seat
  g.add(cyl(0.02, 0.6, lam("#c9ced6"), 0, 0.6, 0.65, 8));          // fork
  g.add(box(0.6, 0.04, 0.04, lam("#c9ced6"), 0, 1.2, 0.62));       // handlebar
  g.add(box(0.9, 0.9, 1.3, c, 0.95, 0.35, -0.2));                  // sidecar body
  g.add(box(0.92, 0.12, 1.32, a, 0.95, 0.85, -0.2));               // stripe
  g.add(box(1.25, 0.06, 1.6, a, 0.75, 1.9, -0.25));                // roof
  for (const [x, z] of [[0.45, 0.45], [1.35, 0.45], [0.45, -0.95], [1.35, -0.95]]) g.add(cyl(0.025, 0.65, lam("#c9ced6"), x, 1.25, z, 6));
  return g;
}
export function basketballRing(h = 3.05) {
  const g = new THREE.Group();
  g.add(cyl(0.1, h + 0.9, lam("#2f7fd0"), 0, 0, -1.2, 12));
  g.add(box(0.1, 0.1, 1.2, lam("#2f7fd0"), 0, h + 0.6, -0.6));
  g.add(box(1.8, 1.05, 0.06, lam("#f4f4f4"), 0, h - 0.15, 0));
  g.add(box(0.6, 0.45, 0.065, lam("#d8481e"), 0, h + 0.05, 0.002));
  g.add(box(0.5, 0.35, 0.07, lam("#f4f4f4"), 0, h + 0.1, 0.004));
  const ring = mesh(new THREE.TorusGeometry(0.23, 0.02, 8, 24), lam("#d8481e"), [0, h, 0.3], false); ring.rotation.x = Math.PI / 2; g.add(ring);
  g.add(mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.4, 12, 1, true), new THREE.MeshLambertMaterial({ color: "#ffffff", wireframe: true }), [0, h - 0.2, 0.3], false));
  return g;
}
/** an unlit sign board (signs lit by a side sun go unreadable: bridge gotcha) */
export function sign(text: string, w = 2, h = 0.6, bg = "#fff6df", fg = "#d8382e") {
  const g = new THREE.Group();
  const face = mesh(new THREE.PlaneGeometry(w, h), basic(signTex(text, bg, fg, 512, Math.round((512 * h) / w))), [0, 0, 0.03], false);
  g.add(box(w + 0.08, h + 0.08, 0.05, lam("#2a2420"), 0, -h / 2 - 0.04, 0), face);
  return g;
}
export function clock() {
  const t = ctex("clockface", 128, 128, (g) => { g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 64, 60, 0, 7); g.fill(); g.strokeStyle = "#2a2420"; g.lineWidth = 6; g.stroke(); for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.fillStyle = "#2a2420"; g.fillRect(64 + Math.cos(a) * 48 - 3, 64 + Math.sin(a) * 48 - 3, 6, 6); } g.lineWidth = 5; g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(88, 72); g.stroke(); }, false);
  const c = mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.05, 24), [lam("#2a2420"), lam(t), lam("#2a2420")], [0, 0, 0], false);
  c.rotation.x = Math.PI / 2;
  return c;
}
/** shelf with jars and bottles (sari-sari, barber, karinderya) */
export function shelf(w = 1.6, h = 1.8, seed = 5) {
  const r = rng(seed), g = new THREE.Group(), m = lam(rep(wood("#9b6a3c"), 1, 1));
  for (const x of [-1, 1]) g.add(box(0.04, h, 0.35, m, x * w / 2, 0, 0));
  for (let y = 0.4; y < h; y += 0.45) {
    g.add(box(w, 0.03, 0.35, m, 0, y, 0));
    for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += 0.16 + r() * 0.06) {
      const col = ["#e23b2e", "#ffd36a", "#2fa04a", "#2f7fd0", "#ff8a3a", "#ffffff"][Math.floor(r() * 6)];
      if (r() < 0.5) g.add(cyl(0.05, 0.22, lam(col), x, y + 0.03, 0, 10));
      else g.add(box(0.11, 0.18, 0.11, lam(col), x, y + 0.03, 0));
    }
  }
  return g;
}
/** hanging snack strips (sari-sari window) */
export function snackStrips(w = 1.2, seed = 6) {
  const r = rng(seed), g = new THREE.Group();
  for (let x = -w / 2; x < w / 2; x += 0.14) {
    const col = ["#ff5a3a", "#ffd36a", "#5ac8ff", "#7ad04a", "#ff8af0"][Math.floor(r() * 5)];
    for (let k = 0; k < 4; k++) g.add(box(0.11, 0.13, 0.01, lam(col), x, -0.14 * k - 0.15, 0));
  }
  return g;
}
export function fluorescent(len = 1.2) { return noInk(group(box(len, 0.05, 0.06, new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: new THREE.Color("#f4fff8"), emissiveIntensity: 1.4 })))); }
/** simple open room: floor + back + side walls (+ optional ceiling); front (+z) open for the camera */
export function room(w: number, d: number, h: number, wallMat: THREE.Material, floorMat: THREE.Material, ceiling = true) {
  const g = new THREE.Group();
  const fl = mesh(new THREE.PlaneGeometry(w, d + 8), floorMat, [0, 0.001, -d / 2 + 4], false); fl.rotation.x = -Math.PI / 2; g.add(fl);   // runs 8 m toward the camera
  g.add(box(w, h, 0.15, wallMat, 0, 0, -d));
  for (const s of [-1, 1]) g.add(box(0.15, h, d, wallMat, s * w / 2, 0, -d / 2));
  if (ceiling) g.add(box(w, 0.1, d, lam("#f2efe8"), 0, h, -d / 2));
  return g;
}

// ---------------- background (sky, clouds, hills) ----------------
const cloudTex = () => ctex("cloudFlat", 512, 256, (g) => {
  g.fillStyle = "#ffffff";
  for (const [x, y, r] of [[120, 170, 70], [200, 130, 90], [300, 120, 80], [380, 160, 70], [250, 180, 80], [160, 190, 60], [340, 195, 55]]) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.fillStyle = "rgba(200,215,240,0.8)"; g.fillRect(60, 200, 400, 56);
  g.globalCompositeOperation = "destination-out"; g.fillRect(0, 228, 512, 28);
}, false);
const hillTex = (col: string) => ctex("hills" + col, 2048, 256, (g, r) => {
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 256);
  for (let x = 0; x <= 2048; x += 16) g.lineTo(x, 120 - 60 * Math.sin(x / 300) - 30 * Math.sin(x / 113 + 1) - 10 * Math.sin(x / 41));
  g.lineTo(2048, 256); g.closePath(); g.fill();
  g.fillStyle = "#" + new THREE.Color(col).multiplyScalar(0.85).getHexString();
  for (let i = 0; i < 30; i++) { const x = r() * 2048; g.beginPath(); g.arc(x, 150 + r() * 60, 12 + r() * 20, 0, 7); g.fill(); }
}, false);

export function background(light: LightPH, seed = 1, opts: { hills?: boolean; clouds?: boolean } = {}) {
  const g = new THREE.Group();
  const look = LOOK_PH[light];
  const sky = new THREE.Mesh(new THREE.SphereGeometry(450, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex([...look.sky.c].reverse()), side: THREE.BackSide, fog: false, depthWrite: false }));
  sky.renderOrder = -1; g.add(sky);
  const r = rng(seed);
  if (opts.clouds !== false && light !== "night") for (let i = 0; i < 7; i++) {
    const c = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshBasicMaterial({ map: cloudTex(), transparent: true, depthWrite: false, fog: false, color: look.cloud.lit }));
    const a = -Math.PI / 2 + (r() - 0.5) * 2.4;
    c.position.set(Math.cos(a) * 300, 60 + r() * 70, Math.sin(a) * 300); c.lookAt(0, c.position.y * 0.6, 0);
    g.add(c);
  }
  if (opts.hills !== false) {
    const hc = light === "night" ? "#1c3a3a" : light === "golden" ? "#6a8a5a" : "#5fbf7a";
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(220, 220, 45, 64, 1, true), new THREE.MeshBasicMaterial({ map: hillTex(hc), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false }));
    ring.position.y = 10; (ring.material as THREE.MeshBasicMaterial).map!.repeat.set(3, 1); (ring.material as THREE.MeshBasicMaterial).map!.wrapS = THREE.RepeatWrapping;
    g.add(ring);
  }
  return noInk(g);
}

// ---------------- occasion decor ----------------
export type DecorAnchors = { roofs: V3[]; spans: [V3, V3][] };
export function decorate(root: THREE.Group, occasion: string, anchors: DecorAnchors, light: LightPH) {
  const occ = occasion.toLowerCase();
  const glow = light === "night" ? 2.5 : 0.15;
  if (occ.includes("pasko") || occ.includes("christmas")) {
    anchors.roofs.forEach((p, i) => root.add(at(parol(0.55, ["#ffd36a", "#ff5a5a", "#5ac8ff"][i % 3], glow), p[0], p[1] + 0.6, p[2])));
    anchors.spans.forEach(([a, b]) => root.add(stringLights(a, b, 0.3, light === "night" ? 2 : 0.3)));
  } else if (occ.includes("piyesta") || occ.includes("fiesta") || occ.includes("sinulog")) {
    anchors.spans.forEach(([a, b], i) => { root.add(bunting(a, b, 0.35)); root.add(bunting([a[0], a[1] - 0.5, a[2] + 0.8], [b[0], b[1] - 0.5, b[2] + 0.8 + i * 0.1], 0.45)); });
  } else if (occ.includes("undas")) {
    for (let i = 0; i < 40; i++) { const x = (i % 10) * 0.3 - 1.5, z = Math.floor(i / 10) * 0.3 + 1; root.add(cyl(0.025, 0.18, new THREE.MeshLambertMaterial({ color: "#fff6df", emissive: new THREE.Color("#ffd890"), emissiveIntensity: glow }), x, 0, z, 8)); }
  } else if (occ.includes("graduation") || occ.includes("birthday")) {
    anchors.spans.slice(0, 1).forEach(([a, b]) => root.add(bunting(a, b, 0.3, ["#ffd36a", "#ffffff"])));
  }
  // ordinary days: no decor
}

// ---------------- layouts ----------------
type Ctx = { r: () => number; light: LightPH; anchors: DecorAnchors; occasion: string };
type Layout = (root: THREE.Group, c: Ctx) => Marks;
const HOUSE_COLS = ["#d4a6d2", "#f6d178", "#53aa8c", "#f2a0b0", "#9ad0f0", "#ffb36b", "#b8e08a"];
const ROOF_COLS = ["#b13a24", "#c0392b", "#2fa39a", "#9d1011"];

/** a row of houses along x at depth z (backdrop) */
function houseRow(root: THREE.Group, c: Ctx, x0: number, x1: number, z: number, ry = 0, signs: string[] = []) {
  let x = x0, i = 0;
  while (x < x1) {
    const w = 5 + Math.floor(c.r() * 3);
    const h = house({ w, storeys: c.r() < 0.3 ? 2 : 1, wall: HOUSE_COLS[Math.floor(c.r() * HOUSE_COLS.length)], roof: ROOF_COLS[Math.floor(c.r() * ROOF_COLS.length)], windows: 2, sign: signs[i], corr: c.r() < 0.4, seed: Math.floor(c.r() * 1000) });
    const g = at(h, 0, 0, 0, ry);
    const cx = x + w / 2;
    g.position.set(ry ? z : cx, 0, ry ? cx : z);
    root.add(g);
    const top = h.userData.roofTop as V3;
    c.anchors.roofs.push(ry ? [z, top[1], cx] : [cx, top[1], z + top[2]]);
    x += w + 0.6 + c.r() * 1.2; i++;
  }
}
function trees(root: THREE.Group, c: Ctx, spots: [number, number][]) {
  spots.forEach(([x, z], i) => root.add(at(c.r() < 0.65 ? palm(6 + c.r() * 4, i + 7) : banana(2.4 + c.r(), i + 3), x, 0, z)));
}
function poles(root: THREE.Group, xs: number[], z: number) {
  const tops: V3[] = [];
  xs.forEach((x) => { root.add(at(powerPole(), x, 0, z)); tops.push([x - 0.7, 7.5, z], [x + 0.7, 7.5, z]); });
  for (let i = 0; i + 2 < tops.length; i += 2) { root.add(wire(tops[i], tops[i + 2], 0.5)); root.add(wire(tops[i + 1], tops[i + 3], 0.5)); }
}
function ground(root: THREE.Group, mat: THREE.Material, w = 80, d = 80, z = -20) {
  const g = mesh(new THREE.PlaneGeometry(w, d), mat, [0, 0, z], false); g.rotation.x = -Math.PI / 2; root.add(g);
}
const cams = (wide: [V3, V3], ms: [V3, V3], mcu: [V3, V3]) => ({ wide, ms, mcu });

const LAYOUTS: Partial<Record<LocId, Layout>> = {
  barberya: (root, c) => {
    const W = 5, D = 4.5, H = 3;
    root.add(room(W, D, H, lam(rep(plaster("#7fd0e0"), 2, 1.5)), lam(rep(tiles("#f4f4f4", "#9aa0a8", "#2a2a30", "none"), 3, 3))));
    for (const x of [-1.2, 1.2]) {
      root.add(at(group(box(1.3, 1.1, 0.05, lam("#2a2420"), 0, 1.05, 0), mesh(new THREE.PlaneGeometry(1.2, 1.0), new THREE.MeshLambertMaterial({ color: "#cfe6ee", emissive: new THREE.Color("#a8d0dc"), emissiveIntensity: 0.25 }), [0, 1.6, 0.03], false)), x, 0, -D + 0.1));
      const chair = group(cyl(0.25, 0.08, lam("#c9ced6"), 0, 0, 0), cyl(0.06, 0.45, lam("#c9ced6"), 0, 0.08, 0), box(0.6, 0.15, 0.55, lam("#d8382e"), 0, 0.53, 0), box(0.6, 0.7, 0.12, lam("#d8382e"), 0, 0.68, -0.25), box(0.08, 0.12, 0.5, lam("#c9ced6"), -0.32, 0.75, 0), box(0.08, 0.12, 0.5, lam("#c9ced6"), 0.32, 0.75, 0));
      root.add(at(chair, x, 0, -D + 1.3));
    }
    root.add(at(counter(4.4, 0.85, 0.45, lam("#f2f2f2")), 0, 0, -D + 0.35));
    root.add(at(group(cyl(0.07, 0.25, new THREE.MeshLambertMaterial({ color: "#3ac8f0", transparent: true, opacity: 0.8 }), 0, 0.85, 0)), -0.3, 0, -D + 0.35));
    root.add(at(box(0.4, 0.22, 0.2, lam("#5a3a2a")), 0.4, 0.85, -D + 0.35));                 // radio
    root.add(at(sign("GUPIT 80", 1.1, 0.5), 0, 2.55, -D + 0.1));
    root.add(at(clock(), 1.9, 2.4, -D + 0.1));
    root.add(at(bench(1.6), -1.6, 0, -0.6, Math.PI / 2));
    root.add(at(fluorescent(1.4), 0, H - 0.08, -D / 2));
    root.add(at(pottedPlant(11), 2.1, 0, -0.5));
    return { actors: [[-1.2, 0, -D + 1.6], [0.2, 0, -1.6], [1.2, 0, -D + 1.6]], cams: cams([[0, 1.6, 3.2], [0, 1.2, -2]], [[0.6, 1.3, 1.2], [0, 1.1, -2.3]], [[0.3, 1.35, 0.3], [0.2, 1.3, -1.6]]) };
  },
  karinderya: (root, c) => {
    const W = 7, D = 5, H = 3;
    root.add(room(W, D, H, lam(rep(plaster("#ffd36a"), 3, 1.5)), lam(rep(concrete("#d8c4a0"), 2, 2)), false));
    const awn = box(W + 1, 0.06, 2.5, lam(rep(corrugated("#2fa39a"), W / 1.2, 1)), 0, H, 0.6); awn.rotation.x = 0.1; root.add(awn);
    root.add(at(counter(4.5, 0.95, 0.7, lam("#e8e4dc")), -0.8, 0, -D + 0.6));
    for (let i = 0; i < 6; i++) root.add(at(kaldero(0.17), -2.7 + i * 0.75, 0.95, -D + 0.6));
    root.add(at(sign("ULAM 60 • KANIN 15", 2.6, 0.7, "#2a5a3a", "#fff6df"), -0.8, 2.6, -D + 0.1));
    root.add(at(shelf(1.4, 1.8, 9), 2.6, 0, -D + 0.3));
    const oil = lam(rep(cloth("#e8483a", "#ffffff", "check"), 3, 1));
    for (const z of [-1.9, -0.3]) { root.add(at(table(2.6, 0.8, 0.76, oil, oil), -0.3, 0, z)); root.add(at(bench(2.4, "#6a4a2a"), -0.3, 0, z + 0.65, Math.PI)); root.add(at(bench(2.4, "#6a4a2a"), -0.3, 0, z - 0.65)); }
    root.add(at(group(cyl(0.18, 1.2, lam("#c9ced6"), 0, 0, 0, 10, 0.25), mesh(new THREE.SphereGeometry(0.3, 16, 10), lam("#2f7fd0"), [0, 1.35, 0])), 3, 0, -1.2));   // stand fan
    ground(root, lam(rep(dirt("#f0cf8a", false), 10, 10)), 60, 40, 10);
    houseRow(root, c, -14, 14, 22, Math.PI); trees(root, c, [[-5, 3], [5.5, 2.5]]);
    c.anchors.spans.push([[-3.5, 2.9, 1.8], [3.5, 2.9, 1.8]]);
    return { actors: [[-1.2, 0, -D + 1.3], [0.8, 0, -1.2], [-0.8, 0, 0.6]], cams: cams([[0.5, 1.7, 4.5], [0, 1.1, -2.5]], [[1, 1.3, 1.8], [-0.5, 1.1, -3]], [[0.2, 1.35, 0.4], [-0.9, 1.3, -3.6]]) };
  },
  tricycle_terminal: (root, c) => {
    ground(root, lam(rep(concrete("#cfc8bc"), 10, 10)));
    const shed = group(...[-2, 2].flatMap((x) => [cyl(0.06, 2.6, lam("#7f868c"), x, 0, -3), cyl(0.06, 2.4, lam("#7f868c"), x, 0, -1.6)]));
    const roof = box(5, 0.06, 2.2, lam(rep(corrugated("#f6d178"), 4, 1)), 0, 2.5, -2.3); roof.rotation.x = -0.08; shed.add(roof);
    shed.add(at(bench(3.4, "#2f7fd0"), 0, 0, -2.8));
    shed.add(at(sign("PARADAHAN NG TRAYSIKEL", 3.6, 0.6, "#2f7fd0", "#ffffff"), 0, 3.05, -1.5));
    root.add(at(shed, -3.5, 0, 0));
    const cols: [string, string][] = [["#d83a2e", "#2f7fd0"], ["#2fa04a", "#ffd36a"], ["#2f7fd0", "#ffffff"], ["#ff8a3a", "#2a2a30"]];
    cols.forEach(([a, b], i) => root.add(at(tricycle(a, b), 1.2 + i * 1.9, 0, -2.2, -0.15)));
    houseRow(root, c, -16, 18, -7, 0, ["", "TINDAHAN", ""]);
    poles(root, [-9, 3, 15], -5.5); trees(root, c, [[-11, -6], [9, -6.2], [16, -7]]);
    c.anchors.spans.push([[-8, 4.2, -4.5], [10, 4.2, -4.5]]);
    return { actors: [[0, 0, 0], [1.6, 0, -0.8], [-2.5, 0, -2.2]], cams: cams([[1, 2.2, 9], [1, 1.2, -3]], [[0.8, 1.3, 3.5], [0.6, 1.1, -1]], [[0.2, 1.35, 1.4], [0, 1.3, 0]]) };
  },
  sari_sari: (root, c) => {
    ground(root, lam(rep(dirt(), 10, 10)));
    const Z = -4.5;                                   // store front line; the yard is in front of it
    const store = house({ w: 6, wall: "#f6d178", roof: "#2fa39a", windows: 1, sign: "SARI-SARI STORE", corr: true, seed: 77 });
    root.add(at(store, 0.5, 0, Z));
    // store window: dark opening + green grill + counter + shelves + snack strips
    root.add(at(box(2.6, 1.3, 0.05, lam("#3a2e2a")), 1.5, 0.95, Z + 0.03));
    for (let x = -1.25; x <= 1.25; x += 0.16) root.add(at(cyl(0.012, 1.3, lam("#2fa39a"), 0, 0, 0, 6), 1.5 + x, 0.95, Z + 0.08));
    root.add(at(box(2.8, 0.08, 0.45, lam(rep(wood("#9b6a3c"), 1, 1))), 1.5, 0.92, Z + 0.25));
    root.add(at(shelf(2.2, 1.6, 12), 1.5, 0.6, Z - 0.8));
    root.add(at(snackStrips(2.2, 4), 1.5, 2.25, Z + 0.1));
    root.add(at(bench(1.7, "#8a5a32"), -1.4, 0, Z + 0.6));
    for (let i = 0; i < 2; i++) root.add(at(group(box(0.45, 0.3, 0.35, lam("#e8483a")), ...[0, 1, 2, 3].map((k) => cyl(0.035, 0.25, lam("#3a2a20"), -0.15 + (k % 2) * 0.3, 0.3, -0.08 + Math.floor(k / 2) * 0.16, 8))), 3.4, i * 0.3, Z + 0.6));
    root.add(at(waterDrum(), -2.9, 0, Z + 0.5)); root.add(at(pottedPlant(5), -2.4, 0, Z + 1.0)); root.add(at(pottedPlant(8), 3.9, 0, Z + 1.2));
    // the yard's edge: a low painted wall with a red gate on the left, neighbours beyond
    root.add(at(blockWall(6, 1.6, "#f2a0b0"), -7.5, 0, -2.5));
    root.add(at(gate(2.6, 1.8, { open: 0.5 }), -3.6, 0, -2.5));
    houseRow(root, c, -20, -5, -8, 0); houseRow(root, c, 4.5, 20, -9, 0);
    poles(root, [-6, 7], -1.2); trees(root, c, [[-10, -12], [8, -13], [13, -11], [-2, -14]]);
    c.anchors.spans.push([[-6.7, 5.2, -1.2], [7.7, 5.2, -1.2]], [[-6, 4.2, -3], [6, 4.2, -3.5]]);
    return { actors: [[1.2, 0, Z + 1.3], [-0.4, 0, Z + 2.6], [-1.6, 0, Z + 1.9]], cams: cams([[0.2, 1.35, 4.5], [0.2, 1.9, -6]], [[0.3, 1.3, 0.3], [0.4, 1.3, Z + 1.5]], [[-0.3, 1.35, -0.7], [-0.4, 1.3, Z + 2.6]]) };
  },
  palengke: (root, c) => {
    const W = 14, D = 10, H = 4.2;
    root.add(room(W, D, H, lam(rep(hollowBlock("#dfe6e0"), 7, 2)), lam(rep(concrete("#a8a8a0"), 3, 3)), false));
    const roof = box(W, 0.06, D, lam(rep(corrugated("#c9ced6"), 10, 1)), 0, H, -D / 2); root.add(roof);
    const tarps = ["#e14b3a", "#2f7fd0", "#ffd36a", "#2fa04a"];
    const piles = ["#ff8a3a", "#ffd36a", "#7ad04a", "#d83a5a", "#a05ad0"];
    for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
      const x = -4.8 + i * 3.2, z = -2.2 - row * 3.6;
      root.add(at(stall(2.6, tarps[(i + row) % 4]), x, 0, z));
      for (let k = 0; k < 3; k++) root.add(at(fruitPile(piles[(i * 3 + k + row) % 5], 12, 0.07, i * 7 + k + row), x - 0.8 + k * 0.8, 0.85, z));
      root.add(at(noInk(group(mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshLambertMaterial({ color: "#fff6df", emissive: new THREE.Color("#ffe8a0"), emissiveIntensity: 1.6 })), cyl(0.005, 0.6, basic("#2a2420"), 0, 0.05, 0, 4))), x, 2.0, z + 0.3));
    }
    root.add(at(group(box(0.35, 0.3, 0.3, lam("#d83a2e")), box(0.45, 0.03, 0.45, lam("#c9ced6"), 0, 0.3, 0)), 0.4, 0.85, -2.2));   // scale
    root.add(at(sign("PALENGKE NG BAYAN", 4, 0.7, "#2fa04a", "#ffffff"), 0, 3.6, -D + 0.1));
    return { actors: [[0, 0, -0.9], [1.4, 0, -1.2], [-1.6, 0, -1.0]], cams: cams([[0.5, 2.2, 5], [0, 1.2, -4]], [[0.6, 1.4, 2.4], [0.2, 1.1, -1.5]], [[0.2, 1.35, 0.6], [0, 1.3, -0.9]]) };
  },
  basketball: (root, c) => {
    ground(root, lam(rep(dirt("#e8c98a", false), 10, 10)));
    const court = mesh(new THREE.PlaneGeometry(15, 14), lam(courtFloor()), [0, 0.01, -4], false); court.rotation.x = -Math.PI / 2; root.add(court);
    root.add(at(basketballRing(), 0, 0, -10.2));
    const shed = group(...[-1.8, 1.8].map((x) => cyl(0.06, 2.6, lam("#2f7fd0"), x, 0, 0)), box(4.2, 0.06, 2, lam(rep(corrugated("#2f7fd0"), 3, 1)), 0, 2.6, 0.5), at(bench(3), 0, 0, 0.6));
    shed.add(at(sign("BRGY. LIGA 2026", 3, 0.6, "#ffd36a", "#2a2a30"), 0, 3.1, -0.4));
    root.add(at(shed, 9.5, 0, -3, -Math.PI / 2));
    root.add(at(blockWall(30, 1.8, "#f6d178"), 0, 0, -12));
    houseRow(root, c, -20, 20, -15, 0); poles(root, [-10, 10], -13); trees(root, c, [[-13, -12.5], [13, -12.8], [-8, -14]]);
    c.anchors.spans.push([[-7.5, 4.5, -11], [7.5, 4.5, -11]]);
    return { actors: [[0, 0, -2.5], [1.5, 0, -3.5], [-1.5, 0, -3.2]], cams: cams([[0, 2.6, 6.5], [0, 1.6, -6]], [[0.5, 1.4, 1], [0, 1.2, -3]], [[0.2, 1.35, -0.8], [0, 1.3, -2.5]]) };
  },
  piyesta_kalye: (root, c) => {
    ground(root, lam(rep(concrete("#d8c4a0"), 10, 10)));
    houseRow(root, c, -22, 22, -5, 0);
    houseRow(root, c, -20, 24, 9, Math.PI);
    // bamboo welcome arch over the road
    const bam = lam(rep(wood("#c8b060", true), 1, 4));
    const arch = group(cyl(0.18, 5, bam, -4, 0, 0, 10), cyl(0.18, 5, bam, 4, 0, 0, 10), box(8.6, 0.35, 0.35, bam, 0, 4.8, 0));
    arch.add(at(sign("MALIGAYANG PIYESTA!", 6, 0.9, "#ffd36a", "#d83a2e"), 0, 4.75, 0.22));
    root.add(at(arch, 0, 0, -0.5));
    const tc = lam(rep(cloth("#ffffff", "#2fa04a", "leaves"), 3, 1));
    for (const x of [-6.5, 5.5]) { root.add(at(table(2.6, 0.9, 0.76, tc, tc), x, 0, -3.2)); for (let k = 0; k < 4; k++) root.add(at(group(cyl(0.16, 0.03, lam("#ffffff")), mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, 6.3, 0, 1.6), lam(["#ff8a3a", "#ffd36a", "#d83a2e", "#7ad04a"][k]), [0, 0.03, 0])), x - 0.9 + k * 0.6, 0.76, -3.2)); }
    poles(root, [-11, 11], -4.2); trees(root, c, [[-15, -8], [15, -8.5]]);
    for (const z of [-4.2, -2.4, 2.2, 4.2]) c.anchors.spans.push([[-9, 5.6, z], [9, 5.6, z + 0.4]]);   // clear of the arch sign (z -0.3)
    return { actors: [[0, 0, 1.5], [1.5, 0, 2.2], [-1.5, 0, 2.0]], cams: cams([[0, 2, 12], [0, 2.2, -2]], [[0.5, 1.4, 5], [0, 1.2, 1.5]], [[0.2, 1.35, 3.2], [0, 1.3, 1.5]]) };
  },
  covered_court: (root, c) => {
    ground(root, lam(rep(dirt("#e8c98a", false), 10, 10)));
    const court = mesh(new THREE.PlaneGeometry(18, 16), lam(courtFloor("#3a7aa8", "#2a5a8a")), [0, 0.01, -5], false); court.rotation.x = -Math.PI / 2; root.add(court);
    for (const x of [-9, -3, 3, 9]) for (const z of [-13, 3]) root.add(cyl(0.22, 7, lam("#c9ced6"), x, 0, z, 12));
    // low gable roof of corrugated sheet on trusses
    const rm = lam(rep(corrugated("#c9ced6"), 1, 12), { side: THREE.DoubleSide });
    for (const s2 of [-1, 1]) { const p = box(9.6, 0.08, 17.5, rm, s2 * 4.6, 7.5, -5); p.rotation.z = s2 * -0.2; root.add(p); }
    for (const z of [-13, -9, -5, -1, 3]) root.add(box(18.4, 0.15, 0.15, lam("#8a8a90"), 0, 7.0, z));
    // stage with tarp
    root.add(at(box(8, 0.9, 3.5, lam(rep(wood("#8a5a32"), 4, 2))), 0, 0, -11.5));
    root.add(at(sign("BARANGAY GABI NG PARANGAL", 7, 1.6, "#2f7fd0", "#ffd36a"), 0, 3.6, -13));
    for (const x of [-3.6, 3.6]) root.add(at(box(0.7, 1.4, 0.6, lam("#2a2a30")), x, 0.9, -10.4));
    for (let row = 0; row < 3; row++) for (let i = 0; i < 8; i++) root.add(at(monobloc(["#f2f2f2", "#2fa04a", "#e23b2e"][row]), -4.2 + i * 1.2, 0, -6.5 + row * 1.3, Math.PI));
    houseRow(root, c, -24, 24, -18, 0); trees(root, c, [[-14, -16], [14, -16.5]]);
    c.anchors.spans.push([[-8.8, 6, -12.8], [8.8, 6, -12.8]], [[-8.8, 6, 2.8], [8.8, 6, 2.8]]);
    return { actors: [[0, 0, -3.5], [1.4, 0, -4], [-1.4, 0, -3.8]], cams: cams([[0, 2.6, 8], [0, 2, -8]], [[0.6, 1.4, 0.5], [0, 1.2, -4]], [[0.2, 1.35, -1.6], [0, 1.3, -3.5]]) };
  },
};

/** fallback for places without a hand-made layout yet: a street or a room in the place's palette, with a sign */
const genericLayout = (id: LocId): Layout => (root, c) => {
  const L = LOCATIONS[id], pal = Object.values(L.palette);
  if (L.indoor) {
    root.add(room(7, 5, 3, lam(rep(plaster(pal[0] ?? "#f2efe8"), 3, 1.5)), lam(rep(concrete(pal[2] ?? "#d0c8b8"), 2, 2))));
    root.add(at(shelf(1.6, 1.8, 3), 2.4, 0, -4.6)); root.add(at(table(1.8, 0.8), -1, 0, -3)); root.add(at(monobloc(), -1.6, 0, -2.2, Math.PI)); root.add(at(pottedPlant(2), 3, 0, -1));
    root.add(at(sign(L.name.toUpperCase(), 3, 0.6), 0, 2.4, -4.9));
    return { actors: [[0, 0, -2.2], [1.2, 0, -2.8], [-1.2, 0, -2.5]], cams: cams([[0, 1.7, 3.5], [0, 1.1, -2.5]], [[0.6, 1.3, 1.2], [0, 1.1, -2.5]], [[0.2, 1.35, -0.6], [0, 1.3, -2.2]]) };
  }
  ground(root, lam(rep(L.street ? concrete() : dirt(), 10, 10)));
  houseRow(root, c, -16, 16, -4, 0); poles(root, [-7, 7], -2.5); trees(root, c, [[-10, -6], [10, -6.5], [4, -7]]);
  root.add(at(sign(L.name.toUpperCase(), 3, 0.6), -3, 2.2, -1.2));
  c.anchors.spans.push([[-7.7, 6, -2.5], [7.7, 6, -2.5]]);
  return { actors: [[0, 0, 0.5], [1.4, 0, 0], [-1.4, 0, 0.2]], cams: cams([[0, 2, 8], [0, 1.5, -2]], [[0.5, 1.3, 3.2], [0, 1.1, 0]], [[0.2, 1.35, 1.9], [0, 1.3, 0.5]]) };
};

/** places with a hand-made layout (the rest use the generic street / room until they get one) */
export const BUILT_LAYOUTS = Object.keys(LAYOUTS) as LocId[];

/** medium and close-up cameras from the actor marks: MS frames the group from ~6.4 m at chest height, MCU frames
 *  the middle actor's head and chest from ~2.4 m at a slight low angle (the reference's speaker MCU). Layouts keep their wide. */
function autoCams(m: Marks) {
  const n = m.actors.length, cx = m.actors.reduce((s, a) => s + a[0], 0) / n, cz = m.actors.reduce((s, a) => s + a[2], 0) / n;
  const wide = m.cams.wide[0];
  const dx = wide[0] - cx, dz = wide[2] - cz, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;   // toward the wide camera
  m.cams.ms = [[cx + ux * 6.4 + uz * 0.6, 1.35, cz + uz * 6.4 - ux * 0.6], [cx, 0.95, cz]];
  const a = m.actors[Math.min(1, n - 1)];
  m.cams.mcu = [[a[0] + ux * 2.4 + uz * 0.3, 1.05, a[2] + uz * 2.4 - ux * 0.3], [a[0], 1.08, a[2]]];
}

export function buildSet(id: LocId, o: SetOptions = {}): BuiltSet {
  const L = LOCATIONS[id];
  const light = o.light ?? L.light;
  const c: Ctx = { r: rng((o.seed ?? 1) * 9973 + id.length * 131), light, anchors: { roofs: [], spans: [] }, occasion: o.occasion ?? "ordinary day" };
  const root = new THREE.Group(); root.name = "set_" + id;
  const marks = (LAYOUTS[id] ?? genericLayout(id))(root, c);
  autoCams(marks);
  decorate(root, c.occasion, c.anchors, light);
  root.add(background(light, o.seed ?? 1, { hills: !L.indoor || id === "karinderya" }));
  root.position.set(...L.origin);
  const off = (p: V3): V3 => [p[0] + L.origin[0], p[1] + L.origin[1], p[2] + L.origin[2]];
  const w = (pair: [V3, V3]): [V3, V3] => [off(pair[0]), off(pair[1])];
  return { id, root, light, marks: { actors: marks.actors.map(off), cams: { wide: w(marks.cams.wide), ms: w(marks.cams.ms), mcu: w(marks.cams.mcu) } } };
}

/** a simple light rig for previews: sun from the preset (camera-relative az / el), hemisphere fill, fog */
export function applyLight(scene: THREE.Scene, cam: THREE.Camera, light: LightPH, target = new THREE.Vector3()) {
  scene.children.filter((o) => o.userData.phLight).forEach((o) => { scene.remove(o); (o as THREE.DirectionalLight).shadow?.map?.dispose(); (o as THREE.Light).dispose?.(); });
  const P = LIGHTS_PH[light];
  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const az = (P.az * Math.PI) / 180, el = (P.el * Math.PI) / 180;
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  // az = 0: sun straight ahead (backlight); +90: screen right
  const dir = fwd.clone().multiplyScalar(Math.cos(az)).add(right.multiplyScalar(Math.sin(az))).multiplyScalar(Math.cos(el)).setY(Math.sin(el)).normalize();
  const sun = new THREE.DirectionalLight(P.sunCol, P.sunI * 0.85);
  sun.position.copy(target).addScaledVector(dir, 30); sun.target.position.copy(target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = P.bias; sun.shadow.normalBias = P.normalBias;
  Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 16, bottom: -16, near: 1, far: 80 });
  const hemi = new THREE.HemisphereLight(P.sky, P.ground, P.hemiI * 1.6);
  for (const l of [sun, sun.target, hemi]) { l.userData.phLight = true; scene.add(l); }
  scene.fog = new THREE.Fog(P.fog, P.fogNear, P.fogFar);
  return sun;
}
