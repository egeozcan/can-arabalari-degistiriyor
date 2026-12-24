# YAPIŞ: the sticky ball

> A living ball of bubble gum waits on the last stretch; everything the child steers into sticks to it, it grows, and it bursts at the finish.

**Status:** implemented (third to pass). The code is the truth where it differs from this plan.

## Evaluation history

Two independent reviewers scored every version 0-10 on compatibility, discoverability, fun and UX. A plan passed when both gave at least 9 on all four. The first three plans to pass were built, in that order.

| Round | Reviewer | Compatibility | Discoverability | Fun | UX |
|---|---|---|---|---|---|
| 1 | A | 8.5 | 9 | 9 | 8 |
| 1 | C | 9 | 9 | 8.5 | 8.5 |
| 2 | A | 9 | 9.5 | 9.5 | 9 |
| 2 | C | 9 | 9.5 | 9.5 | 9 |

_Note: the plan below is copied verbatim. File names under `work/` (prototype, pictures, measuring scripts) and the review files were temporary and are not in this repository. Line numbers refer to `game.js` before these features._

---

# YAPIŞ: the sticky ball

## Changed since round 1

Measured on the rebuilt prototype with a passive child and a slow tapping child (one tap per 1.1 s, 0.35 s late, ±35 px), 9 race types, 12 races each.

| Problem | Fix | Now |
|---|---|---|
| **Our bug:** the finale only burst in the first race after loading (`burst` not reset). Round 1's finish-wait numbers were mostly taken without a burst | reset in `stop()`; all measured again, many races in one page | 216/216 bursts; wait 3.57 s average, original 3.38 |
| Active and passive child got the same ball | a piece the child caused counts 1.5, one that just came 0.75; fuller scale; the payoff scales too | passive r 72-91, active r 125-150 |
| Giant ball was scheduled and took all lanes | it is earned ("KOCAMAN!") and sweeps two lanes | passive 0/108, active 70/108; last ~2 s |
| Choir without a brake (80-98 sounds/s) | one choir, 5 voices, 0.2 s apart; a new tap only plays the next voice | median 22-28 sounds/s when poked, 29-35 with keys, 12-18 left alone |
| Four climaxes in 3 s, friends in the air | turn at 16880, mud row and stop moved forward, only when all are seated | 144/144 turns, nobody in the air, 1.65-1.73 s to the line |
| Honked animal leapt *and* fled | `state = 'leap'` | 0 of 16 fled |
| First seconds crowded | show, gate and wash moved off the ball's stretch (layout 5 keeps its gate, about 1.2 s before the ball joins); rocket hint ≥ 3 s after joining | first thing after 0.5-0.8 s |
| Waiting friend covered | the ball ducks flat in front of him | 0 of ~3,200 frames |
| Drawing cost | 10 carried, no outfits, hidden ones skipped, each thing painted once and stamped | see risks |
| Wheels and hats only stuck | wheels change the ball's shape and roll; the newest hat sits on its head | |
| Yapış and guest vanished | both come to the party | |
| Dead air before the line | columns up to 17980 | last pickup 0.8-1.6 s before it |
| Animal often missing | one guaranteed in an edge lane | 100 % of courses |
| Finale touchable for ~1 s | from the burst on, also in the air; a tap holds the scene | first hit at 1.15 s |
| Ball swallowed lane taps | target 0.75·r | |

**Where I differ.** The ▲▼🚀 buttons are not "visible but dead" at the finish: `drawHUD` already hides them. I bring only 📯 back. A `pal` guest does not go into `Cave.met`: an existing check requires it empty after an A race, so Yapış draws the guest. Fındık is no longer a guest, because he would be missing at the party.

## 1. Pitch and first meeting

**A living ball of bubble gum sticks to the front of the car, and everything the child steers into sticks to it: hats, peppers, wheels, pigs. The more the child collects, the bigger it gets, and at the finish it bursts.**

It *transforms* a stretch that today is star trails; the race stays as long (-0.9 to +1.0 s).

Pictures (real frames): `work/yol/storyboard.png`. Row 4 shows passive (left) against active (right). Code: `work/yol/proto/yapis.js` (357 lines), `patch.py` (every edit to existing code), `yapis.diff`.

**First race, last ~10 seconds:**
- **0 s** A small pink ball with big eyes hops into the car's lane by itself.
- **1 s** *Squelch, boing!* "YAPIŞ!", hearts. It rolls before the bumper, face always upright.
- **2 s** A strawberry: *pop*, heart eyes. Hat, treat and wheel lie in the three lanes, so one always sticks.
- **4 s** The child taps the square wheel. **The ball turns square**: TAK, TAK, TAK, the car jolts along.
- **6 s** The horn button pulses. Honk! A pig leaps over and rides round.
- **8 s** The child has been busy: *BÖÖRP*, "KOCAMAN!", taller than the tower.
- **10 s** Finish. It rolls on alone, wobbles: **PAT!** Hats land **on the friends**, the pig lands on its feet and hops. Tiny Yapış follows the car to the party.

## 2. The feature

### Constants
`YAP = { r0: 36, r1: 118, full: 18, dev: 21, devR: 150, max: 10, grab: 34, kickV: 2050, pull: 15, damp: 2.4, own: 1.2, pas: 0.75, act: 1.5, col: 300, gap: 230, end: 17980, turX: 16880, turLast: 16970, turLen: 460, turOff: [16700, 17640], turRow: 15900, turStop: 16400, hit: 0.95, koro: 0.2 }`

### Road (`LAYOUTS`, new field `yap`)

| | yap | stops 3 | spec | show | fill |
|---|---|---|---|---|---|
| 1 | 14550 | 13350 | 2130 | none | 10480-11400, 15340-16170 |
| 2 | 14750 | 11500 | 2130, 12180 | none | 10480-10880, 11740-11920, 12500-12690, 15340-16170 |
| 3 | 14050 | 11700 | 2130, 12500 | none | 12850-13500, 15050-16150 |
| 4 | 13800 | 9300 | 2130, 10000 | 10750 | 7680-8800, 15050-16150 |
| 5 | 14980 | 10000 | 14300 | 8950 | 5700-6250, 10300-11200, 15500-16170 |
| 6 | 14750 | 11500 | 2130, 9300 | 12060 | 7680-8800, 9700-10700, 15340-16170 |

In 1-3 the ball *is* the show. One `spec` place means gate.

Columns from `yap+300` every 230 px: two things in shuffled lanes (45 px stagger), third lane star or empty; the first column has hat, topping and wheel. In races with the car turn: last stop 16400, mud row 15900, nothing between 16700 and 17640.

### States
**`bekle`.** Hops 26 px; < 760 px ahead it jumps into the car's lane, so it cannot be missed. If somebody is still flying to the tower it runs ahead (≤ 2 s). At < 150 px → `top`.

**`top`.**
- Centre x = `300 + 104·s/0.62 + 0.86·r + off`; y follows the lane. Radius `lerp(36, 118, 1-(1-w/full)^1.2)`; stars count half; short stretches need less (`yol`).
- "Child caused it" = any input in the last 1.2 s, or a kick, or a honk. Such pieces get a bigger squash and sparkle. Nobody is told they did less: every ball grows, bursts and is cheered.
- Things sit on the rim, squash underneath and lift the ball a little. Each owns a pentatonic note: **every ball plays its own song.**

| On the road | Reaction |
|---|---|
| Wheel: square | square ball, thuds, car hops, 3 s |
| Wheel: flower | petal ball, *pit pit* scale, 3 s |
| Wheel: donut, melon, pizza | ball bounces *zip zip*, 2.4 s |
| Hat | on its head; the old one moves to the rim |
| Topping | the existing `TASTE`: heart eyes, chilli flame and dash, gum bubble, stinky sock, sour face |
| Animal | arms up, own voice; +1 for the road's own animals, as today |
| Star, gift, balloons | as today, and stick |
| Mud, paint | tints the ball |
| Ramp | the ball flies, then the car |

**Giant.** At `w ≥ 21·yol`: burp, "KOCAMAN!", confetti, r 150. Sweeps its own lane plus one neighbour; the third stays the child's choice.

**Duck.** While a friend waits behind the ball, it flattens to 36 % height, eyes still open. A friend in the car's lane boards when the ball reaches him.

### Inputs (nothing new to learn)
- **▲ ▼, tap above/below:** steer, as today.
- **Tap a thing:** go to its lane (r 62, x 330-1130, buttons first).
- **📯, space, letters, tapping its face:** horn, then five things answer in turn. During that, each tap plays the next one: fast poking becomes playing an instrument. Up to three animals ≤ 700 px ahead leap on, nearest first, 0.22 s apart.
- **🚀, →:** "TOS!" The ball shoots ~400 px ahead on a gum string and snaps back.

Response is always in the same frame.

### "ARABA DA!"
Race 2 and odd races from 5. From 15900 the speed is capped at 440 (`Story.capV`). At 16880, if every rider is seated and the car is on the ground, **car and tower travel once around the ball** (460 px, 1.03 s), squashed flat underneath, clear of the pole. Otherwise it waits until 16970, then leaves it out.

### Finale (`son`)
Impact at 0.95 s. Strength `p = clamp(w/full, 0.35, 1.3)` sets confetti, flight, splats and word size.
- **`pat`**: gum splats on the friends.
- **`labut`**: six smiling pins; `p` decides how many fly (2-6), the rest wobble and then tip over one by one. All always fall. "STRAYK!"
- **`gol`**: the net bulges; a big ball drags the goal back. "GOOOL!"
- A giant adds three fireworks.

Hats land on friends (`look.hat`, `mem.hat`), who wear them at the party. Landed things **hop in turn**: "touch me". Any tap (r 74) makes one spin and sound; 📯 and keys play them in order. A tap keeps the scene 1.2 s longer, at most 5.4 s.

### Party
Tiny Yapış bounces in behind the car and sits at (630, 700) with his last hat and colour; the guest stands beside him. Tap: giggle, he spits out one collected thing and swallows it again.

### If the child does nothing
Ball joins, collects 8-14 pieces, turns, bursts, comes to the party.

### What is new later

| Race | New |
|---|---|
| 1 | Yapış, PAT |
| 2 | the car goes round |
| 3 | pins |
| 4 | goal, first guest |
| 5+ | finale and guest from bags |

From race 2 each race also has a **family** (70 % hats, treats, wheels or animals), so today's ball is visibly a different one. **Guest:** a glowing 2× passenger, one of 6 `CAVE_PALS`, dinosaur or train; +3 stars; if missed he runs after the ball and jumps on. The skin follows the theme: gum, caramel, moon, snowball.

### Sound and speech
Existing `Snd`. Recorded lines: "Top!", "Vay canına!", "Pat!", "Hah ha!", `CAVE_PALS[..].say`. **Two new:** "Araba da yapıştı!", "Gol!". All low priority, short ttl.

## 3. How it is found

- **It finds the child.** A face hops into the car's lane and sticks. No icon, no hint.
- **Steering:** interesting things visibly lie in the other lanes.
- **🚀:** the one-time hint waits for 2 real things and 3 s, so the first press gives the funniest answer. In turn races it comes before the ball, where it is today.
- **📯:** pulses from 2 s after joining while an animal is near and the horn is unused.
- **Finale:** things hop by themselves until touched.
- **Ignored:** all pulses end; the story completes.
- **Fifth session:** family, guest, finale, and balls nobody planned.

## 4. How it fits

Line numbers: original `game.js`.

| Where | Change |
|---|---|
| `ctx` 9 | `const` → `let`, to paint stamps on small canvases |
| `LAYOUTS` 3869, `buildCourse` 3882, `dealCourse` 3887 | table above; options `konuk, tur, soy`; no banana within 500 px after a stop |
| `Story.mods` 4103, `Story.begin` 4129 | register `Yapis`; choose `son`, `tur`, `soy`, guest |
| friend calls, `quiet` 4236 | also quiet for 2.5 s after joining |
| before 6603 | new section |
| `Drive.update` 6647, 6650, 6707, 6725 | 📯 pulse, hint condition, no exhaust during the turn, `Math.max(3.2, Yapis.keep)` |
| `Drive.hit` 6843 | `case 'esya'` |
| `Drive.key` 7182, `Drive.click` 7202 | when `finished`: to `Yapis` |
| `drawObj` 7302, `Drive.draw` 7466-7497, HUD 7572 | thing, ball in the depth list, turn transform, 📯 in the finale |

- **Saved:** bags `soy`, `konuk`, `son` through `Macera.deal`, which rejects broken names.
- **Cake, thief, giant:** the ball starts after every episode. My first layout 2 made the thief's cry late or missing more often (46 of 600, original 29); the banana rule brought it to 9.
- **Party:** only the existing `partyStart/Update/Draw/Click/Honk` hooks.
- **Crash:** `Story.safe` switches the module off; things then just pop.
- **Keyboard** does everything. **Mute:** every sound has a picture.

## 5. Build order

**Core (~340 lines)**
1. Layouts, columns, stamps, `esya`: 70
2. Ball: waiting, joining, rolling, faces, growth, duck: 140
3. Taps, kick, choir, leaping animals: 45
4. Finale `pat`, landing, hats, taps: 60
5. Car turn: 25

**Then (~110):** pins 20, goal 12, wheel shapes 15, giant 10, party 25, guests 15, families and ladder 13.

**Cut line:** a snowman finale; guests' own lines.

**Checks (group `yapis`, ~70 lines):**
- 6 layouts × passive/tapping/honking/gas, **several races in one page**: joins, bursts every time, first thing ≤ 1 s, ≤ 10 carried
- tapping child's `w` > passive child's; passive never giant
- turn: all seated, ≥ 1.4 s before the line, `capV` back to 0
- honked animal: one star, no "Kaçtı!"
- poking 3×/s: ≤ 8 choir voices per second
- waiting friend never inside the ball
- every finale: hats still on in `End`; wait ≤ 5.5 s
- missed guest ends on the ball; broken bags; module thrown mid-race
- `T.clean()` covers `Yapis`

**Verified:** the last four full runs of the existing suite pass 889/889 with the unchanged test file.

## 6. Risks, honestly

- **Frame time.** Fill/stroke/image calls are now about the same (median 1261-1405 against 1205-1352), but software rendering is still slower: 16 → 18-19 ms median, giant 17 → 21, on a busy machine. The ball itself costs about 2-3 ms. **Not measured on an old iPad.** Levers: `max` 8, `devR` 130.
- **Turn races** have fewer things (~900 px kept clear), so a giant is rare there (11 of 36). The turn is their highlight.
- **Rocket hint:** in one combination (layout 6, giant episode, turn, hint not given yet) it waits for the next race.
- **Flaky existing check:** "çığlık tam kapınca" also fails now and then in the original; less often with the new layout.
- **"Child caused it"** is generous: random poking counts. Intended.
- **Stars:** passive 46-62, active 53-67 per race; original 47-57 and 47-60.
- **Two new lines** play only where a Turkish voice exists; comic words carry them.
- **Merging:** layouts 1-6 change. Another plan that moves road objects would collide there.
