# The city

The map is a Japanese city on a foggy evening. Streets are lanes, alleys are the jungle, buildings are walls, smog is brush. A railway runs down the middle between a new town (left) and an old town (right). One fixed mood for the whole match, calm periwinkle, no loud colours. The lamps and windows are the only bright things.

Try it at `/lab`, Play tab. Everything there is a stand-in that code builds. Finished pieces replace it one at a time.

## What we have to decide from pictures

1. The mood: how dark, how blue, how much fog. Pick a picture, then match it with the Mood sliders.
2. How far the new town and old town differ.
3. What the big three look like: the train, the new town tower, the old town tower.

## Step 1: mood pictures (Midjourney)

Run these wide, pick one favourite each. They are for mood and colour, not for turning into models.

**Style, start of every prompt:**

> extremely low poly 3D game environment, 1998 PlayStation 1 JRPG town, Nintendo DS era graphics, big flat polygon planes, tiny pixelated textures with crisp visible pixels, flat unlit colors, jagged aliased edges, high three-quarter top-down camera like a MOBA game

**Style, end of every prompt:**

> foggy dusk, muted periwinkle and slate blue palette, soft warm window light, quiet, empty --ar 16:9 --raw --s 50 --no neon, cyberpunk, saturated colors, pink sky, rain reflections, smooth shading, realistic lighting, high detail, people, text

**The middle, one at a time:**

- New town: *a wide asphalt street through a quiet modern Japanese neighborhood, two and three story concrete shops with flat roofs, rooftop air conditioners, glowing convenience store windows, vending machines, power poles with sagging wires*
- Old town: *a stone paved street through an old wooden Japanese neighborhood, low houses with dark tiled roofs, paper windows glowing warm, stone lanterns, potted plants, small paper lanterns by the doors*
- Alleys: *narrow crossing back alleys between Japanese houses seen from above, a vending machine lighting a corner, thick low smog filling one alley*
- The railway: *a two track railway crossing a street between a modern neighborhood on the left and an old wooden neighborhood on the right, level crossing posts with red lamps, a short commuter train with flat roofs, a small red torii gate between the tracks*

## Step 2: one object per picture

These get turned into models, so each picture shows one thing, whole, with nothing around it.

> [object], extremely low poly 3D game prop, 1998 PlayStation 1 JRPG, Nintendo DS era graphics, big flat polygon planes, tiny pixelated texture with crisp visible pixels, flat unlit colors, muted palette, three-quarter view from slightly above, single object centered on a plain flat taupe background --ar 1:1 --raw --s 50 --no smooth shading, realistic lighting, high detail, glossy plastic, voxel, text, logo, people, ground, scenery

Then Rodin, the same way as Eon's final model but without rigging, and `npm run prep` (PIPELINE.md).

| First | Object | Put in the brackets | Triangles |
| --- | --- | --- | --- |
| 1 | Vending machine | *a Japanese drink vending machine, pale blue, lit front panel with rows of tiny cans* | 100 |
| 2 | Train car | *one commuter train car, pale grey with a periwinkle stripe, flat walkable roof with two low air conditioner boxes* | 400 |
| 3 | New town tower | *a tall railway signal mast with a round lamp on top, concrete foot* | 400 |
| 4 | Old town tower | *a small three story wooden pagoda, dark tiled roofs, lamp inside* | 500 |
| 5 | Torii | *a red wooden torii gate, weathered* | 120 |
| 6 | Stone lantern | *a Japanese stone lantern* | 120 |
| 7 | Power pole | *a Japanese concrete power pole with crossbars and a transformer can* | 150 |
| 8 | Street lamp | *a thin modern street lamp* | 60 |
| 9 | Kei truck | *a tiny white Japanese kei truck* | 400 |
| 10 | Crossing post | *a Japanese railway crossing post, black and yellow stripes, two round red lamps* | 150 |
| Later | Small things | potted plants, crates, bins, bicycle, air conditioner box, scooter, paper lantern, cat | 40 to 250 |

Buildings stay made by code, because every lot has a different shape. What they need is pictures to wear: flat front views of one storey (shopfront, window row, wooden front with paper windows, roof tiles), square, seen straight on. We do these after the mood is picked.

No real brands or shop names on anything. Signs say plain words like ramen, tea or books.

## The train

Two tracks, one past each side of the pit, trains running opposite ways at the same time, so both teams get the same deal. You can run to one, hop on the roof, walk along it, fight from it and hop off. At the edge of the map you are put down. Standing on the track gets you thrown aside.

It only works in the lab so far. For the real game, still to decide: does it hurt or only push, do minions stop for it, can anything stop it, how often it comes, and can you ride through the middle of a pit fight.
