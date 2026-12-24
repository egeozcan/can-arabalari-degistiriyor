# Çılgın Orkestra

> At the party every funny memory from the road becomes an instrument, and whoever the child taps sings the next note of a real song.

**Status:** implemented (second to pass). The code is the truth where it differs from this plan.

## Evaluation history

Two independent reviewers scored every version 0-10 on compatibility, discoverability, fun and UX. A plan passed when both gave at least 9 on all four. The first three plans to pass were built, in that order.

| Round | Reviewer | Compatibility | Discoverability | Fun | UX |
|---|---|---|---|---|---|
| 1 | A | 8.5 | 9 | 9 | 8 |
| 1 | B | 8 | 9 | 8.5 | 8 |
| 2 | A | 9 | 9 | 9.5 | 9 |
| 2 | C | 9 | 9 | 9.5 | 9 |

_Note: the plan below is copied verbatim. File names under `work/` (prototype, pictures, measuring scripts) and the review files were temporary and are not in this repository. Line numbers refer to `game.js` before these features._

---

# Çılgın Orkestra (The Crazy Band)

**Changed since round 1** (all in the prototype; to re-check: serve `work/parti/game/` on port 8011, then `node ses.js`, `olc.js`, `sira.js` in `work/parti/`)
- *Own notes ducked half the time* -> own channel, never below 80 % (band still drops to 40 %).
- *A third of friend taps silent* -> every tap sings, 💬 friends too (note, then memory): 873 of 873 taps.
- *Loudness unheard, 14.6 dB spread* -> levelled by design: 20 voices average within 0.1 dB, worst single note ±4; low voices one octave up; a quiet bell doubles every note.
- *Ring near 🏁, thin; small medals* -> songs cut to two lines of at most 7 notes, left and right of the buttons; yellow ring at least 28 px from every hit area; medals r 28, hung by pitch.
- *Joke lost when muted* -> comic word from the mouth ("MÖÖÖ!", longer note = longer word), hop height = pitch, the singer's face flies to the string.
- *Everything at once* -> order: tell, pour, (borrow), play, finale. Late stars (popped balloons) pour after the bow.
- *Host gag rarer* -> old rule kept, singing on top: 64-76 of 216 taps, today 63-68.
- *First laugh late for a calm child* (1 tap / 1.5 s) -> falling-over joke at the third note, first bow 23-27 s after the band starts (was 33).
- *Instruments small* -> shown at ×2.5 over the head for a second, then ×1.5 in hand.
- *Later parties only watch new things* -> Fındık borrows an instrument, now core.
- *Balloons steal car taps* (17 %) -> 0 of 640 before three notes.

## 1. Pitch
**At the party every funny memory from the road turns into an instrument, and whoever the child touches sings the next note of a real song, so a 4-year-old cannot play a wrong note, "composes" who sings what, and hears their own version played back in a surprise finale.**

**The first 30 seconds** (first party, after tasting the cake):
- **0 s** Gıdık tells: "Muzdan düştüm, çok güldüm!", 🍌 in a bubble, as today.
- **2 s** The bubble pops: a huge banana trumpet shines over her head, drops into her hands, and she plays on the beat.
- **4 s** The child taps Paytak, who still has 💬: "VAAK!", in tune, a high hop. Then he tells his memory and gets a drum. The stars pour into the jar, as today.
- **12 s** 🏁 is out. Six white dots hang on the bunting, the first is a pulsing yellow ring; over the car a 📯 bubble bounces.
- **13 s** Tap the car: PIRT! 💨 flies up and hangs there as a medal. PIRT. The third PIIIIIRT is far too long: the car swells, trembles, tips over.
- **18 s** Duck, cow, duck: it is "İyi ki doğdun". Last dot: all jump, "ŞAHANE!"
- **19 s** The birthday cake leaps off its table, grows a face and dances while the band plays **the child's own version**: pırt, pırt, pıııırt, vak, möö, vak. Each singer hops and shouts its word.
- **24 s** Bow, four stars, a longer song waits. 🏁 has been there since second 12.

Prototype: `work/parti/` (`game/` runs, `orkestra.js` is the module, `patch.py` every hook, `key-moment.png`, `sheet.png`).

## 2. The feature

### 2.1 One rule
**Every tap sings, in tune, with the voice of what you touched.** No wrong taps, no timing test, no new button. Existing effects stay.

| Tap | Today | With the band |
|---|---|---|
| friend with 💬 | tells | sings, then tells, then gets an instrument |
| friend after telling | "Ben Paytak!" | sings; the name line once per party |
| host | gag or hello | sings, same gag rule |
| car, grass, sky, space key | horn | the horn sings |
| cake, balloon, cave friends, sticker show | puff, pop, hop, wiggle | same + bell note |
| Fındık at the table | hop, chitter | same + chitter note |
| letter keys | next 💬 or random hop | next 💬, else a fixed friend per key |

- **From the first cake song on.** During "İyi ki doğdun" (6 s with nothing to do today) taps join at the pitch playing at that moment.
- **Same frame:** hop (higher for higher notes), word, flying face. **Sound:** on the next sixteenth, at most 0.12 s later. *I did not take the suggested eighth (0.23 s): a four-year-old must feel "I did that"; a sixteenth already sits in the groove.*
- **Mashing:** the song advances at most every 0.16 s; faster taps are softer chord notes. Rendered worst case (band, 20 taps/s, fanfare): peak 0.59, no clipping.

### 2.2 The order: tell, pour, play, finale
1. **Tell.** `End.heard(g)` → bubble 2.1 s → `join(g)`: instrument over the head (×2.5, glow, 1.1 s), drop, band starts. Taps sing notes of the running chord ("jam"). No ring, no bubble.
2. **Pour.** Gag, jar, sticker show exactly as today; taps still sing.
3. **Play.** Only when 🏁 is out, no sticker show and no hide and seek: ring, dots, 📯. If friends still wait with 💬, the song waits for them, unless the child taps the car, the host or a friend who has told: then it starts with that tap.
4. **Finale**, bow, next song. The band hums its first line, dots lighting up; a tap interrupts. A friend who never got to tell does so now and joins.

### 2.3 Instruments
Five poses, drawn once each, carrying **the memory's own picture** (`g.ico`): *blow* (banana, pepper trumpet; soap; giant and sock tuba; lemon squeak), *drum* (mud, ramp, gum), *shake* (corn, magic hat, raccoon), *ukulele* (balloon, ❤️), *bells* (paint, strawberry, cave). The memory picks the sound, the order of joining the rhythm (`SLOT`), so any four fit. Another race is another orchestra.

### 2.4 Music and voices
Track `bando` (128 BPM, bass, soft drums, no melody). **The bass follows the child:** each note carries its chord, so any tempo sounds right. Songs, public domain, two lines, 11-14 notes: İyi ki doğdun, Daha dün annemizin, Tembel çocuk, Çiftlik, on snow Jingle Bells. **The very first song is one line, 6 notes.**

Voices: five animals, 13 horns, chitter, bell. Checked offline through a filter for a tablet speaker (nothing below 350 Hz): right pitch in 100 of 100 cases; −18 dB each, 4-7 dB under the recorded speech, 12 dB over the instruments.

### 2.5 The string of songs
Line one hangs at x 142-448, line two at x 818-1104, from the existing bunting; higher notes hang up to 24 px higher, so the melody is a visible line. Dots r 11 = notes to come. Medal r 28, white rim, party colour, face; the car shows **its horn**: 🐄 💨 🦁 🐱 🚂…

### 2.6 Small surprises inside a song
- **Same singer three times in a row:** swells, sings for 1.2 s, topples, pops back up (at most every 8 s; works for friends, car and host).
- **End of line one:** everybody bows, two claps.
- **Last note:** at once all jump, the car's hat flies, "ŞAHANE!"; the finale follows 0.8 s later if the stage is free, else medals ripple until it is.

### 2.7 Finales (4.4-4.8 s)
The band replays the child's cast. **A tap helps:** it sings and pushes the joke.
1. **Pasta** (always first): the cake dances behind the friends. Tap: jumps higher.
2. **Şiş:** friends and car inflate in three puffs, float, PIIIRT!, zigzag home. Tap a friend: it lets out air and spins.
3. **Ev:** the host's house takes off like a rocket. Tap: more flames.
4. **Dev** (once met): the giant laughs, everybody is thrown up on each "ha". Tap: higher.

Then `bow()`: chord, "BRAVO!", one star per friend (first two finales only, so nobody farms). 🏁 and garage work throughout. No repeat before all were seen.

### 2.8 The borrowed instrument (new thing to *do*)
Parties of even races from the second, if Fındık is known (hide and seek has odd races from the seventh, so they never meet). Before the first song he pops up behind a friend, snatches the instrument, leaps onto the car roof or under the cake table and plays there, glowing, ♪ rising. The owner has empty hands and a "?" bubble with the instrument; all friends look towards him.
- **Tap him** (radius 85): "Yakalandım!" (recorded), it flies back, he stays at the party, the song starts.
- **Not found after 7 s:** he brings it back himself: "Hi hi!" (recorded). Other taps keep singing.

### 2.9 If the child does nothing
Measured, 45 stars: band 21 s after arrival, 🏁 at 31.2 s (**exactly as today**), the others tell and join by themselves, song at 43 s, the car plays it alone from 46 s with friends joining in, finale 49, bow 53, "Harika bir parti oldu!…" 54, "Bayrağa bas…" 67. A tap at any point takes over from the same note. This show runs once per party.

### 2.10 Sessions 2-5+
- **Every party:** other memories, so other instruments; another song; another finale.
- **Even races:** catch Fındık. **Odd from 7:** hide and seek, as today.
- **A new horn is a new voice and a new medal:** the best reason to visit the garage, without touching its code.
- **5+ year-olds** cast on purpose: only ducks, or cow and duck in turns, then listen.

## 3. How it is found
1. **By accident, in one tap:** a tap that hits nothing is already the horn; now it sings.
2. **It is shown:** the first friend always gets its instrument by itself, large.
3. **It is asked for:** 📯 bubble over the car for three notes; if they all came from the car, it hops over a friend with that friend's face. The ring pulses.
4. **It is demonstrated:** the hum, and the car playing alone if ignored.
5. **No new spoken line needed.** Optional, once: "Kime dokunursan o söyler!"

One deliberate change: "Bayrağa bas, yine yarışalım!" is spoken today the moment 🏁 appears and would call the child away just as the band starts. It moves behind the finale (in hide-and-seek parties it stays where it is). The button itself appears when it always did.

## 4. How it fits
**New module** `Orkestra` + tables, in front of `// ---- Bitiş` (line 7691): 331 lines. **Hooks:** 63 lines, each a one-line edit in `patch.py` (original line numbers):
- `Snd.birthday` (414): notes move to `BDAY`, plus `birthdayAt(t)`. `TRACKS` (461) `bando`; `Music.update` (499, 506): live root, `step`.
- `drawFriend` (2672): one line, `o.hold` arm angles.
- `End`: `enter` 7695, `exit` 7731, `updateJar` 7738, `heard` 7857, `hostTalk` 7907, `popBalloon` 7913, `honkCar` 7920, `update` 7921 (closing conditions 7963-7967, balloon start), `drawCake` 8053, `drawHost` 8070, `draw` 8103, `click` 8233, `key` 8252. Order of hit tests unchanged; only the borrowed-instrument tap comes first while he hides.

It is many small touches in one object, none in `Drive`, `Garage`, `Story`, `Raccoon`, `Cave` or `Cake`; the module only parks `Raccoon.pty` while he borrows. Whoever merges a second party change must read this list.

**Speech:** the band says nothing but the two Fındık lines. Taps on 💬 queue as today.
**Closing lines** (`sira.js`, seven parties: sticker show, hide and seek, borrow; passive and tapping): "Harika bir parti oldu!…" exactly once, always after the finale; "Bayrağa bas…" once, never while the child is still playing (🏁 pulses instead).
**Mute / no audio:** the beat runs on `dt`; words, hops, faces, medals tell the joke. Tested.
**Keyboard:** space = car, letters = friends, Enter = 🏁. Fındık comes back by himself.
**Saved data:** two bags and a counter inside `cade-macera.seen`, which `Macera.load` already cleans. Tested with broken values.
**Errors:** everything runs through `Story.safe(…, Orkestra)`; if it throws, the band goes silent and today's party carries on to 🏁 (tested).
**Merging:** a plan that adds horns adds a row to `SING_HORN` (missing rows fall back to the bell) and `HORN_FACE`.

## 5. Build order
| Step | Lines |
|---|---|
| 1. Songs, voices with level tables, own channel, `bando`, beat clock | 95 |
| 2. Tell and join, five instruments, poses, dance | 90 |
| 3. Touch rule, words, string, ring, bubble, hum, order of stages | 100 |
| 4. Long note, bows, finale runner, replay, Pasta, Şiş | 60 |
| 5. Self-playing show, closing lines | 20 |
| 6. Fındık borrows | 35 |
| **— core ends here: ~400 —** | |
| 7. Ev, Dev | 15 |
| 8. Optional line, polish after listening | 25 |
| 9. README + test group `orkestra` | 120 |

Steps 1-7 exist (the lines are as dense as the rest of the file). Total about 560. If time runs out: drop 7, then 8.

**New checks:** every `MEMORY` key has an instrument, every horn a voice, a face and a level; pitch right and voices within 3 dB (`ses.js`); every tap from the first song on gives a note, also with 💬 and during speech; ring ≥ 24 px from 🏁, garage, full screen; no song before 🏁, sticker show and hide and seek are done; 🏁 time equal to a party without band; closing lines as above; Fındık caught and not caught, never two of him; 90 s of five-finger mashing, keyboard, muted, broken save, throwing `update`; first finale Pasta, no early repeat.

**State:** all 889 existing checks pass on the prototype. (One, "çığlık tam kapınca" in `tekrar`, is flaky under load on the **unchanged** repo too: 3 of 10 runs.) Drawing, same page, frame by frame against the band switched off, software renderer: +12 % with band and medals, finales +4 to +21 %.

## 6. Risks, honestly
- **Nobody has heard it.** Levels, pitch and mixture are now measured and the bell guarantees the tune, but "funny" needs an ear. All levels sit in two tables. Expect half an hour of tuning.
- **Hammering** hides the tune; the replay always plays it in time.
- **The Turkish farm song** may differ from Old MacDonald. It is a data row.
- **Two friends overlap** a little with ×1.5 instruments (120 px apart): readable, but busy with four players.
- **Longer stay.** That is the point; 🏁 is never delayed, and song, finale, closing line give parents a natural end.
- **The fourth song in one sitting** wears thinner; variety is spread over parties.
- **Many hooks in `End`:** the module can be switched off with one flag (`dead`), and then the party is today's.
