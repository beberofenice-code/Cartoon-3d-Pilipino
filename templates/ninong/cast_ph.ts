// Story-driven casting for the Ninong look: the script's cast list decides who appears and what they look like.
//
//   ## Cast                                   (in the script markdown)
//   - Mang Tonyo | tricycle driver, matangkad, payat, bigote, bimpo | 52
//   - Aling Bebang | tindera ng sari-sari, mataba, kulot, nunal
//   - Kiko | estudyante, salamin | 15
//   - Lola Pacing | lola, uban, tungkod
//
//   const cast = castFromStory(parseCast(scriptMd), { seed: "Ako Na ang Bahala sa Lechon" });
//   cast[0].spec  -> CharSpec for new Character(...)
//
// Each line is "name | role and traits (Tagalog or English, comma separated) | age (optional) | m/f (optional)".
// The ROLE picks an archetype (outfit, hat, props, age); TRAITS override body, hair, face, colour; anything not
// said is filled in from the seed, so the same script always gives the same cast, and the cast members are kept
// visually distinct (different main colours and hair). `look` lets a script pin any CharSpec field by hand.
import type { CharSpec, HairStyle, Top, Pattern, Hat, Age } from "./character";

export type Gender = "m" | "f";
export type CastEntry = { name: string; role?: string; traits?: string[]; age?: number | Age; gender?: Gender; look?: Partial<CharSpec> };
export type CastMember = { name: string; archetype: string; gender: Gender; age: Age; spec: CharSpec; notes: string[] };

// ---------------- deterministic randomness ----------------
const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type R = () => number;
const pick = <T,>(r: R, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];

// ---------------- palettes (from the reference's colour world; style bible 3) ----------------
export const SKINS = ["#f0c08a", "#e8b682", "#e2ae7c", "#dea977", "#d49a68", "#c98f62", "#b9814f", "#a8703f"];
export const CLOTH = {
  red: "#d84a3a", maroon: "#9a2a30", orange: "#f08a3a", yellow: "#e7c44a", mustard: "#c9a030", mint: "#53aa8c", green: "#4a9a4a",
  teal: "#2a9aa0", sky: "#5ab0e0", blue: "#2f7fd0", navy: "#2a3a6a", lilac: "#b48ad2", violet: "#7a5ab8", pink: "#ea8aaa",
  white: "#f4f0e6", cream: "#f3ead2", grey: "#8a8a90", black: "#2a2a30", brown: "#8a5a3a", khaki: "#b8a070",
} as const;
type ClothName = keyof typeof CLOTH;
const BRIGHT: ClothName[] = ["red", "orange", "yellow", "mint", "green", "teal", "sky", "blue", "lilac", "violet", "pink", "maroon", "mustard"];
const PANTS = ["#3a5a8a", "#2a2a30", "#5a6a7a", "#6a5a4a", "#3a3a4a", "#4a6a8a", "#b8a070"];
const HAIR_BLACK = ["#1d1a1f", "#2a2224", "#241c1a", "#3a2a24"], HAIR_GREY = ["#9a949c", "#b8b4bc", "#d8d4dc"];

// ---------------- archetypes ----------------
type Arch = {
  id: string; words: string[];              // keywords (Tagalog / English / Taglish) that select it
  age: Age[]; gender?: Gender;
  tops: Top[]; patterns?: Pattern[]; colors?: ClothName[]; accent?: ClothName[];
  hairM?: HairStyle[]; hairF?: HairStyle[];
  hat?: [Hat, ClothName | string][]; hatChance?: number;
  set?: Partial<CharSpec>; outfit?: Partial<CharSpec["outfit"]>;
  maybe?: [number, Partial<CharSpec>][];     // [chance, extra]
};
const M_HAIR: HairStyle[] = ["scallop", "crew", "scallop", "spiky", "curly"];
const F_HAIR: HairStyle[] = ["bun", "long", "ponytail", "bob", "curly"];
export const ARCHETYPES: Arch[] = [
  { id: "tindera", words: ["tindera", "sari-sari", "store owner", "tindahan", "shopkeeper"], age: ["adult"], gender: "f", tops: ["apron", "blouse"], patterns: ["dots", "floral", "plain"], outfit: { apron: "#fff4e4" }, hairF: ["bun", "ponytail", "curly"], set: { earrings: true } },
  { id: "tindero", words: ["tindero", "storekeeper"], age: ["adult"], gender: "m", tops: ["sando", "tee"], set: { towel: "#f4f0e6" } },
  { id: "driver", words: ["tricycle", "traysikel", "driver", "tsuper", "jeepney", "drayber", "habal"], age: ["adult"], gender: "m", tops: ["tee", "sando", "polo"], colors: ["blue", "red", "grey", "teal", "orange"], hat: [["cap", "blue"], ["cap", "red"], ["cap", "black"]], hatChance: 0.6, set: { towel: "#f4f0e6" }, maybe: [[0.4, { mustache: true }]] },
  { id: "kapitan", words: ["kapitan", "captain", "chairman", "barangay captain", "punong barangay"], age: ["adult", "senior"], tops: ["barong", "polo"], colors: ["cream", "white"], accent: ["khaki"], set: { belly: 0.6, build: 1.1 }, maybe: [[0.6, { mustache: true }]] },
  { id: "kagawad", words: ["kagawad", "councilor", "konsehal", "opisyal"], age: ["adult"], tops: ["polo"], patterns: ["plain"], outfit: { lanyard: "#2f7fd0" } },
  { id: "tanod", words: ["tanod", "barangay tanod", "watchman"], age: ["adult", "senior"], gender: "m", tops: ["uniform", "vest"], colors: ["maroon", "navy"], accent: ["yellow"], outfit: { patch: "TANOD" }, hat: [["cap", "navy"]], hatChance: 0.5 },
  { id: "guro", words: ["guro", "teacher", "titser", "ma'am", "sir ", "principal"], age: ["adult"], tops: ["blouse", "polo"], colors: ["lilac", "sky", "cream", "pink"], hairF: ["bob", "bun"], outfit: { lanyard: "#d84a3a" }, set: { glasses: true } },
  { id: "estudyante", words: ["estudyante", "student", "pupil", "grade", "high school", "college"], age: ["teen"], tops: ["polo", "blouse"], patterns: ["plain"], colors: ["white"], outfit: { pants: "#2a3a6a" }, set: { bag: "#2f7fd0" }, maybe: [[0.3, { glasses: true }]] },
  { id: "bata", words: ["bata", "kid", "child", "anak", "bunso", "pamangkin", "apo"], age: ["kid"], tops: ["tee", "dress", "jersey"], patterns: ["plain", "vstripes", "hstripes", "dots"], hairM: ["crew", "scallop", "spiky"], hairF: ["pigtails", "ponytail", "bob"], set: { bigEyes: true, blush: true } },
  { id: "teen", words: ["teen", "binata", "dalaga", "barkada", "gamer", "kabataan"], age: ["teen"], tops: ["hoodie", "tee", "jersey"], hairM: ["spiky", "crew", "curly"], hairF: ["ponytail", "long", "bob"] },
  { id: "nanay", words: ["nanay", "mother", "mama", "inay", "misis", "asawa (babae)", "wife"], age: ["adult"], gender: "f", tops: ["blouse", "dress", "apron"], patterns: ["floral", "dots", "plain"], outfit: { apron: "#fff4e4" } },
  { id: "tatay", words: ["tatay", "father", "papa", "itay", "mister", "husband"], age: ["adult"], gender: "m", tops: ["polo", "tee", "sando"], patterns: ["hstripes", "plain", "plaid"], outfit: { belt: true }, maybe: [[0.4, { mustache: true }], [0.3, { belly: 0.4 }]] },
  { id: "lola", words: ["lola", "grandma", "lelang", "inang", "matandang babae"], age: ["senior"], gender: "f", tops: ["dress", "blouse"], patterns: ["floral", "dots"], colors: ["lilac", "pink", "sky", "mint"], hairF: ["bun"], set: { wrinkles: true, glasses: true }, maybe: [[0.4, { cane: true }]] },
  { id: "lolo", words: ["lolo", "grandpa", "lelong", "tatang", "matandang lalaki"], age: ["senior"], gender: "m", tops: ["sando", "polo", "barong"], hairM: ["balding", "crew", "bald"], set: { wrinkles: true }, maybe: [[0.5, { cane: true }], [0.4, { mustache: true }], [0.4, { glasses: true }]] },
  { id: "marites", words: ["marites", "chismosa", "tsismosa", "chismis", "gossip", "kapitbahay", "neighbor", "neighbour"], age: ["adult"], gender: "f", tops: ["dress", "blouse"], patterns: ["floral", "dots"], hairF: ["curly", "bun"], set: { mole: true, earrings: true } },
  { id: "tambay", words: ["tambay", "istambay", "loafer", "idler"], age: ["adult", "teen"], gender: "m", tops: ["sando", "jersey", "tee"], hairM: ["crew", "spiky", "scallop"], maybe: [[0.4, { towel: "#f4f0e6" }], [0.3, { stubble: true }]] },
  { id: "mangingisda", words: ["mangingisda", "fisherman", "mangangalakal ng isda", "bangkero", "boatman"], age: ["adult", "senior"], gender: "m", tops: ["sando", "tee"], colors: ["teal", "sky", "orange"], hat: [["straw", "#d8b870"]], hatChance: 0.8, set: { towel: "#5ab0e0" } },
  { id: "magsasaka", words: ["magsasaka", "farmer", "magbubukid", "farm"], age: ["adult", "senior"], tops: ["polo", "tee"], patterns: ["plaid", "plain"], colors: ["khaki", "green", "brown"], hat: [["straw", "#d8b870"]], hatChance: 0.9, set: { towel: "#f4f0e6" } },
  { id: "vendor", words: ["vendor", "magtataho", "taho", "balut", "fishball", "tindero ng", "naglalako", "peddler", "magbobote"], age: ["adult"], gender: "m", tops: ["tee", "sando"], hat: [["cap", "red"], ["cap", "yellow"], ["straw", "#d8b870"]], hatChance: 0.7, set: { towel: "#f4f0e6" } },
  { id: "nurse", words: ["nurse", "nars", "health worker", "bhw", "midwife", "komadrona"], age: ["adult"], tops: ["uniform"], colors: ["white", "sky"], accent: ["sky"], outfit: { patch: "BHW" }, hairF: ["bun", "bob"] },
  { id: "doktor", words: ["doktor", "doctor", "dentista", "dentist"], age: ["adult"], tops: ["jacket"], colors: ["white"], accent: ["sky", "pink", "mint"], outfit: { lanyard: "#2f7fd0" }, set: { glasses: true } },
  { id: "barbero", words: ["barbero", "barber", "manggugupit"], age: ["adult"], gender: "m", tops: ["apron", "tee"], colors: ["teal", "sky"], outfit: { apron: "#f4f0e6" }, set: { mustache: true } },
  { id: "kusinero", words: ["kusinero", "kusinera", "cook", "chef", "karinderya", "luto", "tagaluto", "lechonero"], age: ["adult"], tops: ["apron", "tee"], outfit: { apron: "#f4f0e6" }, hat: [["headband", "white"], ["scarf", "white"]], hatChance: 0.7, set: { towel: "#f4f0e6" } },
  { id: "guard", words: ["guard", "gwardya", "sekyu", "security"], age: ["adult"], gender: "m", tops: ["uniform"], colors: ["navy", "white"], accent: ["navy"], outfit: { patch: "GUARD" }, hat: [["cap", "navy"]], hatChance: 0.8 },
  { id: "karpintero", words: ["karpintero", "carpenter", "construction", "trabahador", "mason", "kargador", "worker"], age: ["adult"], gender: "m", tops: ["tee", "sando"], colors: ["orange", "grey", "khaki"], hat: [["hardhat", "yellow"]], hatChance: 0.7, set: { towel: "#f4f0e6" } },
  { id: "ofw", words: ["ofw", "balikbayan", "abroad", "seaman", "seafarer", "galing abroad"], age: ["adult"], tops: ["jacket", "polo"], colors: ["navy", "black", "khaki"], accent: ["white"], hat: [["cap", "black"]], hatChance: 0.4, set: { bag: "#2a2a30" }, maybe: [[0.4, { outfit: { necklace: true } as CharSpec["outfit"] }]] },
  { id: "rider", words: ["rider", "delivery", "courier", "padala", "motor"], age: ["adult", "teen"], gender: "m", tops: ["jacket"], colors: ["green", "orange", "yellow", "red"], accent: ["black"], set: { bag: "#2a2a30" } },
  { id: "player", words: ["basketball", "player", "liga", "baller", "atleta", "athlete"], age: ["teen", "adult"], tops: ["jersey"], colors: ["blue", "red", "yellow", "green"], accent: ["white"] },
  { id: "vlogger", words: ["vlogger", "influencer", "content creator", "youtuber", "streamer", "tiktoker"], age: ["teen", "adult"], tops: ["hoodie", "tee"], colors: ["pink", "lilac", "sky", "yellow"], hairF: ["ponytail", "long"], hairM: ["spiky", "curly"] },
  { id: "tita", words: ["tita", "auntie", "aunt", "ninang", "godmother", "manang"], age: ["adult"], gender: "f", tops: ["blouse", "dress"], patterns: ["floral", "plain", "dots"], hairF: ["bob", "curly", "bun"], set: { earrings: true }, outfit: { necklace: true } },
  { id: "tito", words: ["tito", "uncle", "ninong", "godfather", "manong"], age: ["adult"], gender: "m", tops: ["polo", "barong"], patterns: ["hstripes", "plain"], set: { belly: 0.5, build: 1.05 }, outfit: { belt: true }, maybe: [[0.5, { mustache: true }], [0.4, { stubble: true }]] },
  { id: "kuya", words: ["kuya", "big brother", "older brother"], age: ["teen", "adult"], gender: "m", tops: ["tee", "jersey", "hoodie"] },
  { id: "ate", words: ["ate", "big sister", "older sister"], age: ["teen", "adult"], gender: "f", tops: ["tee", "blouse", "hoodie"], hairF: ["ponytail", "long", "bob"] },
  { id: "pulis", words: ["pulis", "police", "officer"], age: ["adult"], tops: ["uniform"], colors: ["navy"], accent: ["navy"], outfit: { patch: "PULIS" }, hat: [["cap", "navy"]], hatChance: 0.6 },
  { id: "pari", words: ["pari", "priest", "father ", "padre"], age: ["adult", "senior"], gender: "m", tops: ["polo"], colors: ["white", "cream"], set: { glasses: true } },
  { id: "kapitbahay", words: [], age: ["adult"], tops: ["tee", "polo", "blouse", "dress"] },   // fallback: an ordinary neighbour
];

// ---------------- trait words ----------------
const has = (t: string, ws: string[]) => ws.some((w) => t.includes(w));
const COLOR_WORDS: [string[], ClothName][] = [
  [["pula", " red", "red "], "red"], [["maroon"], "maroon"], [["kahel", "orange"], "orange"], [["dilaw", "yellow"], "yellow"],
  [["berde", "green", "luntian"], "green"], [["asul", "blue", "bughaw"], "blue"], [["navy"], "navy"], [["puti", "white"], "white"],
  [["itim", "black"], "black"], [["rosas", "pink"], "pink"], [["lila", "violet", "purple", "ube"], "violet"], [["mint"], "mint"], [["tsokolate", "brown"], "brown"],
];
const TOP_WORDS: [string[], Top][] = [
  [["barong"], "barong"], [["sando", "tank top"], "sando"], [["hoodie", "jacket na may hood"], "hoodie"], [["jacket", "dyaket"], "jacket"],
  [["uniporme", "uniform"], "uniform"], [["bestida", "dress", "duster"], "dress"], [["apron"], "apron"], [["jersey"], "jersey"], [["polo"], "polo"], [["blouse", "blusa"], "blouse"], [["vest"], "vest"],
];

/** parse the "## Cast" section of a script (lines "- name | role, traits | age | m/f") */
export function parseCast(md: string): CastEntry[] {
  const lines = md.split(/\r?\n/), out: CastEntry[] = [];
  let on = false;
  for (const ln of lines) {
    if (/^#+\s*(cast|tauhan|characters)\b/i.test(ln)) { on = true; continue; }
    if (on && /^#+\s/.test(ln)) break;
    const m = on && ln.match(/^\s*[-*]\s+(.+)$/);
    if (!m) continue;
    const parts = m[1].split("|").map((x) => x.trim());
    const e: CastEntry = { name: parts[0].replace(/\*\*/g, "") };
    const desc = (parts[1] ?? "").split(/[,;]/).map((x) => x.trim()).filter(Boolean);
    e.role = desc[0]; e.traits = desc.slice(1);
    for (const p of parts.slice(2)) {
      if (/^\d+$/.test(p)) e.age = +p;
      else if (/^(m|f|male|female|lalaki|babae)$/i.test(p)) e.gender = /^(f|female|babae)$/i.test(p) ? "f" : "m";
      else if (/^(kid|teen|adult|senior)$/i.test(p)) e.age = p.toLowerCase() as Age;
    }
    out.push(e);
  }
  return out;
}

const F_TITLES = ["aling ", "tita ", "ate ", "lola ", "nanay ", "manang ", "ninang ", "inay ", "mareng ", "ma'am ", "mrs", "miss ", "lelang "];
const M_TITLES = ["mang ", "tito ", "kuya ", "lolo ", "tatay ", "manong ", "ninong ", "itay ", "pareng ", "sir ", "mr", "kap ", "lelong "];

function ageOf(e: CastEntry, a: Arch, r: R): Age {
  if (typeof e.age === "string") return e.age;
  if (typeof e.age === "number") return e.age < 13 ? "kid" : e.age < 20 ? "teen" : e.age < 60 ? "adult" : "senior";
  const t = ` ${(e.role ?? "")} ${(e.traits ?? []).join(" ")} `.toLowerCase();
  if (has(t, ["matanda", "senior", "old ", "uban"]) && !a.age.includes("kid")) return "senior";
  return pick(r, a.age);
}

/** one cast member from a story entry */
function buildMember(e: CastEntry, seed: number, used: { colors: Set<ClothName>; hair: Set<string> }): CastMember {
  const r = rng(seed ^ hashStr(e.name));
  const role = (e.role ?? "").toLowerCase(), traits = (e.traits ?? []).map((x) => x.toLowerCase());
  const all = ` ${role} ${traits.join(" ")} `, nameL = e.name.toLowerCase() + " ";
  const notes: string[] = [];
  // archetype: best keyword hit in the role, then in the traits, then in the name ("Lola Pacing"), else neighbour
  const score = (a: Arch, t: string) => Math.max(0, ...a.words.map((w) => (t.includes(w) ? w.length : 0)));
  let arch = ARCHETYPES[ARCHETYPES.length - 1], best = 0;
  for (const src of [` ${role} `, all, nameL]) { for (const a of ARCHETYPES) { const s = score(a, src); if (s > best) { best = s; arch = a; } } if (best) break; }
  const gender: Gender = e.gender ?? arch.gender ?? (F_TITLES.some((x) => nameL.startsWith(x)) ? "f" : M_TITLES.some((x) => nameL.startsWith(x)) ? "m"
    : has(all, ["babae", "female", "woman", "girl", "dalaga"]) ? "f" : has(all, ["lalaki", "male", "man", "boy", "binata"]) ? "m" : r() < 0.5 ? "f" : "m");
  const age = ageOf(e, arch, r);
  if (!best) notes.push(`role "${e.role ?? ""}" matched no archetype: built as an ordinary neighbour`);

  // height
  let height = age === "kid" ? 0.95 + r() * 0.2 : age === "teen" ? (gender === "m" ? 1.5 : 1.45) + r() * 0.1 : (gender === "m" ? 1.6 : 1.5) + r() * 0.08;
  if (age === "senior") height -= 0.05;
  if (has(all, ["matangkad", "tall", "mataas"])) height += 0.1;
  if (has(all, ["pandak", "maliit", "short", "maikli ang tangkad"])) height -= 0.1;

  // outfit
  let top = pick(r, arch.tops);
  if (gender === "m") while (top === "dress" || top === "blouse") top = pick(r, ["tee", "polo", "sando"] as Top[]);
  for (const [ws, t] of TOP_WORDS) if (has(all, ws)) { top = t; break; }
  let color: ClothName | undefined;
  for (const [ws, c] of COLOR_WORDS) if (has(all, ws)) { color = c; break; }
  if (!color) {
    const pool = (arch.colors ?? BRIGHT).filter((c) => !used.colors.has(c));
    color = pick(r, pool.length ? pool : arch.colors ?? BRIGHT);
  }
  used.colors.add(color);
  let pattern = arch.patterns ? pick(r, arch.patterns) : r() < 0.35 ? pick(r, ["hstripes", "vstripes", "plaid", "dots"] as Pattern[]) : "plain";
  const patWords: [string[], Pattern][] = [[["striped", "stripes", "guhit", "guhitan", "stripe"], "hstripes"], [["patayo", "pinstripe"], "vstripes"], [["checkered", "plaid", "kuwadrado", "kwadrado"], "plaid"], [["floral", "bulaklakin", "flowery"], "floral"], [["polka", "batik-batik", "dots", "tuldok"], "dots"], [["plain", "walang disenyo"], "plain"]];
  for (const [ws, pt] of patWords) if (has(all, ws)) { pattern = pt; break; }
  const accent = arch.accent ? CLOTH[pick(r, arch.accent)] : pick(r, ["#ffffff", "#ffd36a", "#2a2a30", "#f2a0c0", "#c79a2a"]);
  const outfit: CharSpec["outfit"] = {
    top, color: CLOTH[color], pattern, accent, pants: pick(r, PANTS), belt: gender === "m" && (top === "polo" || top === "uniform") ? true : undefined,
    ...(arch.outfit ?? {}),
  };
  if (gender === "f" && age !== "kid" && top !== "dress" && r() < 0.35) outfit.skirt = true;
  if (top === "apron" && !outfit.apron) outfit.apron = "#fff4e4";
  if (top === "jersey" && !outfit.number) outfit.number = String(1 + Math.floor(r() * 33));

  // hair
  const hairPool = gender === "m" ? arch.hairM ?? M_HAIR : arch.hairF ?? F_HAIR;
  let style = pick(r, hairPool);
  for (let i = 0; i < 4 && used.hair.has(gender + style); i++) style = pick(r, hairPool);
  const hairWords: [string[], HairStyle][] = [[["kalbo", "bald", "panot na panot"], "bald"], [["panot", "balding", "nakakalbo"], "balding"], [["kulot", "curly"], "curly"],
    [["mahaba ang buhok", "long hair", "mahabang buhok"], "long"], [["ponytail", "nakapusod"], "ponytail"], [["spiky", "tayo ang buhok", "naka-gel"], "spiky"], [["bob", "maikling buhok"], "bob"],
    [["bun", "pusod"], "bun"], [["pigtails", "tirintas", "dalawang tali"], "pigtails"], [["semi-kalbo", "crew cut", "barber cut"], "crew"]];
  for (const [ws, h] of hairWords) if (has(all, ws)) { style = h; break; }
  used.hair.add(gender + style);
  const grey = age === "senior" || has(all, ["uban", "gray hair", "grey hair", "puti ang buhok"]);
  const hair = { style, color: grey ? pick(r, HAIR_GREY) : pick(r, HAIR_BLACK), streak: age === "adult" && r() < 0.12 ? HAIR_GREY[0] : undefined };

  // skin
  let si = Math.floor(r() * SKINS.length);
  if (has(all, ["moreno", "morena", "kayumanggi", "maitim", "tan "])) si = 5 + Math.floor(r() * 3);
  if (has(all, ["maputi", "fair", "mestizo", "mestiza"])) si = Math.floor(r() * 2);

  const spec: CharSpec = {
    name: e.name, age, kid: age === "kid" || undefined, height: Math.round(height * 100) / 100, skin: SKINS[si], hair, outfit,
    blush: gender === "f" || age === "kid" ? true : undefined, lashes: gender === "f" && age !== "kid" ? r() < 0.7 : undefined,
    ...(arch.set ?? {}),
  };
  for (const [ch, extra] of arch.maybe ?? []) {
    const roll = r();
    if (roll >= ch || (gender === "f" && ("mustache" in extra || "stubble" in extra))) continue;
    const { outfit: ox, ...rest } = extra;
    Object.assign(spec, rest);
    if (ox) spec.outfit = { ...spec.outfit, ...ox };
  }
  if (arch.hat && r() < (arch.hatChance ?? 1)) { const [k, c] = pick(r, arch.hat); spec.hat = { kind: k, color: c in CLOTH ? CLOTH[c as ClothName] : c }; }

  // trait overrides
  if (has(all, ["mataba", "chubby", "malaki ang tiyan", "chabby", "stocky", "malusog", "tabachoy"])) { spec.build = 1.16; spec.belly = 0.8; }
  if (has(all, ["payat", "thin", "skinny", "patpatin"])) { spec.build = 0.88; spec.belly = 0; }
  if (has(all, ["salamin", "glasses", "nakasalamin", "eyeglasses"])) spec.glasses = true;
  if (has(all, ["bigote", "mustache", "moustache"])) spec.mustache = true;
  if (has(all, ["balbas", "beard", "goatee"])) spec.beard = true;
  if (has(all, ["stubble", "bigote-bigote", "hindi nag-ahit"])) spec.stubble = true;
  if (has(all, ["nunal", "mole"])) spec.mole = true;
  if (has(all, ["kulubot", "wrinkle"])) spec.wrinkles = true;
  if (has(all, ["hikaw", "earring"])) spec.earrings = true;
  if (has(all, ["kwintas", "necklace", "alahas"])) spec.outfit.necklace = true;
  if (has(all, ["bimpo", "towel", "tuwalya"])) spec.towel = spec.towel ?? "#f4f0e6";
  if (has(all, ["bag", "bayong", "backpack", "sling"])) spec.bag = spec.bag ?? "#8a5a3a";
  if (has(all, ["tungkod", "cane", "baston"])) spec.cane = true;
  if (has(all, ["id ", "lanyard"])) spec.outfit.lanyard = spec.outfit.lanyard ?? "#2f7fd0";
  if (has(all, ["sumbrero", " cap", "cap "])) spec.hat = { kind: "cap", color: spec.hat?.color ?? CLOTH[pick(r, BRIGHT)] };
  if (has(all, ["salakot", "straw hat", "sombrero"])) spec.hat = { kind: "straw", color: "#d8b870" };
  if (has(all, ["hard hat", "hardhat", "helmet"])) spec.hat = { kind: "hardhat", color: "#f2c230" };
  if (has(all, ["headband", "bandana"])) spec.hat = { kind: "headband", color: CLOTH[pick(r, BRIGHT)] };
  if (has(all, ["bulaklak sa buhok", "flower in hair", "may bulaklak"])) spec.hat = { kind: "flower", color: "#f2709a" };
  if (has(all, ["walang sumbrero", "no hat"])) delete spec.hat;
  if (spec.hat && (spec.hair.style === "pigtails" || spec.hair.style === "bun") && spec.hat.kind !== "flower" && spec.hat.kind !== "headband") spec.hair.style = "long";
  if (gender === "f") { delete spec.mustache; delete spec.beard; delete spec.stubble; }
  if (age === "kid") { delete spec.mustache; delete spec.beard; delete spec.stubble; delete spec.wrinkles; delete spec.belly; delete spec.cane; spec.bigEyes = true; }

  Object.assign(spec, e.look ?? {});
  return { name: e.name, archetype: arch.id, gender, age, spec, notes };
}

/** build the whole cast from the story's cast list. seed = the video title (same script -> same cast) */
export function castFromStory(entries: CastEntry[], o: { seed?: string | number } = {}): CastMember[] {
  const seed = typeof o.seed === "number" ? o.seed : hashStr(o.seed ?? "cast");
  const used = { colors: new Set<ClothName>(), hair: new Set<string>() };
  const cast = entries.map((e) => buildMember(e, seed, used));
  // two people must never read as the same character: same gender + age + hair + top colour -> recolour
  for (let i = 0; i < cast.length; i++) for (let j = 0; j < i; j++) {
    const a = cast[i].spec, b = cast[j].spec;
    if (a.outfit.color === b.outfit.color && a.hair.style === b.hair.style && cast[i].gender === cast[j].gender && cast[i].age === cast[j].age) {
      const free = BRIGHT.find((c) => !used.colors.has(c)) ?? "teal";
      used.colors.add(free); a.outfit.color = CLOTH[free]; cast[i].notes.push(`recoloured to ${free} to tell them apart from ${cast[j].name}`);
    }
  }
  return cast;
}

/** list of the roles castFromStory understands (for the script writer) */
export const ROLE_WORDS = ARCHETYPES.filter((a) => a.words.length).map((a) => `${a.id}: ${a.words.slice(0, 4).join(", ")}`);
