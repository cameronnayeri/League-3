# How a character gets made

What worked for Eon. Every later champion follows the same steps.

## The look to match

Use `designs/eon/model.png` for proportions and level of detail, not for colours.

- About 4.3 heads tall: big head, short legs. 190 units tall in the game.
- 800 to 1000 triangles with everything on. Eon is 924.
- One 256 pixel picture, flat colours, no painted light.
- Hair in a few big chunks, simple mitten hands.
- Clear light and dark areas. Eon's dark outfit blends together at game size, so do better than him there.

## The steps

1. **Picture.** Midjourney, with the style prompt in `designs/style.md`. Only the middle part changes for each character. First find the look, then make a front view with the same character as Omni reference: A-pose, arms away from the body, feet pointing straight forward, nothing hanging loose. Leave off capes, long scarf ends and weapons, since they are added later so they can move.
2. **Model.** Rodin (hyper3d.ai) with the front picture. Clean Topology, Tri, the lowest face count, Baked Normal off, Clean, Faithful, Symmetric, Detailed off, Soft off, De-light on, Face Restore off. Download as GLB.
3. **Rig and run.** Turn it into an FBX without a skeleton (Claude does this in Blender), upload it to Mixamo and place the markers. Download an idle and a run as FBX Binary, With Skin, 30 frames, no keyframe reduction. Tick In Place for the run.
4. **Tune file.** `tools/blender/tune/<name>.json` fixes shape and posture, adds cloth and a weapon, and holds the character's own moves as key poses. The guide is at the top of `tools/blender/moves.py`. Recorded clips are fine for running. Anything that has to feel snappy or belong to one character is made here.
5. **Prep.** Fits it to the game and saves `public/assets/<name>.glb`:

       npm run prep -- people/Omie/art/eon/idle.fbx --name eon --clips people/Omie/art/eon/run.fbx --texture people/Omie/art/eon/shaded.png --tex 256

6. **Judge it in the game.** Restart the server, open the champions page (Workshop, Champions), pick the champion and play each move slowly. Then change the tune file and run prep again.

## What is in a tune file

- `shape`: leg length, boot size, head size, and how far to turn the feet inward.
- `fix`: straightens recorded clips, for example a hunched run.
- `scarf` and `bow`: extra pieces with their own bones. Scarves swing by themselves in the game.
- `moves`: key poses. `events`: the second in a move when the shot leaves or the blink happens.

- `looks`, `parts`, `rigid`, `eyes`: for one piece models such as Beebo, built with `--look <name>`. `paint` in a look is shading for each part. See `designs/beebo.md` and the top of `tools/blender/parts.py`.
- `gear` in a look: things the character carries, on their own bones (bat, satchel, strap). See the top of `tools/blender/gear.py`.

## What stays off GitHub

Raw downloads stay in `art/` on Omie's computer. Mixamo's licence allows its clips inside a game, but not handing out the files themselves, and this repo is public. Other people's art stays in `refs/`.

## Files

- `tools/prep.js` finds Blender and runs `tools/blender/prep.py`, which uses `moves.py` and the tune file.
- `public/assets/` holds the finished models, each with a .json of its numbers. The server lists them by itself.
- `public/gfx.js` draws everything with three.js. `public/models.js` and `public/anims.js` are only for the minion and the trees, rocks and bushes.
