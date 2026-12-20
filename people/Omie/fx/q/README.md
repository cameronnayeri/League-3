# Eon's Q, in 3D, to tune in Effekseer

`eon_q.efkefc` is the Q flying, made of real 3D shapes. It is only a starting point: Omie tunes it in the editor until it feels right, then Claude puts it in the game.

## Opening it

1. Start `Tools/Effekseer-1.80.8/editor/Effekseer1.80.8Win/Tool/Effekseer.exe` in your home folder.
2. File, Open, and pick `people/Omie/fx/q/eon_q.efkefc`. It plays in a loop.
3. Save with Ctrl+S. Keep it in this folder, the shapes and textures are found from here.

The gray post is as tall as Eon, only to judge size. It does not go into the game. The shot flies at its real speed in the editor (Behavior window, movement), in the game the game moves it.

## The layers (left side, click one to see its settings on the right)

| Layer | What it is | Good things to try |
| --- | --- | --- |
| **Core** | The bright inside, a solid teardrop | Its colour and see-through, how fast the texture slides |
| **Shell** | A bigger teardrop around it. Its streaky texture makes the strands | Spin speed, texture slide speed sideways (twists) and backwards (flows) |
| **Ribbons** | Three bands wrapped around the shot | Turn it off with the eye and see if it is better without |
| **Glow** | The soft light at the head | Size and strength |
| **Crumbs** | Little sparks left behind | How many, how long they stay |

On **Q** itself is the birth: it grows from small to full size in its first 5 frames.

## Where the settings are

- **Spin**: Rotation, the speed around Z.
- **Getting thinner at the end**: Scale, the end values of X and Y.
- **Fading in and out**: in the basic render settings, fade in and fade out, in frames (60 frames is 1 second, the shot lives 36).
- **Texture sliding**: in the basic render settings, UV set to scroll: size is how many times it repeats, speed is how fast it moves (X around, Y along).
- **Texture**: the colour texture in the basic render settings. All of them are in `tex/`.
- **Colour and see-through**: the render settings at the bottom, the fixed colour. A is how much it shows.

Names in the editor may be a little different from these.

## When the editor is not enough

Tell Claude: a new shape, a new texture, another layer. The shapes are made by `make.py`. Running `python make.py --fresh` writes the starting file again and throws away what was tuned, so do not.

The textures are from Effekseer's sample effects, CC-0, see `tex/CREDIT.txt`.
