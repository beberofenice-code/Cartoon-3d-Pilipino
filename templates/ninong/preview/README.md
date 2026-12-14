# Character preview (no Remotion needed)

Renders the 3D characters from `../character.ts` in a plain three.js test scene, using headless Chromium.

```
cd templates/ninong/preview
npm init -y && npm i three@0.169 esbuild playwright
npx esbuild preview.ts --bundle --outfile=preview.js
echo '<html><body style="margin:0;background:#000"><script src="preview.js"></script></body></html>' > index.html
node shoot.js lineup:540:960 turn:1200:500 faces:1400:1000 walk:1400:420 mcu:540:960   # -> out_<mode>.png
mkdir -p fr && node anim.js && ffmpeg -framerate 30 -i fr/%03d.png -pix_fmt yuv420p anim.mp4  # 2.2 s motion test
```

Modes: `lineup` (the five example characters), `turn` (front → back in 6 steps), `faces` (10 expressions),
`walk` (8 phases of the walk cycle), `mcu` (a close-up; add `&e=smug` etc.), `anim&t=<s>` (one frame of the motion test).
Compare the stills with `references/ninong/img/` using `scripts/sbs_sheet.py`.

# World preview (places)

Renders a place from `../world_ph.ts` with the bridge ink pass and two or three of the example characters on their marks.

```
npx esbuild world_preview.ts --bundle --outfile=world.js
echo '<html><body style="margin:0;background:#000"><script src="world.js"></script></body></html>' > world.html
node world_shoot.js "sari@loc=sari_sari&cam=wide" "fiesta@loc=piyesta_kalye&cam=ms&occ=Piyesta&light=golden"   # -> w_<name>.png
```

Params: `loc` (any LocId), `cam` (`wide` | `ms` | `mcu`), `light` (`noon` | `afternoon` | `golden` | `interior` | `night`),
`occ` (`Pasko` | `Piyesta` | `Undas` | `Graduation` | none), `seed`, `ink=0` (ink off), `dbg=1` (ink mask), `w`/`h`.
If esbuild cannot resolve `three` from `../../bridge/ink.ts`, copy the .ts files into a `src/` folder next to the harness.

# Camera test clip

`camera_preview.ts` runs a 13 s plan in the sari-sari store: a wide shot, a glide to a two-shot, a glide to an MCU, a
snap zoom, a whip, two pull-back glides, then a crossfade into the karinderya. It prints `checkCam` before rendering.

```
npx esbuild camera_preview.ts --bundle --outfile=camtest.js
echo '<html><body style="margin:0;background:#000"><script src="camtest.js"></script></body></html>' > camera.html
node camera_shoot.js            # every frame -> cf/NNN.png (or: node camera_shoot.js 0,40,110 for some)
ffmpeg -framerate 30 -i cf/%03d.png -pix_fmt yuv420p camtest.mp4
python ../../scripts/camera_motion.py camtest.mp4 ../../../references/ninong/vid/cam1.mp4   # compare with the reference
```

# Cast sheets

`cast_preview.ts` renders one tile per character: `mode=arch` (every role in `ARCHETYPES`), `mode=story` (the cast of
`templates/SCRIPT_example_ninong.md`), or `mode=story2` (a second example story).

```
npx esbuild cast_preview.ts --bundle --outfile=castsheet.js --loader:.md=text
echo '<html><body style="margin:0"><script src="castsheet.js"></script></body></html>' > cast.html
node cast_shoot.js arch story        # -> tiles_<mode>/NN.png + labels.json (+ cast.json for story)
python cast_sheet.py tiles_story 9 cast.png "My cast"
```
