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

## 5. Camera and editing (measured on cam3 and mov_v2)
- **Much more motion than the bridge style:** only 10-18 % of frames are still. The camera is almost always
  drifting: slow dolly-ins on a speaker, lateral tracking past props, orbits of 10-30° around two characters.
- **Cuts are normal here:** a hard cut every 1-3 s inside dialogue (cam3: cuts at frames 19, 87, 110). Place changes
  use a whip pan, a push through a gate or window (bars sweeping past the lens), or an 8-frame crossfade.
- Shot types used again and again:
  1. Speaker MCU: head in the upper third, slight low angle, background in soft blur.
  2. Two-shot at the gate or table, waist height.
  3. Prop insert, full-frame: a phone chat, a poster, a red envelope, a sign. Sharp, straight to camera, with a slight push.
  4. Establishing wide of the street or yard from ~2 m up, everything sharp.
  5. Push through a foreground: gate bars, a table edge, a plant.
- DOF: medium on MCUs (background still readable), none on wides and inserts.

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
  - The clips in `references/ninong/vid/` are clean plates with no captions; the stills show the captions.
- Narration is third-person storytelling with short in-character dialogue lines; time stamps are spoken
  ("Alas-siyete ng umaga", "Kinagabihan").

## 7. Effects
Flat 2D sprites in the 3D scene: four-point sparkle stars (outline), a sweat drop, a motion blur on fast moves,
a glow behind phones, heart stickers. UI inserts (chat apps, QR posters, gift cards) are drawn flat and full of
legible Filipino text, never a real brand logo.
