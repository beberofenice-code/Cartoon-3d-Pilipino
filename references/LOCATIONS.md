# Locations: every video gets NEW places

**The rule:** each new video must be set in places that no earlier finished video used. Don't make the next
video look like the last one. `LEDGER.json` (skill root) lists every finished video, including the Ninong
reference, with its places, region and occasion.

## Hard rule (checked by `ledger.py check` and `checkUnique()`)
1. **No place id in the new video may appear in `LEDGER.json`.** The reference already used `bahay_harap`,
   `dirty_kitchen`, `kalye`, `gate`, `bakuran`, `sala` and `plaza_gabi`, so new videos start from the other places.
2. **Region + occasion should differ** from every earlier video (a warning, not an error). Examples: Batangas town /
   Piyesta, Cordillera / ordinary day, Cebu coast / Sinulog, Metro Manila / payday, Bicol / Undas, Davao / graduation.
   The occasion decides the decor (parol and Christmas lights only for Pasko, banderitas and arches for Piyesta,
   candles for Undas...).
3. **All 40 catalogue places have bespoke 3D layouts** in `templates/ninong/world_ph.ts` (no dull generic box fallback),
   AND any story can define brand-new one-off places directly in `story.json` via `customPlaces` (`CustomPlaceSpec`:
   biome, palette, sign text, props, lighting, outdoor/indoor). When fewer than 8 unused catalogue places are left,
   also add new presets to `EXTRA` in `templates/ninong/locations.ts` (e.g. Ilocos sand dunes, Vigan stone street,
   Siargao surf shack, Manila estero bridge...). Never reuse or rename a used place to get around the rule.

Workflow:
```
python scripts/ledger.py free                         # see what's still unused
python scripts/ledger.py check --places <ids...> --region "<region>" --occasion "<occasion>"   # before stills
python scripts/ledger.py add --title "<title>" --places <ids...> --region "<region>" --occasion "<occasion>"  # after the final render
```

## Inside one video: move around (advice, `checkRoute()`)
The reference also moves a lot within one short. Recommended: at least 3 places, no place over half of the runtime,
no single stay longer than 20 s, and at least one time-of-day change. These produce warnings only.

## Location catalogue (40 places in `locations.ts`; the first 7 are used by the reference)
| id | Place | Light | Key props |
|---|---|---|---|
| `bahay_harap` | Front porch / terrace | shade | mint wall, lattice grill, wall clock, calendar, wooden door, potted plants |
| `dirty_kitchen` | Outdoor kitchen | shade | tiled counter, gas stove, kaldero pots, blue water drum, bamboo slats |
| `kalye` | Barangay street of row houses | noon | coloured house fronts, red roofs, bunting, power pole and wires, palms |
| `gate` | Red steel gate | noon | spear-top gate, teal pillars, doorbell, plants; shoot through the bars |
| `bakuran` | Yard / handaan | noon or afternoon | long table, tablecloth, plates under covers, monobloc chairs |
| `sala` | Living room / waiting bench | interior | pale green wall, wooden bench, clock, TV, framed photos |
| `sari_sari` | Sari-sari store | noon | window grill counter, hanging snack strips, bottles, a hand-painted sign |
| `basketball` | Barangay court | afternoon | half-court ring, painted lines, a waiting shed, kids |
| `palengke` | Wet market | interior | stalls, fruit and fish, hanging bulbs, tarp awnings |
| `jeepney_stop` | Jeepney stop / highway | noon | a colourful jeepney, a waiting shed, tricycles |
| `simbahan` | Church plaza | golden | old stone church front, bell tower, belen, benches |
| `bukid` | Rice field / rural road | golden | paddies, carabao, nipa hut, mountains |
| `dalampasigan` | Beach / fishing village | noon or golden | bangka boats, coconut trees, nipa cottages |
| `plaza_gabi` | Night plaza / yard | night | parol stars, string lights, the moon, warm table lights |

More places (full presets in `locations.ts`, `EXTRA`): `panaderya` (bakery), `karinderya` (eatery), `barberya`
(barber shop), `silid_aralan` (classroom), `barangay_hall`, `health_center`, `tricycle_terminal`, `pantalan` (pier),
`ilog` (river), `talon` (waterfall), `hagdan_palayan` (rice terraces), `bundok` (pine mountain trail), `palaisdaan`
(fishpond), `niyugan` (coconut farm), `sementeryo` (Undas cemetery), `perya` (carnival), `bus_terminal`, `rooftop`
(city rooftop), `condo`, `construction`, `resort`, `ospital`, `bahay_kubo` (inside a nipa hut), `covered_court`,
`piyesta_kalye` (fiesta street), `tulay_kawayan` (bamboo bridge).

## How to plan the route inside a video
1. Write the script first, then mark each sentence with the place it naturally happens in.
2. Move with the story: a character goes out the gate, takes the street, arrives somewhere new. The camera follows
   them through a gate, a door or a window (a push-through transition).
3. Time jumps also change places: "Kinagabihan" (that night) → `plaza_gabi`, "Kinabukasan" (the next day) → a
   different place in the morning.
4. A callback ending may return to the first place, with the light changed (porch at noon → porch at night).

Example route (62 s, all places new): `barberya` (hook) → `karinderya` → `tricycle_terminal` → `sari_sari` →
`palengke` → `basketball` → `piyesta_kalye` → `covered_court` → `barberya` (payoff). See
`templates/SCRIPT_example_ninong.md`.
