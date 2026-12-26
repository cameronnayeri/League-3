# Omie's CLAUDE.md

Loaded by itself on the `Omie` branch, on top of the shared `CLAUDE.md`. Only this branch edits it. This repo is public, so nothing private in here.

## How Omie works

- Claude pushes only to the `Omie` branch, never to `main` or to anyone else's.
- Main goal now: graphics. Full resolution low poly 3D, with late 90s consoles only as a vibe (refs are in refs/, kept on this computer only). Assets should be made with a pipeline that gives us control, not hand modelled one by one and not left fully to Claude.
- Pictures we made and used go in people/Omie/designs/. Other people's art goes in people/Omie/refs/ and raw downloads in people/Omie/art/, both never committed.
- The look: stylized low poly, like late 90s consoles but at full resolution. About 4.3 heads tall, 800 to 1000 triangles, one 256 pixel picture with crisp pixels, flat colour. The ink line goes only around the outside of a character, as the player sees it. The usual high MOBA camera. The example to match is people/Omie/designs/eon/model.png.
- How models are made: people/Omie/PIPELINE.md.
- Expressive, snappy motion is the top priority. Everything Eon does is our own key poses in the tune file, his run too. The recorded run is kept as `run3`.
- Only original designs. The Ezreal slot becomes Eon, people/Omie/designs/eon.md. Same for any Riot stand in.

## Graphics files

- `public/gfx.js`: draws with three.js (an npm package, served from node_modules at /three/). Loads .glb assets with skinning and clip blending, still builds recipes, ink outline as a last pass over the picture, picking.
- `public/assets/`: finished .glb files, each with a .json of its numbers. Made by `npm run prep` (`tools/prep.js`, `tools/blender/prep.py`).
- `public/city.js`: turns any map from the generator into a city: lots, buildings, streets, railway, train, lamps. Drawing only. `KIT` at the top is where finished props replace the stand-ins.
- `public/mapgen.js`, `blocks()`: wall style `corners: 'city'`, which lays the jungle out as blocks and alleys, makes camps square and the river a straight railway. The map `city` in maps.js uses it.
- `public/juice.js`: how hits feel. Sparks, trails, breaking bodies, and the flash, freeze and flinch of whoever is hit. `LIST` holds the sliders (on the effects page), `STYLE` the hit colours of each champion. Looks only. Triangles go through `R.shards()` in gfx.js.
- `public/vfx.js`: effects drawn by shaders on their own layer over the game picture, with their own glow (bloom) and tone mapping, so the city and characters keep their flat look. Eon's Q is there: the bolt, a release flash and a landing flash, its numbers in `Q` at the top, pictures in `public/vfx/`. `people/Omie/fx/make_height.js` turns image AI strokes (`people/Omie/fx/source/`) into `public/vfx/strokes.png`. What was learned making it: `people/Omie/fx/VFX_LESSONS.md`.
- Sounds: Eon's are layered from real recordings, made by `npm run sfx` from `tools/sfx/mix.json` into the pack `public/assets/eon.sfx`, see people/Omie/SOUNDS.md. They play through Cameron's sound system, and `EON` in `public/sound.js` says how loud each one is. Never use sounds ripped from other games, only listen to them for reference.
- `public/ground.js`: shader surfaces on the street, under everyone. `public/glsl.js`: shader functions to share. Both for every champion, notes in people/Omie/GROUND.md. `public/grounddemo.js` is their test bench, only loaded when opened.
- `public/lock.js`: Servo's lock-on, drawing only. The ring on the target and the arc that shows his longer reach. Notes in people/Omie/designs/servo.md.
- `public/human.js`: moves a humanoid while the game runs, from the poses in `public/moves/<name>.json`: planted feet, hands that stay on a weapon, springs, and a named moment of contact. Beebo uses it, new humanoids should. `public/show-human.js` is its bench in the Workshop (timeline, stances, sliders).
- `public/show.js`: the champions page, `/?effects` or Workshop, Champions. The real game with one champion and a dummy: play by hand or repeat one move, slow motion, the camera, the sliders for how each ability looks (Eon's Q so far) and every Feel pick and slider. The only place for those. What to press for each champion is in `plan()`.
- `fx: 1` in a champion's `look` (champs.js) gives basic attacks and hits the sparks and ribbons of juice.js. Only Eon has it, Cameron's champions keep their own effects.
- `public/models.js`, `public/anims.js`: recipes and their moves, only for the minion and map props.
- `tools/blender/parts.py`: for a model that comes as one piece: finds its parts, ties one stiffly to a bone, cleans its colours, makes its eyes. Used with `--look`, guide at the top.
- `tools/blender/gear.py`: things a character carries, on their own bones (Beebo's bat, satchel and strap).
- `tools/blender/moves.py` and `tools/blender/tune/<name>.json`: shape and posture fixes, extra pieces, hand made moves. The guide is at the top of moves.py. `events` says when in a move the shot leaves.
- `public/world.js` (Cameron's) draws the real match with gfx.js and city.js. Sparks, shots and how units react to hits are in there, sounds are in sound.js, and `react()` in game.js joins them to events.

## Staying portable

Decided 2026-12-19: we stay in the browser. Steam comes later by wrapping the same game as a desktop app. No engine switch for now. So the work can move if it ever has to:

- Art is made in real tools and kept in standard files: .glb for models and moves, .png for pictures, .ogg or .wav for sounds, and an effects editor's own files for effects. Keep the source files too. Nothing new gets drawn, posed or synthesised by typing numbers into JavaScript if a tool can make it.
- Code only says what to play, where and when. Which effect, sound and move belongs to what is a list of names, not logic.
- Rules stay in engine.js and never touch the page, the drawing or the sound.
- Anything only a browser has (saved settings, full screen, the address bar, links) stays at the edge, in game.js, online.js and the panel.
- Freeze, flinch, flash and shake stay code with sliders. Every engine does those in code.
- What breaks this today: effects in juice.js, sounds in sound.js that are still made by code, and Eon's hand typed poses in tools/blender/tune/. Replace them as better ones are made.

## Now

**Loading and measuring**, done 2026-12-23, in main: a loading screen with a bar, shaders that load behind the page, F8 shows where the time goes and `npm run bench` measures it the same way every time. Second round, in main too: Servo's shaders are simpler, the map and the city are made behind the page (`public/works.js`), and a fight takes about 18 percent less work a picture. Omie chose to lose some detail in the tar, and so in Smokey's oil, to load faster. Left over: Roamer's `ground quake` is now the slowest shader. The colour of the ink line around everyone depends on whose model loads first.

**Clean up of the whole project**, done 2026-12-22, in main: long functions are split, dense code is written out, and `CODE.md` shows how it all fits together. The game plays the same.

**Beebo**, a new champion (people/Omie/designs/beebo.md): look C is approved. His motion pass is in main: a steady carry on the shoulder, a strut, and one real basic attack against a dummy, only in the Workshop. Nobody can pick him in a match yet (`dev: 1` in champs.js). His bomb (Q) and bat (W) can be tried in the Workshop, Play him yourself: when he swings decides how the bomb flies. He will probably be called Fungo. His kit is in people/Omie/designs/fungo.md, only the first try of the bomb and bat is built.

**Servo** (people/Omie/designs/servo.md): all his abilities and his look are picked and in main (pull request 9). His final pass (a more predictable longer reach, clearer marks, R up close) is in main too and still waits for Omie's playtest. His sounds are on this branch, a first set that waits for Omie's ears. Not started: attack range measured from his head.

**Renderer** (people/Omie/RENDERER.md): the plan is approved. Ground surfaces, street reflections and lights from effects are done (people/Omie/GROUND.md).

**Speed:** aim for 120 frames a second in a full match, in Firefox too. Late fights are around 105 to 120 with League closed, and far lower with it open. Measure in a real Firefox window, never a headless one, which stops at 64. Firefox needs hardware acceleration on (about:support, Compositing must not say Software).

**Rules from Omie for abilities and effects:**

- Every ability has a cast time with a quick bar, spells cancel attacks, nobody attacks by themselves.
- Every effect has a clear edge exactly where the hitbox is. Glow and sparkles outside it are only decoration.
- All champions share one way of drawing effects, no separate pipeline or extra passes for a style. New effects are shaders in public/vfx.js, tuned in the Workshop.
- Omie's eye at game speed is the judge. Omie never paints, image AI and scripts make the pictures.
- Shapes may only be a few hundredths lopsided.
- One stage at a time, each waits for Omie's OK.
- The renderer may change, the old rule to keep the game's look is lifted, but not during gameplay work.
- Before judging a new effect, capture it accurately: the simulation clock, and real 120 frames a second for slow motion.

**Backlog:** damage numbers pile up and cannot be read when somebody is hit very often (Servo's R). Servo has no picture for the menus. Snorkel's tube (dangle.js) wobbles a little differently at 144 frames a second than at 60, and some effects make more particles at a higher frame rate.

**Later:** Eon is paused, he gets lighter colours and his own kit. Footsteps and dust, smog that reacts, city background sound. Omie picks the city's mood and makes the first props, the train gets real rules in engine.js.

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

- 2026-12-26: Main is merged in, up to pull request 32. Servo's second kit and Fungo's two kits to try are kept as they were
- 2026-12-26: A rough try of a new kit for Fungo (key `beebo`), "Get under it", only in the Workshop (`public/beebo.js`, `test/beebo-bomb.js`). Q flips a bomb up at his hip, at his bat twice: W on the way down is a drive, W on the hop a lob to the cursor, and under his own lob he can hit it once more. E vaults, R is a swing on the hop that pulls everybody in a ring together. Which kit, in the Workshop, picks between the toss at his hip and one thrown to the cursor (Run it down). A test, not the chosen kit
- 2026-12-26: Servo has a second kit to try, off by default (Workshop, Servo, Kit: New): Q is a beam through everyone on the line, E carries people onto the line you point at, R ends in one big last shot. Every number is a slider, today's kit plays exactly as before (people/Omie/designs/servo.md, last part)
- 2026-12-25: Fungo's kit (people/Omie/designs/fungo.md): his bomb works like a ball he bats around, he can blow it up, fly off his own blast, or pull everybody onto it with R. Nothing in the game changes yet
- 2026-12-25: Six kits to choose from for Beebo, who will probably be called Fungo (people/Omie/designs/fungo-kits.md). Bat and bomb are two buttons again, and he stays clear of Boulder's bouncing. Nothing in the game changes yet
- 2026-12-24: A plan for Beebo's whole kit (people/Omie/designs/beebo-kit.md), nothing in the game changes yet: toss and swing on one button, the moment of the swing sets the distance, a swing that sends dashes and shots back, a hop off his own bomb, and a big bomb that bounces so he can hit it again
- 2026-12-24: Beebo has a bomb (Q) and a bat (W) to try in the Workshop, Play him yourself. Where the bomb is from his body is where it flies, and how high it is when the bat meets it decides the rest: straight up, home run, straight and fast, or a slide. The numbers have sliders there. Main is merged in
- 2026-12-23: Main is merged in, with Boulder. Fixed: plain shapes that turn see through (rocks, props) could stop the game from drawing
- 2026-12-23: Servo's melted street and Smokey's oil look a little calmer and their shaders load about 30 percent faster: no bubbles or folds, and a glow instead of bright cracks when somebody falls in. Their sliders for bubbles, folds and long streaks are gone
- 2026-12-23: Servo loads about 2 seconds faster in Firefox and nothing stands still for more than about a second while loading (it was 6 to 10). Fights take about 18 percent less work a picture. The same picture as before. Main is merged in
- 2026-12-23: Servo has sounds: 14 of them, for his shots, Q, W, E and R, made with ElevenLabs and layered in tools/sfx/servo.json (npm run sfx servo). First set, Omie still has to pick (people/Omie/designs/servo.md)
- 2026-12-23: A loading screen with a bar that says what is loading, and shaders now load behind the page in Firefox too, so the page no longer freezes for them. The Workshop opens from the menu without loading the page again, and the rest loads while you do nothing
- 2026-12-22: Everything loads much faster (Workshop in Firefox: 9 to 2.5 seconds, with Servo 32 to 4), F8 shows what takes time in a picture, a step of the rules and while loading, and `npm run bench` measures it
- 2026-12-22: The clean up and Servo's final pass go into main with a pull request
- 2026-12-22: Clean up of the whole project. The game plays the same, only easier to read and lighter: dense code is written out, Beebo's and Servo's motion are split into named steps, a game step takes about a quarter less time, the page about 20 percent less memory, and `npm test` takes under a minute. New: `CODE.md` (where to look for what). Fixed: a broken message could stop the server, two connections at once when joining twice, effects left over from the last match, a swing that rocked Servo after he came back, the levels of bots at xp 0. Merging this and a file is in conflict? Take your change and put it into the written out version
- 2026-12-22: Servo's final pass, part two: driving back always earns his longer reach now, also right after a chase (a hidden debt ate it before), and it fades with the angle instead of stopping at once. An attack order on the one he holds, a little out of reach, no longer drives him in while the shot still loads. Attack and move shoots somebody in reach before driving to somebody who is not (only Servo). The Workshop reads out what his reach is doing
- 2026-12-22: Servo's final pass, part one: the ring on his target is amber and its shape says what an attack would do (four pieces with ticks: usual reach, nearly closed: only thanks to the longer reach, short and turning: out of reach). In R his arm folds up over somebody near, so his head covers less of them
- 2026-12-22: The shared CLAUDE.md says what Beebo, public/human.js and `dev: 1` are
- 2026-12-22: Servo's older tests know W's and E's new timings and E's new reach. All tests pass again
- 2026-12-22: Beebo has one real basic attack: his bat hits in the same step as the rules' damage, with a wood sound and a small cream and red burst. His arm no longer shakes, he carries the bat clear of his helmet and struts. Only in the Workshop, Beebo, Play him yourself. New for unfinished champions: `dev: 1` in champs.js keeps one out of the menu, bots and matches. Any champion can have a body moved by public/human.js with `look: { human: '<name>' }`. Sounds: `npm run sfx beebo`
- 2026-12-22: Servo reaches further while he drives away from the enemy he is shooting: up to 125 more, only for that enemy, and he loses it by driving back in. His arm slides out with it and a thin cyan arc shows how far he reaches. Everything that asks whether somebody can be hit uses rangeTo() in engine.js now, the same as before for all others. In the Workshop: off, only the target, or a cone
- 2026-12-22: Servo cleaned up: Omie's settings are the real ones now (W winds up 0.25 s and draws for 0.41 s, E reaches 450, winds up 0.19 s), warm ceramic, the hot metal W and the Hybrid R stay, every look that was not picked is gone. What they taught is in people/Omie/designs/servo.md
- 2026-12-22: Servo's final visual pass, waiting for Omie: real metal materials for models built in code (public/metal.js, `shade: { metal }` in a recipe), five palettes (public/fx/servo-metal.js), a slimmer head that grows a little while E hits, W as a thin cutting laser with molten sparks, R Hybrid in the match. The blue W is gone. Each new look has a switch in the Workshop (public/fx/servo-look.js)
- 2026-12-22: Online tests wait until the match has really started and use ports of their own, so they pass on a busy computer and two can run at once
- 2026-12-22: When an enemy right beside Servo dies, his arm comes up smoothly. Before, the picture stopped for a third of a second
- 2026-12-22: Servo's own metal hides his shots, flashes and hits now: W no longer seems to come out through the side of his head. And when somebody hits him his lenses and his light stay on his head
- 2026-12-22: Beebo, stage 2, only in the Workshop: bat, satchel, three ready stances, idle, run, turns, a two handed swing, and you can play him yourself. New for every humanoid: public/human.js works the body out while the game runs, so feet stay planted and hands stay on the weapon. Sections on Beebo's and Servo's pages fold up, and the Workshop remembers what you set
- 2026-12-22: Beebo is in the row of champions at the top of the Workshop, his controls open right under it
- 2026-12-22: Beebo, stage 1: a new character, only in the Workshop so far. Three looks, eyes that can change shape, a tested skeleton. New for every finished model: shading for each part (paint in the tune file, suited() in gfx.js), eyes made by prep, and prep --look (people/Omie/designs/beebo.md)
- 2026-12-22: Effects can have a timeline now (public/fx/timeline.js): what changes when, and layers. The Workshop holds any moment of Servo's R, steps it a picture at a time and leaves layers out. VX.drawing can show the same drawing many times, and drawings are made ready while loading (window.DRAWINGS)
- 2026-12-22: Servo's W is hot metal now: orange beam, the street glows and cools into black tar, cracks open again when somebody falls in. The old blue look and sliders for the heat are in the Workshop
- 2026-12-22: Servo's E reaches 440 (was 340) and his arm really slides out that far. One slider in the Workshop, 260 to 600, moves the rules, the arm, the marks and bots together
- 2026-12-22: Servo's R in the Workshop: a third way out, Hybrid, new impacts on everyone it goes through, and Q during R as his strongest shot. The match does not use them yet
- 2026-12-22: Servo's R, new look in motion, only in the Workshop: his real shots with a beam as wide as what hurts, and two ways for the light to go out, Pulse and Breakup. Drawings from strips.js can use a black and white picture of ink strokes now (pics)
- 2026-12-22: The button Show it for the new look of Servo's R works now
- 2026-12-22: A new look for Servo's R to judge in the Workshop, R, new look (study): one drawn shot standing still, exactly as wide as what hurts. The match still shows the old one. New for every champion: drawn shapes with crisp edges and real darks (public/strips.js, VX.drawing in vfx.js), in the same pass and glow as before
- 2026-12-22: Servo's R is new, Convergence: 6 s of lasers that go on through everyone on the line, 850 far, while he drives and does everything else. His barrel opens. Three looks and two colours to compare in the Workshop, under R
- 2026-12-22: Servo's Q uses nothing up any more: the emitters stay lit, his attack speed stays, the shot hits harder for each one lit and lights one more. Early to ramp up faster, or late for the most damage
- 2026-12-22: Servo rises up high to look down at the street before W, and stays tall while he draws the laser. Looks only, the timing is the same. Two sliders for the pose in the Workshop
- 2026-12-22: Servo's E swings through 90 degrees and knocks straight along the tangent. You can see when it hurts: dark and drawn in first, then the head burns warm for exactly as long as it can hit
- 2026-12-22: Servo after Omie played him: W goes through walls, W straight after E starts twice as fast, and the tar shines less
- 2026-12-22: Servo's design notes say how the new W and E work (people/Omie/designs/servo.md)
- 2026-12-22: The first ability of a match no longer stalls Firefox for 150 ms, for every champion: the grey of a picture on cooldown is got ready when the match opens. Surfaces on the street are drawn once unseen while loading, too
- 2026-12-22: Workshop, Servo: Practise W and E. Enemies that stand and walk, quick cooldowns, sliders for every number of W, E and being stuck, and the look of the tar
- 2026-12-22: Servo's W and E work together: an enemy his E knocks into his own tar gets stuck in it, slowed by 70% for 0.8 s. A knock can have on() and done() now, to steer or stop it (engine.js, held)
- 2026-12-22: Servo's E is new, Paddle: hold E, where you point is the middle of a cone, pull the mouse to a side to pick which way his head swings through it, let go. He drives the whole time. Any champion can have an ability aimed by holding its key now: look.swing in champs.js, swingStart in game.js
- 2026-12-22: Servo's W is new, Meltdown: a laser drawn straight away from him while he drives. It hits everyone it passes once and leaves tar that slows for 2 s. Electric shot is gone. An ability can say tied() in champs.js: his other keys wait for his arm, he keeps moving
- 2026-12-22: Three looks for melted street in the test bench, Tar A, B and C (public/tar.js), a study for Servo's new W. Nothing in the game uses it yet
- 2026-12-22: Lamp light really lies under surfaces and range rings now. Yesterday's try put it on top of them
- 2026-12-21: Effects can cast light on the street, houses and champions near them: env.light({ x, y, z, r, color, power }), up to 8 at once, see people/Omie/GROUND.md. Nothing uses it yet but the test bench in the Workshop
- 2026-12-21: Surfaces on the street can mirror the houses along it, on any map (fronts: true, see people/Omie/GROUND.md). Nothing uses it yet but the test bench in the Workshop. Lamp light now lies under surfaces and range rings, not over them
- 2026-12-21: The speed fixes and the frames per second counter go into main, with a note on speed in the shared CLAUDE.md
- 2026-12-21: Frames per second now show at the top right in a match by default. Settings, Show frames per second, turns them off
- 2026-12-21: Effect shaders are got ready in the background while the page loads. Before, the first effect of a match froze the game for a quarter to half a second
- 2026-12-21: The game runs much faster, and looks the same. Spare copies of effects that are hidden no longer cost anything, skeletons are worked out once a picture, shaders are not looked up again while drawing, and pointing at an enemy no longer draws everything a third time. In Firefox a fight with the mouse on an enemy went from 50 to 111 frames a second, and three minutes into a match from 37 to 77
- 2026-12-21: Everything that flies (sparks, puffs, embers, drops, blood, shards) moves with one shared function, fly() in public/fx/kit.js. Each effect keeps its own look
- 2026-12-21: The big clean up, step by step in the commits. A failed check now fails npm test. Effects are split up: public/fx has a file for each champion, world.js only draws the match. Gone: Servo's and Eon's versions that were not picked, the lab's leftovers in gfx.js, code made sounds that had recordings, two tests that checked nothing new. Everything follows the game's clock
- 2026-12-21: Brought in all of main: Goro, summoner spells, Cameron's effects, sounds, outlines, menus and keys. The lab is gone for good, /lab opens the Workshop, which now has Cameron's effect sliders, every finished model with its moves (also Ike) and the city light. Everyone who is hit flashes, freezes and flinches on top of Cameron's effects. Only Eon keeps the extra thud on hits, and a last hit is only heard as its coin. Servo's ground reticle comes on top of the new outlines. One switch for attacking by themselves: Cameron's (rules.auto)
- 2026-12-21: New for every champion and the map: ground surfaces. Any shader can lie on the street under everyone, with its own edge, bumps and glow, and as many strips as you like for one draw call. public/ground.js, shared shader functions in public/glsl.js, how to use it in people/Omie/GROUND.md. No ability uses it yet. Try it on the champions page under Ground surfaces
- 2026-12-21: A plan for the renderer and effects, nothing built yet: ground materials, reflections, lights from abilities, depth for effects, and what order to do them in. Cameron, please read it before we both change gfx.js again: people/Omie/RENDERER.md
- 2026-12-21: Servo's W, Electric shot, has its own look (stage 3D, drawing only): violet arcs jump between his lenses while it charges, a branching discharge when it leaves, a small unstable ball with crawling arcs and a broken wake that flies exactly with the real shot, one rupture where it hits or runs out, and a violet field on the street at its exact size, with sparks running along the edge, that flickers out in its last quarter second. Replaces the orb and ring. An interrupted W no longer leaves the arm pulled back. Q's six rounds glow a little less so they stay apart. Notes in people/Omie/designs/servo.md
- 2026-12-21: Servo aims properly at close range (stage 2B.2, drawing only): inside 300 units his elbow rises and his head leans over the target and looks down at it, almost straight down when it is right under him, with a small cyan pool of light where he aims. Recoil kicks the head up along the real barrel. No jumps when a target walks through him. New Workshop scenes under Close range, notes in people/Omie/designs/servo.md
- 2026-12-21: Servo's emitters and Q have their own look (stage 3C, drawing only): each lens flashes as it comes online, they glow more at 4, 5 and 6, surge once on reaching 6 and power down one by one. Q keeps the lenses it took near white until the strong shot, which flies as one round from each of those lenses, fanning out and meeting on the target in one impact that grows with them. Notes in people/Omie/designs/servo.md
- 2026-12-21: Servo's basic attack, polished: the slug points along the line it really flies and is cleaner (a one pixel dotted line behind it is gone), a new impact with two wedges and chunky fragments, and the target's flash and flinch now come when the shot lands instead of when it leaves (they were 120 ms early). His effects get their own glow, so Eon's Q no longer changes them. A recoil preset B snap to try (same kick, peak in 30 ms). Frame rate audit in people/Omie/designs/servo.md
- 2026-12-21: Servo's basic attack has its own look (stage 3B, drawing only): the lens that fires flashes white and recovers, a small muzzle flash, a short cyan rail slug that leaves from that lens and lands exactly when the hit does, and a small spark of shards on contact. It replaces the old orb, which stalled and moved backwards at the start. Lock-on look C is now the default. Numbers in Vfx.SV in public/vfx.js, notes in people/Omie/designs/servo.md
- 2026-12-21: Servo's lock-on (stage 3A, drawing only): four looks to compare under Lock-on on the champions page, A the old red ring, B corner brackets, C a ground reticle, D brackets and a faint targeting line. They lock in 0.1 s, pulse with each shot, go faint when he backs off and open out when he lets go, and never follow an enemy out of sight. A small red optic in the middle of his lenses lights while he tracks an enemy. Recoil B is now the default. New file public/lock.js, tests in test/lock.js
- 2026-12-21: Servo's E now has a 0.2 s wind up before the sweep, and he keeps moving during it (a stun stops it). The sweep itself is unchanged. On the page: three recoil presets to pick from (A as before, B strong, C a shaped mechanical kick), heavier Q, R and W kicks that rock the hull, kicks that never glitch when attack speed changes, a head that keeps its aim a moment after losing a target and never flips round, and smooth moves into and out of E. More tests in test/servo-anim.js, and test/servo-clear.js is now part of npm test
- 2026-12-21: Servo's wheels no longer poke through their fenders: narrower tread blocks, wider and lower fenders, a 60 wide deck, and a steering post on each wheel joined to the hull by a thicker arm. In R the hull sinks 6 (was 10) and leans less, so the turret base clears the fenders. New test/servo-clear.js checks every steering angle, wheel turn, lean and the R stance
- 2026-12-21: Servo, stage 2B: he moves now, on the page only (gameplay is unchanged). His arm aims by IK, the muzzle holds still in the world while he orb walks, every shot kicks back and settles before the next, and he glances around when idle. His four wheels steer on their own like a swerve drive, so he can slide any way without turning, and the hull leans when he speeds up or brakes. The wheels sit a little further out and the fenders turn with them. Sliders and repeatable moves under Animation on the champions page, tests in test/servo-anim.js
- 2026-12-21: Servo, stage 2A.1: a refined model with a folded pose, wheels with their own fenders, heavier arm plates, a bigger banded head, and warmer illustrated shading. The stage 2A model stays as version A, and the champions page switches between A, B (new build, old shading) and C (new build, new shading)
- 2026-12-21: Servo, stage 2A: he has a real model now, built in code (public/servo.js): a honey and ivory robot arm on wheels with six lenses that light up with his emitters. Held poses for idle, R and E, and the champions page can show each pose and 0 to 6 lit lenses
- 2026-12-21: Servo, stage 1.5: Q and W swapped (Q is Overload, W is Electric shot). His basic attacks are now fast bolts that hit when they land, and in R they turn into instant lasers. W flies slower (750), E reaches 340 and knocks 420. Notes and the renderer's list in people/Omie/designs/servo.md
- 2026-12-21: Servo, stage 1: his rules are in, drawn as a capsule for now. Emitters take him from 0.85 to 2.5 attacks a second, and Q, W, E and R work. Champions page has a Servo test layout and a readout. Every champion's attacks are now exactly as far apart as their attack speed says (before, each one waited for the next 60th of a second, so 2.5 a second was really 2.4). Slow motion now slows every effect too
- 2026-12-21: Cleaned up. Eon's approved Q is in the game: the bolt from the sandbox, with a release flash and a landing flash, on a new effects layer with its own glow (public/vfx.js), sliders on the champions page. Gone: Effekseer and every effect made with it (E's blink shows simple sparks for now), the lab (/lab), the effects sandbox, all the old Q versions and their tools, and lil-gui. Workshop has one page now, Champions
- 2026-12-20: The effects page opens with you playing. Every key or button casts once, and a move only repeats if you pick On repeat
- 2026-12-20: On the effects page you can play by hand: click or tap the ground, or press a key, and the champion is yours, with almost no cooldowns. On repeat gives it back
- 2026-12-20: The Feel tab is gone from the testing tools. Its picks and sliders are on the effects page, next to the moves. That page starts at match distance, the wheel zooms, Run is a move too, and it fits a phone
- 2026-12-20: Every ability with a cast time fills a quick blue bar under the health bar, for everyone, and it blinks white when it goes off. Eon's Q and hit star are straight now, with only a hint of unevenness. New effects page (Workshop, Effects, or /?effects): any champion repeats any move, in slow motion and up close
- 2026-12-20: Brought in all of main: Smokey, Snorkel, the new Clobber, the bathhouse, the new menus and the sound packs. Eon's sounds are a pack too now (assets/eon.sfx). Feel is a tab in the testing tools. Hit flashes, flinches, draining health bars and the new attack rules count for everyone, Cameron's champions keep their own effects
- 2026-12-20: Champions no longer attack by themselves when idle (slider: Attack by themselves when idle). A spell cancels the attack, and the next one starts a moment after it. Skill shots hit a body at 80 percent of its size (slider), and Eon's Q and W are narrower and drawn at the size they hit. Eon's E has no bolt, he jumps and is suddenly landing. New run, bigger attacks, solid Q, drier sounds without ringing. Feel in the practice panel has versions to pick from and shows hit areas
- 2026-12-20: Eon's sounds are now layered from real recordings (Kenney, free for any use) instead of made by code. Change them in tools/sfx/mix.json and run npm run sfx, see people/Omie/SOUNDS.md
- 2026-12-19: Eon attacks with his whole body: a small bow of light held flat like a crossbow, two basic attacks that take turns, and his own deep lunge for Q. Moves now last as long as the real wind up, so they no longer play in slow motion
- 2026-12-19: Decided to stay in the browser and wrap it for Steam later, with rules for keeping the work portable (people/Omie/CLAUDE.md, Staying portable)
- 2026-12-19: Hits feel like hits, for every champion: white flash, a tiny freeze, a flinch away from the blow, sparks out the far side, ribbons behind shots, bodies that break apart, a bigger burst and its own sound for your last hits, health bars that drain, damage numbers that pop. New basic attack sounds for Eon. Online your own arrow now shows its hit at once. All of it has sliders under Feel in the practice panel (new file juice.js)
- 2026-12-19: Brought in main with the 3D game. Next up is game feel: hits, particles, sounds and deaths
- 2026-12-19: Shared CLAUDE.md describes the 3D files, the look and the city, ready for main
- 2026-12-19: The city, first version. New map `city` (blocks, alleys, railway) that can be picked in the lobby, and in the lab it is drawn as a foggy evening city with new town and old town, smog in place of brush, mood sliders, and trains you can ride (trains are lab only)
- 2026-12-19: people/Omie/ANIMATION.md explains how to merge, correct and add to Mixamo clips, written so any AI can follow it
- 2026-12-19: Eon's model and his pictures are on the branch, as the style to match. Old attempts are gone: the Scout, the test dummy, and the notes about realistic models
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
