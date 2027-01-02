# Eon (the Ezreal slot)

An original champion that takes over the Ezreal test stand-in.

## Pictures

- `eon/look.png`: the Midjourney picture that set the look.
- `eon/front.png`: the front view that went into Rodin.
- `eon/model.png`: the finished model from four sides. Send this one to anyone matching the style.

The prompt is in `style.md`.

## Who he is

- **Idea:** one summer night a star fell near his town. He found its power in the crater.
- **Him:** about 16, quietly confident. Half smiles, lets the shot speak.
- **Hair:** white blond, soft and swept over one eye, with one stray strand. Never spiky.
- **Scarf:** cool silver, two long torn ends. Never blue enough to read as the blue team.
- **Outfit:** short dark leather jacket with rolled sleeves, fingerless gloves, belt with one pouch, tall boots. Since 2027-01-02 the jacket is night blue, the trousers slate, boots and gloves brown leather, so he reads at game size (`tools/recolor_eon.py`).
- **The bow:** he carries nothing. Normal shots are quick flicks of light from his fingers. For the ultimate a bow of starlight forms as he draws.

## Kit (decided 2027-01-02)

Omie: he stays close to Ezreal, who is the bar for how he plays and feels. Q, W, E and R keep their rules. The passive is his own and rewards weaving.

- **Passive, Star power:** landing Q, W or R loads a star on his bow for 5 s. His next basic attack fires it: 20 + 4 a level + 50% of his attack damage on top, in the same hit, never crits. A miss loads nothing. Only one star at a time.
- Q alone from far away still works, for about a seventh to a third of the damage of weaving.

**How it looks** (`public/fx/eon-cel.js`): everything is the pale blue of his approved Q bolt. Gold is only ever the loaded star: on the bow, in the air, where it hits. W is a falling rock of light that breaks in three pieces round whoever it marks, E is a spear of light, R opens a huge bow beside him and then flies as wide as it hits.

**Numbers**, in the real rules, on somebody standing still 400 away with a marksman's armor, half health, usual marksman build. Damage a second over 12 s:

| Level | 1 | 3 | 6 | 11 | 18 |
| --- | --- | --- | --- | --- | --- |
| Before (attack speed stacks) | 58 | 83 | 148 | 297 | 679 |
| Now, weaving | 64 | 90 | 159 | 310 | 681 |
| Snorkel | 68 | 92 | 167 | 298 | 751 |
| Gimbal | 66 | 86 | 145 | 260 | 737 |
| Rook | 39 | 49 | 98 | 170 | 550 |

His first 3 s are up to 25% stronger than before, because the star is there after one hit and not after five. Advanced bots, 60 duels each at level 2, 6, 11, 16: against Gimbal 43 73 65 42% won (before 17 53 58 17), against Rook 100 78 47 35%, against Snorkel 23 0 0 8%: she beats everybody and needs her own pass. The scripts play everybody by simple rules, so Rook is probably played badly.

## Older ideas, parked

From before the decision above, none of it is built:

- **Q:** the cooldown resets fully when it hits.
- **W:** the next ability gets more range, E included. Long cooldown.
- **E:** a blink with a short channel, like Flash. No damage bolt. Can be used during any other ability, which carries on from the new spot.
- **R:** reaches across the map only when W has empowered it.
