# Making effects

Three ways to change an effect, from quick to deep. Most of the time the first two are enough.

1. **Sliders.** On the effects page (`/?effects`, or Workshop, Effects), under Layers of the effect. Pick a part, like Q flies or Q hits. Each layer can be turned off, or get another size, width, length, strength and speed. Everything does the whole effect at once. It stays in your browser. Press Copy and send it, and Claude puts it in `public/fx/tune.json`, which is what everyone gets.
2. **Your own picture.** Open a layer with Change, then Use my picture. Any painting in white on black works: black becomes see-through, the empty border is cut off, and the darker edge and the bright middle are made from it. It is only in your browser, so send the picture file too when you want to keep it. It then replaces the one in `public/fx/tex`.
3. **The editor.** For timing, movement, the number of sparks, colours and new layers. Effekseer is free (MIT licence, version 1.80.8, https://github.com/effekseer/Effekseer/releases).

## The pipeline for a new effect (since 2026-12-20)

Real 3D, one thing per step, the way effects artists work: 1. timing measured from a clip, 2. 3D shapes (made by a script, judged in gray), 3. black and white textures sliding over them, 4. extra layers (glow, sparks, crumbs, smoke), 5. colour, 6. light on the world. Claude makes shapes, textures and the wiring. Omie tunes the feel live in the Effekseer editor. The first one is Eon's Q in `people/Omie/fx/q/`, see its README. Flat painted pictures were tried first and looked like a png sliding across the screen.

## The old pipeline, from paintings

One step at a time. Omie says yes before the next one starts.

1. **Style.** Omie finds a look in Midjourney, one projectile or shape on a plain background.
2. **The sheet.** Omie gives that picture to ChatGPT and asks for an effect sheet: the same magic in five stages in a row (release, flight, impact, burst, fade), side view, flying right, no characters, plain dark gray background. Every stage mixes a soft glow, one clear sharp shape and many tiny details.
3. **The same five, large.** In the same chat: each stage as its own large picture on pure black, nothing cut off. They go in `people/Omie/designs/<champion>/<ability>/`.
4. **Cutting.** Claude takes the parts out of them (blade, shards, flash, cloud, star) with `node tools/fx-cut.js`. What to cut from where is in `tools/fx-cut.json`. Colours stay as painted.
5. **Building.** Claude puts the parts together and makes them move in Effekseer.
6. **Judging.** Omie tries it on the effects page. Sliders or words, until it fits. A clip with the right movement helps (Midjourney can animate a picture), because pictures say nothing about timing.

The first one made this way is Eon's Q, Night sky: `eon_sky_release`, `eon_sky_shot`, `eon_sky_hit`. Effects that start with `eon_sky_` look the same for both teams (`SAME` in `tools/fx.js`).

## Painting pictures with Midjourney

What an effect needs is single brush strokes, not whole scenes. One shape, in the middle, white on pure black, no colour. The game adds the colour, so the same picture also works in coral for the other team.

End every prompt with: `single isolated shape, centered, white and grey gouache on pure black background, visible dry brush strokes, painterly, crisp edges, no color, no text --style raw --no background, smoke, frame`

| For | Picture | Start of the prompt | Shape |
| --- | --- | --- | --- |
| Q flies, Arrow | `lance` | an arrowhead shaped streak of light pointing straight up, sharp tip, two swept back barbs, brush strokes thinning out into a tail at the bottom | `--ar 1:2` |
| Q hits, Slash | `slash` | a thin sharp four pointed star burst, long uneven spikes painted with quick strokes | `--ar 1:1` |
| Q hits, Burst | `burst` | an explosion of thin brush strokes flying out from the center, empty middle | `--ar 1:1` |
| Any Ring | `ring` | a hand painted ring, one quick circular brush stroke with a dry tail, seen from the front | `--ar 1:1` |
| E leaves, Mist | `cloud` | a small swirling puff of mist, soft curled strokes | `--ar 1:1` |
| Dust twinkles | `flare` | a tiny four pointed sparkle with a bright center | `--ar 1:1` |

Make the arrow first. Once one looks right, use it as the style reference (`--sref` with its link) for all the others, so they look painted by the same hand. Check that the tip points up.

## The editor loop

1. Start the game with `npm start` and open http://localhost:8787/?effects.
2. In Effekseer, open `public/fx/eon_q_hit.efkefc` (File, Open).
3. Change something and save with Ctrl+S.
4. Run `npm run fx`. It splits every effect into its layers, makes the other team's colours and puts it all in `public/fx/layers.pack`, the only file the game reads.
5. Click back into the game. The new version is already loaded.

A layer is a node right under Root. Keep nodes that belong together (edge, body, light) under one empty node, so they get one set of sliders. Give every layer its own name.

`tools/fx-make.py` is the recipe the first version came from. Running it overwrites what was saved in the editor.

## Eon's Q

| File | What it is |
| --- | --- |
| `eon_q_release` | At the bow when the shot leaves |
| `eon_q_shot`, `eon_q_shot2` | The arrow and its trail, in the looks Light and Solid blue. It flies by itself in the game, so in the editor it stands still |
| `eon_q_hit` | Where it lands |
| `eon_e_left`, `eon_e_arrive` | E: the sparkles where he was, and the small ring where he lands |

Each layer has a name in the node tree, like Flare, Stardust or Streaks forward. Click one, and its settings are on the right.

Good things to try first:

- **Life** (Basic settings): how long a layer lasts, in frames of 1/60 second. Shorter is snappier.
- **Spawn count**: how many streaks, twinkles or specks of dust.
- **Scale**: how big it starts and ends.
- **Position, easing**: where the streaks end up. Further in the same time is faster.
- **Color All** (Render settings).
- **Texture**: the pictures in `public/fx/tex`. Paint over them or add your own, white on transparent, so the colour can be set in the editor.

## Rules of the world

- +Z is the way the shot flies. Y is up.
- 1 in the editor is 40 in the game. Eon is about 3.5 tall.
- Every effect has one clear shape with a thin edge in a darker shade of its own colour, not black (Blend: Blend), so it reads against the street. Around it, a little soft light and dust (Blend: Add), never so much that it hides the shape.
- Shapes are even, with one side only a few hundredths longer. Nothing may look bent.
- A shot keeps one height all the way. From the game camera, rising or falling looks like a curve.
- The bright part comes first and is over in about 12 frames. After it only small things stay: stardust, twinkles, mist, gone in under a second.
- If the middle turns into one white blob, lower the alpha of the glows before anything else.
- Keep pictures small (256 pixels or less) and in `public/fx/tex`.

## Adding a new one

Save it in `public/fx`, run `npm run fx`, then add its name to `EFFECTS` at the top of `public/world.js`: `show` for when an ability goes off, `left` for where a blink started, `hit` for where it lands, `shot` for what flies.
