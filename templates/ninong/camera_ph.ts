// Ninong camera grammar (measured on the reference clips; NINONG_STYLE_BIBLE.md 5). No three.js dependency.
//
//   const plan = camPlan(frame.wide(set.marks), [
//     { hold: 18 },                                   // holds always creep in (0.05-0.25 %/f)
//     { glide: frame.mcu(boyet, 1.62, 0.3) },         // constant-speed glide, 3-6 f ramp in, 2-4 f ramp out
//     { hold: 40 },
//     { snap: 35 },                                   // snap zoom on the punch word (+3..13 %/f)
//     { hold: 20 },
//     { whip: frame.two(nora, cora, 1.55, -0.4) },    // 40-65 px/f
//     { hold: 30 },
//     { fade: frame.wide(nextSet.marks) },            // place change: 10-15 f crossfade, never a hard cut
//   ]);
//   plan.at(f) -> { cam, from?, k? }   // from + k only during a fade: render both cams and mix (k = weight of cam)
//   checkCam(plan) -> warnings in the reference's own units (px/f at 540 wide, %/f, deg/f)
//
// Cam matches the bridge engine's Cam: pos, look, fov (vertical, degrees), roll (radians).

export type V3 = [number, number, number];
export type Cam = { pos: V3; look: V3; fov: number; roll: number };
export type Framing = Cam | ((f: number) => Cam);
export type CamFrame = { cam: Cam; from?: Cam; k?: number };

/** the measured values; px are at 540 wide (double them for 1080) */
export const NINONG_CAM = {
  fps: 30, refW: 540, aspect: 9 / 16,
  creep: 0.1,                 // %/f on holds (reference 0.05-0.25, typical 0.05-0.12)
  rampIn: 4, rampOut: 3,      // glide ramps (reference 3-6 / 2-4 f)
  slow: 12, fast: 32,         // glide plateau px/f (reference 4-18 slow, 30-35 fast trucks)
  whip: 52,                   // whip plateau px/f (reference 40-65)
  zoomRate: 2.0,              // %/f for dolly in/out during a glide (reference 1-2.7)
  glideMin: 10, glideMax: 30, // glide length in f (reference 10-30; big push/pulls may run to 40)
  whipMin: 3, whipMax: 27,    // whip length in f (3-6 typical, ~27 for a long traverse)
  snapRate: 7,                // %/f for snap zooms (reference 3-13)
  rollDeg: 0.8,               // peak roll during a lateral move (reference p90 < 1 deg/f, only during moves)
  fade: 12,                   // crossfade length for place changes (reference 10-15 f)
  maxStill: 66,               // longest stretch without a real move (reference: a move every 1-2 s)
};

// ---------------- small vector math ----------------
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
const norm = (a: V3): V3 => mul(a, 1 / (len(a) || 1));
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const D2R = Math.PI / 180;
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const get = (fr: Framing, f: number): Cam => (typeof fr === "function" ? fr(f) : fr);

/** blend two cameras the way the reference moves: the look point travels in a straight line, the camera's offset
 *  from it turns and changes length geometrically, so a dolly in/out reads as a constant %/f zoom (a straight
 *  lerp of positions would speed the zoom up as the camera gets close) */
export const mixCam = (a: Cam, b: Cam, k: number): Cam => {
  const look = lerp3(a.look, b.look, k), oa = sub(a.pos, a.look), ob = sub(b.pos, b.look), la = len(oa), lb = len(ob);
  const dir = norm(lerp3(norm(oa), norm(ob), k)), l = la * Math.pow(lb / (la || 1e-6), k);
  const ta = Math.tan((a.fov * D2R) / 2), tb = Math.tan((b.fov * D2R) / 2);
  return { pos: add(look, mul(dir, l)), look, fov: (2 * Math.atan(ta * Math.pow(tb / ta, k))) / D2R, roll: a.roll + (b.roll - a.roll) * k };
};

/** trapezoid velocity profile: ramp in over rin f, constant speed, ramp out over rout f. Returns progress 0..1 at
 *  frame n of a dur-frame move. This is the reference's move shape (not the bridge's smootherstep). */
export function trap(n: number, dur: number, rin = NINONG_CAM.rampIn, rout = NINONG_CAM.rampOut): number {
  if (n <= 0) return 0;
  if (n >= dur) return 1;
  if (rin + rout > dur) { const s = dur / (rin + rout); rin *= s; rout *= s; }
  const plat = dur - rin - rout, area = plat + rin / 2 + rout / 2;
  let s: number;
  if (n < rin) s = (n * n) / (2 * rin);
  else if (n < rin + plat) s = rin / 2 + (n - rin);
  else { const m = n - rin - plat; s = rin / 2 + plat + m - (m * m) / (2 * rout); }
  return s / area;
}

/** dolly toward the look point so the subject grows by pct % (compounded) */
export const dollyBy = (c: Cam, pct: number): Cam => {
  const k = Math.exp(-Math.log1p(pct / 100));
  return { ...c, pos: add(c.look, mul(sub(c.pos, c.look), k)) };
};
/** zoom the lens so the subject grows by pct % (camera stays put; use next to walls) */
export const zoomBy = (c: Cam, pct: number): Cam => {
  const t = Math.tan((c.fov * D2R) / 2) / (1 + pct / 100);
  return { ...c, fov: (2 * Math.atan(t)) / D2R };
};

// ---------------- projection (for auto timing and the checker) ----------------
type Basis = { pos: V3; f: V3; r: V3; u: V3; th: number; tv: number };
const basis = (c: Cam, aspect = NINONG_CAM.aspect): Basis => {
  const f = norm(sub(c.look, c.pos));
  let r = cross(f, [0, 1, 0]); if (len(r) < 1e-6) r = [1, 0, 0]; r = norm(r);
  let u = cross(r, f);
  const cr = Math.cos(c.roll), sr = Math.sin(c.roll);
  [r, u] = [add(mul(r, cr), mul(u, sr)), add(mul(u, cr), mul(r, -sr))];
  const tv = Math.tan((c.fov * D2R) / 2);
  return { pos: c.pos, f, r, u, tv, th: tv * aspect };
};
/** world point -> screen px from the frame centre (x right, y down) at W px wide */
export const project = (c: Cam, p: V3, W = NINONG_CAM.refW, aspect = NINONG_CAM.aspect): [number, number] => {
  const b = basis(c, aspect), d = sub(p, b.pos), z = Math.max(1e-4, dot(d, b.f));
  return [(dot(d, b.r) / z / b.th) * (W / 2), (-dot(d, b.u) / z / b.tv) * (W / aspect / 2)];
};

export type Motion = { pan: number; dx: number; dy: number; zoom: number; roll: number };
/** image motion between two cameras the way camera_motion.py measures it: how the content at the old frame centre
 *  (at the look distance) moves on screen in px (540 wide), how much it grows in %, and roll in deg */
export function motion(a: Cam, b: Cam, W = NINONG_CAM.refW): Motion {
  const ba = basis(a), dist = len(sub(a.look, a.pos)), w = dist * ba.th * 0.3;
  const p0 = a.look, p1 = add(a.look, mul(ba.r, w)), p2 = add(a.look, mul(ba.r, -w));
  const q0 = project(b, p0, W), q1 = project(b, p1, W), q2 = project(b, p2, W), s0 = project(a, p1, W), s2 = project(a, p2, W);
  const before = Math.hypot(s0[0] - s2[0], s0[1] - s2[1]), after = Math.hypot(q1[0] - q2[0], q1[1] - q2[1]);
  const ang = Math.atan2(q1[1] - q2[1], q1[0] - q2[0]) - Math.atan2(s0[1] - s2[1], s0[0] - s2[0]);
  return { dx: q0[0], dy: q0[1], pan: Math.hypot(q0[0], q0[1]), zoom: (after / before - 1) * 100, roll: ang / D2R };
}

/** auto duration of a move from its size on screen: pan px / plateau speed, or zoom % / zoomRate, plus the ramps */
function autoDur(a: Cam, b: Cam, speed: number, lo: number, hi: number, rin: number, rout: number) {
  const m = motion(a, b);
  const zoomTot = Math.abs(Math.log((len(sub(a.look, a.pos)) * Math.tan((a.fov * D2R) / 2)) / (len(sub(b.look, b.pos)) * Math.tan((b.fov * D2R) / 2)))) * 100;
  const pan = Math.min(m.pan, NINONG_CAM.refW * 3), ramps = (rin + rout) / 2;
  // pan sets the length within the measured 10-30 f; a big push/pull (two-shot <-> MCU) may run to hi + 10 f so the
  // zoom stays near the measured 1-2.7 %/f instead of spiking
  return Math.round(Math.max(clamp(pan / speed + ramps, lo, hi), Math.min(zoomTot / NINONG_CAM.zoomRate + ramps, hi + 10)));
}

// ---------------- the plan ----------------
export type Seg =
  | { hold: number; creep?: number; lens?: boolean }            // creep %/f (default 0.1; 0 only for inserts that must sit still); lens = zoom instead of dolly
  | { glide: Framing; dur?: number; speed?: "slow" | "fast" | number; rampIn?: number; rampOut?: number; roll?: number }
  | { whip: Framing; dur?: number; roll?: number }
  | { snap: number; dur?: number; lens?: boolean }              // total growth in % (+40 = subject 1.4x); negative pulls back
  | { follow: (f: number) => Cam; dur: number; creep?: number }  // keep a moving subject framed (walks), eased in over the ramp
  | { fade: Framing; dur?: number };                            // place change: crossfade to a camera in another set

type Piece = { a: number; b: number; kind: string; fn: (f: number) => Cam; from?: (f: number) => Cam };
export type CamPlan = { start: number; end: number; pieces: Piece[]; at: (f: number) => CamFrame };

/** build a camera track from a start framing and a list of segments, starting at frame f0 */
export function camPlan(start: Framing, segs: Seg[], f0 = 0): CamPlan {
  const C = NINONG_CAM, pieces: Piece[] = [];
  let prev: (f: number) => Cam = (f) => get(start, f), f = f0;
  for (const s of segs) {
    const a = f, p0 = prev;
    let fn: (f: number) => Cam, b: number, kind: string, from: ((f: number) => Cam) | undefined;
    if ("hold" in s) {
      const rate = s.creep ?? C.creep, op = s.lens ? zoomBy : dollyBy;
      b = a + s.hold; kind = "hold";
      fn = (x) => op(p0(x), rate * (Math.min(x, b) - a));
    } else if ("glide" in s || "whip" in s) {
      const whip = "whip" in s, to = whip ? (s as { whip: Framing }).whip : (s as { glide: Framing }).glide;
      const g = s as { dur?: number; speed?: "slow" | "fast" | number; rampIn?: number; rampOut?: number; roll?: number };
      const rin = g.rampIn ?? (whip ? 2 : C.rampIn), rout = g.rampOut ?? (whip ? 2 : C.rampOut);
      const sp = whip ? C.whip : typeof g.speed === "number" ? g.speed : g.speed === "fast" ? C.fast : C.slow;
      const dur = g.dur ?? autoDur(p0(a), get(to, a), sp, whip ? C.whipMin : C.glideMin, whip ? C.whipMax : C.glideMax, rin, rout);
      // roll leans into lateral moves: sign of the screen-x travel, peak at mid-move, gone when it settles
      const m = motion(p0(a), get(to, a)), rollPk = (g.roll ?? (m.pan > 20 ? C.rollDeg * Math.sign(m.dx) * (whip ? 1.5 : 1) : 0)) * D2R;
      b = a + dur; kind = whip ? "whip" : "glide";
      fn = (x) => {
        const k = trap(x - a, dur, rin, rout), c = mixCam(p0(Math.min(x, b)), get(to, x), k);
        return { ...c, roll: c.roll + rollPk * Math.sin(Math.PI * k) };
      };
    } else if ("snap" in s) {
      const dur = s.dur ?? clamp(Math.round(Math.abs(Math.log1p(s.snap / 100)) * 100 / C.snapRate), 2, 6), op = s.lens ? zoomBy : dollyBy;
      b = a + dur; kind = "snap";
      fn = (x) => op(p0(x), (Math.exp(Math.log1p(s.snap / 100) * trap(x - a, dur, 1, 1)) - 1) * 100);
    } else if ("follow" in s) {
      const rate = s.creep ?? C.creep / 2;
      b = a + s.dur; kind = "follow";
      fn = (x) => dollyBy(mixCam(p0(Math.min(x, a + C.rampIn)), s.follow(x), trap(x - a, C.rampIn + 4, C.rampIn, 0)), rate * (Math.min(x, b) - a));
    } else {
      const dur = s.dur ?? C.fade, to = s.fade;
      b = a + dur; kind = "fade";
      fn = (x) => dollyBy(get(to, x), C.creep * (x - a));     // the new place is already creeping in
      from = (x) => dollyBy(p0(x), C.creep * (x - a));          // the old one keeps creeping while it fades out
    }
    pieces.push({ a, b, kind, fn, from });
    prev = fn; f = b;
  }
  const end = f;
  const at = (x: number): CamFrame => {
    if (!pieces.length) return { cam: get(start, x) };
    let p = pieces[0];
    for (const q of pieces) { if (x >= q.a) p = q; else break; }
    if (p.kind === "fade" && x < p.b && p.from) return { cam: p.fn(x), from: p.from(x), k: clamp((x - p.a + 0.5) / (p.b - p.a), 0, 1) };
    return { cam: p.fn(x) };
  };
  return { start: f0, end, pieces, at };
}

// ---------------- framings ----------------
const vfovTan = (fov: number) => Math.tan((fov * D2R) / 2);
/** camera direction from an angle around the subject: yaw 0 = camera on the subject's +z side (in front of a
 *  character that faces +z), positive yaw swings the camera to the subject's left (+x) */
const around = (yaw: number): V3 => [Math.sin(yaw), 0, Math.cos(yaw)];

export const frame = {
  /** speaker MCU: head in the upper third, slight low angle. at = feet position, height in metres */
  mcu(at: V3, height: number, yaw = 0.25, o: { dist?: number; fov?: number } = {}): Cam {
    const fov = o.fov ?? 40, dist = o.dist ?? 2.4, headY = at[1] + height * 0.83;   // head centre
    const half = dist * vfovTan(fov), look: V3 = [at[0], headY - half / 4, at[2]];
    const d = around(yaw);
    return { pos: [at[0] + d[0] * dist, headY - 0.42, at[2] + d[2] * dist], look, fov, roll: 0 };
  },
  /** medium shot, waist up, at chest height */
  ms(at: V3, height: number, yaw = 0.2, o: { dist?: number; fov?: number } = {}): Cam {
    const fov = o.fov ?? 40, dist = o.dist ?? 4.2, y = at[1] + height * 0.62, d = around(yaw);
    return { pos: [at[0] + d[0] * dist, y + 0.05, at[2] + d[2] * dist], look: [at[0], y - 0.05, at[2]], fov, roll: 0 };
  },
  /** two-shot at waist height, both people filling the (portrait) frame width. yaw defaults to square-on to the
   *  line between them (from the +z side); `turn` swings it off square (radians) */
  two(a: V3, b: V3, height: number, turn = 0.15, o: { fov?: number; fill?: number; yaw?: number } = {}): Cam {
    const fov = o.fov ?? 40, mid = lerp3(a, b, 0.5), ab = sub(b, a), th = vfovTan(fov) * NINONG_CAM.aspect;
    let yaw = o.yaw ?? Math.atan2(-ab[2], ab[0]);                  // perpendicular to a-b...
    if (Math.cos(yaw) < 0) yaw += Math.PI;                         // ...on the +z side
    yaw += turn;
    const d = around(yaw), across = Math.abs(ab[0] * d[2] - ab[2] * d[0]);   // separation seen by the camera
    const dist = Math.max(2.8, (across / 2 / (o.fill ?? 0.85) + 0.3) / th), y = mid[1] + height * 0.6;
    // aim above the pair so they sit in the lower-middle with the place behind them (portrait frames are tall)
    return { pos: [mid[0] + d[0] * dist, y, mid[2] + d[2] * dist], look: [mid[0], y + dist * 0.09, mid[2]], fov, roll: 0 };
  },
  /** establishing wide ~2 m up (or the set's own wide mark) */
  wide(marks: { cams: { wide: [V3, V3] } }, fov = 50): Cam {
    const [pos, look] = marks.cams.wide;
    return { pos, look, fov, roll: 0 };
  },
  /** a set mark ([pos, look]) as a Cam */
  mark(m: [V3, V3], fov = 40): Cam { return { pos: m[0], look: m[1], fov, roll: 0 }; },
  /** full-frame flat insert (sign, phone, poster): the surface at point p facing direction n fills the frame
   *  height h (metres) */
  insert(p: V3, n: V3, h: number, fov = 30): Cam {
    const dist = (h * 0.55) / vfovTan(fov);
    return { pos: add(p, mul(norm(n), dist)), look: p, fov, roll: 0 };
  },
  /** track beside a walking subject: pos(f) = feet position; side shot in profile or 3/4 */
  walkWith(pos: (f: number) => V3, height: number, yaw = 1.2, dist = 3.6, fov = 40) {
    return (f: number): Cam => {
      const p = pos(f), d = around(yaw), y = p[1] + height * 0.6;
      return { pos: [p[0] + d[0] * dist, y, p[2] + d[2] * dist], look: [p[0], y - 0.1, p[2]], fov, roll: 0 };
    };
  },
  /** look past a foreground (gate bars, wall edge) at a subject: camera behind fg on the line from the subject */
  through(fg: V3, subject: V3, back = 1.2, fov = 45): Cam {
    const d = norm(sub(fg, subject));
    return { pos: add(fg, mul(d, back)), look: subject, fov, roll: 0 };
  },
};

// ---------------- checker ----------------
export type CamReport = {
  frames: number; still: number; medianPan: number; p90Pan: number; maxPan: number; p90Roll: number;
  moves: { kind: string; a: number; b: number; plateau: number; zoomMax: number }[];
  warnings: string[];
};
const pct = (xs: number[], q: number) => { const s = [...xs].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(q * s.length))] : 0; };

/** sample the plan frame by frame and compare it with the reference grammar */
export function checkCam(plan: CamPlan): CamReport {
  const C = NINONG_CAM, w: string[] = [], ms: Motion[] = [];
  const fadeAt = (f: number) => plan.pieces.some((p) => p.kind === "fade" && f >= p.a - 1 && f < p.b);
  for (let f = plan.start; f < plan.end - 1; f++) ms.push(motion(plan.at(f).cam, plan.at(f + 1).cam));
  const real = ms.filter((_, i) => !fadeAt(plan.start + i));        // stats leave out the jump into a fade
  const pan = real.map((m) => m.pan), roll = real.map((m) => Math.abs(m.roll));
  let still = 0, sinceMove = 0;
  ms.forEach((m, i) => {
    const f = plan.start + i;
    if (m.pan < 0.3 && Math.abs(m.zoom) < 0.02 && Math.abs(m.roll) < 0.03) still++;
    if (m.pan > 75 && !fadeAt(f)) w.push(`f${f}: jump of ${m.pan.toFixed(0)} px/f reads as a hard cut (reference has none): lengthen the move or use a fade`);
    if (Math.abs(m.roll) > 1.5) w.push(`f${f}: roll ${m.roll.toFixed(2)} deg/f (reference p90 < 1)`);
    sinceMove = m.pan > 4 || Math.abs(m.zoom) > 1 || fadeAt(f) ? 0 : sinceMove + 1;
    if (sinceMove === C.maxStill) w.push(`f${f - C.maxStill + 1}-${f}: ${C.maxStill} f without a move (reference moves every 1-2 s)`);
  });
  if (still > 0.05 * ms.length) w.push(`${still} dead-still frames: holds must creep (0.05-0.25 %/f)`);
  const moves = plan.pieces.filter((p) => p.kind !== "hold" && p.kind !== "fade").map((p) => {
    const sl = ms.slice(p.a - plan.start, p.b - plan.start);
    const plateau = pct(sl.map((m) => m.pan), 0.5), zoomMax = Math.max(0, ...sl.map((m) => Math.abs(m.zoom)));
    if (p.kind === "glide" && plateau > 40) w.push(`glide f${p.a}-${p.b}: ${plateau.toFixed(0)} px/f is whip speed: make it a whip or lengthen it`);
    if (p.kind === "whip" && plateau < 30 && zoomMax < 3) w.push(`whip f${p.a}-${p.b}: only ${plateau.toFixed(0)} px/f (reference 40-65)`);
    if (p.kind === "snap" && (zoomMax < 3 || zoomMax > 14)) w.push(`snap f${p.a}-${p.b}: ${zoomMax.toFixed(1)} %/f (reference 3-13)`);
    if (p.kind === "glide" && zoomMax > 3.5) w.push(`glide f${p.a}-${p.b}: zoom ${zoomMax.toFixed(1)} %/f (reference 1-2.7): lengthen it`);
    return { kind: p.kind, a: p.a, b: p.b, plateau, zoomMax };
  });
  return { frames: ms.length + 1, still, medianPan: pct(pan, 0.5), p90Pan: pct(pan, 0.9), maxPan: Math.max(0, ...pan), p90Roll: pct(roll, 0.9), moves, warnings: w };
}
