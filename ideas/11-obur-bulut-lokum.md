# Obur Bulut Lokum: the greedy cloud

> Everything in the landscape answers a poke, and a hungry cloud sometimes comes by, swallows what the child pokes and rains it on the car.

**Status:** not chosen. Three other plans had passed before its third round was finished. Main open points: the thing he asks for is hard to hit, race 1 is rebuilt for one short visit, and eager children rarely see him swallow the sun.

## Evaluation history

Two independent reviewers scored every version 0-10 on compatibility, discoverability, fun and UX. A plan passed when both gave at least 9 on all four. The first three plans to pass were built, in that order.

| Round | Reviewer | Compatibility | Discoverability | Fun | UX |
|---|---|---|---|---|---|
| 1 | A | 8 | 9 | 9 | 8 |
| 1 | B | 8 | 9 | 9.5 | 8.5 |
| 2 | A | 9 | 9 | 8.5 | 9 |
| 2 | C | 8.5 | 8.5 | 9 | 8 |

_Note: the plan below is copied verbatim. File names under `work/` (prototype, pictures, measuring scripts) and the review files were temporary and are not in this repository. Line numbers refer to `game.js` before these features._

---

# Obur Bulut Lokum (Lokum, the greedy cloud) - round 2

**Pitch:** everything in the landscape answers a poke, and a hungry cloud with a face sometimes comes by: whatever you poke then, he slurps up, you see it in his belly, and he **rains it** on the car, the friends and every rooftop. Poke the sun and he swallows it: night falls until he burps it back out.

## Changed since round 1
(m) = measured on the new prototype by simulated children; numbers and limits in section 5.

| Judges' problem | Fix |
|---|---|
| Same poke feeds or steers, half and half (A, B) | **One rule all race:** a poke on a drawn thing makes it react and never steers. (m) 159 pokes on trees and houses, races 1-6: 146 reacted, 0 steered, 13 went to a tray, waiting friend or story figure drawn in front |
| Steering weakened (B) | Target radius 82 → 62, free column over the car ±100 → ±150. (m) 78 % of the sky strip steers, against about half while he was there before; the other 22 % now holds all race |
| No quiet stretches; there during show and stops (A, B) | At most 2 visits, never during stops, trays, thief, giant, show or finish. (m) 7-8 s on screen per race instead of 23-35; 0 frames at a stop or show |
| Third newcomer before the thief (A, B) | Race 1: one visit, after the thief. That needs a new layout, see 4.1 |
| Torn away with full cheeks (B) | He comes only if there is time, and refuses bites he cannot finish. (m) 0 of 130 races; in 5 he sneezed the rest out at once |
| Fast tapping buries the car (A) | Cap 16; no new bite until all has landed; nothing falls right of x 470. (m) most at once: 15 at 4 taps/s |
| Stars inflate the jar (A) | One star per rain, hard limit of 2 per race |
| "House → socks" is lost (A) | The house sits in a see-through belly and turns into a sock just before it rains |
| Text covers a friend (B) | Lokum's text is skipped while a waiting friend is on screen. (m) 0 frames |
| Three-bite chain late and unbuilt (B) | Built, from race 2; passive children often see it too (m: 28 of 40) |
| Little variety in races 2-3 (A, B) | Race 2 always has a landmark rain (m: 40 of 40), race 3 offers the sun |
| Shared drawing (A, B) | Own first step, built. (m) 135 frames (title, garage, 4 themes, party): **0 differ** |
| Hand covers the thing (B); rains all do the same (A); aim (A); space cap (A) | 👈 beside the ring; socks go over the top friend's head, apples get eaten to the core, chicks stack up; rain shoos animals off the road; cap hidden while the horn would do something else |

**Solved differently:** instead of nibbling a cloud in short gaps (B) he flies past with a full belly, which also brings the variety. Instead of a belly that empties slowly (A), two rains per visit are the limit.

## 1. A child's first two minutes
- **Race 1, 5 s:** she pokes a tree. It wobbles and an apple plops down. She pokes a pine twice: *whee!* The needles are gone, it stands there in polka-dot **underpants**, and 2 s later it is dressed again. A house: the mole looks over the roof.
- **38 s** (thief caught, road calm): a cloud with a face floats in, belly rumbling, "GUURRR!". He stares at a pine, drooling. Thought bubble with the pine, dashed ring around it, 👈 beside it.
- **40 s** She pokes it. It stretches like chewing gum into his mouth: "HAM!" The little pine sits in his belly and becomes a chick.
- **42 s** Chicks with umbrellas rain down. Three stack up on the top friend. *Pop, pop, pop*: a chick on every tree and roof, for the rest of the race and at the party.
- **Race 2:** he passes with a whole pond in his belly. Ducks!

## 2. The feature

### 2.1 A poke always answers
| Poke | Lokum away, or full | Lokum hungry: rains... |
|---|---|---|
| apple tree | wobbles, drops an apple | apples: bonk; the top friend eats one in three bites |
| pine | a chick pops out | chicks under umbrellas; three stack on the tower |
| house | mole looks over the roof | smelly socks; one goes over the top friend's head |
| pond, ice-cream stand, windmill, swing | today's poke | ducks that run along, ice cream (friends turn pink), popcorn, bouncing balls |
| small cloud | squashes, drips | water: washes the car, rainbow, flowers on the trees |
| sun / moon | hops, round eyes | see 2.3 |

Second poke within 4 s: tree in underpants or roofless house with the mole in the bath, for 2.2 s. If he is away but already met, Lokum peeks out from behind the poked thing (at most every 4 s).

### 2.2 A visit
- **Meal** (long gap): rests at (640, 196). Hungry after 0.35 s. Bite: stretch 0.22 s, flight 0.28 s, "HAM!", chew 0.55 s, slide to (384, 134), rain. (m) last bite to rain: 1.3 s. After the rain he rests 1 s, may get hungry once more, then leaves by himself.
- **Fly-past** (3-4 s gap): arrives with a landmark in his belly, drops it after 1.5 s, or at once if poked. Things poked meanwhile are added if time allows.
- **Chain** (from race 2): after a bite the mouth stays open 1.2 s, with the ring on the next thing. Three bites: "HEPSİ BİRDEN!", all mixed, screen shake, a big fart.
- **Rain:** 8 things per bite, 5 each for three. First hit = 1 star. An animal on the road that gets hit steps aside and waves, as with the horn: poking Lokum at the right moment clears the lane.
- **Poke Lokum:** full → rains now; empty → "PIRT!"; sun inside → burps now.

### 2.3 He eats the sun (race 3, or whenever poked with 5 s left)
"HAAAP!", a dark flash, **night**: stars, fireflies, lit windows, moon. He glows with the sun's face in his tummy, steam from the ears. 3.7 s later: **"GEĞİĞĞRK!"** The sun flies back, dizzy, spiral eyes for 3 s. In the night race he eats the moon and a sleepy sun in a nightcap comes up. It is only a swapped theme string under one rectangle.

### 2.4 A child who does nothing
He helps himself after 3 s (1.2 s from race 2 if never fed). (m) 34 races: every race had a visit, 1.7 rains on average; all 20 simulated children saw the sun swallowed in race 3.

### 2.5 New later
Race 1 meeting · race 2 landmark rain and chain · race 3 sun · then every race plants a landmark he has not eaten yet, plus moon, water and mixes. Saved in `seen`.

## 3. How it is found
Any poke at any tree works from the first second. The first meeting has the face, rumble, bubble, ring and 👈, in the emptiest stretch of the race. Ignored: he eats the very thing the hand pointed at. 👈 stays for 4 feedings and for every new food.

## 4. How it fits

### 4.1 When he comes
`plan()` runs once in `Drive.enter`, from `Drive.objs`, `Story.rows` and `Story.epX`. It lists the gaps ≥ 1300 px between stops (−850/+70 px), rows, episode, show and finish, and takes the two longest. `free()` is checked every frame as well.

**Race 1:** in today's layout 4 the longest gap after the thief is 2.7-3.6 s (m), too short for a meeting. So race 1 gets **layout 7**: same length, thief at 8700 instead of 11850 (7 s earlier), third stop and show follow at once, then about 10 quiet seconds (m: 9.8). The existing `yol` rules loop over all layouts and pass for 7.

### 4.2 Taps and keys
The check sits just before `pokeLandmark` (l. 7228): buttons, stops, story targets, tower friends and car all win as today. In the column over the car a tree wobbles *and* the car steers; that is the only double meaning. Space (`doHonk`, l. 6943) reaches him only if the horn picked up nobody and scared nothing.

### 4.3 Code
**Step 1, shared drawing (+64/−30 lines), no visible change:** `worldAt(k)`, `CLOUDS`, optional last parameters for `drawSun`, `drawTree`, `drawHouse`, and one option `live` for `drawWorld` (l. 2357) with four hooks. Without `live` nothing changes.

**Step 2 (+431):** the `Lokum` module before l. 6603; one line each in `Drive.enter`, `update`, `click`, `draw`, `doHonk` and `End.draw` (`live`); one `MEMORY` entry; `LAYOUTS[7]` and its condition in `Story.begin`. `Snd`, garage and `Story` flow untouched.

Everything runs through `Story.call`/`Story.safe`. (m) With an exception forced into each of 8 functions, only Lokum went dark, the race finished, and he was back in the next one.

### 4.4 Saved, voice, mute
`cade-lokum = {v, seen, own}`; seven broken records load cleanly (m). Six new lines, priority 1: "Ben Lokum! Karnım aç!", "Elma / Civciv / Çorap / Ördek yağıyor!", "Üstümüze neler yağdı!"; the rest are recorded already. Nothing depends on sound.

## 5. Build, checks, evidence
Everything above is built: 495 added lines, 33 of them over 200 characters. Split to house style ≈ 560, plus ≈ 100 of tests.

1. Step 1 + pixel comparison, own commit
2. Pokes without Lokum (a complete small feature)
3. Visits, bite, belly, rain, perches
4. Layout 7 · 5. chain · 6. sun and moon · 7. test group `lokum`

**Cut line:** 1-4 are the core. Then chain, sun, tower gags, animals, moon.

**Checks to add** (the scripts below, turned into a group): poke grid with one meaning; never `on` at stop, row, show or episode; never leaves full; ≤ 16 items, none ahead of the car; ≤ 2 stars per race; every passive race has a visit; theme restored after finish, 🏠 and party; forced errors; broken save.

**Try it:** `python3 -m http.server 8437 -d work/dunya`, then `/proto/` (finished), `/proto1/` (step 1), `/orj/` (today). In the same folder: `anlar.png` (13 moments with scripted pokes; the last one is forced), `piksel.js`, `olc2.js` (most numbers above), `cesit.js`, `koru.js`, `sure.js`.

- **`test-cake.js`:** **889 of 889** on the final build, with one expectation changed on purpose: race 1 is `1A7`, not `1A4` (line 313). One check ("çığlık tam kapınca") is flaky: it failed in 3 of 12 runs on today's game and 1 of 12 here. None of the 889 tests Lokum himself.
- **Race length**, same blind taps in both games: 58.5-58.8 s, today 58.6-59.3 s.
- **Stars** per race: 51 passive, 55 at 4 taps/s.

## 6. Risks, honestly
1. **Fewer meals.** Of the pokes on trees and houses only about 1 in 10 feeds him; the rest get the small answers. That is the price of the quiet race. If it feels thin, allow a third visit (one number).
2. **Race 1's first half is denser:** the thief comes about 4 s after friend 2 boards. This is the change to watch most in play-testing; going back means deleting one line and meeting Lokum in race 2.
3. **A child who pokes trees without pause crowds out the sun** (m: 0 of 20 saw it by race 3). It stays his first wish in every later race.
4. **Drawing cost:** a full feast took about 10-15 % longer than the same frame without him (median of 12 pairs, two runs, software rendering). Not measured on an iPad.
5. **Merging:** another winner may also touch the tree loop, `LAYOUTS` or `Drive.click`; land step 1 first.
6. **Not checked:** the sounds by ear, and no real child has played it. All "children" here are scripts.
