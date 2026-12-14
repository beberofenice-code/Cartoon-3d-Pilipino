// The Pinoy cartoon 3D world for the Ninong look (calibrated to references/ninong/img/*.jpg + night clips):
//   - Stylized bright cartoon world shader (lam): sunlit walls glow vibrant pastel-tropical while shadowed walls
//     stay bright, clean, and colorful (never muddy dark grey/brown!), with real crisp cast shadows.
//   - Organic fluffy cumulus clouds, smooth sweeping tropical palms & bananas (NOINK), flowering potted shrubs,
//     vibrant luminous banderitas, white-framed blue-glass houses with two-tone dados, glowing HDR parols/lights,
//     and warm golden practical lamps on night/interior shots.
//   - ALL 40 locations in locations.ts have bespoke, unmistakable 3D layouts (beach, rice fields, stone church,
//     classroom, hospital, bakery, jeepney stop, pine mountain trail, pier, river, waterfall, bamboo bridge,
//     carnival, rooftop, resort, condo, nipa hut, sari-sari, barberya, karinderya, palengke, court, fiesta, etc.)
//     PLUS `customPlaces` support so every new video has unique places driven by its own story.
import * as THREE from "three";
import { LOCATIONS, LocId } from "./locations";
import { LIGHTS_PH, LOOK_PH, WORLD_TUNE_PH, LightPH } from "./lights_ph";
import {
  hollowBlock, plaster, dirt, concrete, tiles, corrugated, wood, sawali, adobeStone,
  waterTex, ricePaddy, facadePH, signTex, chalkboardTex, courtFloor, cloth, skyTex, rep, ctex, rng,
} from "./paint_ph";

export const NOINK = 3;            // same value as ink.ts
type V3 = [number, number, number];
export type Marks = { actors: V3[]; cams: Record<"wide" | "ms" | "mcu", [V3, V3]> };
export type BuiltSet = { id: string; root: THREE.Group; marks: Marks; light: LightPH };

/** Story-specific custom location blueprint (for brand-new unique places not in the 40 catalogue presets). */
export type CustomPlaceSpec = {
  name: string;
  indoor?: boolean;
  ground?: "dirt" | "concrete" | "tiles" | "grass" | "sand" | "wood";
  wall?: string;
  dado?: string;
  roof?: string;
  sign?: string;
  light?: LightPH;
  props?: ("table" | "bench" | "chairs" | "counter" | "shelf" | "stall" | "palms" | "pines" | "water" | "boats" | "houses" | "gate" | "plants" | "lights")[];
};

export type SetOptions = { occasion?: string; seed?: number; light?: LightPH; custom?: CustomPlaceSpec };

// ---------------- shared world cartoon lighting uniforms (updated per shot by applyLight) ----------------
export const WORLD_LIGHT_U = {
  uShadeFloor: { value: 0.64 },
  uSunBoost: { value: 1.12 },
  uShadeTint: { value: new THREE.Color("#e2f0ff") },
};

// ---------------- material + mesh helpers ----------------
const matCache = new Map<string, THREE.MeshLambertMaterial>();

/** Stylized bright cartoon world material: preserves real cast shadows and practical lights while keeping shaded
 *  walls clean, pastel-saturated, and bright (matching main1/env2/env3/mov_v1 instead of muddy Lambert darkness). */
export function lam(
  c: string | THREE.Texture,
  opts: { side?: THREE.Side; alphaTest?: number; emissive?: string; ei?: number; raw?: boolean } = {}
) {
  const key = (typeof c === "string" ? c : c.uuid) + JSON.stringify(opts);
  let m = matCache.get(key);
  if (!m) {
    m = typeof c === "string" ? new THREE.MeshLambertMaterial({ color: c }) : new THREE.MeshLambertMaterial({ map: c });
    if (opts.side !== undefined) m.side = opts.side;
    if (opts.alphaTest) { m.alphaTest = opts.alphaTest; m.transparent = false; }
    if (opts.emissive) { m.emissive = new THREE.Color(opts.emissive); m.emissiveIntensity = opts.ei ?? 1; }
    if (!opts.raw && !opts.emissive) {
      m.onBeforeCompile = (sh) => {
        sh.uniforms.uShadeFloor = WORLD_LIGHT_U.uShadeFloor;
        sh.uniforms.uSunBoost = WORLD_LIGHT_U.uSunBoost;
        sh.uniforms.uShadeTint = WORLD_LIGHT_U.uShadeTint;
        sh.fragmentShader = sh.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform float uShadeFloor;\nuniform float uSunBoost;\nuniform vec3 uShadeTint;")
          .replace(
            "#include <lights_fragment_end>",
            `#include <lights_fragment_end>
            {
              vec3 rawL = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
              vec3 alb = max(diffuseColor.rgb, vec3(0.001));
              vec3 ratio = rawL / alb;
              float lum = dot(ratio, vec3(0.2126, 0.7152, 0.0722));
              // Clean bright stylized response: crisp shadow drop (from sunVis/N.L) above a clean pastel floor
              float k = smoothstep(0.18, 1.35, lum);
              float outLum = mix(uShadeFloor, uSunBoost, k);
              vec3 lightHue = lum > 0.02 ? mix(vec3(1.0), ratio / lum, 0.48) : vec3(1.0);
              vec3 tint = mix(uShadeTint, lightHue, k);
              reflectedLight.directDiffuse = diffuseColor.rgb * tint * outLum;
              reflectedLight.indirectDiffuse = vec3(0.0);
            }`
          );
      };
      m.customProgramCacheKey = () => "ninongWorldToon_v2";
    }
    matCache.set(key, m);
  }
  return m;
}
const basic = (c: string | THREE.Texture, side: THREE.Side = THREE.FrontSide) =>
  typeof c === "string" ? new THREE.MeshBasicMaterial({ color: c, side }) : new THREE.MeshBasicMaterial({ map: c, side });

function mesh(geo: THREE.BufferGeometry, mat: THREE.Material | THREE.Material[], pos: V3 = [0, 0, 0], shadow = true) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(...pos);
  m.castShadow = shadow; m.receiveShadow = true;
  return m;
}
function box(w: number, h: number, d: number, mat: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat, [x, y + h / 2, z]);
}
function cyl(r: number, h: number, mat: THREE.Material, x = 0, y = 0, z = 0, seg = 20, r2 = r) {
  return mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat, [x, y + h / 2, z]);
}
function noInk(o: THREE.Object3D) { o.traverse((c) => c.layers.set(NOINK)); return o; }
function group(...kids: THREE.Object3D[]) { const g = new THREE.Group(); kids.forEach((k) => g.add(k)); return g; }
function at<T extends THREE.Object3D>(o: T, x: number, y: number, z: number, ry = 0): T { o.position.set(x, y, z); o.rotation.y = ry; return o; }

function catenary(a: V3, b: V3, sag: number, n = 16) {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    pts.push(new THREE.Vector3(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t));
  }
  return pts;
}
function wire(a: V3, b: V3, sag: number, r = 0.012, col = "#383034") {
  return noInk(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(catenary(a, b, sag)), 24, r, 5, false), basic(col), [0, 0, 0], false));
}

// ---------------- core architectural & environmental kit ----------------

/** Bright cheerful 1-2 storey Pinoy house: crisp white eaves, white-framed sky-blue windows, vibrant roof */
export function house(o: {
  w: number; d?: number; storeys?: number; wall: string; trim?: string; roof: string;
  door?: string; windows?: number; sign?: string; corr?: boolean; grill?: "blue" | "lattice"; dado?: string; seed?: number;
}) {
  const d = o.d ?? 5, storeys = o.storeys ?? 1, h = storeys * 2.95 + 0.35;
  const trim = o.trim ?? "#ffffff";
  const front = facadePH(`${o.wall}${o.w}${storeys}${o.sign ?? ""}${o.grill ?? ""}${o.dado ?? ""}${o.seed ?? 0}`, o.w, h, {
    wall: o.wall, trim, door: o.door ?? "#7e4a2a", windows: o.windows ?? 2, storeys, sign: o.sign, grill: o.grill, dado: o.dado,
  });
  const side = rep(plaster(o.wall, o.dado), d / 2, h / 2);
  const g = new THREE.Group();
  const wall = lam(side);
  g.add(box(o.w, h, d, [wall, wall, lam(o.wall), lam(o.wall), lam(front), wall], 0, 0, -d / 2));
  // crisp white eave fascia bar across front (signature detail of env2/env3/sup4/mov3!)
  g.add(box(o.w + 0.9, 0.14, 0.18, lam(trim), 0, h - 0.05, 0.36));
  const rise = 1.35, over = 0.45, half = d / 2 + over;
  const slope = Math.hypot(half, rise);
  const roofMat = o.corr ? lam(rep(corrugated(o.roof), o.w / 1.1, 1)) : lam(o.roof);
  for (const s of [-1, 1]) {
    const p = box(o.w + 2 * over, 0.12, slope, roofMat);
    p.position.set(0, h + rise / 2, -d / 2 + (s * half) / 2);
    p.rotation.x = s * Math.atan2(rise, half);
    g.add(p);
  }
  const tri = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, rise)]);
  for (const s of [-1, 1]) {
    const gm = mesh(new THREE.ShapeGeometry(tri), lam(o.wall, { side: THREE.DoubleSide }), [s * o.w / 2, h, -d / 2]);
    gm.rotation.y = Math.PI / 2; g.add(gm);
  }
  g.userData.roofTop = [0, h + rise + 0.1, -d / 2];
  g.userData.eave = [o.w / 2 + over, h + 0.1, 0.35];
  return g;
}

export function blockWall(w: number, h: number, color: string, cap = "#fff7ea", dado?: string) {
  const g = new THREE.Group();
  const m = lam(rep(hollowBlock(color, true, dado), w / 2, h / 2));
  g.add(box(w, h, 0.22, [m, m, lam(cap), lam(cap), m, m]));
  g.add(box(w + 0.08, 0.10, 0.30, lam(cap), 0, h, 0));
  return g;
}

/** vibrant red steel gate with gold spear finials & gold ring medallions between cream/teal-capped pillars (env2) */
export function gate(w = 3, h = 2, o: { color?: string; pillar?: string; cap?: string; open?: number } = {}) {
  const g = new THREE.Group();
  const red = lam(o.color ?? "#c4181e"), gold = lam("#f0c232"), pil = lam(rep(plaster(o.pillar ?? "#fff2dc"), 0.5, 1.2)), capM = lam(o.cap ?? "#16bfa4");
  for (const s of [-1, 1]) {
    g.add(box(0.46, h + 0.34, 0.46, pil, s * (w / 2 + 0.23), 0, 0));
    g.add(box(0.50, 0.28, 0.50, capM, s * (w / 2 + 0.23), 0, 0));                      // matching teal base trim
    const cap = mesh(new THREE.ConeGeometry(0.40, 0.36, 4), capM, [s * (w / 2 + 0.23), h + 0.52, 0]);
    cap.rotation.y = Math.PI / 4; g.add(cap);
  }
  const open = o.open ?? 0;
  for (const s of [-1, 1]) {
    const leaf = new THREE.Group();
    const lw = w / 2;
    for (let x = 0.08; x < lw; x += 0.15) {
      leaf.add(cyl(0.018, h - 0.04, red, s * -x, 0.04, 0, 8));
      leaf.add(mesh(new THREE.ConeGeometry(0.036, 0.14, 8), gold, [s * -x, h + 0.05, 0]));
    }
    for (let x = 0.25; x < lw - 0.1; x += 0.38) {
      leaf.add(mesh(new THREE.TorusGeometry(0.08, 0.014, 6, 16), gold, [s * -x, h * 0.58, 0], false));
    }
    for (const y of [0.12, h * 0.46, h - 0.12]) leaf.add(box(lw, 0.055, 0.04, red, s * -lw / 2, y, 0));
    leaf.add(box(lw - 0.08, 0.54, 0.025, red, s * -lw / 2, 0.14, 0));
    leaf.position.set(s * w / 2, 0, 0);
    leaf.rotation.y = s * -open;
    g.add(leaf);
  }
  return g;
}

/** Lush smooth tropical palm (placed on NOINK so fronds stay clean vibrant green, never black jagged edges!) */
const frondTex = () => ctex("frond2", 256, 512, (g) => {
  g.clearRect(0, 0, 256, 512);
  g.strokeStyle = "#2ea23e"; g.lineWidth = 10; g.lineCap = "round";
  g.beginPath(); g.moveTo(128, 512); g.quadraticCurveTo(138, 250, 128, 10); g.stroke();
  for (let y = 26; y < 490; y += 22) {
    const len = 108 * Math.sin((y / 512) * Math.PI) + 14;
    for (const s of [-1, 1]) {
      g.fillStyle = s < 0 ? "#48c64e" : "#34b042";
      g.beginPath(); g.moveTo(128, y);
      g.quadraticCurveTo(128 + s * len * 0.62, y - 6, 128 + s * len, y + 24);
      g.quadraticCurveTo(128 + s * len * 0.5, y + 14, 128, y + 14);
      g.closePath(); g.fill();
    }
  }
}, false);

export function palm(h = 7, seed = 1) {
  const r = rng(seed), g = new THREE.Group();
  const lean = (r() - 0.5) * 0.9;
  const pts = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(lean * 0.35, h * 0.45, 0), new THREE.Vector3(lean, h, 0)];
  g.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.16, 10, false), lam(rep(wood("#b28e5c"), 1, 6))));
  const top = pts[2], fm = lam(frondTex(), { side: THREE.DoubleSide, alphaTest: 0.45 });
  const crown = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 3.2, 1, 6), fm);
    const p = f.geometry.attributes.position as THREE.BufferAttribute;
    for (let k = 0; k < p.count; k++) { const y = p.getY(k) + 1.6; p.setZ(k, -0.17 * y * y); p.setY(k, y); }
    f.geometry.computeVertexNormals(); f.castShadow = true;
    const holder = new THREE.Group(); holder.position.copy(top);
    holder.rotation.y = (i / 8) * Math.PI * 2 + r() * 0.4;
    f.rotation.x = -0.85 + r() * 0.25;
    holder.add(f); crown.add(holder);
  }
  for (let i = 0; i < 4; i++) crown.add(mesh(new THREE.SphereGeometry(0.16, 10, 8), lam("#6ca834"), [top.x + Math.cos(i * 1.6) * 0.2, top.y - 0.24, top.z + Math.sin(i * 1.6) * 0.2]));
  g.add(noInk(crown));
  return g;
}

/** Lush glossy tropical banana plant (NOINK foliage for clean cartoon vibrancy like mov3.jpg) */
export function banana(h = 2.6, seed = 2) {
  const r = rng(seed), g = new THREE.Group();
  g.add(cyl(0.13, h * 0.55, lam("#68b44c"), 0, 0, 0, 10, 0.16));
  const leaf = lam(ctex("bananaLeaf2", 128, 512, (c) => {
    c.fillStyle = "#48c244"; c.beginPath(); c.ellipse(64, 256, 58, 250, 0, 0, 7); c.fill();
    c.fillStyle = "#6ad856"; c.beginPath(); c.ellipse(48, 220, 24, 180, 0, 0, 7); c.fill();
    c.strokeStyle = "#329a38"; c.lineWidth = 6; c.beginPath(); c.moveTo(64, 8); c.lineTo(64, 504); c.stroke();
  }, false), { side: THREE.DoubleSide, alphaTest: 0.45 });
  const leaves = new THREE.Group();
  for (let i = 0; i < 6; i++) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 1.95), leaf); f.castShadow = true;
    const hold = new THREE.Group(); hold.position.y = h * 0.55; hold.rotation.y = (i / 6) * Math.PI * 2 + r();
    f.position.set(0, 0.82, 0.35); f.rotation.x = -0.48 - r() * 0.42;
    hold.add(f); leaves.add(hold);
  }
  g.add(noInk(leaves));
  return g;
}

/** Stylized lush mountain pine tree (for bundok / Cordillera trails) */
export function pineTree(h = 6.5, seed = 1) {
  const r = rng(seed), g = new THREE.Group();
  g.add(cyl(0.16, h * 0.32, lam("#8a5c36"), 0, 0, 0, 10, 0.22));
  const greens = ["#2e824c", "#389658", "#44aa64"];
  for (let i = 0; i < 4; i++) {
    const rad = (1.6 - i * 0.32) * (0.9 + r() * 0.2), ch = h * 0.32;
    g.add(noInk(mesh(new THREE.ConeGeometry(rad, ch, 12), lam(greens[i % 3]), [0, h * 0.30 + i * h * 0.19, 0])));
  }
  return g;
}

/** Cute stylized Filipino potted shrub / snake plant with blossoms (matches sup2/sup5/sup6/env3!) */
export function pottedPlant(seed = 3, pot?: string) {
  const r = rng(seed), g = new THREE.Group();
  const potCol = pot ?? (r() < 0.45 ? "#2876d4" : "#d4643a");
  g.add(cyl(0.22, 0.36, lam(potCol), 0, 0, 0, 16, 0.16));
  g.add(cyl(0.24, 0.06, lam(potCol), 0, 0.32, 0, 16));
  const foliage = new THREE.Group();
  if (r() < 0.5) {
    // clustered round cartoon green bush + bright pink/yellow flowers (matches sup5/sup6/sup8)
    const g1 = lam("#2ea83e"), g2 = lam("#48c64e");
    foliage.add(mesh(new THREE.SphereGeometry(0.28, 14, 12), g1, [0, 0.62, 0]));
    foliage.add(mesh(new THREE.SphereGeometry(0.22, 12, 10), g2, [0.16, 0.80, 0.08]));
    foliage.add(mesh(new THREE.SphereGeometry(0.20, 12, 10), g2, [-0.15, 0.72, -0.06]));
    for (let i = 0; i < 4; i++) {
      foliage.add(mesh(new THREE.SphereGeometry(0.065, 10, 8), lam(["#ff4e94", "#ffd63a", "#ff6a3a", "#ff4e94"][i]),
        [Math.cos(i * 1.6) * 0.22, 0.88 + r() * 0.18, Math.sin(i * 1.6) * 0.18]));
    }
  } else {
    // tall glossy upright blades (snake plant like sup2/sup_v1)
    const green = lam("#3ab448");
    for (let i = 0; i < 6; i++) {
      const l = mesh(new THREE.ConeGeometry(0.075, 0.78 + r() * 0.38, 6), green, [Math.cos(i) * 0.08, 0.68, Math.sin(i) * 0.08]);
      l.rotation.set((r() - 0.5) * 0.55, 0, (r() - 0.5) * 0.55);
      foliage.add(l);
    }
  }
  g.add(noInk(foliage));
  return g;
}

export function powerPole(h = 8) {
  const g = new THREE.Group();
  g.add(cyl(0.12, h, lam("#b2aca2"), 0, 0, 0, 10, 0.15));
  g.add(box(1.6, 0.12, 0.12, lam("#94948a"), 0, h - 0.6, 0));
  g.add(cyl(0.22, 0.6, lam("#8c949c"), 0.35, h - 1.5, 0.2, 12));
  g.userData.tops = [[-0.7, h - 0.5, 0], [0.7, h - 0.5, 0]] as V3[];
  return g;
}

/** vibrant luminous fiesta banderitas (matches sup2/sup4 bright rainbow triangles on taut wire!) */
export function bunting(
  a: V3, b: V3, sag = 0.35,
  colors = ["#ff3a5c", "#ffd428", "#2088ff", "#2cc44e", "#ff821a", "#d638e8", "#ffffff"]
) {
  const g = new THREE.Group();
  const pts = catenary(a, b, sag, 40);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.009, 4, false), basic("#42383a")));
  const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-0.14, 0, 0), new THREE.Vector3(0.14, 0, 0), new THREE.Vector3(0, -0.32, 0)]);
  tri.computeVertexNormals();
  const curve = new THREE.CatmullRomCurve3(pts), len = curve.getLength();
  const n = Math.floor(len / 0.34);
  for (let i = 1; i < n; i++) {
    const p = curve.getPointAt(i / n), tg = curve.getTangentAt(i / n);
    // MeshBasicMaterial keeps banderitas cheerful & vibrant in noon AND sunset (never turns dark muddy maroon!)
    const f = new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ color: colors[i % colors.length], side: THREE.DoubleSide }));
    f.position.copy(p); f.rotation.y = Math.atan2(-tg.z, tg.x);
    f.castShadow = false;
    g.add(f);
  }
  return noInk(g);
}

/** Filipino parol star lantern with green bamboo hoop & tassels; HDR glow > 1 blooms cleanly at night */
export function parol(size = 0.8, color = "#ffd844", glow = 0.25) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? size * 0.42 : size, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    const x = Math.cos(a) * r, y = Math.sin(a) * r;
    i ? s.lineTo(x, y) : s.moveTo(x, y);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
  geo.translate(0, 0, -0.05);
  const m = new THREE.MeshLambertMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: glow });
  const g = group(mesh(geo, m, [0, 0, 0], false));
  g.add(mesh(new THREE.TorusGeometry(size * 1.15, 0.032, 6, 40), lam("#28b454"), [0, 0, 0], false));
  for (const x of [-0.25, 0, 0.25]) g.add(mesh(new THREE.BoxGeometry(0.045, size * 1.15, 0.01), lam(x ? "#ff425c" : "#ffd844"), [x * size, -size * 1.45, 0], false));
  return noInk(g);
}

export function stringLights(a: V3, b: V3, sag = 0.25, glow = 0.6) {
  const g = new THREE.Group();
  const pts = catenary(a, b, sag, 30);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 30, 0.007, 4, false), basic("#2e3e30")));
  const cols = ["#ff4a58", "#ffda40", "#4ad0ff", "#66f070", "#ff7ef2"];
  const curve = new THREE.CatmullRomCurve3(pts), n = Math.floor(curve.getLength() / 0.3);
  for (let i = 1; i < n; i++) {
    const c = cols[i % cols.length];
    g.add(mesh(new THREE.SphereGeometry(0.042, 8, 6), new THREE.MeshLambertMaterial({ color: c, emissive: new THREE.Color(c), emissiveIntensity: glow }), curve.getPointAt(i / n).toArray() as V3, false));
  }
  return noInk(g);
}

export function table(w = 2, d = 0.9, h = 0.76, top: THREE.Material = lam(rep(wood("#bc824a"), 1, 1)), clothMat?: THREE.Material) {
  const g = new THREE.Group();
  g.add(box(w, 0.05, d, clothMat ?? top, 0, h - 0.05, 0));
  if (clothMat) {
    g.add(box(w + 0.04, 0.26, 0.02, clothMat, 0, h - 0.28, d / 2 + 0.01));
    g.add(box(w + 0.04, 0.26, 0.02, clothMat, 0, h - 0.28, -d / 2 - 0.01));
    g.add(box(0.02, 0.26, d + 0.04, clothMat, -w / 2 - 0.01, h - 0.28, 0));
    g.add(box(0.02, 0.26, d + 0.04, clothMat, w / 2 + 0.01, h - 0.28, 0));
  }
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(cyl(0.024, h - 0.05, lam("#5c6c84"), x * (w / 2 - 0.08), 0, z * (d / 2 - 0.08), 8));
  return g;
}

export function monobloc(color = "#f6f6f6") {
  const g = new THREE.Group(), m = lam(color);
  g.add(box(0.46, 0.04, 0.44, m, 0, 0.44, 0));
  const back = box(0.46, 0.46, 0.04, m, 0, 0.46, -0.21); back.rotation.x = -0.12; g.add(back);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const l = cyl(0.024, 0.45, m, x * 0.2, 0, z * 0.19, 8); l.rotation.z = x * 0.08; g.add(l); }
  return g;
}

/** wooden slatted Filipino bench (matches main4/env3!) */
export function bench(w = 1.8, color = "#9c6232") {
  const g = new THREE.Group(), m = lam(rep(wood(color), 1, 1));
  for (const z of [-0.12, 0.0, 0.12]) g.add(box(w, 0.045, 0.10, m, 0, 0.42, z));
  for (const y of [0.58, 0.72, 0.86]) g.add(box(w, 0.09, 0.04, m, 0, y, -0.17));
  for (const x of [-1, 1]) {
    g.add(box(0.06, 0.44, 0.36, m, x * (w / 2 - 0.1), 0, 0));
    g.add(box(0.06, 0.50, 0.06, m, x * (w / 2 - 0.1), 0.44, -0.17));
  }
  return g;
}

/** vibrant blue plastic water drum with green tabo dipper on top (matches main1!) */
export const waterDrum = (color = "#1f7ae8") => group(
  cyl(0.30, 0.88, lam(color), 0, 0, 0, 20),
  cyl(0.312, 0.04, lam("#145cc0"), 0, 0.30, 0),
  cyl(0.312, 0.04, lam("#145cc0"), 0, 0.60, 0),
  cyl(0.09, 0.12, lam("#22cc52"), 0.14, 0.88, 0.08, 12)
);

export const kaldero = (r = 0.22) => group(
  cyl(r, r * 1.05, lam("#d8dde4"), 0, 0, 0, 20),
  mesh(new THREE.SphereGeometry(r * 1.02, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), lam("#e8edf2"), [0, r * 1.05, 0]),
  cyl(0.025, 0.06, lam("#3a3234"), 0, r * 1.05 + r * 0.95, 0, 8)
);

export function counter(w: number, h = 0.95, d = 0.7, topMat: THREE.Material = lam(rep(tiles(), w / 1.2, 0.6))) {
  const front = lam(rep(tiles("#fff0cf", "#7dd494", "#28b262", "leaf"), w / 1.2, h / 1.2));
  return box(w, h, d, [front, front, topMat, front, front, front]);
}

export function stall(w = 2.4, tarp = "#e84a38", counterCol = "#eae0ce") {
  const g = new THREE.Group();
  g.add(box(w, 0.85, 0.9, lam(counterCol), 0, 0, 0));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(cyl(0.035, 2.35, lam("#8a929a"), x * (w / 2 - 0.05), 0, z * 0.6 - 0.1, 8));
  const roof = box(w + 0.4, 0.04, 1.85, lam(rep(cloth(tarp, "#ffffff", "stripes"), 2, 1)), 0, 2.35, -0.1);
  roof.rotation.x = 0.12; g.add(roof);
  return g;
}

export function fruitPile(color: string, n = 14, r0 = 0.07, seed = 4) {
  const r = rng(seed), g = new THREE.Group(), m = lam(color);
  for (let i = 0; i < n; i++) {
    const a = r() * 6.28, d = r() * 0.25;
    g.add(mesh(new THREE.SphereGeometry(r0 * (0.8 + r() * 0.4), 10, 8), m, [Math.cos(a) * d, r0 + (i > n * 0.6 ? r0 * 1.4 : 0), Math.sin(a) * d * 0.6], false));
  }
  return g;
}

/** vibrant Pinoy tricycle: motorbike + decorated sidecar + canopy */
export function tricycle(color = "#e63c2e", accent = "#2c84dc") {
  const g = new THREE.Group(), c = lam(color), a = lam(accent), dark = lam("#322a2c");
  const wheel = (x: number, z: number) => { const w = mesh(new THREE.TorusGeometry(0.26, 0.08, 8, 20), dark, [x, 0.3, z]); w.rotation.y = Math.PI / 2; return w; };
  g.add(wheel(0, 0.75), wheel(0, -0.65), wheel(0.95, -0.2));
  g.add(box(0.25, 0.35, 1.3, c, 0, 0.35, 0));
  g.add(box(0.3, 0.12, 0.5, dark, 0, 0.75, -0.2));
  g.add(cyl(0.022, 0.6, lam("#d8dde4"), 0, 0.6, 0.65, 8));
  g.add(box(0.6, 0.04, 0.04, lam("#d8dde4"), 0, 1.2, 0.62));
  g.add(box(0.9, 0.9, 1.3, c, 0.95, 0.35, -0.2));
  g.add(box(0.92, 0.14, 1.32, a, 0.95, 0.85, -0.2));
  g.add(box(1.25, 0.06, 1.6, a, 0.75, 1.9, -0.25));
  for (const [x, z] of [[0.45, 0.45], [1.35, 0.45], [0.45, -0.95], [1.35, -0.95]]) g.add(cyl(0.025, 0.65, lam("#d8dde4"), x, 1.25, z, 6));
  return g;
}

/** iconic colourful Filipino Jeepney (for jeepney_stop & highway stories) */
export function jeepney(bodyCol = "#e8eef6", stripe1 = "#e63c2e", stripe2 = "#ffd432") {
  const g = new THREE.Group(), body = lam(bodyCol), s1 = lam(stripe1), s2 = lam(stripe2), dark = lam("#2a2428"), glass = lam("#469cd0");
  for (const [x, z] of [[-1.05, 1.45], [1.05, 1.45], [-1.05, -1.45], [1.05, -1.45]]) {
    const w = mesh(new THREE.TorusGeometry(0.38, 0.12, 8, 20), dark, [x, 0.42, z]); w.rotation.y = Math.PI / 2; g.add(w);
  }
  g.add(box(2.05, 0.85, 4.4, body, 0, 0.48, 0));                                   // lower body
  g.add(box(2.08, 0.16, 4.42, s1, 0, 0.72, 0), box(2.08, 0.12, 4.42, s2, 0, 0.92, 0));
  g.add(box(2.02, 0.78, 1.15, body, 0, 0.48, 2.55));                               // front hood
  g.add(box(2.12, 0.22, 0.18, lam("#d8dfe8"), 0, 0.42, 3.16));                     // chrome bumper
  for (const x of [-0.62, 0.62]) g.add(cyl(0.11, 0.08, lam("#fff8d0", { emissive: "#fff4b0", ei: 0.7 }), x, 0.84, 3.14, 12));
  g.add(box(1.96, 0.65, 0.08, glass, 0, 1.32, 1.95));                              // windshield
  g.add(box(2.12, 0.10, 4.8, s1, 0, 2.02, 0.15));                                  // roof + sun visor
  for (const x of [-0.96, 0.96]) for (const z of [-1.9, -0.6, 0.7, 1.9]) g.add(cyl(0.035, 0.72, body, x, 1.32, z, 8));
  g.add(at(sign("BAYAN • PALENGKE", 1.5, 0.34, "#ffd432", "#c82420"), 0, 2.24, 2.48));
  return g;
}

/** colourful Pinoy bangka outrigger boat (for dalampasigan, pantalan, palaisdaan) */
export function bangka(hull = "#ffffff", stripe = "#e63c2e") {
  const g = new THREE.Group();
  const h = lam(hull), s = lam(stripe), bam = lam("#d6b66c");
  g.add(box(0.85, 0.42, 3.8, h, 0, 0.12, 0));
  g.add(box(0.88, 0.12, 3.82, s, 0, 0.38, 0));
  for (const z of [-2.1, 2.1]) {
    const bow = mesh(new THREE.ConeGeometry(0.46, 0.9, 4), h, [0, 0.34, z]);
    bow.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2; bow.rotation.y = Math.PI / 4; g.add(bow);
  }
  // bamboo outrigger beams & floats (katig)
  for (const z of [-0.9, 0.9]) g.add(box(3.4, 0.06, 0.06, bam, 0, 0.38, z));
  for (const x of [-1.65, 1.65]) g.add(box(0.09, 0.09, 3.6, bam, x, 0.12, 0));
  return g;
}

/** cozy thatched nipa cottage / bahay kubo (for dalampasigan, bukid, resort, hagdan_palayan) */
export function nipaHut(w = 3.2, d = 2.8, stilts = 0.6) {
  const g = new THREE.Group();
  const bam = lam("#c8a45c"), wallM = lam(rep(sawali("#e4c47e"), 2, 1.5)), nipaM = lam(rep(wood("#b88e4e", true), 3, 2));
  for (const x of [-w / 2 + 0.15, w / 2 - 0.15]) for (const z of [-d / 2 + 0.15, d / 2 - 0.15]) g.add(cyl(0.08, stilts + 2.1, bam, x, 0, z, 8));
  g.add(box(w, 0.12, d, bam, 0, stilts, 0));
  g.add(box(w - 0.1, 1.9, d - 0.1, wallM, 0, stilts + 0.12, 0));
  g.add(box(0.9, 1.5, 0.06, lam("#6e4426"), 0, stilts + 0.12, d / 2 - 0.02));
  // steep pyramidal nipa roof
  const roof = mesh(new THREE.ConeGeometry(Math.max(w, d) * 0.85, 1.9, 4), nipaM, [0, stilts + 2.85, 0]);
  roof.rotation.y = Math.PI / 4; g.add(roof);
  return g;
}

export function basketballRing(h = 3.05) {
  const g = new THREE.Group();
  g.add(cyl(0.1, h + 0.9, lam("#2e82d8"), 0, 0, -1.2, 12));
  g.add(box(0.1, 0.1, 1.2, lam("#2e82d8"), 0, h + 0.6, -0.6));
  g.add(box(1.8, 1.05, 0.06, lam("#ffffff"), 0, h - 0.15, 0));
  g.add(box(0.6, 0.45, 0.065, lam("#e64c20"), 0, h + 0.05, 0.002));
  g.add(box(0.5, 0.35, 0.07, lam("#ffffff"), 0, h + 0.1, 0.004));
  const ring = mesh(new THREE.TorusGeometry(0.23, 0.022, 8, 24), lam("#e64c20"), [0, h, 0.3], false);
  ring.rotation.x = Math.PI / 2; g.add(ring);
  g.add(noInk(mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.42, 12, 1, true), new THREE.MeshBasicMaterial({ color: "#ffffff", wireframe: true }), [0, h - 0.21, 0.3], false)));
  return g;
}

/** crisp bright unlit sign board (clean thin backing, never dark muddy box) */
export function sign(text: string, w = 2, h = 0.6, bg = "#fff9e8", fg = "#d83428") {
  const g = new THREE.Group();
  const face = mesh(new THREE.PlaneGeometry(w, h), basic(signTex(text, bg, fg, 512, Math.round((512 * h) / w))), [0, 0, 0.032], false);
  g.add(box(w + 0.06, h + 0.06, 0.05, lam("#3a2e2c"), 0, -h / 2 - 0.03, 0), face);
  return noInk(g);
}

export function clock() {
  const t = ctex("clockface2", 128, 128, (g) => {
    g.fillStyle = "#ffffff"; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
    g.strokeStyle = "#266e58"; g.lineWidth = 8; g.stroke();
    for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.283; g.fillStyle = "#2a2224"; g.fillRect(64 + Math.cos(a) * 46 - 3, 64 + Math.sin(a) * 46 - 3, 6, 6); }
    g.strokeStyle = "#2a2224"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.moveTo(64, 64); g.lineTo(64, 28); g.moveTo(64, 64); g.lineTo(88, 72); g.stroke();
  }, false);
  const c = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.05, 24), [lam("#266e58"), basic(t), lam("#266e58")], [0, 0, 0], false);
  c.rotation.x = Math.PI / 2;
  return noInk(c);
}

export function shelf(w = 1.6, h = 1.8, seed = 5) {
  const r = rng(seed), g = new THREE.Group(), m = lam(rep(wood("#aa7442"), 1, 1));
  for (const x of [-1, 1]) g.add(box(0.04, h, 0.35, m, x * w / 2, 0, 0));
  for (let y = 0.4; y < h; y += 0.45) {
    g.add(box(w, 0.03, 0.35, m, 0, y, 0));
    for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += 0.16 + r() * 0.06) {
      const col = ["#f04236", "#ffd644", "#32b852", "#3488e0", "#ff8e3a", "#ffffff"][Math.floor(r() * 6)];
      if (r() < 0.5) g.add(cyl(0.05, 0.22, lam(col), x, y + 0.03, 0, 10));
      else g.add(box(0.11, 0.18, 0.11, lam(col), x, y + 0.03, 0));
    }
  }
  return g;
}

export function snackStrips(w = 1.2, seed = 6) {
  const r = rng(seed), g = new THREE.Group();
  for (let x = -w / 2; x < w / 2; x += 0.14) {
    const col = ["#ff5238", "#ffd83a", "#4ac8ff", "#66d84c", "#ff78e8"][Math.floor(r() * 5)];
    for (let k = 0; k < 4; k++) g.add(box(0.115, 0.135, 0.015, lam(col), x, -0.145 * k - 0.15, 0));
  }
  return noInk(g);
}

export function fluorescent(len = 1.2) {
  return noInk(group(box(len, 0.05, 0.06, new THREE.MeshLambertMaterial({ color: "#ffffff", emissive: new THREE.Color("#f6fff8"), emissiveIntensity: 1.5 }))));
}

export function room(w: number, d: number, h: number, wallMat: THREE.Material, floorMat: THREE.Material, ceiling = true) {
  const g = new THREE.Group();
  const fl = mesh(new THREE.PlaneGeometry(w, d + 8), floorMat, [0, 0.001, -d / 2 + 4], false);
  fl.rotation.x = -Math.PI / 2; g.add(fl);
  g.add(box(w, h, 0.15, wallMat, 0, 0, -d));
  for (const s of [-1, 1]) g.add(box(0.15, h, d, wallMat, s * w / 2, 0, -d / 2));
  if (ceiling) g.add(box(w, 0.1, d, lam("#faf6ee"), 0, h, -d / 2));
  return g;
}

// ---------------- background: vivid tropical sky, fluffy organic cumulus clouds (NO bar bug!), lush green hills ----------------
const cloudTex = () => ctex("cloudSoft2", 512, 256, (g) => {
  g.clearRect(0, 0, 512, 256);
  // draw clean fluffy soft cumulus puff circles on an offscreen shape and softly tint only inside the puff!
  const puffs: [number, number, number][] = [
    [130, 152, 58], [198, 118, 76], [286, 112, 72], [362, 146, 62],
    [248, 158, 72], [170, 168, 52], [326, 166, 54],
  ];
  g.save();
  g.beginPath();
  for (const [x, y, r] of puffs) { g.moveTo(x + r, y); g.arc(x, y, r, 0, Math.PI * 2); }
  g.fillStyle = "#ffffff";
  g.fill();
  // soft subtle underside glow clipped INSIDE the cloud puffs only (zero rectangular bar artifact!)
  g.globalCompositeOperation = "source-atop";
  const sh = g.createLinearGradient(0, 60, 0, 220);
  sh.addColorStop(0, "rgba(255,255,255,0)");
  sh.addColorStop(0.68, "rgba(255,255,255,0)");
  sh.addColorStop(1, "rgba(195,222,250,0.42)");
  g.fillStyle = sh; g.fillRect(0, 0, 512, 256);
  g.restore();
}, false);

const hillTex = (col: string) => ctex("hills2" + col, 2048, 256, (g, r) => {
  g.clearRect(0, 0, 2048, 256);
  g.fillStyle = col; g.beginPath(); g.moveTo(0, 256);
  for (let x = 0; x <= 2048; x += 16) g.lineTo(x, 128 - 56 * Math.sin(x / 300) - 28 * Math.sin(x / 113 + 1) - 10 * Math.sin(x / 41));
  g.lineTo(2048, 256); g.closePath(); g.fill();
  // subtle soft darker green hillside foliage scallops (matches main3/sup2/sup4!)
  g.fillStyle = "#" + new THREE.Color(col).multiplyScalar(0.90).getHexString();
  for (let i = 0; i < 28; i++) { const x = r() * 2048; g.beginPath(); g.arc(x, 165 + r() * 65, 16 + r() * 24, 0, 7); g.fill(); }
}, false);

export function background(light: LightPH, seed = 1, opts: { hills?: boolean; clouds?: boolean; hillColor?: string } = {}) {
  const g = new THREE.Group();
  const look = LOOK_PH[light];
  const sky = new THREE.Mesh(
    new THREE.SphereGeometry(450, 32, 16),
    new THREE.MeshBasicMaterial({ map: skyTex([...look.sky.c].reverse()), side: THREE.BackSide, fog: false, depthWrite: false })
  );
  sky.renderOrder = -1; g.add(sky);
  const r = rng(seed);
  if (opts.clouds !== false && light !== "night") {
    for (let i = 0; i < 8; i++) {
      const c = new THREE.Mesh(
        new THREE.PlaneGeometry(66, 33),
        new THREE.MeshBasicMaterial({ map: cloudTex(), transparent: true, depthWrite: false, fog: false, color: look.cloud.lit })
      );
      const a = -Math.PI / 2 + (r() - 0.5) * 2.5;
      c.position.set(Math.cos(a) * 290, 58 + r() * 72, Math.sin(a) * 290);
      c.lookAt(0, c.position.y * 0.6, 0);
      g.add(c);
    }
  }
  if (light === "night") {
    // subtle twinkling stars + crescent moon glow
    for (let i = 0; i < 36; i++) {
      const a = -Math.PI / 2 + (r() - 0.5) * 2.8, el = 0.25 + r() * 0.7;
      g.add(mesh(new THREE.SphereGeometry(0.65, 6, 6), basic("#fff8d6"), [Math.cos(a) * 340 * Math.cos(el), 340 * Math.sin(el), Math.sin(a) * 340 * Math.cos(el)], false));
    }
  }
  if (opts.hills !== false) {
    const hc = opts.hillColor ?? (light === "night" ? "#16384a" : light === "golden" ? "#6c9e64" : "#5dc278");
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(220, 220, 48, 64, 1, true),
      new THREE.MeshBasicMaterial({ map: hillTex(hc), transparent: true, side: THREE.BackSide, fog: false, depthWrite: false })
    );
    ring.position.y = 11;
    (ring.material as THREE.MeshBasicMaterial).map!.repeat.set(3, 1);
    (ring.material as THREE.MeshBasicMaterial).map!.wrapS = THREE.RepeatWrapping;
    g.add(ring);
  }
  return noInk(g);
}

// ---------------- occasion decor (story-driven! Only added when occasion calls for it) ----------------
export type DecorAnchors = { roofs: V3[]; spans: [V3, V3][] };
export function decorate(root: THREE.Group, occasion: string, anchors: DecorAnchors, light: LightPH) {
  const occ = occasion.toLowerCase();
  const glow = light === "night" ? 2.4 : 0.22;
  if (occ.includes("pasko") || occ.includes("christmas")) {
    anchors.roofs.forEach((p, i) => root.add(at(parol(0.62, ["#ffd844", "#ff5258", "#50ccff"][i % 3], glow), p[0], p[1] + 0.65, p[2])));
    anchors.spans.forEach(([a, b]) => root.add(stringLights(a, b, 0.28, light === "night" ? 2.2 : 0.4)));
  } else if (occ.includes("piyesta") || occ.includes("fiesta") || occ.includes("sinulog")) {
    anchors.spans.forEach(([a, b], i) => {
      root.add(bunting(a, b, 0.34));
      root.add(bunting([a[0], a[1] - 0.55, a[2] + 0.9], [b[0], b[1] - 0.55, b[2] + 0.9 + i * 0.1], 0.42));
    });
    if (light === "night") anchors.spans.forEach(([a, b]) => root.add(stringLights([a[0], a[1] - 0.15, a[2]], [b[0], b[1] - 0.15, b[2]], 0.30, 2.1)));
  } else if (occ.includes("undas")) {
    for (let i = 0; i < 36; i++) {
      const x = (i % 9) * 0.32 - 1.3, z = Math.floor(i / 9) * 0.32 + 1.0;
      root.add(noInk(cyl(0.025, 0.18, new THREE.MeshLambertMaterial({ color: "#fff8e4", emissive: new THREE.Color("#ffd882"), emissiveIntensity: glow }), x, 0, z, 8)));
    }
  } else if (occ.includes("graduation") || occ.includes("birthday") || occ.includes("kasal")) {
    anchors.spans.slice(0, 2).forEach(([a, b]) => root.add(bunting(a, b, 0.30, ["#ffd844", "#ffffff", "#56b6eb"])));
  }
}

// ---------------- layouts: ALL 40 unique Philippine locations + custom place builder ----------------
type Ctx = { r: () => number; light: LightPH; anchors: DecorAnchors; occasion: string };
type Layout = (root: THREE.Group, c: Ctx) => Marks;

// Vibrant pastel-tropical Filipino barangay house palette (calibrated to env2/sup2/sup4/sup7/sup8!)
const HOUSE_COLS = ["#d8a2f8", "#ffdc38", "#64cfa6", "#ffa87e", "#80e088", "#72bef8", "#ff9ec4"];
const ROOF_COLS = ["#cf2e20", "#dc3c2a", "#26ad9e", "#3d8c4e"];

function houseRow(root: THREE.Group, c: Ctx, x0: number, x1: number, z: number, ry = 0, signs: string[] = []) {
  let x = x0, i = 0;
  while (x < x1) {
    const w = 5 + Math.floor(c.r() * 3);
    const h = house({
      w, storeys: c.r() < 0.28 ? 2 : 1,
      wall: HOUSE_COLS[Math.floor(c.r() * HOUSE_COLS.length)],
      roof: ROOF_COLS[Math.floor(c.r() * ROOF_COLS.length)],
      windows: 2, sign: signs[i], corr: c.r() < 0.45, seed: Math.floor(c.r() * 1000),
    });
    const g = at(h, 0, 0, 0, ry);
    const cx = x + w / 2;
    g.position.set(ry ? z : cx, 0, ry ? cx : z);
    root.add(g);
    const top = h.userData.roofTop as V3;
    c.anchors.roofs.push(ry ? [z, top[1], cx] : [cx, top[1], z + top[2]]);
    x += w + 0.55 + c.r() * 1.1; i++;
  }
}
function trees(root: THREE.Group, c: Ctx, spots: [number, number][]) {
  spots.forEach(([x, z], i) => root.add(at(c.r() < 0.65 ? palm(6.5 + c.r() * 3.5, i + 7) : banana(2.5 + c.r(), i + 3), x, 0, z)));
}
function poles(root: THREE.Group, xs: number[], z: number) {
  const tops: V3[] = [];
  xs.forEach((x) => { root.add(at(powerPole(), x, 0, z)); tops.push([x - 0.7, 7.5, z], [x + 0.7, 7.5, z]); });
  for (let i = 0; i + 2 < tops.length; i += 2) { root.add(wire(tops[i], tops[i + 2], 0.45)); root.add(wire(tops[i + 1], tops[i + 3], 0.45)); }
}
function ground(root: THREE.Group, mat: THREE.Material, w = 90, d = 90, z = -20) {
  const g = mesh(new THREE.PlaneGeometry(w, d), mat, [0, 0, z], false); g.rotation.x = -Math.PI / 2; root.add(g);
}
const cams = (wide: [V3, V3], ms: [V3, V3], mcu: [V3, V3]) => ({ wide, ms, mcu });

/** Hand-built bespoke layouts for ALL 40 locations so every story place is visually unmistakable! */
const LAYOUTS: Record<LocId, Layout> = {
  // ---- 1-8: core barangay places (upgraded to 100% reference craft) ----
  barberya: (root) => {
    const W = 5.4, D = 4.6, H = 3.1;
    root.add(room(W, D, H, lam(rep(plaster("#8ce0ec", "#46b8ca"), 2, 1)), lam(rep(tiles("#f8f8f6", "#c6d2d8", "#dceef4", "check"), 3, 3))));
    for (const x of [-1.25, 1.25]) {
      // gleaming barber mirror with diagonal reflection lines
      const mirrorTex = ctex("barberMirror", 256, 256, (g) => {
        const gr = g.createLinearGradient(0, 0, 256, 256); gr.addColorStop(0, "#e6f8ff"); gr.addColorStop(1, "#b4e0f0");
        g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
        g.fillStyle = "rgba(255,255,255,0.45)";
        g.beginPath(); g.moveTo(30, 0); g.lineTo(75, 0); g.lineTo(0, 140); g.lineTo(0, 95); g.fill();
        g.beginPath(); g.moveTo(110, 0); g.lineTo(135, 0); g.lineTo(0, 210); g.lineTo(0, 185); g.fill();
      }, false);
      root.add(at(group(
        box(1.38, 1.18, 0.06, lam("#8a5430"), 0, 1.02, 0),
        mesh(new THREE.PlaneGeometry(1.24, 1.04), basic(mirrorTex), [0, 1.61, 0.036], false)
      ), x, 0, -D + 0.1));
      const chair = group(
        cyl(0.28, 0.08, lam("#d8dfe6"), 0, 0, 0), cyl(0.065, 0.46, lam("#d8dfe6"), 0, 0.08, 0),
        box(0.62, 0.16, 0.56, lam("#e23e34"), 0, 0.54, 0), box(0.62, 0.72, 0.12, lam("#e23e34"), 0, 0.70, -0.25),
        box(0.08, 0.10, 0.52, lam("#d8dfe6"), -0.33, 0.78, 0), box(0.08, 0.10, 0.52, lam("#d8dfe6"), 0.33, 0.78, 0)
      );
      root.add(at(chair, x, 0, -D + 1.35));
    }
    root.add(at(counter(4.6, 0.86, 0.46, lam("#ffffff")), 0, 0, -D + 0.36));
    root.add(at(cyl(0.07, 0.26, lam("#34c8f6"), 0, 0.86, 0), -0.32, 0, -D + 0.36));
    root.add(at(box(0.42, 0.24, 0.20, lam("#68422c")), 0.42, 0.86, -D + 0.36));
    const poleTex = ctex("barberPole", 128, 256, (g) => {
      g.fillStyle = "#ffffff"; g.fillRect(0, 0, 128, 256);
      for (let y = -128; y < 384; y += 64) {
        g.fillStyle = "#e6362c"; g.beginPath(); g.moveTo(0, y); g.lineTo(128, y + 64); g.lineTo(128, y + 86); g.lineTo(0, y + 22); g.fill();
        g.fillStyle = "#2878e0"; g.beginPath(); g.moveTo(0, y + 32); g.lineTo(128, y + 96); g.lineTo(128, y + 114); g.lineTo(0, y + 50); g.fill();
      }
    });
    root.add(at(noInk(group(cyl(0.09, 0.72, basic(poleTex), 0, 0, 0, 16), cyl(0.11, 0.08, lam("#d8dfe6"), 0, 0.72, 0), cyl(0.11, 0.08, lam("#d8dfe6"), 0, -0.04, 0))), -2.4, 1.35, -D + 0.25));
    root.add(at(sign("GUPIT 80", 1.25, 0.52, "#fff9e8", "#d83428"), 0, 2.60, -D + 0.1));
    root.add(at(clock(), 2.05, 2.48, -D + 0.1));
    root.add(at(bench(1.65), -1.85, 0, -0.8, Math.PI / 2));
    root.add(at(fluorescent(1.6), 0, H - 0.08, -D / 2));
    root.add(at(pottedPlant(11), 2.15, 0, -0.6));
    return { actors: [[-1.2, 0, -D + 1.65], [0.2, 0, -1.65], [1.25, 0, -D + 1.65]], cams: cams([[0, 1.6, 3.2], [0, 1.25, -2]], [[0.6, 1.3, 1.2], [0, 1.15, -2.3]], [[0.3, 1.35, 0.3], [0.2, 1.3, -1.6]]) };
  },

  karinderya: (root, c) => {
    const W = 7.4, D = 5.2, H = 3.1;
    root.add(room(W, D, H, lam(rep(plaster("#ffe07a", "#f2ae38"), 3, 1)), lam(rep(concrete("#ead8b8"), 2, 2)), false));
    const awn = box(W + 1.2, 0.07, 2.6, lam(rep(corrugated("#28b8a4"), W / 1.1, 1)), 0, H, 0.6); awn.rotation.x = 0.08; root.add(awn);
    root.add(at(counter(4.6, 0.96, 0.74, lam(rep(tiles("#ffffff", "#58b4e8", "#3494e2", "check"), 3, 1))), -0.8, 0, -D + 0.65));
    for (let i = 0; i < 6; i++) root.add(at(kaldero(0.175), -2.75 + i * 0.76, 0.96, -D + 0.65));
    root.add(at(sign("ULAM 60 • KANIN 15", 2.8, 0.72, "#24844e", "#fff9e8"), -0.8, 2.62, -D + 0.1));
    root.add(at(shelf(1.45, 1.85, 9), 2.7, 0, -D + 0.35));
    const oil = lam(rep(cloth("#f04a3c", "#ffffff", "check"), 3, 1));
    for (const z of [-1.95, -0.35]) {
      root.add(at(table(2.6, 0.82, 0.76, oil, oil), -0.3, 0, z));
      root.add(at(bench(2.4, "#925e32"), -0.3, 0, z + 0.66, Math.PI));
      root.add(at(bench(2.4, "#925e32"), -0.3, 0, z - 0.66));
    }
    root.add(at(waterDrum("#2084ec"), 3.15, 0, -2.5));
    ground(root, lam(rep(dirt("#f9d682", false), 10, 10)), 60, 40, 10);
    houseRow(root, c, -14, 14, 22, Math.PI); trees(root, c, [[-5.2, 3], [5.6, 2.6]]);
    c.anchors.spans.push([[-3.7, 2.95, 1.8], [3.7, 2.95, 1.8]]);
    return { actors: [[-1.2, 0, -D + 1.35], [0.8, 0, -1.2], [-0.8, 0, 0.6]], cams: cams([[0.5, 1.7, 4.5], [0, 1.15, -2.5]], [[1, 1.3, 1.8], [-0.5, 1.15, -3]], [[0.2, 1.35, 0.4], [-0.9, 1.3, -3.6]]) };
  },

  tricycle_terminal: (root, c) => {
    ground(root, lam(rep(concrete("#e8e0d0"), 10, 10)));
    const shed = group(...[-2, 2].flatMap((x) => [cyl(0.065, 2.65, lam("#8a949c"), x, 0, -3), cyl(0.065, 2.45, lam("#8a949c"), x, 0, -1.6)]));
    const roof = box(5.2, 0.07, 2.3, lam(rep(corrugated("#ffdc48"), 4, 1)), 0, 2.55, -2.3); roof.rotation.x = -0.08; shed.add(roof);
    shed.add(at(bench(3.4, "#2e84de"), 0, 0, -2.8));
    shed.add(at(sign("PARADAHAN NG TRAYSIKEL", 3.8, 0.64, "#2c82dc", "#ffffff"), 0, 3.1, -1.5));
    root.add(at(shed, -3.5, 0, 0));
    const cols: [string, string][] = [["#e83c30", "#2c84de"], ["#32b254", "#ffd638"], ["#2c84de", "#ffffff"], ["#ff8a32", "#2c2c36"]];
    cols.forEach(([a, b], i) => root.add(at(tricycle(a, b), 1.2 + i * 1.9, 0, -2.2, -0.15)));
    houseRow(root, c, -16, 18, -7, 0, ["", "TINDAHAN", ""]);
    poles(root, [-9, 3, 15], -5.5); trees(root, c, [[-11, -6], [9, -6.2], [16, -7]]);
    c.anchors.spans.push([[-8, 4.3, -4.5], [10, 4.3, -4.5]]);
    return { actors: [[0, 0, 0], [1.6, 0, -0.8], [-2.5, 0, -2.2]], cams: cams([[1, 2.2, 9], [1, 1.25, -3]], [[0.8, 1.3, 3.5], [0.6, 1.15, -1]], [[0.2, 1.35, 1.4], [0, 1.3, 0]]) };
  },

  sari_sari: (root, c) => {
    ground(root, lam(rep(dirt("#f9d682", true, true), 10, 10)));
    const Z = -4.5;
    const store = house({ w: 6.2, wall: "#ffde58", dado: "#f2b82a", roof: "#24b4a2", windows: 1, sign: "SARI-SARI STORE", corr: true, seed: 77 });
    root.add(at(store, 0.5, 0, Z));
    root.add(at(box(2.75, 1.4, 0.05, lam("#ffffff")), 1.5, 0.90, Z + 0.02));
    root.add(at(box(2.6, 1.28, 0.05, lam("#2a4a5e")), 1.5, 0.96, Z + 0.04));
    for (let x = -1.2; x <= 1.2; x += 0.20) root.add(at(cyl(0.013, 1.28, lam("#26b49c"), 0, 0, 0, 6), 1.5 + x, 0.96, Z + 0.09));
    root.add(at(box(2.85, 0.09, 0.46, lam(rep(wood("#b27a44"), 1, 1))), 1.5, 0.92, Z + 0.25));
    root.add(at(shelf(2.2, 1.6, 12), 1.5, 0.6, Z - 0.8));
    root.add(at(snackStrips(2.2, 4), 1.5, 2.22, Z + 0.12));
    root.add(at(bench(1.75, "#9c6232"), -1.4, 0, Z + 0.65));
    for (let i = 0; i < 2; i++) root.add(at(group(
      box(0.46, 0.30, 0.36, lam("#f04638")),
      ...[0, 1, 2, 3].map((k) => cyl(0.036, 0.25, lam("#4c3224"), -0.15 + (k % 2) * 0.3, 0.30, -0.08 + Math.floor(k / 2) * 0.16, 8))
    ), 3.4, i * 0.30, Z + 0.62));
    root.add(at(waterDrum("#1e7ee8"), -2.95, 0, Z + 0.55));
    root.add(at(pottedPlant(5), -2.4, 0, Z + 1.15));
    root.add(at(pottedPlant(8), 3.9, 0, Z + 1.2));
    root.add(at(blockWall(6, 1.65, "#ffa6c0"), -7.5, 0, -2.5));
    root.add(at(gate(2.6, 1.85, { open: 0.5 }), -3.6, 0, -2.5));
    houseRow(root, c, -20, -5, -8, 0); houseRow(root, c, 4.5, 20, -9, 0);
    poles(root, [-6, 7], -1.2); trees(root, c, [[-10, -12], [8, -13], [13, -11], [-2, -14]]);
    c.anchors.spans.push([[-6.7, 5.2, -1.2], [7.7, 5.2, -1.2]], [[-6, 4.2, -3], [6, 4.2, -3.5]]);
    return { actors: [[1.2, 0, Z + 1.3], [-0.4, 0, Z + 2.6], [-1.6, 0, Z + 1.9]], cams: cams([[0.2, 1.35, 4.5], [0.2, 1.9, -6]], [[0.3, 1.3, 0.3], [0.4, 1.3, Z + 1.5]], [[-0.3, 1.35, -0.7], [-0.4, 1.3, Z + 2.6]]) };
  },

  palengke: (root) => {
    const W = 14, D = 10, H = 4.2;
    root.add(room(W, D, H, lam(rep(hollowBlock("#e6f2ec", true, "#9ed8bc"), 7, 1)), lam(rep(concrete("#d8d4c8"), 3, 3)), false));
    root.add(box(W, 0.06, D, lam(rep(corrugated("#dce2e8"), 10, 1)), 0, H, -D / 2));
    const tarps = ["#f04a3a", "#2e88e0", "#ffd63c", "#32b858"];
    const piles = ["#ff8c32", "#ffd83c", "#74d848", "#e83e5e", "#a85ce0"];
    for (let row = 0; row < 2; row++) for (let i = 0; i < 4; i++) {
      const x = -4.8 + i * 3.2, z = -2.2 - row * 3.6;
      root.add(at(stall(2.6, tarps[(i + row) % 4]), x, 0, z));
      for (let k = 0; k < 3; k++) root.add(at(fruitPile(piles[(i * 3 + k + row) % 5], 12, 0.07, i * 7 + k + row), x - 0.8 + k * 0.8, 0.85, z));
      root.add(at(noInk(group(
        mesh(new THREE.SphereGeometry(0.08, 10, 8), new THREE.MeshLambertMaterial({ color: "#fff8e0", emissive: new THREE.Color("#ffe898"), emissiveIntensity: 1.7 })),
        cyl(0.005, 0.6, basic("#383034"), 0, 0.06, 0, 4)
      )), x, 2.05, z + 0.3));
    }
    root.add(at(group(box(0.35, 0.3, 0.3, lam("#e63e32")), box(0.45, 0.03, 0.45, lam("#e0e4ec"), 0, 0.3, 0)), 0.4, 0.85, -2.2));
    root.add(at(sign("PALENGKE NG BAYAN", 4.2, 0.72, "#2cb458", "#ffffff"), 0, 3.6, -D + 0.1));
    return { actors: [[0, 0, -0.9], [1.4, 0, -1.2], [-1.6, 0, -1.0]], cams: cams([[0.5, 2.2, 5], [0, 1.2, -4]], [[0.6, 1.4, 2.4], [0.2, 1.1, -1.5]], [[0.2, 1.35, 0.6], [0, 1.3, -0.9]]) };
  },

  basketball: (root, c) => {
    ground(root, lam(rep(dirt("#f4d082", false), 10, 10)));
    const court = mesh(new THREE.PlaneGeometry(15, 14), lam(courtFloor("#40a874", "#3286d0")), [0, 0.01, -4], false);
    court.rotation.x = -Math.PI / 2; root.add(court);
    root.add(at(basketballRing(), 0, 0, -10.2));
    const shed = group(...[-1.8, 1.8].map((x) => cyl(0.06, 2.6, lam("#2e84de"), x, 0, 0)), box(4.2, 0.06, 2, lam(rep(corrugated("#2e84de"), 3, 1)), 0, 2.6, 0.5), at(bench(3), 0, 0, 0.6));
    shed.add(at(sign("BRGY. LIGA", 3, 0.6, "#ffd844", "#2a2830"), 0, 3.1, -0.4));
    root.add(at(shed, 9.5, 0, -3, -Math.PI / 2));
    root.add(at(blockWall(30, 1.8, "#ffdc5c"), 0, 0, -12));
    houseRow(root, c, -20, 20, -15, 0); poles(root, [-10, 10], -13); trees(root, c, [[-13, -12.5], [13, -12.8], [-8, -14]]);
    c.anchors.spans.push([[-7.5, 4.5, -11], [7.5, 4.5, -11]]);
    return { actors: [[0, 0, -2.5], [1.5, 0, -3.5], [-1.5, 0, -3.2]], cams: cams([[0, 2.6, 6.5], [0, 1.6, -6]], [[0.5, 1.4, 1], [0, 1.2, -3]], [[0.2, 1.35, -0.8], [0, 1.3, -2.5]]) };
  },

  piyesta_kalye: (root, c) => {
    ground(root, lam(rep(concrete("#ece2d0"), 10, 10)));
    houseRow(root, c, -22, 22, -5, 0);
    houseRow(root, c, -20, 24, 9, Math.PI);
    const bam = lam(rep(wood("#dab860", true), 1, 4));
    const arch = group(cyl(0.18, 5, bam, -4, 0, 0, 10), cyl(0.18, 5, bam, 4, 0, 0, 10), box(8.6, 0.36, 0.36, bam, 0, 4.8, 0));
    arch.add(at(sign("MALIGAYANG PIYESTA!", 6.2, 0.92, "#ffda44", "#d83428"), 0, 4.78, 0.22));
    root.add(at(arch, 0, 0, -0.5));
    const tc = lam(rep(cloth("#fff9ec", "#28b25c", "leaves"), 3, 1));
    for (const x of [-6.5, 5.5]) {
      root.add(at(table(2.6, 0.9, 0.76, tc, tc), x, 0, -3.2));
      for (let k = 0; k < 4; k++) root.add(at(group(cyl(0.16, 0.03, lam("#ffffff")), mesh(new THREE.SphereGeometry(0.12, 12, 8, 0, 6.3, 0, 1.6), lam(["#ff8a3a", "#ffd844", "#e63c2e", "#76d848"][k]), [0, 0.03, 0])), x - 0.9 + k * 0.6, 0.76, -3.2));
    }
    poles(root, [-11, 11], -4.2); trees(root, c, [[-15, -8], [15, -8.5]]);
    for (const z of [-4.2, -2.4, 2.2, 4.2]) c.anchors.spans.push([[-9, 5.6, z], [9, 5.6, z + 0.4]]);
    return { actors: [[0, 0, 1.5], [1.5, 0, 2.2], [-1.5, 0, 2.0]], cams: cams([[0, 2, 12], [0, 2.2, -2]], [[0.5, 1.4, 5], [0, 1.2, 1.5]], [[0.2, 1.35, 3.2], [0, 1.3, 1.5]]) };
  },

  covered_court: (root, c) => {
    ground(root, lam(rep(dirt("#f4d284", false), 10, 10)));
    const court = mesh(new THREE.PlaneGeometry(18, 16), lam(courtFloor("#4288c4", "#2e6ca8")), [0, 0.01, -5], false);
    court.rotation.x = -Math.PI / 2; root.add(court);
    // wide clear span columns (never blocking the stage banner!)
    for (const x of [-9, 9]) for (const z of [-13, -5, 3]) root.add(cyl(0.24, 7, lam("#dce2e8"), x, 0, z, 12));
    const rm = lam(rep(corrugated("#dce2e8"), 1, 12), { side: THREE.DoubleSide });
    for (const s2 of [-1, 1]) { const p = box(9.6, 0.08, 17.5, rm, s2 * 4.6, 7.5, -5); p.rotation.z = s2 * -0.2; root.add(p); }
    for (const z of [-13, -9, -5, -1, 3]) root.add(box(18.4, 0.15, 0.15, lam("#9ca2aa"), 0, 7.0, z));
    for (const x of [-4, 0, 4]) root.add(at(noInk(box(0.65, 0.14, 0.35, new THREE.MeshLambertMaterial({ color: "#fff8e0", emissive: new THREE.Color("#ffe29a"), emissiveIntensity: c.light === "night" ? 2.5 : 0.4 }))), x, 6.75, -5.5));
    root.add(at(box(8.4, 0.9, 3.6, lam(rep(wood("#9c6838"), 4, 2))), 0, 0, -11.5));
    root.add(at(sign("BARANGAY GABI NG PARANGAL", 7.2, 1.55, "#2c84de", "#ffda44"), 0, 3.6, -13));
    for (const x of [-3.6, 3.6]) root.add(at(box(0.7, 1.4, 0.6, lam("#34343e")), x, 0.9, -10.4));
    // monobloc seating rows with clean center aisle so actors stand unobstructed!
    for (let row = 0; row < 2; row++) for (const x of [-4.6, -3.4, -2.2, 2.2, 3.4, 4.6]) {
      root.add(at(monobloc(["#f6f6f6", "#32b458", "#e84034"][(row + Math.abs(Math.round(x))) % 3]), x, 0, -7.2 + row * 1.4, Math.PI));
    }
    houseRow(root, c, -24, 24, -18, 0); trees(root, c, [[-14, -16], [14, -16.5]]);
    c.anchors.spans.push([[-8.8, 6, -12.8], [8.8, 6, -12.8]], [[-8.8, 6, 2.8], [8.8, 6, 2.8]]);
    return { actors: [[0, 0, -3.2], [1.4, 0, -3.6], [-1.4, 0, -3.4]], cams: cams([[0, 2.4, 6.8], [0, 1.9, -8]], [[0.6, 1.4, 0.8], [0, 1.2, -3.6]], [[0.2, 1.35, -1.4], [0, 1.3, -3.2]]) };
  },

  // ---- 9-33: ALL other unique Philippine story locations (truly unique biomes & interiors!) ----
  dalampasigan: (root, c) => {
    ground(root, lam(rep(dirt("#fbe0a0", false, false), 10, 10)), 100, 50, 15);
    const sea = mesh(new THREE.PlaneGeometry(180, 120), lam(rep(waterTex("#2ac8d8", "#188cc8"), 14, 10)), [0, -0.02, -62], false);
    sea.rotation.x = -Math.PI / 2; root.add(sea);
    const foam = mesh(new THREE.PlaneGeometry(140, 1.4), basic("#f4fcff"), [0, 0.01, -4.5], false); foam.rotation.x = -Math.PI / 2; root.add(noInk(foam));
    root.add(at(bangka("#ffffff", "#e83e32"), -2.2, 0.05, -4.8, 0.72));
    root.add(at(bangka("#ffe054", "#2884dc"), 3.2, 0.05, -5.6, -0.55));
    root.add(at(nipaHut(3.0, 2.5, 0.55), -4.5, 0, -5.2, 0.38));
    // scenic tropical palms framing the beach horizon cleanly in portrait view!
    for (const [x, z, h, s] of [[-3.1, -6.4, 7.6, 1], [3.3, -7.0, 8.2, 2], [-6.2, -8.0, 7.2, 3], [6.4, -8.2, 7.5, 4]] as [number, number, number, number][]) {
      root.add(at(palm(h, s), x, 0, z));
    }
    c.anchors.spans.push([[-4.5, 3.8, -5.0], [3.3, 3.8, -5.0]]);
    return { actors: [[0, 0, 0.8], [1.45, 0, 0.3], [-1.45, 0, 0.5]], cams: cams([[0.4, 2.1, 8.2], [0, 1.5, -5]], [[0.6, 1.35, 3.4], [0, 1.15, 0.5]], [[0.2, 1.35, 2.2], [0, 1.3, 0.8]]) };
  },

  bukid: (root, c) => {
    ground(root, lam(rep(ricePaddy("#76ce56"), 14, 14)), 140, 140, -30);
    root.add(box(3.4, 0.16, 40, lam(rep(dirt("#dab06c", false, true), 1, 10)), 0, 0, -4));
    root.add(box(40, 0.16, 1.4, lam(rep(dirt("#dab06c", false, true), 10, 1)), 0, 0, -8));
    root.add(at(nipaHut(3.4, 2.8, 0.85), -4.2, 0, -7.2, 0.32));
    root.add(at(nipaHut(2.8, 2.4, 0.8), 5.4, 0, -9.8, -0.25));
    const cara = group(box(1.1, 0.65, 0.55, lam("#565864"), 0, 0.55, 0), box(0.36, 0.36, 0.36, lam("#565864"), 0.65, 0.78, 0),
      ...[[-0.38, -0.18], [0.38, -0.18], [-0.38, 0.18], [0.38, 0.18]].map(([x, z]) => cyl(0.06, 0.55, lam("#4a4c56"), x, 0, z, 8)));
    root.add(at(cara, 3.6, 0, -5.2, -0.5));
    trees(root, c, [[-7, -10], [-2.5, -12], [4.2, -13], [8.5, -9], [-10, -6]]);
    return { actors: [[0, 0.16, 0.4], [1.2, 0.16, -0.4], [-1.1, 0.16, -0.2]], cams: cams([[0.5, 2.2, 8.2], [0, 1.4, -5]], [[0.5, 1.45, 3.6], [0, 1.25, 0]], [[0.2, 1.45, 2.1], [0, 1.4, 0.4]]) };
  },

  simbahan: (root, c) => {
    ground(root, lam(rep(concrete("#f0e4cc"), 10, 10)));
    const stone = lam(rep(adobeStone("#e4caa0"), 4, 3));
    const church = new THREE.Group();
    church.add(box(10.5, 6.2, 6, stone, 0, 0, -3));
    const ped = new THREE.Shape([new THREE.Vector2(-5.4, 0), new THREE.Vector2(5.4, 0), new THREE.Vector2(0, 3.0)]);
    church.add(mesh(new THREE.ExtrudeGeometry(ped, { depth: 0.4, bevelEnabled: false }), stone, [0, 6.2, -0.15]));
    // ornate double wooden church doors with cream stone arch trim
    church.add(box(2.5, 3.4, 0.12, lam("#fff6e4"), 0, 0, 0.01));
    church.add(box(2.2, 3.2, 0.16, lam(rep(wood("#7a4824", true), 2, 2)), 0, 0, 0.03));
    // decorative stained-glass rose window
    const roseTex = ctex("roseWin", 256, 256, (g) => {
      g.fillStyle = "#fff6e4"; g.beginPath(); g.arc(128, 128, 122, 0, 7); g.fill();
      g.fillStyle = "#2e7ec8"; g.beginPath(); g.arc(128, 128, 108, 0, 7); g.fill();
      const cols = ["#ffd844", "#ff6852", "#48d0f2", "#68dc74"];
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        g.fillStyle = cols[i % 4];
        g.beginPath(); g.moveTo(128, 128); g.arc(128, 128, 92, a, a + 0.52); g.closePath(); g.fill();
      }
      g.strokeStyle = "#fff6e4"; g.lineWidth = 8;
      g.beginPath(); g.arc(128, 128, 108, 0, 7); g.stroke();
      g.beginPath(); g.arc(128, 128, 42, 0, 7); g.fillStyle = "#ffd844"; g.fill(); g.stroke();
    }, false);
    church.add(noInk(mesh(new THREE.CircleGeometry(1.02, 24), basic(roseTex), [0, 4.75, 0.10], false)));
    church.add(box(0.18, 1.3, 0.18, lam("#f8ce44"), 0, 9.1, 0), box(0.75, 0.18, 0.18, lam("#f8ce44"), 0, 9.85, 0));
    church.add(box(2.8, 9.5, 2.8, stone, 6.4, 0, -1.6));
    const dome = mesh(new THREE.ConeGeometry(2.1, 2.2, 4), lam("#d4462c"), [6.4, 10.6, -1.6]); dome.rotation.y = Math.PI / 4; church.add(dome);
    root.add(at(church, 0, 0, -8.5));
    for (const x of [-4.6, 4.6]) { root.add(at(bench(2.2, "#9a6636"), x, 0, -3.2)); root.add(at(pottedPlant(x > 0 ? 7 : 3), x * 0.65, 0, -4.5)); }
    trees(root, c, [[-9.5, -7], [10.5, -6.5]]);
    c.anchors.roofs.push([0, 9.4, -8.4]);
    c.anchors.spans.push([[-6, 5.2, -3.5], [6, 5.2, -3.5]]);
    return { actors: [[0, 0, 0.4], [1.5, 0, -0.2], [-1.5, 0, 0]], cams: cams([[0.4, 2.4, 9.5], [0, 2.8, -7]], [[0.6, 1.4, 3.8], [0, 1.25, 0]], [[0.2, 1.35, 2.2], [0, 1.3, 0.4]]) };
  },

  silid_aralan: (root) => {
    const W = 7.6, D = 6.0, H = 3.2;
    root.add(room(W, D, H, lam(rep(plaster("#fff2bc", "#7cd49c"), 3, 1)), lam(rep(tiles("#eae6dc", "#c4c0b4", "#dcd8cc", "none"), 4, 4))));
    root.add(box(3.8, 1.65, 0.08, lam("#9a6234"), 0, 1.15, -D + 0.12));
    root.add(noInk(mesh(new THREE.PlaneGeometry(3.6, 1.45), basic(chalkboardTex()), [0, 1.97, -D + 0.17], false)));
    root.add(at(sign("SILID-ARALAN", 2.4, 0.44, "#fff9e8", "#227848"), 0, 2.95, -D + 0.12));
    root.add(at(clock(), 2.6, 2.45, -D + 0.12));
    root.add(at(table(1.4, 0.7, 0.76), -2.2, 0, -D + 1.15));
    for (let row = 0; row < 2; row++) for (let col = -1; col <= 1; col++) {
      const desk = group(box(0.62, 0.04, 0.52, lam("#c48a4c"), 0, 0.46, 0), box(0.62, 0.42, 0.04, lam("#c48a4c"), 0, 0.48, 0.24),
        box(0.32, 0.04, 0.46, lam("#d49c5a"), 0.22, 0.68, -0.08),
        ...[[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.2], [0.25, 0.2]].map(([x, z]) => cyl(0.02, 0.46, lam("#686870"), x, 0, z, 6)));
      root.add(at(desk, col * 1.45, 0, -2.8 + row * 1.35));
    }
    root.add(at(fluorescent(2.0), 0, H - 0.08, -D / 2));
    return { actors: [[0, 0, -D + 1.5], [1.05, 0, -2.5], [-1.05, 0, -2.5]], cams: cams([[0.15, 1.75, 4.15], [0, 1.32, -3.2]], [[0.45, 1.35, 1.2], [0, 1.2, -3.2]], [[0.2, 1.35, -1.8], [0, 1.3, -D + 1.5]]) };
  },

  ospital: (root) => {
    const W = 6.2, D = 5.2, H = 3.1;
    root.add(room(W, D, H, lam(rep(plaster("#e4f8f0", "#7cd0be"), 2, 1)), lam(rep(tiles("#f0f8f6", "#cde4e0", "#e2f2ee", "none"), 4, 4))));
    const bed = group(
      box(1.15, 0.42, 2.05, lam("#ffffff"), 0, 0.36, 0),
      box(1.17, 0.18, 1.35, lam("#68c4e8"), 0, 0.64, 0.32),
      box(0.84, 0.16, 0.42, lam("#ffffff"), 0, 0.78, -0.70),
      box(1.22, 1.15, 0.08, lam("#d4dce4"), 0, 0, -1.04),
      box(1.22, 0.72, 0.08, lam("#d4dce4"), 0, 0, 1.04)
    );
    root.add(at(bed, -1.35, 0, -D + 1.55));
    root.add(at(group(cyl(0.02, 1.9, lam("#d8e0e8"), 0, 0, 0, 8), box(0.36, 0.03, 0.03, lam("#d8e0e8"), 0, 1.88, 0),
      box(0.14, 0.24, 0.06, lam("#c4eeff"), 0.14, 1.58, 0)), -0.5, 0, -D + 1.0));
    root.add(at(group(box(0.55, 0.68, 0.48, lam("#f4f6f8"), 0, 0, 0), at(fruitPile("#ff9238", 7, 0.055), 0, 0.68, 0)), 0.1, 0, -D + 0.65));
    root.add(box(0.06, 2.2, 2.4, lam("#7ad4cc"), 1.9, 0.45, -D + 1.4));
    root.add(at(monobloc("#68c4e8"), 1.25, 0, -D + 2.2, -0.6));
    root.add(at(sign("OSPITAL", 2.0, 0.48, "#ffffff", "#d83428"), 0, 2.65, -D + 0.1));
    root.add(at(clock(), 2.2, 2.35, -D + 0.1));
    root.add(at(fluorescent(1.6), 0, H - 0.08, -D / 2));
    return { actors: [[0.15, 0, -2.1], [1.10, 0, -2.5], [-0.75, 0, -1.8]], cams: cams([[0.15, 1.65, 3.65], [0, 1.2, -2.4]], [[0.45, 1.35, 1.2], [0.15, 1.15, -2.2]], [[0.3, 1.35, -0.3], [0.15, 1.3, -2.1]]) };
  },

  panaderya: (root) => {
    const W = 6.2, D = 4.8, H = 3.0;
    root.add(room(W, D, H, lam(rep(plaster("#ffe6b2", "#e8a852"), 2, 1)), lam(rep(tiles("#fff4dc", "#d8c498", "#f6e4bc", "check"), 3, 3))));
    root.add(at(box(3.4, 0.85, 0.82, lam(rep(wood("#bc7e42"), 2, 1))), -0.2, 0, -D + 1.55));
    root.add(at(box(3.36, 0.52, 0.72, new THREE.MeshLambertMaterial({ color: "#dff6ff", transparent: true, opacity: 0.45 })), -0.2, 0.85, -D + 1.55));
    for (let i = 0; i < 4; i++) root.add(at(fruitPile(["#e8a84c", "#f4c868", "#d68a38", "#f8da82"][i], 10, 0.065, i + 2), -1.4 + i * 0.8, 0.88, -D + 1.55));
    root.add(at(shelf(2.8, 2.0, 14), -0.2, 0, -D + 0.35));
    root.add(at(sign("PANADERYA • MAINIT NA PANDESAL", 3.8, 0.60, "#fff8e4", "#d84426"), -0.1, 2.58, -D + 0.1));
    root.add(at(pottedPlant(6), 2.4, 0, -0.8));
    root.add(at(fluorescent(1.6), 0, H - 0.08, -D / 2));
    return { actors: [[0, 0, -1.5], [1.4, 0, -1.9], [-1.3, 0, -1.7]], cams: cams([[0.3, 1.65, 3.4], [0, 1.2, -2.5]], [[0.5, 1.3, 1.2], [0, 1.15, -2.0]], [[0.2, 1.35, 0.2], [0, 1.3, -1.5]]) };
  },

  jeepney_stop: (root, c) => {
    ground(root, lam(rep(concrete("#ece4d4"), 12, 12)));
    root.add(box(40, 0.14, 2.2, lam(rep(concrete("#f4ecd8"), 10, 1)), 0, 0, -5.2));
    const shed = group(...[-2.2, 2.2].map((x) => cyl(0.07, 2.65, lam("#2e84de"), x, 0, -5.4)),
      box(5.2, 0.08, 2.0, lam(rep(corrugated("#ffdc48"), 4, 1)), 0, 2.65, -5.2), at(bench(3.6, "#2e84de"), 0, 0, -5.6));
    shed.add(at(sign("SAKAYAN NG JEEP", 3.4, 0.56, "#2e84de", "#ffffff"), 0, 3.12, -4.3));
    root.add(at(shed, -2.8, 0, 0));
    // Jeepney parked cleanly to the right with zero actor overlap!
    root.add(at(jeepney("#f0f4fa", "#e83e32", "#ffda38"), 4.2, 0, -3.5, -Math.PI / 2 + 0.12));
    houseRow(root, c, -18, 18, -8.5, 0);
    poles(root, [-9, 4, 15], -6.4); trees(root, c, [[-12, -7], [11, -7.5]]);
    c.anchors.spans.push([[-8, 4.8, -5.8], [10, 4.8, -5.8]]);
    return { actors: [[-1.6, 0, -1.8], [-0.1, 0, -2.1], [-2.9, 0, -2.3]], cams: cams([[0.4, 2.0, 7.6], [0, 1.3, -3.5]], [[0.1, 1.35, 2.8], [-1.2, 1.2, -2.2]], [[-1.4, 1.35, 0.4], [-1.6, 1.3, -1.8]]) };
  },

  barangay_hall: (root, c) => {
    ground(root, lam(rep(concrete("#ece4d4"), 10, 10)));
    const hall = house({ w: 9.2, storeys: 2, wall: "#f8f6f0", dado: "#2e84de", trim: "#2e84de", roof: "#cf2e20", windows: 3, sign: "BARANGAY HALL", corr: true, seed: 21 });
    root.add(at(hall, 0, 0, -5.5));
    root.add(cyl(0.055, 6.2, lam("#e0e4ec"), -4.2, 0, -3.2, 10));
    root.add(noInk(box(1.1, 0.30, 0.02, basic("#2068d8"), -3.65, 5.85, -3.2)));
    root.add(noInk(box(1.1, 0.30, 0.02, basic("#e6342c"), -3.65, 5.55, -3.2)));
    root.add(at(pottedPlant(4), -2.4, 0, -4.6)); root.add(at(pottedPlant(9), 2.4, 0, -4.6));
    for (let i = 0; i < 4; i++) root.add(at(monobloc("#2e84de"), 2.4 + i * 0.72, 0, -3.8));
    houseRow(root, c, -20, -6.5, -7.5, 0); houseRow(root, c, 6.5, 20, -7.5, 0);
    trees(root, c, [[-11, -8], [11, -8.5]]);
    c.anchors.spans.push([[-8, 5.2, -4.2], [8, 5.2, -4.2]]);
    return { actors: [[0, 0, -1.8], [1.5, 0, -2.2], [-1.5, 0, -2.0]], cams: cams([[0.4, 2.2, 7.2], [0, 1.8, -5.5]], [[0.6, 1.4, 2.8], [0, 1.2, -2]], [[0.2, 1.35, 0.4], [0, 1.3, -1.8]]) };
  },

  bundok: (root, c) => {
    ground(root, lam(rep(dirt("#76ba58", false, true), 12, 12)), 140, 140, -30);
    root.add(box(3.4, 0.08, 40, lam(rep(dirt("#cc9e64", false, false), 1, 10)), 0, 0, -4));
    for (let z = -12; z <= 4; z += 2.2) root.add(cyl(0.06, 1.0, lam("#8a5c34"), -2.2, 0, z, 8));
    root.add(box(0.08, 0.08, 16.5, lam("#9c6c3e"), -2.2, 0.85, -4));
    root.add(at(stall(2.4, "#e83e52", "#e8d6b4"), 3.2, 0, -3.8, -0.45));
    root.add(at(fruitPile("#e83448", 16, 0.065, 9), 3.1, 0.85, -3.7));
    root.add(at(sign("STRAWBERRY • PASALUBONG", 2.6, 0.48, "#fff9e8", "#d82e44"), 3.2, 2.65, -3.6, -0.45));
    const pines: [number, number, number][] = [[-5.2, -4.5, 7.2], [-7.5, -8.2, 8.5], [-3.8, -11, 7.8], [0.8, -13, 8.2], [5.8, -7.5, 7.6], [8.2, -4.5, 6.8], [4.5, -12, 9.0], [-9.2, -3.5, 6.6]];
    pines.forEach(([x, z, h], i) => root.add(at(pineTree(h, i + 1), x, 0, z)));
    void c;
    return { actors: [[0, 0.08, 0.4], [1.2, 0.08, -0.4], [-1.0, 0.08, -0.2]], cams: cams([[0.4, 2.1, 8.2], [0, 1.6, -5]], [[0.5, 1.35, 3.6], [0, 1.2, 0]], [[0.2, 1.35, 2.0], [0, 1.3, 0.4]]) };
  },

  hagdan_palayan: (root) => {
    ground(root, lam(rep(ricePaddy("#6ec854"), 12, 12)), 140, 140, -30);
    const wallM = lam(rep(adobeStone("#9e8c70"), 8, 1)), padM = lam(rep(ricePaddy("#7cd65a"), 8, 2));
    for (let step = 0; step < 5; step++) {
      const y = step * 1.15, z = -5 - step * 3.8;
      root.add(box(48, 1.15, 0.45, wallM, 0, y, z));
      root.add(box(48, 0.14, 3.8, padM, 0, y + 1.05, z - 1.9));
    }
    root.add(box(3.6, 0.12, 16, lam(rep(dirt("#d2a86c", false, false), 1, 5)), 0, 0, 1));
    root.add(at(nipaHut(2.8, 2.4, 0.9), -4.6, 1.15, -6.8, 0.3));
    root.add(at(palm(6.8, 3), 6.2, 1.15, -6.5));
    return { actors: [[0, 0.12, 0.8], [1.3, 0.12, 0.2], [-1.2, 0.12, 0.4]], cams: cams([[0.6, 2.6, 8.5], [0, 2.4, -8]], [[0.5, 1.4, 4.0], [0, 1.3, 0.4]], [[0.2, 1.4, 2.3], [0, 1.35, 0.8]]) };
  },

  pantalan: (root) => {
    const sea = mesh(new THREE.PlaneGeometry(180, 160), lam(rep(waterTex("#22b8ce", "#1684c2"), 16, 14)), [0, -0.65, -40], false);
    sea.rotation.x = -Math.PI / 2; root.add(sea);
    root.add(box(8.0, 0.72, 26, lam(rep(concrete("#e4dcd0"), 3, 8)), 0, -0.72, -3));
    for (const z of [-10, -5, 0, 5]) for (const x of [-3.6, 3.6]) root.add(cyl(0.18, 0.42, lam("#ffd638"), x, 0, z, 12));
    const ferry = group(box(3.8, 1.4, 12, lam("#ffffff"), 0, -0.4, 0), box(3.84, 0.28, 12.04, lam("#2480dc"), 0, 0.45, 0),
      box(3.2, 1.3, 8.5, lam("#f4f8fc"), 0, 1.0, -0.5), box(3.24, 0.48, 7.6, lam("#3a92cc"), 0, 1.45, -0.5));
    root.add(at(ferry, 6.4, 0, -4.5));
    root.add(at(bangka("#ffffff", "#e84032"), -6.2, -0.6, -5.5, 0.2));
    root.add(at(sign("PANTALAN • BYAHENG ISLA", 3.4, 0.58, "#2480dc", "#ffffff"), -2.0, 2.5, -6.5));
    return { actors: [[0, 0, 0.2], [1.4, 0, -0.4], [-1.4, 0, -0.1]], cams: cams([[0.5, 2.2, 8.5], [0.5, 1.3, -4.5]], [[0.6, 1.35, 3.6], [0, 1.2, 0]], [[0.2, 1.35, 2.0], [0, 1.3, 0.2]]) };
  },

  ilog: (root, c) => {
    ground(root, lam(rep(dirt("#78c45c", false, true), 12, 12)), 120, 120, -25);
    const riv = mesh(new THREE.PlaneGeometry(140, 11), lam(rep(waterTex("#3ac4bc", "#269eb8"), 12, 2)), [0, 0.02, -6.5], false);
    riv.rotation.x = -Math.PI / 2; root.add(riv);
    for (const [x, z, r] of [[-3.2, -1.6, 0.55], [2.8, -1.8, 0.48], [-5.5, -2.5, 0.7], [5.2, -2.2, 0.6]] as [number, number, number][]) {
      root.add(mesh(new THREE.SphereGeometry(r, 12, 10), lam("#b6aea0"), [x, r * 0.4, z]));
    }
    root.add(at(box(2.8, 0.14, 1.5, lam(rep(wood("#d4b462"), 2, 1))), 0.6, 0.05, -3.5, 0.15));
    trees(root, c, [[-6.5, -13], [-1.5, -14], [4.5, -13.5], [8.5, -12.5], [-7.5, -1.5], [7.2, -1.2]]);
    return { actors: [[0, 0, 0.5], [1.4, 0, 0.1], [-1.4, 0, 0.2]], cams: cams([[0.5, 2.0, 7.8], [0, 1.2, -4]], [[0.5, 1.35, 3.5], [0, 1.2, 0]], [[0.2, 1.35, 2.2], [0, 1.3, 0.5]]) };
  },

  talon: (root, c) => {
    ground(root, lam(rep(dirt("#6ab858", false, true), 12, 12)), 120, 120, -25);
    const pool = mesh(new THREE.CircleGeometry(9, 32), lam(rep(waterTex("#42d8e4", "#24a8c4"), 3, 3)), [0, 0.03, -7.5], false);
    pool.rotation.x = -Math.PI / 2; root.add(pool);
    root.add(box(14, 9.5, 4, lam(rep(adobeStone("#8c968c"), 4, 3)), 0, 0, -14.5));
    root.add(noInk(box(3.4, 9.2, 0.4, basic(waterTex("#e4fbff", "#76e4f4")), 0, 0.2, -12.3)));
    root.add(noInk(mesh(new THREE.CylinderGeometry(2.2, 2.8, 0.45, 20), basic("#eefcff"), [0, 0.22, -11.5], false)));
    root.add(at(nipaHut(2.8, 2.4, 0.5), -5.6, 0, -2.8, 0.45));
    trees(root, c, [[-8, -11], [8, -11], [-6, -15], [6, -15], [6.5, -3.5]]);
    return { actors: [[0, 0, 0.8], [1.4, 0, 0.4], [-1.4, 0, 0.5]], cams: cams([[0.5, 2.2, 8.2], [0, 2.6, -10]], [[0.5, 1.35, 3.8], [0, 1.4, -1]], [[0.2, 1.35, 2.4], [0, 1.3, 0.8]]) };
  },

  tulay_kawayan: (root, c) => {
    ground(root, lam(rep(dirt("#76c25a", false, true), 12, 12)), 120, 120, -25);
    const riv = mesh(new THREE.PlaneGeometry(140, 10), lam(rep(waterTex("#3ac4bc", "#269eb8"), 12, 2)), [0, 0.02, -4], false);
    riv.rotation.x = -Math.PI / 2; root.add(riv);
    const bam = lam(rep(wood("#d4b462"), 2, 4));
    root.add(box(2.2, 0.14, 13, bam, 0, 1.1, -4));
    for (const x of [-1.05, 1.05]) {
      for (let z = -10; z <= 2; z += 2.0) root.add(cyl(0.055, 2.2, bam, x, 0, z, 8));
      root.add(wire([x, 2.05, -10], [x, 2.05, 2], 0.38, 0.025, "#9c7440"));
    }
    trees(root, c, [[-5.5, -11], [5.5, -11.5], [-6.8, -1], [6.8, -1.5]]);
    return { actors: [[0, 1.24, -1.2], [0.4, 1.24, -2.8], [-0.4, 1.24, 0.2]], cams: cams([[1.6, 2.6, 6.2], [0, 1.6, -3]], [[0.8, 2.4, 2.6], [0, 2.1, -1.5]], [[0.3, 2.5, 0.8], [0, 2.5, -1.2]]) };
  },

  palaisdaan: (root, c) => {
    const water = mesh(new THREE.PlaneGeometry(160, 160), lam(rep(waterTex("#56b8b0", "#3a9498"), 16, 16)), [0, -0.05, -30], false);
    water.rotation.x = -Math.PI / 2; root.add(water);
    root.add(box(3.4, 0.35, 44, lam(rep(dirt("#c8a46c", false, true), 1, 10)), 0, -0.1, -4));
    root.add(box(44, 0.35, 1.6, lam(rep(dirt("#c8a46c", false, true), 10, 1)), 0, -0.1, -7));
    root.add(at(nipaHut(3.0, 2.6, 1.1), -5.0, 0, -6.5, 0.3));
    root.add(at(bangka("#ffffff", "#2c84de"), 4.2, 0.0, -3.5, 0.2));
    for (let x = 2.5; x < 10; x += 0.7) root.add(cyl(0.03, 1.2, lam("#c4a25c"), x, 0, -8.5, 6));
    trees(root, c, [[-9, -12], [9, -13]]);
    return { actors: [[0, 0.25, 0.4], [1.2, 0.25, -0.4], [-1.1, 0.25, -0.2]], cams: cams([[0.5, 2.2, 8.2], [0, 1.3, -4]], [[0.5, 1.5, 3.6], [0, 1.3, 0]], [[0.2, 1.5, 2.0], [0, 1.45, 0.4]]) };
  },

  niyugan: (root) => {
    ground(root, lam(rep(dirt("#d8be74", false, true), 12, 12)));
    for (let row = 0; row < 3; row++) for (let col = -3; col <= 3; col++) {
      if (Math.abs(col) < 1 && row === 0) continue;
      root.add(at(palm(7.5 + ((row + col + 9) % 3) * 1.2, row * 10 + col + 20), col * 4.2 + (row % 2) * 1.5, 0, -4.5 - row * 5.2));
    }
    root.add(at(table(3.2, 1.2, 0.85, lam(rep(wood("#cca862"), 2, 1))), -3.2, 0, -3.5));
    root.add(at(fruitPile("#f6ecd0", 16, 0.09, 5), -3.2, 0.85, -3.5));
    return { actors: [[0, 0, 0.5], [1.4, 0, 0], [-1.4, 0, 0.2]], cams: cams([[0.4, 2.2, 8.2], [0, 1.8, -5]], [[0.5, 1.35, 3.6], [0, 1.2, 0]], [[0.2, 1.35, 2.1], [0, 1.3, 0.5]]) };
  },

  bahay_kubo: (root) => {
    const W = 5.4, D = 4.6, H = 2.8;
    root.add(room(W, D, H, lam(rep(sawali("#e6c47e"), 3, 2)), lam(rep(wood("#cfa860"), 3, 3))));
    root.add(box(2.6, 0.02, 1.8, lam(rep(cloth("#48b878", "#ffd844", "check"), 3, 2)), 0, 0.01, -1.9));
    root.add(at(box(1.5, 1.1, 0.08, lam("#52b8ec")), 0, 1.15, -D + 0.1));
    root.add(at(box(1.5, 0.35, 0.08, lam("#68c852")), 0, 1.15, -D + 0.11));
    root.add(at(table(1.2, 0.7, 0.42, lam(rep(wood("#b07840"), 1, 1))), -1.6, 0, -D + 1.0));
    root.add(at(kaldero(0.18), -1.6, 0.42, -D + 1.0));
    root.add(at(noInk(mesh(new THREE.SphereGeometry(0.10, 12, 10), new THREE.MeshLambertMaterial({ color: "#fff2be", emissive: new THREE.Color("#ffd064"), emissiveIntensity: 1.8 }))), 1.5, 1.9, -D + 0.8));
    return { actors: [[0, 0.03, -2.0], [1.0, 0.03, -2.3], [-1.0, 0.03, -2.1]], cams: cams([[0.15, 1.5, 3.55], [0, 1.12, -2.2]], [[0.4, 1.25, 1.0], [0, 1.1, -2.0]], [[0.2, 1.3, -0.2], [0, 1.25, -2.0]]) };
  },

  rooftop: (root) => {
    ground(root, lam(rep(concrete("#d8d2c6"), 8, 8)), 22, 22, -4);
    root.add(box(22, 1.05, 0.28, lam(rep(plaster("#e6e0d4"), 6, 1)), 0, 0, -10));
    for (const x of [-4.5, -3.1]) root.add(at(waterDrum("#2084e8"), x, 0.6, -8.5));
    root.add(box(2.6, 0.6, 1.2, lam("#8a929a"), -3.8, 0, -8.5));
    root.add(wire([-1.5, 2.2, -7.5], [5.5, 2.2, -7.5], 0.25));
    const cols = ["#ff5c72", "#ffd844", "#50c4ff", "#64d86c", "#ffffff"];
    cols.forEach((col, i) => root.add(noInk(box(0.55, 0.68, 0.03, lam(col), -0.6 + i * 1.25, 1.35, -7.5))));
    root.add(at(monobloc("#ffffff"), 2.4, 0, -4.5, -0.5));
    root.add(at(table(1.2, 0.8, 0.72), 1.2, 0, -4.5));
    const skyCols = ["#98a8cc", "#8498c0", "#a8a4cc", "#8aa4c8"];
    for (let i = -7; i <= 7; i++) {
      const bh = 8 + ((i * 7 + 29) % 14);
      root.add(noInk(box(3.8, bh, 3.8, basic(skyCols[Math.abs(i) % 4]), i * 4.4, -2, -34 - (Math.abs(i) % 3) * 5)));
    }
    return { actors: [[0, 0, -2.5], [1.4, 0, -3.0], [-1.4, 0, -2.8]], cams: cams([[0.5, 2.1, 6.2], [0, 1.5, -5]], [[0.5, 1.35, 1.8], [0, 1.2, -2.8]], [[0.2, 1.35, -0.6], [0, 1.3, -2.5]]) };
  },

  condo: (root) => {
    const W = 6.2, D = 5.0, H = 2.9;
    root.add(room(W, D, H, lam(rep(plaster("#faf5ea"), 2, 1)), lam(rep(wood("#d6b282"), 3, 3))));
    root.add(box(2.6, 1.6, 0.08, lam("#ffffff"), 0, 1.0, -D + 0.1));
    root.add(noInk(box(2.44, 1.44, 0.09, basic("#72c4f8"), 0, 1.08, -D + 0.11)));
    const sofa = group(box(2.2, 0.42, 0.85, lam("#3a9eb0"), 0, 0, 0), box(2.2, 0.52, 0.20, lam("#348fa0"), 0, 0.42, -0.34),
      box(0.22, 0.62, 0.85, lam("#348fa0"), -1.0, 0, 0), box(0.22, 0.62, 0.85, lam("#348fa0"), 1.0, 0, 0));
    root.add(at(sofa, -0.6, 0, -D + 1.1));
    root.add(at(counter(1.6, 0.88, 0.62, lam("#ffffff")), 2.0, 0, -D + 0.5));
    root.add(at(cyl(0.16, 0.24, lam("#f4f6f8"), 0, 0.88, 0), 2.0, 0, -D + 0.5));
    root.add(at(pottedPlant(4), -2.4, 0, -D + 0.7));
    root.add(at(fluorescent(1.4), 0, H - 0.08, -D / 2));
    return { actors: [[0, 0, -2.0], [1.3, 0, -2.4], [-1.3, 0, -2.2]], cams: cams([[0.3, 1.6, 3.0], [0, 1.2, -2.4]], [[0.5, 1.3, 1.2], [0, 1.15, -2.2]], [[0.2, 1.35, -0.4], [0, 1.3, -2.0]]) };
  },

  resort: (root, c) => {
    ground(root, lam(rep(tiles("#f6f4ec", "#d2dce0", "#e8f2f4", "none"), 14, 14)));
    const pool = mesh(new THREE.PlaneGeometry(11, 7), lam(rep(waterTex("#42dcf2", "#22b4e2"), 3, 2)), [0, 0.02, -5.8], false);
    pool.rotation.x = -Math.PI / 2; root.add(pool);
    root.add(mesh(new THREE.TorusGeometry(0.45, 0.16, 10, 24), lam("#ff5288"), [1.2, 0.14, -5.2]).rotateX(Math.PI / 2));
    root.add(at(nipaHut(3.0, 2.5, 0.35), -5.6, 0, -3.5, 0.35));
    root.add(at(group(cyl(0.04, 2.3, lam("#e0e4ec"), 0, 0, 0, 8), mesh(new THREE.ConeGeometry(1.45, 0.55, 12), lam(rep(cloth("#ff6848", "#ffffff", "stripes"), 3, 1)), [0, 2.35, 0])), 4.8, 0, -3.2));
    root.add(at(group(box(0.75, 1.45, 0.62, lam("#2478d8"), 0, 0, 0), box(0.62, 0.45, 0.04, lam("#74e0ff"), 0, 0.92, 0.32)), 3.2, 0, -2.6, -0.35));
    trees(root, c, [[-8, -10], [0, -11.5], [8, -10.5], [9.5, -4]]);
    c.anchors.spans.push([[-7, 4.2, -3.5], [7, 4.2, -3.5]]);
    return { actors: [[0, 0, -0.4], [1.4, 0, -0.8], [-1.4, 0, -0.6]], cams: cams([[0.4, 2.2, 7.6], [0, 1.3, -4.5]], [[0.5, 1.35, 3.0], [0, 1.2, -0.8]], [[0.2, 1.35, 1.4], [0, 1.3, -0.4]]) };
  },

  perya: (root, c) => {
    ground(root, lam(rep(dirt("#e2c288", false, false), 10, 10)));
    // Glowing Filipino carnival Ferris wheel (centered cleanly at y = 5.4 with HDR glowing rim bulbs!)
    const wheel = new THREE.Group();
    const hub = new THREE.Group(); hub.position.set(0, 5.4, 0);
    hub.add(mesh(new THREE.TorusGeometry(4.0, 0.14, 8, 36), lam("#ff4e58", { emissive: "#ff4e58", ei: 0.4 }), [0, 0, 0], false));
    hub.add(mesh(new THREE.SphereGeometry(0.32, 12, 10), lam("#ffd844", { emissive: "#ffd844", ei: 1.5 }), [0, 0, 0], false));
    const bulbCols = ["#ff5258", "#ffe044", "#44d4ff", "#68f078", "#ff78f4"];
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = mesh(new THREE.BoxGeometry(0.08, 8.0, 0.08), lam("#ffd844", { emissive: "#ffd844", ei: 0.35 }), [0, 0, 0], false);
      spoke.rotation.z = a;
      hub.add(spoke);
      const bx = Math.cos(a) * 4.0, by = Math.sin(a) * 4.0;
      hub.add(mesh(new THREE.BoxGeometry(0.68, 0.56, 0.52), lam(bulbCols[i % 5], { emissive: bulbCols[i % 5], ei: 0.45 }), [bx, by, 0], false));
      hub.add(noInk(mesh(new THREE.SphereGeometry(0.14, 8, 6), new THREE.MeshLambertMaterial({ color: "#fff8c8", emissive: new THREE.Color(bulbCols[i % 5]), emissiveIntensity: 2.6 }), [bx, by, 0.28], false)));
    }
    wheel.add(hub);
    for (const s of [-1, 1]) {
      const leg = cyl(0.14, 5.8, lam("#dce2e8"), s * 1.35, 0, 0, 8);
      leg.rotation.z = s * 0.20;
      wheel.add(leg);
    }
    root.add(at(wheel, 0, 0, -9.5));
    root.add(at(stall(2.8, "#2c84de"), -3.4, 0, -4.4, 0.35));
    root.add(at(stall(2.8, "#e83e52"), 3.4, 0, -4.4, -0.35));
    root.add(at(sign("PERYA • COLOR GAME", 3.4, 0.60, "#ffda44", "#d82834"), -2.6, 2.68, -3.5, 0.28));
    root.add(stringLights([-6.5, 3.8, -2.5], [6.5, 3.8, -2.5], 0.32, 2.5));
    root.add(stringLights([-6.5, 4.3, -6.0], [6.5, 4.3, -6.0], 0.35, 2.5));
    void c;
    return { actors: [[0, 0, 0.4], [1.4, 0, -0.1], [-1.4, 0, 0.1]], cams: cams([[0.4, 2.4, 8.2], [0, 2.6, -7]], [[0.5, 1.35, 3.6], [0, 1.3, 0]], [[0.2, 1.35, 2.0], [0, 1.3, 0.4]]) };
  },

  sementeryo: (root) => {
    ground(root, lam(rep(dirt("#7c9c64", false, true), 10, 10)));
    const tombCols = ["#f6f2e8", "#e8f2f6", "#f4e8ee"];
    for (let row = 0; row < 2; row++) for (let col = -2; col <= 2; col++) {
      const tx = col * 2.8, tz = -3.8 - row * 3.4;
      root.add(box(1.9, 0.65, 1.1, lam(tombCols[(col + row + 6) % 3]), tx, 0, tz));
      root.add(box(0.12, 0.85, 0.08, lam("#ffffff"), tx, 0.65, tz - 0.35));
      root.add(box(0.50, 0.12, 0.08, lam("#ffffff"), tx, 1.18, tz - 0.35));
      for (let k = -2; k <= 2; k++) {
        root.add(noInk(cyl(0.028, 0.16, new THREE.MeshLambertMaterial({ color: "#fff8e0", emissive: new THREE.Color("#ffd468"), emissiveIntensity: 2.4 }), tx + k * 0.28, 0.65, tz + 0.32, 8)));
      }
      root.add(at(fruitPile("#ffaa22", 6, 0.06, col + row + 8), tx + 0.55, 0.65, tz));
    }
    return { actors: [[0, 0, 0.2], [1.4, 0, -0.2], [-1.4, 0, 0]], cams: cams([[0.4, 2.0, 7.6], [0, 1.2, -4]], [[0.5, 1.35, 3.4], [0, 1.15, 0]], [[0.2, 1.35, 1.8], [0, 1.3, 0.2]]) };
  },

  construction: (root, c) => {
    ground(root, lam(rep(dirt("#e8c888", false, false), 10, 10)));
    root.add(at(blockWall(7.5, 2.6, "#b8b8b0", "#c8c8c0"), 0, 0, -5.2));
    for (let x = -3.4; x <= 3.4; x += 0.85) root.add(cyl(0.018, 3.6, lam("#9a5234"), x, 0, -5.2, 6));
    const scaf = lam("#c8a45c");
    for (const x of [-3.2, -1.0, 1.2, 3.4]) root.add(cyl(0.055, 4.2, scaf, x, 0, -4.4, 8));
    for (const y of [1.6, 3.2]) root.add(box(7.2, 0.08, 0.45, scaf, 0, y, -4.4));
    const mixer = group(mesh(new THREE.SphereGeometry(0.62, 14, 12), lam("#ffd22e"), [0, 0.95, 0]), box(0.9, 0.45, 0.6, lam("#42464e"), 0, 0.2, 0));
    root.add(at(mixer, -3.6, 0, -2.5));
    root.add(mesh(new THREE.ConeGeometry(1.3, 0.9, 14), lam("#e4c686"), [3.6, 0.45, -2.8]));
    root.add(at(sign("SAFETY FIRST", 2.4, 0.52, "#ffd838", "#242228"), 0, 2.9, -4.3));
    houseRow(root, c, -20, -6, -10, 0); houseRow(root, c, 6, 20, -10, 0);
    return { actors: [[0, 0, -0.5], [1.4, 0, -1.0], [-1.4, 0, -0.8]], cams: cams([[0.5, 2.2, 7.6], [0, 1.5, -4]], [[0.5, 1.35, 3.0], [0, 1.2, -0.8]], [[0.2, 1.35, 1.3], [0, 1.3, -0.5]]) };
  },

  bus_terminal: (root) => {
    ground(root, lam(rep(concrete("#ded8cc"), 12, 12)));
    for (const x of [-6, 0, 6]) root.add(cyl(0.18, 5.2, lam("#dce2e8"), x, 0, -6, 12));
    root.add(box(16, 0.14, 8, lam(rep(corrugated("#cfd8e2"), 8, 1)), 0, 5.2, -5));
    const bus = group(
      box(2.5, 2.7, 9.5, lam("#ffffff"), 0, 0.55, 0),
      box(2.54, 0.45, 9.54, lam("#2cb258"), 0, 1.15, 0),
      box(2.54, 0.18, 9.54, lam("#ffd638"), 0, 1.62, 0),
      box(2.54, 0.92, 8.2, lam("#3a92cc"), 0, 2.05, 0.2),
      ...[[-1.2, 3.0], [1.2, 3.0], [-1.2, -3.0], [1.2, -3.0]].map(([x, z]) => mesh(new THREE.TorusGeometry(0.45, 0.14, 8, 20), lam("#2c282c"), [x, 0.5, z]).rotateY(Math.PI / 2))
    );
    root.add(at(bus, 4.2, 0, -4.6, -Math.PI / 2 + 0.15));
    root.add(at(bench(3.2, "#2c84de"), -3.5, 0, -4.8));
    root.add(at(sign("BUS TERMINAL • NORTHBOUND", 4.6, 0.68, "#2cb258", "#ffffff"), 0, 4.4, -5.8));
    return { actors: [[-1.6, 0, -1.6], [-0.2, 0, -2.0], [-3.0, 0, -2.2]], cams: cams([[0.4, 2.2, 7.6], [0, 1.5, -4]], [[0.2, 1.35, 2.8], [-1.2, 1.2, -2]], [[-1.4, 1.35, 0.4], [-1.6, 1.3, -1.6]]) };
  },

  health_center: (root) => {
    const W = 6.6, D = 5.0, H = 3.0;
    root.add(room(W, D, H, lam(rep(plaster("#eaf8f0", "#58c49e"), 2, 1)), lam(rep(tiles("#f6f8f6", "#c8ded4", "#e4f2ec", "none"), 4, 4))));
    root.add(at(counter(2.8, 0.92, 0.65, lam("#ffffff")), -1.4, 0, -D + 0.8));
    root.add(at(bench(2.4, "#32a888"), 1.6, 0, -D + 0.9));
    root.add(at(sign("BARANGAY HEALTH CENTER", 3.6, 0.58, "#ffffff", "#249a6c"), 0, 2.58, -D + 0.1));
    root.add(at(sign("LIBRENG KONSULTA", 1.5, 0.52, "#ffda44", "#24242a"), 2.0, 1.85, -D + 0.1));
    root.add(at(clock(), -2.4, 2.35, -D + 0.1));
    root.add(at(pottedPlant(7), 2.7, 0, -0.8));
    root.add(at(fluorescent(1.6), 0, H - 0.08, -D / 2));
    return { actors: [[0, 0, -1.8], [1.4, 0, -2.2], [-1.4, 0, -2.0]], cams: cams([[0.3, 1.65, 3.2], [0, 1.2, -2.4]], [[0.5, 1.35, 1.2], [0, 1.15, -2.0]], [[0.2, 1.35, -0.2], [0, 1.3, -1.8]]) };
  },

  // ---- 34-40: reference-archetype locations (registered as used in LEDGER.json so new videos pick other places!) ----
  bahay_harap: (root, c) => {
    ground(root, lam(rep(dirt("#f9d682", true, true), 10, 10)));
    root.add(at(house({ w: 8.0, wall: "#62cca2", dado: "#1ca67c", roof: "#cf2e20", windows: 2, grill: "lattice", corr: true, seed: 1 }), 0, 0, -4.5));
    root.add(at(clock(), -0.6, 2.55, -4.42));
    root.add(at(bench(1.8, "#9c6232"), -2.2, 0, -3.7));
    root.add(at(waterDrum("#1e7ee8"), 3.2, 0, -3.8));
    root.add(at(pottedPlant(3), 2.5, 0, -3.5));
    trees(root, c, [[-6.5, -8], [6.5, -8]]);
    return { actors: [[0, 0, -1.6], [1.4, 0, -2.0], [-1.4, 0, -1.8]], cams: cams([[0.4, 1.7, 4.8], [0, 1.3, -4]], [[0.4, 1.35, 2.0], [0, 1.2, -2]], [[0.2, 1.35, 0.4], [0, 1.3, -1.6]]) };
  },
  dirty_kitchen: (root, c) => {
    ground(root, lam(rep(dirt("#f9d682", false, false), 8, 8)));
    root.add(at(blockWall(6, 3.0, "#62cca2", "#ffffff", "#1ca67c"), 0, 0, -4.2));
    root.add(at(blockWall(5, 2.8, "#ffdc38", "#ffffff"), 3.2, 0, -1.8, Math.PI / 2));
    root.add(at(counter(3.0, 0.92, 0.72, lam(rep(tiles("#ffffff", "#52b4ec", "#3494e2", "check"), 2, 1))), 0.6, 0, -3.5));
    root.add(at(kaldero(0.22), 0.8, 0.92, -3.5));
    root.add(at(waterDrum("#1e7ee8"), -1.8, 0, -3.4));
    trees(root, c, [[4.8, -5], [-4.5, -6]]);
    return { actors: [[0, 0, -1.8], [1.3, 0, -2.2], [-1.3, 0, -2.0]], cams: cams([[0.3, 1.6, 3.6], [0, 1.2, -3]], [[0.5, 1.3, 1.4], [0, 1.15, -2.2]], [[0.2, 1.35, -0.2], [0, 1.3, -1.8]]) };
  },
  kalye: (root, c) => {
    ground(root, lam(rep(concrete("#ece4d4"), 10, 10)));
    houseRow(root, c, -20, 20, -5.2, 0);
    poles(root, [-8, 8], -3.6); trees(root, c, [[-12, -9], [12, -9], [2, -11]]);
    c.anchors.spans.push([[-8, 5.2, -3.6], [8, 5.2, -3.6]]);
    return { actors: [[0, 0, 0.2], [1.5, 0, -0.3], [-1.5, 0, -0.1]], cams: cams([[0.4, 2.0, 8.2], [0, 1.5, -4]], [[0.5, 1.35, 3.4], [0, 1.2, 0]], [[0.2, 1.35, 2.0], [0, 1.3, 0.2]]) };
  },
  gate: (root, c) => {
    ground(root, lam(rep(dirt("#f9d682", true, true), 10, 10)));
    root.add(at(blockWall(7, 1.8, "#ffdc38"), -5.4, 0, -2.5));
    root.add(at(gate(3.2, 2.0, { open: 0.4 }), 0, 0, -2.5));
    root.add(at(blockWall(7, 1.8, "#62cca2"), 5.4, 0, -2.5));
    houseRow(root, c, -14, 14, -8.5, 0); trees(root, c, [[-9, -10], [9, -10]]);
    return { actors: [[0, 0, 0.4], [1.4, 0, 0], [-1.4, 0, 0.2]], cams: cams([[0.4, 1.8, 6.2], [0, 1.3, -3]], [[0.5, 1.35, 3.2], [0, 1.2, 0]], [[0.2, 1.35, 2.0], [0, 1.3, 0.4]]) };
  },
  bakuran: (root, c) => {
    ground(root, lam(rep(dirt("#f9d682", true, true), 10, 10)));
    root.add(at(house({ w: 8.5, wall: "#62cca2", dado: "#1ca67c", roof: "#cf2e20", windows: 2, grill: "lattice", corr: true, seed: 9 }), 0, 0, -6.0));
    const tc = lam(rep(cloth("#fff9ec", "#28b25c", "leaves"), 4, 1));
    root.add(at(table(3.6, 1.0, 0.78, tc, tc), -0.4, 0, -2.8));
    for (const x of [-1.4, -0.4, 0.6]) root.add(at(monobloc(x < 0 ? "#2484e0" : "#2cb458"), x, 0, -3.7));
    trees(root, c, [[-8, -9], [8, -9]]);
    return { actors: [[1.2, 0, -1.6], [-0.8, 0, -1.4], [-2.0, 0, -1.8]], cams: cams([[0.5, 2.1, 5.2], [0, 1.3, -3.5]], [[0.5, 1.35, 2.4], [0, 1.2, -1.8]], [[0.4, 1.35, 0.4], [1.2, 1.3, -1.6]]) };
  },
  sala: (root) => {
    const W = 5.6, D = 4.6, H = 3.0;
    root.add(room(W, D, H, lam(rep(plaster("#aef4a2", "#269e6e"), 2, 1)), lam(rep(concrete("#c64838"), 2, 2))));
    root.add(at(bench(2.0, "#8a4826"), 0, 0, -D + 0.85));
    root.add(at(clock(), 1.6, 2.35, -D + 0.1));
    root.add(at(pottedPlant(2), -2.2, 0, -D + 0.7));
    return { actors: [[0, 0, -1.9], [1.3, 0, -2.2], [-1.3, 0, -2.0]], cams: cams([[0.3, 1.5, 3.0], [0, 1.15, -2.4]], [[0.4, 1.3, 1.2], [0, 1.15, -2.0]], [[0.2, 1.35, -0.2], [0, 1.3, -1.9]]) };
  },
  plaza_gabi: (root, c) => {
    ground(root, lam(rep(dirt("#f2ce82", true, false), 10, 10)));
    root.add(at(house({ w: 8.5, wall: "#62cca2", dado: "#1ca67c", roof: "#cf2e20", windows: 2, grill: "lattice", corr: true, seed: 5 }), 0, 0, -6.0));
    const tc = lam(rep(cloth("#fff9ec", "#28b25c", "leaves"), 4, 1));
    root.add(at(table(3.6, 1.0, 0.78, tc, tc), -0.4, 0, -2.8));
    root.add(at(parol(0.75, "#ffd844", 2.5), -1.8, 5.2, -5.6));
    root.add(stringLights([-4.5, 3.2, -5.5], [4.5, 3.2, -5.5], 0.25, 2.3));
    trees(root, c, [[-8, -9], [8, -9]]);
    return { actors: [[1.0, 0, -1.6], [-0.8, 0, -1.5], [-2.0, 0, -1.8]], cams: cams([[0.4, 2.0, 5.4], [0, 1.4, -3.5]], [[0.5, 1.35, 2.4], [0, 1.2, -1.8]], [[0.4, 1.35, 0.4], [1.0, 1.3, -1.6]]) };
  },
};

/** Build a brand-new unique story-specific place from a CustomPlaceSpec (so stories never repeat places!) */
function customLayout(spec: CustomPlaceSpec): Layout {
  return (root, c) => {
    const props = new Set(spec.props ?? (spec.indoor ? ["table", "shelf", "chairs", "plants"] : ["houses", "palms", "plants"]));
    const groundMat =
      spec.ground === "concrete" ? lam(rep(concrete(), 10, 10))
        : spec.ground === "tiles" ? lam(rep(tiles("#fff4dc", "#c8d8d0", "#e6f2ec", "check"), 8, 8))
        : spec.ground === "grass" ? lam(rep(dirt("#78c45c", false, true), 12, 12))
        : spec.ground === "sand" ? lam(rep(dirt("#fbe0a0", false, false), 10, 10))
        : spec.ground === "wood" ? lam(rep(wood("#cca46c"), 6, 6))
        : lam(rep(dirt("#f9d682", true, true), 10, 10));

    if (spec.indoor) {
      root.add(room(6.8, 5.0, 3.1, lam(rep(plaster(spec.wall ?? "#fff0c8", spec.dado), 3, 1.5)), groundMat));
      if (props.has("counter")) root.add(at(counter(3.6, 0.92, 0.68), -0.4, 0, -4.1));
      if (props.has("shelf")) root.add(at(shelf(1.6, 1.85, 5), 2.3, 0, -4.6));
      if (props.has("table")) root.add(at(table(1.9, 0.85), -0.6, 0, -2.9));
      if (props.has("chairs")) { root.add(at(monobloc("#3688de"), -1.4, 0, -2.1, Math.PI)); root.add(at(monobloc("#32b458"), 0.2, 0, -2.1, Math.PI)); }
      if (props.has("bench")) root.add(at(bench(1.8), -2.0, 0, -1.2, Math.PI / 2));
      if (props.has("plants")) root.add(at(pottedPlant(4), 2.7, 0, -1.0));
      if (spec.sign ?? spec.name) root.add(at(sign((spec.sign ?? spec.name).toUpperCase(), 3.2, 0.56), 0, 2.55, -4.88));
      root.add(at(fluorescent(1.6), 0, 3.0, -2.5));
      return { actors: [[0, 0, -1.9], [1.3, 0, -2.4], [-1.3, 0, -2.2]], cams: cams([[0.3, 1.65, 3.3], [0, 1.2, -2.4]], [[0.5, 1.35, 1.2], [0, 1.15, -2.2]], [[0.2, 1.35, -0.2], [0, 1.3, -1.9]]) };
    }
    ground(root, groundMat);
    if (props.has("water")) {
      const sea = mesh(new THREE.PlaneGeometry(160, 100), lam(rep(waterTex(), 14, 10)), [0, -0.01, -54], false);
      sea.rotation.x = -Math.PI / 2; root.add(sea);
    }
    if (props.has("boats")) root.add(at(bangka(), -3.0, 0.05, -3.5, 0.4));
    if (props.has("houses")) houseRow(root, c, -18, 18, -5.5, 0);
    if (props.has("gate")) root.add(at(gate(3.0, 1.9, { open: 0.4 }), -3.5, 0, -2.8));
    if (props.has("stall")) root.add(at(stall(2.6), 2.8, 0, -3.2, -0.3));
    if (props.has("table")) root.add(at(table(2.4, 0.9), -2.4, 0, -2.8));
    if (props.has("bench")) root.add(at(bench(2.0), 2.8, 0, -2.2));
    if (props.has("pines")) for (const [x, z] of [[-5, -6], [5, -6], [-8, -10], [8, -10]]) root.add(at(pineTree(7.5, Math.abs(x)), x, 0, z));
    if (props.has("palms")) trees(root, c, [[-9, -7], [9, -7.5], [0, -11]]);
    if (props.has("plants")) { root.add(at(pottedPlant(3), -2.8, 0, -1.8)); root.add(at(pottedPlant(7), 2.8, 0, -1.8)); }
    if (props.has("lights")) root.add(stringLights([-6.5, 4.0, -2.5], [6.5, 4.0, -2.5], 0.3, c.light === "night" ? 2.2 : 0.4));
    if (spec.sign) root.add(at(sign(spec.sign.toUpperCase(), 3.4, 0.62), 0, 2.8, -3.6));
    c.anchors.spans.push([[-7.5, 5.2, -3.0], [7.5, 5.2, -3.0]]);
    return { actors: [[0, 0, 0.5], [1.4, 0, 0], [-1.4, 0, 0.2]], cams: cams([[0.4, 2.0, 8.0], [0, 1.5, -3]], [[0.5, 1.35, 3.3], [0, 1.15, 0]], [[0.2, 1.35, 1.9], [0, 1.3, 0.5]]) };
  };
}

/** All 40 catalogue places now have bespoke hand-built 3D layouts! */
export const BUILT_LAYOUTS = Object.keys(LAYOUTS) as LocId[];

function autoCams(m: Marks) {
  const n = m.actors.length, cx = m.actors.reduce((s, a) => s + a[0], 0) / n, cz = m.actors.reduce((s, a) => s + a[2], 0) / n;
  const wide = m.cams.wide[0];
  const dx = wide[0] - cx, dz = wide[2] - cz, len = Math.hypot(dx, dz) || 1, ux = dx / len, uz = dz / len;
  m.cams.ms = [[cx + ux * 6.2 + uz * 0.5, 1.35, cz + uz * 6.2 - ux * 0.5], [cx, 0.98, cz]];
  const a = m.actors[Math.min(1, n - 1)];
  m.cams.mcu = [[a[0] + ux * 2.35 + uz * 0.28, 1.06, a[2] + uz * 2.35 - ux * 0.28], [a[0], 1.10, a[2]]];
}

export function buildSet(id: LocId | string, o: SetOptions = {}): BuiltSet {
  const L = (LOCATIONS as Record<string, (typeof LOCATIONS)[LocId] | undefined>)[id];
  const light = o.light ?? o.custom?.light ?? L?.light ?? "noon";
  const c: Ctx = { r: rng((o.seed ?? 1) * 9973 + id.length * 131), light, anchors: { roofs: [], spans: [] }, occasion: o.occasion ?? "ordinary day" };
  const root = new THREE.Group(); root.name = "set_" + id;
  const layoutFn = o.custom ? customLayout(o.custom) : LAYOUTS[id as LocId];
  const marks = (layoutFn ?? customLayout({ name: id }))(root, c);
  autoCams(marks);
  decorate(root, c.occasion, c.anchors, light);
  const indoor = o.custom ? !!o.custom.indoor : (L?.indoor ?? false);
  root.add(background(light, o.seed ?? 1, { hills: !indoor || id === "karinderya" || id === "covered_court" }));
  const origin: V3 = L?.origin ?? [0, 0, 0];
  root.position.set(...origin);
  const off = (p: V3): V3 => [p[0] + origin[0], p[1] + origin[1], p[2] + origin[2]];
  const w = (pair: [V3, V3]): [V3, V3] => [off(pair[0]), off(pair[1])];
  return { id, root, light, marks: { actors: marks.actors.map(off), cams: { wide: w(marks.cams.wide), ms: w(marks.cams.ms), mcu: w(marks.cams.mcu) } } };
}

/** Tropical light rig calibrated to references/ninong/img/*.jpg + night practical lamps (mov_v1/cam8). */
export function applyLight(scene: THREE.Scene, cam: THREE.Camera, light: LightPH, target = new THREE.Vector3()) {
  scene.children.filter((o) => o.userData.phLight).forEach((o) => {
    scene.remove(o);
    (o as THREE.DirectionalLight).shadow?.map?.dispose();
    (o as THREE.Light).dispose?.();
  });
  const P = LIGHTS_PH[light];
  const T = WORLD_TUNE_PH[light];
  WORLD_LIGHT_U.uShadeFloor.value = T.shadeFloor;
  WORLD_LIGHT_U.uSunBoost.value = T.sunBoost;
  WORLD_LIGHT_U.uShadeTint.value.set(T.shadeTint);

  const fwd = new THREE.Vector3(); cam.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const az = (P.az * Math.PI) / 180, el = (P.el * Math.PI) / 180;
  const right = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const dir = fwd.clone().multiplyScalar(Math.cos(az)).add(right.multiplyScalar(Math.sin(az))).multiplyScalar(Math.cos(el)).setY(Math.sin(el)).normalize();

  const sun = new THREE.DirectionalLight(P.sunCol, P.sunI);
  sun.position.copy(target).addScaledVector(dir, 30); sun.target.position.copy(target);
  sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); sun.shadow.bias = P.bias; sun.shadow.normalBias = P.normalBias;
  Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 85 });

  const hemi = new THREE.HemisphereLight(P.sky, P.ground, P.hemiI);
  const added: THREE.Object3D[] = [sun, sun.target, hemi];

  // Warm practical porch / stage / room lamps for night & interior shots (fixes pitch-black night bug!)
  if (T.practicalCol && T.practicalI) {
    const p1 = new THREE.PointLight(T.practicalCol, T.practicalI, T.practicalDist ?? 18, 1.3);
    p1.position.set(target.x, target.y + 3.2, target.z + 1.8);
    const p2 = new THREE.PointLight(T.practicalCol, T.practicalI * 0.72, T.practicalDist ?? 18, 1.3);
    p2.position.set(target.x - 2.6, target.y + 2.8, target.z - 0.8);
    added.push(p1, p2);
  }

  for (const l of added) { l.userData.phLight = true; scene.add(l); }
  scene.fog = new THREE.Fog(P.fog, P.fogNear, P.fogFar);
  return sun;
}
