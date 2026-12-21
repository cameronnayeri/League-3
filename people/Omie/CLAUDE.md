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
- `public/fx/`: effects made in Effekseer, one file each, with their pictures in `tex/`. `public/fx.js` plays them, and `EFFECTS` at the top of world.js says which one plays when. What has no file there still uses juice.js. How to make one: people/Omie/EFFECTS.md. `npm run fx` splits them into layers with the other team's colours, in `layers.pack`, the only file the game reads. `tune.json` holds the slider settings everyone gets. `tools/fx-make.py` is the recipe they came from. The player itself is in `public/effekseer/` (MIT licence).
- Sounds: Eon's are layered from real recordings, made by `npm run sfx` from `tools/sfx/mix.json` into the pack `public/assets/eon.sfx`, see people/Omie/SOUNDS.md. They play through Cameron's sound system, and `EON` in `public/sound.js` says how loud each one is. Never use sounds ripped from other games, only listen to them for reference.
- `public/show.js`: the effects page, `/?effects` or Workshop, Effects. The real game with one champion and a dummy: play by hand or repeat one move, slow motion, the camera, sliders and own pictures for each layer of an effect, and every Feel pick and slider. The only place for those. What to press for each champion is in `plan()`.
- `fx: 1` in a champion's `look` (champs.js) gives basic attacks and hits the sparks and ribbons of juice.js. Only Eon has it, Cameron's champions keep their own effects.
- `public/models.js`, `public/anims.js`: recipes and their moves, only for the minion and map props.
- `public/lab.html` at `/lab`: Models (numbers, clips, game camera) and City (mood, streets, trains, run around).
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

Eon's feel, judged by Omie on the live link. All of main is in, and Cameron's champions stay as Cameron made them. Global rules from Omie: every ability has a cast time with a quick bar, spells cancel attacks, nobody attacks by themselves. Shapes may only be a few hundredths lopsided. The effects page (Workshop, Effects) has versions to pick from (run, Q shot, sounds) and a button that shows the hit areas. Omie sends back what Copy gives, and the winners become the standard (first in PICKS in juice.js). Effects stay on the Omie branch for now, not in main. New effects are made as shaders in three.js, in the effects sandbox (/fx-sandbox, code in people/Omie/fx/sandbox), with glow (bloom) and lit ground, in phases: 1 sandbox, 2 the bolt (one quad, the look made in its shader, sliders), 3 lights on the world, 4 into the game behind a toggle. Stop after each phase for Omie. Omie's eye at game speed is the judge. Effekseer stays only for what already works. Every effect has a clear edge exactly where the hitbox is, glow and sparkles outside it are only decoration. Use a painting whole and in its own shape, never chopped up or squashed much. Pictures in public/fx/tex need sizes like 128, 256, 512, anything else looks rough. Now: the bolt's inside comes from a strip picture (script made, Omie does not paint). Current best is fx/q/oval.json. Waiting on the other AI's answer about a system for about 40 effects (brief in Omie's Downloads, q_handoff). Phase 4 (into the game) waits until then. The Night sky Q stays in the game until Omie approves the new one. Next: effects for basic attacks, W and R, and recordings for everyone else's sounds. The attack moves are hand typed key poses, a better version can come from Cascadeur.

Later: footsteps and dust, smog that reacts, city background sound. Omie picks the city's mood and makes the first props, the train gets real rules in engine.js, and Eon gets lighter colours and his own kit.

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

- 2026-12-21: Art direction round on the strands bolt. Omie's picks 7 and 13 are kept exactly as fx/q/base_7 and base_13. New sliders, all off by default: Head shape (thinner, pointed leaning front, back fading into the strands, strands showing through, outline wobble, smaller brightest spot) and on the strands (width, opacity, edge feathering, brightness changing along each one, highlights that come and go, softer wearing away, and a soft wider layer of each strand underneath). Eight versions to compare in fx/q/art_7A to art_13D
- 2026-12-21: Omie picked D (ages in place) as the base. Omie's ChatGPT braids and brushstrokes are in fx/q/source, and fx/q/make_height.js (plain Node) turns them into height fields: round strokes, brightest on the spine, zero at the edge, braids tiling, strokes straightened. The bolt can take its highlights from the top of that height, start each cast somewhere else on a braid, or draw finite strands: a few separate strokes born along the path, each making part of a turn, all from a seed (Bolt strands sliders). To pick from: fx/q/braid_1 to 5 and seed_1 to 12
- 2026-12-21: The bolt can keep its strip at a fixed width with the outline only masking it, and can age in place: strokes stay on the ground, wear away by how long ago the head passed, the trail grows from Eon and finishes ageing where it lands. Four versions to pick from, fx/q/grid_A to grid_D.json
- 2026-12-21: Fixed the sandbox ground glow, which never showed: wrong blending and sitting under the street. Every preset in fx/q now holds all its settings, old unused ones removed, and ground glow 0 so nothing looks different
- 2026-12-20: One change to try on the three tone Q: the teal fill between the strokes (Backing) down from 0.85 to 0.2, so the gaps are see-through like the reference. In fx/q/oval_lessfill.json, oval.json unchanged
- 2026-12-20: Omie liked the frame by frame fixes less, so fx/q/oval.json is back to the three tone version. The fixes are kept in fx/q/oval_fixed.json to compare
- 2026-12-20: Eon's new Q, closer to the reference frame by frame: longer and slimmer, full length from the first frame (Grows to full length in), less glow, and thin swirling bright lines inside from a new script strip, Strip5 (make_strip.py can now take its own bands). In fx/q/oval.json
- 2026-12-20: The bolt has a third tone: bright strokes where the two sliding strip copies agree, curling around the dark eye, and only the first copy shapes the eye so the second no longer fills it in (Bright stroke colour, cut and amount). In fx/q/oval.json
- 2026-12-20: The bolt can be one football-shaped oval from tip to tail (Oval shape sliders), head and trail in one colour, with a darker teal eye moving inside. New script strip Strip4 with bigger eyes. Settings in fx/q/oval.json (/fx-sandbox?name=oval)
- 2026-12-20: The bolt can be drawn at a lower resolution than the game (Effect resolution slider), which makes it soft and a little smeared like painted effects. It now tears apart only near the end. Omie's saved shape with softer resolution, bluer colours and wider body is in fx/q/soft.json (/fx-sandbox?name=soft)
- 2026-12-20: The bolt's inside now comes from a picture: a swirl strip (people/Omie/fx/q/tex/Strip1 to 3, made by make_strip.py, plain Python) in two copies sliding back at different speeds, cut into strokes, on a solid backing with a solid head and one hot spot. Premultiplied alpha instead of pure adding, so it keeps its colour and dark gaps on the night street. Strands, core line, blur and the old erosion are gone. Starting values in fx/q/strip.json (/fx-sandbox?name=strip), and a Reload textures button for repainted strips
- 2026-12-20: The bolt morphs: its outline bulges, pinches and bends as it flies (Bolt morphing sliders). The holes from erosion now travel and turn with the spiral, the strands break up and vary, and a blur softens the inside without spreading past the outline (Blur inside the outline). match.json is tuned as one morphing shot
- 2026-12-20: The bolt has twisting strands (like a rope seen from the side, turning fast as it flies) and a soft head glow, each with sliders. match.json is tuned with them, at the Ezreal Q's size measured against the character
- 2026-12-20: The bolt's settings tuned toward the Ezreal Q recording, kept in people/Omie/fx/q/match.json (open /fx-sandbox?name=match). Each layer of the bolt can use a different noise picture (soft big blobs instead of fine grain), and its tip softens like its sides, no hard front
- 2026-12-20: The bolt lights up the world in the effects sandbox: a light that flies with it, a glow on the ground under it, a flash of light on the hit, softening where it meets the ground and walls, and a target that flashes in the bolt's colour, flinches, with a small screen shake. A hit flash can now have a colour (flashColor on an item in gfx.js, white as before when not given)
- 2026-12-20: The bolt in the effects sandbox: Eon's new Q as one flat piece that faces the camera, its whole look drawn by a shader (people/Omie/fx/toolkit.glsl and sandbox/bolt.js): a rounded cap flowing into a tail, swirling noise, a white core, a colour ramp, and it tears apart at the end. Every part has a slider, and Show: Both flies the old Q beside it. Not in the game yet
- 2026-12-20: Effects sandbox at /fx-sandbox: the arena street, Eon and the game camera, drawn with glow, with a test shot flying at the Q's real speed, sliders and a Save button that only works on your own computer. gfx.js can draw into another picture (only the sandbox uses it), and world.js can light the ground (off in the game). New dependency: lil-gui
- 2026-12-20: Effects move to real 3D. Eon's Q as a starting file to tune in the Effekseer editor: 3D shapes that spin, streaky textures sliding over them, a glow and crumbs left behind (people/Omie/fx/q, made by its make.py, textures from Effekseer's CC-0 samples). Not in the game yet
- 2026-12-20: Eon's Night sky Q is one piece now: the whole painting from tip to tail, a crisp white edge without a blue band around it, and a sky that flows inside. All its pictures are sharper
- 2026-12-20: Eon's Q is new from start to end, made from Omie's own paintings: a blade of night sky that stretches out of the bow, sheds stars, and shatters into smaller blades that fly on past the target. It is the standard look now, the same for both teams. Hit effects are drawn in front of the body, so they can be seen. The steps for making more are in people/Omie/EFFECTS.md
- 2026-12-20: Eon's Q stays visible for its whole flight. The shot itself used to vanish after 10 frames and only its trail flew on
- 2026-12-20: Three painted looks for Eon's Q to choose from on the effects page: Night sky, Brush and Comet, cut out of Midjourney pictures. New tools/fx-cut.js cuts a painted shape out of a plain background in full colour, with a copy for the other team. Only the shot for now, the release and the hit follow the look that wins
- 2026-12-20: Every layer of Eon's Q and E effects has sliders on the effects page (on or off, size, width, length, strength, speed), and you can try your own painted picture in it. Eon's Q is thicker. Your yellow attack timer stays visible and keeps filling while you cast, and a spell no longer adds a wait before the next attack (slider still there). Sounds made by code are gone where a recording exists, for all champions. The Shapes and Moves pages are gone from the workshop
- 2026-12-20: Eon's Q flies at one height, so it no longer looks like it curves (his W too). It has a new look called Light: a thin edge, colour that thins out toward the tail, a sharper hit. The old one is Solid blue on the effects page. No more twitch after landing from E: a finished move now holds its last pose while it fades, for every champion
- 2026-12-20: The effects page opens with you playing. Every key or button casts once, and a move only repeats if you pick On repeat
- 2026-12-20: On the effects page you can play by hand: click or tap the ground, or press a key, and the champion is yours, with almost no cooldowns. On repeat gives it back
- 2026-12-20: The Feel tab is gone from the testing tools. Its picks and sliders are on the effects page, next to the moves. That page starts at match distance, the wheel zooms, Run is a move too, and it fits a phone
- 2026-12-20: Every ability with a cast time fills a quick blue bar under the health bar, for everyone, and it blinks white when it goes off. Eon's Q and hit star are straight now, with only a hint of unevenness. New effects page (Workshop, Effects, or /?effects): any champion repeats any move, in slow motion and up close
- 2026-12-20: Brought in all of main: Smokey, Snorkel, the new Clobber, the bathhouse, the new menus and the sound packs. Eon's sounds are a pack too now (assets/eon.sfx). Feel is a tab in the testing tools. Hit flashes, flinches, draining health bars and the new attack rules count for everyone, Cameron's champions keep their own effects
- 2026-12-20: Champions no longer attack by themselves when idle (slider: Attack by themselves when idle). A spell cancels the attack, and the next one starts a moment after it. Skill shots hit a body at 80 percent of its size (slider), and Eon's Q and W are narrower and drawn at the size they hit. Eon's E has no bolt, he jumps and is suddenly landing. New run, bigger attacks, solid Q, drier sounds without ringing. Feel in the practice panel has versions to pick from and shows hit areas
- 2026-12-20: Eon's sounds are now layered from real recordings (Kenney, free for any use) instead of made by code. Change them in tools/sfx/mix.json and run npm run sfx, see people/Omie/SOUNDS.md
- 2026-12-19: Eon attacks with his whole body: a small bow of light held flat like a crossbow, two basic attacks that take turns, and his own deep lunge for Q. Moves now last as long as the real wind up, so they no longer play in slow motion
- 2026-12-19: Eon's Q is dimmer, with a dark outline and a lopsided splinter of a star. E leaves sparkles behind and no line. His sounds are softer and lower until there are real recordings
- 2026-12-19: Eon's Q looks like light instead of flat cut out shapes: soft flares, a glowing trail with wisps, colours that shift from white to blue to violet, stardust and twinkles that stay a moment after the hit
- 2026-12-19: Eon's Q has new effects made in Effekseer, a free effects editor: a star at the bow, a spear of light with a trail, and a star burst with shards on the hit, in blue and red. New: public/fx, public/fx.js, public/effekseer, npm run fx. Only on Omie for now (people/Omie/EFFECTS.md)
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
