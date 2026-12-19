# Omie's CLAUDE.md

Loaded by itself on the `Omie` branch, on top of the shared `CLAUDE.md`. Only this branch edits it. This repo is public, so nothing private in here.

## How Omie works

- Claude pushes only to the `Omie` branch, never to `main` or to anyone else's.
- Main goal now: graphics. Low res 3D in the style of late 90s consoles (see refs/ps1-subway.png, kept on this computer only). Assets should be made with a pipeline that gives us control, not hand modelled one by one and not left fully to Claude.
- Reference pictures go in people/Omie/refs/. That folder is never committed, since they are other people's art.
- The look: sharp low poly shapes at full resolution, small pixelated textures, real shadows. Big heads, chibi proportions. The usual high MOBA camera. Modern feel like League or Magicka, the late 90s console look is only a vibe.
- How models are made: recipes in `public/models.js` (boxes, cylinders and balls on a simple skeleton, faces as tiny pixel pictures). Claude drafts them, Omie tunes them in the Model lab at `/lab` and presses Copy recipe. Blender import is the backup for special pieces later.
- Only original designs. The Ezreal slot uses the Scout, not Riot's look. Same for any Riot stand in.

## Graphics files (only on this branch so far)

- `public/gfx.js`: the WebGL2 renderer. Flat shading from screen derivatives, sun shadows, rim light, team colours, animations made in code (stand, run, attack with a bow or a swing).
- `public/models.js`: the recipes. Scout, minion, tree, rock, bush.
- `public/lab.html`, served at `/lab`: a floating piece of map with the scout and minions fighting, and controls for every part, colour and face pixel. Edits are kept in the browser until copied out. Links can say `?key=minion&view=turn&map=off&move=attack`.
- Next: put gfx.js into the game itself in place of the flat drawing in game.js.

## Now

Model lab is up at /lab. Next is tuning the scout and minion there, then drawing the real game with gfx.js.

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

- 2026-12-19: New 3D renderer and a Model lab at /lab, with an original scout for the Ezreal slot, a minion, and a floating piece of map
- 2026-12-19: Brought in Cameron's own CLAUDE.md for each person, and started on the graphics plan
