# Ninong style bible: Pinoy barangay cartoon, 2D cards in a 3D world (study of 19 stills + 16 clips, 2026-12-14)

This replaces `STYLE_BIBLE.md` as the target look. The bridge style bible stays in the repo for the engine notes.
Source material: `references/ninong/img/` (720x1280 stills), `references/ninong/vid/` (540x960 clips, 30 fps,
4-7 s, no audio), `references/ninong/sheets/` (one sheet per clip at 2 fps, plus two still overviews).
- Study only. Never copy the reference characters (Jojo, Mareng Liza, the granny, the kids), their lines, the
  "Ninong ATM", the GCash/PeraPadala jokes or any of the shots. Story, characters and voice are always our own.

Clip groups in the references: `main_*` (lead character), `sup_*` (supporting cast), `env_*` (places with no one
in them), `mov_*` (walking, biking, group motion), `cam*` (camera language).

## 1. Setting: the Filipino barangay, MANY places per short
Each short moves through a neighbourhood. In the 16 clips alone there are more than 8 different places:

| Place seen | Signature props and colours |
|---|---|
| Front porch / terrace | mint-teal concrete wall #53aa8c, diamond-lattice window grill, wall clock, wreath, Dec 25 calendar, wooden door |
| Outdoor dirty kitchen | tiled counter (cream #fee2b3 with green leaf / star tiles), blue water drum, gas stove and pots, bamboo shade slats |
| Street of row houses | lilac #d4a6d2, yellow #f6d178, mint and pink house fronts, red roofs #b13a24, teal-capped gate pillars |
| Red steel gate | red #9d1011 gate with gold spear finials, close shots through the bars |
| Yard / handaan (feast) | long table with a Christmas tablecloth, rows of plates under plastic covers, plastic chairs, stepping slabs |
| Waiting area / sala | pale green wall #c0fba3, wooden bench, wall clock, phone held to camera |
| Sari-sari / roadside stall | wall-mounted machine or kiosk, potted plants, a yellow wall |
| Kalye / open road | concrete road, a kid on a bike, a far hill and palms, a parol on a pole |
| Night yard | navy sky, parol star lit, warm table light (time jump "Kinagabihan") |

Background layers repeat everywhere: saturated blue sky with flat white puffy clouds, a green rolling-hill silhouette
#5fbf7a, coconut palms and banana plants, overhead wires and a power pole, multicolour bunting (banderitas),
Christmas string lights, parol stars on roofs. Ground: warm sandy dirt #f3cc74-#e4cfb1 with cracks, stains and pale
concrete stepping slabs. Shadows are hard sun shadows from roofs, gates and bunting.

**Rule: every video gets new places.** The reference used the porch, kitchen, street, gate, yard, sala and night
yard; those are now taken. Each new video picks places no earlier video used (`LEDGER.json`,
`templates/scripts/ledger.py`), with its own region and occasion. Inside one video, keep moving between places like
the reference does. See `references/LOCATIONS.md` and `templates/ninong/locations.ts`.

## 2. Characters
- **Head:** big bean or egg shape, h/w ~1.0-1.1, about 40 % of body height (adults are ~2.5 head-heights tall, kids
  ~2). Skin a warm tan #dea977-#efbc76 with a soft darker gradient toward the jaw. Thick near-black brown outline
  #281f25, about 5 px at 720 wide, heavier at the bottom.
- **Hair:** solid black with a **scalloped or bumpy edge** (men's short hair), long hair with a few grey streaks
  for women, pigtails with bows for girls, a grey bun for lola. Men have a small cluster of **stubble dots** in front
  of each ear.
- **Eyes:** default = two small black vertical ovals. Surprise = big white circles with black pupils. Happy = ^ arcs.
  Heavy black brows carry the attitude (smug, suspicious, annoyed). Pink blush ovals on kids and women only. Small
  mouth line; an open mouth is dark with a pink tongue.
- **Body:** one rounded capsule torso with no neck, shaded clothing as a texture: stripes, a polo with a white collar
  bow, a dress with a belt and a square buckle, an apron, a basketball jersey. Clothes carry small details (pocket,
  buttons, chain necklace).
- **Limbs:** thin black stick legs and arms, black oval feet, black mitten hands. Wide planted stance, small knee
  bends, hands on hips, finger pointing.
- **Lighting:** cards are lit by the scene (soft gradient, warm key), cast real ground shadows, and get rim light at
  golden hour.
- **Cast mix in one short:** lead adult (30-40), comadre/kumare, lola, two or three kids, a teen. Everyone wears
  everyday Pinoy clothes, nothing costume-like.

## 2b. How the characters are built (from the motion clips)
Implemented in `templates/ninong/character.ts`; test renders are in `references/ninong/ours/`.
- 3D toon models: a capsule torso (clothing texture with a soft gradient and a specular sheen), an egg-shaped head
  with a drawn face decal, curved tube arms and legs in near-black, mitten hands and oval feet.
- The ink outline is part of the character (inverted-hull or screen-space), thick and dark brown-black, and stays
  constant while the character turns.
- Faces are swapped 2D drawings (eyes, brows, mouth layers) on the head, so expressions switch instantly.
- Hair is a 3D shell with a scalloped silhouette and painted strands that turns with the head.
- They cast real shadows and receive the scene light.

## 2c. Our cast library (story-driven)
- Never a fixed cast: each script's `## Cast` lines make the characters (`templates/ninong/cast_ph.ts`). The role
  picks the outfit and props of a Filipino archetype; the traits pick body, hair, face, hat, props, skin, colours.
- Reference sheets of our designs: `references/ninong/ours/cast_roles.png` (all 36 roles, both genders where it
  applies), `cast_story_lechon.png`, `cast_story_bangka.png`.
- Variety rules: adults ~2.3 HH, teens ~2.45 HH (longer legs), kids 2.0 HH with big shiny eyes, seniors stoop
  ~4° with grey hair and wrinkles; no two cast members share gender + age + hair + main colour.

## 3. Colour and light (measured over the 19 stills)
- Luma median 0.58 (0.49-0.78), p5 0.13, p98 0.91. HSV saturation median 0.52: brighter and more saturated than
  the bridge (0.43-0.54 luma).
- **Tropical noon** is the default: high sun (el 60-70°), short hard shadows, sky #1e8de4 → #3599f3 at the horizon
  (the horizon is barely lighter: the sky stays strongly blue), very little haze.
- **Afternoon** for the middle of a story: longer warm shadows, a peach tint on the ground.
- **Interior / shade** (porch, sala): flat soft light, walls are their own colour, no blue cast, a light green or
  mint bounce.
- **Night** (time jump): navy #1c2448 sky, a lit parol and string lights with bloom, warm pools on the table.
- Grade: clean and punchy, no crushed blacks except the ink, no film grain.

## 4. World ink and textures
- 3D geometry gets dark lines on silhouettes and big creases, thinner than the character ink: about 2 px at 540
  wide, colour #2a2420. Texture seams (tiles, hollow-block lines) are painted in, not inked.
- Hand-painted textures with grunge: water stains at the foot of walls, chipped paint, tile patterns, wood grain on
  benches and doors. Colours are flat but have a soft painted gradient.

- Implemented in `templates/ninong/world_ph.ts` (kit + 8 hand layouts + generic fallback) and `templates/ninong/paint_ph.ts`
  (hollow block, plaster, dirt, concrete, tiles, corrugated roof, wood, shop fronts with diamond grills, signs, court floor, sky).

## 5. Camera movement (measured with feature tracking on cam1-cam8, 540x960, 30 fps)
Tool: ORB features + a similarity fit per frame pair (pan in px/frame at 540 wide, zoom in %/frame, roll in °/frame).
- **No hard cuts.** Every apparent cut is a fast camera move: the camera travels from subject to subject.
- **Holds still creep:** 20-40 % of frames hold, and even then the frame pushes in **0.02-0.25 %/f**
  (typical 0.05-0.12). A dead-still frame is rare.
- **Moves are fast, constant-speed glides with short ramps** (unlike the bridge's ease-out bursts):
  - ramp in over 3-6 f, a plateau at constant speed, ramp out over 2-4 f;
  - plateau speeds of 4-18 px/f (slow tracks and arcs) or 30-35 px/f (fast lateral trucks), at 540 wide;
  - durations of 10-30 f (0.3-1 s);
  - moves usually combine a pan with a zoom (dolly in at +1-2.7 %/f, or pull back at -1.5 to -2.5 %/f), so they read
    as 3D camera moves through the set, not 2D pans.
- **Whips:** 40-65 px/f for 3-6 f, or up to ~27 f for a long traverse that carries you to the next subject.
- **Snap zooms:** single punches of +3 to +13 %/f over 2-6 f on a reaction or punch word (cam7 frame 72: +13 %/f).
- **Rolls are small:** p90 0.1-1.0 °/f, only during moves. No hand-held float, no shake.
- **Rhythm:** a move every 1-2 s. A typical 4 s clip = hold-creep 0.6 s → glide 0.8 s → hold-creep 1.2 s → glide 0.8 s.
- **Place changes:** crossfade dissolves of ~10-15 f (porch → night yard, street → night), or a fast truck past
  a foreground (gate bars, a wall edge) into the next set.
- **Shot types:** speaker MCU (head in the upper third, slight low angle); two-shot at waist height; full-frame
  flat UI insert (phone chat, poster, sign) pushed in slowly; establishing wide ~2 m up; push through a foreground.
- DOF: medium on MCUs (background still readable), none on wides and inserts.

At 1080 wide, double the px values: creep the same in %, glides 8-36 px/f (slow) or 60-70 px/f (fast trucks),
whips 80-130 px/f.

- Implemented in `templates/ninong/camera_ph.ts`: `camPlan` plus the `frame` helpers, with `checkCam` for checking.
  Test clip: `references/ninong/ours/camera_test.mp4`. Measured with camera_motion.py it shows no cuts, 34 % still
  frames, median pan 0.20 px/f, p90 13, max 60, zoom p10/p90 -2.0/+1.5 %/f, roll p90 0.23 °/f. All of these are
  inside the cam1-cam8 ranges (still 10-39 %, p90 pan 3-61, max 9-66, zoom p90 0.08-2.9, roll p90 0.12-1.06).

## 5b. Character movement (frame-by-frame on mov_v1, mov_v2, sup_v1, main_v1)
- **The characters turn.** They have front, 3/4 and profile views, and head turns happen over ~4 frames, with the
  hair, stubble dots and face moving across the head. Bodies show 3D cylinder shading with a soft specular sheen on
  the clothes. They are built like **3D toon models** (a capsule torso, an egg head, tube limbs) with drawn faces and
  clothing textures, not flat cards. See section 2b.
- **Walking:** a bouncy forward lean of ~5-10°, knees lifted, short steps, small arm swing, a body bob of a few
  percent of the height. Seen in 3/4 and profile. Walks happen along the set while the camera tracks along with them.
- **Talking:** the mouth changes shape every **2-3 frames** (10-15 shapes/s) while speaking: open "a", small "o",
  flat grin, closed. The head bobs and tilts a few degrees on stressed words. Between lines the mouth closes into the
  expression's resting shape.
- **Expressions switch instantly on a word** (no in-between): resting dots → huge sparkling eyes with an open
  laugh, sleepy half-lids for smug, ^ ^ for content. A **laugh** tilts the head back 10-15° with the eyes closed for
  4-6 f, then snaps forward.
- **Blinks:** 2-4 f, every 1.5-3 s; extra blinks on beats.
- **Gestures:** big and held: an arm straight up holding a prop (the prop shakes slightly), hands on hips, a hand on
  the chest, both arms out ("Ay!"), a finger point. Arms are curved tubes that bend smoothly, never jointed sticks.
- **Idle:** a gentle sway or breathing bob (~1-2 %), a weight shift; nobody freezes.
- **Group staging:** characters stand in a loose line facing the camera at 3/4. Reactions (wide eyes, sweat drop)
  happen on the listener while the speaker talks.
- **Effects tied to acting:** four-point sparkles pop in and twinkle (scale 0 → 1.2 → 1 over ~4 f) around a happy
  face; a sweat drop slides down on embarrassment.

## 6. Captions and language
- **Language: Filipino (Tagalog) or Taglish**, the everyday way people speak ("Ninooong!", "Pare", "Mare", "Ay",
  "Pasok", "Merry Christmas po!").
- **Captions ON, exactly like the reference** (measured on the stills, implemented in `templates/ninong/Captions.tsx`):
  - Font: a heavy grotesque sans. Match: **Inter Black (900) stretched to 110 % width**. Rendered in Chromium over
    env1.jpg, "Labing-apat" has the same width (±2 px), height and baseline as the reference.
  - White #ffffff fill, solid black outline ~4 px (at 1080 wide) outside the glyph, plus a hard black drop shadow
    offset +3/+4 px down-right with no blur.
  - Size: cap height 2.4 % of the frame height (font-size 64 px at 1920).
  - Position: centred horizontally, **baseline at 71.5 % of the height** (y = 1373 at 1920), the same for every word.
  - Text as spoken: normal case, punctuation kept ("ni Jojo.", "Christmas!", "QR code.", "Labing-apat").
  - One word per card. A short particle (ni, si, ang, na, sa, ng, po, oo...) shares a card with the next word:
    at most 2 words.
  - Hard swaps on each word: no pop, fade or bounce. The card holds until the next one starts.
  - Checked frame by frame in sup_v1 ("Merry" → "Christmas!"): the swap happens in a single frame, and the caption does not move while the camera moves.
- Narration is third-person storytelling with short in-character dialogue lines; time stamps are spoken
  ("Alas-siyete ng umaga", "Kinagabihan").

## 7. Effects
Flat 2D sprites in the 3D scene: four-point sparkle stars (outline), a sweat drop, a motion blur on fast moves,
a glow behind phones, heart stickers. UI inserts (chat apps, QR posters, gift cards) are drawn flat and full of
legible Filipino text, never a real brand logo.
