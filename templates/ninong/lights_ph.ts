// Tropical Philippine light presets calibrated to references/ninong/img/*.jpg + night clips (mov_v1/cam8).
// Key findings from pixel measurements of all 19 reference stills:
//   - Median luma Y p50 = 0.58 (0.54-0.79), highlights p95 = 0.90, p05 = 0.12 (no crushed darks except ink).
//   - Even walls in FULL roof shadow stay bright, clean, pastel-saturated (mint wall in shade Y = 0.57!).
//   - Sky stays vivid cerulean blue right down to the horizon (#2a8df2 -> #41a0fe) with almost no milky haze.
//   - Night ("Kinagabihan") pairs a deep navy sky (#081b4b) with warm golden practical lamps around the porch/actors
//     so faces and set props stay warmly lit and legible (Y ~0.40-0.60), while HDR parols and string bulbs bloom.
import type { LightPreset, WorldLook } from "./lights";

export type LightPH = "noon" | "afternoon" | "golden" | "interior" | "night";

/** Per-light stylized cartoon world shading floor + practical lamp settings used by world_ph.ts */
export type WorldLightTune = {
  shadeFloor: number;       // min brightness multiplier on shaded world surfaces (prevents muddy dark walls!)
  sunBoost: number;         // lit-side brightness multiplier
  shadeTint: string;        // cool/warm bounce tint on shadow side
  practicalCol?: string;    // optional warm practical lamp color (night / indoor)
  practicalI?: number;      // practical point light intensity
  practicalDist?: number;   // practical point light reach (m)
};

export const WORLD_TUNE_PH: Record<LightPH, WorldLightTune> = {
  noon:      { shadeFloor: 0.65, sunBoost: 1.14, shadeTint: "#e4f2ff" },
  afternoon: { shadeFloor: 0.60, sunBoost: 1.16, shadeTint: "#f2e6dc" },
  golden:    { shadeFloor: 0.60, sunBoost: 1.24, shadeTint: "#f4d2bc" },
  interior:  { shadeFloor: 0.78, sunBoost: 1.08, shadeTint: "#ecf8f2", practicalCol: "#fff4dc", practicalI: 1.4, practicalDist: 16 },
  night:     { shadeFloor: 0.36, sunBoost: 1.02, shadeTint: "#6882c8", practicalCol: "#ffd484", practicalI: 8.5, practicalDist: 22 },
};

export const LIGHTS_PH: Record<LightPH, LightPreset> = {
  // Bright tropical noon: clean angled sun (el 56, az 46 so front facades glow AND eaves cast crisp diagonal shadows)
  noon: {
    az: 46, el: 56,
    lit: [1.55, 1.50, 1.38], shade: [0.64, 0.65, 0.72], lift: [0.06, 0.06, 0.08], lambert: 0.22, sideK: 0.92, term: 0.16,
    charTint: [1.0, 0.98, 0.95], charShade: 0.92, charGrad: 0.05, bodyGrad: 0.16, sideTint: [0.97, 0.96, 1.0],
    blob: [0.58, 0.54, 0.50], actorShadow: true,
    top: "#1b86ea", hor: "#43a5ff", skyCurve: [0.0, 0.4, 0.55], fog: "#7ec2fb", fogNear: 90, fogFar: 480, sunDisc: "#000000",
    sunCol: "#fff9ee", sunI: 2.35, sky: "#e6f5ff", ground: "#f7d996", hemiI: 1.48,
    bias: -0.00025, normalBias: 0.015,
  },
  // Warm tropical afternoon: longer crisp shadows, sunny peach warmth, bright sky
  afternoon: {
    az: 54, el: 34,
    lit: [1.58, 1.42, 1.18], shade: [0.56, 0.54, 0.68], lift: [0.06, 0.05, 0.09], lambert: 0.25, sideK: 0.90, term: 0.16,
    charTint: [1.0, 0.95, 0.88], charShade: 0.90, charGrad: 0.07, bodyGrad: 0.18, sideTint: [0.96, 0.92, 0.98],
    blob: [0.60, 0.54, 0.56], actorShadow: true,
    top: "#2686df", hor: "#8cc5f5", skyCurve: [0.0, 0.5, 0.65], fog: "#b2d6f5", fogNear: 75, fogFar: 420, sunDisc: "#000000",
    sunCol: "#ffe6c0", sunI: 2.45, sky: "#e8efff", ground: "#f0c686", hemiI: 1.32,
    bias: -0.0003, normalBias: 0.02,
  },
  // Vibrant tropical sunset ("Kinahapunan"): warm golden key, luminous peach-violet shadows (never muddy brown!)
  golden: {
    az: 32, el: 19,
    lit: [1.62, 1.18, 0.78], shade: [0.50, 0.46, 0.66], lift: [0.08, 0.06, 0.14], lambert: 0.26, sideK: 0.88, term: 0.12,
    charTint: [1.0, 0.88, 0.74], charShade: 0.90, charGrad: 0.08, bodyGrad: 0.20, sideTint: [0.94, 0.86, 0.98],
    blob: [0.64, 0.58, 0.76], actorShadow: true,
    top: "#6274be", hor: "#ffd078", skyCurve: [0.04, 0.55, 1.0], fog: "#f6be8e", fogNear: 70, fogFar: 400, sunDisc: "#ffe2a8",
    sunCol: "#ffc074", sunI: 2.55, sky: "#ffd8c8", ground: "#dca07e", hemiI: 1.28,
    bias: -0.0004, normalBias: 0.022,
  },
  // Bright airy porch / sala / shop interior: soft clean daylight, walls keep true bright pastel color, faint mint bounce
  interior: {
    az: 42, el: 44,
    lit: [1.32, 1.30, 1.24], shade: [0.76, 0.78, 0.76], lift: [0.06, 0.08, 0.06], lambert: 0.16, sideK: 0.95, term: 0.26,
    charTint: [1.0, 0.99, 0.96], charShade: 0.95, charGrad: 0.04, bodyGrad: 0.12, sideTint: [0.98, 1.0, 0.98],
    blob: [0.52, 0.52, 0.50], actorShadow: false,
    top: "#2e95ee", hor: "#7ec2f8", skyCurve: [0.0, 0.5, 0.6], fog: "#a8d8f8", fogNear: 60, fogFar: 360, sunDisc: "#000000",
    sunCol: "#fffaf0", sunI: 1.48, sky: "#f2fbf4", ground: "#efd9b2", hemiI: 1.72,
    bias: -0.0003, normalBias: 0.02,
  },
  // "Kinagabihan": rich navy sky + cool moonlight + warm practical porch/stage lamps (applied by applyLight in world_ph.ts)
  night: {
    az: 130, el: 38,
    lit: [0.76, 0.84, 1.05], shade: [0.34, 0.38, 0.58], lift: [0.07, 0.09, 0.18], lambert: 0.28, sideK: 0.86, term: 0.14,
    charTint: [0.88, 0.86, 0.96], charShade: 0.86, charGrad: 0.10, bodyGrad: 0.22, sideTint: [1.0, 0.86, 0.68],
    blob: [0.46, 0.48, 0.66], actorShadow: false,
    top: "#08143a", hor: "#1b2e6e", skyCurve: [0.0, 0.5, 0.85], fog: "#18285c", fogNear: 45, fogFar: 300, sunDisc: "#000000",
    sunCol: "#9cb8ff", sunI: 0.95, sky: "#4e68b4", ground: "#50425c", hemiI: 0.95,
    bias: -0.0004, normalBias: 0.02,
  },
};

const water = { near: "#26b8c8", mid: "#1a8ec4", far: "#1a62a8", crest: "#88ecfa", trough: "#10548e", glint: "#ffffff", shade: [0.55, 0.62, 0.78] as [number, number, number] };

export const LOOK_PH: Record<LightPH, WorldLook> = {
  noon: {
    sky: { c: ["#43a5ff", "#389df8", "#2d94f2", "#228aea", "#187ee0"], e: [0, 3, 8, 16, 40] },
    water, cloud: { lit: "#ffffff", mid: "#f4f8ff", shade: "#dce8f8" }, bounce: [0.02, 0.02, 0], sat: 1.12,
  },
  afternoon: {
    sky: { c: ["#8cc5f5", "#68b0ee", "#489ce8", "#348ee2", "#2686df"], e: [0, 3, 8, 16, 40] },
    water, cloud: { lit: "#fffcf4", mid: "#f6eee8", shade: "#d4d8ee" }, bounce: [0.03, 0.02, 0], sat: 1.10,
  },
  golden: {
    sky: { c: ["#ffd078", "#ffae6e", "#f28e7e", "#a882b4", "#6274be"], e: [0, 4, 10, 20, 40] },
    water: { ...water, near: "#244c84", mid: "#4274b0", far: "#e4b296", crest: "#ebb094", glint: "#ffe8b8" },
    cloud: { lit: "#ffe2bc", mid: "#f8b49c", shade: "#b89ecc" }, bounce: [0.04, 0.02, 0], sat: 1.08,
  },
  interior: {
    sky: { c: ["#7ec2f8", "#62b2f4", "#4aa4f0", "#3a98ec", "#2e95ee"], e: [0, 3, 8, 16, 40] },
    water, cloud: { lit: "#ffffff", mid: "#f4f8ff", shade: "#dce6f6" }, bounce: [0.02, 0.05, 0.03], sat: 1.10,
  },
  night: {
    sky: { c: ["#1b2e6e", "#15255e", "#101e4e", "#0b1842", "#08143a"], e: [0, 3, 8, 16, 40] },
    water: { ...water, near: "#142a5c", mid: "#102048", far: "#1f326a", crest: "#587cc0", trough: "#08102a", glint: "#ffe09a" },
    cloud: { lit: "#4c629e", mid: "#34467c", shade: "#1e2c5a" }, bounce: [0.06, 0.04, 0], sat: 1.06,
  },
};
