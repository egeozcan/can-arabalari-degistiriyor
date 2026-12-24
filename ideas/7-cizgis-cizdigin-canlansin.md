# Çizgiş: "Çiz, canlansın!"

> Two lonely eyes wait on a sheet of paper in the garage; whatever the child scribbles around them comes alive, flies behind the car and draws the child's car at the party.

**Status:** implemented (first to pass). The code is the truth where it differs from this plan.

## Evaluation history

Two independent reviewers scored every version 0-10 on compatibility, discoverability, fun and UX. A plan passed when both gave at least 9 on all four. The first three plans to pass were built, in that order.

| Round | Reviewer | Compatibility | Discoverability | Fun | UX |
|---|---|---|---|---|---|
| 1 | A | 8.5 | 8.5 | 9 | 8 |
| 1 | B | 8.5 | 9 | 9 | 8 |
| 2 | A | 9 | 9 | 9.5 | 9 |
| 2 | C | 9 | 9 | 9 | 9 |

_Note: the plan below is copied verbatim. File names under `work/` (prototype, pictures, measuring scripts) and the review files were temporary and are not in this repository. Line numbers refer to `game.js` before these features._

---

# Çizgiş: "Çiz, canlansın!" (draw it, it comes alive)

**Pitch.** Two lonely eyes blink on a sheet of paper; whatever the child scribbles around them becomes their body, sprouts legs and a voice, jumps out of the paper, and from then on flies behind the car like a kite, cheers at the roadside and, at the party, draws the *child's* car back.

**Everything below is built** on a copy of the game, except three voice recordings, the repo test file and the README. Pictures: `work/yarat/shots/plan-sheet.png`, twelve test drawings `shots/draws.png`. Code: `work/yarat/cizgis.js` (525 lines) and `build.py` (every hook). `node ux.js` replays both judges' tests with real pointer events (18 of 18 pass; first `cd site && python3 -m http.server 8791`). `tools/test-cake.js`: **889 of 889**.

## Changed since round 1
| Problem | Now (measured with `ux.js` unless noted) |
|---|---|
| Palm painted and blocked waking | A resting touch leaves no mark, whichever hand part lands first; one stroke remains and the creature wakes while the palm still lies there. Also with a palm sliding 36 px |
| ✅ under the palm ended the drawing | Fires on release only; dead while a pen moves and 0.4 s after. A palm that lay on it all along does nothing. A thumb holding the tablet does not block it |
| No way to start over | Dog-ear at the sheet's corner: page turns, the old creature jumps off, waves and lives in the garage. Nothing is deleted |
| Creature ended too early | For 7 s the easel shows its hole; tap = it jumps back in and you go on (same creature, no copy) |
| Favourite got lost | The rider always keeps its place, is saved, and is never dropped when the list (40) is full. The others take turns: 12 of 12 seen within 46 s of one visit |
| Cache bug | Only finished drawings are cached; 7 strokes in 3 colours, ✅, race: all there. At most 14 bodies in memory |
| Limbs in mid-air, separate pieces | Pieces are tied together with a visible string; legs only from the lowest third, one per drawn leg; arms from ink beside the eyes. 300 random scribbles: none floating |
| C became D | Only truly closed areas are filled (flood fill); a line whose ends nearly meet counts as closed |
| Hid the exhaust, sat under ▲ | Flies at roof height, x 188, at most 68 px wide: left edge 154, ▲ ends at 136. The trail runs free underneath |
| Party sheet covered the car | Held over its own head left of the car; opens big *above* the car for 2 s. 116 of 116 taps on the car still honk (`ux2.js`) |
| Invitation missed | Demo starts with a squeak and the car turns its eyes to the easel; 👆 returns after a picker closes and after 4 s of nothing; eyes and sheet a quarter bigger until the first own drawing; `9` key cap |
| Shape did not matter on the road | Four tricks by shape, on ramps **and whenever the child taps it** (2.4) |
| Easel 3 px below the cans | Tap area from y 596 (cans end at 575; 580 in the garaj plan) |
| A third was "(new)" | Built: jump-out hole, idle potato, keyboard, rider choice, gate eyes, party pictures, tickle, wax sound, finish bump |

**Where I differ.** The turbo flag goes up but only to x ≈ 245, not over the car: the friends' tower stands there. No undo or eraser: the dog-ear covers "I do not want this" without a tool a 4-year-old would delete with by accident.

## 1. First meeting
- **1.4 s, Garage.** *Squeak!* On a small easel at the bottom left a sheet has two eyes. The car looks over. The crayon lifts by itself and draws a wobbly blue potato around them.
- **3 s.** *BOİNG!* The potato has legs, arms, a mouth, and sings "wi-ba-wuu".
- **3.6 s.** It somersaults over the dice and lands under the car. *Plop*: one huge green eye opens on the empty sheet, 👆 taps it.
- **8 s.** Elif, 4, taps. The sheet fills the screen. The eye follows her finger.
- **10 s.** She scribbles a red knot; the eye squints when the crayon tickles it: "Hi hi!"
- **14 s.** She lifts. *BOİNG!* The knot has legs, waves, and sings her own line: up where she went up. She laughs, adds a tail.
- **22 s.** ✅. The knot jumps at her out of the paper, leaves a knot-shaped hole, and lands in the garage with a hard hat on.
- **30 s, race.** It flies on a crayon above her rainbow. She taps it: double somersault, *GÜM!*, the car bounces.

## 2. The feature

### 2.1 The creature is computed from the scribble (`czShape`, `czBody`)
Saved: strokes and eye type only. From a 96-cell mask:
- **Body:** crayon strokes, closed areas lighter, one thick `OUT` contour, a darker wax line on top so her line stays readable. Two jittered sprites alternate at 5 fps: a living hand-drawn line.
- **Eyes** on the fattest spot of the biggest piece.
- **Shape decides walk and trick:** wide = caterpillar (4-7 legs), tall = stilts, dot = huge shoes, the rest = 2-3 legs.
- **The line is the voice:** 5 notes along the longest stroke, up = high. The tiny dot has a deep bass, the page-filling monster peeps.

### 2.2 The paper (`Paper`, a scene like `WheelStudio`)
Sheet x 190-1090, y 34-554. Seven crayons, x = 296 + 106·i, y 566-720 (each 106 × 154). ✅ (1172, 632) r 60. Dog-ear: top right 96 × 96, the next eyes peep out from under it.

| State | What happens |
|---|---|
| **blank** | Eyes at (640, 290) follow finger or mouse. A dotted oval runs around them with crayon and 👆 until the first stroke. "Boya ve süsle!" (recorded), later "Bana bir gövde çiz!" |
| **down** | Dot in the same frame, then a line. Points outside are clamped to the edge. Legs tuck in, wax *tss* |
| **other touches** | While one draws, another becomes a pen only after 15 px (45 px once it has rested 0.25 s), so two hands can draw, a palm cannot. With Apple Pencil, touches on the sheet are ignored. A palm on the crayon box does not change the colour |
| **up** | At once: `boing`, hop, legs, arms, mouth and strings spring out; it sings. **Alive after every stroke, still drawable**, saved |
| **✅** | 1.15 s: jumps at the camera, leaves its hole, "Canlandım!", flies from the easel to its place. A tap skips. Blank sheet: just back |
| **dog-ear** | Tap: next sheet, usable at once. On a blank sheet it only changes the eyes. A stroke that starts there is a stroke |
| **nothing** | 12 s blank: the crayon draws the potato around these eyes (not saved). Later it hops and looks at ✅ every 6 s. The screen never closes itself |

**Keyboard:** every letter is a spot on the sheet; keys within 1.2 s join up, so bashing makes a body. Arrows draw like an Etch A Sketch. 1-7 crayon, space sings, Backspace new sheet, Enter ✅.

**Every sheet has other eyes** (8 types): there is always a new someone who needs a body.

### 2.3 In the Garage
Easel (300, 652), tap x 200-400, y ≥ 596. **The rider** stands under the car between 🎲 and 🏁 (640, 706) with the hard hat; two others left of the easel (150 and 58, 706), tap r 46; category buttons and 🎲 🏁 win. Every 5 s one walks off left and the next walks in. Tapping one: it sings, jumps onto the turntable beside the car, stays 0.9 s, then takes the rider's place while the old rider goes to its spot.

### 2.4 In the race: a kite above the exhaust
On a crayon in its own colour, a rope to the bumper, feet about 98 px above the road, repeating the car's moves 0.2 s later (wide ones 0.4 s: they swing more). No HUD, no effect on collisions, timing or steering.

**Tricks, by shape, on every ramp and on every tap:**
| Shape | Trick |
|---|---|
| wide | paper plane: rises, glides, sinks slowly, 2 s |
| tall | legs grow down to the road and it runs on giant stilts, 1.5 s |
| dot | drops and bounces three times, each lower, 1.7 s |
| the rest | double somersault, *GÜM!*, the car bounces |

A child who has seen the stilts wants to know what a snake does: the drawing has consequences.

| Event | Joke |
|---|---|
| 🚀 | board gone, it streams flat like a flag, eyes wide |
| banana | it runs under the falling friend, who lands on **it** and bounces twice |
| horn, or tap | it answers in its own voice |
| mud, paint / wash | splattered / clean |
| magic gate | comes out with **somebody else's eyes** until the finish |
| fart exhaust | holds its nose |
| Fındık on his balloon | sinks to 44 px, below his feet, still above the trail |
| finish | bonks into the bumper, stars |

**Old drawings as fans.** Up to three others stand on the verge; honk or tap: they jump and answer, +1 star each, once. Always clear of stops, gate, choices, show and episode (3 of 3 in 30 deals of each layout).

### 2.5 At the party
Front left (84, 702), hat on.
1. **Song:** hops on the beat, sings on the last long note. **Cheer:** swallows a slice whole, twice as wide, "GARK!".
2. **From `thanks`** it draws something in secret, peeping at your car; we see only the back of the sheet.
3. **2.2 s after the host's own gag:** it throws the sheet up. *Your* car in *your* colour. All friends turn to it and hop, the host hops, applause, "Seni çizdim!". Then it holds it over its head (84, 530), 141 × 104. Next parties: Fındık or the giant (whoever was in this race), the cake in your cream, then the car again.
4. After 6 s, with 🏁 there and Fındık's game over, the sheet **flips: new eyes**. Tap → `Paper`. 👆 for 7 s if the child has never drawn. A child who never looks at the easel has a second door here. 🏁 is never delayed.

### 2.6 Later sessions
**2:** other eyes, the first fan, another party picture. **3-4:** shape, voice and trick belong together; which one rides today? **5+:** a family that takes turns, fans, eye swaps on known faces. The content is the child's own, so it does not run out.

## 3. How it is found
1. **Shown, not told:** until the first own drawing, every app start plays the demo (it waits while a picker or a new sticker needs attention).
2. **For the busy child:** the 👆 rules above. One hint at a time: while 👆 is up, 👈 at 🏁 pauses.
3. **If ignored:** nothing nags. The potato rides, gets muddy, eats cake, draws the car, and its sheet asks once more at the party.

## 4. How it fits
Road and party behaviour is one more `Story` module, so it gets error isolation, `Story.target`, `partyUpdate/Draw/Click` for free. An error in it kills only itself, even during a held scene (tested).

| Shared code | Change |
|---|---|
| `Story.mods` 4103, `begin` 4153 | add `Doo` |
| `Story.fail` 4120 | `&& mod !== Doo` |
| `Drive.react` 7062 | `Story.tell('react', ev, col)` first |
| `Drive.draw` 7495 | `Story.tell('drawRide', t)` before `drawCar` |
| `Drive.freePos` 7159 | ground raised 40 px while it is under a fallen friend |
| `Garage` 3051, 3266, 3293-3294, 3300, 3310 | enter, update, draw, 👈 waits, tap before `decoAt`, key `9` (a random-change key today) |
| `drawFace` 1619 | `c.look \|\|` |
| `blur` 8331, `__game` 8392 | one each |

- **Taps:** its target is (≥182, body) r 40, clear of ▲ (group `pasta` checks this). It names no lane.
- **Saved:** `cade-cizgis = {v, eye, cur, list: [{e, r, s}]}`, about 1 KB per drawing, thinned beyond 5,000 numbers. Each entry is validated alone; broken, old, huge or unwritable storage is tested.
- **Speed** (headless, software rendering): race frame 13.7 ms with it, 13.3 without. Baking a normal drawing 2-15 ms, done during the countdown, one per frame; an absurd one (60 strokes × 80 points) 119 ms. A lift with 110 strokes: 28 ms, worst single lift 62 ms. Not measured on an iPad.
- **Mute:** open mouth and a note show the singing. **Voice:** three new lines, all decoration.
- **Merging with garaj:** nothing of mine is at x 965-1075 or on the cans, tools, tyres, sun. Both add a look to `drawFace` (share one field), and its first stomach rumble should wait for my demo (`Doo.introT > 4.8`). **With parti:** the creature is one more singer; keep x 0-170, y 470-715 for it.

## 5. Build order
| Step | Prototype lines |
|---|---|
| 1. Engine: shape, bake, eyes, voice, drawing | 170 |
| 2. Paper | 155 |
| 3. List, saving, garage | 90 |
| 4. Ride, reactions, tricks | 60 |
| 5. Party | 45 |
| Hooks | 15 |

540 lines, some dense; in house style about 640. Then tests and README, about 150. **If it must shrink, cut in this order:** fans (15), party pictures except the car (5), idle potato (4), cushion (3). Each touches nothing else.

**Checks:** move the 18 of `ux.js` into `tools/test-cizgis.js`, plus fan distances for all layouts, a do-nothing run through garage, race and party, and 🏁 at the same time as without the feature.

## 6. Risks, honestly
- **Small in the race:** 68 px. It is a sidekick; the big moments are paper, tricks, turbo and party.
- **Palm rules were tested with simulated touches, not with children.** A palm sliding more than 45 px still draws; two hands making tiny marks at once can lose the slower one's start.
- **Eyes can cover a face the child drew itself.** Older children may mind. The dog-ear changes the eyes, but only before drawing.
- **Busy left edge** late in episode A: tower, Fındık, creature. Readable in my pictures (`shots/race2.png`), tight.
- **Merge:** two features competing for the first five seconds of the garage is the one thing that needs a decision, not just a coordinate.
