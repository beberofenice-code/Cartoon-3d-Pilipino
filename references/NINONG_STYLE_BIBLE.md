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
- **Head:** wide bean / horizontal-egg shape (`w/h ~1.16`, `headW = 1.14`, `headH = 0.98`, slightly flattened Z `0.85`), about 40 % of body height (adults ~2.45 HH, teens ~2.55 HH, kids ~2.0 HH). Warm tan skin (`#f2c896`–`#ae7244`) with a soft darker bottom-jaw gradient. Thick uniform dark brown-black outline `#251b1e` (`OUTLINE_W = 0.044`, ~5–6 px at 720 wide).
- **Hair:** matte dark-charcoal/black 3D cap (`#1c171b`–`#322422`, ZERO plastic Phong specular blobs) with **hand-painted curved horizontal comic shine arcs** along the crown, scalloped/bumpy edges for short men's cuts, long waves or buns/ponytails for women, pigtails with bows for girls, grey buns/balding cuts for seniors, plus 13 hairstyles total (`scallop`, `sidepart`, `crew`, `spiky`, `curly`, `ahoge`, `bun`, `long`, `ponytail`, `pigtails`, `bob`, `balding`, `bald`). Men may carry neat 2×3 **temple stubble** clusters or chin stubble.
- **Eyes & Expressions:** default = tall black vertical ovals; `surprised` = huge touching white circles with dark pupils; `excited` = big glossy eyes with double sparkles & double outer lashes; `happy` = bold `^ ^` arcs; `smug`/`annoyed` = straight-top half-lids with heavy brows; `laugh` = squinted arcs + wide open tongue mouth + head tilt; `worried`/`sad`/`sleepy` + `grit` teeth mouth. Feathered radial pink blush on kids and women.
- **Body:** rounded pear-bell torso (`torsoR = 0.43`, Z `0.82`) with no neck, matte toon shading plus a **painted vertical white rim-gloss highlight** along the torso flanks, and crisp inked garment details (collars, buttons, plackets, pockets, pens, belt buckles, aprons, sashes, stethoscopes, laces, embroidery).
- **Limbs & Feet:** crisp dark curved tube arms and legs, dark mitten hands, sleek tapered flat L-shaped cartoon feet (`FOOT_GEO`) resting on a soft elliptical ground contact shadow disc.
- **Lighting:** characters use a custom matte toon shader (`charToonMat` on `MeshLambertMaterial`) so skin, hair, and clothes stay vibrant under noon, afternoon, golden, interior, and night light while taking scene tint and casting real shadows.
- **Story-driven wardrobe (never copy the reference's outfits):** clothing ALWAYS depends on what story is being made — role, setting, weather, and occasion (`18` `Top` styles: `tee`, `polo`, `dress`, `apron`, `jersey`, `blouse`, `sando`, `barong`, `hoodie`, `uniform`, `jacket`, `vest`, `duster`, `school`, `scrubs`, `filipiniana`, `beach`, `raincoat`, plus `8` hats and props).

## 2b. How the characters are built (from the motion clips)
Implemented in `templates/ninong/character.ts`; verified test renders and side-by-sides are in `references/ninong/ours/` (`char_vs_reference.png`, `char_turnaround.png`, `char_expressions.png`, `char_walk.png`, `char_motion_frames.png`).
- 3D toon models: pear-bell capsule torso (high-res painted clothing texture with crisp outlines and vertical flank gloss highlight), wide bean head with 2048×1024 painted face canvas, curved tube arms and legs, mitten hands, tapered L-shaped flat feet, and soft contact shadow disc.
- The bold dark ink outline (`#251b1e`) is built into the character via inverted-hull meshes (`withOutline`), preserving alpha-cutout masks on the hair shell so hair outlines never bleed across the face opening while the character turns.
- Faces are swapped 2D drawings (eyes, brows, mouth, blush, stubble, glasses, wrinkles) on the head, so expressions switch cleanly in a single frame.
- Hair is a matte 3D shell with scalloped/puffed silhouette and painted curved highlight arcs that turns with the head.
- Characters cast real ground shadows, stay on layer `NOINK` so world ink never double-outlines them, and pick up warm practical lights at night/interior.

## 2c. Our cast library (story-driven cast & clothing)
- Never a fixed cast and never reference-locked clothing: each script's `## Cast` lines PLUS the story's `occasion` and `setting` build the cast (`templates/ninong/cast_ph.ts`, `castFromStory(entries, { seed, occasion, setting })`).
- **38 Filipino archetypes** (`ARCHETYPES`: tindera/tindero, driver, kapitan, kagawad, tanod, guro, estudyante, bata, teen, nanay, tatay, lola, lolo, marites, tambay, mangingisda, magsasaka, vendor, nurse, doktor, barbero, kusinero, guard, karpintero, ofw, rider, player, vlogger, tita, tito, kuya, ate, pulis, pari, opisina, musiko, kapitbahay).
- **Automatic story-context wardrobe adaptation (`applyStoryWardrobe`)**: when a character's outfit isn't pinned by a job uniform or explicit script trait, everyday attire adapts to the story — tropical `beach` shirts / `sando` / `sunhat` at the coast, bright `raincoat` / `jacket` in rainy or storm stories, `hoodie` / `jacket` / `bonnet` in cold mountain stories, `barong` / `filipiniana` / `dress` / `sash` at weddings, church, Buwan ng Wika, or graduations, `school` uniforms in classrooms, and `jersey` at barangay ligas.
- Reference sheets: `references/ninong/ours/cast_roles.png` (all 55 archetype gender variants), `cast_story_lechon.png`, `cast_story_bangka.png`.
- Variety rules: adults ~2.45 HH, teens ~2.55 HH (longer legs), kids ~2.0 HH with big shiny eyes, seniors stoop ~4° with grey hair and wrinkles; no two cast members share gender + age + hair + main colour.

## 3. Colour and light (measured over the 19 stills)
- Reference target: Luma median `0.583` (`0.49`–`0.78`), `p05` `0.129`, `p95` `0.890`, HSV saturation median `0.518` (verified on our renders: `Y p50 = 0.58–0.63`, `Sat50 = 0.45–0.62`, side-by-side in `references/ninong/ours/world_vs_reference.png`).
- **Bright pastel world shading (`WORLD_TUNE_PH` + `WORLD_LIGHT_U`):** shaded walls stay saturated pastel (like the reference's mint wall `#51a689` in shade), never murky grey-brown, while still receiving real hard sun shadows.
- **Tropical noon** (default): high sun (el ~62°), short crisp shadows, sky `#1e8de4` → `#42a2fc` at the horizon (stays saturated blue), flat white puffy clouds (`cloudTex`), lush green distant hills (`#5cc076`).
- **Afternoon / Golden:** longer warm shadows, peach/amber sky gradient (`#d97a98` → `#ffc486`), warm shade tint `#f4d2bc`.
- **Interior / Shade:** clean bright flat light with subtle fluorescent ceiling glow and soft warm practical lamp fill; walls keep their true pastel hue.
- **Night (time jump):** deep navy sky (`#081b4b`), glowing HDR parol stars, string lights, Ferris wheel cars, or overhead court fixtures with bloom, PLUS **warm practical `PointLight`s** (`WORLD_TUNE_PH.night`) lighting the foreground and actors warmly so night scenes stay readable and vivid.
- Grade: clean Neutral tone mapping (`exposure ~1.04`), crisp saturation, no crushed blacks except ink, no film grain.

## 4. World ink, textures, and unique story places
- **Whisper-thin world ink vs bold character ink:** the reference 3D world does NOT carry thick black cartoon outlines — world ink (`InkPass` in `engine.ts`) is kept whisper-thin (`widthNear: 2.2 * px`, `widthFar: 1.1 * px`, `strength: 0.34`, `#2b2024`) on architectural silhouettes/creases only, while palms, banana/pine trees, signs, banderitas, clouds, and characters sit on `NOINK`. This makes the bold-inked characters pop forward cleanly just like the reference.
- **Clean pastel hand-painted textures (`templates/ninong/paint_ph.ts`):** hollow block (subtle mortar + speckles + optional two-tone dado), plaster (optional dado with non-repeating vertical UV), warm golden sand dirt (`#f9d682`) with beveled stepping slabs & grass tufts, concrete, ceramic tiles (`leaf`, `star`, `check`), corrugated roofs, wood grain, shop facades with white-mullioned blue glass or diamond-lattice grills, signs, basketball court floor, plus biome textures (`sawali`, `adobeStone`, `waterTex`, `ricePaddy`, `chalkboardTex`).
- **40 bespoke 3D places + custom story places (`templates/ninong/world_ph.ts`):** ALL 40 catalogue `LocId`s have dedicated hand-built 3D layouts (street, sari-sari, barberya, karinderya, palengke, tricycle terminal, jeepney stop, basketball, covered court, piyesta kalye, beach/dalampasigan, bukid, bundok, simbahan, silid-aralan, ospital, perya, bahay kubo, rooftop, resort, condo, construction, sementeryo, talon, ilog, hagdan palayan, tulay kawayan, etc.), AND stories can invent brand-new places via `story.customPlaces` (`CustomPlaceSpec`) so every video truly has unique places driven by its story. Showcase: `references/ninong/ours/world_places.png`.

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
  - White `#ffffff` fill, smooth round-join black outline (`5 px` outside the glyph at 1080 wide, rendered via SVG `<text strokeLinejoin="round" paintOrder="stroke fill">` so there are zero miter spikes), plus a hard unblurred black drop shadow offset `+3.5/+4.5 px` down-right.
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
