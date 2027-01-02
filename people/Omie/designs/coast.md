# The coast: a painted look for the map

A first try, made 2027-01-02 from two pictures Omie picked: a sunny seaside road with a sea wall, and an old concrete dam with teal water in it. Code: `public/coast.js`, test: `npm test coast`.

## Layout first, art second

The map is only shapes (`maps.js`, or drawn in `/editor`): ground, lanes, walls, camps. The art is worked out from them every time the map loads, so a wall that moves gets painted again by itself.

- `art: 'coast'` in a drawn map turns the look on. In the editor: Map, Look.
- A `zone` shape says what a place is made of: `dam`, `road` or `rocks`. Everything without one is rocks. The rules never read zones. In the editor: the kind Zone, then Made of.
- The map `coast` is the train map plus two zones, so both always have the same walls.

## Rules for walls

1. The ground is flat everywhere you can walk. The water in the dam is only painted.
2. Walls between streets are low, up to about 105 units, lower than a champion. Nothing has to fade for you.
3. Tall things only stand where no street is behind them. `roof()` works that out for every place, so the town is only behind the dam.
4. A wall is solid from its foot to its top and never wider above than below. No rails or poles as walls. The orange rail is up on the dam, where nobody walks.
5. What you see ends exactly where the wall ends.

| Where | Wall |
| --- | --- |
| Thin, anywhere | concrete barrier, like beside a highway |
| Rocks | a ridge of boulders |
| Dam | a low concrete block |
| Road and base | a low sea wall with earth, bushes and rocks |
| Edge of the map | sea wall, tetrapods and sea on one side, the curved dam and the town on the other |

## The paint

The ground is one picture, painted in strokes with the 2D canvas when the map loads. A second picture of brush strokes (`Coast.brush`) moves it around a little, a different way for each stroke, so the edges look painted also up close. The same strokes cover the walls.

Colors: `ZONES` and `T` at the top of `coast.js`.

## Not done

- Champions, camps and minions keep the look they had.
- The tower shapes are stand-ins (harbor lights).
- Speed on a real graphics card is not measured. It has more than twice the triangles of the city (about 180,000), and one 4096 pixel picture.
