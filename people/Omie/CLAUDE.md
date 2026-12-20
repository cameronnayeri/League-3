# Omie's CLAUDE.md

Loaded by itself on the `Omie` branch, on top of the shared `CLAUDE.md`. Only this branch edits it. This repo is public, so nothing private in here.

## How Omie works

- Claude pushes only to the `Omie` branch, never to `main` or to anyone else's.
- Main goal now: graphics. Full resolution low poly 3D, with late 90s consoles only as a vibe (refs are in refs/, kept on this computer only). Assets should be made with a pipeline that gives us control, not hand modelled one by one and not left fully to Claude.
- Reference pictures go in people/Omie/refs/. That folder is never committed, since they are other people's art.
- The look: sharp low poly shapes at full resolution, small pixelated textures, real shadows. Big heads, chibi proportions. Aim for League quality, slightly lower poly: up to 10000 triangles and one 2048 pixel painted picture per champion (Omie: best result over cheapness). Flat colour by default, light is optional. The ink line goes only around the outside of a character, as the player sees it. The usual high MOBA camera. Modern feel like League or Magicka, the late 90s console look is only a vibe.
- How models are made: see people/Omie/PIPELINE.md. Real meshes: an AI image-to-3D draft, auto rig, `npm run prep` (Blender, run by Claude) to fit the budget and rename bones, then Omie fixes shapes, paints and animates. Raw downloads go in people/Omie/art/, never committed. Recipes in `public/models.js` stay for props and quick drafts only, since they look like Roblox.
- How animations are made: clips live inside each .glb. Every model uses the same bone names (hips, chest, head, armL, foreL, legL, shinL...), so shared clips play on all. Expressive motion is the top priority: signature moves are made by hand in Cascadeur or Blender.
- Only original designs. The Ezreal slot uses the Scout, not Riot's look. Same for any Riot stand in.

## Graphics files (only on this branch so far)

- `public/gfx.js`: draws with three.js (an npm package, served from node_modules at /three/). Loads .glb assets with skinning and clip blending, still builds recipes, flat or lit, ink outline as a last pass over the picture, picking.
- `public/assets/`: finished .glb files and `index.json`. Made by `npm run prep` (`tools/prep.js`, `tools/blender/prep.py`). `mannequin.glb` is only a test figure.
- `public/models.js`, `public/anims.js`: recipes and keyframe clips, now only for props and quick drafts.
- `public/lab.html` at `/lab`: Character, Animation, Assets (budget check, clips, game camera) and Play (can play as an asset).
- `tools/blender/moves.py` and `tools/blender/tune/<name>.json`: shape and posture fixes, extra pieces, hand made moves. The guide is at the top of moves.py. `events` says when in a move the shot leaves.
- Next: the first real champion through the pipeline, then gfx.js in the game itself in place of the flat drawing in game.js.

## Now

Restarting Eon's look as stylized low poly (Cameron wants low poly, and the Rodin model drifted realistic). The design ideas stay. Picture done in Midjourney with the house style prompt. Rodin Clean Topology, Tri, lowest faces, De-light on, Face Restore off gave a 780 triangle Eon (eon_px256 locally, 256 pixel picture). Rigged by Mixamo. Only the run is a recorded clip (art/eon_mixamo/clips/run.fbx), straightened by the tune file. Idle, attack, blink and ult are our own key poses in tools/blender/tune/eon.json. Rebuild: prep on clips/idle.fbx with --name eon --clips clips/run.fbx --texture art/eon_rig/shaded.png --tex 256. Next: Omie judges the feel, then the numbers in the tune file get adjusted. The lab now has a Retro look section. House style prompt: people/Omie/designs/style.md (from Cameron's Snorkel prompt).

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

- 2026-12-19: Each character can have a file in tools/blender/tune/ that fixes shape, feet and posture, adds a scarf and a bow, and holds hand made moves as key poses. Eon has his own idle, shot, blink and ultimate (Q, E, R in the lab's Play tab). Scarves swing by themselves in gfx.js
- 2026-12-19: Play tab in the lab: click an enemy minion to attack it, minions have health and come back, and finished models fire arrows too. Fixed animated models coming out 100 times too small in prep
- 2026-12-19: Eon moves: Mixamo rig with idle, run and a bow shot, joined into one file by prep. Prep names Mixamo's clips after their files
- 2026-12-19: Eon rigged by Rodin (Human template, 52 bones, renamed to ours by prep). Joints bend cleanly. Rodin's preset animations were poor, so clips come from elsewhere
- 2026-12-19: Low poly Eon from Rodin (Clean Topology, 780 triangles). Prep can shrink pictures to crisp pixels and limit colours (--tex 256 --colors N); small pictures stay PNG
- 2026-12-19: Retro look section in the lab: lower resolution, corners snapped to pixels, warped textures, fewer colours and dither, each with its own control and all off by default
- 2026-12-19: Eon's look restarts as stylized low poly. Squeezing the realistic model to 1300 triangles proved the style has to come from the picture and the 3D tool, not from cutting
- 2026-12-19: Smarter prep: the head and hair keep 40 percent of the triangles, and the picture is copied onto a new layout where the head gets far more room
- 2026-12-19: First real model through the pipeline (Eon, from Rodin), kept on Omie's computer for now. Pipeline can add a picture to models without one, and saves pictures as JPEG
- 2026-12-19: Eon replaces Corvin as the design for the Ezreal slot: a boy with the power of a fallen star, a bow made of light
- 2026-12-19: Budget raised to 10000 triangles and 2048 pixel pictures. Design brief for Corvin, the original champion for the Ezreal slot
- 2026-12-19: Drawing moved to three.js. Outline only around characters, flat colour, and a Blender pipeline (npm run prep) that turns any model into a game file
- 2026-12-19: Lab split into Character, Animation and Play. Rounded heads, elbows and knees, ink outlines, keyframe animations on a timeline
- 2026-12-19: New 3D renderer and a Model lab at /lab, with an original scout for the Ezreal slot, a minion, and a floating piece of map
- 2026-12-19: Brought in Cameron's own CLAUDE.md for each person, and started on the graphics plan
