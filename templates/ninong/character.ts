// 3D toon characters for the Ninong look (references/NINONG_STYLE_BIBLE.md sections 2, 2b and 5b).
// Built to match the reference's exact visual craft: wide bean/egg head (w/h ~1.14), pear-bell capsule torso with
// crisp hand-inked clothing details and the signature vertical cartoon gloss highlight, matte stylized 3D hair with
// painted curved comic shine streaks (never plastic CG Phong blobs), swappable high-res 2D expressive faces, smooth
// curved tube limbs, articulated gesture mittens, sleek tapered flat cartoon feet, soft ground contact shadow, and a
// bold uniform dark brown-black inverted-hull outline (#251b1e).
//
// Wardrobe is 100% story-driven: 18 everyday & special Filipino clothing types (polo, tee, dress, apron, jersey,
// blouse, sando, barong, hoodie, uniform, jacket, vest, duster, school, scrubs, filipiniana, beach, raincoat) so
// characters dress for the specific story, setting, weather, and occasion rather than repeating reference outfits.
//
// Units: everything is measured in head-heights (HH) and scaled by spec.height (metres, whole body).
// Adults are ~2.45 HH tall, kids ~2.05 HH. The character stands on y = 0, facing +z, at its group's position.
//
// Use: const c = new Character(spec); scene.add(c.root);
//      each frame: c.update({ t, yaw, walk, talking, expr, gesture, ... });
// Characters carry their own bold outline: put c.root on the NOINK layer (ink.ts) with setLayer().
import * as THREE from "three";

// ---------------- spec ----------------
export type HairStyle =
  | "scallop" | "long" | "bun" | "pigtails" | "crew" | "bald"
  | "ponytail" | "curly" | "spiky" | "bob" | "balding" | "sidepart" | "ahoge";
export type Pattern = "plain" | "hstripes" | "vstripes" | "plaid" | "dots" | "floral";
export type Top =
  | "polo" | "tee" | "dress" | "apron" | "jersey" | "blouse"
  | "sando" | "barong" | "hoodie" | "uniform" | "jacket" | "vest"
  | "duster" | "school" | "scrubs" | "filipiniana" | "beach" | "raincoat";
export type Age = "kid" | "teen" | "adult" | "senior";
export type Hat = "cap" | "straw" | "hardhat" | "scarf" | "flower" | "headband" | "sunhat" | "bonnet";
export type CharSpec = {
  name: string;
  kid?: boolean;                   // same as age "kid"
  age?: Age;                       // teen: slightly longer legs; senior: gentle stoop & curl bun option
  height: number;                  // metres, whole body
  skin: string;
  hair: { style: HairStyle; color: string; streak?: string };
  outfit: {
    top: Top; color: string; pattern?: Pattern; accent?: string;   // accent: stripes / pattern / trim / inner shirt colour
    collarBow?: string;            // colour of a bow/ribbon at the collar
    necktie?: string;              // necktie colour (school / office / formal)
    belt?: boolean; pants?: string; apron?: string; number?: string; necklace?: boolean;
    patch?: string;                // short word on a uniform / jersey chest patch ("TANOD", "BHW"); never a real brand
    skirt?: boolean;               // pants colour becomes a flared skirt
    pleats?: boolean;              // vertical crisp skirt pleats
    lanyard?: string;              // ID lace colour
    pocketPen?: boolean;           // pen tucked in breast pocket
    stethoscope?: boolean;         // doctor / nurse stethoscope around neck
    sash?: string;                 // graduation / fiesta / pageant sash colour
  };
  stubble?: boolean; chinStubble?: boolean; blush?: boolean; glasses?: boolean; earrings?: boolean;
  mustache?: boolean; beard?: boolean; mole?: boolean; wrinkles?: boolean; lashes?: boolean; bigEyes?: boolean;
  hat?: { kind: Hat; color: string };
  towel?: string;                  // a bimpo over the right shoulder (colour)
  bag?: string;                    // sling bag across the body (colour)
  cane?: boolean;                  // walking stick in the left hand
  build?: number;                  // torso width multiplier (1 = normal, 1.15 = stocky, 0.88 = payat)
  belly?: number;                  // 0..1 tummy bulge
};

export type Expr = "neutral" | "happy" | "excited" | "surprised" | "smug" | "annoyed" | "sad" | "worried" | "sleepy" | "laugh";
export type Mouth = "closed" | "smile" | "flat" | "a" | "o" | "e" | "grin" | "laughOpen" | "smirk" | "frown" | "grit";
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

// ---------------- palette / constants (measured from references/ninong/img/*.jpg) ----------------
const INK = "#251b1e";             // bold dark brown-black ink outline (measured from main1/main3/sup2)
const LIMB = "#271d20";            // near-black brown stick limbs & feet
const MOUTH_DARK = "#3c141c";
const TONGUE = "#f07284";
export const CHAR_LIFT = 0.42;     // base shadow-floor lift for custom toon shading (characters stay bright & clean)
const OUTLINE_W = 0.044;           // bold uniform inverted-hull thickness in HH (~18 px on a 420 px wide head)

// Body layout in HH (adult); wide friendly bean head (w ~1.14, h ~0.98) + pear-bell capsule torso + slim stick legs
const L = {
  footY: 0, ankleY: 0.045, hipY: 0.62, torsoBot: 0.50, torsoTop: 1.54, headBot: 1.40, headH: 0.98, headW: 1.14,
  shoulderY: 1.24, shoulderX: 0.30, hipX: 0.145, torsoR: 0.43, legR: 0.031, armR: 0.030, handR: 0.064,
};

// ---------------- helpers ----------------
const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
const smooth = (x: number) => { const u = clamp01(x); return u * u * (3 - 2 * u); };
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
const shadeHex = (hex: string, k: number) => "#" + new THREE.Color(hex).multiplyScalar(k).getHexString();
const mixHex = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString();

/** wide friendly bean/egg profile for the head: points bottom (chin) -> top, slightly fuller cheeks, soft jaw */
function eggProfile(w: number, h: number, n = 48, chin = 0.92) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const th = (i / n) * Math.PI;                    // 0 = bottom, pi = top
    const y = h / 2 - (Math.cos(th) * h) / 2;
    const k = chin + (1 - chin) * Math.min(1, (1 - Math.cos(th)) / 1.15);
    // slight squircle cheek fullness matching reference bean heads
    const s = Math.sin(th);
    const fullness = 1 + 0.045 * Math.pow(s, 2.2);
    pts.push(new THREE.Vector2(Math.max(1e-4, (s * w) / 2 * k * fullness), y));
  }
  return pts;
}

/** pear-bell capsule profile for the torso, bottom -> top: narrower shoulders, wider curved hip bottom */
function torsoProfile(r: number, h: number, flare = 0, n = 44) {
  const pts: THREE.Vector2[] = [];
  for (let i = 0; i <= n; i++) {
    const v = i / n;                                  // 0 bottom .. 1 top
    const y = v * h;
    const e = 2 * v - 1;
    let rr = r * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(e), 3.4)), 1 / 3.4);
    rr *= 1.09 - 0.24 * v;                            // distinct pear taper: slimmer shoulders, fuller rounded hips
    if (flare > 0) rr *= 1 + flare * Math.pow(1 - smooth(v / 0.58), 1.45) * (v > 0.035 ? 1 : v / 0.035);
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

/** Stylized matte cartoon material for characters: ZERO ugly CG plastic specular blobs, soft half-Lambert wrap
 *  keeping skin/hair/clothes vibrant and faithful to their painted albedo under noon, golden, interior, and night. */
function charToonMat(opts: THREE.MeshLambertMaterialParameters & { shadeFloor?: number } = {}) {
  const { shadeFloor = 0.68, ...params } = opts;
  const m = new THREE.MeshLambertMaterial(params);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uShadeFloor = { value: shadeFloor };
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uShadeFloor;")
      .replace(
        "#include <lights_fragment_end>",
        `#include <lights_fragment_end>
        {
          // Compress raw lighting into a clean stylized cartoon range so characters stay luminous, never muddy or blown out.
          vec3 rawL = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse;
          vec3 alb = max(diffuseColor.rgb, vec3(0.001));
          vec3 litRatio = rawL / alb;
          // Preserve scene color tint (warm golden / cool night / practical bulbs) while lifting deep shadows cleanly
          float lum = dot(litRatio, vec3(0.2126, 0.7152, 0.0722));
          float targetLum = mix(uShadeFloor, 1.08, smoothstep(0.10, 1.45, lum));
          vec3 tint = lum > 0.01 ? mix(vec3(1.0), litRatio / lum, 0.58) : vec3(1.0);
          reflectedLight.directDiffuse = diffuseColor.rgb * tint * targetLum;
          reflectedLight.indirectDiffuse = vec3(0.0);
        }`
      );
  };
  m.customProgramCacheKey = () => "ninongCharToon_" + shadeFloor.toFixed(2);
  return m;
}

/** Outline material: inverted hull, normals pushed out by `w` (object units), back faces only.
 *  If the base mesh uses an alphaTest texture (like the hair shell), pass map + alphaTest so the outline
 *  NEVER appears over the transparent face opening! */
function outlineMaterial(w: number, alphaCut?: { map: THREE.Texture | null; alphaTest: number }) {
  const m = new THREE.MeshBasicMaterial({
    color: INK,
    side: THREE.BackSide,
    ...(alphaCut?.map ? { map: alphaCut.map, alphaTest: alphaCut.alphaTest } : {}),
  });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uW = { value: w };
    sh.vertexShader = "uniform float uW;\n" + sh.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = position + normalize(normal) * uW;");
    if (alphaCut?.map) {
      // Keep alpha cutout from map while forcing solid dark ink color
      sh.fragmentShader = sh.fragmentShader.replace("#include <map_fragment>",
        "#ifdef USE_MAP\n  vec4 sampledDiffuseColor = texture2D( map, vMapUv );\n  diffuseColor.a *= sampledDiffuseColor.a;\n#endif");
    }
  };
  m.customProgramCacheKey = () => "ninongOutline_" + w.toFixed(4) + (alphaCut?.map ? "_cut" : "");
  return m;
}

function withOutline(mesh: THREE.Mesh, w: number) {
  const mat = mesh.material as THREE.MeshLambertMaterial;
  const alphaCut = mat && mat.alphaTest > 0 && mat.map ? { map: mat.map, alphaTest: mat.alphaTest } : undefined;
  const hull = new THREE.Mesh(mesh.geometry, outlineMaterial(w, alphaCut));
  hull.castShadow = false;
  hull.receiveShadow = false;
  hull.name = mesh.name + "_outline";
  mesh.add(hull);
  return mesh;
}

/** Tapered sleek flat cartoon foot geometry (reference L-foot wedge pointing +z) */
function cartoonFootGeo() {
  const s = new THREE.Shape();
  s.moveTo(-0.042, -0.045);
  s.lineTo(0.042, -0.045);
  s.quadraticCurveTo(0.056, 0.055, 0.032, 0.145);
  s.quadraticCurveTo(0.0, 0.165, -0.032, 0.145);
  s.quadraticCurveTo(-0.056, 0.055, -0.042, -0.045);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.034, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 });
  g.rotateX(Math.PI / 2);
  g.translate(0, 0.038, 0.015);
  return g;
}
const FOOT_GEO = cartoonFootGeo();

/** Soft elliptical ground contact shadow under every character's feet (matches sup4/sup6/main3) */
let CONTACT_TEX: THREE.CanvasTexture | null = null;
function contactShadowTex() {
  if (CONTACT_TEX) return CONTACT_TEX;
  const { ctx, tex } = canvasTex(128, 128);
  const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
  g.addColorStop(0, "rgba(45,30,20,0.32)");
  g.addColorStop(0.65, "rgba(45,30,20,0.16)");
  g.addColorStop(1, "rgba(45,30,20,0)");
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  CONTACT_TEX = tex;
  return tex;
}

// ---------------- face painting ----------------
const HEAD_TW = 2048, HEAD_TH = 1024;
function faceXY(x: number, f: number, w = L.headW, h = L.headH) {
  const th = Math.acos(1 - 2 * clamp01(f));
  const r = Math.max(0.05, Math.sin(th) * w / 2);
  const ang = Math.asin(Math.max(-0.98, Math.min(0.98, x / r)));
  return {
    x: (0.5 + ang / (2 * Math.PI)) * HEAD_TW,
    y: (1 - th / Math.PI) * HEAD_TH,
    sx: HEAD_TW / (2 * Math.PI * r),
    sy: HEAD_TH / (Math.PI * (h / 2) * Math.max(0.2, Math.sin(th))),
  };
}

type FaceKey = { expr: Expr; mouth: Mouth; blink: boolean };

function drawFace(ctx: CanvasRenderingContext2D, spec: CharSpec, k: FaceKey) {
  const W = HEAD_TW, H = HEAD_TH;
  // warm skin with soft painted bottom-jaw shadow gradient (matches main1/main3/sup2/sup8)
  const skin = new THREE.Color(spec.skin);
  const hi = skin.clone().lerp(new THREE.Color("#fff5e6"), 0.08);
  const dark = skin.clone().multiplyScalar(0.84);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#" + hi.getHexString());
  g.addColorStop(0.58, "#" + skin.getHexString());
  g.addColorStop(0.86, "#" + skin.clone().multiplyScalar(0.91).getHexString());
  g.addColorStop(1, "#" + dark.getHexString());
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

  const at = (x: number, f: number, fn: (c: CanvasRenderingContext2D) => void) => {
    const p = faceXY(x, f);
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(p.sx, p.sy); fn(ctx); ctx.restore();
  };
  const stroke = (c: CanvasRenderingContext2D, lw: number, col = INK) => {
    c.lineWidth = lw; c.strokeStyle = col; c.lineCap = "round"; c.lineJoin = "round"; c.stroke();
  };
  const fill = (c: CanvasRenderingContext2D, col: string) => { c.fillStyle = col; c.fill(); };

  const EX = 0.165, EY = 0.56, MY = 0.34;
  const e = k.expr;

  // temple stubble dots in front of the ears (matches main1/main3/sup6: neat 2x3 cluster on each side)
  if (spec.stubble) for (const s of [-1, 1]) {
    for (let r = 0; r < 3; r++) for (let col = 0; col < 2; col++) {
      at(s * (0.43 + 0.036 * col - 0.008 * r), 0.44 + 0.055 * r, (c) => {
        c.beginPath(); c.arc(0, 0, 0.013, 0, 7); fill(c, "#3d2c26");
      });
    }
  }
  // optional chin stubble dots (like sup5)
  if (spec.chinStubble) {
    const pts: [number, number][] = [[-0.14, 0.25], [-0.08, 0.20], [-0.03, 0.18], [0.04, 0.18], [0.09, 0.20], [0.15, 0.25], [-0.11, 0.28], [0.11, 0.28], [0, 0.22]];
    for (const [px, py] of pts) at(px, py, (c) => { c.beginPath(); c.arc(0, 0, 0.013, 0, 7); fill(c, "#564036"); });
  }

  // soft feathered radial pink cheek blush (matches sup2/sup7/sup8/env3)
  if (spec.blush || e === "excited" || e === "laugh") {
    for (const s of [-1, 1]) at(s * 0.27, 0.43, (c) => {
      c.save();
      c.scale(1.5, 0.85);
      const rg = c.createRadialGradient(0, 0, 0.005, 0, 0, 0.068);
      rg.addColorStop(0, "rgba(244,126,144,0.58)");
      rg.addColorStop(0.6, "rgba(244,126,144,0.34)");
      rg.addColorStop(1, "rgba(244,126,144,0)");
      c.fillStyle = rg;
      c.beginPath(); c.arc(0, 0, 0.072, 0, 7); c.fill();
      c.restore();
    });
  }

  // ---- eyes ----
  for (const s of [-1, 1]) {
    const eyeX = e === "surprised" ? s * 0.152 : s * EX;
    at(eyeX, EY, (c) => {
      if (k.blink && e !== "happy" && e !== "laugh") {
        c.beginPath(); c.moveTo(-0.062, -0.005); c.quadraticCurveTo(0, 0.036, 0.062, -0.005); stroke(c, 0.022);
        return;
      }
      switch (e) {
        case "happy": case "laugh":        // crisp bold ^ ^ arcs (main1, sup4)
          c.beginPath(); c.moveTo(-0.068, 0.018); c.quadraticCurveTo(0, -0.064, 0.068, 0.018); stroke(c, 0.024); break;
        case "excited": {                  // big glossy sparkling anime-toon eyes (sup2)
          c.beginPath(); c.ellipse(0, 0, 0.095, 0.106, 0, 0, 7); fill(c, "#1e1619");
          c.beginPath(); c.arc(-0.028, -0.032, 0.032, 0, 7); fill(c, "#ffffff");
          c.beginPath(); c.arc(0.028, 0.032, 0.014, 0, 7); fill(c, "#ffffff");
          if (spec.lashes) {
            c.beginPath(); c.moveTo(s * 0.088, -0.035); c.lineTo(s * 0.145, -0.068);
            c.moveTo(s * 0.094, -0.004); c.lineTo(s * 0.152, -0.014); stroke(c, 0.016);
          }
          break;
        }
        case "surprised":                  // big white circles nearly touching in the middle (main4, sup1, sup4)
          c.beginPath(); c.arc(0, 0, 0.130, 0, 7); fill(c, "#ffffff"); stroke(c, 0.022);
          c.beginPath(); c.arc(0, 0.004, 0.036, 0, 7); fill(c, "#1a1215"); break;
        case "smug": case "sleepy":        // sharp straight top half-lid cutting dark lower oval (sup5, env3)
          c.beginPath(); c.ellipse(0, 0.002, 0.060, 0.056, 0, 0, Math.PI); fill(c, "#1c1518");
          c.beginPath(); c.moveTo(-0.075, 0.002); c.lineTo(0.075, -0.004); stroke(c, 0.022); break;
        case "annoyed":                    // flat heavy angled half-lid (sup6)
          c.beginPath(); c.ellipse(0, 0.006, 0.055, 0.052, 0, 0, Math.PI); fill(c, "#1c1518");
          c.beginPath(); c.moveTo(-0.072, s < 0 ? -0.014 : 0.012); c.lineTo(0.072, s < 0 ? 0.012 : -0.014); stroke(c, 0.024); break;
        case "worried": case "sad":
          c.beginPath(); c.ellipse(0, 0.005, 0.044, 0.062, 0, 0, 7); fill(c, "#1c1518"); break;
        default:                           // neutral: bold black vertical ovals (main3) or big white kid eyes (sup7/sup8)
          if (spec.bigEyes) {
            c.beginPath(); c.arc(0, 0, 0.102, 0, 7); fill(c, "#ffffff"); stroke(c, 0.020);
            c.beginPath(); c.arc(-0.006, 0.006, 0.038, 0, 7); fill(c, "#1a1215");
            c.beginPath(); c.arc(-0.022, -0.014, 0.013, 0, 7); fill(c, "#ffffff");
          } else {
            c.beginPath(); c.ellipse(0, 0, 0.046, 0.068, 0, 0, 7); fill(c, "#1c1518");
          }
          if (spec.lashes) {
            c.beginPath(); c.moveTo(s * 0.068, -0.032); c.lineTo(s * 0.125, -0.062);
            c.moveTo(s * 0.072, -0.004); c.lineTo(s * 0.128, -0.012); stroke(c, 0.015);
          }
      }
    });

    // expressive thick brows (only when expression calls for it, matching reference)
    const brow: Partial<Record<Expr, [number, number]>> = {
      annoyed: [0.32, 0.015], smug: [-0.14, 0.035], worried: [-0.42, 0.035], sad: [-0.36, 0.015],
      surprised: [0, 0.075], excited: [0, 0.075],
    };
    const b = brow[e];
    if (b) at(eyeX, EY + 0.115 + b[1], (c) => {
      c.rotate(s * b[0]); c.beginPath(); c.moveTo(-0.068, 0); c.lineTo(0.068, 0); stroke(c, e === "annoyed" ? 0.034 : 0.026);
    });
  }

  if (spec.wrinkles) {
    for (const s of [-1, 1]) at(s * (EX + 0.14), EY, (c) => {
      for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(0, i * 0.022); c.lineTo(s * 0.038, i * 0.03); stroke(c, 0.008, "rgba(70,45,38,0.55)"); }
    });
    at(0, EY + 0.21, (c) => {
      for (let i = 0; i < 2; i++) { c.beginPath(); c.moveTo(-0.11, i * 0.032); c.quadraticCurveTo(0, i * 0.032 - 0.015, 0.11, i * 0.032); stroke(c, 0.008, "rgba(70,45,38,0.48)"); }
    });
    for (const s of [-1, 1]) at(s * 0.12, MY + 0.04, (c) => {
      c.beginPath(); c.moveTo(0, -0.04); c.quadraticCurveTo(s * 0.022, 0, 0, 0.04); stroke(c, 0.008, "rgba(70,45,38,0.48)");
    });
  }
  if (spec.beard) for (let i = 0; i < 42; i++) {
    const a = -1.2 + (i / 42) * 2.4, rr = 0.34 + 0.04 * hash(i);
    at(Math.sin(a) * rr, 0.24 - Math.cos(a) * 0.1 + 0.05 * hash(i + 9), (c) => {
      c.beginPath(); c.arc(0, 0, 0.014, 0, 7); fill(c, "#3a2a26");
    });
  }
  if (spec.mustache) at(0, MY + 0.082, (c) => {
    c.scale(1.8, 1.55);
    c.beginPath(); c.moveTo(-0.085, 0.02); c.quadraticCurveTo(-0.04, -0.036, 0, -0.006);
    c.quadraticCurveTo(0.04, -0.036, 0.085, 0.02); c.quadraticCurveTo(0.04, 0.0, 0, 0.012);
    c.quadraticCurveTo(-0.04, 0.0, -0.085, 0.02); fill(c, "#23191c");
  });
  if (spec.mole) at(0.19, MY + 0.06, (c) => { c.beginPath(); c.arc(0, 0, 0.016, 0, 7); fill(c, "#3a2420"); });
  if (spec.glasses) {
    for (const s of [-1, 1]) at(s * EX, EY, (c) => {
      c.beginPath(); c.arc(0, 0, 0.105, 0, 7); fill(c, "rgba(255,255,255,0.16)"); stroke(c, 0.016, "#251b1e");
    });
    at(0, EY, (c) => { c.beginPath(); c.moveTo(-0.06, 0); c.lineTo(0.06, 0); stroke(c, 0.016, "#251b1e"); });
  }

  // ---- mouth ----
  at(0, MY, (c) => {
    c.scale(1.25, 1.25);
    switch (k.mouth) {
      case "closed": c.beginPath(); c.moveTo(-0.036, 0); c.lineTo(0.036, 0); stroke(c, 0.017); break;
      case "smile": c.beginPath(); c.moveTo(-0.056, -0.008); c.quadraticCurveTo(0, 0.046, 0.056, -0.008); stroke(c, 0.018); break;
      case "flat": c.beginPath(); c.moveTo(-0.048, 0); c.lineTo(0.048, 0); stroke(c, 0.018); break;
      case "frown": c.beginPath(); c.moveTo(-0.052, 0.018); c.quadraticCurveTo(0, -0.028, 0.052, 0.018); stroke(c, 0.018); break;
      case "smirk": c.beginPath(); c.moveTo(-0.05, 0.006); c.quadraticCurveTo(0.012, 0.016, 0.056, -0.022); stroke(c, 0.018); break;
      case "o":
        c.beginPath(); c.ellipse(0, 0.006, 0.040, 0.046, 0, 0, 7); fill(c, MOUTH_DARK);
        c.save(); c.clip(); c.beginPath(); c.ellipse(0, 0.036, 0.024, 0.018, 0, 0, 7); fill(c, TONGUE); c.restore();
        c.beginPath(); c.ellipse(0, 0.006, 0.040, 0.046, 0, 0, 7); stroke(c, 0.014); break;
      case "e":
        c.beginPath(); c.ellipse(0, 0, 0.058, 0.024, 0, 0, 7); fill(c, MOUTH_DARK); stroke(c, 0.014); break;
      case "grit": {
        c.beginPath(); c.roundRect(-0.068, -0.026, 0.136, 0.062, 0.022); fill(c, "#ffffff"); stroke(c, 0.014);
        c.beginPath(); c.moveTo(-0.066, 0.005); c.lineTo(0.066, 0.005);
        for (const tx of [-0.032, 0, 0.032]) { c.moveTo(tx, -0.025); c.lineTo(tx, 0.035); }
        stroke(c, 0.009); break;
      }
      case "a": case "grin": case "laughOpen": {
        const w = k.mouth === "a" ? 0.058 : k.mouth === "grin" ? 0.088 : 0.102;
        const h = k.mouth === "a" ? 0.062 : k.mouth === "grin" ? 0.072 : 0.098;
        c.beginPath();
        c.moveTo(-w, -0.006); c.quadraticCurveTo(0, -0.014, w, -0.006);
        c.quadraticCurveTo(w * 0.88, h, 0, h); c.quadraticCurveTo(-w * 0.88, h, -w, -0.006); c.closePath();
        fill(c, MOUTH_DARK);
        c.save(); c.clip();
        c.beginPath(); c.ellipse(0, h * 0.90, w * 0.62, h * 0.44, 0, 0, 7); fill(c, TONGUE);
        if (k.mouth !== "a") {
          c.fillStyle = "#ffffff";
          c.fillRect(-w * 0.72, -0.015, w * 1.44, 0.026);
          c.strokeStyle = INK; c.lineWidth = 0.007;
          c.beginPath(); c.moveTo(-w * 0.72, 0.011); c.lineTo(w * 0.72, 0.011); c.stroke();
        }
        c.restore();
        c.beginPath();
        c.moveTo(-w, -0.006); c.quadraticCurveTo(0, -0.014, w, -0.006);
        c.quadraticCurveTo(w * 0.88, h, 0, h); c.quadraticCurveTo(-w * 0.88, h, -w, -0.006); c.closePath();
        stroke(c, 0.015); break;
      }
    }
  });
}

// ---------------- hair (matte 3D sculpted silhouette + crisp painted comic shine streaks) ----------------
const HAIR_TW = 1024, HAIR_TH = 512;

function hairline(style: HairStyle, u: number) {
  const front = Math.cos((u - 0.5) * 2 * Math.PI) * 0.5 + 0.5;        // 1 at the front, 0 at the back
  const base =
    style === "long" || style === "bob" ? 0.74 - 0.56 * (1 - front)
      : style === "crew" || style === "spiky" ? 0.81 - 0.34 * (1 - front)
      : style === "balding" ? 0.96 - 0.60 * (1 - front)
      : style === "curly" ? 0.76 - 0.40 * (1 - front)
      : style === "sidepart" || style === "ahoge" ? 0.74 - 0.44 * (1 - front)
      : 0.78 - 0.42 * (1 - front);
  const scallop =
    style === "scallop" ? 0.024 * Math.abs(Math.sin(u * Math.PI * 10))
      : style === "curly" ? 0.032 * Math.abs(Math.sin(u * Math.PI * 16))
      : 0.005 * Math.abs(Math.sin(u * Math.PI * 12));
  const swoop =
    style === "scallop" || style === "sidepart" || style === "ahoge" || style === "pigtails"
      ? 0.065 * Math.exp(-Math.pow((u - 0.44) / 0.065, 2))
      : style === "long" ? 0.04 * Math.exp(-Math.pow((u - 0.52) / 0.07, 2))
      : 0;
  return clamp01(base + scallop + swoop);
}

function hairTexture(spec: CharSpec) {
  const { ctx, tex } = canvasTex(HAIR_TW, HAIR_TH);
  const col = new THREE.Color(spec.hair.color);
  ctx.clearRect(0, 0, HAIR_TW, HAIR_TH);
  const F0 = 0.28;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  for (let i = 0; i <= 1024; i++) {
    const u = i / 1024;
    const f = hairline(spec.hair.style, u);
    const th = Math.acos(1 - 2 * f), th0 = Math.acos(1 - 2 * F0);
    const v = Math.max(0, (th - th0) / (Math.PI - th0));
    ctx.lineTo(u * HAIR_TW, (1 - v) * HAIR_TH);
  }
  ctx.lineTo(HAIR_TW, 0); ctx.closePath();
  ctx.fillStyle = "#" + col.getHexString(); ctx.fill();
  if (spec.hair.style === "balding") ctx.clearRect(0, 0, HAIR_TW, HAIR_TH * 0.56);

  // crisp painted comic curved highlight streaks along the crown (signature look of main1/main3/sup2/sup5/sup7/sup8!)
  ctx.save(); ctx.clip();
  const isGrey = col.r + col.g + col.b > 1.2;
  if (spec.hair.style === "curly" && isGrey) {
    // lola puffy curls rim highlight (matches sup1.jpg)
    ctx.strokeStyle = "rgba(255,255,255,0.68)"; ctx.lineWidth = 7; ctx.lineCap = "round";
    for (let i = 0; i < 18; i++) {
      const cx = (i + 0.5) * (HAIR_TW / 18);
      const u = cx / HAIR_TW, f = hairline(spec.hair.style, u);
      const th = Math.acos(1 - 2 * f), th0 = Math.acos(1 - 2 * F0);
      const y = (1 - Math.max(0, (th - th0) / (Math.PI - th0))) * HAIR_TH - 16;
      ctx.beginPath(); ctx.arc(cx, y, 14, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    }
  } else {
    // sleek sweeping curved comic shine ribbons curving along the forehead & crown (matches main3/sup2/sup7/sup8!)
    const shine = isGrey ? "#ffffff" : mixHex("#" + col.getHexString(), "#eef0f6", 0.50);
    ctx.strokeStyle = shine; ctx.lineCap = "round";
    const arcs: [number, number, number, number, number, number, number][] = [
      [0.37, 0.28, 0.44, 0.16, 0.54, 0.18, 12],
      [0.39, 0.36, 0.46, 0.25, 0.56, 0.26, 7],
      [0.54, 0.20, 0.60, 0.23, 0.64, 0.34, 6],
    ];
    for (const [x0, y0, cx, cy, x1, y1, lw] of arcs) {
      ctx.globalAlpha = lw > 9 ? 0.58 : 0.38;
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x0 * HAIR_TW, y0 * HAIR_TH);
      ctx.quadraticCurveTo(cx * HAIR_TW, cy * HAIR_TH, x1 * HAIR_TW, y1 * HAIR_TH);
      ctx.stroke();
    }
    if (spec.hair.style === "scallop" || spec.hair.style === "sidepart" || spec.hair.style === "ahoge") {
      ctx.globalAlpha = 0.80; ctx.strokeStyle = "#100c0e"; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(0.455 * HAIR_TW, 0.06 * HAIR_TH); ctx.lineTo(0.448 * HAIR_TW, 0.32 * HAIR_TH); ctx.stroke();
    }
  }
  if (spec.hair.streak) {
    // subtle curved sweeping grey hair streak (never straight vertical stripes!)
    ctx.globalAlpha = 0.65; ctx.strokeStyle = spec.hair.streak; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0.38 * HAIR_TW, 0.16 * HAIR_TH); ctx.quadraticCurveTo(0.46 * HAIR_TW, 0.22 * HAIR_TH, 0.58 * HAIR_TW, 0.28 * HAIR_TH); ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(0.42 * HAIR_TW, 0.24 * HAIR_TH); ctx.quadraticCurveTo(0.50 * HAIR_TW, 0.30 * HAIR_TH, 0.61 * HAIR_TW, 0.37 * HAIR_TH); ctx.stroke();
  }
  ctx.restore();
  return tex;
}

function hairShell(spec: CharSpec, mat: THREE.Material) {
  const n = 44, F0 = 0.28, th0 = Math.acos(1 - 2 * F0);
  const pts: THREE.Vector2[] = [];
  const st = spec.hair.style;
  const lobes = st === "scallop" ? 5 : st === "curly" ? 6 : st === "long" ? 4 : 3;
  const amp = st === "scallop" ? 0.095 : st === "curly" ? 0.085 : st === "long" ? 0.055 : st === "balding" ? 0.0 : 0.02;
  for (let i = 0; i <= n; i++) {
    const th = th0 + (i / n) * (Math.PI - th0);
    const y = L.headH / 2 - (Math.cos(th) * L.headH) / 2;
    const k = 0.92 + 0.08 * Math.min(1, (1 - Math.cos(th)) / 1.15);
    const s = Math.sin(th);
    const fullness = 1 + 0.045 * Math.pow(s, 2.2);
    const baseOff = st === "scallop" || st === "curly" || st === "long" ? 0.068 : 0.042;
    // Smooth outward puffs only (0.5 - 0.5*cos) so vertices never pinch inward!
    const bump = 1 + baseOff + amp * (0.5 - 0.5 * Math.cos(lobes * 2 * (th - th0))) * smooth((th - th0) / 0.35);
    pts.push(new THREE.Vector2(Math.max(1e-4, ((s * L.headW) / 2) * k * fullness * bump), y + (i === n ? 0.035 : 0)));
  }
  const geo = lathe(pts, 76);
  geo.scale(1, 1, 0.85);
  const p = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i);
    const phi = Math.atan2(x, z);
    const sideWave =
      st === "scallop" ? 0.082 * Math.abs(Math.sin(phi * 5))
        : st === "curly" ? 0.092 * Math.abs(Math.sin(phi * 8))
        : st === "long" ? 0.045 * Math.abs(Math.sin(phi * 4))
        : 0.012 * Math.abs(Math.sin(phi * 4));
    const s = 1 + sideWave * smooth((y - 0.36) / 0.25);
    p.setXYZ(i, x * s, y, z * s);
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.name = "hair";
  return m;
}

// ---------------- story-driven clothes (18 Filipino outfit types, studio-grade inked cartoon details) ----------------
const BODY_TW = 1024, BODY_TH = 1024;
function clothesTexture(spec: CharSpec, torsoH: number) {
  const { ctx, tex } = canvasTex(BODY_TW, BODY_TH);
  const o = spec.outfit, W = BODY_TW, H = BODY_TH;
  const yOf = (hh: number) => (1 - hh / torsoH) * H;                  // HH above the torso bottom -> canvas y
  const xOf = (u: number) => u * W;                                    // u around (0.5 = front)
  const ink = (lw = 5) => { ctx.strokeStyle = INK; ctx.lineWidth = lw; ctx.lineCap = "round"; ctx.lineJoin = "round"; };

  // base fabric with gentle vertical warmth gradient
  const baseGrad = ctx.createLinearGradient(0, 0, 0, H);
  baseGrad.addColorStop(0, mixHex(o.color, "#ffffff", 0.08));
  baseGrad.addColorStop(0.65, o.color);
  baseGrad.addColorStop(1, shadeHex(o.color, 0.88));
  ctx.fillStyle = baseGrad; ctx.fillRect(0, 0, W, H);

  const acc = o.accent ?? "#ffffff";
  switch (o.pattern) {
    case "hstripes":
      ctx.fillStyle = acc;
      for (let y = 24; y < H; y += 64) ctx.fillRect(0, y, W, 24);
      break;
    case "vstripes":
      ctx.strokeStyle = acc; ctx.lineWidth = 6;
      for (let x = 0; x < W; x += 26) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      break;
    case "plaid":
      ctx.globalAlpha = 0.36; ctx.fillStyle = acc;
      for (let x = 0; x < W; x += 88) ctx.fillRect(x, 0, 32, H);
      for (let y = 0; y < H; y += 88) ctx.fillRect(0, y, W, 32);
      ctx.strokeStyle = shadeHex(o.color, 0.65); ctx.lineWidth = 3;
      for (let x = 44; x < W; x += 88) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 44; y < H; y += 88) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.globalAlpha = 1;
      break;
    case "dots":
      ctx.fillStyle = acc;
      for (let y = 26; y < H; y += 56) for (let x = ((y / 56) | 0) % 2 ? 28 : 0; x < W; x += 56) {
        ctx.beginPath(); ctx.arc(x, y, 8, 0, 7); ctx.fill();
      }
      break;
    case "floral":
      for (let i = 0; i < 64; i++) {
        const fx = hash(i * 3 + 1) * W, fy = hash(i * 5 + 50) * H;
        ctx.fillStyle = acc;
        for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.arc(fx + 13 * Math.cos(p * 1.26), fy + 13 * Math.sin(p * 1.26), 8.5, 0, 7); ctx.fill(); }
        ctx.fillStyle = "#ffd85c"; ctx.beginPath(); ctx.arc(fx, fy, 6.5, 0, 7); ctx.fill();
      }
      break;
  }

  // tropical hibiscus / palm print for beach shirts
  if (o.top === "beach") {
    for (let i = 0; i < 36; i++) {
      const fx = hash(i * 7 + 2) * W, fy = hash(i * 11 + 3) * H * 0.85;
      ctx.save(); ctx.translate(fx, fy); ctx.rotate(hash(i) * 6);
      ctx.fillStyle = i % 2 ? "#fff6df" : acc;
      for (let p = 0; p < 5; p++) { ctx.beginPath(); ctx.ellipse(14 * Math.cos(p * 1.26), 14 * Math.sin(p * 1.26), 10, 6, p * 1.26, 0, 7); ctx.fill(); }
      ctx.fillStyle = "#ffd34a"; ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fill();
      ctx.restore();
    }
  }

  const beltY = torsoH * 0.25;
  const neckY = torsoH * 0.86;
  const isDressLike = o.top === "dress" || o.top === "duster" || o.top === "raincoat";

  // pants / skirt below waist
  if (!isDressLike && o.pants) {
    ctx.fillStyle = o.pants; ctx.fillRect(0, yOf(beltY), W, H - yOf(beltY));
    ink(5); ctx.beginPath(); ctx.moveTo(0, yOf(beltY)); ctx.lineTo(W, yOf(beltY)); ctx.stroke();
    if (o.skirt || o.pleats) {
      // crisp pleated skirt vertical lines (matches sup2/sup4)
      ctx.strokeStyle = "rgba(35,20,25,0.38)"; ctx.lineWidth = 5;
      for (let x = 24; x < W; x += 48) { ctx.beginPath(); ctx.moveTo(x, yOf(beltY)); ctx.lineTo(x, H); ctx.stroke(); }
    } else {
      ctx.strokeStyle = "rgba(0,0,0,0.28)"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(xOf(0.5), yOf(beltY)); ctx.lineTo(xOf(0.5), H); ctx.stroke();
    }
  }
  if (o.pleats && isDressLike) {
    ctx.strokeStyle = "rgba(35,20,25,0.32)"; ctx.lineWidth = 5;
    for (let x = 20; x < W; x += 46) { ctx.beginPath(); ctx.moveTo(x, yOf(beltY + 0.04)); ctx.lineTo(x, H); ctx.stroke(); }
    ink(5); ctx.beginPath(); ctx.moveTo(0, yOf(beltY + 0.04)); ctx.lineTo(W, yOf(beltY + 0.04)); ctx.stroke();
  }

  // apron (upgraded to match sup1.jpg: crisp twin straps, rounded bib, pocket, trim, ink outline)
  if (o.top === "apron" || o.apron) {
    const apCol = o.apron ?? "#fff7ea";
    const ax0 = xOf(0.39), aw = xOf(0.22), ay0 = yOf(torsoH * 0.72), ay1 = yOf(0.06);
    // twin straps to collar
    ink(6); ctx.strokeStyle = apCol; ctx.lineWidth = 14;
    for (const u of [0.43, 0.57]) { ctx.beginPath(); ctx.moveTo(xOf(u), yOf(torsoH * 0.96)); ctx.lineTo(xOf(u), ay0 + 8); ctx.stroke(); }
    ink(4);
    for (const u of [0.43, 0.57]) {
      ctx.beginPath(); ctx.moveTo(xOf(u) - 7, yOf(torsoH * 0.96)); ctx.lineTo(xOf(u) - 7, ay0 + 4);
      ctx.moveTo(xOf(u) + 7, yOf(torsoH * 0.96)); ctx.lineTo(xOf(u) + 7, ay0 + 4); ctx.stroke();
    }
    // waist tie strings
    ctx.fillStyle = apCol; ctx.fillRect(0, yOf(beltY + 0.04), W, 24);
    ink(4); ctx.beginPath(); ctx.moveTo(0, yOf(beltY + 0.04)); ctx.lineTo(W, yOf(beltY + 0.04)); ctx.moveTo(0, yOf(beltY + 0.04) + 24); ctx.lineTo(W, yOf(beltY + 0.04) + 24); ctx.stroke();
    // main bib + skirt
    ctx.fillStyle = apCol;
    ctx.beginPath(); ctx.roundRect(ax0, ay0, aw, ay1 - ay0, 26); ctx.fill();
    ink(6); ctx.stroke();
    // front pocket with stitch line
    ctx.fillStyle = mixHex(apCol, "#d8c4a8", 0.2);
    ctx.beginPath(); ctx.roundRect(xOf(0.435), yOf(torsoH * 0.42), xOf(0.13), 86, 12); ctx.fill(); ink(4); ctx.stroke();
  }

  // detailed belt with metallic buckle + loops (matches main1/main3/sup5/sup7)
  if (o.belt) {
    const by0 = yOf(beltY + 0.042), bh = yOf(beltY - 0.042) - by0;
    ctx.fillStyle = "#543b2c"; ctx.fillRect(0, by0, W, bh);
    ink(5); ctx.beginPath(); ctx.moveTo(0, by0); ctx.lineTo(W, by0); ctx.moveTo(0, by0 + bh); ctx.lineTo(W, by0 + bh); ctx.stroke();
    // belt stitch line
    ctx.strokeStyle = "rgba(255,220,170,0.35)"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
    ctx.beginPath(); ctx.moveTo(0, by0 + bh / 2); ctx.lineTo(W, by0 + bh / 2); ctx.stroke(); ctx.setLineDash([]);
    // square silver/gold buckle with crisp outline
    const bw = 64, bhh = bh + 18;
    ctx.fillStyle = "#d8dde4"; ctx.strokeStyle = INK; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.roundRect(xOf(0.5) - bw / 2, by0 - 9, bw, bhh, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#483326";
    ctx.fillRect(xOf(0.5) - 16, by0 + 5, 32, bh - 10);
    ctx.strokeRect(xOf(0.5) - 16, by0 + 5, 32, bh - 10);
  }

  // collar / neckline per top style
  if (o.top === "polo" || o.top === "blouse" || o.top === "beach") {
    const colFill = o.top === "polo" ? mixHex(o.color, "#ffffff", 0.42) : o.top === "beach" ? mixHex(o.color, "#ffffff", 0.22) : mixHex(o.color, "#ffffff", 0.3);
    // crisp button placket strip
    ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(xOf(0.5) - 18, yOf(neckY - 0.04), 36, yOf(beltY + 0.05) - yOf(neckY - 0.04));
    ink(4); ctx.strokeRect(xOf(0.5) - 18, yOf(neckY - 0.04), 36, yOf(beltY + 0.05) - yOf(neckY - 0.04));
    // crisp collar lapels (matches main1/main3/sup7)
    ctx.fillStyle = colFill; ink(6);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(xOf(0.5), yOf(neckY - 0.05));
      ctx.lineTo(xOf(0.5 + s * 0.10), yOf(neckY + 0.06));
      ctx.lineTo(xOf(0.5 + s * 0.08), yOf(neckY - 0.13));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // 3 crisp outlined buttons
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = "#f4f6f8"; ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.19 - i * 0.12), 8, 0, 7); ctx.fill(); ink(3.5); ctx.stroke();
    }
    // crisp breast pocket (+ optional pen like main1/main3)
    const px = xOf(0.555), py = yOf(neckY - 0.16);
    ctx.fillStyle = shadeHex(o.color, 0.94); ctx.beginPath(); ctx.roundRect(px, py, 64, 58, [0, 0, 12, 12]); ctx.fill(); ink(4.5); ctx.stroke();
    if (o.pocketPen) {
      ctx.fillStyle = "#f6f4ec"; ctx.fillRect(px + 42, py - 28, 10, 30); ink(3); ctx.strokeRect(px + 42, py - 28, 10, 30);
      ctx.fillStyle = "#e0382e"; ctx.fillRect(px + 42, py - 28, 10, 11); ctx.strokeRect(px + 42, py - 28, 10, 11);
    }
  }
  if (o.top === "tee") {
    // crisp ribbed crew-neck collar band + subtle chest graphic stripe/patch (like sup8)
    ctx.fillStyle = mixHex(o.color, "#000000", 0.18);
    ctx.beginPath(); ctx.arc(xOf(0.5), yOf(torsoH * 0.97), 78, 0.15, Math.PI - 0.15); ctx.strokeStyle = INK; ctx.lineWidth = 18; ctx.stroke();
    ctx.strokeStyle = acc; ctx.lineWidth = 10; ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(xOf(0.5), yOf(torsoH * 0.97), 85, 0.12, Math.PI - 0.12); ctx.stroke();
  }
  if (o.top === "sando") {
    ctx.fillStyle = spec.skin;
    for (const u of [0.26, 0.74]) { ctx.beginPath(); ctx.ellipse(xOf(u), yOf(torsoH), 74, 155, 0, 0, 7); ctx.fill(); }
    ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(torsoH), 84, 96, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(xOf(0.0), yOf(torsoH), 90, 90, 0, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.ellipse(xOf(1.0), yOf(torsoH), 90, 90, 0, 0, 7); ctx.fill();
    // crisp ribbed sando trim
    ink(6); ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(torsoH), 84, 96, 0, 0.2, Math.PI - 0.2); ctx.stroke();
  }
  if (o.top === "barong") {
    // authentic sheer cream Barong Tagalog with embroidered callado front U-panel & mandarin collar
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.beginPath(); ctx.roundRect(xOf(0.41), yOf(neckY + 0.04), xOf(0.18), yOf(beltY + 0.08) - yOf(neckY + 0.04), 22); ctx.fill();
    ctx.strokeStyle = acc; ctx.lineWidth = 4; ctx.globalAlpha = 0.85;
    ctx.strokeRect(xOf(0.42), yOf(neckY + 0.02), xOf(0.16), yOf(beltY + 0.10) - yOf(neckY + 0.02));
    for (const u of [0.445, 0.555]) for (let y = yOf(neckY) + 18; y < yOf(beltY + 0.08) - 12; y += 34) {
      ctx.beginPath(); ctx.ellipse(xOf(u), y, 13, 10, 0, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(xOf(u), y + 10); ctx.lineTo(xOf(u), y + 22); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // mandarin collar + pearly buttons
    ctx.fillStyle = mixHex(o.color, "#ffffff", 0.25); ctx.fillRect(xOf(0.42), yOf(torsoH * 0.96), xOf(0.16), 34);
    ink(5); ctx.strokeRect(xOf(0.42), yOf(torsoH * 0.96), xOf(0.16), 34);
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "#ffffff"; ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.10 - i * 0.11), 6.5, 0, 7); ctx.fill(); ink(3); ctx.stroke(); }
  }
  if (o.top === "filipiniana") {
    // festive embroidered butterfly-collar blouse / terno panel with floral lace trim
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(neckY + 0.04), 120, 62, 0, 0, Math.PI); ctx.fill(); ink(5); ctx.stroke();
    ctx.strokeStyle = acc; ctx.lineWidth = 4;
    for (let i = -3; i <= 3; i++) {
      ctx.beginPath(); ctx.arc(xOf(0.5) + i * 28, yOf(neckY - 0.05), 11, 0, 7); ctx.stroke();
    }
    ctx.fillStyle = spec.skin; ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(torsoH * 0.97), 70, 46, 0, 0, Math.PI); ctx.fill(); ink(5); ctx.stroke();
  }
  if (o.top === "school") {
    // Pinoy school uniform: crisp sailor / pointed white collar + ribbon or tie + pleated skirt/slacks + school badge
    ctx.fillStyle = acc;
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(xOf(0.5), yOf(neckY - 0.06)); ctx.lineTo(xOf(0.5 + s * 0.11), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.5 + s * 0.09), yOf(neckY - 0.16)); ctx.closePath(); ctx.fill(); ink(5); ctx.stroke();
    }
    if (o.necktie) {
      ctx.fillStyle = o.necktie;
      ctx.beginPath(); ctx.moveTo(xOf(0.482), yOf(neckY - 0.06)); ctx.lineTo(xOf(0.518), yOf(neckY - 0.06));
      ctx.lineTo(xOf(0.525), yOf(beltY + 0.16)); ctx.lineTo(xOf(0.5), yOf(beltY + 0.08)); ctx.lineTo(xOf(0.475), yOf(beltY + 0.16)); ctx.closePath();
      ctx.fill(); ink(4.5); ctx.stroke();
    }
    // little embroidered school shield patch
    ctx.fillStyle = acc; ctx.beginPath(); ctx.roundRect(xOf(0.56), yOf(neckY - 0.18), 44, 52, [4, 4, 22, 22]); ctx.fill(); ink(4); ctx.stroke();
  }
  if (o.top === "scrubs") {
    // V-neck medical scrubs + crisp chest pocket with pen + badge
    ctx.fillStyle = spec.skin;
    ctx.beginPath(); ctx.moveTo(xOf(0.43), yOf(torsoH)); ctx.lineTo(xOf(0.5), yOf(neckY - 0.14)); ctx.lineTo(xOf(0.57), yOf(torsoH)); ctx.closePath(); ctx.fill();
    ink(6); ctx.stroke();
    // V-neck trim band
    ctx.strokeStyle = mixHex(o.color, "#ffffff", 0.35); ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(xOf(0.43), yOf(torsoH)); ctx.lineTo(xOf(0.5), yOf(neckY - 0.14)); ctx.lineTo(xOf(0.57), yOf(torsoH)); ctx.stroke();
    // pocket + pens
    const px = xOf(0.555), py = yOf(neckY - 0.17);
    ctx.fillStyle = shadeHex(o.color, 0.92); ctx.beginPath(); ctx.roundRect(px, py, 60, 56, [0, 0, 10, 10]); ctx.fill(); ink(4.5); ctx.stroke();
    ctx.fillStyle = "#2f7fd0"; ctx.fillRect(px + 14, py - 24, 9, 26); ink(3); ctx.strokeRect(px + 14, py - 24, 9, 26);
    ctx.fillStyle = "#e0382e"; ctx.fillRect(px + 30, py - 20, 9, 22); ctx.strokeRect(px + 30, py - 20, 9, 22);
  }
  if (o.top === "duster") {
    // Pinoy everyday house duster: ruffled square neckline + front patch pockets
    ctx.fillStyle = spec.skin;
    ctx.beginPath(); ctx.roundRect(xOf(0.42), yOf(torsoH), xOf(0.16), 92, [0, 0, 22, 22]); ctx.fill(); ink(5); ctx.stroke();
    // scalloped lace trim around neckline
    ctx.fillStyle = "#ffffff";
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.arc(xOf(0.435) + i * 26, yOf(torsoH) + 92, 11, 0, Math.PI); ctx.fill(); ink(3.5); ctx.stroke(); }
    for (const sx of [0.39, 0.55]) {
      ctx.fillStyle = shadeHex(o.color, 0.94); ctx.beginPath(); ctx.roundRect(xOf(sx), yOf(torsoH * 0.42), 62, 68, [0, 0, 16, 16]); ctx.fill(); ink(4); ctx.stroke();
    }
  }
  if (o.top === "raincoat") {
    // hooded glossy rain poncho/coat with crisp snap buttons and bright safety stripe
    ctx.fillStyle = acc; ctx.fillRect(0, yOf(beltY + 0.08), W, 30); ink(4); ctx.strokeRect(0, yOf(beltY + 0.08), W, 30);
    ink(5); ctx.beginPath(); ctx.moveTo(xOf(0.5), yOf(torsoH)); ctx.lineTo(xOf(0.5), H); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "#f4f6f8"; ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.12 - i * 0.15), 10, 0, 7); ctx.fill(); ink(4); ctx.stroke(); }
  }
  if (o.top === "hoodie") {
    ctx.fillStyle = shadeHex(o.color, 0.9);
    ctx.beginPath(); ctx.roundRect(xOf(0.40), yOf(torsoH * 0.50), xOf(0.20), yOf(torsoH * 0.28) - yOf(torsoH * 0.50), 26); ctx.fill(); ink(5); ctx.stroke();
    // hood rim + drawstrings
    ctx.strokeStyle = acc; ctx.lineWidth = 8; ctx.lineCap = "round";
    for (const u of [0.47, 0.53]) { ctx.beginPath(); ctx.moveTo(xOf(u), yOf(neckY + 0.02)); ctx.lineTo(xOf(u), yOf(neckY - 0.26)); ctx.stroke(); }
    ink(4);
    for (const u of [0.47, 0.53]) { ctx.beginPath(); ctx.arc(xOf(u), yOf(neckY - 0.26), 6, 0, 7); ctx.fillStyle = "#ffffff"; ctx.fill(); ctx.stroke(); }
  }
  if (o.top === "jacket" || o.top === "vest") {
    ctx.fillStyle = acc;
    ctx.beginPath(); ctx.moveTo(xOf(0.44), yOf(neckY + 0.08)); ctx.lineTo(xOf(0.56), yOf(neckY + 0.08));
    ctx.lineTo(xOf(0.54), yOf(beltY)); ctx.lineTo(xOf(0.46), yOf(beltY)); ctx.closePath(); ctx.fill();
    ink(6);
    ctx.beginPath(); ctx.moveTo(xOf(0.44), yOf(neckY + 0.08)); ctx.lineTo(xOf(0.46), yOf(beltY));
    ctx.moveTo(xOf(0.56), yOf(neckY + 0.08)); ctx.lineTo(xOf(0.54), yOf(beltY)); ctx.stroke();
    // jacket lapels
    ctx.fillStyle = shadeHex(o.color, 0.92);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(xOf(0.5 + s * 0.06), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.5 + s * 0.11), yOf(neckY - 0.12));
      ctx.lineTo(xOf(0.5 + s * 0.055), yOf(neckY - 0.24)); ctx.closePath(); ctx.fill(); ink(4.5); ctx.stroke();
    }
    if (o.top === "vest") {
      ctx.fillStyle = spec.skin;
      for (const u of [0.25, 0.75]) { ctx.beginPath(); ctx.ellipse(xOf(u), yOf(torsoH), 62, 124, 0, 0, 7); ctx.fill(); }
    }
  }
  if (o.top === "uniform") {
    ctx.fillStyle = "rgba(0,0,0,0.08)"; ctx.fillRect(xOf(0.5) - 16, yOf(neckY), 32, yOf(beltY) - yOf(neckY));
    ink(4); ctx.strokeRect(xOf(0.5) - 16, yOf(neckY), 32, yOf(beltY) - yOf(neckY));
    for (let i = 0; i < 4; i++) { ctx.fillStyle = "#f2f4f8"; ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.10 - i * 0.12), 7.5, 0, 7); ctx.fill(); ink(3.5); ctx.stroke(); }
    // shoulder epaulettes
    ctx.fillStyle = acc; ink(4);
    for (const u of [0.30, 0.70]) { ctx.fillRect(xOf(u) - 42, yOf(torsoH * 0.96), 84, 30); ctx.strokeRect(xOf(u) - 42, yOf(torsoH * 0.96), 84, 30); }
    // flap pockets
    for (const u of [0.40, 0.56]) {
      ctx.fillStyle = shadeHex(o.color, 0.93); ctx.fillRect(xOf(u), yOf(neckY - 0.16), 56, 52); ctx.strokeRect(xOf(u), yOf(neckY - 0.16), 56, 52);
    }
  }
  if (o.top === "dress") {
    ctx.fillStyle = spec.skin;
    ctx.beginPath(); ctx.moveTo(xOf(0.44), yOf(neckY + 0.08)); ctx.lineTo(xOf(0.5), yOf(neckY - 0.14)); ctx.lineTo(xOf(0.56), yOf(neckY + 0.08)); ctx.closePath(); ctx.fill();
    ink(5); ctx.stroke();
  }
  if (o.top === "jersey") {
    // basketball jersey with bold neckline & side trim stripes + outlined number (like sup6)
    ctx.fillStyle = spec.skin;
    ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(torsoH), 74, 88, 0, 0, Math.PI); ctx.fill();
    ctx.strokeStyle = acc; ctx.lineWidth = 14; ctx.stroke();
    ink(5); ctx.beginPath(); ctx.ellipse(xOf(0.5), yOf(torsoH), 81, 95, 0, 0.05, Math.PI - 0.05); ctx.stroke();
    // side athletic racing stripes
    ctx.fillStyle = acc;
    for (const u of [0.35, 0.65]) ctx.fillRect(xOf(u) - 10, yOf(torsoH * 0.95), 20, yOf(beltY) - yOf(torsoH * 0.95));
    ctx.font = `900 132px "Arial Black", Arial, sans-serif`; ctx.textAlign = "center";
    ctx.lineWidth = 10; ctx.strokeStyle = INK; ctx.strokeText(o.number ?? "7", xOf(0.5), yOf(torsoH * 0.44));
    ctx.fillStyle = acc; ctx.fillText(o.number ?? "7", xOf(0.5), yOf(torsoH * 0.44));
  }

  // optional accessories drawn with crisp ink
  if (o.sash) {
    ctx.save(); ctx.fillStyle = o.sash;
    ctx.beginPath(); ctx.moveTo(xOf(0.36), yOf(torsoH)); ctx.lineTo(xOf(0.43), yOf(torsoH));
    ctx.lineTo(xOf(0.64), yOf(beltY)); ctx.lineTo(xOf(0.57), yOf(beltY)); ctx.closePath();
    ctx.fill(); ink(5); ctx.stroke(); ctx.restore();
  }
  if (o.patch) {
    const px = o.top === "jersey" ? 0.5 : 0.57, py = o.top === "jersey" ? torsoH * 0.72 : neckY - 0.16;
    ctx.font = `900 54px Arial`; const tw = ctx.measureText(o.patch).width + 28;
    ctx.fillStyle = "#fff8e4"; ink(5);
    ctx.beginPath(); ctx.roundRect(xOf(px) - tw / 2, yOf(py) - 38, tw, 68, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#b82428"; ctx.textAlign = "center"; ctx.fillText(o.patch, xOf(px), yOf(py) + 14);
  }
  if (o.lanyard) {
    ctx.strokeStyle = o.lanyard; ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(xOf(0.44), yOf(neckY + 0.06)); ctx.lineTo(xOf(0.5), yOf(neckY - 0.30)); ctx.lineTo(xOf(0.56), yOf(neckY + 0.06)); ctx.stroke();
    ctx.fillStyle = "#ffffff"; ink(4.5);
    ctx.beginPath(); ctx.roundRect(xOf(0.5) - 32, yOf(neckY - 0.30), 64, 82, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#5aa4dc"; ctx.fillRect(xOf(0.5) - 20, yOf(neckY - 0.30) + 12, 40, 32);
    ctx.fillStyle = "#8a94a0"; ctx.fillRect(xOf(0.5) - 20, yOf(neckY - 0.30) + 54, 40, 8);
  }
  if (o.stethoscope) {
    ctx.strokeStyle = "#26282e"; ctx.lineWidth = 11; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(xOf(0.43), yOf(torsoH * 0.96)); ctx.quadraticCurveTo(xOf(0.41), yOf(neckY - 0.18), xOf(0.45), yOf(neckY - 0.28));
    ctx.moveTo(xOf(0.57), yOf(torsoH * 0.96)); ctx.quadraticCurveTo(xOf(0.59), yOf(neckY - 0.18), xOf(0.55), yOf(neckY - 0.28)); ctx.stroke();
    ctx.fillStyle = "#cfd6de"; ink(4); ctx.beginPath(); ctx.arc(xOf(0.45), yOf(neckY - 0.28), 16, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (o.collarBow) {
    ctx.fillStyle = o.collarBow; ink(5);
    for (const s of [-1, 1]) {
      ctx.beginPath(); ctx.moveTo(xOf(0.5), yOf(neckY - 0.04));
      ctx.lineTo(xOf(0.5 + s * 0.065), yOf(neckY + 0.03)); ctx.lineTo(xOf(0.5 + s * 0.065), yOf(neckY - 0.10));
      ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(xOf(0.5), yOf(neckY - 0.04), 11, 0, 7); ctx.fill(); ctx.stroke();
  }
  if (o.necklace) {
    ctx.strokeStyle = "#f2c23a"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(xOf(0.42), yOf(neckY + 0.04)); ctx.quadraticCurveTo(xOf(0.5), yOf(neckY - 0.24), xOf(0.58), yOf(neckY + 0.04)); ctx.stroke();
    ink(3); ctx.beginPath(); ctx.moveTo(xOf(0.42), yOf(neckY + 0.04)); ctx.quadraticCurveTo(xOf(0.5), yOf(neckY - 0.24), xOf(0.58), yOf(neckY + 0.04)); ctx.stroke();
    ctx.fillStyle = "#ffd84a"; ctx.beginPath(); ctx.roundRect(xOf(0.5) - 16, yOf(neckY - 0.26), 32, 34, 5); ctx.fill(); ink(4); ctx.stroke();
  }

  // ---- signature reference cartoon shading + glossy vertical highlight streak on torso ----
  // (Present on EVERY character in main1/main3/sup2/sup4/sup5/sup6/sup7/sup8!)
  // 1) subtle painted fabric fold curves
  ctx.strokeStyle = "rgba(35,18,22,0.14)"; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (const u of [0.38, 0.62]) {
    ctx.beginPath(); ctx.moveTo(xOf(u), yOf(torsoH * 0.78));
    ctx.quadraticCurveTo(xOf(u + (u < 0.5 ? -0.015 : 0.015)), yOf(torsoH * 0.50), xOf(u), yOf(torsoH * 0.26));
    ctx.stroke();
  }
  // 2) soft bottom-torso shadow crescent
  const botG = ctx.createLinearGradient(0, yOf(torsoH * 0.22), 0, H);
  botG.addColorStop(0, "rgba(25,14,20,0)");
  botG.addColorStop(1, "rgba(25,14,20,0.22)");
  ctx.fillStyle = botG; ctx.fillRect(0, yOf(torsoH * 0.22), W, H - yOf(torsoH * 0.22));
  // 3) signature crisp vertical glossy rim highlight streak along both flanks (visible from front & 3/4 turns!)
  for (const [u, a] of [[0.625, 0.30], [0.375, 0.18]] as [number, number][]) {
    ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 14; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(xOf(u), yOf(torsoH * 0.72));
    ctx.quadraticCurveTo(xOf(u + (u > 0.5 ? 0.014 : -0.014)), yOf(torsoH * 0.44), xOf(u), yOf(torsoH * 0.16));
    ctx.stroke();
  }

  return tex;
}

// ---------------- the character ----------------
type Limb = { mesh: THREE.Mesh; hand: THREE.Mesh };

export class Character {
  readonly root = new THREE.Group();          // world placement: position / rotation.y (use state.yaw for facing)
  readonly body = new THREE.Group();          // scaled to the spec height; bobs / leans
  readonly spec: CharSpec;
  readonly hh: number;                        // metres per head-height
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
  private mats: { skin: THREE.MeshLambertMaterial; cloth: THREE.MeshLambertMaterial; hair: THREE.MeshLambertMaterial; limb: THREE.MeshLambertMaterial };

  constructor(spec: CharSpec) {
    this.spec = spec;
    if (spec.age === "kid") spec = this.spec = { ...spec, kid: true };
    this.kidK = spec.kid ? 0.80 : 1;
    this.lift = spec.age === "teen" ? 0.12 : 0;            // teens: slightly longer legs
    const totalHH = (spec.kid ? 2.05 : 2.42) + this.lift;
    this.hh = spec.height / totalHH;
    this.body.scale.setScalar(this.hh);
    this.root.add(this.body);

    // soft ground contact shadow disc right under the character's feet
    const contact = new THREE.Mesh(
      new THREE.CircleGeometry(0.48 * (spec.build ?? 1), 24),
      new THREE.MeshBasicMaterial({ map: contactShadowTex(), transparent: true, depthWrite: false })
    );
    contact.rotation.x = -Math.PI / 2;
    contact.position.y = 0.005;
    contact.scale.set(1.15, 0.72, 1);
    contact.name = "contact_shadow";
    this.body.add(contact);

    // matte cartoon toon materials: NO CG plastic Phong specular blobs!
    this.mats = {
      skin: charToonMat({ shadeFloor: 0.76 }),
      cloth: charToonMat({ shadeFloor: 0.72 }),
      hair: charToonMat({ shadeFloor: 0.86, transparent: false, alphaTest: 0.5, side: THREE.DoubleSide }),
      limb: charToonMat({ color: LIMB, shadeFloor: 0.90 }),
    };

    const k = this.kidK;
    // torso
    const torsoH = (L.torsoTop - L.torsoBot) * k;
    const isFlared = spec.outfit.top === "dress" || spec.outfit.top === "duster" || spec.outfit.top === "raincoat" || spec.outfit.skirt;
    const flare = isFlared ? 0.22 : 0;
    const torsoGeo = lathe(torsoProfile(L.torsoR * (spec.build ?? 1), torsoH, flare), 64);
    torsoGeo.scale(1, 1, 0.82);
    if (spec.belly) {
      const p = torsoGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const z = p.getZ(i), v = p.getY(i) / torsoH;
        if (z > 0) p.setZ(i, z * (1 + spec.belly * 0.42 * Math.exp(-Math.pow((v - 0.36) / 0.22, 2))));
      }
      torsoGeo.computeVertexNormals();
    }
    this.mats.cloth.map = clothesTexture(spec, torsoH);
    const torso = withOutline(new THREE.Mesh(torsoGeo, this.mats.cloth), OUTLINE_W);
    torso.name = "torso";
    torso.position.y = this.torsoBot();
    this.body.add(torso);

    // head (pivot at the neck so tilts look natural)
    this.head.position.y = this.headBot() + 0.12;
    this.body.add(this.head);
    const headGeo = lathe(eggProfile(L.headW, L.headH), 72);
    headGeo.scale(1, 1, 0.85);
    headGeo.translate(0, -0.12, 0);
    const ft = canvasTex(HEAD_TW, HEAD_TH);
    this.faceTex = { ctx: ft.ctx, tex: ft.tex };
    this.mats.skin.map = ft.tex;
    const headMesh = withOutline(new THREE.Mesh(headGeo, this.mats.skin), OUTLINE_W);
    headMesh.name = "head";
    this.head.add(headMesh);

    // hair
    if (spec.hair.style !== "bald") {
      this.mats.hair.map = hairTexture(spec);
      const shell = hairShell(spec, this.mats.hair);
      shell.position.y = -0.12;
      this.head.add(withOutline(shell, OUTLINE_W * 0.88));

      const hairSolid = charToonMat({ color: spec.hair.color, shadeFloor: 0.88, side: THREE.DoubleSide });
      const addHair = (g: THREE.BufferGeometry, x: number, y: number, z: number, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => {
        const m = withOutline(new THREE.Mesh(g, hairSolid), OUTLINE_W * 0.82);
        m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, 0, rz);
        this.head.add(m); return m;
      };

      if (spec.hair.style === "long") {
        // seamless flowing wavy back + side locks framing the cheeks down past the shoulders (matches sup2/sup3)
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 24; i++) {
          const v = i / 24;
          const r = 0.62 + 0.06 * Math.sin(v * Math.PI) + 0.032 * Math.sin(v * Math.PI * 5);
          pts.push(new THREE.Vector2(r, -0.78 + v * 1.48));
        }
        const g = new THREE.LatheGeometry(pts, 44, Math.PI * 0.38, Math.PI * 1.24);
        g.scale(1, 1, 0.84);
        const curtain = withOutline(new THREE.Mesh(g, hairSolid), OUTLINE_W * 0.82);
        curtain.position.set(0, -0.12, -0.04); this.head.add(curtain);
      }
      if (spec.hair.style === "bun") {
        const bun = addHair(new THREE.SphereGeometry(0.22, 24, 16), 0, 0.90, -0.12, 1.08, 0.92, 0.95);
        // subtle curl highlight ring on bun
        if (spec.age === "senior") {
          // puffy lola curl scallops framing the forehead (matches sup1.jpg)
          for (let i = -4; i <= 4; i++) {
            const a = (i / 4) * 1.35;
            addHair(new THREE.SphereGeometry(0.115, 14, 10), Math.sin(a) * 0.56, 0.36 + Math.cos(a) * 0.44, 0.14 - Math.abs(i) * 0.04);
          }
        }
        void bun;
      }
      if (spec.hair.style === "pigtails") {
        // cute curved swooping pigtails with bright bows (matches sup4.jpg)
        const bowMat = charToonMat({ color: "#ec446a", shadeFloor: 0.82 });
        for (const s of [-1, 1]) {
          const curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(s * 0.54, 0.50, -0.02),
            new THREE.Vector3(s * 0.72, 0.38, -0.04),
            new THREE.Vector3(s * 0.78, 0.18, -0.05),
          ]);
          const tail = withOutline(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.11, 12, false), hairSolid), OUTLINE_W * 0.72);
          this.head.add(tail);
          const tip = addHair(new THREE.SphereGeometry(0.11, 12, 10), s * 0.78, 0.18, -0.05);
          void tip;
          const bow = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 8), bowMat), OUTLINE_W * 0.55);
          bow.scale.set(1.5, 0.85, 0.65); bow.position.set(s * 0.54, 0.55, 0.08); this.head.add(bow);
        }
      }
      if (spec.hair.style === "ahoge") {
        // playful top swirl cowlick curl (like Enzo in sup8.jpg)
        const curl = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.84, 0.02), new THREE.Vector3(0.05, 1.02, 0.04),
          new THREE.Vector3(0.14, 1.04, 0.04), new THREE.Vector3(0.12, 0.94, 0.04),
        ]);
        const ah = withOutline(new THREE.Mesh(new THREE.TubeGeometry(curl, 16, 0.055, 10, false), hairSolid), OUTLINE_W * 0.7);
        this.head.add(ah);
      }
      if (spec.hair.style === "ponytail") {
        addHair(new THREE.SphereGeometry(0.14, 20, 14), 0, 0.60, -0.50);
        addHair(new THREE.SphereGeometry(0.14, 20, 14), 0, 0.26, -0.58, 0.9, 1.9, 0.9, -0.25);
      }
      if (spec.hair.style === "bob") {
        const pts: THREE.Vector2[] = [];
        for (let i = 0; i <= 18; i++) { const v = i / 18; pts.push(new THREE.Vector2(0.60 + 0.05 * Math.sin(v * Math.PI), -0.14 + v * 0.98)); }
        const g = new THREE.LatheGeometry(pts, 40, Math.PI * 0.32, Math.PI * 1.36); g.scale(1, 1, 0.84);
        const c = withOutline(new THREE.Mesh(g, hairSolid), OUTLINE_W * 0.8);
        c.position.y = -0.12; this.head.add(c);
      }
      if (spec.hair.style === "spiky") for (let i = 0; i < 7; i++) {
        const a = -0.9 + i * 0.3;
        addHair(new THREE.ConeGeometry(0.10, 0.28, 10), Math.sin(a) * 0.30, 0.84 - Math.abs(a) * 0.08, 0.04 + Math.cos(a) * 0.05 - 0.14, 1, 1, 1, -0.28, -a * 0.65);
      }
    }

    // hats (story-driven: cap, straw/salakot, hardhat, scarf, flower, headband, sunhat, bonnet)
    if (spec.hat) {
      const hm = charToonMat({ color: spec.hat.color, shadeFloor: 0.78 });
      const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, sx = 1, sy = 1, sz = 1, ink = true) => {
        const m = ink ? withOutline(new THREE.Mesh(g, hm), OUTLINE_W * 0.72) : new THREE.Mesh(g, hm);
        m.position.set(x, y, z); m.rotation.x = rx; m.scale.set(sx, sy, sz); m.castShadow = true; this.head.add(m); return m;
      };
      const crown = (r: number, y: number) => new THREE.SphereGeometry(r, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2).translate(0, y, 0);
      switch (spec.hat.kind) {
        case "cap":
          put(crown(0.60, 0), 0, 0.58, -0.02, -0.12, 1.02, 0.62, 0.88);
          put(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 24, 1, false, -Math.PI / 2, Math.PI), 0, 0.62, 0.36, 0.22, 1.08, 1, 1.32);
          break;
        case "hardhat":
          put(crown(0.62, 0), 0, 0.56, 0, -0.05, 1.02, 0.74, 0.90);
          put(new THREE.CylinderGeometry(0.70, 0.70, 0.035, 32), 0, 0.57, 0.04, 0, 1, 1, 0.90);
          break;
        case "straw":
          put(new THREE.CylinderGeometry(0.42, 0.54, 0.28, 24), 0, 0.82, -0.02, -0.08, 1, 1, 0.92);
          put(new THREE.CylinderGeometry(0.88, 0.88, 0.035, 36), 0, 0.70, 0, -0.08, 1, 1, 0.92);
          break;
        case "sunhat":
          put(crown(0.56, 0), 0, 0.62, 0, -0.08, 1, 0.58, 0.90);
          put(new THREE.CylinderGeometry(0.96, 0.96, 0.03, 36), 0, 0.64, 0, -0.08, 1, 1, 0.92);
          break;
        case "bonnet":
          put(crown(0.62, 0), 0, 0.54, -0.02, -0.14, 1.02, 0.76, 0.88);
          put(new THREE.SphereGeometry(0.11, 14, 10), 0, 1.02, -0.08);
          break;
        case "scarf":
          put(crown(0.64, 0), 0, 0.42, -0.02, -0.1, 1.02, 0.95, 0.92);
          hm.side = THREE.DoubleSide;
          put(new THREE.CylinderGeometry(0.56, 0.60, 0.48, 24, 1, true, Math.PI * 0.55, Math.PI * 0.9), 0, 0.22, -0.04, 0, 1, 1, 0.9, false);
          break;
        case "headband":
          put(new THREE.TorusGeometry(0.57, 0.04, 8, 40), 0, 0.60, 0, Math.PI / 2 - 0.15, 1, 0.86, 1);
          break;
        case "flower":
          for (let i = 0; i < 5; i++) put(new THREE.SphereGeometry(0.055, 10, 8), 0.46 + 0.065 * Math.cos(i * 1.26), 0.62 + 0.065 * Math.sin(i * 1.26), 0.16);
          put(new THREE.SphereGeometry(0.045, 10, 8), 0.46, 0.62, 0.18).material = charToonMat({ color: "#ffd84a", shadeFloor: 0.88 });
          break;
      }
    }

    if (spec.towel) {
      const tm = charToonMat({ color: spec.towel, shadeFloor: 0.78, side: THREE.DoubleSide });
      const tb = this.torsoBot(), th = (L.torsoTop - L.torsoBot) * k, rr = L.torsoR * (spec.build ?? 1), x = -rr * 0.56;
      const zf = rr * 0.82 + 0.04 + (spec.belly ?? 0) * 0.05;
      const path = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, tb + th * 0.42, zf), new THREE.Vector3(x, tb + th * 0.80, zf * 0.92),
        new THREE.Vector3(x * 0.95, tb + th * 0.98, zf * 0.45), new THREE.Vector3(x * 0.95, tb + th * 1.03, 0),
        new THREE.Vector3(x * 0.95, tb + th * 0.98, -zf * 0.45), new THREE.Vector3(x, tb + th * 0.80, -zf * 0.92),
        new THREE.Vector3(x, tb + th * 0.48, -zf),
      ]);
      const N = 24, wd = 0.11, pos: number[] = [], idx: number[] = [];
      for (let i = 0; i <= N; i++) {
        const u = i / N, c = path.getPoint(u);
        for (const sgn of [-1, 1]) pos.push(c.x + sgn * wd, c.y, c.z);
        if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
      const tw = new THREE.Mesh(g, tm); tw.name = "towel"; this.body.add(tw);
      const inkM = new THREE.MeshBasicMaterial({ color: INK });
      for (const sgn of [-1, 1]) {
        const side = new THREE.CatmullRomCurve3(path.getPoints(N).map((p) => new THREE.Vector3(p.x + sgn * wd, p.y, p.z)));
        this.body.add(new THREE.Mesh(new THREE.TubeGeometry(side, N, 0.012, 5), inkM));
      }
    }
    if (spec.bag) {
      const bm = charToonMat({ color: spec.bag, shadeFloor: 0.76 });
      const tb = this.torsoBot(), th = (L.torsoTop - L.torsoBot) * this.kidK, r = L.torsoR * (spec.build ?? 1);
      const strap = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new THREE.Vector3(-r * 0.74, tb + th * 0.88, 0.06),
        new THREE.Vector3(0, tb + th * 0.54, r * 0.94 + 0.04 + (spec.belly ?? 0) * 0.08),
        new THREE.Vector3(r * 0.88, tb + th * 0.24, 0.12),
      ]), 16, 0.024, 6), bm);
      const pouch = withOutline(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.09), bm), OUTLINE_W * 0.65);
      pouch.position.set(r * 0.94, tb + th * 0.20, 0.12); pouch.rotation.y = 0.6;
      this.body.add(strap, pouch);
    }
    if (spec.cane) {
      this.cane = withOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1, 8).translate(0, -0.5, 0), charToonMat({ color: "#8a5630", shadeFloor: 0.76 })), OUTLINE_W * 0.55);
      this.body.add(this.cane);
    }
    if (spec.earrings) for (const s of [-1, 1]) {
      const ring = withOutline(new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 8, 20), charToonMat({ color: "#f6c844", shadeFloor: 0.88 })), 0.012);
      ring.position.set(s * 0.56, 0.20, 0.04); ring.rotation.y = Math.PI / 2; this.head.add(ring);
    }

    // limbs (smooth curved ink tubes + mitten hands + sleek tapered flat cartoon feet)
    for (let i = 0; i < 2; i++) {
      const arm = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.limb);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(L.handR, 16, 12), this.mats.limb);
      hand.scale.set(1.05, 1.12, 0.85);
      this.body.add(arm, hand);
      this.arms.push({ mesh: arm, hand });
      const leg = new THREE.Mesh(new THREE.BufferGeometry(), this.mats.limb);
      const foot = new THREE.Mesh(FOOT_GEO, this.mats.limb);
      this.body.add(leg, foot);
      this.legs.push({ mesh: leg, foot });
    }

    // fx: hand-drawn curved 4-point sparkles (sup2/sup4) + glossy blue sweat teardrop (mov2/mov3)
    const spark = sparkleTexture();
    for (let i = 0; i < 5; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: spark, depthWrite: false, transparent: true }));
      s.visible = false; this.head.add(s); this.fxSparkles.push(s);
    }
    this.fxSweat = withOutline(new THREE.Mesh(new THREE.SphereGeometry(0.058, 16, 12), charToonMat({ color: "#7cd8ff", shadeFloor: 0.90 })), 0.016);
    this.fxSweat.scale.set(0.78, 1.28, 0.5); this.fxSweat.visible = false; this.head.add(this.fxSweat);

    this.root.traverse((o) => {
      if ((o as THREE.Mesh).isMesh && !o.name.endsWith("_outline") && o.name !== "contact_shadow") {
        o.castShadow = true; o.receiveShadow = true;
      }
    });
    this.update({ t: 0 });
  }

  private torsoBot() { return (this.spec.kid ? L.torsoBot * 0.80 : L.torsoBot) + this.lift; }
  private headBot() { return this.torsoBot() + (L.headBot - L.torsoBot) * this.kidK; }

  setLayer(layer: number) { this.root.traverse((o) => { o.layers.set(layer); }); }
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
    const bob = walking ? 0.038 * Math.abs(Math.sin(ph * 2 * Math.PI)) : idle;
    this.body.position.y = bob * this.hh;
    this.body.rotation.x = (walking ? 0.13 : 0.01 * Math.sin(t * 1.3 + seed)) + (this.spec.age === "senior" ? 0.07 : 0);
    this.body.rotation.z = walking ? 0.032 * Math.sin(ph * 2 * Math.PI) : 0.012 * Math.sin(t * 1.7 + seed * 3);

    // --- head ---
    const talkBob = st.talking ? 0.042 * Math.sin(t * 9.5 + seed * 5) : 0;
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
      const sh = new THREE.Vector3(side * L.shoulderX * (this.spec.build ?? 1), this.torsoBot() + (L.shoulderY - L.torsoBot) * k, 0.06);
      const [hand, elbow] = armPose(g, side, t, walking ? ph : null, this.torsoBot(), k);
      this.arms[s].mesh.geometry.dispose();
      this.arms[s].mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([sh, elbow, hand]), 20, L.armR, 8, false);
      this.arms[s].hand.position.copy(hand);
      if (s === 1 && this.cane) {
        const foot = new THREE.Vector3(hand.x + 0.08, L.footY, hand.z + 0.12);
        this.cane.position.copy(hand); this.cane.scale.set(1, hand.distanceTo(foot), 1);
        this.cane.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), foot.clone().sub(hand).normalize());
      }
    }

    // --- legs ---
    for (let s = 0; s < 2; s++) {
      const side = s === 0 ? -1 : 1;
      const p = ph + (s === 0 ? 0 : 0.5);
      const swing = walking ? Math.cos(p * 2 * Math.PI) : 0;
      const lift = walking ? Math.max(0, Math.sin(p * 2 * Math.PI)) : 0;
      const stride = 0.24 * k;
      const hip = new THREE.Vector3(side * L.hipX, L.hipY * (this.spec.kid ? 0.80 : 1) + this.lift, 0);
      const ankle = new THREE.Vector3(side * L.hipX * 1.06, L.ankleY + 0.16 * lift, stride * swing);
      const knee = hip.clone().lerp(ankle, 0.5).add(new THREE.Vector3(side * 0.018, 0, 0.055 + 0.14 * lift));
      this.legs[s].mesh.geometry.dispose();
      this.legs[s].mesh.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([hip, knee, ankle]), 16, L.legR, 8, false);
      this.legs[s].foot.position.set(ankle.x, ankle.y - 0.042, ankle.z);
      this.legs[s].foot.rotation.set(walking ? -0.35 * lift : 0, side * 0.22, 0);
    }
    if (walking) this.body.position.z = -0.03 * this.hh;

    // --- fx ---
    const sp = st.sparkle ?? (expr === "excited" ? 1 : 0);
    const sparkSpots: [number, number, number][] = [[-0.84, 0.62, 0.15], [0.84, 0.68, 0.15], [-0.72, 0.96, 0.12], [0.76, 0.22, 0.15], [0.64, 1.02, 0.10]];
    this.fxSparkles.forEach((s, i) => {
      const life = sp > 0 ? popScale(((t * 1.3 + i * 0.37) % 1.4) / 0.25) : 0;
      s.visible = life > 0.01;
      const [sx, sy, sz] = sparkSpots[i];
      s.position.set(sx, sy, sz);
      s.scale.setScalar(0.24 * life * sp * (0.65 + 0.55 * hash(i + 3)));
    });
    const sw = st.sweat ?? (expr === "worried" ? 1 : 0);
    this.fxSweat.visible = sw > 0;
    if (sw > 0) { const d = (t * 0.6) % 1; this.fxSweat.position.set(0.44, 0.64 - 0.24 * d, 0.32); }
  }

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
function talkMouth(e: Expr, t: number, seed: number): Mouth {
  const slot = Math.floor(t * 12);
  const r = hash(slot * 1.7 + seed * 31);
  const open: Mouth[] =
    e === "excited" || e === "laugh" ? ["laughOpen", "grin", "a", "laughOpen"]
      : e === "smug" ? ["smirk", "e", "a", "smirk"]
      : e === "annoyed" ? ["e", "flat", "a", "o"]
      : ["a", "o", "e", "a", "closed", "smile"];
  return open[Math.floor(r * open.length)];
}
function popScale(u: number) { if (u <= 0) return 0; if (u < 0.5) return 2.4 * u; if (u < 1) return 1.2 - 0.4 * (u - 0.5); if (u < 4) return 1; if (u < 4.6) return 1 - (u - 4) / 0.6; return 0; }

function armPose(g: Gesture, side: number, t: number, walkPh: number | null, torsoBot: number, k: number): [THREE.Vector3, THREE.Vector3] {
  const V = (x: number, y: number, z: number) => new THREE.Vector3(x, torsoBot + (y - 0.50) * k, z);
  const right = side < 0;
  let hand: THREE.Vector3, elbow: THREE.Vector3;
  switch (g) {
    case "armUp": case "wave":
      if (right) { const w = g === "wave" ? 0.08 * Math.sin(t * 12) : 0.015 * Math.sin(t * 20); hand = V(side * 0.46 + w, 2.18, 0.12); elbow = V(side * 0.66, 1.62, 0.08); break; }
      hand = V(side * 0.45, 0.86, 0.10); elbow = V(side * 0.56, 1.06, 0.05); break;
    case "hips":
      hand = V(side * 0.34, 0.86, 0.24); elbow = V(side * 0.74, 1.06, 0.04); break;
    case "armsOut":
      hand = V(side * 0.98, 1.42 + 0.03 * Math.sin(t * 4), 0.22); elbow = V(side * 0.68, 1.18, 0.14); break;
    case "shrug":
      hand = V(side * 0.72, 1.28, 0.26); elbow = V(side * 0.62, 0.96, 0.12); break;
    case "point":
      if (right) { hand = V(side * 0.34, 1.32, 0.76); elbow = V(side * 0.50, 1.16, 0.36); break; }
      hand = V(side * 0.45, 0.86, 0.10); elbow = V(side * 0.56, 1.06, 0.05); break;
    case "chest":
      if (right) { hand = V(side * 0.04, 1.14, 0.44); elbow = V(side * 0.48, 1.02, 0.30); break; }
      hand = V(side * 0.45, 0.86, 0.10); elbow = V(side * 0.56, 1.06, 0.05); break;
    case "hold":
      hand = V(side * 0.16, 1.04, 0.52); elbow = V(side * 0.50, 1.02, 0.30); break;
    default: {
      const sw = walkPh !== null ? 0.14 * Math.cos((walkPh + (side < 0 ? 0.5 : 0)) * 2 * Math.PI) : 0.01 * Math.sin(t * 2 + side);
      hand = V(side * 0.46, 0.80, 0.09 + sw); elbow = V(side * 0.54, 1.04, 0.04 + sw * 0.5);
    }
  }
  return [hand, elbow];
}

/** Hand-drawn curved 4-point sparkle star with warm yellow fill and bold dark outline (matches sup2/sup4) */
function sparkleTexture() {
  const { ctx, tex } = canvasTex(128, 128);
  ctx.translate(64, 64);
  ctx.rotate(-0.14);
  ctx.beginPath();
  ctx.moveTo(0, -52);
  ctx.quadraticCurveTo(6, -8, 52, 0);
  ctx.quadraticCurveTo(6, 8, 0, 52);
  ctx.quadraticCurveTo(-6, 8, -52, 0);
  ctx.quadraticCurveTo(-6, -8, 0, -52);
  ctx.closePath();
  ctx.fillStyle = "#fff18a"; ctx.fill();
  ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.strokeStyle = INK; ctx.stroke();
  return tex;
}

// ---------------- our own cast examples (story-driven; NEVER rely on the reference's characters or outfits) ----------------
export const PRESETS: Record<string, CharSpec> = {
  boyet: {
    name: "Tito Boyet", height: 1.62, skin: "#e4b282", stubble: true, build: 1.06,
    hair: { style: "scallop", color: "#1d181c" },
    outfit: { top: "polo", color: "#f2c94c", pattern: "hstripes", accent: "#d49e2a", pants: "#465c78", belt: true, pocketPen: true },
  },
  nora: {
    name: "Tita Nora", height: 1.55, skin: "#eac090", blush: true, lashes: true, earrings: true,
    hair: { style: "bun", color: "#1d181c" },
    outfit: { top: "apron", color: "#52b892", pattern: "dots", accent: "#ffffff", apron: "#fff7ea", pants: "#385a82" },
  },
  cora: {
    name: "Aling Cora", height: 1.50, skin: "#d69e6e", glasses: true, blush: true, lashes: true,
    hair: { style: "long", color: "#262024", streak: "#a49ea8" },
    outfit: { top: "duster", color: "#8c66c8", pattern: "floral", accent: "#f6a6c8" },
  },
  tambay: {
    name: "Tambay Jun", height: 1.64, skin: "#c88e5a", chinStubble: true,
    hair: { style: "sidepart", color: "#1d181c" },
    outfit: { top: "jersey", color: "#2d82d6", accent: "#ffffff", number: "23", pants: "#282832" },
  },
  bunso: {
    name: "Bunso", kid: true, height: 1.02, skin: "#ecc092", blush: true, bigEyes: true,
    hair: { style: "pigtails", color: "#1d181c" },
    outfit: { top: "tee", color: "#ff8c52", pattern: "vstripes", accent: "#ffe074", pants: "#385a82", skirt: true, pleats: true },
  },
};
