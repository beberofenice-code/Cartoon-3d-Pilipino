# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 55-70 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, lens blur, moving cameras and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

**Current style: Pinoy "Ninong" barangay.** Bold-inked 3D toon bean-head characters with matte scalloped hair, comic shine streaks, expressive faces, and **story-driven clothing** (38 Filipino archetypes + 18 clothing styles that adapt to each story's setting, weather, and occasion) inside a bright tropical 3D Filipino world. Narration is Filipino/Taglish with smooth round-stroke SVG one-word captions matching the references. **Every new video uses unique places driven by its story** (40 bespoke 3D places + custom per-story places, enforced by `LEDGER.json`), so no two videos ever reuse the same setting or outfits.

The engine was proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values (Ninong section first) |
| `references/NINONG_STYLE_BIBLE.md` | **Current look:** the Pinoy barangay style measured from the Ninong references |
| `references/LOCATIONS.md` | The new-places-every-video rule, 40 bespoke 3D places, and `customPlaces` |
| `LEDGER.json` | Every finished video and the places it used (new videos can't reuse them) |
| `templates/scripts/camera_motion.py` | Measures camera pan, zoom, roll and holds in a clip, to compare your renders with the reference |
| `templates/scripts/ledger.py` | `free` / `check` / `add`: checks a new video's places against the ledger, and registers the video when it's done |
| `templates/ninong/character.ts` | Reference-accurate 3D toon characters: wide bean head, pear-bell torso with gloss highlight, matte toon shader, bold outline, 18 clothing types, 13 hairstyles, 8 hats, 10 expressions, walk/talk/gesture, sparkles & sweat |
| `templates/ninong/preview/` | Headless test renders of the characters (lineup, turnaround, expressions, walk, motion test), places, casts, and camera plans |
| `references/ninong/ours/` | Updated character, cast, camera, and world renders plus side-by-sides (`char_vs_reference.png`, `world_vs_reference.png`) |
| `templates/ninong/Captions.tsx` | Smooth round-join SVG captions matching the reference: Inter Black at 110 %, white, 5 px black outline + hard shadow, baseline at 71.5 % |
| `references/ninong/` | 19 unpacked reference stills (`img/`), 16 reference clips (`vid/`), and contact sheets (`sheets/`) |
| `templates/ninong/locations.ts` | 40 location presets, `checkUnique()` (new places every video) and `checkRoute()` (moving around inside a video) |
| `templates/ninong/world_ph.ts` | 3D Filipino worlds: **bespoke hand-built layouts for all 40 `LocId`s** + `customLayout()` (`story.customPlaces`), bright pastel world shading, warm practical night lamps, sky/hills, occasion decor, actor and camera marks |
| `templates/ninong/Ninong.tsx`, `engine.ts`, `director.ts`, `Root_ninong.tsx` | The full Ninong pipeline: `story.json` + `words.json` → Remotion video (story-adapted wardrobe, bespoke/custom places, acting, camera, crossfades, whisper-thin world ink, captions) |
| `templates/ninong/example/` | `story.json` + draft `words.json` for the example script ("Ako Na ang Bahala sa Lechon") |
| `templates/scripts/ninong_words.py` | `words.json` from a speech-to-text of the voice (or draft timings without a voice) |
| `templates/ninong/cast_ph.ts` | Story-driven casting & wardrobe: `parseCast()` reads `## Cast`, and `castFromStory(entries, { seed, occasion, setting })` builds 38 Filipino archetypes whose outfits automatically adapt to the story's setting & occasion |
| `templates/ninong/camera_ph.ts` | The reference's camera moves: creeping holds, constant-speed glides, whips, snap zooms, follow tracks, crossfades; framing helpers; `checkCam()` checks a plan against the measured values |
| `templates/ninong/paint_ph.ts` | Bright pastel hand-painted canvas textures (hollow block, plaster + dado, golden sand, tiles, shop facades, signs, court floor, sawali, adobe stone, water, rice paddies, chalkboard) |
| `templates/ninong/lights_ph.ts` | Tropical light presets (`noon`, `afternoon`, `golden`, `interior`, `night`) + stylized `WORLD_TUNE_PH` shade floor & warm practical night lamp settings |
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
