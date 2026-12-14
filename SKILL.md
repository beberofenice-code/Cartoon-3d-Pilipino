---
name: cartoon-3d-short
description: Make a ~55-70 s vertical Filipino cartoon story short in the "Ninong" Pinoy barangay style (flat bean-head cartoon cards with scalloped black hair and stick limbs, in a bright tropical 3D barangay with ink lines, bunting, parol stars and palms; Filipino/Taglish narration with one-word captions), rendered with three.js inside Remotion. Every new video is set in NEW places that no earlier video used (LEDGER.json), with its own region and occasion, so no two videos look alike; within a video the camera still moves between places. Captions copy the reference exactly (Inter Black 110 %, white, black outline + hard shadow, baseline at 71.5 %). The engine is the one proven on "The Bridge That Fell for a Song" (2026-10-31). Use when the user asks for a Pinoy / Filipino cartoon short, "Ninong style", "like the barangay video", a cartoon 3D story short, or says "use the cartoon short skill".
---

# Cartoon 3D story short: Pinoy "Ninong" style (three.js + Remotion)

> **Current target look: the Ninong / Pinoy barangay style.** Read `references/NINONG_STYLE_BIBLE.md` and
> `references/LOCATIONS.md` first, and compare against `references/ninong/` (stills, clips, sheets). Where the
> bridge values further down disagree with the Ninong section, **the Ninong section wins**. The bridge short is
> kept as the proven engine (world, cards, ink, lens, grade, sound, QA).
> **Every video gets new places:** never reuse a place from a finished video (`LEDGER.json`; the reference's porch,
> kitchen, street, gate, yard, sala and night yard are taken). Check with `scripts/ledger.py check` before any
> stills, and register the video with `ledger.py add` after the final render.


Proven example: **The Bridge That Fell for a Song**. It is an original 67 s short about the 1831 Broughton bridge and 74 soldiers marching in step.
- Code: `src/videos/bridge/` of your Remotion project (composition `BridgeShort`, 1080x1920, 30 fps).
- Script, voice and sound: `~/bridge-short/`.
- Style research: `references/`.

The style references are studied privately (`references/ninong/` for the current look; STYLE_BIBLE.md, reports/*.md, frames/ for the bridge look).
- Those videos are private study material. Never upload, publish or send them.
- Never copy their scripts, characters or shots. Story, characters and voice are always OUR OWN.
- Never say the channel's name in a voice-over or description.

User rules that apply:
- Language: Filipino (Tagalog) or natural Taglish, with short in-character dialogue lines.
- Captions ON, exactly like the reference: `templates/ninong/Captions.tsx` (Inter Black 900 at 110 % width, 64 px at 1920, pure white with a smooth round-join 5 px black SVG outline and hard +3.5/+4.5 px black drop shadow, baseline at 71.5 % of the height, 1-2 words per card, hard swaps, timed to words.json). Do not restyle it. No other labels.
- Voice: one steady narrator tone; character lines may be voiced separately.
- Jokes are real, checked details (prices, customs, places), never made-up "facts".
- Every new video uses places no earlier video used (`LEDGER.json`, `ledger.py check`), and a different region + occasion. Inside a video, move between places (`checkRoute` advice). Never rely on the same location or the reference's clothing — places and outfits always depend on the story.
- Standard mix: music +3 dB, SFX -6 dB, voice unchanged.
- Final export 2K vertical: 1440x2560, `--scale 1.3333`.
- Opus max verifies every check.
- Save after every step.
- "Just do it" once the script is approved.

## Ninong pipeline (CURRENT): script → story.json → words.json → Remotion
Everything is driven by two JSON files. Nothing is hand-keyed: the director works out staging, acting, camera moves and crossfades from the lines and the word timings.
1. **Script** (`templates/SCRIPT_example_ninong.md` shows the format):
   - Write a `## Cast` section: one line per character, `name | role, traits | age | m/f`. The cast and their story-adapted outfits come from these lines + the story's `occasion` and `setting` (see Characters).
   - Write the shot table with place, light and line. Run `ledger.py check` on the places.
2. **story.json** (example: `templates/ninong/example/story.json`). It holds `title, region, occasion, voice, cast[]` (the cast lines), optional `customPlaces` (`Record<string, CustomPlaceSpec>` for bespoke story-specific places beyond the 40 built-in 3D sets), and `shots[]`. Each shot has:
   - `loc` (`LocId` or custom place key) and `light`;
   - `who`: the actors, in order (the first ones take the set's actor marks);
   - `lines[]`: each with `who` (a cast name or `narrator`), `text`, and optional `expr`, `gesture`, `punch` (the word that gets a snap zoom), `react` (listeners' expressions) and `fx` (sparkle/sweat);
   - optional `walk {who, from, to}` (mark indices);
   - optional `cam {start, segs}`, a hand override of the camera.
3. **Voice and timings.** Record or generate `voice.wav` in Tagalog/Taglish and put it in `public/`, with `"voice": "voice.wav"`. Get word times from any STT (for example whisper with word timestamps), then run `python scripts/ninong_words.py story.json --stt stt.json -o words.json`. It keeps the script's spelling and uses the STT's times.
   - Without a voice yet, `python scripts/ninong_words.py story.json -o words.json` writes draft timings (~3.4 words/s) for a silent animatic.
4. **Remotion project.** Copy every `templates/ninong/*.ts(x)` file plus `templates/bridge/ink.ts` and `templates/bridge/lights.ts` into `src/videos/<name>/`, along with story.json and words.json.
   - Register the composition as in `Root_ninong.tsx`: `<Composition component={Ninong} durationInFrames={ninongFrames(story, words)} fps={30} width={1080} height={1920} defaultProps={{ story, words }} />`.
   - Install the dependencies: `npm i remotion @remotion/cli @remotion/google-fonts three@0.169 postprocessing@6.36`.
5. **What the engine does by itself** (`engine.ts` + `director.ts`):
   - Builds each place once with `buildSet` (40 bespoke 3D layouts + `story.customPlaces`) and the cast with `castFromStory(entries, { seed: title, occasion, setting })` so clothing matches the story.
   - Stages the actors on the set marks, and turns listeners toward the speaker while the speaker plays to camera.
   - Drives mouths from the word times, and expressions, gestures and fx from the lines.
   - Directs one continuous camera plan (`camera_ph.ts`):
     - glide to the speaker's MCU, whip between speakers, snap on punch words;
     - narration holds that creep and arc every ~1.7 s;
     - a 12 f crossfade on each place change (syncing per-world lighting uniforms), a continuous glide when two shots share a place;
     - a raycast keeps the camera in front of walls.
   - `checkCam` warnings go to the console. Captions come from words.json.
6. **Render.** Draft: `npx remotion render src/index.tsx NinongShort out/draft.mp4 --scale=0.5`. Final: no `--scale`, or `--scale 1.3333` for 1440x2560.
   - In a headless container add `--browser-executable=/opt/pw-browsers/chromium --gl=swiftshader --concurrency=4`. At half size this takes about 1.4 s per frame.
7. **Check, then register.** Measure the camera with `python scripts/camera_motion.py out/draft.mp4` (no cuts; pans and zooms inside the reference ranges). Then run `python scripts/ledger.py add ...` so the next video uses new places.
- Not built yet: hand props (lechon, phone, ball, money), sound effects and music for this look (the bridge `audio/` tools can be reused), and a Tagalog voice (supply your own recording or TTS).

## Pipeline (bridge engine, original)
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Record or generate `voice.wav`, then make its word timings `words.json` (any speech-to-text with word times).
   - Put them in the project folder, e.g. `~/bridge-short/voice/`.
   - Hand-fix the word timings. Everything is timed to words.json.
4. **Shot plan** in `story.ts`: copy `templates/bridge/` (the final bridge source, same as `src/videos/bridge/` of your Remotion project) to `src/videos/<name>/`, register a new composition next to `BridgeShort` in `src/Root.tsx`, and rename it.
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`~/bridge-short/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Look checks.** Run `node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5`.
   - Set `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx` to render a sandbox copy.
   - Make side-by-sides against reference frames with `python scripts/sbs_sheet.py out.jpg --ours ... --ref ...`.
   - Send them to an Opus max verifier: 1-3 images, a ≤200-word verdict.
10. **Final render.**
    - `npx remotion render src/index.ts <Comp> out/<name>/video.mp4 --codec h264 --crf 16 --scale 1.3333`
    - Mux with `-map 0:v:0 -map 1:a:0` (Remotion writes a silent audio track).
    - QA: `python scripts/short_qa.py final.mp4 out/<name>/qa shots.json` checks every frame for black, white, frozen and pop frames, plus loudness and sheets.
    - Fix anything it finds, then run a deep Opus audit.
11. **Deliver.** SendUserFile the final mp4, update memory, write notes.

## Ninong look (CURRENT TARGET; overrides the bridge values below)
Measured from `references/ninong/` (details in `references/NINONG_STYLE_BIBLE.md`).
- **Script formula (Pinoy slice of life):**
  - Hook with a time stamp and a promise or problem ("Alas-sais ng umaga, nag-post si Tito Boyet...").
  - The character travels place to place, all of them places this channel has not shown before.
  - Escalation through neighbours' reactions (short lines: "Pare", "Mare", "Iho", "Ay").
  - A time jump ("Kinahapunan", "Kinagabihan") changes both the light and the place.
  - Ironic payoff, often a callback to the first place with the light changed.
  - Example: `templates/SCRIPT_example_ninong.md`.
- **Locations (hard rule: new places every video — NEVER reuse a location):**
  - Every video's places depend on its story and must never repeat a place from an earlier finished video. Before writing the shot plan: `python scripts/ledger.py free` to see the unused places, pick the region + occasion, then `python scripts/ledger.py check --places <ids> --region ... --occasion ...` must print OK. Any reused place is an error: pick unused places or define brand-new one-off places via `story.customPlaces` (`CustomPlaceSpec`) / `EXTRA` in `locations.ts`.
  - After the final render: `python scripts/ledger.py add --title ... --places ... --region ... --occasion ...` and commit `LEDGER.json`.
  - Copy `templates/ninong/locations.ts` and `templates/ninong/lights_ph.ts` next to the bridge files in `src/videos/<name>/`.
  - Add `loc: LocId | string` (and an optional `light: LightPH`) to every shot in `story.json` (and optional `customPlaces: Record<string, CustomPlaceSpec>` for bespoke story-specific places beyond the 40 built-in layouts).
  - **3D places: use `templates/ninong/world_ph.ts`** (+ `paint_ph.ts` textures). `buildSet(loc, { occasion, seed, light, custom })` returns `{ root, light, marks }`: add `root` to the scene (placed at `LOCATIONS[loc].origin`), stand characters on `marks.actors[i]`, and start camera moves from `marks.cams.wide / ms / mcu` ([position, lookAt] in world coords). `background(light)` adds the sky dome, flat puffy clouds and rolling green hills once per scene (`NOINK` layer); `applyLight(scene, cam, light, target)` sets sun, hemi light, warm practical night/interior lamps, stylized pastel world lighting (`WORLD_LIGHT_U`), fog, and shadow box.
  - **All 40 catalogue places have bespoke hand-built 3D layouts** (`BUILT_LAYOUTS`: all 40 `LocId`s — from `sari_sari`, `barberya`, `karinderya`, `palengke`, `tricycle_terminal`, `jeepney_stop`, `basketball`, `covered_court`, `piyesta_kalye` to `dalampasigan`, `bukid`, `bundok`, `simbahan`, `silid_aralan`, `ospital`, `perya`, `bahay_kubo`, `rooftop`, `resort`, `condo`, `construction`, `sementeryo`, `ilog`, `talon`, `hagdan_palayan`, `tulay_kawayan`, etc.) PLUS `customLayout()` for `story.customPlaces`.
  - Check a place before shooting it: `templates/ninong/preview/world_preview.ts` (`?loc=...&cam=wide&light=golden&occ=Piyesta&storyCast=1`). Samples: `references/ninong/ours/world_places.png` and `world_vs_reference.png`.
  - Palms, banana/pine trees, signs, and bunting sit on `NOINK` and bunting casts no shadows so nothing gets smudged by world ink.
  - `checkUnique(places, ledger, {region, occasion})` is the same hard check in code. `checkRoute(SHOTS)` is advice within the video (≥3 places, ≤50 % each, ≤20 s per stay, a time-of-day change).
  - Place changes: a whip pan, a push through a gate, door or window, or a 12 f crossfade. Keep the tropical background layers (blue sky, flat clouds, hills, palms, wires); the decor (parol, bunting, candles) follows the video's occasion.
- **Characters & story-driven clothing (NEVER rely only on the reference's outfits; see NINONG_STYLE_BIBLE.md 2, 2b, 2c, 5b):**
  - **Use `templates/ninong/character.ts`** (render-verified side-by-side against references in `references/ninong/ours/char_vs_reference.png`). `new Character(spec)` builds a 3D toon character from a `CharSpec` (wide bean head `w/h ~1.16`, pear-bell torso with vertical gloss highlight, matte custom toon shader `charToonMat`, curved comic hair shine streaks, bold uniform outline `#251b1e` with alpha-cutout hair mask, curved tube limbs, mitten hands, tapered flat L-feet `FOOT_GEO`, and soft ground contact shadow disc). Each frame, call `update({ t, yaw, headYaw, walk, talking, expr, mouth, gesture, laugh, sparkle, sweat })`.
  - Wiring into the engine: place each by `root.position`, call `setLayer(NOINK)` so world ink never double-outlines them, and drive `talking` from `words.json`. `handWorld(side)` gives the hand position for props.
  - **The story decides BOTH the cast AND their clothing.** Every script has a `## Cast` section (`- name | role, traits | age | m/f`). Always pass `{ seed: story.title, occasion: story.occasion, setting: story.shots.map(s => s.loc).join(" ") }` into `castFromStory(...)` in `templates/ninong/cast_ph.ts` (`engine.ts` does this automatically):
    - **38 Filipino archetypes** (`ARCHETYPES`): tindera/tindero, driver, kapitan, kagawad, tanod, guro, estudyante, bata, teen, nanay, tatay, lola/lolo, marites, tambay, mangingisda, magsasaka, vendor, nurse/BHW, doktor, barbero, kusinero, guard, karpintero, OFW, rider, player, vlogger, tita/tito, kuya/ate, pulis, pari, opisina, musiko, kapitbahay.
    - **18 clothing `Top` types** (`tee`, `polo`, `dress`, `apron`, `jersey`, `blouse`, `sando`, `barong`, `hoodie`, `uniform`, `jacket`, `vest`, `duster`, `school`, `scrubs`, `filipiniana`, `beach`, `raincoat`), **13 hairstyles** (+ `sidepart`, `ahoge`), **8 hats** (+ `sunhat`, `bonnet`), and accessories (`necktie`, `pleats`, `pocketPen`, `stethoscope`, `sash`, `lanyard`, `necklace`).
    - **Automatic story-context wardrobe adaptation (`applyStoryWardrobe`)**: everyday outfits adapt to the story's setting & occasion (beachwear/sunhats at coastal resorts, bright raincoats/jackets in rainy/storm stories, hoodies/bonnets in cold mountain stories, Barong Tagalog/Filipiniana/sashes at weddings, graduations, or church, crisp school uniforms in classrooms, jerseys at barangay ligas) while preserving job uniforms and explicit script traits.
    - Check the cast before shooting with `templates/ninong/preview/cast_preview.ts` (`mode=story`). Examples: `references/ninong/ours/cast_roles.png` (55 role variants), `cast_story_lechon.png`, `cast_story_bangka.png`.
  - `PRESETS` are examples of OUR cast (Tito Boyet, Tita Nora, Aling Cora, Tambay Jun, Bunso). Always generate fresh casts and story-appropriate outfits per video; never recreate the reference's characters or copy their clothes.
- **Character movement:**
  - Talking mouth changes every 2-3 f. Head bob and tilt on stressed words. Expressions switch instantly on a word.
  - A laugh tilts the head back 10-15° for 4-6 f. Blinks last 2-4 f, every 1.5-3 s.
  - Walks: a 5-10° forward lean, lifted knees, a bouncy bob, a small arm swing, filmed in 3/4 or profile with the camera tracking.
  - Big held gestures (arm up with a prop, hands on hips, arms out). Idle sway of 1-2 %; nobody freezes.
  - Hand-drawn 4-point yellow sparkles with dark outline pop in (`0 → 1.2 → 1` over 4 f) around happy faces; a glossy blue sweat drop slides down on embarrassment.
- **Colour & Light (`lights_ph.ts` + `WORLD_TUNE_PH`):**
  - Verified against reference medians (`Y p50 ≈ 0.58–0.63`, `p05 ≈ 0.13–0.28`, `Sat50 ≈ 0.45–0.62`).
  - Stylized pastel world lighting (`WORLD_LIGHT_U`) keeps shaded walls bright & saturated (like reference mint `#51a689`), never muddy grey, while casting crisp sun shadows.
  - Noon sky stays deep blue to the horizon (`#1e8de4 → #42a2fc`); golden hour uses warm amber/peach tint (`#f4d2bc`); night uses deep navy (`#081b4b`) + HDR bloom parol/lights + warm practical `PointLight`s lighting the actors & foreground.
- **World ink and texture:**
  - Whisper-thin world ink accent (`widthNear: 2.2 * px`, `widthFar: 1.1 * px`, `strength: 0.34`, `#2b2024`) on architectural silhouettes & creases only — never thick black outlines on palms, signs, banderitas, or characters (`NOINK`), so bold-inked characters pop cleanly.
  - Crisp pastel textures in `paint_ph.ts` (`hollowBlock`, `plaster` with non-repeating dado, warm golden sand `dirt` + stepping slabs, `concrete`, `tiles`, `facadePH`, `signTex`, `courtFloor`, `sawali`, `adobeStone`, `waterTex`, `ricePaddy`, `chalkboardTex`).
- **Camera: use `templates/ninong/camera_ph.ts`.** Write each shot as `camPlan(startFraming, [segments])`:
  - `{ hold: n }` creeps in by itself (0.1 %/f). `{ glide: framing }` is a constant-speed move with 4 f in and 3 f out ramps; the duration comes from the size of the move.
  - `{ whip: framing }` moves at 52 px/f, with a small roll that leans into the move. `{ snap: 35 }` is a snap zoom on the punch word. `{ follow: fn, dur }` tracks a walk. `{ fade: framing }` changes place with a 12 f crossfade.
  - Framings come from `frame.mcu / ms / two / wide / mark / insert / walkWith / through`, using actor marks and heights.
  - Each frame, `plan.at(f)` returns `{ cam, from?, k? }`. While a fade runs, render `from` and `cam` and mix them with weight `k` (updating `WORLD_LIGHT_U` per world!). Cam has the same shape as the bridge's (`pos, look, fov, roll`).
  - **Run `checkCam(plan)` and fix every warning** (hard jumps, dead-still frames, 66 f without a move, glide too fast or zooming too hard, a weak whip or snap).
  - Verify a render with `python scripts/camera_motion.py out.mp4` (`references/ninong/ours/camera_test_frames.png`).
- **Camera values** (measured with feature tracking, NINONG_STYLE_BIBLE.md 5; px at 1080 wide):
  - **No hard cuts.** Everything is continuous camera travel; place changes are 10-15 f crossfades or a fast truck past a foreground.
  - Holds always creep in at 0.05-0.25 %/f.
  - Moves are constant-speed glides with short ramps (in 3-6 f, out 2-4 f), lasting 10-30 f at 8-36 px/f (slow) or 60-70 px/f (fast trucks), usually a pan combined with a dolly (+1-2.7 %/f or -1.5 to -2.5 %/f).
  - Whips at 80-130 px/f for 3-6 f. Snap zooms of +3 to +13 %/f over 2-6 f on punch words.
  - Rolls ≤1 °/f, only during moves. A move every 1-2 s.
  - Shots: speaker MCU at a slight low angle, two-shot at waist height, full-frame flat UI inserts with a slow push, establishing wide ~2 m up.
  - DOF medium on MCUs, none on wides and inserts.
- **Captions:**
  - Copy `templates/ninong/Captions.tsx` and run `npm i @remotion/google-fonts`. Add `<Captions words={WORDS} />` as the last child of the root `<AbsoluteFill>`, with `WORDS` imported from `words.json`.
  - Smooth round-join SVG `<text>` (`paintOrder="stroke fill"`, `strokeLinejoin="round"`, zero miter spikes): Inter Black at 110 % width, pure white, `5 px` black outline, hard `+3.5/+4.5 px` black drop shadow, baseline at 71.5 % (`y = 1373` at 1920), 1-2 words per card, hard swaps.
  - Never frame a face or a UI insert under the caption band (`y ≈ 1300-1400` at 1920).
- **Never copy the reference** cast (Jojo, Mareng Liza, the lola, the kids), its lines, its clothes, or its props/jokes (Ninong ATM, GCash/QR). No real brand logos in UI inserts.

## Final look values: bridge engine baseline (after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (copy to `src/videos/<name>/`): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Opus max scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Bridge look targets (old reference; see references/reports/; the Ninong section overrides these)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (how the bridge look was reached; reuse for any "make it look like X" pass)
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh Opus max agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` stills still render a 1080x1920 buffer.
- **Disk:** every Remotion bundle copies `public/` (~1.3 GB) into `the temp folder\remotion-webpack-bundle-*` and never deletes it. 60+ GB filled the system drive during the bridge passes and a render died with ENOSPC. Always render with `export TEMP='<big drive>/remotion-tmp' TMP='<big drive>/remotion-tmp'` (bridge-stills.mjs sets it itself) and ask the user before deleting old bundle folders in the shared the temp folder (auto mode blocks the sweep). <big drive>/remotion-tmp fills too (~500 folders / 110 GB after the 4 bridge rounds): when a project is finished and nothing is rendering, delete its `remotion-webpack-bundle-*` and `puppeteer_dev_chrome_profile-*` folders there.
- In JS strings write `"<big drive>/remotion-tmp"`, never `"<big drive>\remotion-tmp"` (`\r` becomes a carriage return).
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Sub-agents can't write report files in this harness: ask them for a ≤150-word final message and save it yourself to `out/<name>/<n>/REPORT.md`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- 2K renders run ~4 fps (≈10 min for 67 s). Stills at 0.5 take 3-8 s each after a ~40 s bundle.
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
