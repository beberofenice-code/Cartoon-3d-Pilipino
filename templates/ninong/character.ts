// 3D toon characters for the Ninong look (references/NINONG_STYLE_BIBLE.md sections 2, 2b and 5b).
// They are built like the reference: a capsule torso with a painted clothing texture, an egg head whose face is
// painted on its texture (swapped per expression / mouth shape, so expressions change instantly), a scalloped 3D
// hair shell, curved near-black tube limbs, mitten hands, oval feet and an inverted-hull outline. Because they are
// real 3D they turn (front, 3/4, profile), cast shadows and take the scene light.
//
// Units: everything is measured in head-heights (HH) and scaled by spec.height (metres, whole body).
// Adults are ~2.3 HH tall, kids ~2.0 HH. The character stands on y = 0, facing +z, at its group's position.
//
// Use: const c = new Character(PRESETS.boyet); scene.add(c.root);
//      each frame: c.update({ t, yaw, walk, talking, expr, gesture, ... });
// Characters carry their own outline: put c.root on the NOINK layer (ink.ts) with setLayer(), so the world ink pass
// does not outline them a second time.
import * as THREE from "three";

// ---------------- spec ----------------
export type HairStyle = "scallop" | "long" | "bun" | "pigtails" | "crew" | "bald" | "ponytail" | "curly" | "spiky" | "bob" | "balding";
export type Pattern = "plain" | "hstripes" | "vstripes" | "plaid" | "dots" | "floral";
export type Top = "polo" | "tee" | "dress" | "apron" | "jersey" | "blouse" | "sando" | "barong" | "hoodie" | "uniform" | "jacket" | "vest";
export type Age = "kid" | "teen" | "adult" | "senior";
export type Hat = "cap" | "straw" | "hardhat" | "scarf" | "flower" | "headband";
export type CharSpec = {
  name: string;
  kid?: boolean;                   // same as age "kid"
  age?: Age;                       // teen: smaller head (2.45 HH); senior: a slight stoop
  height: number;                 // metres, whole body
  skin: string;
  hair: { style: HairStyle; color: string; streak?: string };
  outfit: {
    top: Top; color: string; pattern?: Pattern; accent?: string;   // accent: stripes / pattern / trim / inner shirt colour
    collarBow?: string;            // colour of a little bow at the collar
    belt?: boolean; pants?: string; apron?: string; number?: string; necklace?: boolean;
    patch?: string;                // short word on a uniform / jersey chest patch ("TANOD", "GURO"); never a real brand
    skirt?: boolean;               // pants colour becomes a flared skirt
    lanyard?: string;              // ID lace colour
  };
  stubble?: boolean; blush?: boolean; glasses?: boolean; earrings?: boolean;
  mustache?: boolean; beard?: boolean; mole?: boolean; wrinkles?: boolean; lashes?: boolean; bigEyes?: boolean;
  hat?: { kind: Hat; color: string };
  towel?: string;                  // a bimpo over the right shoulder (colour)
  bag?: string;                    // sling bag across the body (colour)
  cane?: boolean;                  // walking stick in the left hand
  build?: number;                  // torso width multiplier (1 = normal, 1.15 = stocky, 0.9 = payat)
  belly?: number;                  // 0..1 tummy bulge
};

export type Expr = "neutral" | "happy" | "excited" | "surprised" | "smug" | "annoyed" | "sad" | "worried" | "sleepy" | "laugh";
export type Mouth = "closed" | "smile" | "flat" | "a" | "o" | "e" | "grin" | "laughOpen" | "smirk" | "frown";
export type Gesture = "rest" | "armUp" | "hips" | "armsOut" | "point" | "chest" | "wave" | "hold" | "shrug";

export type CharState = {
  t: number;                       // seconds (drives blinks, talking, idle)
  yaw?: number;                    // body facing, radians (0 = toward +z)
  headYaw?: number;                // extra head turn relative to the body, radians
  headTilt?: number;               // radians, + = tilt to the character's left
  walk?: number | null;            // walk-cycle phase in cycles (null = standing); 1 cycle = 2 steps
  talking?: boolean;
  expr?: Expr;
  mouth?: Mouth;                   // force a mouth shape (else from expr + talking)
  gesture?: Gesture;
  laugh?: number;                  // 0..1, tilts the head back
  sparkle?: number;                // 0..1, sparkles around the head (pops in)
  sweat?: number;                  // 0..1, a sweat drop slides down
  seed?: number;                   // per-character variation of blinks / talking
};

// ---------------- palette / constants (style bible) ----------------
const INK = "#281f25";            // outline + limbs
const LIMB = "#2a2224";
const MOUTH_DARK = "#4a1820";
const TONGUE = "#e8707a";
const BLUSH = "rgba(240,120,140,0.55)";
export const CHAR_LIFT = 0.28;     // emissive share of the albedo (0 = fully lit by the scene)
const OUTLINE_W = 0.028;           // inverted-hull thickness in HH (~6 px on a 350 px head, as measured)

// Body layout in HH (adult); kids use KID_SCALE on the legs and torso.
const L = {
  footY: 0, ankleY: 0.05, hipY: 0.62, torsoBot: 0.52, torsoTop: 1.46, headBot: 1.3, headH: 1.0, headW: 0.98,
  shoulderY: 1.18, shoulderX: 0.31, hipX: 0.13, torsoR: 0.4, legR: 0.034, armR: 0.032, handR: 0.065,
};

// ---------------- helpers ----------------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** egg profile for the head: points bottom (chin) -> top, N+1 points evenly in theta. */
function eggProfile(w: number, h: number, n = 48, chin = 0.88) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI;                    // 0 = bottom, pi = top
    const y = h / 2 - (Math.cos(th) * h) / 2;
    const k = chin + (1 - chin) * Math.min(1, (1 - Math.cos(th)) / 1.2); // narrower chin
    pts.push(new THREE.Vector2(Math.max(1e-4, (Math.sin(th) * w) / 2 * k), y));
  }
  return pts;
}

/** capsule / pear profile for the torso, bottom -> top. flare widens the bottom (dresses). */
function torsoProfile(r: number, h: number, flare = 0, n = 40) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const v = i / n;                                  // 0 bottom .. 1 top
    const y = v * h;
    // superellipse body: round bottom, near-straight sides, rounded shoulders
    const e = 2 * v - 1;
    let rr = r * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(e), 3.2)), 1 / 3.2);
    rr *= 1.04 - 0.14 * v;                           // pear: wider at the bottom
    if (flare > 0) rr *= 1 + flare * Math.pow(1 - smooth(v / 0.55), 1.5) * (v > 0.04 ? 1 : v / 0.04);
    pts.push(new THREE.Vector2(Math.max(1e-4, rr), y));
  }
  return pts;
}

/** LatheGeometry whose u = 0.5 faces +z (the character's front). */
const lathe = (pts: THREE.Vector2[], seg = 64) => new THREE.LatheGeometry(pts, seg, -Math.PI, Math.PI * 2);

function canvasTex(w: number, h: number) {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return { cv, ctx: cv.getContext("2d")!, tex };
}

/** Outline material: inverted hull, normals pushed out by `w` (object units), back faces only. */
function outlineMaterial(w: number) {
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uW = { value: w };
    sh.vertexShader = "uniform float uW;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * uW;");
  };
  return m;
}

function withOutline(mesh: THREE.Mesh, w: number) {
  const hull = new THREE.Mesh(mesh.geometry, outlineMaterial(w));
  hull.castShadow = false;
  hull.name = mesh.name + "_outline";
  mesh.add(hull);
  return mesh;
}

// ---------------- face painting ----------------
// The head texture wraps the egg: canvas x = angle around (front at the centre), canvas y = theta (top at y = 0).
// faceXY converts a point on the face (x = sideways in HH, f = height fraction of the head from the chin) to canvas px.
const HEAD_TW = 2048, HEAD_TH = 1024;
function faceXY(x: number, f: number, w = L.headW, h = L.headH) {
  const th = Math.acos(1 - 2 * clamp01(f));          // height fraction -> theta from the bottom
  const r = Math.max(0.05, Math.sin(th) * w / 2);
  const ang = Math.asin(Math.max(-0.98, Math.min(0.98, x / r)));
  return { x: (0.5 + ang / (2 * Math.PI)) * HEAD_TW, y: (1 - th / Math.PI) * HEAD_TH, sx: HEAD_TW / (2 * Math.PI * r), sy: HEAD_TH / (Math.PI * (h / 2) * Math.max(0.2, Math.sin(th))) };
}

type FaceKey = { expr: Expr; mouth: Mouth; blink: boolean };

function drawFace(ctx: CanvasRenderingContext2D, spec: CharSpec, k: FaceKey) {
  const W = HEAD_TW, H = HEAD_TH;
  // skin with a soft darker jaw
  const g = ctx.createLinearGradient(0, 0, 0, H);
  const skin = new THREE.Color(spec.skin);
  const dark = skin.clone().multiplyScalar(0.86);
  g.addColorStop(0, "#" + skin.getHexString()); g.addColorStop(0.55, "#" + skin.getHexString()); g.addColorStop(1, "#" + dark.getHexString());
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  // draw helper in local face units (HH) around a centre
  const at = (x: number, f: number, fn: (c: CanvasRenderingContext2D) => void) => {
    const p = faceXY(x, f);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.sx, p.sy); fn(ctx); ctx.restore();
  };
  const stroke = (c: CanvasRenderingContext2D, lw: number, col = INK) => { c.lineWidth = lw; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke(); };
  const fill = (c: CanvasRenderingContext2D, col: string) => { c.fillStyle = col; c.fill(); };

  const EX = 0.15, EY = 0.56, MY = 0.32;
  const e = k.expr;

  // stubble dots in front of the ears
  if (spec.stubble) for (const s of [-1, 1]) for (let i = 0; i < 7; i++) {
    at(s * (0.36 + 0.035 * (i % 2)), 0.44 + 0.045 * Math.floor(i / 2) + 0.01 * (i % 2), (c) => { c.beginPath(); c.arc(0, 0, 0.014, 0, 7); fill(c, "#3a2a26"); });
  }
  if (spec.blush || e === "excited" || e === "laugh") for (const s of [-1, 1]) at(s * 0.23, 0.42, (c) => { c.beginPath(); c.ellipse(0, 0, 0.065, 0.035, 0, 0, 7); fill(c, BLUSH); });

  // ---- eyes ----
  for (const s of [-1, 1]) {
    at(s * EX, EY, (c) => {
      if (k.blink && e !== "happy" && e !== "laugh") { c.beginPath(); c.moveTo(-0.05, 0); c.quadraticCurveTo(0, 0.03, 0.05, 0); stroke(c, 0.018); return; }
      switch (e) {
        case "happy": case "laugh":       // ^ ^ closed arcs
          c.beginPath(); c.moveTo(-0.06, 0.015); c.quadraticCurveTo(0, -0.06, 0.06, 0.015); stroke(c, 0.02); break;
        case "excited": {                  // big sparkly eyes
          c.beginPath(); c.ellipse(0, 0, 0.088, 0.1, 0, 0, 7); fill(c, "#ffffff"); stroke(c, 0.014);
          c.beginPath(); c.ellipse(0, 0.01, 0.062, 0.074, 0, 0, 7); fill(c, "#1a1214");
          c.beginPath(); c.arc(-0.022, -0.024, 0.02, 0, 7); fill(c, "#ffffff");
          c.beginPath(); c.arc(0.022, 0.026, 0.01, 0, 7); fill(c, "#ffffff"); break;
        }
        case "surprised":                  // white circles, small pupils
          c.beginPath(); c.arc(0, 0, 0.09, 0, 7); fill(c, "#ffffff"); stroke(c, 0.015);
          c.beginPath(); c.arc(0, 0, 0.036, 0, 7); fill(c, "#1a1214"); break;
        case "smug": case "sleepy":        // half lids
          c.beginPath(); c.ellipse(0, 0.01, 0.05, 0.04, 0, 0, Math.PI); fill(c, "#1a1214");
          c.beginPath(); c.moveTo(-0.065, 0.005); c.lineTo(0.065, 0.0); stroke(c, 0.018); break;
        case "worried": case "sad":
          c.beginPath(); c.ellipse(0, 0.005, 0.034, 0.054, 0, 0, 7); fill(c, "#1a1214"); break;
        default:                           // neutral / annoyed: small black vertical ovals (kids: big shiny eyes)
          if (spec.bigEyes) {
            c.beginPath(); c.ellipse(0, 0, 0.062, 0.075, 0, 0, 7); fill(c, "#ffffff"); stroke(c, 0.012);
            c.beginPath(); c.ellipse(0, 0.012, 0.04, 0.054, 0, 0, 7); fill(c, "#1a1214");
            c.beginPath(); c.arc(-0.014, -0.012, 0.012, 0, 7); fill(c, "#ffffff");
          } else { c.beginPath(); c.ellipse(0, 0, 0.036, 0.06, 0, 0, 7); fill(c, "#1a1214"); }
          if (spec.lashes) for (let i = 0; i < 3; i++) { c.beginPath(); const a = -0.9 + i * 0.35; c.moveTo(s * 0.03 * Math.cos(a), -0.055); c.lineTo(s * (0.045 + 0.02 * i), -0.08 + 0.012 * i); stroke(c, 0.01); }
      }
    });
    // brows
    const brow: Partial<Record<Expr, [number, number]>> = { // [angle (+ = inner end down), lift]
      annoyed: [0.45, 0.0], smug: [-0.15, 0.03], worried: [-0.45, 0.02], sad: [-0.35, 0.0], surprised: [0, 0.07], excited: [0, 0.07],
    };
    const b = brow[e];
    if (b) at(s * EX, EY + 0.1 + b[1], (c) => {
      c.rotate(s * b[0]); c.beginPath(); c.moveTo(-0.06, 0); c.lineTo(0.06, 0); stroke(c, e === "annoyed" ? 0.032 : 0.024);
    });
  }
  if (spec.wrinkles) {
    for (const s of [-1, 1]) at(s * (EX + 0.11), EY, (c) => { for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(0, i * 0.022); c.lineTo(s * 0.035, i * 0.03); stroke(c, 0.007, "rgba(60,40,36,0.6)"); } });
    at(0, EY + 0.2, (c) => { for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-0.1, i * 0.03); c.quadraticCurveTo(0, i * 0.03 - 0.015, 0.1, i * 0.03); stroke(c, 0.007, "rgba(60,40,36,0.5)"); } });
    for (const s of [-1, 1]) at(s * 0.1, MY + 0.04, (c) => { c.beginPath(); c.moveTo(0, -0.04); c.quadraticCurveTo(s * 0.02, 0, 0, 0.04); stroke(c, 0.007, "rgba(60,40,36,0.5)"); });
  }
  if (spec.beard) for (let i = 0; i < 40; i++) {
    const a = -1.2 + (i / 40) * 2.4, rr = 0.3 + 0.04 * hash(i);
    at(Math.sin(a) * rr, 0.24 - Math.cos(a) * 0.1 + 0.05 * hash(i + 9), (c) => { c.beginPath(); c.arc(0, 0, 0.013, 0, 7); fill(c, "#3a2a26"); });
  }
  if (spec.mustache) at(0, MY + 0.075, (c) => {
    c.scale(1.7, 1.5); c.beginPath(); c.moveTo(-0.08, 0.02); c.quadraticCurveTo(-0.04, -0.035, 0, -0.005); c.quadraticCurveTo(0.04, -0.035, 0.08, 0.02); c.quadraticCurveTo(0.04, 0.0, 0, 0.012); c.quadraticCurveTo(-0.04, 0.0, -0.08, 0.02); fill(c, "#241a1c");
  });
  if (spec.mole) at(0.17, MY + 0.06, (c) => { c.beginPath(); c.arc(0, 0, 0.014, 0, 7); fill(c, "#3a2622"); });
  if (spec.glasses) for (const s of [-1, 1]) at(s * EX, EY, (c) => { c.beginPath(); c.arc(0, 0, 0.085, 0, 7); stroke(c, 0.012); });
  if (spec.glasses) at(0, EY, (c) => { c.beginPath(); c.moveTo(-0.05, 0); c.lineTo(0.05, 0); stroke(c, 0.012); });

  // ---- mouth ----
  at(0, MY, (c) => {
    c.scale(1.25, 1.25);
    switch (k.mouth) {
      case "closed": c.beginPath(); c.moveTo(-0.035, 0); c.lineTo(0.035, 0); stroke(c, 0.013); break;
      case "smile": c.beginPath(); c.moveTo(-0.05, -0.008); c.quadraticCurveTo(0, 0.04, 0.05, -0.008); stroke(c, 0.014); break;
      case "flat": c.beginPath(); c.moveTo(-0.045, 0); c.lineTo(0.045, 0); stroke(c, 0.014); break;
      case "frown": c.beginPath(); c.moveTo(-0.045, 0.015); c.quadraticCurveTo(0, -0.025, 0.045, 0.015); stroke(c, 0.014); break;
      case "smirk": c.beginPath(); c.moveTo(-0.045, 0.004); c.quadraticCurveTo(0.01, 0.012, 0.05, -0.02); stroke(c, 0.014); break;
      case "o": c.beginPath(); c.ellipse(0, 0.004, 0.026, 0.034, 0, 0, 7); fill(c, MOUTH_DARK); stroke(c, 0.01); break;
      case "e": c.beginPath(); c.ellipse(0, 0, 0.05, 0.018, 0, 0, 7); fill(c, MOUTH_DARK); stroke(c, 0.01); break;
      case "a": case "grin": case "laughOpen": {
        const w = k.mouth === "a" ? 0.05 : k.mouth === "grin" ? 0.075 : 0.085;
        const h = k.mouth === "a" ? 0.055 : k.mouth === "grin" ? 0.06 : 0.085;
        c.beginPath(); c.moveTo(-w, -0.005); c.quadraticCurveTo(0, -0.012, w, -0.005); c.quadraticCurveTo(w * 0.9, h, 0, h); c.quadraticCurveTo(-w * 0.9, h, -w, -0.005); c.closePath();
        fill(c, MOUTH_DARK);
        c.save(); c.clip();
        c.beginPath(); c.ellipse(0, h * 0.95, w * 0.6, h * 0.45, 0, 0, 7); fill(c, TONGUE);
        if (k.mouth !== "a") { c.fillStyle = "#ffffff"; c.fillRect(-w * 0.55, -0.012, w * 0.35, 0.022); c.fillRect(w * 0.2, -0.012, w * 0.35, 0.022); }
        c.restore();
        c.beginPath(); c.moveTo(-w, -0.005); c.quadraticCurveTo(0, -0.012, w, -0.005); c.quadraticCurveTo(w * 0.9, h, 0, h); c.quadraticCurveTo(-w * 0.9, h, -w, -0.005); c.closePath();
        stroke(c, 0.011); break;
      }
    }
  });
}

// ---------------- hair ----------------
const HAIR_TW = 1024, HAIR_TH = 512;
/** hairline height fraction (from the chin) around the head: u = 0.5 front, 0/1 back. */
function hairline(style: HairStyle, u: number) {
  const front = Math.cos((u - 0.5) * 2 * Math.PI) * 0.5 + 0.5;        // 1 at the front, 0 at the back
  const base = style === "long" || style === "bob" ? 0.72 - 0.6 * (1 - front) : style === "crew" || style === "spiky" ? 0.8 - 0.32 * (1 - front)
    : style === "balding" ? 0.97 - 0.62 * (1 - front) : style === "curly" ? 0.76 - 0.38 * (1 - front) : 0.78 - 0.4 * (1 - front);
  const scallop = style === "scallop" ? 0.014 * Math.abs(Math.sin(u * Math.PI * 12)) : 0.004 * Math.abs(Math.sin(u * Math.PI * 14));
  // side part / swoop over the forehead
  const swoop = style === "scallop" || style === "crew" || style === "ponytail" ? 0.05 * Math.exp(-Math.pow((u - 0.44) / 0.06, 2)) : 0;
  return base + scallop + swoop;
}

function hairTexture(spec: CharSpec) {
  const { ctx, tex } = canvasTex(HAIR_TW, HAIR_TH);
  const col = new THREE.Color(spec.hair.color);
  ctx.clearRect(0, 0, HAIR_TW, HAIR_TH);
  // hair covers everything above the hairline (canvas y = 0 is the crown; the shell spans f 0.3..1)
  const F0 = 0.3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i <= 1024; i++) {
    const u = i / 1024;
    const f = hairline(spec.hair.style, u);
    const th = Math.acos(1 - 2 * f), th0 = Math.acos(1 - 2 * F0);
    const v = (th - th0) / (Math.PI - th0);                            // 0 at the shell bottom, 1 at the crown
    ctx.lineTo(u * HAIR_TW, (1 - v) * HAIR_TH);
  }
  ctx.lineTo(HAIR_TW, 0); ctx.closePath();
  ctx.fillStyle = "#" + col.getHexString(); ctx.fill();
  if (spec.hair.style === "balding") ctx.clearRect(0, 0, HAIR_TW, HAIR_TH * 0.55);   // a shiny crown, hair only round the back and sides
  // painted strands
  ctx.save(); ctx.clip();
  const light = col.clone().lerp(new THREE.Color("#8a8590"), 0.35);
  ctx.strokeStyle = "#" + light.getHexString(); ctx.globalAlpha = 0.55; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 28; i++) {
    const x = hash(i + 1) * HAIR_TW, y = hash(i + 7) * HAIR_TH * 0.85;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + 18, y + 30, x + 6 + 20 * hash(i + 3), y + 60 + 40 * hash(i + 5)); ctx.stroke();
  }
  if (spec.hair.streak) {
    ctx.strokeStyle = spec.hair.streak; ctx.lineWidth = 7;
    for (const x0 of [0.38, 0.6, 0.47]) { ctx.beginPath(); ctx.moveTo(x0 * HAIR_TW, 10); ctx.quadraticCurveTo(x0 * HAIR_TW + 30, HAIR_TH * 0.4, x0 * HAIR_TW + 10, HAIR_TH * 0.8); ctx.stroke(); }
  }
  ctx.restore();
  return tex;
}

function hairShell(spec: CharSpec, mat: THREE.Material) {
  // egg profile from f = 0.3 up, pushed out with lobes so the silhouette is bumpy ("scalloped")
  const n = 40, F0 = 0.3, th0 = Math.acos(1 - 2 * F0);
  const pts: THREE.Vector2[] = [];
  const st = spec.hair.style;
  const lobes = st === "scallop" ? 7 : st === "curly" ? 12 : st === "crew" || st === "spiky" ? 5 : 3;
  const amp = st === "scallop" ? 0.07 : st === "curly" ? 0.1 : st === "balding" ? 0.0 : 0.03;
  for (let i = 0; i <= n; i++) {
    const th = th0 + (i / n) * (Math.PI - th0);
    const y = L.headH / 2 - (Math.cos(th) * L.headH) / 2;
    const k = 0.88 + 0.12 * Math.min(1, (1 - Math.cos(th)) / 1.2);
    const bump = 1 + 0.035 + amp * Math.abs(Math.sin(lobes * (th - th0)));
    pts.push(new THREE.Vector2(Math.max(1e-4, ((Math.sin(th) * L.headW) / 2) * k * bump), y + (i === n ? 0.02 : 0)));
  }
  const geo = lathe(pts, 72);
  // lobes around the head too (so 3/4 views stay bumpy)
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const phi = Math.atan2(x, z);
    const s = 1 + (st === "scallop" ? 0.045 : st === "curly" ? 0.07 : 0.012) * Math.abs(Math.sin(phi * (st === "curly" ? 9 : 5))) * smooth((y - 0.45) / 0.3);
    p.setXYZ(i, x * s, y, z * s);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.name = "hair";
  return m;
}

// ---------------- clothes ----------------
const BODY_TW = 1024, BODY_TH = 1024;
function clothesTexture(spec: CharSpec, torsoH: number) {
  const { ctx, tex } = canvasTex(BODY_TW, BODY_TH);
  const o = spec.outfit, W = BODY_TW, H = BODY_TH;
  const yOf = (hh: number) => (1 - hh / torsoH) * H;                  // HH above the torso bottom -> canvas y
  const xOf = (u: number) => u * W;                                    // u around (0.5 = front)
  ctx.fillStyle = o.color; ctx.fillRect(0, 0, W, H);
  const acc = o.accent ?? "#ffffff";
  switch (o.pattern) {
    case "hstripes": ctx.fillStyle = acc; for (let y = 0; y < H; y += 70) ctx.fillRect(0, y, W, 30); break;
    case "vstripes": ctx.strokeStyle = acc; ctx.lineWidth = 6; for (let x = 0; x < W; x += 22) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); } break;
    case "plaid": ctx.globalAlpha = 0.35; ctx.fillStyle = acc; for (let x = 0; x < W; x += 90) ctx.fillRect(x, 0, 36, H); for (let y = 0; y < H; y += 90) ctx.fillRect(0, y, W, 36); ctx.globalAlpha = 1; break;
    case "dots": ctx.fillStyle = acc; for (let y = 20; y < H; y += 60) for (let x = (y / 60) % 2 ? 30 : 0; x < W; x += 60) { ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fill(); } break;
    case "floral": for (let i = 0; i < 60; i++) { const x = hash(i) * W, y = hash(i + 50) * H; ctx.fillStyle = acc; for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.arc(x + 12 * Math.cos(p * 1.26), y + 12 * Math.sin(p * 1.26), 8, 0, 7); ctx.fill(); } ctx.fillStyle = "#ffd36a"; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill(); } break;
  }
  // subtle fabric folds (painted shading lines like the reference)
  ctx.strokeStyle = "rgba(0,0,0,0.12)"; ctx.lineWidth = 4;
  for (const u of [0.36, 0.43, 0.57, 0.64]) { ctx.beginPath(); ctx.moveTo(xOf(u), yOf(torsoH * 0.82)); ctx.quadraticCurveTo(xOf(u + 0.01), yOf(torsoH * 0.5), xOf(u - 0.005), yOf(torsoH * 0.28)); ctx.stroke(); }

  // pants below the belt
  const beltY = torsoH * 0.24;
  if (o.top !== "dress" && o.pants) { ctx.fillStyle = o.pants; ctx.fillRect(0, yOf(beltY), W, H - yOf(beltY)); ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(xOf(0.498), yOf(beltY), 4, H); }
  if (o.top === "apron" && o.apron) {
    ctx.fillStyle = o.apron; ctx.beginPath(); ctx.roundRect(xOf(0.38), yOf(torsoH * 0.78), xOf(0.24), yOf(0.02) - yOf(torsoH * 0.78), 30); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = "#e86a7a"; ctx.beginPath(); ctx.arc(xOf(0.46), yOf(torsoH * 0.4), 16, 0, 7); ctx.fill();
  }
  if (o.belt) {
    ctx.fillStyle = "#3a2a22"; ctx.fillRect(0, yOf(beltY + 0.035), W, yOf(beltY - 0.035) - yOf(beltY + 0.035));
    ctx.fillStyle = "#c9ced6"; ctx.fillRect(xOf(0.5) - 26, yOf(beltY + 0.05), 52, yOf(beltY - 0.05) - yOf(beltY + 0.05));
    ctx.fillStyle = "#3a2a22"; ctx.fillRect(xOf(0.5) - 14, yOf(beltY + 0.025), 28, yOf(beltY - 0.025) - yOf(beltY + 0.025));
  }
  // collar / neckline
  const neckY = torsoH * 0.86;
  if (o.top === "polo" || o.top === "blouse") {
    ctx.fillStyle = o.top === "polo" ? (o.accent ?? "#ffffff") : o.color;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(xOf(0.5), yOf(neckY - 0.08)); ctx.lineTo(xOf(0.5 + s * 0.09), yOf(neckY + 0.04)); ctx.lineTo(xOf(0.5 + s * 0.06), yOf(neckY - 0.12)); ctx.closePath(); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.stroke(); }
    ctx.fillStyle = "#ffffff"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.2 - i * 0.12), 9, 0, 7); ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); }
    ctx.strokeStyle = "rgba(0,0,0,0.35)"; ctx.lineWidth = 4; ctx.strokeRect(xOf(0.56), yOf(neckY - 0.18), 50, 46);   // pocket
  }
  if (o.top === "sando") {                       // tank top: skin at the shoulders, deep neckline
    ctx.fillStyle = spec.skin;
    for (const u of [0.26, 0.74]) { ctx.beginPath(); ctx.ellipse(xOf(u), yOf(torsoH), 70, 150, 0, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(torsoH), 80, 90, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(xOf(0.0), yOf(torsoH), 90, 90, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(xOf(1), yOf(torsoH), 90, 90, 0, 0, 7); ctx.fill();
  }
  if (o.top === "barong") {                      // sheer cream with embroidered panels down the front
    ctx.strokeStyle = acc; ctx.lineWidth = 3; ctx.globalAlpha = 0.8;
    for (const u of [0.44, 0.56]) for (let y = yOf(neckY) + 20; y < yOf(beltY) - 10; y += 36) { ctx.beginPath(); ctx.ellipse(xOf(u), y, 14, 12, 0, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(xOf(u), y + 12); ctx.lineTo(xOf(u), y + 24); ctx.stroke(); }
    ctx.globalAlpha = 1; ctx.fillStyle = "rgba(255,255,255,0.35)"; ctx.fillRect(xOf(0.497), yOf(neckY), 6, yOf(beltY) - yOf(neckY));
  }
  if (o.top === "hoodie") {
    ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.roundRect(xOf(0.41), yOf(torsoH * 0.5), xOf(0.18), yOf(torsoH * 0.3) - yOf(torsoH * 0.5), 24); ctx.fill();
    ctx.strokeStyle = acc; ctx.lineWidth = 6; for (const u of [0.475, 0.525]) { ctx.beginPath(); ctx.moveTo(xOf(u), yOf(neckY)); ctx.lineTo(xOf(u), yOf(neckY - 0.25)); ctx.stroke(); }
  }
  if (o.top === "jacket" || o.top === "vest") {   // open front showing the shirt (accent) underneath
    ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(xOf(0.45), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.55), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.535), yOf(beltY)); ctx.lineTo(xOf(0.465), yOf(beltY)); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(xOf(0.45), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.465), yOf(beltY)); ctx.moveTo(xOf(0.55), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.535), yOf(beltY)); ctx.stroke();
    if (o.top === "vest") { ctx.fillStyle = spec.skin; for (const u of [0.25, 0.75]) { ctx.beginPath(); ctx.ellipse(xOf(u), yOf(torsoH), 60, 120, 0, 0, 7); ctx.fill(); } }
  }
  if (o.top === "uniform") {                     // button shirt with shoulder tabs and a chest patch
    ctx.fillStyle = "rgba(0,0,0,0.25)"; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.1 - i * 0.12), 8, 0, 7); ctx.fill(); }
    ctx.fillStyle = acc; for (const u of [0.3, 0.7]) ctx.fillRect(xOf(u) - 40, yOf(torsoH * 0.97), 80, 30);
    ctx.fillStyle = "rgba(0,0,0,0.15)"; ctx.fillRect(xOf(0.4), yOf(neckY - 0.06), 6, yOf(beltY) - yOf(neckY - 0.06));
  }
  if (o.patch) {
    const px = o.top === "jersey" ? 0.5 : 0.565, py = o.top === "jersey" ? torsoH * 0.7 : neckY - 0.16;
    ctx.font = `bold 60px Arial`; const tw = ctx.measureText(o.patch).width + 30;
    ctx.fillStyle = "#fff6e0"; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.beginPath(); ctx.roundRect(xOf(px) - tw / 2, yOf(py) - 44, tw, 76, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b0282a"; ctx.textAlign = "center"; ctx.fillText(o.patch, xOf(px), yOf(py) + 18);
  }
  if (o.lanyard) {
    ctx.strokeStyle = o.lanyard; ctx.lineWidth = 9; ctx.beginPath(); ctx.moveTo(xOf(0.44), yOf(neckY + 0.04)); ctx.lineTo(xOf(0.5), yOf(neckY - 0.32)); ctx.lineTo(xOf(0.56), yOf(neckY + 0.04)); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.roundRect(xOf(0.5) - 30, yOf(neckY - 0.32), 60, 80, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#6aa8d8"; ctx.fillRect(xOf(0.5) - 18, yOf(neckY - 0.32) + 12, 36, 30);
  }
  if (o.top === "dress") { ctx.fillStyle = "#f6e2c8"; ctx.beginPath(); ctx.moveTo(xOf(0.45), yOf(neckY + 0.05)); ctx.lineTo(xOf(0.5), yOf(neckY - 0.14)); ctx.lineTo(xOf(0.55), yOf(neckY + 0.05)); ctx.fill(); }
  if (o.top === "jersey") {
    ctx.fillStyle = acc; ctx.font = `bold 120px Arial`; ctx.textAlign = "center"; ctx.fillText(o.number ?? "7", xOf(0.5), yOf(torsoH * 0.45));
    ctx.fillRect(0, yOf(neckY + 0.04), W, 18);
  }
  if (o.collarBow) {
    ctx.fillStyle = o.collarBow; ctx.strokeStyle = INK; ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(xOf(0.5), yOf(neckY - 0.03)); ctx.lineTo(xOf(0.5 + s * 0.06), yOf(neckY + 0.03)); ctx.lineTo(xOf(0.5 + s * 0.06), yOf(neckY - 0.09)); ctx.closePath(); ctx.fill(); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.03), 10, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (o.necklace) { ctx.strokeStyle = "#e0b23a"; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(xOf(0.43), yOf(neckY + 0.02)); ctx.quadraticCurveTo(xOf(0.5), yOf(neckY - 0.2), xOf(0.57), yOf(neckY + 0.02)); ctx.stroke(); }
  return tex;
}

// ---------------- the character ----------------
type Limb = { mesh: THREE.Mesh; hand: THREE.Mesh };

export class Character {
  readonly root = new THREE.Group();          // world placement: position / rotation.y (use state.yaw for facing)
  readonly body = new THREE.Group();          // scaled to the spec height; bobs / leans
  readonly spec: CharSpec;
  readonly hh: number;                         // metres per head-height
  private head = new THREE.Group();
  private faceTex: { ctx: CanvasRenderingContext2D; tex: THREE.CanvasTexture };
  private faceKey = "";
  private faceCache = new Map<string, ImageData>();
  private arms: Limb[] = [];
  private legs: { mesh: THREE.Mesh; foot: THREE.Mesh }[] = [];
  private fxSparkles: THREE.Sprite[] = [];
  private fxSweat: THREE.Mesh;
  private kidK: number;
  private lift = 0;
  private cane?: THREE.Mesh;
  private mats: Record<string, THREE.MeshStandardMaterial>;

  constructor(spec: CharSpec) {
    this.spec = spec;
    if (spec.age === "kid") spec = this.spec = { ...spec, kid: true };
    this.kidK = spec.kid ? 0.82 : 1;
    this.lift = spec.age === "teen" ? 0.12 : 0;            // teens: longer legs, so the head reads smaller
    const totalHH = (spec.kid ? 2.0 : 2.32) + this.lift;
    this.hh = spec.height / totalHH;
    this.body.scale.setScalar(this.hh);
    this.root.add(this.body);

    this.mats = {
      skin: new THREE.MeshStandardMaterial({ roughness: 0.82, metalness: 0 }),
      cloth: new THREE.MeshStandardMaterial({ roughness: 0.55, metalness: 0 }),
      hair: new THREE.MeshStandardMaterial({ roughness: 0.42, metalness: 0, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }),
      limb: new THREE.MeshStandardMaterial({ color: LIMB, roughness: 0.6, metalness: 0 }),
    };

    // the reference shades characters gently: lift the dark side with a little of the albedo as emissive
    for (const m of [this.mats.skin, this.mats.cloth, this.mats.hair]) { m.emissive = new THREE.Color("#ffffff"); m.emissiveIntensity = CHAR_LIFT; }
    const k = this.kidK;
    // torso
    const torsoH = (L.torsoTop - L.torsoBot) * k;
    const flare = spec.outfit.top === "dress" || spec.outfit.skirt ? 0.18 : 0;
    const torsoGeo = lathe(torsoProfile(L.torsoR * (spec.build ?? 1), torsoH, flare), 64);
    torsoGeo.scale(1, 1, 0.86);
    if (spec.belly) {                                      // tummy: push the lower front out
      const p = torsoGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i), v = p.getY(i) / torsoH;
        if (z > 0) p.setZ(i, z * (1 + spec.belly * 0.45 * Math.exp(-Math.pow((v - 0.36) / 0.2, 2))));
      }
      torsoGeo.computeVertexNormals();
    }
    this.mats.cloth.map = clothesTexture(spec, torsoH); this.mats.cloth.emissiveMap = this.mats.cloth.map;
    const torso = withOutline(new THREE.Mesh(torsoGeo, this.mats.cloth), OUTLINE_W);
    torso.name = "torso";
    torso.position.y = this.torsoBot();
    this.body.add(torso);

    // head (pivot at the neck so tilts look natural)
    this.head.position.y = this.headBot() + 0.12;
    this.body.add(this.head);
    const headGeo = lathe(eggProfile(L.headW, L.headH), 72);
    headGeo.translate(0, -0.12, 0);
    const ft = canvasTex(HEAD_TW, HEAD_TH);
    this.faceTex = { ctx: ft.ctx, tex: ft.tex };
    this.mats.skin.map = ft.tex; this.mats.skin.emissiveMap = ft.tex;
    const headMesh = withOutline(new THREE.Mesh(headGeo, this.mats.skin), OUTLINE_W);
    headMesh.name = "head";
    this.head.add(headMesh);

    // hair
    if (spec.hair.style !== "bald") {
      this.mats.hair.map = hairTexture(spec); this.mats.hair.emissiveMap = this.mats.hair.map;
      const shell = hairShell(spec, this.mats.hair);
      shell.position.y = -0.12;
      this.head.add(withOutline(shell, OUTLINE_W * 0.8));
      const hairSolid = new THREE.MeshStandardMaterial({ color: spec.hair.color, roughness: 0.42 });
      if (spec.hair.style === "long") {
        // curtain down the back to the shoulders
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 20; i++) { const v = i / 20; pts.push(new THREE.Vector2(0.5 + 0.08 * Math.sin(v * Math.PI) + 0.03 * Math.abs(Math.sin(v * 25)), -0.75 + v * 1.45)); }
        const g = new THREE.LatheGeometry(pts, 40, Math.PI * 0.42, Math.PI * 1.16);
        const curtain = withOutline(new THREE.Mesh(g, hairSolid), OUTLINE_W * 0.8);
        curtain.position.y = -0.12; this.head.add(curtain);
      }
      if (spec.hair.style === "bun") {
        const bun = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), hairSolid), OUTLINE_W * 0.8);
        bun.position.set(0, 0.86, -0.18); this.head.add(bun);
      }
      if (spec.hair.style === "pigtails") for (const s of [-1, 1]) {
        const tail = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.15, 20, 14), hairSolid), OUTLINE_W * 0.8);
        tail.scale.set(0.8, 1.2, 0.8); tail.position.set(s * 0.5, 0.42, -0.05); this.head.add(tail);
        const bow = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: "#e23b5a", roughness: 0.5 })), OUTLINE_W * 0.5);
        bow.scale.set(1.6, 0.8, 0.6); bow.position.set(s * 0.47, 0.6, 0.02); this.head.add(bow);
      }
    }
    if (spec.hair.style !== "bald") {
      const hairSolid = new THREE.MeshStandardMaterial({ color: spec.hair.color, roughness: 0.42 });
      const add = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0) => {
        const m = withOutline(new THREE.Mesh(g, hairSolid), OUTLINE_W * 0.8); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.x = rx; this.head.add(m); return m;
      };
      if (spec.hair.style === "ponytail") { add(new THREE.SphereGeometry(0.14, 20, 14), 0, 0.62, -0.5); add(new THREE.SphereGeometry(0.13, 20, 14), 0, 0.3, -0.58, 0.9, 1.9, 0.9, -0.25); }
      if (spec.hair.style === "bob") {
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 16; i++) { const v = i / 16; pts.push(new THREE.Vector2(0.52 + 0.06 * Math.sin(v * Math.PI), -0.15 + v * 1.0)); }
        const c = withOutline(new THREE.Mesh(new THREE.LatheGeometry(pts, 40, Math.PI * 0.3, Math.PI * 1.4), hairSolid), OUTLINE_W * 0.8);
        c.position.y = -0.12; this.head.add(c);
      }
      if (spec.hair.style === "spiky") for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.3, cone = add(new THREE.ConeGeometry(0.09, 0.26, 10), Math.sin(a) * 0.25, 0.86 - Math.abs(a) * 0.08, 0.05 + Math.cos(a) * 0.05 - 0.15);
        cone.rotation.z = -a * 0.7; cone.rotation.x = -0.3;
      }
    }
    if (spec.hat) {
      const hm = new THREE.MeshStandardMaterial({ color: spec.hat.color, roughness: 0.6, emissive: new THREE.Color(spec.hat.color), emissiveIntensity: CHAR_LIFT });
      const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, sx = 1, sy = 1, sz = 1, ink = true) => {
        const m = ink ? withOutline(new THREE.Mesh(g, hm), OUTLINE_W * 0.7) : new THREE.Mesh(g, hm); m.position.set(x, y, z); m.rotation.x = rx; m.scale.set(sx, sy, sz); m.castShadow = true; this.head.add(m); return m;
      };
      const crown = (r: number, y: number) => new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, y, 0);
      switch (spec.hat.kind) {
        case "cap": put(crown(0.54, 0), 0, 0.6, -0.02, -0.12, 1, 0.62, 1); put(new THREE.CylinderGeometry(0.34, 0.34, 0.035, 24, 1, false, -Math.PI / 2, Math.PI), 0, 0.64, 0.36, 0.22, 1.05, 1, 1.35); break;
        case "hardhat": put(crown(0.56, 0), 0, 0.56, 0, -0.05, 1, 0.75, 1); put(new THREE.CylinderGeometry(0.64, 0.64, 0.03, 32), 0, 0.57, 0.04); break;
        case "straw": put(new THREE.CylinderGeometry(0.4, 0.5, 0.28, 24), 0, 0.82, -0.02, -0.08); put(new THREE.CylinderGeometry(0.8, 0.8, 0.03, 36), 0, 0.7, 0, -0.08); break;
        case "scarf": put(crown(0.6, 0), 0, 0.4, -0.02, -0.1, 1, 0.98, 1.04); hm.side = THREE.DoubleSide; put(new THREE.CylinderGeometry(0.5, 0.56, 0.5, 24, 1, true, Math.PI * 0.55, Math.PI * 0.9), 0, 0.22, -0.04, 0, 1, 1, 1, false); break;
        case "headband": put(new THREE.TorusGeometry(0.5, 0.035, 8, 40), 0, 0.62, 0, Math.PI / 2 - 0.15); break;
        case "flower": for (let i = 0; i < 5; i++) put(new THREE.SphereGeometry(0.05, 10, 8), 0.4 + 0.06 * Math.cos(i * 1.26), 0.62 + 0.06 * Math.sin(i * 1.26), 0.15);
          put(new THREE.SphereGeometry(0.04, 10, 8), 0.4, 0.62, 0.17).material = new THREE.MeshStandardMaterial({ color: "#ffd36a" }); break;
      }
    }
    if (spec.towel) {                                      // bimpo draped over the right shoulder
      const tm = new THREE.MeshStandardMaterial({ color: spec.towel, roughness: 0.9, emissive: new THREE.Color(spec.towel), emissiveIntensity: CHAR_LIFT });
      // a flat strip that follows the body: down the chest, over the shoulder, down the back
      const k = this.kidK, tb = this.torsoBot(), th = (L.torsoTop - L.torsoBot) * k, rr = L.torsoR * (spec.build ?? 1), x = -rr * 0.55;
      const zf = rr * 0.86 + 0.03 + (spec.belly ?? 0) * 0.05;
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, tb + th * 0.45, zf), new THREE.Vector3(x, tb + th * 0.82, zf * 0.92), new THREE.Vector3(x * 0.95, tb + th * 1.0, zf * 0.45),
        new THREE.Vector3(x * 0.95, tb + th * 1.04, 0), new THREE.Vector3(x * 0.95, tb + th * 1.0, -zf * 0.45), new THREE.Vector3(x, tb + th * 0.82, -zf * 0.92), new THREE.Vector3(x, tb + th * 0.5, -zf)]);
      const N = 24, wd = 0.11, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, c = path.getPoint(u);
        for (const sgn of [-1, 1]) pos.push(c.x + sgn * wd, c.y, c.z);
        if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      tm.side = THREE.DoubleSide;
      const tw = new THREE.Mesh(g, tm); tw.name = "towel"; this.body.add(tw);
      // ink edges: thin dark tubes along both long sides and the hem ends
      const inkM = new THREE.MeshBasicMaterial({ color: INK });
      for (const sgn of [-1, 1]) {
        const side = new THREE.CatmullRomCurve3(path.getPoints(N).map((p) => new THREE.Vector3(p.x + sgn * wd, p.y, p.z)));
        this.body.add(new THREE.Mesh(new THREE.TubeGeometry(side, N, 0.009, 5), inkM));
      }
    }
    if (spec.bag) {                                        // sling bag: strap across the chest, pouch at the left hip
      const bm = new THREE.MeshStandardMaterial({ color: spec.bag, roughness: 0.7, emissive: new THREE.Color(spec.bag), emissiveIntensity: CHAR_LIFT });
      const tb = this.torsoBot(), th = (L.torsoTop - L.torsoBot) * this.kidK, r = L.torsoR * (spec.build ?? 1);
      const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-r * 0.75, tb + th * 0.88, 0.05), new THREE.Vector3(0, tb + th * 0.55, r * 0.98 + 0.03 + (spec.belly ?? 0) * 0.08), new THREE.Vector3(r * 0.9, tb + th * 0.25, 0.12)]), 16, 0.022, 6), bm);
      const pouch = withOutline(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.08), bm), OUTLINE_W * 0.6);
      pouch.position.set(r * 0.95, tb + th * 0.2, 0.12); pouch.rotation.y = 0.6;
      this.body.add(strap, pouch);
    }
    if (spec.cane) {
      this.cane = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 8).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: "#7a4a2a", roughness: 0.6 })), OUTLINE_W * 0.5);
      this.body.add(this.cane);
    }
    if (spec.earrings) for (const s of [-1, 1]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 8, 20), new THREE.MeshStandardMaterial({ color: "#e0b23a", roughness: 0.3, metalness: 0.6 }));
      ring.position.set(s * 0.46, 0.2, 0); ring.rotation.y = Math.PI / 2; this.head.add(ring);
    }

    // limbs (geometry rebuilt in update)
    for (let i = 0; i < 2; i++) {
      const arm = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.limb);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(L.handR, 16, 12), this.mats.limb);
      hand.scale.set(1, 1.15, 0.9);
      this.body.add(arm, hand);
      this.arms.push({ mesh: arm, hand });
      const leg = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.limb);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.07, 16, 10), this.mats.limb);
      foot.scale.set(1, 0.55, 1.7);
      this.body.add(leg, foot);
      this.legs.push({ mesh: leg, foot });
    }

    // fx
    const spark = sparkleTexture();
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, depthWrite: false, transparent: true }));
      s.visible = false; this.head.add(s); this.fxSparkles.push(s);
    }
    this.fxSweat = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshStandardMaterial({ color: "#8fd4f2", roughness: 0.2 })), 0.01);
    this.fxSweat.scale.set(0.8, 1.2, 0.5); this.fxSweat.visible = false; this.head.add(this.fxSweat);

    this.root.traverse((o) => { if ((o as THREE.Mesh).isMesh && !o.name.endsWith("_outline")) { o.castShadow = true; o.receiveShadow = true; } });
    this.update({ t: 0 });
  }

  private torsoBot() { return (this.spec.kid ? L.torsoBot * 0.8 : L.torsoBot) + this.lift; }
  private headBot() { return this.torsoBot() + (L.headBot - L.torsoBot) * this.kidK; }

  /** Move every mesh onto one render layer (NOINK from ink.ts), so the world ink pass does not outline the
   *  characters again (they have their own outline). The ink pass enables NOINK on the camera, so they are still
   *  drawn and still cast shadows (three's shadow pass uses the viewing camera's layers). */
  setLayer(layer: number) { this.root.traverse((o) => { o.layers.set(layer); }); }

  /** World position of a hand (for props): side 0 = character's right, 1 = left. */
  handWorld(side: 0 | 1, out = new THREE.Vector3()) { return this.arms[side].hand.getWorldPosition(out); }

  private setFace(k: FaceKey) {
    const key = `${k.expr}|${k.mouth}|${k.blink ? 1 : 0}`;
    if (key === this.faceKey) return;
    this.faceKey = key;
    const ctx = this.faceTex.ctx;
    const cached = this.faceCache.get(key);
    if (cached) ctx.putImageData(cached, 0, 0);
    else { drawFace(ctx, this.spec, k); this.faceCache.set(key, ctx.getImageData(0, 0, HEAD_TW, HEAD_TH)); }
    this.faceTex.tex.needsUpdate = true;
  }

  update(st: CharState) {
    const t = st.t, seed = st.seed ?? hash(this.spec.name.length + this.spec.height);
    const expr = st.expr ?? "neutral";
    const walking = st.walk !== undefined && st.walk !== null;
    const ph = walking ? (st.walk as number) : 0;
    const k = this.kidK;

    // --- facing, bob, lean, idle sway ---
    this.root.rotation.y = st.yaw ?? 0;
    const idle = Math.sin(t * 2.1 + seed * 6) * 0.012;
    const bob = walking ? 0.035 * Math.abs(Math.sin(ph * 2 * Math.PI)) : idle;
    this.body.position.y = bob * this.hh;
    this.body.rotation.x = (walking ? 0.12 : 0.01 * Math.sin(t * 1.3 + seed)) + (this.spec.age === "senior" ? 0.07 : 0);
    this.body.rotation.z = walking ? 0.03 * Math.sin(ph * 2 * Math.PI) : 0.012 * Math.sin(t * 1.7 + seed * 3);

    // --- head ---
    const talkBob = st.talking ? 0.04 * Math.sin(t * 9.5 + seed * 5) : 0;
    const laugh = st.laugh ?? (expr === "laugh" ? 0.6 + 0.4 * Math.sin(t * 7) : 0);
    this.head.rotation.set(-0.22 * laugh + talkBob * 0.6, st.headYaw ?? 0, (st.headTilt ?? 0) + talkBob);

    // --- face ---
    const blink = this.blinkAt(t, seed);
    let mouth: Mouth = st.mouth ?? restMouth(expr);
    if (!st.mouth && st.talking) mouth = talkMouth(expr, t, seed);
    this.setFace({ expr, mouth, blink });

    // --- arms ---
    const g = st.gesture ?? "rest";
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;                       // 0 = character's right (screen left when facing camera)
      const sh = new THREE.Vector3(side * L.shoulderX * (this.spec.build ?? 1), this.torsoBot() + (L.shoulderY - L.torsoBot) * k, 0);
      const [hand, elbow] = armPose(g, side, t, walking ? ph : null, this.torsoBot(), k);
      this.arms[s].mesh.geometry.dispose();
      this.arms[s].mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([sh, elbow, hand]), 20, L.armR, 8, false);
      this.arms[s].hand.position.copy(hand);
      if (s === 1 && this.cane) {                         // cane from the left hand to the ground
        const foot = new THREE.Vector3(hand.x + 0.08, L.footY, hand.z + 0.12);
        this.cane.position.copy(hand); this.cane.scale.set(1, hand.distanceTo(foot), 1);
        this.cane.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), foot.clone().sub(hand).normalize());
      }
    }
    // --- legs ---
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      const p = ph + (s === 0 ? 0 : 0.5);
      const swing = walking ? Math.cos(p * 2 * Math.PI) : 0;          // + = foot forward
      const lift = walking ? Math.max(0, Math.sin(p * 2 * Math.PI)) : 0;
      const stride = 0.22 * k;
      const hip = new THREE.Vector3(side * L.hipX, L.hipY * (this.spec.kid ? 0.8 : 1) + this.lift, 0);
      const ankle = new THREE.Vector3(side * L.hipX * 1.05, L.ankleY + 0.16 * lift, stride * swing);
      const knee = hip.clone().lerp(ankle, 0.5).add(new THREE.Vector3(side * 0.015, 0, 0.05 + 0.14 * lift));
      this.legs[s].mesh.geometry.dispose();
      this.legs[s].mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([hip, knee, ankle]), 16, L.legR, 8, false);
      this.legs[s].foot.position.set(ankle.x, ankle.y - 0.02 + 0.012, ankle.z + 0.06);
      this.legs[s].foot.rotation.x = walking ? -0.35 * lift : 0;
    }
    // walking body leans forward from the feet: compensate so the feet stay on the ground
    if (walking) this.body.position.z = -0.03 * this.hh;

    // --- fx ---
    const sp = st.sparkle ?? (expr === "excited" ? 1 : 0);
    this.fxSparkles.forEach((s, i) => {
      const a = (i / this.fxSparkles.length) * Math.PI * 1.6 + 0.4 + seed;
      const life = sp > 0 ? popScale(((t * 1.3 + i * 0.37) % 1.4) / 0.25) : 0;
      s.visible = life > 0.01;
      s.position.set(Math.cos(a) * 0.72, 0.45 + Math.sin(a) * 0.55, 0.15);
      s.scale.setScalar(0.16 * life * sp * (0.7 + 0.5 * hash(i + 3)));
    });
    const sw = st.sweat ?? (expr === "worried" ? 1 : 0);
    this.fxSweat.visible = sw > 0;
    if (sw > 0) { const d = (t * 0.6) % 1; this.fxSweat.position.set(0.36, 0.62 - 0.25 * d, 0.3); }
  }

  /** blinks of 3 frames every 1.5-3 s (deterministic per character) */
  blinkAt(t: number, seed: number) {
    let at = 0.6 + hash(seed * 13) * 1.5, i = 0;
    while (at < t - 0.1 && i < 10000) { at += 1.5 + 1.5 * hash(seed * 7 + i++); }
    return t >= at && t < at + 0.1;
  }
}

function restMouth(e: Expr): Mouth {
  switch (e) {
    case "happy": return "smile"; case "excited": return "laughOpen"; case "laugh": return "laughOpen";
    case "surprised": return "o"; case "smug": return "smirk"; case "annoyed": return "flat"; case "sad": return "frown";
    case "worried": return "flat"; case "sleepy": return "closed"; default: return "smile";
  }
}
/** a new mouth shape every 2-3 frames while talking (10-15 shapes/s), biased by the expression */
function talkMouth(e: Expr, t: number, seed: number): Mouth {
  const slot = Math.floor(t * 12);                         // 12 shapes/s = every 2.5 frames at 30 fps
  const r = hash(slot * 1.7 + seed * 31);
  const open: Mouth[] = e === "excited" || e === "laugh" ? ["laughOpen", "grin", "a", "laughOpen"] : e === "smug" ? ["smirk", "e", "a", "smirk"] : e === "annoyed" ? ["e", "flat", "a", "o"] : ["a", "o", "e", "a", "closed", "smile"];
  return open[Math.floor(r * open.length)];
}
function popScale(u: number) { if (u <= 0) return 0; if (u < 0.5) return 2.4 * u; if (u < 1) return 1.2 - 0.4 * (u - 0.5); if (u < 4) return 1; if (u < 4.6) return 1 - (u - 4) / 0.6; return 0; }

/** hand + elbow positions (HH, body space) for a gesture */
function armPose(g: Gesture, side: number, t: number, walkPh: number | null, torsoBot: number, k: number): [THREE.Vector3, THREE.Vector3] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, torsoBot + (y - 0.52) * k, z);
  const right = side < 0;                                       // gestures with one arm use the right arm
  let hand: THREE.Vector3, elbow: THREE.Vector3;
  switch (g) {
    case "armUp": case "wave":
      if (right) { const w = g === "wave" ? 0.08 * Math.sin(t * 12) : 0.015 * Math.sin(t * 20); hand = V(side * 0.42 + w, 2.15, 0.08); elbow = V(side * 0.62, 1.6, 0.05); break; }
      hand = V(side * 0.42, 0.85, 0.08); elbow = V(side * 0.52, 1.05, 0.04); break;
    case "hips": hand = V(side * 0.4, 0.85, 0.1); elbow = V(side * 0.72, 1.05, -0.02); break;
    case "armsOut": hand = V(side * 0.95, 1.3 + 0.03 * Math.sin(t * 4), 0.2); elbow = V(side * 0.68, 1.12, 0.12); break;
    case "shrug": hand = V(side * 0.7, 1.25, 0.25); elbow = V(side * 0.62, 0.95, 0.1); break;
    case "point": if (right) { hand = V(side * 0.32, 1.3, 0.75); elbow = V(side * 0.48, 1.15, 0.35); break; }
      hand = V(side * 0.42, 0.85, 0.08); elbow = V(side * 0.52, 1.05, 0.04); break;
    case "chest": if (right) { hand = V(side * 0.05, 1.12, 0.45); elbow = V(side * 0.45, 1.0, 0.3); break; }
      hand = V(side * 0.42, 0.85, 0.08); elbow = V(side * 0.52, 1.05, 0.04); break;
    case "hold": hand = V(side * 0.14, 1.02, 0.5); elbow = V(side * 0.48, 1.0, 0.3); break;
    default: {
      const sw = walkPh !== null ? 0.12 * Math.cos((walkPh + (side < 0 ? 0.5 : 0)) * 2 * Math.PI) : 0.01 * Math.sin(t * 2 + side);
      hand = V(side * 0.43, 0.8, 0.07 + sw); elbow = V(side * 0.49, 1.02, 0.03 + sw * 0.5);
    }
  }
  return [hand, elbow];
}

function sparkleTexture() {
  const { ctx, tex } = canvasTex(128, 128);
  ctx.translate(64, 64);
  ctx.beginPath();
  for (let i = 0; i < 8; i++) { const r = i % 2 ? 14 : 56, a = (i / 8) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fillStyle = "#fff6c8"; ctx.fill(); ctx.lineWidth = 8; ctx.strokeStyle = INK; ctx.stroke();
  return tex;
}

// ---------------- our own cast (examples; never the reference's characters) ----------------
export const PRESETS: Record<string, CharSpec> = {
  boyet: {
    name: "Tito Boyet", height: 1.62, skin: "#dea977", stubble: true, build: 1.05,
    hair: { style: "scallop", color: "#1d1a1f" },
    outfit: { top: "polo", color: "#e7c44a", pattern: "hstripes", accent: "#c79a2a", pants: "#5a6a7a", belt: true, collarBow: undefined, necklace: false },
  },
  nora: {
    name: "Tita Nora", height: 1.55, skin: "#e2ae7c", blush: true, earrings: true,
    hair: { style: "bun", color: "#1d1a1f" },
    outfit: { top: "apron", color: "#5fb08a", pattern: "dots", accent: "#ffffff", apron: "#fff4e4", pants: "#3a5a8a", belt: false },
  },
  cora: {
    name: "Aling Cora", height: 1.5, skin: "#c98f62", glasses: true,
    hair: { style: "long", color: "#3a3438", streak: "#9a949c" },
    outfit: { top: "blouse", color: "#7a5ab8", pattern: "floral", accent: "#f2a0c0", belt: false, pants: "#3a3a4a" },
  },
  tambay: {
    name: "Tambay Jun", height: 1.64, skin: "#b9814f", stubble: false,
    hair: { style: "crew", color: "#1d1a1f" },
    outfit: { top: "jersey", color: "#2f7fd0", accent: "#ffffff", number: "23", pants: "#2a2a30" },
  },
  bunso: {
    name: "Bunso", kid: true, height: 1.0, skin: "#e2ae7c", blush: true,
    hair: { style: "pigtails", color: "#1d1a1f" },
    outfit: { top: "tee", color: "#ff8a5a", pattern: "vstripes", accent: "#ffd36a", pants: "#3a5a8a" },
  },
};
