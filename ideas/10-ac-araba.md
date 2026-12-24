# Aç Araba: the hungry car

> The car in the garage is hungry: a huge tongue grabs whatever the child touches, it tumbles in a see-through belly, sets off a gag and pops out of the exhaust.

**Status:** not built, but it passed. It tied with [YAPIŞ](9-yapis-yapiskan-top.md) on every score and lost only because that plan was handed in first. The best candidate for the next feature.

## Evaluation history

Two independent reviewers scored every version 0-10 on compatibility, discoverability, fun and UX. A plan passed when both gave at least 9 on all four. The first three plans to pass were built, in that order.

| Round | Reviewer | Compatibility | Discoverability | Fun | UX |
|---|---|---|---|---|---|
| 1 | A | 9 | 9 | 9.5 | 8 |
| 1 | B | 9 | 9 | 9 | 8.5 |
| 2 | A | 9 | 9.5 | 9.5 | 9 |
| 2 | C | 9 | 9.5 | 9.5 | 9 |

_Note: the plan below is copied verbatim. File names under `work/` (prototype, pictures, measuring scripts) and the review files were temporary and are not in this repository. Line numbers refer to `game.js` before these features._

---

# Aç Araba (The Hungry Car)

**Pitch:** the garage car is alive and hungry: touch *anything* here and a huge tongue grabs it, or carry it to the mouth yourself; it is swallowed, tumbles in the see-through belly, makes the car do something ridiculous, and pops out of the exhaust back to its place.

One verb ("eat"), one path a 4-year-old reads at once (in at the front, visible in the belly, out at the back), 14 consequences. No menu, no new button, no score.

## Changed since round 1
Everything here is **built** in the prototype; numbers come from `work/garaj/measure.js` (real pointer and key events; only the picker choices in the "last choice" row are set by script, the way `pickerClick` sets them). To repeat: serve `work/garaj/site/` on port 8123, `node measure.js`. Nothing is "designed only" any more.

| Problem | Fix | Measured |
|---|---|---|
| Plain colour refused by the 5 s mix window | Cans mix only while the first is **still in the car**; both meet in the belly | Red, yellow 3.2 s later: yellow. Four more yellows: yellow each time. Gap ≤ 2.0 s mixes, ≥ 2.4 s does not |
| Gag overwrites the child's choice | **Last deliberate choice wins** (2.3) | 7 foods × 3 moments, 🎲, 1-8, self-served snack: choice kept in all |
| Dead band for sliding taps | "Put back" only if carried > 160 px away and returned | Slides of 30-150 px, both ways, on bucket/snack/tyre: 24 of 24 eaten |
| Gag plays unseen behind the picker | Everything waits while a picker is open | Gag clock unchanged after 6 s, resumes on closing |
| Red on red invisible | Foam line on every fill, lighter/darker tone near the body colour, splash out of the roof; chilli pulses orange-yellow | `sheet-a.png`, row 2; row 5 |
| Hints missing, look worked for 4-5 faces | Rumble, lick and look are core; the eye group shifts and the body leans | Rumble 2.0 s, lick 3.3 s; `sheet-faces.png`: all 12 |
| Busy child gets no second hint | Lick + shivering snack after a picker/🎲 choice (1st, 3rd, 5th, until fed) | 0.9 s after the first choice |
| Favourite snack gone for five visits | Tap the cart's skateboard: next known snack rolls in | corap, biber, limon, cilek, corap |
| Press overloaded; spit = "did not work" | Honk on lift (or 0.25 s hold), none when stroking; a spat-out can still colours the car | no honk, blue stays |
| Same exit each time | Sometimes stuck (POP!) or two toots with smoke rings | |
| Rainbow ended as white stripes on a random colour | Five rainbow bands rise; ends purple on purpose | |
| Party jokes given away early; false "known from the race" | Admitted and softened (2.1, 6) | |

Also: ribbon trail cut at launch; cans 72 px apart; `exit()` applies every result once (8 foods × 6 moments).

**Not taken as suggested:** a first-colour bubble lingering in the belly as mixing hint. It would keep a mix pending after the can has left, which is how plain yellow was refused. The other cans hop instead.

Pictures in `work/garaj/`: `key.png`, `sheet-a.png`, `sheet-b.png` (all gags), `sheet-faces.png`, `sheet-c.png` (12 bodies). Code: `mama.js`, `patch.py`.

## 1. First meeting (iPad, alone)
- **0 s** "Arabanı değiştir!" New: bottom right, a little striped cart with a red chilli. The car's eyes are fixed on it and its body leans that way.
- **2 s** GUURRR! The belly shakes; for a second you see inside: a bare fishbone. Then the tongue licks the lips and the chilli shivers.
- **4 s** The child pokes the blue can (children poke these today). It hops *in the same frame*, the mouth springs open, a pink tongue arcs over the whole car, SCHLUP, **HAP!** The can tumbles in a round belly window while blue rises like juice in a glass and splashes out of the roof. "Mavi!" **PIRT!** Out of the exhaust in a green puff, somersault home, *ding*.
- **9 s** Finger on the chilli: it sticks. The nearer, the wider the mouth; the car leans after it. HAP, out of the hand! It glows orange, steams... FIUUU, through the ceiling on a column of fire. Empty turntable, growing shadow. BOING.
- **16 s** The child reaches for the sun in the window.

## 2. The feature
### 2.1 What is edible (logical px, [hit radius])
| Food | Home | In the belly | Stays |
|---|---|---|---|
| cans 🔴🔵🟡 | (212/284/356, 536) [46] | fills the car like a glass, 0.95 s | colour |
| hammer | (346, 201) [56] | TAK! TUK! GÜÜM! three knocks, three bodies, 1.35 s | body |
| wrench | (250, 201) [56] | screws the eyes round, 1.2 s | face |
| screwdriver | (250, 284) [56] | car spins like a screw, new hat each turn, 1.5 s | hat |
| bucket | (346, 284) [56] | sloshing water, whale spout, hat dancing on it, 3 s | drops trail |
| tyre | (1040, 514) [56] | HIK! three hiccup jumps, new wheels each, 1.95 s | wheels |
| **the sun** | (740, 214) [60] | night falls, moon in the window, car glows, beam from its mouth, 5 s; tap: burped out | nothing |
| **cart snack** | (1020, 622) [56] | below | trail |

Results always differ from what the car had before the bite.

| Snack | Gag | Recorded line | Trail |
|---|---|---|---|
| chilli | above, 3.3 s | "Biber çok acıydı!" | fire |
| lemon | MİNİCİK! shrinks to a tiny car on the huge turntable; tap: squeak and hop, 3.6 s | "Limon çok ekşiydi!" | stars |
| strawberry | rushes at the screen, MUUAH! lip print on the glass, 2 s | "Çilekler çok tatlıydı!" | hearts |
| sock | goes green; a magician's chain of six socks from the exhaust, rising notes, 3 s | "Bu ne böyle!" | fart cloud |
| popcorn | jerks, corn sprays from both ends, 2.8 s | "Mısırlar pat pat patladı!" | confetti |
| gum | giant bubble, floats up; tap or 2.7 s: whizzes round like a let-go balloon, 5.4 s | "Sakızla uçtum!" | bubbles |

**Which snack.** Visit 1 chilli. Later: the topping on the last party cake if the garage has not had it yet, else the next unmet one: six visits, six snacks. Then any but the last; from race 9 on under the silver dome (`drawDome`), which the race has shown by then.

**Favourites.** Known snacks sit as tiny pictures on the skateboard. Tap it (x 955-1085, y > 672): the cart rolls off and returns with the next one, round and round, today's new one included. On visit 1 there is only chilli; a skateboard tap feeds it.

**Honest note:** in the first session the garage shows chilli and friends *before* the party tasting. The link then runs the other way: at the party the child knows what is coming and the friend does not. To keep that second joke fresh the garage uses its own words and gags (HÖF HÖF, FIUUU, MİNİCİK, PÖFF; never `TASTE`'s YANDIM/EKŞİİ/IYYY).

**Mixing.** The second can joins if touched while the first is in the car (on the tongue up to the end of its fill); red blobs swirl in yellow, orange results; purple and green likewise. Three cans: rainbow bands, "Gökkuşağı", striped purple car, rainbow trail. The same can hammered stays pure. While a can is in the belly **the other cans hop "me too!"**: that is the hint.

**Fındık (3rd visit, then every third).** A ringed tail wags in the tyre stack; whoever goes for the tyre gets the raccoon on the tongue. He hammers at the belly window and is shot out: "Hi hi!" (`drawRacTail`/`drawRaccoon` unchanged).

Everything flies home, so every gag can be had again at once.

### 2.2 Input
- **Finger down on food** (nearest by distance ÷ radius): pops up at once, mouth opens a crack, eyes lock on.
- **Tap, slide, or let go anywhere:** the tongue fetches it (out 0.2 s, back 0.28 s). No failed drop.
- **Drag:** follows the finger, 34 px above it on touch, 1.3×. Within 120 px of the mouth it is bitten out of the hand. Carried > 160 px off *and* released < 80 px from home: put back.
- **Car:** squashes on touch; lift without sliding (or 0.25 s hold) = honk + hop, and pushes the lump on. **Sliding** squeezes the lump like toothpaste: back = out; front = PTÜÜ!, spat out with a splash, result kept. Empty belly: ticklish.
- **Tap during a gag** always does something (gum pops, chilli launches, socks speed up, corn bursts).
- **Mashing:** three under way at most, then 1.4× speed; a fourth: the thing hops, the car shakes its head ("mouth full").
- **Keyboard:** → eat the snack, ↓ next snack, ← next can, ↑ next tool/tyre/sun. Arrows changed something random before; now visibly. Space, Enter, 1-8, letters unchanged. Mouse as touch.

### 2.3 The last deliberate choice wins
One rule, one place. Food touches the car only through `Mama.set(it, key, v)`. Every deliberate change already goes through `Garage.afterChange(key)` or `randomAll`; both now call `Mama.chose(key)`, which marks that key **skip** on all food under way. The gag still plays, as pure show, and leaves that key alone; an overruled can does not tint the next one. Food fed *after* the choice wins again: it is the newer one.

### 2.4 If the child does nothing
Rumble at 2 s, lick at 3.3 s; after 7 s the tongue steals the snack and the whole gag plays, once per visit, with all keys on skip: **nothing on the car changes.** Later, every 9 idle seconds, the car looks at something not yet eaten and licks its lips, or the cart changes its snack. All of it is quiet during a new-sticker hint (`stkHint`) and frozen behind a picker.

## 3. How it is found
1. **By what children do first here:** they tap cans, tools, tyres, sun. The first tap shows the whole feature.
2. **By looking:** a car that stares, rumbles and licks its lips.
3. **While busy with buttons:** after the first choice they look at the car, and it licks its lips at the chilli.
4. **By waiting:** 7 s, then a demonstration.
5. **By accident:** what you touch sticks to your finger; the other cans hop.

If ignored, the garage is as useful as today. Sessions 2-5: a new snack each, Fındık, mixes, socks, skateboard, dome.

## 4. How it fits
**New `Mama`** before `const Garage` (3034), table `LARDER` (homes), table `FX` (per food `dur, start, step, end, now, tap`; `now` = result without show).

**Shared code, as a separate first commit without visible change:**
- `drawCar` (1890) passes `o` to `drawFace` (1617); optional `o.look, spin, gape, fill`. Without them drawing is identical, so race and party stay as they are.
- Loop bodies of `drawTools` (2967) / `drawSupplies` (2994) become `drawTool(k)`, `drawCan(i)`, `drawTyre()`; skipped when the item is away. `drawWorkshopWindow` (2943): sun or `drawMoon`.
- `Snd.growl`, `Snd.burp` (one line each).

**`Garage`:** one line each in `enter, exit, update, draw, click, key, afterChange, randomAll`; new `move/up` (listeners at 8344-8355 already call them). `sun/tools/can/tyres` leave `decoAt/pokeDeco`. **Trap:** the shadow radius `1 - z/600` turns negative during the launch and `ctx.ellipse` throws; clamp it.

**Saved:** `cade-mama = {n, met, v:1}`; six broken values tested.

**Rest of the game:** race, party, studio, jar, stickers untouched. What was fed is raced: chilli here, fire on the road.

**Merging:** the cart stays at x 965-1075, y 575-705; nothing else is new on the floor. The easel (x 212-388, y 578-716) fits under the cans (hit area ends at 582, food first). A creature at **(1005, 706) would stand on the skateboard**: please move it, e.g. to (905, 706), drawn behind the 🏁 hint hand that passes there. (1105, 704) and (430, 708) are clear; the skateboard zone can end at 1061.

**Sound off:** every step is a picture. **Voice:** no new line. **Speed:** no filters, no offscreen canvases, particles under the 900 cap; popcorn 18 ms and night 21 ms per frame against 19 ms idle (software renderer; **not measured on an iPad**).

## 5. Build order
Prototype: 338 dense lines (34 kB). At the density of the cake code: **≈ 500 in `game.js` + 130 test**.

| Step | Lines |
|---|---|
| 1. Shared drawing: mouth, look, fill, spin, split tool art | 75 |
| 2. `Mama`: grab, tongue, bite, belly, exhaust, home, queue, last choice, exit, save | 185 |
| 3. **Rumble, lick, look, self-service, keyboard** | 35 |
| 4. Cans with mixes, 4 tools, tyre, sun | 80 |
| 5. Chilli, lemon, popcorn, gum; skateboard | 60 |
| **— cut line: all above is core —** | **435** |
| 6. Stroke/spit, strawberry, socks, Fındık, exit variants, dome | 65 |

**Checks:** `measure.js` becomes `tools/test-garage.js`, plus every food × 12 bodies and balanced `ctx`. On this prototype: `measure.js` 32 of 32; four simulated minutes of random taps, drags and keys: 88 meals, never more than three under way, no error, everything home.
`tools/test-cake.js`: 888 of 889. The one miss, "çığlık tam kapınca", is **flaky in the untouched repo too** (that group alone: repo 3 of 20 runs, prototype 5 of 20); an earlier prototype build, one expression different, gave 889. Not yet tested: every food on every body, a real iPad.

README: rewrite the "Garajdaki her şeye dokunulabilir" paragraph.

## 6. Risks, honestly
- **Slower than today's tap.** Colour starts rising after about 1.4 s; today 0.35 s. The reaction itself is in the first frame; for a fast colour there is 🎨. If long, shorten chew and gulp.
- **Honk comes on lift**, some 0.1 s later than today; the squash on touch covers it. 📯 and space stay instant.
- **A stray tap on the hammer changes a chosen body.** Today the board does that at random; now each tool changes one predictable thing.
- **Party echo:** see 2.1. If it hurts in testing, start with lemon, which the first three cakes never carry.
- **Belly window over central faces** (racer, cake, tub, rocket): per-body offset; look at each.
- **Imitation:** eating a hammer is cartoon logic; never add small swallowable things (batteries, coins, screws).
- **Fart humour** is already in the game (horn, trail); PIRT plays at 0.6 volume.
