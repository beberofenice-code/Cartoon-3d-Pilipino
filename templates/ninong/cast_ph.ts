// Story-driven casting & wardrobe for the Ninong look: the script's cast list, setting, and occasion decide
// who appears and what they wear — NEVER relying on the reference's outfits or characters.
//
//   ## Cast                                   (in the script markdown)
//   - Mang Tonyo | tricycle driver, matangkad, payat, bigote, bimpo | 52
//   - Aling Bebang | tindera ng sari-sari, mataba, kulot, nunal
//   - Kiko | estudyante, salamin | 15
//   - Lola Pacing | lola, uban, tungkod
//
//   const cast = castFromStory(parseCast(scriptMd), {
//     seed: story.title,
//     occasion: story.occasion,
//     setting: story.shots.map((s) => s.loc).join(" "),
//   });
//   cast[0].spec  -> CharSpec for new Character(...)
//
// Each line is "name | role and traits (Tagalog or English, comma separated) | age (optional) | m/f (optional)".
// The ROLE picks an archetype (outfit, hat, props, age); STORY CONTEXT (occasion + setting) adapts everyday clothes
// to fit the story (beachwear at the coast, jackets/raincoats in mountain/rainy stories, barong/filipiniana at
// fiestas/weddings/graduations, scrubs in clinics, school uniforms in classrooms); TRAITS override any detail;
// anything unspecified is filled deterministically from the seed so every cast member is distinct.
import type { CharSpec, HairStyle, Top, Pattern, Hat, Age } from "./character";

export type Gender = "m" | "f";
export type CastEntry = { name: string; role?: string; traits?: string[]; age?: number | Age; gender?: Gender; look?: Partial<CharSpec> };
export type CastMember = { name: string; archetype: string; gender: Gender; age: Age; spec: CharSpec; notes: string[] };
export type CastOptions = { seed?: string | number; occasion?: string; setting?: string };

// ---------------- deterministic randomness ----------------
const hashStr = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
type R = () => number;
const pick = <T,>(r: R, xs: readonly T[]): T => xs[Math.floor(r() * xs.length) % xs.length];

// ---------------- palettes (calibrated to references/ninong/img/*.jpg: bright, crisp, warm) ----------------
export const SKINS = ["#f2c896", "#ecc08c", "#e6b482", "#dfa876", "#d69c6a", "#cb9060", "#be8252", "#ae7244"];
export const CLOTH = {
  red: "#de463c", maroon: "#a42e38", orange: "#f58a38", yellow: "#f4cf4a", mustard: "#d6a832", mint: "#52be96", green: "#46a852",
  teal: "#2ca6ae", sky: "#56b6eb", blue: "#3682d6", navy: "#2e4278", lilac: "#c092e2", violet: "#8260c4", pink: "#f08ab0",
  white: "#f8f4ec", cream: "#f6eed8", grey: "#94969e", black: "#2e2c34", brown: "#946240", khaki: "#c4ac78", coral: "#ff7e66",
} as const;
type ClothName = keyof typeof CLOTH;
const BRIGHT: ClothName[] = ["red", "orange", "yellow", "mint", "green", "teal", "sky", "blue", "lilac", "violet", "pink", "coral", "mustard"];
const PANTS = ["#3c5c8c", "#2d2d36", "#586c7e", "#6e5c4c", "#3c3e52", "#4a6e92", "#b8a274"];
const HAIR_BLACK = ["#1c171b", "#261e20", "#21191a", "#322422"], HAIR_GREY = ["#a8a4ac", "#c2bec6", "#dcd8e0"];

// ---------------- archetypes (38 everyday Filipino story roles) ----------------
type Arch = {
  id: string; words: string[];
  age: Age[]; gender?: Gender;
  tops: Top[]; patterns?: Pattern[]; colors?: ClothName[]; accent?: ClothName[];
  hairM?: HairStyle[]; hairF?: HairStyle[];
  hat?: [Hat, ClothName | string][]; hatChance?: number;
  set?: Partial<CharSpec>; outfit?: Partial<CharSpec["outfit"]>;
  maybe?: [number, Partial<CharSpec>][];
  uniformLocked?: boolean;                  // roles whose uniform shouldn't be swapped by beach/rainy story context
};
const M_HAIR: HairStyle[] = ["scallop", "sidepart", "crew", "spiky", "curly", "ahoge"];
const F_HAIR: HairStyle[] = ["bun", "long", "ponytail", "bob", "curly"];

export const ARCHETYPES: Arch[] = [
  { id: "tindera", words: ["tindera", "sari-sari", "store owner", "tindahan", "shopkeeper"], age: ["adult"], gender: "f", tops: ["apron", "duster", "blouse"], patterns: ["dots", "floral", "plain"], outfit: { apron: "#fff7ea" }, hairF: ["bun", "ponytail", "curly"], set: { earrings: true } },
  { id: "tindero", words: ["tindero", "storekeeper"], age: ["adult"], gender: "m", tops: ["sando", "tee"], set: { towel: "#f8f4ec" } },
  { id: "driver", words: ["tricycle", "traysikel", "driver", "tsuper", "jeepney", "drayber", "habal"], age: ["adult"], gender: "m", tops: ["tee", "sando", "polo"], colors: ["blue", "red", "grey", "teal", "orange"], hat: [["cap", "blue"], ["cap", "red"], ["cap", "black"]], hatChance: 0.65, set: { towel: "#f8f4ec" }, maybe: [[0.4, { mustache: true }]] },
  { id: "kapitan", words: ["kapitan", "captain", "chairman", "barangay captain", "punong barangay"], age: ["adult", "senior"], tops: ["barong", "polo"], colors: ["cream", "white"], accent: ["khaki"], set: { belly: 0.55, build: 1.1 }, outfit: { pocketPen: true }, maybe: [[0.6, { mustache: true }]], uniformLocked: true },
  { id: "kagawad", words: ["kagawad", "councilor", "konsehal", "opisyal"], age: ["adult"], tops: ["polo", "barong"], patterns: ["plain"], outfit: { lanyard: "#3682d6", pocketPen: true } },
  { id: "tanod", words: ["tanod", "barangay tanod", "watchman"], age: ["adult", "senior"], gender: "m", tops: ["uniform", "vest"], colors: ["maroon", "navy"], accent: ["yellow"], outfit: { patch: "TANOD" }, hat: [["cap", "navy"]], hatChance: 0.6, uniformLocked: true },
  { id: "guro", words: ["guro", "teacher", "titser", "ma'am", "sir ", "principal"], age: ["adult"], tops: ["blouse", "polo", "filipiniana"], colors: ["lilac", "sky", "cream", "pink", "mint"], hairF: ["bob", "bun"], outfit: { lanyard: "#de463c", pocketPen: true }, set: { glasses: true } },
  { id: "estudyante", words: ["estudyante", "student", "pupil", "grade", "high school", "college", "iskolar"], age: ["teen"], tops: ["school"], patterns: ["plain"], colors: ["white"], accent: ["navy", "maroon", "green"], outfit: { pants: "#2e4278", pleats: true, lanyard: "#3682d6" }, set: { bag: "#3682d6" }, maybe: [[0.3, { glasses: true }]], uniformLocked: true },
  { id: "bata", words: ["bata", "kid", "child", "anak", "bunso", "pamangkin", "apo"], age: ["kid"], tops: ["tee", "dress", "jersey", "sando"], patterns: ["plain", "vstripes", "hstripes", "dots"], hairM: ["ahoge", "sidepart", "crew", "scallop", "spiky"], hairF: ["pigtails", "ponytail", "bob"], set: { bigEyes: true, blush: true } },
  { id: "teen", words: ["teen", "binata", "dalaga", "barkada", "gamer", "kabataan"], age: ["teen"], tops: ["hoodie", "tee", "jersey", "jacket"], hairM: ["spiky", "sidepart", "crew", "curly"], hairF: ["ponytail", "long", "bob"] },
  { id: "nanay", words: ["nanay", "mother", "mama", "inay", "misis", "asawa (babae)", "wife"], age: ["adult"], gender: "f", tops: ["duster", "blouse", "dress", "apron"], patterns: ["floral", "dots", "plain"], outfit: { apron: "#fff7ea" } },
  { id: "tatay", words: ["tatay", "father", "papa", "itay", "mister", "husband"], age: ["adult"], gender: "m", tops: ["polo", "tee", "sando"], patterns: ["hstripes", "plain", "plaid"], outfit: { belt: true }, maybe: [[0.4, { mustache: true }], [0.3, { belly: 0.4 }]] },
  { id: "lola", words: ["lola", "grandma", "lelang", "inang", "matandang babae"], age: ["senior"], gender: "f", tops: ["duster", "dress", "blouse"], patterns: ["floral", "dots"], colors: ["lilac", "pink", "sky", "mint"], hairF: ["bun"], set: { wrinkles: true, glasses: true }, maybe: [[0.45, { cane: true }]] },
  { id: "lolo", words: ["lolo", "grandpa", "lelong", "tatang", "matandang lalaki"], age: ["senior"], gender: "m", tops: ["sando", "polo", "barong"], hairM: ["balding", "crew", "bald"], set: { wrinkles: true }, maybe: [[0.5, { cane: true }], [0.4, { mustache: true }], [0.4, { glasses: true }]] },
  { id: "marites", words: ["marites", "chismosa", "tsismosa", "chismis", "gossip"], age: ["adult"], gender: "f", tops: ["duster", "dress", "blouse"], patterns: ["floral", "dots"], hairF: ["curly", "bun", "long"], set: { mole: true, earrings: true } },
  { id: "tambay", words: ["tambay", "istambay", "loafer", "idler"], age: ["adult", "teen"], gender: "m", tops: ["sando", "jersey", "tee"], hairM: ["sidepart", "crew", "spiky", "scallop"], maybe: [[0.4, { towel: "#f8f4ec" }], [0.35, { chinStubble: true }]] },
  { id: "mangingisda", words: ["mangingisda", "fisherman", "mangangalakal ng isda", "bangkero", "boatman"], age: ["adult", "senior"], gender: "m", tops: ["sando", "tee", "beach"], colors: ["teal", "sky", "orange", "coral"], hat: [["straw", "#dfb86c"]], hatChance: 0.85, set: { towel: "#56b6eb" } },
  { id: "magsasaka", words: ["magsasaka", "farmer", "magbubukid", "farm"], age: ["adult", "senior"], tops: ["polo", "tee"], patterns: ["plaid", "plain"], colors: ["khaki", "green", "brown", "orange"], hat: [["straw", "#dfb86c"]], hatChance: 0.9, set: { towel: "#f8f4ec" } },
  { id: "vendor", words: ["vendor", "magtataho", "taho", "balut", "fishball", "tindero ng", "naglalako", "peddler", "magbobote"], age: ["adult"], gender: "m", tops: ["tee", "sando"], hat: [["cap", "red"], ["cap", "yellow"], ["straw", "#dfb86c"]], hatChance: 0.7, set: { towel: "#f8f4ec" } },
  { id: "nurse", words: ["nurse", "nars", "health worker", "bhw", "midwife", "komadrona"], age: ["adult"], tops: ["scrubs", "uniform"], colors: ["sky", "mint", "white", "teal"], accent: ["white"], outfit: { patch: "BHW", lanyard: "#3682d6" }, hairF: ["bun", "bob"], uniformLocked: true },
  { id: "doktor", words: ["doktor", "doctor", "dentista", "dentist"], age: ["adult"], tops: ["jacket", "scrubs"], colors: ["white"], accent: ["sky", "mint", "teal"], outfit: { lanyard: "#3682d6", stethoscope: true }, set: { glasses: true }, uniformLocked: true },
  { id: "barbero", words: ["barbero", "barber", "manggugupit"], age: ["adult"], gender: "m", tops: ["apron", "polo"], colors: ["teal", "sky", "white"], outfit: { apron: "#f8f4ec", pocketPen: true }, set: { mustache: true }, uniformLocked: true },
  { id: "kusinero", words: ["kusinero", "kusinera", "cook", "chef", "karinderya", "luto", "tagaluto", "lechonero", "panadero", "baker"], age: ["adult"], tops: ["apron", "tee"], outfit: { apron: "#fff7ea" }, hat: [["headband", "white"], ["scarf", "white"]], hatChance: 0.7, set: { towel: "#f8f4ec" }, uniformLocked: true },
  { id: "guard", words: ["guard", "gwardya", "sekyu", "security"], age: ["adult"], gender: "m", tops: ["uniform"], colors: ["navy", "white"], accent: ["navy"], outfit: { patch: "GUARD", belt: true }, hat: [["cap", "navy"]], hatChance: 0.85, uniformLocked: true },
  { id: "karpintero", words: ["karpintero", "carpenter", "construction", "trabahador", "mason", "kargador", "worker", "mekaniko", "mechanic"], age: ["adult"], gender: "m", tops: ["vest", "tee", "sando"], colors: ["orange", "grey", "khaki", "yellow"], hat: [["hardhat", "yellow"]], hatChance: 0.75, set: { towel: "#f8f4ec" }, uniformLocked: true },
  { id: "ofw", words: ["ofw", "balikbayan", "abroad", "seaman", "seafarer", "galing abroad", "turista", "tourist"], age: ["adult"], tops: ["jacket", "polo", "beach"], colors: ["navy", "coral", "teal", "khaki"], accent: ["white"], hat: [["cap", "black"], ["sunhat", "#dfb86c"]], hatChance: 0.45, set: { bag: "#2e2c34" }, maybe: [[0.4, { outfit: { necklace: true } as CharSpec["outfit"] }]] },
  { id: "rider", words: ["rider", "delivery", "courier", "padala", "motor"], age: ["adult", "teen"], gender: "m", tops: ["jacket", "raincoat"], colors: ["green", "orange", "yellow", "red"], accent: ["black"], set: { bag: "#2e2c34" }, uniformLocked: true },
  { id: "player", words: ["basketball", "player", "liga", "baller", "atleta", "athlete", "volleyball"], age: ["teen", "adult"], tops: ["jersey"], colors: ["blue", "red", "yellow", "green", "orange"], accent: ["white"], uniformLocked: true },
  { id: "vlogger", words: ["vlogger", "influencer", "content creator", "youtuber", "streamer", "tiktoker"], age: ["teen", "adult"], tops: ["hoodie", "jacket", "tee", "beach"], colors: ["pink", "lilac", "sky", "yellow", "coral"], hairF: ["ponytail", "long"], hairM: ["spiky", "sidepart", "curly"] },
  { id: "tita", words: ["tita", "auntie", "aunt", "ninang", "godmother", "manang"], age: ["adult"], gender: "f", tops: ["blouse", "dress", "filipiniana"], patterns: ["floral", "plain", "dots"], hairF: ["bob", "curly", "bun", "long"], set: { earrings: true }, outfit: { necklace: true } },
  { id: "tito", words: ["tito", "uncle", "ninong", "godfather", "manong"], age: ["adult"], gender: "m", tops: ["polo", "barong", "tee"], patterns: ["hstripes", "plaid", "plain"], set: { belly: 0.45, build: 1.05 }, outfit: { belt: true }, maybe: [[0.5, { mustache: true }], [0.4, { stubble: true }]] },
  { id: "kuya", words: ["kuya", "big brother", "older brother"], age: ["teen", "adult"], gender: "m", tops: ["tee", "jersey", "hoodie", "polo"] },
  { id: "ate", words: ["ate", "big sister", "older sister"], age: ["teen", "adult"], gender: "f", tops: ["tee", "blouse", "hoodie", "dress"], hairF: ["ponytail", "long", "bob"] },
  { id: "pulis", words: ["pulis", "police", "officer"], age: ["adult"], tops: ["uniform"], colors: ["navy"], accent: ["sky"], outfit: { patch: "PULIS", belt: true }, hat: [["cap", "navy"]], hatChance: 0.7, uniformLocked: true },
  { id: "pari", words: ["pari", "priest", "father ", "padre"], age: ["adult", "senior"], gender: "m", tops: ["polo"], colors: ["white", "cream"], set: { glasses: true }, uniformLocked: true },
  { id: "opisina", words: ["office", "opisina", "empleyado", "employee", "boss", "manager", "banker", "abogado", "lawyer"], age: ["adult"], tops: ["polo", "jacket", "blouse"], colors: ["sky", "white", "navy", "lilac"], outfit: { lanyard: "#3682d6", belt: true, pocketPen: true } },
  { id: "musiko", words: ["musiko", "banda", "singer", "mang-aawit", "gitarista", "harana"], age: ["teen", "adult"], tops: ["barong", "jacket", "filipiniana"], colors: ["cream", "coral", "teal", "yellow"], outfit: { sash: "#f4cf4a" } },
  { id: "kapitbahay", words: ["kapitbahay", "neighbor", "neighbour", "taga-barangay"], age: ["adult"], tops: ["tee", "polo", "blouse", "dress", "duster"] },
];

// ---------------- trait & story-context words ----------------
const has = (t: string, ws: string[]) => ws.some((w) => t.includes(w));
const COLOR_WORDS: [string[], ClothName][] = [
  [["pula", " red", "red "], "red"], [["maroon"], "maroon"], [["kahel", "orange"], "orange"], [["dilaw", "yellow"], "yellow"],
  [["berde", "green", "luntian"], "green"], [["asul", "blue", "bughaw"], "blue"], [["navy"], "navy"], [["puti", "white"], "white"],
  [["itim", "black"], "black"], [["rosas", "pink"], "pink"], [["lila", "violet", "purple", "ube"], "violet"], [["mint"], "mint"],
  [["tsokolate", "brown"], "brown"], [["coral", "koral"], "coral"], [["teal"], "teal"], [["khaki"], "khaki"],
];
const TOP_WORDS: [string[], Top][] = [
  [["barong"], "barong"], [["filipiniana", "baro't saya", "terno"], "filipiniana"], [["duster", "pambahay"], "duster"],
  [["school uniform", "uniporme sa school", "uniporme sa eskwela"], "school"], [["scrubs"], "scrubs"],
  [["hawaiian", "beach shirt", "floral polo", "pang-beach"], "beach"], [["raincoat", "kapote"], "raincoat"],
  [["sando", "tank top"], "sando"], [["hoodie", "jacket na may hood"], "hoodie"], [["jacket", "dyaket"], "jacket"],
  [["uniporme", "uniform"], "uniform"], [["bestida", "dress"], "dress"], [["apron"], "apron"],
  [["jersey"], "jersey"], [["polo"], "polo"], [["blouse", "blusa"], "blouse"], [["vest"], "vest"],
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

/** Word-boundary matcher so short Filipino words like "baha" never falsely match "simbahan" or "bahay_kubo". */
const hasWord = (t: string, ws: string[]) => ws.some((w) => {
  const esc = w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(`(?:^|[\\s_,/-])${esc}(?:$|[\\s_,/-])`, "i").test(t);
});

/** Adapt an everyday outfit to the story's setting & occasion (unless the script explicitly pinned a top or uniform). */
function applyStoryWardrobe(
  top: Top, gender: Gender, age: Age, arch: Arch, r: R, ctx: string,
  outfit: CharSpec["outfit"], spec: CharSpec
): Top {
  if (arch.uniformLocked) return top;
  // Beach / coastal / island / resort stories -> light tropical resortwear
  if (hasWord(ctx, ["dalampasigan", "resort", "beach", "dagat", "isla", "siargao", "boracay", "swimming", "outing"])) {
    if (gender === "m") return r() < 0.65 ? "beach" : "sando";
    if (age !== "kid") {
      if (r() < 0.45 && !spec.hat) spec.hat = { kind: "sunhat", color: "#e8c878" };
      return r() < 0.55 ? "dress" : "beach";
    }
    return "sando";
  }
  // Rainy / typhoon / flood stories -> bright raincoats & weather jackets
  if (hasWord(ctx, ["bagyo", "ulan", "maulan", "rain", "rainy", "tag-ulan", "baha", "storm"])) {
    return r() < 0.75 ? "raincoat" : "jacket";
  }
  // Mountain / cold stories (Baguio, Cordillera, Sagada, Tagaytay) -> hoodies, jackets, knit bonnets
  if (hasWord(ctx, ["bundok", "hagdan_palayan", "baguio", "cordillera", "tagaytay", "sagada", "malamig", "pine"])) {
    if (r() < 0.45 && !spec.hat) spec.hat = { kind: "bonnet", color: CLOTH[pick(r, BRIGHT)] };
    return r() < 0.55 ? "hoodie" : "jacket";
  }
  // Formal / wedding / graduation / church / Buwan ng Wika -> Barong Tagalog, Filipiniana, Sunday best
  if (hasWord(ctx, ["kasal", "wedding", "graduation", "gradwasyon", "simbahan", "buwan ng wika", "parangal"])) {
    if (hasWord(ctx, ["graduation", "gradwasyon"]) && age === "teen") outfit.sash = "#f4cf4a";
    if (gender === "m") return r() < 0.75 ? "barong" : "polo";
    return age === "kid" ? "dress" : r() < 0.65 ? "filipiniana" : "dress";
  }
  // School / classroom stories -> crisp school uniforms for kids/teens
  if (hasWord(ctx, ["silid_aralan", "eskwela", "school", "klase", "paaralan"])) {
    if (age === "kid" || age === "teen") return "school";
    if (arch.id === "kapitbahay") return gender === "f" ? "blouse" : "polo";
  }
  // Barangay liga / sports tournament occasion -> jerseys for everyday youth/neighbors (never overriding job roles like driver/vendor)
  const everyday = ["kapitbahay", "teen", "kuya", "tambay", "bata"].includes(arch.id);
  if (everyday && hasWord(ctx, ["liga", "palaro", "tournament"]) && gender === "m" && age !== "senior") {
    return r() < 0.7 ? "jersey" : top;
  }
  return top;
}

/** one cast member from a story entry */
function buildMember(e: CastEntry, seed: number, used: { colors: Set<ClothName>; hair: Set<string> }, storyCtx: string): CastMember {
  const r = rng(seed ^ hashStr(e.name));
  const role = (e.role ?? "").toLowerCase(), traits = (e.traits ?? []).map((x) => x.toLowerCase());
  const all = ` ${role} ${traits.join(" ")} `, nameL = e.name.toLowerCase() + " ";
  const notes: string[] = [];

  const score = (a: Arch, t: string) => Math.max(0, ...a.words.map((w) => (t.includes(w) ? w.length : 0)));
  let arch = ARCHETYPES[ARCHETYPES.length - 1], best = 0;
  for (const src of [` ${role} `, all, nameL]) { for (const a of ARCHETYPES) { const s = score(a, src); if (s > best) { best = s; arch = a; } } if (best) break; }
  const gender: Gender = e.gender ?? arch.gender ?? (F_TITLES.some((x) => nameL.startsWith(x)) ? "f" : M_TITLES.some((x) => nameL.startsWith(x)) ? "m"
    : has(all, ["babae", "female", "woman", "girl", "dalaga"]) ? "f" : has(all, ["lalaki", "male", "man", "boy", "binata"]) ? "m" : r() < 0.5 ? "f" : "m");
  const age = ageOf(e, arch, r);
  if (!best) notes.push(`role "${e.role ?? ""}" matched no archetype: built as an ordinary neighbour`);

  // height
  let height = age === "kid" ? 0.96 + r() * 0.18 : age === "teen" ? (gender === "m" ? 1.50 : 1.45) + r() * 0.10 : (gender === "m" ? 1.60 : 1.51) + r() * 0.08;
  if (age === "senior") height -= 0.05;
  if (has(all, ["matangkad", "tall", "mataas"])) height += 0.10;
  if (has(all, ["pandak", "maliit", "short", "maikli ang tangkad"])) height -= 0.10;

  // outfit (role -> story context adaptation -> explicit trait override)
  let top = pick(r, arch.tops);
  let explicitTop = false;
  for (const [ws, t] of TOP_WORDS) if (has(all, ws)) { top = t; explicitTop = true; break; }
  if (gender === "m" && !explicitTop) while (top === "dress" || top === "blouse" || top === "duster" || top === "filipiniana") top = pick(r, ["tee", "polo", "sando"] as Top[]);

  let color: ClothName | undefined;
  for (const [ws, c] of COLOR_WORDS) if (has(all, ws)) { color = c; break; }
  if (!color) {
    const pool = (arch.colors ?? BRIGHT).filter((c) => !used.colors.has(c));
    color = pick(r, pool.length ? pool : arch.colors ?? BRIGHT);
  }
  used.colors.add(color);

  let pattern = arch.patterns ? pick(r, arch.patterns) : r() < 0.35 ? pick(r, ["hstripes", "vstripes", "plaid", "dots"] as Pattern[]) : "plain";
  const patWords: [string[], Pattern][] = [
    [["striped", "stripes", "guhit", "guhitan", "stripe"], "hstripes"], [["patayo", "pinstripe"], "vstripes"],
    [["checkered", "plaid", "kuwadrado", "kwadrado"], "plaid"], [["floral", "bulaklakin", "flowery"], "floral"],
    [["polka", "batik-batik", "dots", "tuldok"], "dots"], [["plain", "walang disenyo"], "plain"],
  ];
  for (const [ws, pt] of patWords) if (has(all, ws)) { pattern = pt; break; }

  const accent = arch.accent ? CLOTH[pick(r, arch.accent)] : pick(r, ["#ffffff", "#ffd85c", "#2d2c34", "#f4a4c4", "#d6a42e"]);
  const outfit: CharSpec["outfit"] = {
    top, color: CLOTH[color], pattern, accent, pants: pick(r, PANTS),
    belt: gender === "m" && (top === "polo" || top === "uniform") ? true : undefined,
    ...(arch.outfit ?? {}),
  };

  // hair
  const hairPool = gender === "m" ? arch.hairM ?? M_HAIR : arch.hairF ?? F_HAIR;
  let style = pick(r, hairPool);
  for (let i = 0; i < 4 && used.hair.has(gender + style); i++) style = pick(r, hairPool);
  const hairWords: [string[], HairStyle][] = [
    [["kalbo", "bald", "panot na panot"], "bald"], [["panot", "balding", "nakakalbo"], "balding"], [["kulot", "curly"], "curly"],
    [["mahaba ang buhok", "long hair", "mahabang buhok"], "long"], [["ponytail", "nakapusod"], "ponytail"],
    [["spiky", "tayo ang buhok", "naka-gel"], "spiky"], [["bob", "maikling buhok"], "bob"],
    [["bun", "pusod"], "bun"], [["pigtails", "tirintas", "dalawang tali"], "pigtails"],
    [["semi-kalbo", "crew cut", "barber cut"], "crew"], [["sidepart", "hati sa gilid", "bangs"], "sidepart"], [["ahoge", "kulot sa tuktok"], "ahoge"],
  ];
  for (const [ws, h] of hairWords) if (has(all, ws)) { style = h; break; }
  used.hair.add(gender + style);
  const grey = age === "senior" || has(all, ["uban", "gray hair", "grey hair", "puti ang buhok"]);
  const hair = { style, color: grey ? pick(r, HAIR_GREY) : pick(r, HAIR_BLACK), streak: age === "adult" && r() < 0.14 ? HAIR_GREY[0] : undefined };

  // skin
  let si = Math.floor(r() * SKINS.length);
  if (has(all, ["moreno", "morena", "kayumanggi", "maitim", "tan "])) si = 5 + Math.floor(r() * 3);
  if (has(all, ["maputi", "fair", "mestizo", "mestiza"])) si = Math.floor(r() * 2);

  const spec: CharSpec = {
    name: e.name, age, kid: age === "kid" || undefined, height: Math.round(height * 100) / 100, skin: SKINS[si], hair, outfit,
    blush: gender === "f" || age === "kid" ? true : undefined, lashes: gender === "f" && age !== "kid" ? r() < 0.72 : undefined,
    ...(arch.set ?? {}),
  };

  // apply story-driven wardrobe adaptation when the script did not pin a specific top
  if (!explicitTop && storyCtx.trim()) {
    const adapted = applyStoryWardrobe(top, gender, age, arch, r, storyCtx, outfit, spec);
    if (adapted !== top) {
      outfit.top = adapted;
      if (adapted === "barong") { outfit.color = CLOTH.cream; outfit.pattern = "plain"; outfit.accent = CLOTH.khaki; }
      if (adapted === "raincoat") { outfit.color = CLOTH[pick(r, ["yellow", "sky", "orange", "mint"] as ClothName[])]; outfit.pattern = "plain"; outfit.accent = "#ffffff"; }
      if (adapted === "beach" || adapted === "jersey") { outfit.pattern = "plain"; }
      notes.push(`wardrobe adapted to "${adapted}" for story setting/occasion`);
    }
  }
  if (outfit.top === "school") {
    outfit.color = CLOTH.white;
    outfit.pattern = "plain";
    if (gender === "f") { outfit.skirt = true; outfit.pleats = true; outfit.collarBow = outfit.accent; }
    else outfit.necktie = outfit.accent;
  }
  if (gender === "f" && age !== "kid" && outfit.top !== "dress" && outfit.top !== "duster" && outfit.top !== "raincoat" && r() < 0.35) {
    outfit.skirt = true; outfit.pleats = r() < 0.6;
  }
  if (outfit.top === "apron" && !outfit.apron) outfit.apron = "#fff7ea";
  if (outfit.top === "jersey" && !outfit.number) outfit.number = String(1 + Math.floor(r() * 33));

  for (const [ch, extra] of arch.maybe ?? []) {
    const roll = r();
    if (roll >= ch || (gender === "f" && ("mustache" in extra || "stubble" in extra || "chinStubble" in extra))) continue;
    const { outfit: ox, ...rest } = extra;
    Object.assign(spec, rest);
    if (ox) spec.outfit = { ...spec.outfit, ...ox };
  }
  if (arch.hat && !spec.hat && r() < (arch.hatChance ?? 1)) {
    const [k, c] = pick(r, arch.hat);
    spec.hat = { kind: k, color: c in CLOTH ? CLOTH[c as ClothName] : c };
  }

  // trait overrides
  if (has(all, ["mataba", "chubby", "malaki ang tiyan", "chabby", "stocky", "malusog", "tabachoy"])) { spec.build = 1.15; spec.belly = 0.78; }
  if (has(all, ["payat", "thin", "skinny", "patpatin"])) { spec.build = 0.88; spec.belly = 0; }
  if (has(all, ["salamin", "glasses", "nakasalamin", "eyeglasses"])) spec.glasses = true;
  if (has(all, ["bigote", "mustache", "moustache"])) spec.mustache = true;
  if (has(all, ["balbas", "beard", "goatee"])) spec.beard = true;
  if (has(all, ["stubble", "bigote-bigote", "hindi nag-ahit"])) spec.stubble = true;
  if (has(all, ["nunal", "mole"])) spec.mole = true;
  if (has(all, ["kulubot", "wrinkle"])) spec.wrinkles = true;
  if (has(all, ["hikaw", "earring"])) spec.earrings = true;
  if (has(all, ["kwintas", "necklace", "alahas"])) spec.outfit.necklace = true;
  if (has(all, ["stetoskopyo", "stethoscope"])) spec.outfit.stethoscope = true;
  if (has(all, ["kurbata", "necktie"])) spec.outfit.necktie = spec.outfit.accent ?? "#de463c";
  if (has(all, ["sash", "sablay"])) spec.outfit.sash = "#f4cf4a";
  if (has(all, ["bimpo", "towel", "tuwalya"])) spec.towel = spec.towel ?? "#f8f4ec";
  if (has(all, ["bag", "bayong", "backpack", "sling"])) spec.bag = spec.bag ?? "#946240";
  if (has(all, ["tungkod", "cane", "baston"])) spec.cane = true;
  if (has(all, ["id ", "lanyard"])) spec.outfit.lanyard = spec.outfit.lanyard ?? "#3682d6";
  if (has(all, ["sumbrero", " cap", "cap "])) spec.hat = { kind: "cap", color: spec.hat?.color ?? CLOTH[pick(r, BRIGHT)] };
  if (has(all, ["salakot", "straw hat", "sombrero"])) spec.hat = { kind: "straw", color: "#dfb86c" };
  if (has(all, ["sunhat", "sun hat"])) spec.hat = { kind: "sunhat", color: "#e8c878" };
  if (has(all, ["bonnet", "beanie"])) spec.hat = { kind: "bonnet", color: CLOTH[pick(r, BRIGHT)] };
  if (has(all, ["hard hat", "hardhat", "helmet"])) spec.hat = { kind: "hardhat", color: "#f6c830" };
  if (has(all, ["headband", "bandana"])) spec.hat = { kind: "headband", color: CLOTH[pick(r, BRIGHT)] };
  if (has(all, ["bulaklak sa buhok", "flower in hair", "may bulaklak"])) spec.hat = { kind: "flower", color: "#f6729c" };
  if (has(all, ["walang sumbrero", "no hat"])) delete spec.hat;
  if (spec.hat && (spec.hair.style === "pigtails" || spec.hair.style === "bun") && spec.hat.kind !== "flower" && spec.hat.kind !== "headband") spec.hair.style = "long";
  if (gender === "f") { delete spec.mustache; delete spec.beard; delete spec.stubble; delete spec.chinStubble; }
  if (gender === "m" && !has(all, ["hikaw", "earring"])) delete spec.earrings;
  if (age === "kid") { delete spec.mustache; delete spec.beard; delete spec.stubble; delete spec.chinStubble; delete spec.wrinkles; delete spec.belly; delete spec.cane; spec.bigEyes = true; }

  Object.assign(spec, e.look ?? {});
  return { name: e.name, archetype: arch.id, gender, age, spec, notes };
}

/** build the whole cast from the story's cast list. Pass occasion + setting so clothing fits the story! */
export function castFromStory(entries: CastEntry[], o: CastOptions = {}): CastMember[] {
  const seed = typeof o.seed === "number" ? o.seed : hashStr(o.seed ?? "cast");
  const used = { colors: new Set<ClothName>(), hair: new Set<string>() };
  const storyCtx = ` ${o.occasion ?? ""} ${o.setting ?? ""} `.toLowerCase();
  const cast = entries.map((e) => buildMember(e, seed, used, storyCtx));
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
