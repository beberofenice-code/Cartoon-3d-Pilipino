# Locations: don't stick to one place

Every short in this style travels around a Filipino neighbourhood. The bridge short spent 60 s on one bridge;
**a Pinoy short must not.** The presets for each place are code in `templates/ninong/locations.ts`. `checkRoute()`
checks a shot plan against the rules below.

## Hard rules (checked by `checkRoute`)
1. **At least 5 different places** in a 55-70 s short (6-8 is normal).
2. **No place holds more than 30 %** of the runtime.
3. **The longest single stay is 12 s.** After that, move the camera to another place, even if the people stay.
4. **No bouncing back**: you can return to a place (a callback), but not within 3 s of leaving it.
5. **At least one outdoor street or road place and one indoor or shaded place**, plus at least one time-of-day
   change (noon → afternoon → golden → night).

## Location catalogue (pick from these, or add one in `locations.ts`)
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

## How to plan the route
1. Write the script first, then mark each sentence with the place it naturally happens in.
2. Move with the story: a character goes out the gate, takes the street, arrives somewhere new. The camera follows
   them through a gate, a door or a window (a push-through transition).
3. Time jumps also change places: "Kinagabihan" (that night) → `plaza_gabi`, "Kinabukasan" (the next day) → a
   different place in the morning.
4. A callback ending may return to the first place, with the light changed (porch at noon → porch at night).

Example route (60 s): `bahay_harap` (hook) → `dirty_kitchen` → `kalye` → `sari_sari` → `basketball` →
`bakuran` → `plaza_gabi` (payoff).
