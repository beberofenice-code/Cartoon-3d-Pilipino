# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 55-70 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, lens blur, moving cameras and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

**Current style: Pinoy "Ninong" barangay.** Flat bean-head characters with scalloped black hair and stick limbs, in a bright tropical Filipino neighbourhood (bunting, parol stars, palms, red gates, coloured houses). The narration is Filipino/Taglish, with one-word captions styled exactly like the reference. **Every new video is set in places no earlier video used** (`LEDGER.json`), so no two videos look the same.

The engine was proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values (Ninong section first) |
| `references/NINONG_STYLE_BIBLE.md` | **Current look:** the Pinoy barangay style measured from the Ninong references |
| `references/LOCATIONS.md` | The new-places-every-video rule and the 40-place catalogue |
| `LEDGER.json` | Every finished video and the places it used (new videos can't reuse them) |
| `templates/scripts/camera_motion.py` | Measures camera pan, zoom, roll and holds in a clip, to compare your renders with the reference |
| `templates/scripts/ledger.py` | `free` / `check` / `add`: checks a new video's places against the ledger, and registers the video when it's done |
| `templates/ninong/character.ts` | 3D toon characters like the reference: they turn, walk, talk (12 mouth shapes/s), blink, gesture, with 10 expressions and sparkle/sweat effects |
| `templates/ninong/preview/` | Headless test renders of the characters (lineup, turnaround, expressions, walk, motion test) of the places, and of a camera test clip |
| `references/ninong/ours/` | Our character and place test renders and a side-by-side with the reference |
| `templates/ninong/Captions.tsx` | Captions matching the reference: Inter Black at 110 %, white, black outline + shadow, baseline at 71.5 % |
| `references/ninong/` | 19 reference stills, 16 reference clips, and contact sheets |
| `templates/ninong/locations.ts` | 40 location presets, `checkUnique()` (new places every video) and `checkRoute()` (moving around inside a video) |
| `templates/ninong/world_ph.ts` | The 3D barangay places: `buildSet(loc)` with props kit, 8 hand-built layouts, generic fallback, sky/hills, occasion decor, actor and camera marks |
| `templates/ninong/Ninong.tsx`, `engine.ts`, `director.ts`, `Root_ninong.tsx` | The full Ninong pipeline: story.json + words.json → Remotion video (staging, acting, talking, camera, crossfades, ink, captions) |
| `templates/ninong/example/` | story.json + draft words.json for the example script ("Ako Na ang Bahala sa Lechon") |
| `templates/scripts/ninong_words.py` | words.json from a speech-to-text of the voice (or draft timings without a voice) |
| `templates/ninong/cast_ph.ts` | Story-driven casting: `parseCast()` reads the script's `## Cast` lines, and `castFromStory()` builds each character from its role (36 Filipino archetypes) and traits (Tagalog/English) |
| `templates/ninong/camera_ph.ts` | The reference's camera moves: creeping holds, constant-speed glides, whips, snap zooms, follow tracks, crossfades; framing helpers; `checkCam()` checks a plan against the measured values |
| `templates/ninong/paint_ph.ts` | Painted canvas textures (hollow block, plaster, tiles, corrugated roof, shop fronts, signs...) |
| `templates/ninong/lights_ph.ts` | Tropical light presets: noon, afternoon, golden, interior, night |
| `templates/SCRIPT_example_ninong.md` | An original Filipino example script set entirely in places the reference didn't use |
| `templates/bridge/` | The full source of the bridge short: world, characters, ink, lens blur, grade, story/camera |
| `templates/audio/` | The synthesized sound: SFX, march music, the mix with ducking and loudness |
| `templates/scripts/` | Stills, side-by-side sheets, shot merge and frame-by-frame QA helpers |
| `references/STYLE_BIBLE.md` | The old bridge-look formula measured from 20 reference shorts |
| `references/reports/` | Seven measured reports: motion, depth, textures, characters, lighting, outlines, grade |
| `references/frames/` | 38 full-size reference frames (540x960) to compare your frames against |
| `references/sheets/` | 20 contact sheets, one per reference short, 60 frames each (1,200 frames) |

## Install
1. Copy this folder to `~/.claude/skills/cartoon-3d-short/` (clone it there, or download the ZIP).
2. You need [Remotion](https://www.remotion.dev/) with `@remotion/three`, plus Node, Python 3 and ffmpeg.
3. In Claude Code, say: *"Use the cartoon short skill and make a Pinoy short about …"*.

Claude then follows `SKILL.md`: topic and facts, then script, then voice, then the shot plan in `story.ts`, then stills, then renders. Agents check your frames against the reports and the frames, and you get the final 2K render and sound mix.

## Notes
- Set `REMOTION_TMP` to a folder on a big drive. Every Remotion bundle copies `public/` (~1.3 GB) into the temp folder.
- Story, characters and voice should always be your own. Use the references for the look, not the content.

## License
The code and docs are MIT (see `LICENSE`). The reference frames are included for style study only.
