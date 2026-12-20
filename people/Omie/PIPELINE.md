# How a character gets made

Every step has a quick first draft made by a tool, then a place where a person takes control. The tools are for the boring parts. The shapes, painting and motion that make it look good are ours.

## The budget

| | Per champion | For comparison |
| --- | --- | --- |
| Triangles | up to 10000 | Our recipe scout is 1666. The witch in refs is 1157, the girl 256. The test figure is 584. |
| Picture | one, 2048 pixels across | The refs use 256. 2048 leaves room for painted folds and trim. |
| Bones | about 20 to 60 | Mixamo gives 65 with fingers. The test figure has 11. |
| Clips | about 8 | idle, run, attack, three abilities, hit, death. |

At the game camera a champion is roughly 100 pixels tall on screen, so most detail should be in the shape and the paint, not in tiny geometry. To feel the numbers, run the same model at several budgets and compare them side by side in the lab:

    npm run prep -- art/thing.glb --name thing1500 --tris 1500
    npm run prep -- art/thing.glb --name thing10000 --tris 10000

Where the triangles go matters more than how many. A plain cut keeps them evenly spread. Prep does this now: the head and hair keep 40 percent of the triangles and the hands 12 (`--share 40,12`), and the dense model's picture is copied onto a new layout where the head gets about 5 times the room (`--face 2.2`). `--even` and `--keep-picture` do it the old way.

## The steps

1. **Design.** Describe the champion. Claude writes a short design brief and a prompt for a front, side and back sheet. Make the sheet in an image tool, then pick and adjust it. Original designs only.
2. **Rough model.** Put the front picture into an image-to-3D tool (see below) and download a .glb. Keep the download in `people/Omie/art/`, which is not committed.
3. **Rig.** Most of these tools can rig a humanoid for you. Otherwise upload it to Mixamo (free) or AccuRIG (free). Download as FBX or glTF, with skin.
4. **Clean up and fit the budget.** `npm run prep -- people/Omie/art/thing.glb --name thing`. This joins the pieces, stands it on the ground facing front, scales it, lowers the triangles, renames the bones to ours and shrinks the picture. The result goes to `public/assets/` and shows up in the lab under Assets.
5. **Take control in Blender.** Fix the outline of the shape, the joints and anything the AI got wrong. Paint over the picture in the hand-painted style. Save, run prep again.
6. **Animate.** Shared clips (run, idle, hit) can come from Mixamo or be made once and reused, since every model has the same bone names. Signature moves are made by hand in Cascadeur (free for small indies) or Blender, then added with `--clips attack.fbx cast.fbx`. Each clip is named after its file.
7. **Check it in the lab.** Assets shows the numbers against the budget, plays each clip, blends between them, and has a game camera view. Play lets you run around as it.

## Image-to-3D tools

Prices as of December 2026, from comparison sites. Check each tool's own page and terms before paying.

| Tool | Good at | Price |
| --- | --- | --- |
| Tripo | Fast, rigs humanoids itself, game-friendly results | Free 200 credits a month, Pro about $20 a month |
| Meshy | All in one: model, texture, rig and preset animations | Free tier (results under CC BY), Pro about $20 a month |
| Rodin (Hyper3D) | Most detailed and cleanest shapes | About $24 to $30 a month, pays only for results you keep |
| Hunyuan3D | Free and open, runs on your own computer with a strong graphics card | Free, check its licence |

Suggestion: start with one month of Tripo or Meshy, and try Rodin's free tries on the same design sheet to compare. Pay for only one at a time.

**Licences matter.** Free tiers often come with licences that make game use awkward. Use a paid plan for anything that ships, and keep the receipts.

## Skills worth learning, in order

1. Blender basics: moving around, edit mode, modifiers.
2. Cleaning up and changing a low poly mesh.
3. UV unwrapping and painting textures. This has the biggest effect on looking like League.
4. Animation: anticipation, overshoot, follow through. The Animator's Survival Kit, then Cascadeur tutorials.

## Files

- `tools/prep.js` finds Blender and runs `tools/blender/prep.py`.
- `tools/blender/mannequin.py` builds the plain test figure: `npm run prep -- --figure <out.glb>`.
- `public/assets/` holds the finished .glb files and `index.json`, which lists them with their numbers.
- `public/gfx.js` draws everything with three.js. Recipes from `models.js` still work there, for props and quick drafts.

## Fixes and own moves (the tune file)

`tools/blender/tune/<name>.json` is used by `npm run prep` by itself when the name matches.

- `shape`: leg length, boot size, head size, and how far to turn the feet inward.
- `fix`: straightens recorded clips, for example a hunched run.
- `scarf` and `bow`: extra pieces with their own bones.
- `moves`: our own animations as key poses. Good for anything that has to feel snappy or belong to one character. Recorded clips stay best for plain running and walking.
- `events`: the second in each move when the shot leaves or the blink happens.

The full guide is at the top of `tools/blender/moves.py`.
