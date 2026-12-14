// The Ninong director: turns story.json + words.json into everything a frame needs, with no hand-keyed animation.
//   timeline(story, words)   -> shots with frame ranges, lines with frame ranges, punch frames
//   stageShot(...)           -> where each actor stands (the set's actor marks, extra people placed around them)
//   directCamera(...)        -> ONE camera plan for the whole video (camera_ph.ts grammar): holds creep, glides to the
//                               speaker's MCU on each line, whips between speakers, snap zooms on punch words,
//                               small arcs so nothing holds longer than ~1.7 s, crossfades on place changes and a
//                               continuous glide when two shots share a place (no hard cuts anywhere)
//   actorState(...)          -> per-frame CharState: facing (listeners turn to the speaker, the speaker plays to
//                               camera), talking from the word timings, expressions / gestures / fx from the lines
import type { CharState, Expr, Gesture } from "./character";
import type { LocId } from "./locations";
import type { LightPH } from "./lights_ph";
import type { CustomPlaceSpec } from "./world_ph";
import { camPlan, frame, type Cam, type CamPlan, type Seg, type V3 } from "./camera_ph";

export type StoryLine = {
  who: string; text: string; expr?: Expr; gesture?: Gesture;
  punch?: string;                                 // the word (as written) that gets a snap zoom
  react?: Record<string, Expr>;                   // listeners' expressions during this line
  fx?: { sparkle?: string[]; sweat?: string[] };
};
export type StoryShot = {
  loc: LocId | string; light?: LightPH; who: string[]; lines: StoryLine[];
  walk?: { who: string; from: number; to: number; at?: [number, number] };   // mark indices; at = fraction of the shot
  cam?: { start?: "wide" | "group" | "mcu"; segs?: Seg[] };                 // optional hand override
};
export type Story = {
  title: string; region: string; occasion: string; voice?: string | null;
  cast: string[]; shots: StoryShot[];
  customPlaces?: Record<string, CustomPlaceSpec>;                            // brand-new story-specific places
};
export type StoryWord = { w: string; s: number; e: number; shot: number; line: number; who: string };

export type TLine = StoryLine & { a: number; b: number; punchF?: number };
export type TShot = Omit<StoryShot, "lines"> & { i: number; a: number; b: number; lines: TLine[]; key: string };
export type Timeline = { fps: number; total: number; shots: TShot[]; words: StoryWord[] };

export const FADE = 12;

/** frame ranges from the word timings: a shot starts 0.35 s before its first word and runs to the next shot */
export function timeline(story: Story, words: StoryWord[], fps = 30): Timeline {
  const F = (s: number) => Math.round(s * fps);
  const first = (i: number) => words.find((w) => w.shot === i);
  const shots: TShot[] = story.shots.map((sh, i) => {
    const w0 = first(i);
    const a = i === 0 ? 0 : Math.max(0, F((w0?.s ?? 0) - 0.35));
    const lines: TLine[] = sh.lines.map((ln, li) => {
      const ws = words.filter((w) => w.shot === i && w.line === li);
      const la = ws.length ? F(ws[0].s) : a, lb = ws.length ? F(ws[ws.length - 1].e) : a;
      const pw = ln.punch ? ws.find((w) => w.w === ln.punch) ?? ws.find((w) => w.w.toLowerCase().startsWith(ln.punch!.toLowerCase().replace(/[^\p{L}\d]/gu, ""))) : undefined;
      return { ...ln, a: la, b: lb, punchF: pw ? F(pw.s) : undefined };
    });
    return { ...sh, i, a, b: 0, lines, key: `${sh.loc}|${sh.light ?? ""}` };
  });
  const last = words[words.length - 1];
  const total = F((last?.e ?? 1) + 1.2);
  shots.forEach((s, i) => { s.b = i + 1 < shots.length ? shots[i + 1].a : total; });
  return { fps, total, shots, words };
}

/** where each actor stands: the set's marks first, extra people in a loose arc around them */
export function stageShot(marks: V3[], n: number): V3[] {
  const out: V3[] = [];
  const cx = marks.reduce((s, m) => s + m[0], 0) / marks.length, cz = marks.reduce((s, m) => s + m[2], 0) / marks.length;
  for (let i = 0; i < n; i++) {
    if (i < marks.length) { out.push(marks[i]); continue; }
    const k = i - marks.length, side = k % 2 ? -1 : 1, ring = 1 + Math.floor(k / 2);
    out.push([cx + side * (1.3 + 0.6 * ring), marks[0][1], cz - 0.7 * ring]);
  }
  return out;
}

/** clear(look, pos) = how far from the look point toward pos the camera can go before a wall / roof / prop blocks
 *  it (Infinity if clear). Supplied by the engine (a raycast against the set). */
export type Staged = { shot: TShot; pos: V3[]; heights: number[]; wide: Cam; ms?: Cam; clear?: (look: V3, pos: V3) => number };
const centroid = (ps: V3[]): V3 => [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps[0][1], ps.reduce((s, p) => s + p[2], 0) / ps.length];

/** position of an actor at frame f (walks interpolate between marks) */
export function actorPos(st: Staged, k: number, f: number): { p: V3; walk: number | null; dir: number } {
  const sh = st.shot, w = sh.walk, who = sh.who[k];
  if (!w || w.who !== who) return { p: st.pos[k], walk: null, dir: 0 };
  const [u0, u1] = w.at ?? [0.05, 0.6];
  const a = sh.a + (sh.b - sh.a) * u0, b = sh.a + (sh.b - sh.a) * u1;
  const from = st.pos[w.from] ?? st.pos[k], to = st.pos[w.to] ?? st.pos[k];
  const u = Math.min(1, Math.max(0, (f - a) / Math.max(1, b - a)));
  const p: V3 = [from[0] + (to[0] - from[0]) * u, from[1], from[2] + (to[2] - from[2]) * u];
  const dist = Math.hypot(to[0] - from[0], to[2] - from[2]);
  return { p, walk: u > 0 && u < 1 ? (u * dist) / 0.9 : null, dir: Math.atan2(to[0] - from[0], to[2] - from[2]) };
}

// ---------------- camera ----------------
type Framing = "wide" | "group" | "mcu" | "arcL" | "arcR";
/** keep the camera in front of walls: pull it toward the look point and widen the lens to keep the framing */
function safe(st: Staged, c: Cam): Cam {
  if (!st.clear) return c;
  const d = Math.hypot(c.pos[0] - c.look[0], c.pos[1] - c.look[1], c.pos[2] - c.look[2]), m = st.clear(c.look, c.pos);
  if (m >= d) return c;
  const d2 = Math.max(0.9, m - 0.35), k = d2 / d;
  const fov = Math.min(72, (2 * Math.atan((Math.tan((c.fov * Math.PI) / 360) * d) / d2) * 180) / Math.PI);
  return { ...c, fov, pos: [c.look[0] + (c.pos[0] - c.look[0]) * k, c.look[1] + (c.pos[1] - c.look[1]) * k, c.look[2] + (c.pos[2] - c.look[2]) * k] };
}
function framingCam(st: Staged, kind: Framing, who = 0): Cam {
  const raw = rawFraming(st, kind, who), s = safe(st, raw);
  // a group shot that had to squeeze in front of a wall: use the set's own hand-placed medium shot instead
  if (kind !== "mcu" && kind !== "wide" && st.ms && s.fov > raw.fov + 8) {
    const base = safe(st, st.ms);
    if (kind === "group") return base;
    const sg = kind === "arcL" ? 1 : -1, d: V3 = [base.pos[0] - base.look[0], 0, base.pos[2] - base.look[2]], c = Math.cos(0.12 * sg), sn = Math.sin(0.12 * sg);
    return safe(st, { ...base, pos: [base.look[0] + d[0] * c + d[2] * sn, base.pos[1], base.look[2] - d[0] * sn + d[2] * c] });
  }
  return s;
}
function rawFraming(st: Staged, kind: Framing, who = 0): Cam {
  const p = st.pos, h = st.heights;
  if (kind === "wide") return st.wide;
  if (kind === "mcu") return frame.mcu(p[who], h[who], who % 2 ? -0.3 : 0.3);
  // group: a two-shot of the first two (or a medium on the only one)
  const base = p.length > 1 ? frame.two(p[0], p[1], Math.max(h[0], h[1]), 0.12) : frame.ms(p[0], h[0], 0.2);
  if (kind === "group") return base;
  // arcs: the group framing swung a little around its look point (a slow lateral glide for narration)
  const s = kind === "arcL" ? 1 : -1, ang = 0.22 * s, d: V3 = [base.pos[0] - base.look[0], base.pos[1] - base.look[1], base.pos[2] - base.look[2]];
  const c = Math.cos(ang), sn = Math.sin(ang);
  return { ...base, pos: [base.look[0] + d[0] * c + d[2] * sn, base.pos[1], base.look[2] - d[0] * sn + d[2] * c] };
}

/** the whole video's camera, as one continuous plan (frame 0 .. total). openAt[i] = the frame where the camera
 *  starts moving into shot i (its fade or glide): render shot i's set from there on (a move can run a few frames
 *  past the word-timed shot start when lines are tight) */
export function directCamera(tl: Timeline, staged: Staged[]): { plan: CamPlan; openAt: number[] } {
  const segs: Seg[] = [], openAt: number[] = [];
  let t = 0;
  const hold = (n: number) => { if (n > 0) { segs.push({ hold: n }); t += n; } };
  const move = (s: Seg, dur: number) => { segs.push({ ...s, dur } as Seg); t += dur; };
  let cur: { kind: Framing; who: number } = { kind: "wide", who: 0 }, start: Cam | null = null;
  let arcFlip = 1;
  /** fill time up to frame E with creeping holds, breaking any hold over ~1.7 s with a slow arc */
  const fillTo = (st: Staged, E: number) => {
    while (E - t > 52) {
      hold(26);
      if (cur.kind === "mcu") { move({ glide: framingCam(st, "group") }, 22); cur = { kind: "group", who: 0 }; }
      else { const k: Framing = arcFlip > 0 ? "arcL" : "arcR"; arcFlip = -arcFlip; move({ glide: framingCam(st, k) }, 24); cur = { kind: k, who: 0 }; }
    }
    hold(E - t);
  };
  tl.shots.forEach((sh, si) => {
    const st = staged[si];
    const want: Framing = sh.cam?.start ?? (si === 0 ? "wide" : sh.lines[0]?.who !== "narrator" ? "group" : si % 3 === 1 ? "wide" : "group");
    const open = framingCam(st, want);
    openAt[si] = t;
    if (si === 0) { start = open; cur = { kind: want, who: 0 }; }
    else if (tl.shots[si - 1].key !== sh.key) { move({ fade: open }, FADE); cur = { kind: want, who: 0 }; }
    else { move({ glide: open }, 20); cur = { kind: want, who: 0 }; }
    if (sh.cam?.segs) { for (const s of sh.cam.segs) segs.push(s); t = sh.b; return; }   // hand plan (must fill the shot)
    for (const ln of sh.lines) {
      const k = sh.who.indexOf(ln.who);
      const E = Math.max(t, ln.a - 3);
      fillTo(st, E);
      if (k >= 0 && sh.who.length > 1 && !(cur.kind === "mcu" && cur.who === k)) {
        const whip = cur.kind === "mcu" && cur.who !== k;
        move(whip ? { whip: framingCam(st, "mcu", k) } : { glide: framingCam(st, "mcu", k) }, whip ? 8 : 24);
        cur = { kind: "mcu", who: k };
      } else if (k < 0 && cur.kind === "mcu") {
        move({ glide: framingCam(st, "group") }, 22); cur = { kind: "group", who: 0 };
      }
      if (ln.punchF !== undefined && ln.punchF - 1 > t) { fillTo(st, ln.punchF - 1); move({ snap: cur.kind === "mcu" ? 18 : 32 }, 4); }
    }
    fillTo(st, sh.b);
  });
  return { plan: camPlan(start ?? staged[0].wide, segs, 0), openAt };
}

// ---------------- acting ----------------
const TALK_GAP = 0.3;
/** is `who` speaking at time t (s)? (word times, small gaps inside a line count as talking) */
export function talkingAt(words: StoryWord[], who: string, t: number) {
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (w.who !== who) continue;
    if (t >= w.s - 0.03 && t <= w.e + 0.03) return true;
    const n = words[i + 1];
    if (n && n.who === who && n.line === w.line && t > w.e && t < n.s && n.s - w.e < TALK_GAP) return true;
  }
  return false;
}

const TALK_GESTURES: Gesture[] = ["armsOut", "point", "chest", "hips", "shrug"];
const hash = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** which shot the camera is in at frame f */
export const shotAt = (openAt: number[], f: number) => { let k = 0; openAt.forEach((a, i) => { if (f >= a) k = i; }); return k; };

/** the current line of a shot at frame f (the last one that started), or -1 */
const lineAt = (sh: TShot, f: number) => { let k = -1; sh.lines.forEach((l: TLine, i) => { if (f >= l.a - 2) k = i; }); return k; };

/** full CharState for actor k of a staged shot at frame f; camPos = where the camera is (actors play to it) */
export function actorState(tl: Timeline, st: Staged, k: number, f: number, camPos: V3): CharState & { pos: V3 } {
  const sh = st.shot, who = sh.who[k], t = f / tl.fps;
  const li = lineAt(sh, f), ln = li >= 0 ? sh.lines[li] : undefined;
  const { p, walk, dir } = actorPos(st, k, f);
  const speaking = ln?.who === who && f <= ln.b + 6;
  // facing: a blend of "toward the camera" and "toward whoever matters" (the speaker, or the listeners if I speak)
  const toCam = Math.atan2(camPos[0] - p[0], camPos[2] - p[2]);
  const spk = ln ? sh.who.indexOf(ln.who) : -1;
  const others = st.pos.filter((_, i) => i !== k);
  const focus = spk >= 0 && spk !== k ? st.pos[spk] : others.length ? centroid(others) : camPos;
  const toFocus = Math.atan2(focus[0] - p[0], focus[2] - p[2]);
  const mixA = (a: number, b: number, u: number) => { let d = b - a; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; return a + d * u; };
  let yaw = walk !== null ? dir : mixA(toCam, toFocus, speaking ? 0.3 : spk >= 0 && spk !== k ? 0.6 : 0.35);
  // expressions / gestures
  let expr: Expr = "neutral", gesture: Gesture = "rest";
  if (ln && ln.who === who && f <= ln.b + 20) { expr = ln.expr ?? "happy"; gesture = ln.gesture ?? TALK_GESTURES[Math.floor(hash(sh.i * 7 + li) * TALK_GESTURES.length)]; }
  else if (ln?.react?.[who]) { expr = ln.react[who]; gesture = expr === "surprised" ? "armsOut" : expr === "smug" ? "hips" : expr === "laugh" ? "chest" : "rest"; }
  else if (li > 0) { const prev = sh.lines.slice(0, li).reverse().find((l) => l.react?.[who] || l.who === who); if (prev) expr = prev.who === who ? (prev.expr ?? "happy") : prev.react![who]; }
  else expr = hash(k + sh.i) > 0.5 ? "happy" : "neutral";
  if (walk !== null) gesture = "rest";
  const sparkle = ln?.fx?.sparkle?.includes(who) ? 1 : undefined, sweat = ln?.fx?.sweat?.includes(who) ? 1 : undefined;
  return {
    pos: p, t, yaw, walk, talking: talkingAt(tl.words, who, t), expr, gesture, sparkle, sweat,
    headTilt: speaking ? 0.05 * Math.sin(t * 2.3 + k) : 0, seed: k * 3.1 + sh.i,
  };
}
