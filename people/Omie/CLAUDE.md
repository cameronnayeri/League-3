# Omie's CLAUDE.md

Loaded by itself on the `Omie` branch, on top of the shared `CLAUDE.md`. Only this branch edits it. This repo is public, so nothing private in here.

## How Omie works

- Claude pushes only to the `Omie` branch, never to `main` or to anyone else's.
- Main goal now: graphics. Full resolution low poly 3D, with late 90s consoles only as a vibe (refs are in refs/, kept on this computer only). Assets should be made with a pipeline that gives us control, not hand modelled one by one and not left fully to Claude.
- Reference pictures go in people/Omie/refs/. That folder is never committed, since they are other people's art.
- The look: sharp low poly shapes at full resolution, small pixelated textures, real shadows. Big heads, chibi proportions, rounded faceted heads (never square). About 1000 to 1700 triangles for a champion, ink outlines. The usual high MOBA camera. Modern feel like League or Magicka, the late 90s console look is only a vibe.
- How models are made: recipes in `public/models.js`: lofts (stacked oval rings), boxes, cylinders and balls on bones with elbows and knees, faces as tiny pixel pictures projected onto the head. Claude drafts them, Omie tunes them in the Model lab at `/lab` and presses Copy recipe. Blender import is the backup for special pieces later.
- How animations are made: keyframe clips in `public/anims.js`, shared by bone names, so any model with the biped bones plays every clip. Claude drafts clips, Omie tunes them on the lab's timeline.
- Only original designs. The Ezreal slot uses the Scout, not Riot's look. Same for any Riot stand in.

## Graphics files (only on this branch so far)

- `public/gfx.js`: the WebGL2 renderer. Shapes, bones with proportions, keyframe sampling and blending, sun shadows, rim light, ink outlines, toon light option, picking parts with the mouse.
- `public/models.js`: the recipes. Scout, minion, arrow, tree, rock, bush.
- `public/anims.js`: the shared clips: idle, run, bow, swing, cast.
- `public/lab.html`, served at `/lab`, has three spaces. Character: parts, loft rings, bones and proportions, ink, colours, pixel pictures, recipe text. Animation: clips, a timeline with keys, pose sliders, mirror and copy pose. Play: run around the floating map and attack. Edits stay in the browser until Copy recipe or Copy animations. Links can say `?tab=animation&clip=run&t=0.2&bone=legR` or `?tab=character&key=minion&move=attack`.
- Next: put gfx.js into the game itself in place of the flat drawing in game.js.

## Now

The lab has Character, Animation and Play spaces. Next is tuning the scout, minion and clips there, then drawing the real game with gfx.js.

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

- 2026-12-19: Lab split into Character, Animation and Play. Rounded heads, elbows and knees, ink outlines, keyframe animations on a timeline
- 2026-12-19: New 3D renderer and a Model lab at /lab, with an original scout for the Ezreal slot, a minion, and a floating piece of map
- 2026-12-19: Brought in Cameron's own CLAUDE.md for each person, and started on the graphics plan
