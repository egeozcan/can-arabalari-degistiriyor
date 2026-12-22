# Büyük Pasta Macerası (The Great Cake Adventure)

**Status:** implemented. The code is the truth where it differs from this plan (small timings and lines changed after play-testing).

## Evaluation history

An independent reviewer scored each version against the brief (integration, surprise, graphics, challenge for a 4-year-old) plus feasibility. Target: at least 9 on every criterion. Earlier rounds, on older versions, are left out.

| Version | Integration | Surprise | Graphics | Challenge | Feasibility |
|---|---|---|---|---|---|
| 16 | 8.5 | 8.5 | 8.5 | 7.5 | 8 |
| 17 | 9 | 9 | 9 | 8 | 8 |
| 18 | 9.5 | 9.5 | 9 | 9 | 9 |

_Note: the plan below is version 19: version 18 plus the reviewer's last six small fixes, not scored again. `course.js` was the road generator's prototype; its rules now live in `tools/test-cake.js`._

---

> Three new features that form one story inside the existing race → party loop. (1) You **decorate the birthday cake** on the road. (2) A cheeky raccoon **steals it off the HUD** and you chase him. (3) You drive into the **mouth of a yawning giant**, find out whose eyes glow in his cave, and get **sneezed out**. All of it comes back at the party.

Baseline: `game.js`, one canvas, no build. Player: a 4-year-old who can't read, iPad or laptop. Units: logical px (1280×720), seconds.

## 0. Rules
1. **The cake is the spine:** made, stolen, won back, lit, eaten.
2. **No new buttons, no new verbs:** lane, honk, tap, 🚀. A tap on a tray, the raccoon or cave eyes sets **that thing's lane as target** (also two lanes away); ▲▼ stay one step. Checked after ▲▼🚀 but before 📯 (a tray passing under it wins the tap), before the car/honk rule; nearest hit wins (tray r 75, raccoon r 85, eyes r 100).
3. **Nothing can be lost.** Everything resolves by itself; joining in is funnier and pays more.
4. **Picture first, sound second, speech third.**
5. **One thing at a time, one new thing per race:**

   | Race | New |
   |---|---|
   | 1 | cream trays (free choice; the topping, the host's favourite, lands on top by itself in the same build moment) and the thief: episode A with two bumps |
   | 2 | the giant: episode B with one pair of eyes and star tiles; cake exactly as in race 1 |
   | 3 | thief **and** giant in one story (episode C, both known by now): his tail gives his hiding place away |
   | 4 | topping trays, free choice |
   | 5 | the host's wish |
   | 6 | lane eyes |
   | 7 | HEYKEL!, hide and seek |
   | 8+ | **the rhythm itself changes** (episode first), then levels, twists, domes, mystery toppings |
6. **Same verbs, different thinking:** choosing freely (cream), matching and remembering (wish), timing and going after (chase), searching with light (lane eyes), answering (honk), holding still (HEYKEL!).
8. **Every tap on something new does something.** `Drive.click` turns any unclaimed tap above the car into "lane up", so each beat registers its visible things as targets that **consume** the tap: wish bubble (bounces, says the wish again), hungry cake (licks the finger, "hııım"), big cake in the build moment (squirt of cream), giant's nose (twitches), tooth ("ding"), tongue (ripples), cheek (giggle), crystals (each a note), mirror ball (flash), cave friends (hop); a star tile sets its lane. Tested with a tap grid (every 80 px) per beat: no tap on a drawn thing may steer unless it names a lane.
7. **Challenge rises within the race and across races** through three saved, invisible counters starting at 0: `match` 0-3 (wish), `chase` 0-2, `cave` 0-2.

## 1. The race

### 1.1 Episodes
Every race has the cake plus **one** episode:

| | Set piece | Active / passive |
|---|---|---|
| **A Hırsız** | theft + chase | ≈ 12.5 / 16.5 s (max 17.6); race 1 ≈ 9.7 / 12 s |
| **B Uyuyan Dev** | cave, eyes, disco, sneeze | one pair of eyes ≈ 13.5 / 16 s, two ≈ 16.5 / 21.5 s |
| **C Hırsız mağarada** | theft, he flees into the giant; the eyes in the dark are his | ≈ 16.5 / 18.5 s |

Races 1, 2, 3 are A, B, C; then a shuffle bag, never the same twice running. Saved in `cade-macera = { n, match, chase, cave, bag, seen, reasons, v: 1 }`, separate from `cade-party`.

**Length budget** (today 40 s of driving): `COURSE_LEN` 18050 = ≈ 43 s including slow windows, + episode = **52 s in race 1, 55-60 s active later (cap 60)**, 66 s if nobody touches anything. The party grows by the 4.1 s tasting (a tap shortens it from the second party on); hide and seek runs beside 🏁 and delays nothing.

### 1.2 Course
Three layouts. Races 1-2: layout 1 without Row B (ordinary road there); race 3: layout 2 without Row B. After that A and B use 1 or 2, **C always 2** (its ending needs a long calm road). From race 8, A and B races are layout 3 every other time: **the episode comes first**, 7 s after the start, with one friend aboard and the cake still plain. B: the sneeze, then you decorate. A: the thief grabs the plain cake, licks it, pulls a face: "Bunun süsü yok ki!" and gives it back; so you decorate it.

| | Layout 1 | … with mid-flight theft (§3.2) | Layout 2 | Layout 3 (A, B) |
|---|---|---|---|---|
| stop 1 | 1450 | same | same | same |
| **gate or wash** | 2130 | same | same | - |
| two dealt things | 2520, 2850 | same | same | 1790, 2120 |
| **Row A cream** (±120; trays +0/+90/+180) | **4800** | same | same | 7750 |
| one or two dealt things | 5850, 6350 | same | same | - |
| stop 2 | 7000 (as today) | same | same | 5350 |
| **Row B topping** (±120) | **9300** | same | same | 12950 |
| filler | 10300-11200 | - | 10300-10700 | 5700-6250, 10300-11200 |
| stop 3 | (13150) | (13450) | 11500 | 10000 |
| **EPISODE** | **11650** | **at the build moment's flight back** (≤ 9950) | **13100** | **3550** |
| filler | - | 12350-12800 | - | - |
| surprise show | 13710 | 11600 | 12060 | 8800 |
| **wash or gate** (the other one) | 14700 | same | same | gate, 14300 |
| filler | 15050-16150 | same | same | 14650-16150 |
| stop 4 | 16600 | same | same | same |
| full-width mud/paint row, as today | 17200 | same | same | same |
| finish | 18050 | same | same | same |

So **two friends are on the roof before the cake can be stolen** (three in layout 2, one in layout 3); they tremble and giggle.

**The car keeps changing.** This is a game about changing cars, so every race transforms it **twice, as today**: once at the magic gate on the road, once inside the episode.
- **B and C: the giant's sneeze.** The car flies into the puff as one car and out of it as another (proto8).
- **A: the raccoon's loot bag.** At the last bump it bursts, "PUF!": hat, sock, wheel and balloon (the game's own drawings, no emoji) rain down and the car rolls out of the cloud completely changed (proto8).

With the vacuum cleaner it is its dust bag that bursts, with "Sana getirdim!" the parcel's wrapping.

Both use a new silent helper `transformCar()`: the `randomOther` loop, squash and hat hop taken out of the gate branch of `hitSpan`, which now calls it too. The gate's line, comic and stars stay with the gate; sneeze and bag have only their own sound and word, so no wrong or extra line is spoken.

**The road is dealt, not scripted:** the things after stop 1 and stop 2's run-up come from gift, animal, balloons, mud, paint, ramp; what wasn't dealt early is guaranteed later. Every race has at least one ramp, banana, mud or paint, gift, animal, boost, balloons, surprise show, gate or wash. Then every hole ≥ 260 px gets star trails of 3-6 stars, except between a bubble and its last tray: there the trays are alone on the road.

If the hold of a mid-flight theft began early, the road after it would be empty for longer; so at the end of every hold `dist` skips ahead until the next thing is at most 1700 px away (nothing is on the road and scenery follows `scroll`, so it can't be seen).

**Proved by `course.js` over 12000 generated roads** (moves into the test): outside the choice moments never more than 700 px (1.6 s) between two things before the episode; after the episode 1500 px of calm, and never more than 1900; gate/wash ≥ 1900 px before the next stop **and ≥ 1160 px (2.6 s) before the next slow window**; the stop before Row B ≥ 560 px before its window; a show ≥ 560 px behind a stop, as today; no stop within 2600 px after episode C, so nobody calls while the raccoon confesses; last tray too, so match, build moment and name are over before anyone calls; no star or ramp in a slow window; nothing in the 700 px after the last tray (build moment); exactly one gate; at least 1200 px (2.7 s) between the end of a build moment and the episode after it, so the giant can rise in peace; no object, full length included, in the hold zone (episode −300 … +1050); > 2500 different sequences before Row B.

| per race | stars | gifts | animals (+parade) | mud+paint (+last row) | ramps | bananas | boosts | balloons | gates | washes | trays |
|---|---|---|---|---|---|---|---|---|---|---|---|
| today | 63 | 2.7 | 2.7 (+0.5) | 2.7 (+3) | 1.4 | 1.3 | 0.8 | 1.1 | 2 | 2 | - |
| new | 35-48 | 1.5-2.7 | 1.5-2.7 (+1.5) | 1.2-2.9 (+3) | 1 | 1 | 1 | 1.1-2 | 1 (+ sneeze) | 1 (layout 3: 0) | 3-6 |

What makes room, honestly: one gate (replaced by the sneeze), one wash, 15-28 stars on the road and about two random things. Choices, tiles, bumps and episodes bring 20-35 stars of their own.

**Slow window before a choice.** From 1250 px (`match` level 3: 1500 px) before the first tray until the last has passed, speed eases to **320** within 0.4 s, `boostT` = 0: ≥ 3.5 s from bubble to first tray. No `banana` 1250 px, no `boost` 2900 px before trays or episode.
**🚀 is never dull:** where it can't go faster (slow windows, set pieces) the car does a **wheelie** (rot −0.22, exhaust flames, "VRUUM"), and the scene reacts: raccoon: "Eyvah!", pedals like mad, slide back quicker; mouth: the tongue ripples; cave: a rainbow streak on the walls; disco: spin on the spot.
**Existing hints:** the keyboard panel (today until t = 14 on laptops) fades out when Row A's window or the episode starts, **whichever comes first**. The rocket hint (today t > 16) fires on the first filler **after the episode**.

### 1.3 Course hold
When `dist + CARX` reaches the episode, `hold` is set: **`dist` stops, `scroll` keeps going** (`scroll = dist + held`). `scroll` feeds scenery, road, wheels, giant; `dist` feeds objects and collisions. The road ahead is empty, and things already passed drift out on the left (drawn at `x − dist − held`). Set pieces run on time, at a **fixed speed of 440**; ⬅️ and 🚀 change only pose and effects. The progress bar keeps moving: the episode counts as 4000 px of it, filled by beats done / beats. A wrapped "?" parcel sits on the bar's last two thirds, not at the true place; it bursts when the episode starts.

Failure safety: every call into a module goes through `Story.safe(fn)` (try/catch; counts `ctx.save`/`restore` and unwinds leftovers in `finally`). An exception ends the set piece at once: hold off, cake back, music back. A 30 s watchdog does the same.

**One table rules:** every beat length, budget and cap lives in one constant `ADV_T`; game and test both read it.

### 1.4 Rows
Row objects get `rowId`; `rowsDone[rowId]` replaces the global `rowDone`. A tray counts only if it is in the car's **target lane**, so a late two-lane tap sweeps past the middle tray (it ducks, "Vın!"). The "slipped between lanes" fallback runs only after the row's last tray has passed, by `rowId` + `lane`. The mud row behaves as today.

## 2. Feature 1: "Pastayı sen yap!"

### 2.1 Trays
Striped carts, one per lane, staggered 90 px (bottom lane first), picture 74/80/86 px on a white disc, light on the road. The tray in the car's own lane hops higher.

**First, the reason:** when Row A's window starts, the plain "?" cake **hops off the HUD** to (640, 200), gets googly eyes, looks hungrily at the trays, licks its lips; "Pastamızı süsleyelim!" (races 1-3, later only the hop). This line may not be late: when the window starts, `drop(2)` throws out waiting gate, wash and chatter lines, and if somebody is still talking it is said with `now: true` (a friend's "Ben …!" that is cut off is put back and follows after the row).

**Row A, cream, free choice:** 3 of 6: çikolata, pembe, mavi, muz, gökkuşağı, çamur (mud cup with a waving worm). From race 2 on, every other race one hides under a rattling silver dome with "?".

**Row B, topping:** 3 of 6: çilek, biber, mısır, sakız (gumball machine), çorap, limon. **Race 4: free choice, no bubble.** From race 5 **the host's wish:** head (r 46) and thought bubble (r 62) pop in at (560, 210)/(690, 190), "Çilekli olsun!". Lanes are dealt at that moment, off-screen, **never the wish in the car's lane**.
- The wish **isn't predictable:** at each host's first wish the favourite (Gıdık popcorn, Benek gum, Pembiş sock, Paytak pepper, Pamuk strawberry), afterwards 40 % favourite, else from a bag of all six.
- `match` (+1 on a match, −1 on two misses in a row): **0** the matching tray glows all the time; **1** only the last 1.5 s; **2** no glow, except after a miss last time; **3** real memory: the trays roll in **under domes**; the wish is spoken at once with `now: true` (a name being spoken is cut and repeated after the row), 2.0 s later the bubble closes and in the same moment the domes lift, so wish and trays are never visible together. The window is 1500 px here: ≥ 4.3 s at any entry speed, so **≥ 2.2 s remain to steer** in every layout and for every pickup kind. The test measures exactly this remaining time; a tap on the head opens the bubble again for 1 s.
- Match → "TAM İSTEDİĞİM!", hearts, 5 stars. Other → "SÜRPRİZ!", wide eyes, giggle, 3 stars: a joke, not a mistake.
- **Mystery tray** (1 in 3 races, from race 9): one unwished tray is a wobbling "?" box with **two toppings**; both effects at once at the party (pepper + gum = fire-breathing balloons). 15 pairs.

### 2.2 Build moment (1.5 s)
The HUD cake jumps to the centre (base 640, 400, scale 1.35); cream pours down tier by tier, or toppings drop on with rising notes (1.1 s); it flies back (0.4 s).

### 2.3 HUD mini cake
84 px wide, two tiers, centre (985, 94), oversized topping, plain sponge with "?" before Row A. With a toy on top everything shrinks to 72 %, so it never touches the screen edge; the topping moves to the front. Crystal candles = colour-cycling star glow behind; on a plain cake (layout 3) they stand on the sponge around the "?", and stay when cream and topping come. `drawInvite` flies there.

### 2.4 Party
`drawTieredCake(…, cake)` with `{ cream, tops[], crystal, toy, bite }`, unchanged without `cake`; `pBigCake` in the prototype. Garden scenery is pinned: `drawWorld(GARDEN, …)` with `GARDEN = 17200` (today's value), so no tree or house moves.

New phase **`tat`** between `cheer` and `thanks`, **4.1 s**, the payoff of the whole cake (added to the phase list that lets balloons rise). Two camera positions (proto6, last two frames): 0.4 s push-in to **1.5×** on car and guests (centre 565, 480), 0.6 s "hımm…" chewing, then everybody **swells 1.2×** and the topping effect bursts: 1.1 s here, 0.3 s pan to **1.35×** on guests, cake with its toy, and host (centre 795, 453), 1.3 s there, 0.4 s back. For gum both are 1.25×. A tap shortens it from the second party on. HUD parts stay outside the transform, `click` maps through it. The test renders every host × toy × topping and checks that toy and faces are inside the picture. The **cream** leaves a curly whipped moustache in its colour until the end.

| | Friends (generic: `F.mouth`, `F.eyes`, `F.top` + a transform) | Car |
|---|---|---|
| çilek | heart eyes, sway, hearts rise | hearts from exhaust |
| biber | shiver, steam jets, flame from `F.mouth` | exhaust flame, jump |
| mısır | random hops with half turns, popcorn bursts | hops |
| sakız | swell 1.4×, float up 90 px, "fııırt" down | puffs, floats |
| çorap | lean away, wavy green lines, giggle | green puff |
| limon | squash (1.2, 0.72) + tremble, shut eyes, zing lines | squash tremble |

**Toy and 👇:** with a toy on the cake `End.draw`'s hand (today at (1000, 230)) comes from the side instead, at (1128, 330), pointing left; the cake's tap area grows up to y 150, and the toy squeaks when tapped.

`cakeTap` later sends slices to single friends, now with the effect.

## 3. Feature 2: "Pasta Hırsızı Fındık"

### 3.1 Look
As in the prototype (`pRac2`: arms, eyes, mouth, ride and disguise are parameters), faces the car, ≈ 95 px tall plus cake. Rides: skateboard, rubber duck. Disguises: false moustache, cape.

### 3.2 Theft (2.4 s): the HUD itself is robbed
Music → `sinsi`. The friends on the roof are `scared` and look up, one waves an arm at him (existing poses `scared` and `wave`; `updateRiders` rewrites `r.mood` every frame, so it gets `Story.mood(i)` as its first choice). **The child's reflexes get an answer** (outcome and timing stay): 📯 or a tap on him makes him wobble, squeak and grin, a spoon falls out of his fur (1 star, at most 3 times); steering makes him wave.
1. **Tail from above** (always first): 0.0 a striped tail swings from the top edge; 0.5 he climbs **along the progress bar**, which sags; 1.3 grabs the cake, "HOP!", a dashed empty outline remains; 1.6 jumps to the road at x 760 onto his ride; 2.1 sticks out his tongue.
2. **Caught in mid-flight** (episode A only): the freshly decorated cake is flying back to the HUD, the tail curls down and picks it out of the air. Hold and theft start at the build moment's 1.1 s mark, not before the last tray has passed the car (the cake pirouettes until then).
3. **Wrong gift:** a gift box rolls beside the car, jumps to the HUD, swallows the cake; he bursts out.
4. **Runaway vacuum cleaner:** he shoots past, screaming "Frenim yok!", the hose sucks the cake off the HUD, "FLUP!". No thief at all this time; caught = rescued, he hugs the car.

Dealt from a bag (A: all, C: 1, 3, 4): no opening returns before the others have been seen. **And one twist** (at the third chase, then 1 in 5): **nothing is stolen.** He creeps past with a parcel behind his back, everyone shouts "Hırsız!", the child chases him as always, and when caught he holds it out with wet eyes: "Sana getirdim!" A golden crown for the cake.

### 3.3 Chase (episode A)
- He rides at x 720, never starting in the car's lane. **When the car is in his lane he slides back until they touch** (720 → 425, 0.55 s; 0.35 with 🚀) and never leaves meanwhile, so reaching his lane pays. Bump: "TOS!", yelp, squash, 4 stars, a silly thing falls off, friends giggle; he springs forward in an arc (0.6 s) to another lane. **Three bumps** catch him (**race 1: two**, he stays 3.6 s per lane, help comes 1 s earlier); three paw prints beside the empty cake outline fill up.
- **Teaching, by picture first:** bright paw prints appear one by one from the car's side towards him, in his lane; the ▲ or ▼ that leads there **pulses with a yellow ring**; the friends wave their arms; "Yakala onu!". Level 0: all through; level 1: only after 2 s without a bump; level 2: prints only.
- **Lane rule:** his own moves and spring-aways **never end in the car's lane** (passing it, he hops over it in the air). A child who presses nothing gets bumps only from help.
- Dwell 3.0/2.6/2.2 s by level, then he changes lane; 0.6 s before, a big orange **turn signal** blinks that way and he leans. **At level 2** he ducks away once per chase just as the car arrives (hops over its roof, "Hi hi!"), so one tap isn't enough by itself.
- 📯 he covers his ears and stays put 1.2 s; then for 3 s he answers honks with a raspberry.
- **Help** (he looks back, trips over his tail, rolls into the car's lane): after 6 s, then 5 s without a bump, restarted by any lane input; after 3.5 / 3 / 3 s only if nothing at all has been pressed. From **9 s** on he trips again and again until all are full, whatever is pressed: worst case 2.4 + 9 + 3 × 1.45 + 1.8 = **17.6 s**.
- `chase` +1 for ≥ 2 bumps within 2.5 s of the child's own input, −1 for none.

### 3.4 Caught (1.8 s)
Never a punishment. He pleads with huge wet eyes and gives the cake back, "plop". **Why he did it** changes (first time 1, then no repeats):
1. "Ben de partiye gelmek istiyorum!"
2. "Süs ekledim!": a giant toy (dino or train) now stands on the cake, in HUD and at the party.
3. "Bir lokma yedim!": a bite is missing, huge burp; still missing at the party.
4. "Frenim yok!" (vacuum cleaner) and 5. "Sana getirdim!" (twist) belong to their openings; 6. "Bunun süsü yok ki!" to layout 3 (there only openings 1 and 3, no twist).

Then he ties on a small balloon and floats behind the car for the rest of the race at (205, car y − 150), balloon top clamped to y ≥ 160 (clear of friend slots and ▲). He reacts to the exhaust under him: rainbow → sunglasses, pırt → holds his nose, fire → tucks up his feet. Tap → loop.

### 3.5 Party
He lands beside the table, gets a slice, moustache and effect. **Hide and seek** (from race 7; every second party): in phase `free`, once the jar is filled and the last sticker show is over (`poured >= stars && !reveal`; `End.click` swallows taps during it), a rustle, the tail waves, the friends look there, "Fındık nerede?".
- 🏁 and garage appear **exactly when they do today**; the search runs beside them and ends whenever the child presses one. Only the spoken invitation and 🏁's pulse wait (two finds or 6 s).
- Places: behind the jar (130, 215), beside the table (905, 575), behind a bush of his own at (395, 478), head at (395, 400); r 60. Tap → "CE-EE!", a star. 📯/space works too: startled, he pops up giggling. Stars from the search are banked when it is over, so no sticker show interrupts it.
- Click order: 🏁/garage, guests, host, tail, cake, balloons, honk. In race B, once met, he turns up only here, uninvited.

## 4. Feature 3: "Uyuyan Dev"

### 4.1 Far giant (episodes B and C)
45 % size, asleep on the horizon, snoring "Z", from **the end of the last build moment, never earlier** (2.7-3.5 s before the hold; the trays have had the road to themselves): he rises behind the hills once with a rumble (0.6 s), puts his chin down, sleeps. In episode C he rises during the theft; in layout 3, where nothing was built before, at 3 s before the hold. Parallax 0.15, from x 1010 leftwards: always on screen. Drawn through a **new `behind` hook in `drawWorld`, between `drawValley` and the tree loop**. Tap: he snorts.

### 4.2 The entry (`pEnter`; `m` = screen x of the mouth's left edge)
The near face is an opaque wall, 1400 wide, full height, with a **mouth-shaped hole at its left edge**: nose and upper lip stick out above it, a pink tongue lies on the road, one milk tooth hangs. He is plainly **the same giant** (violet, moss, the striped nightcap's hem and bobble), and never a flat wall: mossy brow, freckles, plaster, flower vine, ladybird, ear, mushrooms.

**No cross-fade.** The way in is an opaque reveal between two pink rims: the throat curve slides left with the road, a second ring `r` sweeps right. Between them lies the cave, beyond the ring still the face. Car, tower and HUD are drawn on top the whole time. Everything is a function of `m` (film strips in all four themes: proto7):

| m | ≈ t | r | What is seen |
|---|---|---|---|
| 1490 | 0 | - | the **far giant sinks** behind the hills, "Hrmm…" (0.45 s) |
| 1470→960 | -1.2 | - | nose enters, mouth nearly shut, the whole sleeping face appears |
| 960→430 | -2.4 | - | **the yawn**; the tongue unrolls like a carpet; leaves and sparkles sucked in |
| 430→330 | -2.6 | - | car rolls onto the tongue, under lip and tooth |
| 330→0 | -3.4 | 648→1440 | **the curtain opens the moment the car is on the tongue**: cave ahead, crystals light up one after another; never a wall in front of the car |
| 0→-100 | -3.6 | gone | the back rim slides past the car: inside. **The first eyes appear only now** |

At night a pale moon rim light runs along brow and nose, in the evening a warm one, so violet never drowns in violet.

**Two ways in**, alternating from the second visit: asleep (above), or **awake**: one huge amber eye opens as he comes into view (proto6, frame 13), looks at the car, follows it, the friends freeze, a slow wink, and only then he opens his mouth as if for the dentist, "Aaaa". Nose, tooth, tongue and cheek react to taps, 📯 makes the tongue ripple, so there is something to do on the way in.

Order: `drawWorld` → mouth interior, tongue → face → (clip: cave room, cave road, soft shadow along the ring) → rims, nose, lip, tooth → objects, car, tower → HUD. After that `drawWorld` is skipped: `Cave.drawRoom(scroll)`, `drawRoad(scroll, CAVE_TH)`, car, light. `LM.seen` is cleared inside. Exit: a pink-white sneeze puff covers the screen for 0.18 s, the cut back happens beneath it.

### 4.3 The cave

| Beat | B, one pair of eyes | B active | B passive | C active | C passive |
|---|---|---|---|---|---|
| theft | - | - | - | 2.4 | 2.4 |
| entry | 3.6 | 3.6 | 3.6 | 3.6 | 3.6 |
| eyes 1 (honk) | 2.5 | 2.5 | 5.0 | - | - |
| reveal 1 | 1.6 | 1.2 | 1.2 | - | - |
| eyes 2 (find lane, then horn; C: the thief's) | - | 2.5 | 5.0 (max 7 while trying) | 2.5 | 4.5 (max 7) |
| reveal 2 | - | 1.0 | 1.0 | 1.4 | 1.4 |
| disco | 4.0 | 4.0 | 4.0 | 4.0 | 4.0 |
| build-up, sneeze | 1.6 | 1.6 | 1.6 | 1.6 | 1.6 |
| landing (hold ends) | then | then | then | 0.9 | 0.9 |
| **total** | **13.3** (passive 15.8) | **16.4** | **21.4** (max 23.4) | **16.4** | **18.4** (max 20.9) |

- **Look:** violet, never dark, in five depths (proto2/6): light chambers, the giant's ribs as arches, stalactites with glow worms, crystals and mushrooms, road; warm headlight cone, car and tower at full brightness. Friends huddle until the first reveal, then giggle.
- **Tiptoe:** when eyes appear the car **slows to a creep** (scroll eases 440 → 60 px/s in 0.5 s, plucked tiptoe notes, wheels turn slowly, friends hold their breath), so the eyes sit still **in the cave**, moving with its wall; lane eyes come from x 900 to ≈ 700 with the road. After "TA-DAA" it rolls on.
- **Eyes 1:** on the wall at (860, 290), big, blinking; 📯 icon beside them, the real 📯 pulses. Honk or tap: a real **echo of the child's own horn** (3 repeats), a ring of light, "TA-DAA", and the owner is a joke on what you expected: huge scary eyes → tiny snail with headlamps; three stacked pairs → bats sharing a scarf; sleepy eyes → mole in pyjamas; upside-down eyes → a "ghost" sheet with a chick under it; a wave of eyes → caterpillar in odd socks; green eyes "HRRR" → purring kitten. Six, no repeats until all seen.
- **Eyes 2** (from race 6 on; in C the thief's single pair, whose tail shows the lane even without light until race 6) sit **in one of the three lanes** (never the car's) and are found only **in the headlight cone**, which lights **exactly one lane** (half-height 44 px at x 900): outside it they are small, yellow, half shut in a dark blob; inside they light up white, wide and smiling. Steer there, then honk or tap. A honk from another lane: giggle, duck, and the cone swings that way as a hint. **Effort is never cut off:** any lane input guarantees 2 s more, the right lane 2.5 s more with 📯 pulsing (total ≤ 7 s). Level 2: they change lane once, only while the child hasn't steered.
- They open by themselves at the end; a honk up to 1 s later still counts as the child's. 3 stars if found, 1 if not. `cave` +1 if all found, −1 if none.
- **Disco:** the giant's uvula is a **mirror ball**; soft light spots at 2 Hz, no strobe, music `disko`, the lanes become a **dance floor**, everyone bounces. Two games (star tiles only until race 7, then alternating): *star tiles*, two, one after the other: each lights up at x 1000 in a lane next to the car's (1.6 s away; if the child steers away it slides along until 1 s before); star, cymbal, big jump. *HEYKEL!*: the music stops once for **1.8 s**, everybody freezes in a silly pose, light on the car; holding still → "Aferin!", cheer; honking or steering → the wobbling friend topples over, giggles. Both 2 stars. The cake gets **crystal candles** (+3 stars): in B on the HUD; in C the caught raccoon holds it up and they light in his paws, on the beat.
- **Order** (B, from the second visit): eyes-eyes-disco, or **disco first**: the car rolls into a party already running, "POF!", lights out, and suddenly there are eyes; the last owner is so happy that it hugs the uvula and tickles the giant.
- **The sneeze must be seen:** the far giant has a sneezing face (`pGiantFar` with `face:'sneeze'`: mouth wide open towards the car, eyes squeezed to > <, cap flying up; no "Z"), then a surprised, then a smiling one. The "HAPŞUUU!" bubble stands to the right above his head, never on nose or mouth. The car starts inside the puff; for 0.15 s the puff covers it completely, and in that moment it changes. (proto8 still shows him asleep: that is wrong there.)
- **Exit:** the dancing tickles. "HAA… HAAAA…" (dust sucked back, everyone leans), **"HAPŞUUU!"**: the car flies out in a somersault (existing ramp flight) **as a new car** (§1.2, proto8), stars along the arc; the far giant opens one eye and waves (2.5 s; not in C). From the second visit half the time a tickled laugh instead: "HA HA HA!" bounces the car three times, higher each time, and out, just as transformed.

### 4.4 Episode C
Theft, then he steers into the giant's mouth. One pair of eyes, masked, **and a striped tail sticking out**, which the child recognises. "YAKALANDIM!", he dances too. The hold ends with the landing; on the 1500 px of calm road after it, in turn: cake falls back on the HUD (0.5 s), he sails in on his balloon and says the reason (≤ 2.8 s): 3.3 s of 3.4 s, 🚀 = wheelie until it is spoken.

### 4.5 Party
Two cave friends of this race dance on the hedge at (500, 424) and (630, 432), 60 px tall. Crystal candles go out in five small fireworks. **The friends retell this race** through new top entries in `MEMORY`, with pictures: "Dev hapşırdı, uçtuk!", "Rakun pastamızı kaptı!", "Mağarada dans ettik!", one per topping ("Biber çok acıydı!"…); only from friends who were **aboard at that moment** (the flag is set on the riders, like today's `mem`), at most two per party, so banana and magic hat still get told.

## 5. Sound and voice
- Tracks `sinsi` (92 bpm, tiptoe) and `disko` (124 bpm). After the episode the race's own track returns.
- `Snd.echo(fn)`: all `Snd` sounds end in `this.master`, so `echo` puts a temporary gain node there just while `fn` runs (synchronously, back in `finally`); it feeds the real master and three `DelayNode`s (0.38/0.76/1.14 s; 0.45/0.25/0.12), disconnected after 4 s.
- Synth: chitter, raspberry, snore, yawn, sneeze, squeak, tada, crunch. Every spoken beat also has one, so nothing depends on speech. "Işığınla bul!" is also shown: the cone sweeps once through all lanes by itself.
- `VOICE_OF` gets `findik` (quick, high) and `dev` (slow, deep).
- Lines go through the scene's `Narrator`, `ok:` only while the thing is on screen, `drop(2, 1)` at hold start:

| When | Line (speaker) | pri / ttl | `est()` s (1 + 0.055 × letters) |
|---|---|---|---|
| Row A window, races 1-3 | Pastamızı süsleyelim! | 2 / 5 | 2.2 |
| cream picked | Çikolata! / Pembe krema! / Mavi krema! / Muz! / Gökkuşağı! / Çamur mu?! | 1 / 1.5 | 1.2-1.7 |
| the wish | Çilekli / Biberli / Mısırlı / Sakızlı / Çoraplı / Limonlu olsun! (six literals) | 2 / 3 | 1.8 |
| | match / other | Tam istediğim! / Sürpriz! | 2 / 2 | 1.4-1.8 |
| theft | Pastamız! Yakala onu! (friend) | 2 / 3 | 2.2 |
| chase | Eyvah! · Hi hi! (findik) | 1 / 1 | 1.3 |
| caught | the reasons, §3.4 (findik) | 2 / 4 | ≤ 2.8 |
| far giant | Uyuyan dev! | 1 / 2 | 1.6 |
| first eyes | Kim var orada? Kornaya bas! | 2 / 3 | 2.5 |
| lane eyes, first two times | Işığınla bul! | 2 / 3 | 1.7 |
| reveal | one per owner, e.g. "Aa, salyangozmuş!" | 1 / 2 | 1.7-1.9 |
| disco | Dans! · Heykel! · Aferin! | 2 / 1.5 | 1.3-1.4 |
| sneeze | HAPŞUU! (dev) | 2 / 1 | 1.4 |
| hide and seek | Fındık nerede? · Ce-ee! (findik) | 1 / 3 · 0 / 1 | 1.3-1.8 |

  The test compares these numbers with the real `est()`, checks that every line fits its beat, and that Row A's line ends before the first tray for every pickup kind.
- All are literals, so `gen-voice.mjs --missing` lists them. Recordings need the owner's FAL_KEY; until then devices without a Turkish system voice get sounds and pictures. The PR says so, with the exact command.
- `JAR_CAP` is **measured, not guessed**: today a race brings on average 46 stars when nobody steers and 85 to a star hunter (1.5-2.8 jars of 30). The test runs the same two players on the new game; the cap is set so that jars per race stay within ± 15 % of today. Saved stars are scaled once if it changes.

## 6. Limits
Bursts ≤ 40 particles; no filters or shadows. Measured in the headless software renderer: today's drive frame ≈ 17 ms, cave ≈ 17, disco ≈ 21, the entry (both worlds at once, for ≈ 0.7 s) 26-32. Limit: no frame over 1.9× today's drive frame, only the entry over 1.3×. ▲▼📯🚀, stars and friend slots are never covered.

## 7. Build order (one PR; every step is complete and shippable, passes §8 and a look at the screenshots before the next is merged)
1. **Foundation:** `Story`, `ADV_T`, hold/scroll, layouts, rows, `behind` hook, tracks, echo, target-lane taps, hints, module stubs, `safe`. One engineer.
2. **2a: cake + episode A.** `Cake` and `Raccoon` by two engineers in parallel behind a fixed interface (`start, update, draw…, honk, click, stop`).
3. **2b: episode B.** `Cave`, built in parallel, merged after 2a.
4. **2c: episode C**, then memories, README.

All art starts from the prototype code, which draws every picture above except the falling spoon and the laugh exit's bounce. **2a and 2b are hard stop points:** if the next step isn't as good as the one before, the PR ships without it (`bag` then holds only the finished episodes).

**Later, not in this PR** (ideas file): fake guest with scissor arm (drawn already) and fishing rod openings, raccoon family, more cave friends, bubble exit, echo choir, crossed-out wish, false turn signal, reflection eyes. They wait until real play shows that they are needed.

## 8. Checks
`tools/test-cake.js` steps `scene.update` directly under a **fake clock** (`performance.now` and `setTimeout` driven by the stepped time, `Voice` stubbed with its own `est()` and a log of what is said when); a race takes < 0.5 s. In addition one real-time race per episode. For A/B/C × all layouts × passive, active, honk-masher, 🚀-holder, ⬅️-holder: the hold ends within its budget; a child who presses nothing gets no bump before the first help; the road rules of `course.js` hold; all three rows fire; the wish is never in the car's lane; its bubble is open ≥ 3.5 s before the first tray (level 3: 2.0 s, no tray picture visible while it is open, ≥ 2.0 s left afterwards); the wish line is spoken before the row for all pickup kinds; active earns more than passive; start-to-finish within §1.1's length budget; a module that throws ends its set piece within one frame; 🏠 mid-episode leaves clean state; 🏁 appears when it does today; never more than 1900 px of empty road after any hold; the far giant is never on screen between a bubble and the end of its build moment; the tap grid of rule 8. A laptop run without touch checks the key panel. Screenshots of each beat in all four themes, film strips (12 frames) of theft, entry, tiptoe and tasting, and a sheet of all cakes are looked at before the PR.
