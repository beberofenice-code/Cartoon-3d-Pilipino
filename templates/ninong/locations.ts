// Barangay location presets for the Ninong look, plus the two place checks:
//   1. checkUnique(): HARD RULE, across videos. Every new video must be set in places no earlier video used
//      (LEDGER.json at the skill root lists the places of every finished video, the reference included).
//   2. checkRoute(): advice within one video (move around: several places, time-of-day changes).
// See references/LOCATIONS.md. Copy this file to src/videos/<name>/, add `loc: LocId` to each ShotDef in story.ts,
// and build one set per used location in build.ts (each set at its own world offset `origin`, so the sets never
// overlap and the sight-line culler only sees one set per shot).
import type { LightPH } from "./lights_ph";

export type LocId =
  | "bahay_harap" | "dirty_kitchen" | "kalye" | "gate" | "bakuran" | "sala" | "sari_sari"
  | "basketball" | "palengke" | "jeepney_stop" | "simbahan" | "bukid" | "dalampasigan" | "plaza_gabi"
  | "panaderya" | "karinderya" | "barberya" | "silid_aralan" | "barangay_hall" | "health_center"
  | "tricycle_terminal" | "pantalan" | "ilog" | "talon" | "hagdan_palayan" | "bundok" | "palaisdaan"
  | "niyugan" | "sementeryo" | "perya" | "bus_terminal" | "rooftop" | "condo" | "construction"
  | "resort" | "ospital" | "bahay_kubo" | "covered_court" | "piyesta_kalye" | "tulay_kawayan";

export type Location = {
  id: LocId;
  name: string;                         // Filipino name, for scripts and notes
  indoor: boolean;                      // shaded / interior place
  street: boolean;                      // outdoor street / road place
  light: LightPH;                       // default light; a shot may override it
  origin: [number, number, number];     // world offset of this set (sets are 250 m apart)
  palette: Record<string, string>;      // albedo targets for paint.ts / build.ts (on-screen colours)
  props: string[];                      // what build.ts must place for the place to read at a glance
  background: string[];                 // far layers: sky, hills, palms, bunting...
  camHeight: [number, number];          // typical lens height range in metres
};

// Occasion decor (Christmas lights, parol, fiesta banderitas, Undas candles) comes from the video's `occasion`,
// not from the place, so the same kind of street can still look different from one video to the next.
const BG_TOWN = ["blue sky + puffy flat clouds", "green rolling-hill silhouette #5fbf7a", "coconut palms", "banana plants", "power pole + wires"];

const BASE: Partial<Record<LocId, Location>> = {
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


type Def = [name: string, indoor: boolean, street: boolean, light: LightPH, palette: Record<string, string>, props: string[], background: string[], cam: [number, number]];
const EXTRA: Partial<Record<LocId, Def>> = {
  panaderya: ["Panaderya", true, false, "interior", { wall: "#f4d9a8", shelf: "#b07a44", glass: "#cfe8ee", sign: "#d8482e" }, ["glass display case of pandesal and ensaymada", "brown paper bags", "wood-fired oven", "flour sacks"], ["street through the open front"], [1.1, 1.6]],
  karinderya: ["Karinderya", true, false, "interior", { wall: "#ffd36a", table: "#e8483a", pots: "#c9ced6", floor: "#d8c4a0" }, ["row of covered pots (ulam)", "long bench + oilcloth tables", "rice in a big kaldero", "electric fan", "hand-written menu board (own text)"], ["street through the open front"], [1.0, 1.5]],
  barberya: ["Barberya", true, false, "interior", { wall: "#7fd0e0", chair: "#d8382e", mirror: "#dfeff4", floor: "#f2f2f2" }, ["old barber chair", "big mirror", "comb jar with blue liquid", "price list (own text)", "radio"], ["window to the street"], [1.0, 1.5]],
  silid_aralan: ["Silid-aralan", true, false, "interior", { wall: "#f6e7a8", board: "#2f6a4a", desk: "#c08a50", floor: "#b8b0a0" }, ["green chalkboard", "wooden armchairs in rows", "teacher's table", "flag and alphabet posters", "electric fans"], ["windows with louvres, school yard"], [1.0, 1.6]],
  barangay_hall: ["Barangay hall", false, true, "noon", { wall: "#ffffff", trim: "#2f7fd0", roof: "#c0392b", flagpole: "#d8d8d8" }, ["one-storey hall with blue trim", "flagpole", "tarp board (own text)", "monobloc chairs", "tanod outpost"], BG_TOWN, [1.2, 2.4]],
  health_center: ["Health center", true, false, "interior", { wall: "#e8f4ee", bench: "#2f9a7a", floor: "#e0e0e0", poster: "#ffd36a" }, ["waiting benches", "weighing scale", "health posters (own text)", "queue number sign"], ["window to the yard"], [1.0, 1.5]],
  tricycle_terminal: ["Paradahan ng tricycle", false, true, "noon", { trike: "#d83a2e", sidecar: "#2f7fd0", road: "#8a8a88", shed: "#f6d178" }, ["row of decorated tricycles", "waiting shed", "TODA sign (own name)", "drivers playing cards"], BG_TOWN, [1.0, 2.0]],
  pantalan: ["Pantalan", false, true, "noon", { pier: "#a8a29a", ferry: "#ffffff", ferryAccent: "#2f7fd0", sea: "#1e9ab8" }, ["concrete pier", "small passenger ferry (own name)", "rope bollards", "porters with bags", "ticket booth"], ["sea horizon", "islands"], [1.2, 3.0]],
  ilog: ["Ilog", false, false, "afternoon", { water: "#4aa8a0", rock: "#a89a80", bamboo: "#c8b060", bank: "#5fae5a" }, ["bamboo raft", "river rocks", "laundry on a rock", "bamboo grove"], ["hills", "palms"], [0.8, 2.0]],
  talon: ["Talon", false, false, "noon", { water: "#8ad8e8", pool: "#2fa0b0", rock: "#6a7a70", jungle: "#2f8a4a" }, ["waterfall", "deep pool", "mossy rocks", "ferns", "bamboo hut for rent"], ["jungle"], [1.0, 3.0]],
  hagdan_palayan: ["Hagdan-hagdang palayan", false, false, "golden", { paddy: "#8ad05a", wall: "#8a7a5a", mountain: "#3f7a5a", hut: "#a88050" }, ["rice terraces with stone walls", "native hut with a steep roof", "narrow footpath"], ["misty mountains"], [1.2, 6.0]],
  bundok: ["Bundok / pine trail", false, true, "afternoon", { pine: "#2f6a4a", trail: "#b08a5a", sky: "#7ab6ec", fog: "#d8e4ea" }, ["pine trees", "zigzag road", "strawberry stall", "cold fog layer"], ["mountain ridges"], [1.2, 4.0]],
  palaisdaan: ["Palaisdaan", false, false, "golden", { water: "#7aa89a", dike: "#9a8058", hut: "#b89060", net: "#2a2a2a" }, ["fishpond with dikes", "bamboo stilt hut", "bamboo fence (baklad)", "small banca"], ["flat horizon", "mangroves"], [1.2, 4.0]],
  niyugan: ["Niyugan", false, false, "noon", { trunk: "#a88a5a", leaf: "#4aa04a", ground: "#c8b070", copra: "#e8d8a8" }, ["rows of coconut trees", "climber with a bolo", "copra drying racks", "carabao cart"], ["hills"], [1.2, 3.0]],
  sementeryo: ["Sementeryo (Undas)", false, false, "night", { tomb: "#e8e4dc", candle: "#ffd890", flowers: "#ffd36a", ground: "#4a4a40" }, ["painted tombs", "hundreds of lit candles (HDR)", "flowers", "families with food on mats"], ["navy sky", "trees"], [1.0, 2.5]],
  perya: ["Perya", false, true, "night", { wheel: "#ff5a5a", lights: "#ffd890", tent: "#2f7fd0", ground: "#5a4a40" }, ["small ferris wheel with bulbs (HDR)", "color game table", "cotton candy stall", "string bulbs"], ["navy sky"], [1.0, 3.0]],
  bus_terminal: ["Bus terminal", false, true, "noon", { bus: "#ffffff", busStripe: "#2fa04a", road: "#7f8288", roof: "#c9ced6" }, ["provincial bus (own company name)", "vendors with buko and chicharon", "luggage piles", "route signs (own text)"], ["city edge"], [1.2, 2.5]],
  rooftop: ["Rooftop sa siyudad", false, false, "golden", { floor: "#a8a29a", tank: "#2f7fd0", city: "#8a8aa8", laundry: "#f2f2f2" }, ["blue water tanks", "laundry lines", "plastic chairs", "city skyline in haze"], ["city skyline", "sunset"], [1.2, 3.0]],
  condo: ["Condo unit", true, false, "interior", { wall: "#f2efe8", floor: "#c8a880", sofa: "#5a6a8a", window: "#a8c8e8" }, ["small sofa", "kitchenette", "rice cooker", "window to towers"], ["tower windows"], [1.0, 1.5]],
  construction: ["Construction site", false, true, "noon", { hollowBlock: "#a8a8a0", rebar: "#8a4a2a", cement: "#c8c4bc", helmet: "#ffd36a" }, ["hollow-block walls half built", "bamboo scaffolding", "cement mixer", "sand pile", "hard hats"], BG_TOWN, [1.0, 3.0]],
  resort: ["Resort", false, false, "noon", { pool: "#3ac8e0", tile: "#ffffff", cottage: "#b88a50", umbrella: "#ff7a5a" }, ["swimming pool", "nipa cottages for rent", "videoke machine", "inflatable rings"], ["palms", "hills"], [1.0, 2.5]],
  ospital: ["Ospital", true, false, "interior", { wall: "#dff0ea", bed: "#ffffff", curtain: "#8ac8c0", floor: "#d0d0d0" }, ["hospital bed", "IV stand", "curtain rail", "monobloc chair for the bantay", "fruit basket"], ["window"], [1.0, 1.5]],
  bahay_kubo: ["Loob ng bahay kubo", true, false, "interior", { bamboo: "#d8b870", nipa: "#a88a50", mat: "#c8a870", shadow: "#6a5030" }, ["bamboo slat floor", "banig mat", "kerosene lamp", "clay pot", "window prop stick"], ["rice field through the window"], [0.9, 1.4]],
  covered_court: ["Covered court", true, false, "interior", { floor: "#3a7aa8", lines: "#ffffff", roof: "#c9ced6", stage: "#d83a2e" }, ["stage with a tarp (own text)", "rows of monobloc chairs", "sound system", "basketball rings folded up"], ["open sides to the street"], [1.2, 3.5]],
  piyesta_kalye: ["Piyesta sa kalye", false, true, "afternoon", { arch: "#ffd36a", bunting: "#ff5a8a", road: "#d8c4a0", banner: "#2fa04a" }, ["bamboo welcome arch", "dense banderitas overhead", "food tables in front of houses", "marching band"], BG_TOWN, [1.2, 3.0]],
  tulay_kawayan: ["Tulay na kawayan", false, false, "afternoon", { bamboo: "#c8b060", rope: "#8a6a40", water: "#4aa8a0", bank: "#5fae5a" }, ["swaying bamboo footbridge", "river below", "kids crossing", "bamboo grove"], ["hills", "palms"], [1.0, 3.0]],
};

/** All places, with world origins assigned 250 m apart in catalogue order. */
export const LOCATIONS = (() => {
  const all: Partial<Record<LocId, Location>> = { ...BASE };
  for (const [id, d] of Object.entries(EXTRA) as [LocId, Def][]) {
    all[id] = { id, name: d[0], indoor: d[1], street: d[2], light: d[3], origin: [0, 0, 0], palette: d[4], props: d[5], background: d[6], camHeight: d[7] };
  }
  (Object.keys(all) as LocId[]).forEach((id, i) => { all[id]!.origin = [i * 250, 0, 0]; });
  return all as Record<LocId, Location>;
})();

// ---------- 1. HARD RULE: every video gets new places (LEDGER.json) ----------
export type LedgerEntry = {
  title: string; date: string; kind: "reference" | "ours";
  places: string[];                     // LocIds (or free names for non-barangay videos)
  region: string;                       // e.g. "Luzon town", "Cordillera", "Cebu coast", "Metro Manila"
  occasion: string;                     // e.g. "Pasko", "Piyesta", "Undas", "Graduation", "ordinary day"
};
export type Ledger = { videos: LedgerEntry[] };
export type Check = { errors: string[]; warnings: string[] };

/** Errors if any place of the new video was already used by a finished video; warnings if the region + occasion
 *  repeat. Run before any stills; register the video with templates/scripts/ledger.py add after the final render. */
export function checkUnique(places: LocId[], ledger: Ledger, meta: { region: string; occasion: string }): Check {
  const errors: string[] = [], warnings: string[] = [];
  for (const p of new Set(places)) {
    const prev = ledger.videos.filter((v) => v.places.includes(p));
    if (prev.length) errors.push(`${p} was already used in: ${prev.map((v) => `"${v.title}"`).join(", ")}. Pick a new place.`);
  }
  for (const v of ledger.videos) {
    if (v.region.toLowerCase() === meta.region.toLowerCase() && v.occasion.toLowerCase() === meta.occasion.toLowerCase())
      warnings.push(`same region + occasion as "${v.title}" (${v.region}, ${v.occasion}): change one so the video feels new`);
  }
  const used = new Set(ledger.videos.flatMap((v) => v.places));
  const free = (Object.keys(LOCATIONS) as LocId[]).filter((id) => !used.has(id));
  if (free.length < 8) warnings.push(`only ${free.length} unused catalogue places left: add new places to EXTRA in locations.ts`);
  return { errors, warnings };
}

// ---------- 2. advice within one video (references/LOCATIONS.md) ----------
export const ROUTE_RULES = { minPlaces: 3, maxShare: 0.5, maxStaySec: 20, fps: 30 };

export type RouteShot = { id: number; a: number; b: number; loc: LocId; light?: LightPH };

/** Advice for moving around inside one video (empty = good). Frames are [a, b). These are recommendations;
 *  the hard rule is checkUnique() across videos. */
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
