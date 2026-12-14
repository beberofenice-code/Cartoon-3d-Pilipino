// Renders any frame of a Ninong short from story.json + words.json (no React; Ninong.tsx wraps it for Remotion).
// One three.js scene per place (buildSet, supporting all 40 catalogue places + story.customPlaces), story-driven
// cast & wardrobe (castFromStory with occasion + setting context), one continuous camera plan (director.ts),
// reference-calibrated whisper-thin world ink (bold outlines stay on characters on the NOINK layer), HDR emissive
// bloom, and NEUTRAL tone mapping. Crossfades draw outgoing place on canvas A and incoming place on canvas B.
import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, ToneMappingEffect, ToneMappingMode, BloomEffect, BlendFunction } from "postprocessing";
import { InkPass, NOINK } from "./ink";
import { buildSet, applyLight, WORLD_LIGHT_U, type BuiltSet } from "./world_ph";
import { WORLD_TUNE_PH } from "./lights_ph";
import { Character, type CharSpec } from "./character";
import { castFromStory, parseCast } from "./cast_ph";
import { frame as framing, checkCam, type Cam, type CamReport } from "./camera_ph";
import { timeline, stageShot, directCamera, actorState, shotAt, type Story, type StoryWord, type Timeline, type Staged } from "./director";
import type { CamPlan } from "./camera_ph";

type Place = { key: string; set: BuiltSet; scene: THREE.Scene; chars: Map<string, Character>; litFor: number };
type View = { r: THREE.WebGLRenderer; cam: THREE.PerspectiveCamera; canvas: HTMLCanvasElement; comp?: EffectComposer; rp?: RenderPass; ink?: InkPass };

export class NinongEngine {
  readonly tl: Timeline;
  readonly plan: CamPlan;
  readonly openAt: number[];
  readonly staged: Staged[];
  readonly report: CamReport;
  readonly specs = new Map<string, CharSpec>();
  readonly A: View; readonly B: View;
  private places = new Map<string, Place>();

  constructor(readonly story: Story, words: StoryWord[], readonly W: number, readonly H: number, fps = 30) {
    this.tl = timeline(story, words, fps);
    // Story-driven cast & wardrobe: occasion + locations + region guide everyday outfits automatically!
    const setting = `${story.region} ${story.shots.map((s) => s.loc).join(" ")}`;
    const castOpts = { seed: story.title, occasion: story.occasion, setting };
    const cast = castFromStory(parseCast("## Cast\n" + story.cast.join("\n")), castOpts);
    for (const c of cast) this.specs.set(c.name, c.spec);
    const extra = [...new Set(story.shots.flatMap((s) => s.who))].filter((w) => !this.specs.has(w));
    if (extra.length) {
      for (const c of castFromStory(extra.map((name) => ({ name })), { ...castOpts, seed: story.title + "+" })) {
        this.specs.set(c.name, c.spec);
      }
    }
    // Places and staging
    this.staged = this.tl.shots.map((sh) => {
      const pl = this.place(sh.key, sh.loc, sh.light);
      const heights = sh.who.map((w) => this.specs.get(w)!.height);
      return { shot: sh, pos: stageShot(pl.set.marks.actors, sh.who.length), heights, wide: framing.wide(pl.set.marks), ms: framing.mark(pl.set.marks.cams.ms), clear: this.clearance(pl) };
    });
    const d = directCamera(this.tl, this.staged);
    this.plan = d.plan; this.openAt = d.openAt;
    this.report = checkCam(this.plan);
    if (this.report.warnings.length) console.warn("[ninong camera]", this.report.warnings.join("\n"));
    this.A = this.view(); this.B = this.view();
    this.B.canvas.style.opacity = "0";
  }

  private view(): View {
    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, { position: "absolute", left: "0", top: "0", width: "100%", height: "100%" });
    const r = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
    r.setSize(this.W, this.H, false); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.outputColorSpace = THREE.SRGBColorSpace;
    const cam = new THREE.PerspectiveCamera(40, this.W / this.H, 0.3, 600); cam.layers.enable(NOINK);
    return { r, cam, canvas };
  }

  private place(key: string, loc: Story["shots"][number]["loc"], light?: Story["shots"][number]["light"]): Place {
    let p = this.places.get(key);
    if (p) return p;
    const custom = this.story.customPlaces?.[loc];
    const set = buildSet(loc, { occasion: this.story.occasion, light, seed: 1 + this.places.size, custom });
    const scene = new THREE.Scene(); scene.add(set.root);
    p = { key, set, scene, chars: new Map(), litFor: -1 };
    this.places.set(key, p);
    return p;
  }

  private clearance(p: Place) {
    const rc = new THREE.Raycaster(); rc.layers.enableAll(); p.set.root.updateMatrixWorld(true);
    const solid: THREE.Object3D[] = [];
    p.set.root.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || !m.geometry) return; m.geometry.computeBoundingSphere(); if (m.geometry.boundingSphere!.radius * Math.max(m.scale.x, m.scale.y, m.scale.z) < 30) solid.push(m); });
    const o = new THREE.Vector3(), d = new THREE.Vector3();
    return (look: [number, number, number], pos: [number, number, number]) => {
      o.set(...look); d.set(pos[0] - look[0], pos[1] - look[1], pos[2] - look[2]);
      const L = d.length(); rc.set(o, d.normalize()); rc.far = L + 0.4;
      const hit = rc.intersectObjects(solid, false).find((h) => h.distance > 0.5);
      return hit ? hit.distance : Infinity;
    };
  }

  private composer(p: Place, v: View) {
    if (!v.comp) {
      const px = this.H / 1920;
      v.comp = new EffectComposer(v.r, { frameBufferType: THREE.HalfFloatType, multisampling: 4 });
      v.rp = new RenderPass(p.scene, v.cam); v.comp.addPass(v.rp);
      // Reference-matched whisper-thin subtle world accent lines: keeps bright pastel 3D world clean & airy
      // (env2/env3/main1), letting the bold-inked characters on NOINK pop cleanly off the set!
      v.ink = new InkPass(p.scene, v.cam, {
        color: "#2b2024", strength: 0.34, widthNear: 2.2 * px, widthFar: 1.1 * px,
        creaseScale: 0.65, depthLo: 0.015, depthHi: 0.04, concaveGain: 0.35,
      });
      v.comp.addPass(v.ink);
      const bloom = new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.48, luminanceThreshold: 1.05, luminanceSmoothing: 0.22, mipmapBlur: true, radius: 0.62 });
      v.comp.addPass(new EffectPass(v.cam, bloom, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL })));
      v.comp.setSize(this.W, this.H, false);
    }
    v.rp!.mainScene = p.scene;
    (v.ink as unknown as { world: THREE.Scene }).world = p.scene;
    return v.comp;
  }

  private char(p: Place, who: string) {
    let c = p.chars.get(who);
    if (!c) { c = new Character(this.specs.get(who)!); c.setLayer(NOINK); p.scene.add(c.root); p.chars.set(who, c); }
    return c;
  }

  private draw(i: number, f: number, k: Cam, v: View) {
    const st = this.staged[i], sh = st.shot, p = this.places.get(sh.key)!;
    const light = sh.light ?? p.set.light;
    v.cam.position.set(...k.pos); v.cam.up.set(0, 1, 0); v.cam.lookAt(...k.look); v.cam.rotateZ(k.roll);
    v.cam.fov = k.fov; v.cam.updateProjectionMatrix();
    if (p.litFor !== i) {
      const k0 = this.plan.at(this.openAt[i] + 1).cam, c0 = v.cam.clone(); c0.position.set(...k0.pos); c0.lookAt(...k0.look);
      applyLight(p.scene, c0, light, new THREE.Vector3(...st.pos[0])); p.litFor = i;
    } else {
      // Keep shared stylized world shading uniforms synced during crossfades between different times of day
      const T = WORLD_TUNE_PH[light];
      WORLD_LIGHT_U.uShadeFloor.value = T.shadeFloor;
      WORLD_LIGHT_U.uSunBoost.value = T.sunBoost;
      WORLD_LIGHT_U.uShadeTint.value.set(T.shadeTint);
    }
    for (const [who, c] of p.chars) c.root.visible = sh.who.includes(who);
    sh.who.forEach((who, a) => {
      const c = this.char(p, who), s = actorState(this.tl, st, a, f, k.pos);
      c.root.visible = true; c.root.position.set(...s.pos); c.update(s);
    });
    this.composer(p, v).render();
  }

  private trim(keep: string[]) {
    for (const p of this.places.values()) {
      if (keep.includes(p.key) || p.litFor < 0) continue;
      p.litFor = -1;
      p.scene.children.filter((o) => o.userData.phLight).forEach((o) => { p.scene.remove(o); (o as THREE.DirectionalLight).shadow?.map?.dispose(); });
    }
  }

  render(f: number) {
    const i = shotAt(this.openAt, f), cf = this.plan.at(f);
    this.trim([this.staged[i].shot.key, this.staged[Math.max(0, i - 1)].shot.key]);
    if (cf.from && i > 0) {
      this.draw(i - 1, f, cf.from, this.A);
      this.draw(i, f, cf.cam, this.B);
      this.B.canvas.style.opacity = String(cf.k ?? 1);
    } else {
      this.draw(i, f, cf.cam, this.A);
      this.B.canvas.style.opacity = "0";
    }
  }
}
