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

### Q: The spread

Decided by Clug on 2026-12-28, in place of the card that bounced (Star, Moon, Sun).

Five cards, always in the same order. A tap places the first. Holding Q goes through them, a new one every 0.4 s, and letting go places the one that is up at the cursor. Held for longer it stays on the fifth. She can walk while holding, but not attack or use anything else. A stun puts the card away and costs no cooldown.

| | Card | For | When it lands | While standing on it |
| --- | --- | --- | --- | --- |
| 1 | The Chariot | allies | shield | more shield |
| 2 | The Tower | enemies | damage | damage |
| 3 | The Star | allies | heal | heal |
| 4 | The Hanged Man | enemies | 50% slow for 1 s | 25% slow |
| 5 | The Sun | allies | nothing extra | 20% more damage, and for 1 s after |

- A card stays for 4 s. It lies where it lands and does not bounce.
- What it does when it lands is only for who is on it then. Who steps on later gets only what comes over time.
- Her own cards help her too. Allies are champions, enemies are minions and monsters as well.
- Only the landing of the Tower and the Hanged Man makes enemies Foretold and Revealed. Standing on a card does not, or the bonus damage would come back again and again.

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

### R: Wheel of Fortune

Decided by Clug on 2026-12-28, in place of Judgement. Nothing of Judgement is left, and the game no longer remembers how much damage champions took.

- Q is ready at once, and for 8 s it needs no holding and no wind up. Each press places the next card, in the same order, starting with the Chariot.
- 0.3 s between two cards. It ends after the fifth card or when the time is up, and then Q starts its cooldown. If she placed none, Q stays ready.
- A higher rank only makes its cooldown shorter.

## The look

Picked by Clug on 2026-12-23. The front and side pictures are in `people/Clug/art/tarot/` (kept off GitHub).

- A grown woman, human, a fortune teller. She floats a little above the street, and is no taller than the others with that counted in.
- Big dark curls with one silver streak, a thin gold headband.
- Gold face paint: a sun on the forehead, a star under one eye, a moon under the other, a line down the lower lip.
- White off the shoulder blouse with puffed sleeves, short purple vest with gold trim, purple sash with gold coins, white skirt to halfway down the shins with a gold hem, purple lining and a straight slit, gold anklets, bare feet.
- Tarot cards float around her. They are not part of the model.

## The card pictures

All 22 cards of the Major Arcana, from the classic Rider-Waite-Smith deck, are in `people/Clug/art/tarot/cards/` on Clug's computer (kept off GitHub). They are 320 x 533 pixels, with the frame, number and title still on. They are named by number and card, `00-fool.png` to `21-world.png`. Strength is 08 and Justice is 11. The game used seven of them until 2026-12-24, and uses four again since 2026-12-28: Chariot, Tower, Hanged Man and Wheel of Fortune, zoomed in past their own frame, until there is new art for them.

The back of every card is `back.png` in the same folder, picked by Clug: thin gold lines on purple (`#4b2a7a`), an eye in a circle, a sun above and a moon below. Clug made it. The corners are round and see through (`back-original.png` still has the white ones). It was near black until 2026-12-24 (`back-black.png`), and is purple so it looks different from the new fronts, which will be gold on near black.

The seven fronts her kit uses are Clug's own from Midjourney since 2026-12-24: gold on near black, each with one color. The pictures have no border and no name. `node people/Clug/tarot/cards.js` adds the border of the card back and a footer with the name, and makes the big ones (`finished/`) and the game's (`public/assets/fx/tarot-*.jpg`). For new art, keep the file name and run it again. The old fronts are in `old-deck/`.

How they look in the game, picked by Clug on 2026-12-23. Sizes and speeds are sliders in Effects, Tarot: cards.

- The back is on every card, and on her basic attack.
- Q: the card that is up stands over her while she holds it, and everybody sees it. On the street each card glows in the color of what it does: blue shield, red damage, green heal, purple slow, gold more damage. The line beside it shrinks as its time runs out, and everybody it works on has a ring in its color.
- W: whoever is the Fool is a big Fool card for as long as it lasts.
- E: two Lovers cards stand upright and turn round.
- R: the cards she still has circle her, and the next one stands over her.
- Passive: a small High Priestess over whoever is Foretold, gone once the bonus is used. A pair of see-through eyes over whoever is Revealed (`public/fx/revealed.js`), only while the other team would not see them without it.

| Card | Where | File |
| --- | --- | --- |
| The High Priestess | Passive | `02-high-priestess.png` |
| The Chariot, The Tower, The Star, The Hanged Man, The Sun | Q | `07-chariot.png`, `16-tower.png`, `17-star.png`, `12-hanged-man.png`, `19-sun.png` |
| The Fool | W | `00-fool.png` |
| The Lovers | E | `06-lovers.png` |
| Wheel of Fortune | R | `10-wheel-of-fortune.png` |
| The Moon, Judgement | not used now | `18-moon.png`, `20-judgement.png` |

## Details as built

- Passive: enemy champions only. The landing of the Tower and the Hanged Man does it.
- W: for the champion of her team under the mouse. With nobody under it, whoever of her team is closest to the cursor within 100 units of their body, her too. With nobody there she gets it. The card follows an ally and always lands. On herself it takes the same 0.25 s. A recall, teleport, wind up, dash or basic attack that is under way goes on, and what is pressed meanwhile happens right after. An ally out of range: nothing happens and it stays ready. Burns they already have go on.
- E: both cards are thrown and fly at 1600, so a near one lands sooner. The first card waits 4 s, then half the cooldown is given back. The line snaps 0.5 s after both have landed. Minions are hurt, only champions count.

## Still open

- Name, personality and sounds.
- Tuning all numbers, her moves (she only has an idle) and her real effects.
- How strong the five cards are: all numbers of Q are first guesses.
- New art for the Chariot, Tower, Hanged Man and Wheel of Fortune.
