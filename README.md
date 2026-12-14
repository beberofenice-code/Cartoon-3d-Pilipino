# Claude Animated Shorts

The free Claude skill from the video **"How to Make Viral Animated Shorts Using Claude (Full Workflow)"**.

It makes 55-70 s vertical animated story shorts: 2D characters in a colourful 3D world, with ink outlines, lens blur, moving cameras and sound effects. Everything is rendered with three.js inside Remotion on your own PC, with no AI video generator.

**Current style: Pinoy "Ninong" barangay.** Flat bean-head characters with scalloped black hair and stick limbs, in a bright tropical Filipino neighbourhood (bunting, parol stars, palms, red gates, coloured houses). The narration is Filipino/Taglish with one-word captions. Every short travels through many places (porch → kitchen → street → sari-sari → court → yard → night plaza), never just one.

The engine was proven on **The Bridge That Fell for a Song**, a 67 s short about the 1831 Broughton bridge.

## What's inside
| Path | What it is |
|---|---|
| `SKILL.md` | The skill: the full pipeline, every rule, every fix, and the final look values (Ninong section first) |
| `references/NINONG_STYLE_BIBLE.md` | **Current look:** the Pinoy barangay style measured from the Ninong references |
| `references/LOCATIONS.md` | The multi-location rules and the barangay place catalogue |
| `references/ninong/` | 19 reference stills, 16 reference clips, and contact sheets |
| `templates/ninong/locations.ts` | 14 barangay location presets and `checkRoute()`, which enforces the "don't stick to one place" rules |
| `templates/ninong/lights_ph.ts` | Tropical light presets: noon, afternoon, golden, interior, night |
| `templates/SCRIPT_example_ninong.md` | An original Filipino example script that moves through 7 places |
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
