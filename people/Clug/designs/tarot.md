# The tarot champion

She can be played on the `Clug` branch with all her abilities. "Tarot" is only a working name. Her rules, numbers and cards are in `public/tarot.js`, how she looks in `public/fx/tarot.js`, the tests are `test/tarot.js` and `test/tarot-online.js`. All numbers are first guesses and are sliders under Tarot in Numbers.

Somewhere between a support and a mage. Tarot cards do good things for allies, and the reverse of the card happens to enemies. Works in a 1v1, is at its best in bigger fights.

## The kit

Decided by Clug on 2026-12-23.

### Passive: The High Priestess

- Any ability that hits an enemy does two separate things to them. Foretold (4 s): they carry one damage bonus. Revealed (4 s): the whole team sees them, unless they are invisible, like Ike while he charges his Q. Each has its own slider.
- A basic attack from this champion, or any damage from an ally, uses the bonus up. The vision runs on.
- Another ability hit sets both back to 4 s and puts the bonus back. Never more than one bonus on an enemy at a time.
- No cooldown.

Example: Q hits, basic attack (bonus used, still seen), E hits (both are back), basic attack (bonus used, still seen for what is left of the 4 s).

### Q: Star, Moon, Sun

One card, thrown to the cursor. It lands, bounces on the same way, turns over, lands, bounces, turns over and lands a third time. Each landing is a rectangle on the street in the shape of a card, wide side across the throw.

Every landing does the same two things: it hurts enemies on it, and shields allies on it and her. The Star is the weakest, the Moon is stronger, the Sun is the strongest. Clug dropped the heal, slow, burn and damage bonus on 2026-12-23 for clearer gameplay.

Somebody hit more than once by the same throw only gets the rest, up to the strongest landing that hit them: 200 from the Star and a Moon worth 300 is 200 and then 100 more. The same goes for shields.

- Each bounce is a share of the throw (half of it) and has its own slider, but never goes less than its shortest length (170, the depth of a card), so the cards do not overlap after a short throw. Each also has a slider for a fixed length instead.
- The throw flies at 1400, so a near first landing comes sooner. Each bounce takes 0.5 s, whatever its length.
- A card hits everybody whose body touches it, not only who has their middle on it.
- It only hits where it lands and flies over people and walls.
- Enemies see the next landing when the card leaves the ground, not all three at once.

### W: The Fool

- An ally or the champion cannot be hit for 0.5 s, so anything that would have hit them misses.
- They are held still and can do nothing new meanwhile. Nothing they already started is cancelled.
- It is a thrown card that takes 0.25 s, however far away the ally is, and also on herself.
- Works on somebody who is stunned, slowed or charmed, but does not remove it.
- Does nothing to enemies. Nothing happens afterwards.

### E: The Lovers

- Two presses, one card each. Both have the same range around the champion. There is no limit on how far apart the cards are.
- Moving and using other abilities between the presses is fine.
- After the second card the line between them snaps once and catches the enemies on it.
- The stun and the charm last 1.2 s at rank 1 up to 1.6 s at rank 5.
- One enemy caught: stunned. Two or three: charmed, they walk to the middle of the group, slowed by 50% like every charm (slider Charm slows by, under All champions).
- Does nothing for allies.

### R: Judgement

Picked by Clug on 2026-12-23 in place of the Chariot.

- It reaches the whole map and works at once, on the damage champions took in the last 5 s (slider R looks back).
- Enemies take 100 / 175 / 250 (+ 40% of her damage), and 15% of that damage again, as true damage.
- She and her allies heal for 80 / 140 / 200 (+ 30% of her damage), and 30% of the damage they took.
- A stun in the wind up stops it and costs the whole cooldown. Clug wants it that harsh.
- What counts is the damage after armor. Damage a shield took counts too. Damage of Judgement itself never counts.
- Every enemy becomes Foretold and Revealed as soon as she starts to call it, and again when it goes off. It stays on them when she is stopped. A slider for each turns that off.

## The look

Picked by Clug on 2026-12-23. The front and side pictures are in `people/Clug/art/tarot/` (kept off GitHub).

- A grown woman, human, a fortune teller. She floats a little above the street, and is no taller than the others with that counted in.
- Big dark curls with one silver streak, a thin gold headband.
- Gold face paint: a sun on the forehead, a star under one eye, a moon under the other, a line down the lower lip.
- White off the shoulder blouse with puffed sleeves, short purple vest with gold trim, purple sash with gold coins, white skirt to halfway down the shins with a gold hem, purple lining and a straight slit, gold anklets, bare feet.
- Tarot cards float around her. They are not part of the model.

## The card pictures

All 22 cards of the Major Arcana, from the classic Rider-Waite-Smith deck, are in `people/Clug/art/tarot/cards/` on Clug's computer (kept off GitHub). They are 320 x 533 pixels, with the frame, number and title still on. They are named by number and card, `00-fool.png` to `21-world.png`. Strength is 08 and Justice is 11. The game used seven of them until 2026-12-24.

The back of every card is `back.png` in the same folder, picked by Clug: thin gold lines on purple (`#4b2a7a`), an eye in a circle, a sun above and a moon below. Clug made it. The corners are round and see through (`back-original.png` still has the white ones). It was near black until 2026-12-24 (`back-black.png`), and is purple so it looks different from the new fronts, which will be gold on near black.

The seven fronts her kit uses are Clug's own from Midjourney since 2026-12-24: gold on near black, each with one color. The pictures have no border and no name. `node people/Clug/tarot/cards.js` adds the border of the card back and a footer with the name, and makes the big ones (`finished/`) and the game's (`public/assets/fx/tarot-*.jpg`). For new art, keep the file name and run it again. The old fronts are in `old-deck/`.

How they look in the game, picked by Clug on 2026-12-23. Sizes and speeds are sliders in Effects, Tarot: cards.

- The back is on every card, and on her basic attack.
- Q: the card is the Star, then the Moon, then the Sun. It turns over from one to the next, and each landing stays on the street for a moment.
- W: whoever is the Fool is a big Fool card for as long as it lasts.
- E: two Lovers cards stand upright and turn round.
- R: while she calls it, a big Judgement card is over every champion, upside down for her enemies. Enemies see it over themselves too, also when they cannot see her. A stun on her takes the cards away.
- Passive: a small High Priestess over whoever is Foretold, gone once the bonus is used. A pair of see-through eyes over whoever is Revealed (`public/fx/revealed.js`), only while the other team would not see them without it.

| Card | Where | File |
| --- | --- | --- |
| The High Priestess | Passive | `02-high-priestess.png` |
| The Star, The Moon, The Sun | Q | `17-star.png`, `18-moon.png`, `19-sun.png` |
| The Fool | W | `00-fool.png` |
| The Lovers | E | `06-lovers.png` |
| Judgement | R | `20-judgement.png` |

## Details as built

- Passive: enemy champions only. Each landing of Q does it again.
- W: for the champion of her team under the mouse. With nobody under it, whoever of her team is closest to the cursor within 100 units of their body, her too. With nobody there she gets it. The card follows an ally and always lands. On herself it takes the same 0.25 s. A recall, teleport, wind up, dash or basic attack that is under way goes on, and what is pressed meanwhile happens right after. An ally out of range: nothing happens and it stays ready. Burns they already have go on.
- E: both cards are thrown and fly at 1600, so a near one lands sooner. The first card waits 4 s, then half the cooldown is given back. The line snaps 0.5 s after both have landed. Minions are hurt, only champions count.
- R: a 2 s wind up (Clug's pick), damage in that time counts too, then everybody at once. An enemy who is untouchable at that moment is skipped. Champions only. Whoever dies starts over.

## Still open

- Name, personality and sounds.
- Tuning all numbers, her moves (she only has an idle) and her real effects.
- How strong R is: 15 and 30% are first guesses.
