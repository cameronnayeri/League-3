# Making effects

Effects are made in Effekseer, a free editor (MIT licence, version 1.80.8, https://github.com/effekseer/Effekseer/releases). The file the editor saves is the file the game plays. Nothing is exported.

## The loop

1. Start the game with `npm start` and open http://localhost:8787.
2. In Effekseer, open `public/fx/eon_q_hit.efkefc` (File, Open).
3. Change something and save with Ctrl+S.
4. Click back into the game. The new version is already loaded. Use the ability.
5. When you are happy, run `npm run fx`. It makes the red copy for the other team.

Always edit the blue file. The `_red` files are replaced every time.

## Eon's Q

| File | What it is |
| --- | --- |
| `eon_q_release` | At the bow when the shot leaves |
| `eon_q_shot` | The spear and its trail. It flies by itself in the game, so in the editor it stands still |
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
