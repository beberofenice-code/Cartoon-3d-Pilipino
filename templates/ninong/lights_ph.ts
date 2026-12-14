// Tropical Philippine light presets for the Ninong look (references/NINONG_STYLE_BIBLE.md section 3).
// Copy this file next to lights.ts in src/videos/<name>/ (the bridge template folder), then use
// `LIGHTS_PH[loc.light]` instead of `LIGHTS[shot.light]` in world.ts, cast.ts and Bridge.tsx.
// The fields mean the same as in lights.ts. These are starting values: tune them on renders against
// references/ninong/img/ with the look-match loop in SKILL.md.
import type { LightPreset, WorldLook } from "./lights";

export type LightPH = "noon" | "afternoon" | "golden" | "interior" | "night";

export const LIGHTS_PH: Record<LightPH, LightPreset> = {
  // high tropical sun, short hard shadows, deep blue sky that stays blue to the horizon, almost no haze
  noon: {
    az: 60, el: 65,
    lit: [1.62, 1.55, 1.4], shade: [0.42, 0.4, 0.46], lift: [0.06, 0.06, 0.09], lambert: 0.3, sideK: 0.86, term: 0.18,
    charTint: [1.0, 0.97, 0.93], charShade: 0.9, charGrad: 0.06, bodyGrad: 0.18, sideTint: [0.95, 0.93, 0.97],
    blob: [0.6, 0.56, 0.52], actorShadow: true,
    top: "#1e8de4", hor: "#3fa0f3", skyCurve: [0.0, 0.4, 0.5], fog: "#8cc4f2", fogNear: 60, fogFar: 450, sunDisc: "#000000",
    sunCol: "#fff6e6", sunI: 3.0, sky: "#d6ecff", ground: "#e8c98a", hemiI: 0.6,
    bias: -0.00025, normalBias: 0.015,
  },
  // mid-afternoon: warmer key, longer shadows, peach on the ground
  afternoon: {
    az: 70, el: 32,
    lit: [1.65, 1.42, 1.12], shade: [0.34, 0.31, 0.42], lift: [0.06, 0.05, 0.1], lambert: 0.33, sideK: 0.84, term: 0.18,
    charTint: [1.0, 0.92, 0.84], charShade: 0.88, charGrad: 0.08, bodyGrad: 0.2, sideTint: [0.93, 0.88, 0.95],
    blob: [0.62, 0.56, 0.58], actorShadow: true,
    top: "#2a86d6", hor: "#9fcaf0", skyCurve: [0.0, 0.5, 0.6], fog: "#b9d6ef", fogNear: 45, fogFar: 380, sunDisc: "#000000",
    sunCol: "#ffe2bc", sunI: 3.2, sky: "#dfe8ff", ground: "#d8b07a", hemiI: 0.55,
    bias: -0.0003, normalBias: 0.02,
  },
  // sunset over the barangay: orange key, violet shadows, rim light on the cards
  golden: {
    az: 10, el: 9,
    lit: [1.55, 0.82, 0.38], shade: [0.2, 0.18, 0.34], lift: [0.05, 0.05, 0.16], lambert: 0.35, sideK: 0.82, term: 0.08,
    charTint: [1.0, 0.8, 0.6], charShade: 0.88, charGrad: 0.1, bodyGrad: 0.24, sideTint: [0.86, 0.8, 0.95],
    blob: [0.72, 0.7, 0.88], actorShadow: true,
    top: "#5d5aa8", hor: "#ffb45e", skyCurve: [0.05, 0.6, 1.0], fog: "#f2a87a", fogNear: 50, fogFar: 360, sunDisc: "#ffd29a",
    sunCol: "#ffa552", sunI: 5.0, sky: "#e0a8b8", ground: "#8a6458", hemiI: 0.5,
    bias: -0.0006, normalBias: 0.03,
  },
  // porch / sala / palengke: flat soft light, walls keep their own colour, a faint mint bounce, no blue cast
  interior: {
    az: 110, el: 40,
    lit: [1.3, 1.28, 1.2], shade: [0.62, 0.64, 0.62], lift: [0.08, 0.1, 0.08], lambert: 0.2, sideK: 0.92, term: 0.3,
    charTint: [1.0, 0.98, 0.95], charShade: 0.94, charGrad: 0.05, bodyGrad: 0.14, sideTint: [0.97, 0.99, 0.97],
    blob: [0.55, 0.55, 0.52], actorShadow: false,
    top: "#3c97e6", hor: "#8ec6f2", skyCurve: [0.0, 0.5, 0.6], fog: "#a7d3f2", fogNear: 40, fogFar: 300, sunDisc: "#000000",
    sunCol: "#fff8ec", sunI: 1.6, sky: "#e8f4ea", ground: "#c9b48a", hemiI: 0.9,
    bias: -0.0003, normalBias: 0.02,
  },
  // "Kinagabihan": navy sky, cool moon key, warm practicals (parol, string lights, table bulbs) carry the scene.
  // Give the practicals HDR emissive (>1) so bloom (threshold 1.0) picks only them.
  night: {
    az: 140, el: 35,
    lit: [0.42, 0.48, 0.78], shade: [0.12, 0.13, 0.26], lift: [0.04, 0.05, 0.14], lambert: 0.35, sideK: 0.8, term: 0.12,
    charTint: [0.78, 0.76, 0.9], charShade: 0.82, charGrad: 0.12, bodyGrad: 0.28, sideTint: [1.0, 0.82, 0.62],
    blob: [0.5, 0.5, 0.7], actorShadow: false,
    top: "#0e1436", hor: "#2c3a74", skyCurve: [0.0, 0.5, 0.8], fog: "#24305e", fogNear: 30, fogFar: 260, sunDisc: "#000000",
    sunCol: "#9fb4ff", sunI: 0.9, sky: "#34407a", ground: "#2a2230", hemiI: 0.35,
    bias: -0.0004, normalBias: 0.02,
  },
};

const water = { near: "#22a7b6", mid: "#167fb2", far: "#1a5596", crest: "#7ddfe8", trough: "#0e4a80", glint: "#ffffff", shade: [0.5, 0.56, 0.72] as [number, number, number] };

export const LOOK_PH: Record<LightPH, WorldLook> = {
  noon: {
    sky: { c: ["#3fa0f3", "#3599f3", "#2a92ec", "#1e8de4", "#157fd6"], e: [0, 3, 8, 16, 40] },
    water, cloud: { lit: "#ffffff", mid: "#eef3fb", shade: "#cfdcf2" }, bounce: [0.02, 0.02, 0], sat: 1.15,
  },
  afternoon: {
    sky: { c: ["#9fcaf0", "#7ab6ec", "#509fe2", "#3a92dc", "#2a86d6"], e: [0, 3, 8, 16, 40] },
    water, cloud: { lit: "#fffaf0", mid: "#f0e8e4", shade: "#c8cbe4" }, bounce: [0.03, 0.02, 0], sat: 1.12,
  },
  golden: {
    sky: { c: ["#ffb45e", "#f99a64", "#e48474", "#a874a0", "#5d5aa8"], e: [0, 4, 10, 20, 40] },
    water: { ...water, near: "#1e3a6e", mid: "#355f96", far: "#d4a48e", crest: "#d9a088", glint: "#ffe2b0" },
    cloud: { lit: "#ffd2a8", mid: "#f2a08f", shade: "#a98fc4" }, bounce: [0.04, 0.02, 0], sat: 1.1,
  },
  interior: {
    sky: { c: ["#8ec6f2", "#6eb4ee", "#55a6ea", "#4a9de8", "#3c97e6"], e: [0, 3, 8, 16, 40] },
    water, cloud: { lit: "#ffffff", mid: "#eef3fb", shade: "#d6e0f2" }, bounce: [0.02, 0.05, 0.03], sat: 1.12,
  },
  night: {
    sky: { c: ["#2c3a74", "#24306a", "#1a2452", "#141c44", "#0e1436"], e: [0, 3, 8, 16, 40] },
    water: { ...water, near: "#10204a", mid: "#0c1838", far: "#1a2858", crest: "#4a6aa8", trough: "#060c22", glint: "#ffd890" },
    cloud: { lit: "#5a6aa0", mid: "#3e4c80", shade: "#262f5c" }, bounce: [0.05, 0.03, 0], sat: 1.05,
  },
};
