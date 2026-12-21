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

- `public/gfx.js`: draws with three.js (an npm package, served from node_modules at /three/). Loads .glb assets with skinning and clip blending, still builds recipes, flat or lit, ink outline as a last pass over the picture, picking.
- `public/assets/`: finished .glb files, each with a .json of its numbers. Made by `npm run prep` (`tools/prep.js`, `tools/blender/prep.py`).
- `public/city.js`: turns any map from the generator into a city: lots, buildings, streets, railway, train, lamps. Drawing only. `KIT` at the top is where finished props replace the stand-ins.
- `public/mapgen.js`, `blocks()`: wall style `corners: 'city'`, which lays the jungle out as blocks and alleys, makes camps square and the river a straight railway. The map `city` in maps.js uses it and can be picked in the lobby, where it is still drawn the old flat way.
- `public/juice.js`: how hits feel. Sparks, trails, breaking bodies, and the flash, freeze and flinch of whoever is hit. `LIST` holds the sliders (on the effects page), `STYLE` the hit colours of each champion. Looks only. Triangles go through `R.shards()` in gfx.js.
- `public/vfx.js`: effects drawn by shaders on their own layer over the game picture, with their own glow (bloom) and tone mapping, so the city and characters keep their flat look. Eon's Q is there: the bolt, a release flash and a landing flash, its numbers in `Q` at the top, pictures in `public/vfx/`. `people/Omie/fx/make_height.js` turns image AI strokes (`people/Omie/fx/source/`) into `public/vfx/strokes.png`. What was learned making it: `people/Omie/fx/VFX_LESSONS.md`.
- Sounds: Eon's are layered from real recordings, made by `npm run sfx` from `tools/sfx/mix.json` into the pack `public/assets/eon.sfx`, see people/Omie/SOUNDS.md. They play through Cameron's sound system, and `EON` in `public/sound.js` says how loud each one is. Never use sounds ripped from other games, only listen to them for reference.
- `public/lock.js`: Servo's lock-on, drawing only. Four looks, picked on the champions page. Notes in people/Omie/designs/servo.md.
- `public/show.js`: the champions page, `/?effects` or Workshop, Champions. The real game with one champion and a dummy: play by hand or repeat one move, slow motion, the camera, the sliders for how each ability looks (Eon's Q so far) and every Feel pick and slider. The only place for those. What to press for each champion is in `plan()`.
- `fx: 1` in a champion's `look` (champs.js) gives basic attacks and hits the sparks and ribbons of juice.js. Only Eon has it, Cameron's champions keep their own effects.
- `public/models.js`, `public/anims.js`: recipes and their moves, only for the minion and map props.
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

Waiting for review: the renderer plan, people/Omie/RENDERER.md. Servo's W is on hold until its questions are answered (it may get new rules).

Eon is paused. The next champion is Servo, a laser robot arm, people/Omie/designs/servo.md. Stage 1 and 1.5 (the rules) are approved. Stage 2A (his model) and 2A.1 (version C) are approved. Stage 2B (motion and swerve drive) is approved. The animation stage is approved (recoil B is the default, A and C stay to try). Stage 3A, lock-on, is approved: C, the ground reticle, is the default, with the red optic. Stage 3B, his normal basic attack, is approved in direction. Stage 3B.1, its polish and a frame rate audit, is approved. Stage 3C, the passive (lenses that come online, charge and power down) and Q, Overload (a fan of rounds from every lens it used, one impact), is approved. Stage 2B.2, close range aiming, is done and waiting for review. Stage 3D, W, Electric shot, is done and waiting for review. Next, once approved: his passive and other effects, each a stage of its own. Next, once approved: 2C, animated abilities, then shader effects. Each stage waits for Omie's OK. Global rules from Omie: every ability has a cast time with a quick bar, spells cancel attacks, nobody attacks by themselves. Shapes may only be a few hundredths lopsided. Effects stay on the Omie branch for now. New effects are shaders in public/vfx.js, tuned on the champions page (Workshop, Champions); Omie's eye at game speed is the judge, and Omie never paints (image AI and scripts make the pictures). Every effect has a clear edge exactly where the hitbox is, glow and sparkles outside it are only decoration. The renderer may change now: the old rule to keep the game's look is lifted, but not during gameplay work. Next for effects: accurate capture (the simulation clock, real 120 frames a second for slow motion) before judging any new effect.

Later: footsteps and dust, smog that reacts, city background sound. Omie picks the city's mood and makes the first props, the train gets real rules in engine.js, and Eon gets lighter colours and his own kit.

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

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
