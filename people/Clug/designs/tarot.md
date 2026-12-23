# The tarot champion

An idea for a new champion, not built yet. The kit and the look are picked, the name and all numbers are open. "Tarot" is only a working name.

Somewhere between a support and a mage. Tarot cards do good things for allies, and the reverse of the card happens to enemies. Works in a 1v1, is at its best in bigger fights.

## The kit

Decided by Clug on 2026-12-23.

### Passive: The High Priestess

- Any ability that hits an enemy makes them Foretold: the whole team sees them for 4 s, and they carry one damage bonus.
- A basic attack from this champion, or any damage from an ally, uses the bonus up. The vision runs on.
- Another ability hit sets the vision back to 4 s and puts the bonus back. Never more than one bonus on an enemy at a time.
- No cooldown.

Example: Q hits, basic attack (bonus used, still seen), E hits (both are back), basic attack (bonus used, still seen for what is left of the 4 s).

### Q: Star, Moon, Sun

Three cards in a line going away from the champion. They flip one after another, nearest first, and get stronger in that order.

| Card | How often it hits | Allies and self | Enemies |
| --- | --- | --- | --- |
| Star | Easy | Small shield | Light damage |
| Moon | Hard | Heal | Medium damage and a slow |
| Sun | Rare | Radiant: more damage for 4 s | Heavy damage and a burn |

- Easy to see coming. An enemy who pays attention is hit by one card at most.
- The cards are so far apart, and flip so fast, that nobody can walk into all three. Only the ultimate makes that happen.
- Moon is the only heal in the whole kit.

### W: The Fool

- An ally or the champion cannot be targeted for 0.25 to 0.3 s, so anything that would have hit them misses.
- They can still move, attack and cast, and nothing they are doing is cancelled.
- Works on somebody who is stunned, slowed or charmed, but does not remove it.
- Does nothing to enemies. Nothing happens afterwards.

### E: The Lovers

- Two presses, one card each. Both have the same range around the champion. There is no limit on how far apart the cards are.
- Moving and using other abilities between the presses is fine.
- After the second card the line between them snaps once and catches the enemies on it.
- One enemy caught: stunned. Two or three: charmed, they walk to the middle of the group.
- Does nothing for allies.

### R: The Chariot

- A chariot charges out of the card in a straight line and pushes enemies along in front of it.
- Lined up with Q, it pushes them through all three cards.
- It leaves a wake on the street. Allies and the champion move and attack faster on it.

## The look

Picked by Clug on 2026-12-23. The front and side pictures are in `people/Clug/art/tarot/` (kept off GitHub).

- A grown woman, human, a fortune teller. She floats a little above the street, and is no taller than the others with that counted in.
- Big dark curls with one silver streak, a thin gold headband.
- Gold face paint: a sun on the forehead, a star under one eye, a moon under the other, a line down the lower lip.
- White off the shoulder blouse with puffed sleeves, short purple vest with gold trim, purple sash with gold coins, white skirt to halfway down the shins with a gold hem, purple lining and a straight slit, gold anklets, bare feet.
- Tarot cards float around her. They are not part of the model.

## The card pictures

All 22 cards of the Major Arcana, from the classic Rider-Waite-Smith deck, are in `people/Clug/art/tarot/cards/` on Clug's computer (kept off GitHub). They are 320 x 533 pixels, with the frame, number and title still on. They are named by number and card, `00-fool.png` to `21-world.png`. Strength is 08 and Justice is 11. They are for her visuals later, and nothing in the game uses them yet.

The ones her kit uses:

| Card | Where | File |
| --- | --- | --- |
| The High Priestess | Passive | `02-high-priestess.png` |
| The Star, The Moon, The Sun | Q | `17-star.png`, `18-moon.png`, `19-sun.png` |
| The Fool | W | `00-fool.png` |
| The Lovers | E | `06-lovers.png` |
| The Chariot | R | `07-chariot.png` |

## Suggested, not decided

- Passive: the burn from Sun does not make an enemy Foretold again.
- W: comes at once with no wind up, takes the ally nearest the cursor. Burns keep ticking through it. A flash and a bell when it dodges something. About 12 s cooldown.
- E: the first card waits 4 s, then fades and gives part of the cooldown back. The line snaps 0.5 s after the second card. Only champions count.
- R: flips each Q card as it rolls over it. The push is as long as the row of cards. Enemies can sidestep it, or dash out. The wake lasts 4 s.

## Still open

- Name, personality and sounds.
- All numbers.
