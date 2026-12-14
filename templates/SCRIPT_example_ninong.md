# "Ako Na ang Bahala sa Lechon": original script example for the Ninong look (v1, 2026-12-14)
Format: ~62 s vertical, Filipino / Taglish narration at ~3.5 words/s with short in-character lines, one-word
captions. Our own characters: **Tito Boyet** (50, striped polo, scalloped hair, stubble dots), **Tita Nora** (wife,
apron, hair bun), **Aling Cora** (sari-sari owner, glasses), **the tambays** (three teens in jerseys).
Cultural notes checked: fiesta lechon is usually ordered whole from a lechonero; a 20-25 kg lechon costs several
thousand pesos; a "bilao" is a round woven tray used to bring food to a handaan.

## Cast
(one line each: `name | role, traits | age | m/f`; `castFromStory()` in `templates/ninong/cast_ph.ts` builds the
3D characters from these lines, so a new story gets new characters)
- Tito Boyet | tito, mataba, stubble, striped polo, dilaw | 50 | m
- Tita Nora | kusinera ng karinderya, nakapusod, asawa ni Boyet | 47 | f
- Aling Cora | tindera ng sari-sari, salamin, kulot, nunal | 58 | f
- Mang Ador | barbero, bigote, payat | 60 | m
- Mang Lito | tricycle driver, sumbrero, bimpo, moreno | 45 | m
- Jun | tambay, jersey, asul | 17 | m
- Paolo | tambay, jersey, pula, spiky | 16 | m
- Bong | tambay, jersey, dilaw, kulot, mataba | 17 | m
- Lechonero | vendor, lechonero, straw hat | 40 | m

Setting: **Batangas town, Piyesta** (region + occasion differ from every video in `LEDGER.json`).
Each line gives its **place** and **light**. None of the places was used by an earlier video (the reference
used the porch, kitchen, street, gate, yard, sala and night yard), so it passes
`python scripts/ledger.py check --places barberya karinderya tricycle_terminal sari_sari palengke basketball piyesta_kalye covered_court --region "Batangas town" --occasion Piyesta`
and `checkUnique()` in `templates/ninong/locations.ts`. After the final render, register it with `ledger.py add` so
the next video can't use these places again.

| # | Place (`loc`) | Light | Line (narrator unless quoted) | ~s |
|---|---|---|---|---|
| 1 | `barberya` | interior | Alas-sais ng umaga, habang nagpapagupit, nag-post si Tito Boyet sa group chat ng barangay: "Ako na ang bahala sa lechon!" | 0-6 |
| 2 | `karinderya` | interior | Sa karinderya nila, si Tita Nora, nakatitig lang sa kaldero. "Boyet... wala tayong baboy." | 6-12 |
| 3 | `tricycle_terminal` | noon | Pero si Tito Boyet, sakay agad ng tricycle, naka-tsinelas pa, hawak ang huling limang daan sa pitaka. | 12-19 |
| 4 | `sari_sari` | noon | Sa tindahan ni Aling Cora: "May lechon po kayo?" "Iho, chicharon lang ang meron ako." | 19-26 |
| 5 | `palengke` | interior | Sa palengke, ang buong lechon: walong libo. Muntik nang mahimatay si Tito Boyet sa timbangan. | 26-33 |
| 6 | `basketball` | afternoon | Pauwi, hinamon siya ng mga tambay sa court: "Tito, isang shoot lang. Pag pumasok, kami ang bibili ng lechon." | 33-40 |
| 7 | `basketball` | afternoon | Si Tito Boyet, hindi pa nakaka-shoot mula 1998. Pumikit siya... at pumasok. | 40-45 |
| 8 | `piyesta_kalye` | golden | Kinahapunan, dumating ang pinakamalaking lechon sa piyesta, buhat ng tatlong tambay. | 45-52 |
| 9 | `covered_court` | night | Kinagabihan, sa programa sa covered court, limang minuto lang, ubos ang lechon. Kinain ng tatlong tambay na bumili nito. | 52-59 |
| 10 | `barberya` | interior | Kinabukasan, sa barberya, nag-post ulit si Tito Boyet: "Next year, si Nora na ang bahala." | 59-62 |

English gloss (for the team, not for the video):
1. 6 a.m., getting a haircut, Tito Boyet posts in the barangay group chat: "I've got the lechon covered!"
2. At their karinderya, Tita Nora stares at the pot. "Boyet... we don't have a pig."
3. He's already on a tricycle, still in slippers, holding his last 500 pesos.
4. At Aling Cora's store: "Do you have lechon?" "Son, all I have is chicharon."
5. A whole lechon at the market: eight thousand. He nearly faints on the scale.
6. On the way home the tambays challenge him: "One shot, Tito. If it goes in, we buy the lechon."
7. He hasn't made a shot since 1998. He closes his eyes... and it goes in.
8. That afternoon the biggest lechon arrives at the fiesta, carried by the three tambays.
9. That night, at the programme in the covered court, it's gone in five minutes, eaten by the three tambays who paid for it.
10. Next morning at the barber shop, he posts again: "Next year, Nora's in charge."

## Shot and transition notes
- 1 → 2: whip pan out of the barber shop window into the karinderya. 2 → 3: follow Tito Boyet out past the
  hanging pots onto a tricycle (push through the doorway). 4 → 5: 8-frame crossfade. 7: slow-motion ball arc with sparkle stars, then a hard cut
  to the swish. 8: low-angle hero shot of the lechon at golden hour. 9: time jump "Kinagabihan", stage lights with bloom.
  10: callback to the barber shop the next morning.
- Inserts (full-frame, flat UI): the group-chat post (lines 1 and 10, our own app design, no real logos), the
  price tag at the palengke.
