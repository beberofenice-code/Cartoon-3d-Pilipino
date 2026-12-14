// Barangay location presets for the Ninong look, plus the "don't stick to one place" route checker.
// See references/LOCATIONS.md. Copy this file to src/videos/<name>/, add `loc: LocId` to each ShotDef in story.ts,
// build one set per used location in build.ts (each set at its own world offset `origin`, so the sets never
// overlap and the sight-line culler only sees one set per shot), and call checkRoute(SHOTS) in a test or at startup.
import type { LightPH } from "./lights_ph";

export type LocId =
  | "bahay_harap" | "dirty_kitchen" | "kalye" | "gate" | "bakuran" | "sala" | "sari_sari"
  | "basketball" | "palengke" | "jeepney_stop" | "simbahan" | "bukid" | "dalampasigan" | "plaza_gabi";

export type Location = {
  id: LocId;
  name: string;                         // Filipino name, for scripts and notes
  indoor: boolean;                      // shaded / interior place (rule 5)
  street: boolean;                      // outdoor street / road place (rule 5)
  light: LightPH;                       // default light; a shot may override it
  origin: [number, number, number];     // world offset of this set (keep sets 200 m apart)
  palette: Record<string, string>;      // albedo targets for paint.ts / build.ts (on-screen colours)
  props: string[];                      // what build.ts must place for the place to read at a glance
  background: string[];                 // far layers: sky, hills, palms, bunting...
  camHeight: [number, number];          // typical lens height range in metres
};

const BG_TOWN = ["blue sky + puffy flat clouds", "green rolling-hill silhouette #5fbf7a", "coconut palms", "banana plants", "power pole + wires", "banderitas bunting", "Christmas string lights"];

export const LOCATIONS: Record<LocId, Location> = {
  bahay_harap: {
    id: "bahay_harap", name: "Harap ng bahay", indoor: true, street: false, light: "interior", origin: [0, 0, 0],
    palette: { wall: "#53aa8c", trim: "#29a35a", floor: "#fee2b3", door: "#7a4a2e", grill: "#2a2420" },
    props: ["diamond-lattice window grill", "wooden door + wreath", "wall clock", "December calendar", "potted plants", "monobloc chair"],
    background: ["roof edge with bamboo slats", ...BG_TOWN.slice(0, 3)], camHeight: [1.1, 1.6],
  },
  dirty_kitchen: {
    id: "dirty_kitchen", name: "Dirty kitchen", indoor: true, street: false, light: "interior", origin: [200, 0, 0],
    palette: { wall: "#53aa8c", tile: "#fee2b3", tileAccent: "#29a35a", counter: "#ffe9c3", drum: "#2f7fd0" },
    props: ["tiled counter with leaf/star tiles", "gas stove + kaldero pots", "blue water drum", "tabo + timba", "bamboo shade slats", "hanging ladle"],
    background: ["yellow neighbour wall", "palms"], camHeight: [1.0, 1.5],
  },
  kalye: {
    id: "kalye", name: "Kalye", indoor: false, street: true, light: "noon", origin: [400, 0, 0],
    palette: { house1: "#d4a6d2", house2: "#f6d178", house3: "#53aa8c", house4: "#f2a0b0", roof: "#b13a24", road: "#e4cfb1", slab: "#f0ddbe" },
    props: ["row of 1-2 storey houses in different colours", "red roofs with parol stars", "concrete road with cracks", "teal-capped gate pillars", "parked bike", "sari-sari sign"],
    background: BG_TOWN, camHeight: [1.2, 2.4],
  },
  gate: {
    id: "gate", name: "Gate", indoor: false, street: true, light: "noon", origin: [600, 0, 0],
    palette: { gate: "#9d1011", finial: "#e0b23a", pillar: "#f9e7c8", pillarCap: "#2fa39a", ground: "#f3cc74" },
    props: ["red steel gate with gold spear finials", "pillars with teal caps", "doorbell", "flowering plants", "envelope or note taped to gate"],
    background: ["lilac house behind", ...BG_TOWN], camHeight: [0.9, 1.6],
  },
  bakuran: {
    id: "bakuran", name: "Bakuran / handaan", indoor: false, street: false, light: "noon", origin: [800, 0, 0],
    palette: { ground: "#f3cc74", slab: "#fad495", table: "#fff4dc", cloth: "#29a35a", house: "#52ab89", roof: "#c0392b" },
    props: ["long table with Christmas tablecloth", "plates under plastic covers", "monobloc chairs", "plastic cups + pitcher", "stepping slabs", "Christmas tree"],
    background: ["house front with clock and parol", ...BG_TOWN], camHeight: [1.2, 2.2],
  },
  sala: {
    id: "sala", name: "Sala", indoor: true, street: false, light: "interior", origin: [1000, 0, 0],
    palette: { wall: "#c0fba3", wallShade: "#80b276", bench: "#5e2c1d", floor: "#b23a2a" },
    props: ["wooden bench", "wall clock", "framed family photos", "small TV", "electric fan"],
    background: ["window with grill to the yard"], camHeight: [1.0, 1.4],
  },
  sari_sari: {
    id: "sari_sari", name: "Sari-sari store", indoor: false, street: true, light: "noon", origin: [1200, 0, 0],
    palette: { wall: "#f6d178", grill: "#2fa39a", sign: "#d83a2e", counter: "#9b6a3c" },
    props: ["window-grill counter", "hanging snack strips", "candy jars", "soft-drink bottles in crates", "hand-painted store sign (own name)", "bench outside"],
    background: BG_TOWN, camHeight: [1.1, 1.8],
  },
  basketball: {
    id: "basketball", name: "Basketball court", indoor: false, street: true, light: "afternoon", origin: [1400, 0, 0],
    palette: { court: "#3e8f6a", lines: "#ffffff", ring: "#d8481e", board: "#f4f4f4", shed: "#2f7fd0" },
    props: ["half-court ring on a post", "painted court lines", "waiting shed with barangay tarp (own text)", "ball", "kids"],
    background: BG_TOWN, camHeight: [1.0, 3.0],
  },
  palengke: {
    id: "palengke", name: "Palengke", indoor: true, street: false, light: "interior", origin: [1600, 0, 0],
    palette: { stall: "#2f7fd0", tarp: "#e14b3a", counter: "#d8d0c0", floor: "#8a8a80" },
    props: ["market stalls", "fruit piles", "fish on ice", "hanging bulbs", "weighing scale", "tarp awnings"],
    background: ["more stalls in blur"], camHeight: [1.1, 1.7],
  },
  jeepney_stop: {
    id: "jeepney_stop", name: "Sakayan ng jeep", indoor: false, street: true, light: "noon", origin: [1800, 0, 0],
    palette: { jeep: "#c9ced6", jeepAccent: "#e23b2e", road: "#7f8288", shed: "#f6d178" },
    props: ["colourful jeepney (own design, own route text)", "tricycle", "waiting shed", "road signs (own text)"],
    background: BG_TOWN, camHeight: [1.2, 2.5],
  },
  simbahan: {
    id: "simbahan", name: "Simbahan / plaza", indoor: false, street: true, light: "golden", origin: [2000, 0, 0],
    palette: { stone: "#c9a77c", door: "#5a3a24", plaza: "#d8c4a0", trees: "#3f8f4a" },
    props: ["old stone church front with bell tower", "belen", "plaza benches", "parol on lamp posts", "vendors"],
    background: ["golden sky", "acacia trees"], camHeight: [1.2, 3.0],
  },
  bukid: {
    id: "bukid", name: "Bukid", indoor: false, street: true, light: "golden", origin: [2200, 0, 0],
    palette: { paddy: "#7cc45a", dike: "#a98458", water: "#8ab8d8", hut: "#c8a060", mountain: "#4a8a6a" },
    props: ["rice paddies with dikes", "nipa hut", "carabao", "dirt road", "coconut trees"],
    background: ["mountains", "golden sky"], camHeight: [1.2, 4.0],
  },
  dalampasigan: {
    id: "dalampasigan", name: "Dalampasigan", indoor: false, street: true, light: "noon", origin: [2400, 0, 0],
    palette: { sand: "#f2dca8", sea: "#22a7b6", deep: "#167fb2", boat: "#ffffff", boatAccent: "#e23b2e" },
    props: ["bangka outrigger boats", "nipa cottages", "coconut trees", "fishing nets"],
    background: ["sea horizon", "islands"], camHeight: [1.2, 2.5],
  },
  plaza_gabi: {
    id: "plaza_gabi", name: "Gabi sa bakuran", indoor: false, street: false, light: "night", origin: [2600, 0, 0],
    palette: { ground: "#3a3040", table: "#e8d8b8", house: "#2a4a5a" },
    props: ["lit parol stars (HDR emissive)", "string lights", "table with bulb", "moon", "fireworks sprite (New Year)"],
    background: ["navy sky with stars", "dark hill silhouette"], camHeight: [1.2, 2.2],
  },
};

// ---------- route rules (references/LOCATIONS.md) ----------
export const ROUTE_RULES = { minPlaces: 5, maxShare: 0.3, maxStaySec: 12, fps: 30 };

export type RouteShot = { id: number; a: number; b: number; loc: LocId; light?: LightPH };

/** Returns a list of rule violations (empty = the route is good). Frames are [a, b). */
export function checkRoute(shots: RouteShot[], rules = ROUTE_RULES): string[] {
  const errs: string[] = [];
  if (!shots.length) return ["no shots"];
  const total = shots[shots.length - 1].b - shots[0].a;
  const per = new Map<LocId, number>();
  for (const s of shots) per.set(s.loc, (per.get(s.loc) ?? 0) + (s.b - s.a));

  if (per.size < rules.minPlaces) errs.push(`only ${per.size} places, need >= ${rules.minPlaces}`);
  for (const [loc, n] of per) if (n / total > rules.maxShare)
    errs.push(`${loc} holds ${Math.round((100 * n) / total)} % of the runtime (max ${rules.maxShare * 100} %)`);

  // consecutive stays, and returning to a place straight after leaving it
  let i = 0;
  const stays: { loc: LocId; a: number; b: number }[] = [];
  while (i < shots.length) {
    let j = i;
    while (j + 1 < shots.length && shots[j + 1].loc === shots[i].loc) j++;
    stays.push({ loc: shots[i].loc, a: shots[i].a, b: shots[j].b });
    i = j + 1;
  }
  for (const s of stays) if ((s.b - s.a) / rules.fps > rules.maxStaySec)
    errs.push(`stay at ${s.loc} frames ${s.a}-${s.b} is ${((s.b - s.a) / rules.fps).toFixed(1)} s (max ${rules.maxStaySec} s)`);
  for (let k = 2; k < stays.length; k++) if (stays[k].loc === stays[k - 2].loc && stays[k - 1].b - stays[k - 1].a < rules.fps * 3)
    errs.push(`bounce back to ${stays[k].loc} at frame ${stays[k].a} after < 3 s away`);

  const locs = [...per.keys()].map((l) => LOCATIONS[l]);
  if (!locs.some((l) => l.street)) errs.push("no street / road place");
  if (!locs.some((l) => l.indoor)) errs.push("no indoor / shaded place");
  const lights = new Set(shots.map((s) => s.light ?? LOCATIONS[s.loc].light).filter((l) => l !== "interior"));
  if (lights.size < 2) errs.push("no time-of-day change (use noon → afternoon/golden/night)");
  return errs;
}
