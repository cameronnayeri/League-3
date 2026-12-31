# How a click becomes a picture

A map of the code for when you are looking for something. What each file is for is in [CLAUDE.md](CLAUDE.md). Function names are given, not line numbers, so search for them.

## From the mouse to the rules

1. `public/game.js`, `send(c)`: a click or a key becomes a small command, like `{ k: 'move', x, y }`.
2. `public/online.js`, `M.cmd`: gives it a number and sends it. `M.tick` also plays it at once on this page, for your own champion only.
3. `server.js`, `check(c)`: throws away what makes no sense. What is left waits in `p.box`.
4. `server.js`, `step(r)`, 60 times a second: `w.send()` hands the commands to the rules, `w.tick()` moves the whole match on.
5. `public/engine.js`, `World`: all the rules. A champion's own are in `public/champs.js`. Things worth showing are told with `emit()`.

Practice alone skips 2 to 4: the page runs `w.tick()` itself.

## From the rules to the screen

1. `server.js`, `feed(r, p, evs)`: what this player may see, packed by `public/net.js`.
2. `public/online.js`: `M.bin` reads the numbers, `M.text` the rest. `fixMe()` moves your own champion to where the server has them, if the two disagree. `M.frame(dt)` slides everyone else smoothly between two messages.
3. `public/game.js`: `react(e)` turns an event into sound and effects. `draw(dt)` runs once a picture: the camera, then the 3D world, then bars and numbers on a flat canvas on top.
4. `public/world.js`, `frame(o)`: makes the list of everything to draw. Champions, then what each file in `public/fx/` adds.
5. `public/gfx.js`, `R.frame()`: draws the list with three.js. Small things that look alike are joined and drawn in one go (`gather`), so a mesh with plain lists of corners, a shared material and at most 600 corners is nearly free.

The rules move in steps of 1/60 s. Pictures come as fast as the screen likes (Omie's: 144 a second). Anything that moves in the drawing has to look the same at both, so multiply by `dt`.

## Places and units

- The game is flat: `x`, `y` on the street, `z` up. A champion is about 115 units wide. Speeds are units a second, times are seconds, angles are radians. Settings in degrees say so.
- `face` 0 looks along +y. Forward is `(-sin(face), cos(face))`.
- three.js has y up. Only `gfx.js` turns one into the other.
- The second team sees the map turned around. `flip` does that (asked for in `online.js`, done in `engine.js`), so everything after it can forget about it.

## The city

The page asks `Works.city()` (`public/works.js`) for it. A worker runs `mapgen.js`, `city.js` and `pieces.js`, sends finished arrays back, and `place()` in `world.js` puts them into meshes. Until then the old city or the loading screen stays. Without workers all of it runs in the page. `test/city.js` checks that both make the same city.

## Motion made in code

- `public/gimbal.js`, `step()`: the chassis (`travel`, `heading`, `wheels`, `suspension`), then where the muzzle wants to be (`longReach`, `turnAim`, `floatMuzzle`), then `recoil`, then `solve()` finds the joints that get it there.
- `public/human.js`, `step()`: a pose, the change from the last pose, springs, feet (`walk`, `runFoot`, `standFoot`), then `solve()`: hips, trunk, legs, bat, arms, fingers. The order matters, each one needs the one before.
- Both can be run without a browser. `test/gimbal-anim.js` and `test/beebo.js` do.

## Adding things

- **An effects file** in `public/fx/` that keeps lists or timers has to empty them in `env.wipe.push(() => ...)`. It is called when a match starts, and online when you change champion or connect again. Otherwise the last match shows up in the next.
- **A 3D shape or picture made while playing** has to be kept and used again, or given back with `dispose()`. The browser does not free video memory by itself.
- **A drawing without `dt` or `env.NOW`** goes on while the game is paused.
- **A message from outside** is never trusted: `check()` for commands, `text()` and `safely()` in `server.js` for the rest. `test/guard.js` tries to break it.

## Where the time goes

`public/perf.js` is always recording. `frame()` in `game.js` opens and closes a picture, `step()` in `server.js` a step of the rules, and in between every part says its name with `Perf.in()` and `Perf.out()`. F8 (`public/speed.js`) draws it, `/status` on the server gives the last 10 seconds of steps, and `npm run bench` runs the same fight and the same screens every time.

The page starts in this order: scripts, setting up 3D, the map, the first picture, then the models and shaders of who is there (`soon()` in `world.js`, one shader a picture), then the sounds, and last what may be needed later, while you do nothing. When the page opens straight into a room, the home screen is not built.

Every file has its version in its address (`tags` in `server.js`), so a browser asks for it once and never again until it changes.

## Files that are made, not written

Change what makes them, or the next run undoes your work.

| File | Made by |
| --- | --- |
| `public/icons.js` | `people/Cameron/icons/make.py` |
| `eon.glb`, `beebo.glb` in `public/assets/`, with their `.json` | `npm run prep` |
| Cameron's champions, `cigarette.glb`, `jerrycan.glb` | the scripts in `people/Cameron/<name>/`. Never run `npm run prep` on these, it would overwrite them |
| `public/assets/eon.sfx`, `beebo.sfx` | `npm run sfx` |
| other `public/assets/*.sfx` | `people/Cameron/smokey/sfx.py` |
| `public/clipper.js` | a library, never edited |

## Dense on purpose

Most files are written out, one thing a line. Some are not: tables of numbers (`champs.js`, `items.js`), `tar.js` and `oil.js` (the second cuts text out of the first), `city.js`, and Cameron's files in `public/fx/`, so that open branches keep merging. Unpack one when nobody has work open in it, in a commit that does nothing else.
