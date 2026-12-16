# Prompt della produzione (16/12/2026)

Prompt pronti per il piano di [`direzione-creativa.md`](direzione-creativa.md): 6 ambienti, 6 casting, 15 inquadrature con
il movimento, 3 prove di voce, 2 brani. Sono in inglese perché i modelli rendono meglio così. Sostituiscono, per questa
produzione, lo stile di [`prompt-higgsfield.md`](prompt-higgsfield.md) (UGC natalizio, superato).

Come si compongono: ogni prompt di immagine è **STILE + il suo testo + i blocchi che servono (TV, TELEFONI)**. I
fotogrammi si generano con l'ambiente e il casting come riferimenti, così volti e stanze restano gli stessi in tutte le
inquadrature. Formato 9:16, 2k. Nessuna persona ha i nomi dei computer di Desco (Nonna Ada, Zio Pino, Lella, Tonino, Rosa,
Gigi).

## Blocchi comuni

**STILE**
```
Candid documentary photograph of everyday Italian home life, not an advertisement. Full-frame camera, 35mm lens at f/2,
shallow depth of field, available light only: warm tungsten lamps and the soft glow of the TV, gentle film grain,
natural colours, slightly imperfect framing. Real ordinary people with natural skin texture (pores, fine lines, slight
redness, under-eye shadows), unretouched, no makeup look, everyday clothes worn at home, natural relaxed posture.
Lived-in Italian apartment: radiator under the window, worn floor, mismatched chairs, crocheted doily, books, fruit bowl,
personal objects, a little clutter. Nobody looks at the camera. No text, no letters, no numbers, no logos, no watermark
anywhere in the image.
```

**TV** (in ogni inquadratura dove si vede la TV)
```
A real flat-screen TV with a thin black bezel. The TV is ON and its screen shows a flat, perfectly uniform bright green
colour (#1AA370) from edge to edge: no picture, no interface, no reflections, no glare. The green light softly spills on
the nearest surfaces. Nothing and nobody is in front of the TV screen; all four corners of the screen are visible.
```

**TELEFONI** (quando qualcuno ha il telefono in mano)
```
Each person holds their own smartphone naturally, the screen facing themselves and away from the camera, so we see the
back of the phone or the screen at a steep angle only. Adults tap with the index finger of the other hand, teenagers and
young adults use their thumbs. Relaxed wrists, fingers wrapped around the phone, anatomically correct hands with five
fingers each. No phone is shown to the camera.
```

**INVERNO** (al massimo in una scena su due)
```
Winter evening: a single string of warm fairy lights on a shelf. No Christmas tree in frame.
```

## Ambienti vuoti (6, Nano Banana Pro, 9:16, 2k, nessuna persona)

| Id | Prompt (+ STILE + TV dove c'è la TV) |
|---|---|
| L1 salotto | `Empty living room of a 1970s apartment in Rome at evening, seen from behind a three-seat fabric sofa at shoulder height. The sofa is slightly worn with a knitted throw on one arm. A low coffee table with two mugs and a remote. A 55-inch TV is mounted on the wall opposite the sofa, slightly left of centre. Bookshelf, floor lamp on, parquet floor.` |
| L2 cucina | `Empty small kitchen of an old apartment in Naples, late afternoon window light. White and blue tiles, a moka pot on the gas stove, a formica table with a checked oilcloth and two different chairs, a fruit bowl. A 32-inch TV stands on a shelf on the side wall, visible from the table, angled three-quarters to the camera.` |
| L3 sala da pranzo | `Empty dining room right after dinner, seen from a corner. Extended wooden table with a white tablecloth, used plates, glasses with a little red wine, bread crumbs, a half-eaten cake, napkins. Mismatched chairs pushed back. At the far end of the room a 55-inch TV sits on a low wooden sideboard facing the table. Pendant lamp on.` |
| L4 poltrona | `Empty reading corner in a small apartment in Turin at evening: an old armchair with a blanket, a side table with a cup of tea, a floor lamp on. In the background, out of focus, a living room with a 50-inch TV on a cabinet.` |
| L5 camera Milano | `Empty bedroom of a rented flat in Milan at night, unmade double bed with a grey duvet, bedside lamp on, clothes on a chair, a laptop closed on the bed, city lights through the window. No TV.` |
| L6 casa del padre | `Empty living room of a house in the countryside in Puglia at evening: tiled floor, a heavy wooden cabinet with a 50-inch TV on top, an old leather armchair facing it, family photos on the wall, a crocheted doily on the cabinet.` |

## Casting (6, Nano Banana Pro, 3 proposte ciascuno)

Foto di riferimento naturali, non schede con più pose. Luce di finestra, sfondo di casa sfocato. STILE in fondo.

| Id | Prompt |
|---|---|
| C1 coppia | `An ordinary Italian couple at home, medium shot, seated close on a sofa talking to each other. She is 38, olive skin, dark wavy hair loosely tied back, small silver earrings, oversized grey hoodie. He is 42, a bit overweight, short greying beard, receding hairline, navy cardigan over a white t-shirt.` |
| C2 nonna e nipote | `An Italian grandmother and her grandson in a kitchen, medium shot. She is 74, short white hair, reading glasses on a chain, cardigan over a floral blouse, wedding ring, hands with visible age spots. He is 13, messy brown hair, braces, hoodie, sitting on the counter. They are laughing at something off-screen.` |
| C3 amici | `Six Italian friends in their late twenties and thirties around a dinner table, wide shot, mixed looks and body types: a tall woman with curly red hair and freckles, a short man with glasses and a beard, a woman with a black bob and a striped sweater, a bald man with a big laugh, a young woman with a ponytail and a denim shirt, a slim man with a moustache. Casual clothes, glasses of wine, relaxed and teasing each other.` |
| C4 uomo da solo | `An Italian man of 52 lying on a sofa under a wool blanket, medium shot, grey stubble, tired kind eyes, old sweatshirt, socks, reading glasses pushed up on his forehead.` |
| C5 donna da sola | `An Italian woman of 31 curled up in an armchair, medium shot, straight brown hair, no makeup, big knitted sweater, leggings, wool socks, holding a cup of tea.` |
| C6 figlia e padre | `Two separate portraits side by side: an Italian woman of 26 with short dark hair and a nose ring in a small bedroom; an Italian man of 63 with thick grey hair and a moustache in a countryside living room. They look alike, father and daughter.` |

## Le 15 inquadrature

Riferimenti: ambiente (L), casting (C). Ogni prompt di immagine + STILE + i blocchi indicati. Ogni prompt di movimento
è per il modello video (5 s, da fotogramma) e finisce sempre con:
`Static tripod camera, no camera movement. Subtle, natural movements with realistic timing. The TV screen stays flat
uniform green the whole time. Nobody speaks. No text appears.` (per le inquadrature senza TV si toglie la frase sulla
TV).

### Scena 1 · coppia sul divano (L1, C1) · Scopa

| N. | Immagine | Blocchi | Movimento |
|---|---|---|---|
| 1.1 | `Wide shot from behind the sofa at shoulder height: the couple from C1 sit on the sofa seen from behind, heads and shoulders in the lower third, each holding a phone low on their lap. The wall-mounted TV fills the upper middle of the frame.` | TV, TELEFONI | `The woman taps her phone once with her index finger; the man glances from his phone up to the TV.` |
| 1.2 | `Medium side shot: the woman plays on her phone with her index finger while the man leans over to peek at her screen with a playful grin; she starts to pull the phone toward her chest, smiling.` | TELEFONI | `She pulls the phone to her chest and turns away laughing; he raises his hands in mock innocence.` |
| 1.3 | `Close-up three-quarter angle from beside the TV, not frontal: the man looks up from his phone toward the TV off-frame, holding back a satisfied smile. The TV glow lights his face softly.` | TELEFONI | `His eyes move from the phone to the TV; a small proud smile appears and he nods slightly.` |

### Scena 2 · nonna e nipote in cucina (L2, C2) · Briscola

| N. | Immagine | Blocchi | Movimento |
|---|---|---|---|
| 2.1 | `Wide shot of the kitchen: the grandmother sits at the formica table with her phone, glasses on her nose; the grandson leans against the counter with his phone. The TV on the side shelf is clearly visible. Moka pot on the stove.` | TV, TELEFONI | `The grandmother taps her phone with her index finger and looks up at the TV; the grandson types with his thumbs.` |
| 2.2 | `Close-up of the grandmother's hands: left hand holding the phone on the table, right index finger touching the screen; the screen is turned away from the camera. Reading glasses and a coffee cup in soft focus.` | TELEFONI | `Her index finger taps the screen firmly once, then her hand rests on the table.` |
| 2.3 | `Medium shot: the grandson laughs at his phone with both thumbs on the screen; in the foreground, out of focus, the grandmother looks at him over her glasses with a satisfied little smile.` | TELEFONI | `He laughs and shakes his head; she raises her eyebrows and smiles without saying anything.` |

### Scena 3 · amici a tavola (L3, C3) · Cucù

| N. | Immagine | Blocchi | Movimento |
|---|---|---|---|
| 3.1 | `Wide shot from a corner of the dining room: the six friends from C3 sit around the table after dinner, all holding their phones, some looking at the TV at the far end, others at each other.` | TV, TELEFONI, INVERNO | `Two friends glance at the TV, one laughs and points at it, the others keep playing.` |
| 3.2 | `Medium shot: the bald man covers his phone with his whole hand and leans away, grinning; the woman with the black bob leans in trying to see.` | TELEFONI | `She stretches her neck to peek; he hides the phone under the table, both laughing.` |
| 3.3 | `Close-up: the young woman with the ponytail types fast with her thumb, focused, then her face lights up.` | TELEFONI | `She taps with her thumb, pauses, then throws both arms up in victory; hands of the others enter the frame in protest.` |

### Scena 4 · da soli (L1 o L4, C4, C5) · Scopa contro il computer

| N. | Immagine | Blocchi | Movimento |
|---|---|---|---|
| 4.1 | `Medium shot: the man from C4 lies on the sofa under the blanket, holding his phone above his chest with both hands, thumbs on the screen; the TV in the background shows the green screen, out of focus.` | TV, TELEFONI | `He taps with his thumb, then lets the phone rest on his chest for a second and smiles to himself.` |
| 4.2 | `Medium shot: the woman from C5 curled up in the armchair plays on her phone with her thumb, the tea cup on the side table, the TV out of focus in the background.` | TV, TELEFONI | `She takes a sip of tea, then taps the phone with her thumb and smiles quietly.` |
| 4.3 | `Wide shot of the living room: one person alone on the sofa, small in the frame, the big TV on the wall in front of them.` | TV, TELEFONI | `The person shifts on the sofa and taps the phone; the room is still.` |

### Scena 5 · lontani e come si entra (L5, L6, C6) · Tombola

| N. | Immagine | Blocchi | Movimento |
|---|---|---|---|
| 5.1 | `Medium shot: the daughter from C6 sits cross-legged on the bed in Milan, holding her phone with both hands, thumbs on the screen, smiling.` | TELEFONI | `She taps with her thumb and laughs softly, as if at a joke from someone far away.` |
| 5.2 | `Medium shot: the father from C6 in his armchair facing the TV on the cabinet, phone in his left hand, tapping with the right index finger.` | TV, TELEFONI | `He taps the phone with his index finger, looks up at the TV and smiles, nodding.` |
| 5.3 | `Close-up over the shoulder: a hand holds a phone up toward the TV as if framing it with the camera; the TV is ON with the uniform green screen, the phone screen is not visible.` | TV | `The hand raises the phone toward the TV and holds it still for a moment.` |

## Prove di voce (3, scelta di Sergio del 16/12)

Testo uguale per le tre voci:
```
Stasera si gioca. La TV è il tavolo, il telefono è la tua mano. Desco. Il tuo tavolo da gioco.
```
Voci da provare: la voce personale dell'account con un nome italiano (chiedere a Sergio chi è; il suo nome non si scrive
nel repository), «Leo» e «Isabella» tra le voci di Higgsfield. Modello ElevenLabs più recente, lingua italiana se il
modello la chiede. Se nessuna suona madrelingua per Sergio, si fanno i Reel senza voce.

## Musica (2 brani da 60 s)

```
A: Warm acoustic instrumental, mandolin, nylon guitar and upright bass, soft brushed percussion, 92 bpm, cosy Italian
home evening, gentle and smiling, no vocals.
B: Playful upbeat instrumental, plucked strings, light hand claps, accordion accents, 112 bpm, friends teasing at a
dinner table, no vocals.
```
A per la coppia, la nonna, i soli e i lontani; B per gli amici e il manifesto.
