# League 3

A browser MOBA, three against three, with its own game server. Made by Cameron, Omie and Clug. This is the shared file. It describes what is true on `main`.

Each person also has their own: `people/Cameron/CLAUDE.md`, `people/Omie/CLAUDE.md` and `people/Clug/CLAUDE.md`. Yours is shown when you start, picked by the branch you are on. If it was not, read `people/<branch>/CLAUDE.md` before anything else. They sit in separate folders so a merge never overwrites anyone's.

## Who works where

| Branch | Who | Link |
| --- | --- | --- |
| `main` | Everyone, through pull requests only | http://162.243.232.69 |
| `Cameron` | Cameron | http://cameron.162-243-232-69.sslip.io |
| `Omie` | Omie | http://omie.162-243-232-69.sslip.io |
| `Clug` | Clug | http://clug.162-243-232-69.sslip.io |

The server follows GitHub by itself. A push is live on that branch's link in a minute or two. `main` waits until nobody is in a match.

## Rules for Claude

1. **Find your branch first** with `git branch --show-current`. Work only on that person's branch. Never commit or push to `main` or to someone else's branch. If you are on `main`, ask who you are working with and switch.
2. **Read the news.** It is shown when you start. `npm run news` shows it again: what the others changed, what they are doing now, and whether `main` is ahead.
3. **After every change, add one line** at the top of the log in `people/<branch>/CLAUDE.md`, like `- 2026-12-19: Wolves give 20 more gold`. Keep **Now** there up to date. Edit only your own.
4. **Every finished change is pushed at once.** A hook commits and pushes to the branch when you finish answering. It sends you back if the note is missing, if a script has a syntax error, or if a file looks like a password or key. Fix the cause, never work around it. Without hooks, run `npm run push`.
5. **This repo is public.** No passwords, keys, tokens or private details in any file, these included.
6. **Bring `main` in often** with `git merge origin/main`. If someone else is in the same file, say so before making a large change.
7. While something is only on your branch, write it in your own file. When it goes into `main`, put what everyone needs to know into this shared file in the same pull request.
8. Text that players read has no em dashes and uses plain words. Labels are in sentence case.

## Getting into main

Put what is new on top in `public/patch/main.json` (this pull request's number as `v` and up to five changes of a few words, then the entry before it), then open a pull request from your branch. After it is merged, everyone merges `main` into their own branch.

**Do not run the whole test suite before a push or a merge.** Run only the tests of what you changed, like `npm test kits`. GitHub runs all of them after every merge into `main` (`.github/workflows/tests.yml`) and nothing waits for it. When one fails, GitHub opens the issue "Tests are failing on main", assigned to whoever merged, and closes it once they pass again. Whoever merged last fixes it, with a new pull request.

## Running it

`npm install` once, then `npm start` and open http://localhost:8787. `npm test` plays scripted matches, checks every ability, card and map, and tests online play over a slow line, which takes a few minutes. It runs every file in `test/`, a few at a time. A failed check fails the run, a file without any check too, and `npm test kits` runs one with everything it says. `test/lib.js` is the start they share. Not using Claude? `npm run watch` pushes to your branch by itself 15 seconds after you stop editing.

## How the code fits together

`CODE.md` follows a click from the mouse through the rules to the screen, and says where to look for what.

| File | What it is |
| --- | --- |
| `public/engine.js` | Every rule: champions, minions, towers, gold, camps, bots, practice tools. No drawing and no sound |
| `public/champs.js` | Every champion, one block each: numbers, abilities, bot, sounds. The guide is at the top. The engine, the ability cards and the sliders are made from it |
| `public/boulder.js`, `public/fx/boulder.js` | Boulder, Clug's: his rules, numbers and cards, and how he looks (`W3.boulder`). `champs.js` adds him from there |
| `public/tarot.js`, `public/fx/tarot.js` | Tarot, Clug's: her rules, numbers and cards, and her stand-in effects (`W3.tarot`) and button pictures |
| `public/items.js` | The shop: every item, what it is built from, its passive or active, and where it stands. What an active does goes in `useItem()` in `engine.js` |
| `public/bots.js` | How bots think: lanes, fights, last hits, dodging, and their three difficulties (`SKILL`, at the top). Only the server uses it |
| `public/crow.js`, `public/crow/` | Rook's kit, a file for each ability. Her looks are `public/fx/crow-*.js` |
| `public/jerry.js`, `public/jerry/` | Jerry's second kit, a file for each ability. His looks are `public/fx/jerry-*.js` |
| `public/holds.js`, `/hold` | Where guns and items sit in hands, and the page to place them |
| `public/hpbars.js` | The four looks of the health bars, each with a line for mana. Picked in Settings |
| `public/chromas.js` | Rook's choice of weapon and coat. No colors on `main` |
| `public/shop.js`, `public/keys.js`, `public/pings.js`, `public/recap.js` | The shop window, the keys players can change, pings, and the recap after a match |
| `public/target.js` | The target frame: a left click on anybody shows their health, stats, items, buffs and debuffs |
| `public/mapgen.js`, `public/maps.js` | The map generator, terrain edits, drawn maps, and the maps: `train`, the one new rooms start on, `city`, `lane`, one straight lane, and `arena`, the testing room |
| `public/editor.html`, `public/maker.html` | The map editor (`/editor`): draw a map with curves, shapes and brushes. The older map maker is at `/maker` |
| `server.js` | Rooms, the 60 steps a second clock, checking commands, and what each player may see |
| `public/net.js` | The message format. The server and the page must agree on it |
| `public/online.js` | The player's side of the connection: moves your champion at once, then corrects it |
| `public/game.js` | Controls, shop, menus and lobby. Marks on the street go through `pen()` in `gfx.js`, so people stand in front of them. Bars and numbers are a flat canvas on top |
| `public/world.js` | Draws the match in 3D with `gfx.js` and `city.js`. Champions are `assets/<key>.glb`. An ability plays a move with `move(u, 'ult', .18)`, where the hit lands that many seconds later. Camps, the dummy and coins are simple shapes in here |
| `public/panel.js` | The testing tools (Tab): Practice, Numbers, Map and Effects |
| `public/page.html`, `public/ui.css` | The layout of the page, and the look of every menu |
| `public/bath.js` | The bathhouse behind the home screen |
| `public/fro.js`, `public/dangle.js` | Springy hair and the wobbling snorkel |
| `public/tips.js`, `public/icons.js`, `public/sound.js` | Ability cards, pictures and sounds |
| `public/gfx.js` | The 3D drawing (three.js), used by the game. Every material goes through `mooded()` for mood, fog and hit flashes. `pen()` draws marks on the ground, `veil()` is the fog |
| `public/city.js` | Turns a map into a 3D Japanese city. Drawing only. `towers: false` hands the towers back one by one, so one can fall |
| `public/works.js`, `public/pieces.js` | Makes the map and the city behind the page, so nothing stands still for it. `pieces.js` cuts the city up for the graphics card. Changes to `city.js` or `mapgen.js` work in both places by themselves, as long as they stay free of the page and three.js |
| `public/show.js` | The Workshop, `/?effects` (`/lab` leads there too): every champion against a dummy in slow motion, all effect and feel sliders, every finished model with its moves, the city light, ground surfaces |
| `public/fx/` | How each champion's abilities look, a file each: `clobber`, `goro`, `smokey`, `snorkel`, `servo`, `ike`, and `spells` for the summoner spells. `library.js` lists the finished effects any champion can use (slashes, dash dust, street cracks, lightning), and the Workshop shows them all. `kit.js` has the tools and the slider settings they share. `world.js` makes them and gives them `env`. A new champion gets a new file, added in `page.html` and at the end of `world.js` |
| `public/vfx.js`, `public/juice.js` | Glowing shader effects on their own layer, and how a hit feels: the flash, freeze and flinch of whoever is hit |
| `public/ground.js`, `public/glsl.js` | Any shader lying on the street under everyone, and shader functions to share. See `people/Omie/GROUND.md` |
| `public/strips.js` | Drawn shapes with crisp edges and real darks for any champion's effects: strips with a left and a right edge, one mesh for each drawing. Draw it with `VX.drawing()` in `vfx.js`. The example is `public/fx/servo-shot.js` |
| `public/servo.js`, `public/lock.js` | Servo's model and motion, made in code, the ring on his target and the arc for his longer reach |
| `public/human.js`, `public/moves/<name>.json` | Moves a humanoid while the game runs, from written poses: planted feet, hands that stay on the weapon. A champion gets it with `look: { human: '<name>' }`. Example: Beebo |
| `public/metal.js` | Metal, paint, rubber and glass for models built in code. A recipe asks for it with `shade: { metal }`. Example: `public/fx/servo-metal.js` |
| `public/fx/timeline.js` | What changes when in an effect, and its layers, so the Workshop can hold and step any moment |
| `public/models.js`, `public/anims.js` | Simple shapes and moves for the minion |
| `public/assets/` | Finished 3D models. Eon and Beebo are made with `npm run prep` (`people/Omie/PIPELINE.md`), Cameron's champions with the scripts in `people/Cameron/` |
| `deploy/` | Runs on the server. Gives every branch its own link |
| `public/perf.js`, `public/speed.js` | Where the time goes: the recorder that is always on, in the page and on the server, and the panel that shows it (F8) |
| `public/load.js` | The loading screen: a bar that names what is loading. `open()` and `arrive()` in `game.js` run it |
| `tools/bench.js` | `npm run bench`: loading, a teamfight and the rules, measured the same way every time and compared with the run before |
| `tools/push.js` | The automatic push and the news |

## Things that are easy to break

- **The engine runs in two places.** The server decides everything. The page runs the same file in client mode (`CL`) for your own champion only, and there damage, gold and deaths do nothing. New rules go in `engine.js`, never in `game.js`.
- **A new champion field that others should see** has to be added to the list in `net.js` and read back in `online.js`.
- **A new event** (`emit`) needs a case in `react()` in `game.js`. If your own champion causes it, add it to `LOCAL` in `online.js`, or it plays twice.
- **Every command from a player is checked** in `server.js` before the engine sees it. New commands need a check there.
- **Numbers belong in `TUNE`** in `engine.js`, so they show up as live sliders. Each match has its own copy, so one room never changes another.
- **Numbers on ability cards** are in `tips.js`, separate from the engine. `npm test tipcheck` compares them.
- **Effects run on the game's clock** (`env.NOW`, or `NOW` in `world.js`), never `performance.now()`, so slow motion and pause reach them.
- **Speed:** measure it in a real browser window, in Firefox as well as Chrome, with hardware acceleration on. Without it the game crawls. The counter at the top right shows frames per second (Settings turns it off). Hidden meshes cost nothing, so hide spare effects.
- **Measure, do not guess:** F8 shows what one picture, one step of the rules and the loading are made of, Copy gives it as text. `npm run bench` (Firefox) or `npm run bench chrome` takes about a minute. New work gets a name with `Perf.in('Name')` and `Perf.out()`, with no early return in between, or `Perf.span()` for something that happens once.
- **Never use a shader before it is ready.** Ask for it early (`R.ask()`, `R.prep()`, `compileAsync`) and draw with it when `R.unready()` is 0: then it loads behind the page, in Firefox too (top of `create` in `gfx.js`). Used earlier, the page stands still until every shader in the queue is done. Under the loading screen `R.dry` is on: nothing is drawn, the shaders are only asked for, four times a second. Asking more often makes Firefox stand still.
- **Shaders are most of the loading.** Firefox translates them again on every visit, one after the other. Shaders of one champion go in `OWN` in `world.js`, so they only load when he is there, one a picture. Inside a shader: no `crisp()`, `fwidth()` or `dFdx()` inside an `if` or a `for`, loops to `N * uOne` instead of `N`, and many `noise()` calls in one loop (`MANY` in `glsl.js`). What is the same in every pixel of a drawing is worked out in the page, in its `work()` or like `pieceOf()` in `tar.js`, not in the shader.
- **What an effect draws** goes on the list of items, or straight into the scene with `R.scene.add()`. Both are drawn, but only things on the list can be joined with others that look like them, which is much cheaper.
- **File addresses in the page** go through `at('assets/x.png')`. It adds the version, so browsers can keep the file until it changes.
- **An effects file that keeps lists or timers** empties them in `env.wipe.push(() => ...)`, or the last match shows up in the next one.
- **Things that fly** in `public/fx/` move with `fly()` in `kit.js`.
- **Light from effects:** `env.light({ x, y, z, r, color, power })` lights the street, houses and champions for one picture, 8 at most for everyone together. See `people/Omie/GROUND.md`.
- **Can he hit them from here?** Ask `rangeTo(u, t)` in `engine.js`, never `u.range`. A kit can add reach for one target with `stretch(u, t)` (Servo's passive).
- **An unfinished champion:** `dev: 1` in the block in `champs.js` keeps them out of the menu, bots and matches. Only the Workshop and the tests can use them.
- **An effect behind its own champion:** `VX.by(...)` in `vfx.js` says whose metal hides the next pieces.
- **An ability aimed by holding its key:** `look.swing` in `champs.js`. `tied()` in a kit says which other keys wait. Servo's E and W use them.
- **New files in `public/`** must be added to the list at the top of `server.js` and to the scripts in `page.html`.

## Menus

- `public/bath.js`: the bathhouse behind the menu. Shapes, pictures and light are all made in there, `menu()` in `world.js` puts the champions in. New champions show up by themselves. In `gfx.js`, an item with `flip` is drawn upside down under the floor, right after the same item the normal way up: that is the reflection in the wet floor.
- Ability pictures are 128 pixels and all come from `people/Cameron/icons/make.py` (Fluent Emoji, MIT).
- Interface sounds are in `public/assets/ui.sfx`: `toss`, `coin`, `loot` (gold for killing a player), `dead`, `back`. Made with ElevenLabs, packed with `python3 sfx.py ui`.
- M opens and closes the menu, also in full screen. The site runs on plain http, so the browser keeps Esc for itself there. L turns full screen on and off, in the menu and in a match (not while typing in a box).
- The testing arena removes people who are away in the fountain for 45 seconds (`AFK` in `server.js`).
- `public/ui.css` is the look of every menu, in the game and in the Workshop (`show.js`). Plain and utilitarian: flat white panels, no rounded corners, no decoration. Each color has one job, listed at the top of the file, and whatever is picked is black. `page.html` has only the layout now. The typeface is Overpass (OFL).
- A new champion needs a picture for the menus, `public/assets/face/<key>.jpg`, 176 pixels square, cut from a screenshot of the home screen. A new item needs `public/assets/item/<key>.svg`.
- Tab opens and closes the testing tools, and the browser remembers if they were open. O opens and closes the scores. An item's color in the shop comes from what it gives (`kindOf` in `game.js`).

## Champions, effects and sounds

- In a champion's block, `need` says why an ability cannot be used yet and `lit` lights its button up. The command `aim` moves `u.swing`, so an ability can follow the cursor after the key is pressed. `look.hold` is a move that loops while a champion is untouchable, with gloves flying around.
- Smokey: in `look`, `rest` lists moves for standing around, `spin` is a move that follows a `spill` zone, `shot` changes how basic attacks look.
- `public/fro.js`: springy hair. Any model with the bones froTop, froBack, froFront, froL and froR under the head gets it by itself. The feel is in `FEEL` at the top.
- `public/dangle.js`: a loose tube that wobbles. Any model with the bones snorkel0, snorkel1 and so on gets it by itself. The feel is in `FEEL` at the top.
- Snorkel's clips: `idle`, `run` (borrowed from Eon until she has her own), `attack` (pistol), `draw` (pulls the pistol from behind her back), `twirl` (shows off), `whistle` (W), `blast` (E, one hand), `soak` (first two shots of R, sniper in both hands), `ult` (sniper shot) and `flair` (breakdance). The bones `pistoltip` and `snipertip` say where the water comes out.
- Water is in `fx/snorkel.js`: `splash()`, `spray()`, the blob of her E and wet feet. The rings of her whistle are the zone `toot`, only a drawing. `wetT` on a champion means dripping, only a look. Her passive shows them to her team with `reveal()`. In a kit, `scope(u)` draws a line for a big shot while it is aimed.
- `test/snorkel-online.js` plays her over a slow line. `netcheck.js` counts the enemy's shots as yours, so give it an enemy who fights up close.
- Snorkel's sounds are ElevenLabs recordings in `public/assets/snorkel.sfx`: `paa` (basic attack) and `pe` (E) have two takes that take turns, `pq` (the second shot is the same one, a bit higher), `pqhit` (Q lands), `pw` (whistle), `pmope` (on each champion the whistle slows), `pehit` (E lands), `pr1`, `pr2`, `pr3c`, `pr3`, `pr3hit`. Packed by `python3 sfx.py snorkel` from `people/Cameron/art/snorkel/sfx/` (kept off GitHub). `pahit` and `ppump` (3 takes) are recorded too. The ElevenLabs flow is called League 3 - Snorkel sounds.
- Zones with a name (`can`, `oil`, `flame`, `ember`, `dust`, `spill`) are drawn by `zone()` and `ground()` in `world.js`, not by the plain circle in `game.js`. `Cast.spill` in `champs.js` says when each spot of Smokey's R is wet and when it burns, and both the rules and the drawing use it.
- A model with a bone whose name ends in `tip` can tell the game where that spot is (`tips` in `world.js`). Smokey's cigarette smokes from there.
- Recorded sounds can come from a pack: `smokey/ash` in `REC` (`sound.js`) is the sound ash in `public/assets/smokey.sfx`. `Snd.hum(name, spots)` is for a sound that keeps going. Call it every picture and it fades out by itself when you stop.
- Goro (key `nue`, called Nue until 2026-12-21), the fifth champion: a monkey on all fours with a snake for a tail. Q coils for a moment, then lunges like a wolf (320 units) and hurts minions and monsters on the way and bites the first champion (hitting nobody slows him for a second), W works him up (damage and healing, and his attacks hit everyone in front of him), shakes off slows on him with a short burst of speed and hurts enemies around him, E (Sting) is a circle skill shot: the tail curls over his back like a scorpion and stretches over his head onto the spot (three moves, `sting1` to `sting3`, reach 200, 300 and 400 units, the closest one plays), R (Thunderfall) is a crouch, a leap high into the sky where nothing can touch him, a moment hanging at the top, then a crash down as lightning that stuns. His lightning is drawn by `nue()` and `nuing()` in `fx/goro.js`. `test/nue.js` checks his kit. His tail bones are loose (not connected), so a move can stretch the tail by sliding each bone out along the one before (`S` in `set_tail()` in `people/Cameron/nue/engine.py`).
- `dull` in the engine slows attacks: `dull(t, by, seconds)` in a kit, read by `rate()`. It is sent to players as `dull` and `dullBy` in `net.js`.
- A kit number with the unit ' of 3' is a pick: its slider goes 1, 2, 3.
- `jump(u, where, time, height, end, arc)` in the engine can take `arc(k)` giving [how far along, how high] for its own leap shape. Nue's R uses `SKY` in `champs.js`: up fast, hang, drop like a stone.

## Match and menus

- Match sounds are Cameron's picked ElevenLabs takes in `public/assets/game.sfx`, packed by `python3 sfx.py game` from `people/Cameron/art/game/sfx/` (kept off GitHub): `no`, `buy` (3 takes), `level`, `recall`, `home` (2), `win`, `die`, `fall` (3), `buffember` and `buffflow` (the buff sound is split by buff), `blink`, `rush`, `wall`, `thump`, `fire` (3), `tower`, `warn`, `tick`, `growl` (5), `roar`, `miss` (2). The ElevenLabs flow is League 3 - Game sounds.
- `hurt`, `crash` (someone else dies) and `pew` (minion shot) are in `game.sfx` too. Every match sound is recorded now. `hurt`, `crash`, `blink`, `pew` (2 takes) and `tick` are layered mixes Cameron picked: single ElevenLabs elements (crackle, sting, glass, chime, sparkle, whoosh, click) plus a sub drop made in code, stacked on the hit.
- Auto attack is off by default (`rules.auto` in the engine, a slider under All champions). Players only hit what they click, bots still look for fights. The testing arena turns No cooldowns on for everyone who joins (`enter()` in `server.js`).
- Play together has three buttons, `#modes` in `page.html`: 2 Lane Simulation (teal, opens a match room), One Lane (teal, see below) and Practice Tool (orange, joins the testing arena), each with a small inline SVG icon. Practice room is gone from the menu, the server still knows it.
- **One Lane**, for fighting 1v1: a practice room (`lane()` in `server.js`) on the map `lane`. On each side a tower, the inhibitor tower, two nexus towers and the nexus, no jungle. You win by breaking the nexus, start at level 1 and B goes home. All testing tools work. Up to three a side. It runs corner to corner. Its walls are one simple shape, flat sides and a circle at each end, and that shape is all the rules know. `plain: 1` in a drawn map draws its edge as a low flat wall, and the houses stand back behind it, only to look at.
- **Bots in a room:** `r.bots` is how many a side they fill up to, 0 to 3. Somebody who joins later takes the place of a bot. `test/lane.js` checks both.
- New layout. Menu: everything is one column on the left, top to bottom: Play together (name and rooms), Champion (faces, abilities), then the big button right under it. Your name moved into Play together. Match: the Shop, Scores, Tools, Menu and Full buttons sit in a row on top of the minimap, the shop opens right above the ability bar, the testing tools sit at the top left corner. The camera on the home screen centers the champion in the space right of the column (`left` in `W3.menu`, no footer any more)
- Every color has one job, listed at the top of `public/ui.css`: green is only the main thing to do (the big button, ready, buy), gray every other button, black whatever is picked, red stop or enemy or losing, blue you or your team or winning, yellow gold, orange testing tools. Tabs and champion type tags are no longer colored.
- Each screen has its own line color, set by `where()` in `game.js`: the menu header edge, a slim name bar on top of the column and every section bar take it. Main menu black, lobby teal, a menu over a running match slate with the match dimmed behind, testing arena orange, match over blue for a win and red for a loss. In a match a chip at the top right says Practice alone, Testing arena or the room, and the browser tab says where you are. The testing tools have a title bar like the shop, with Practice, Numbers and Map as a row under it
- `sfx.py` (`people/Cameron/smokey/sfx.py`) keeps what a pack already holds when that sound has no take in the folder, so a pack can grow without every old take on hand.

## Bouncing off walls, for any champion

- `w.bounce(s, gap, more)` in `engine.js` turns a shot off the real line of the walls, slanted or round, and off towers as circles. True when it turned. `more` adds other round things. `w.inWall(x, y)` says if a spot is in a wall. Boulder's Q and Drunk's Q use them. Never work a bounce out from `nav`: it only knows squares of 40 units. `test/lane.js` checks the angles.

## Boulder's kit

- Q throws a boulder that bounces off walls. Q again bounces the ones inside the circle around him to the cursor, also on cooldown. W is a curved wall (zone `bouldercurve`, shape in `Boulder.wallAt` and `Boulder.curveLine`) that explodes after three bounces. E is a dash and a full circle swing that turns a boulder red, so it explodes at the first enemy for the damage of Q plus a bonus, and hitting a champion makes E ready 2 s sooner. R is a giant rock with two circles (zone `giantrock`).
- The damage of Q drops each time the same boulder hits the same target (100%, 50%, 25%, then never below 20%, sliders `qFall` and `qLeast`). `s.struck` on the boulder counts the hits on each target. A new boulder, or one E turned red, does full damage.
- A shot with `sure` runs on its owner's page too and stays until the server says it is over. The server sends it to the owner in full (`ROCK` in `net.js`) and `online.js` puts the page's one right when they differ.
- For any champion, in `champs.js`: `rings(u, mine)` draws circles on the street, `tuneCd: true` makes cooldown sliders, and `{ kit: 'q' }` in `dmg` takes the damage from sliders. The orange marker for an aimed swing in `draw()` in `game.js` is only for Clobber and Boulder.
- He is a fighter who deals his damage with abilities: fighter health and armor, basic attack reach 100. All his numbers are at the end of `public/boulder.js`.
- He has a sound for everything, picked by Clug. The attack hit, the bounce and one of the two attack swings are in `public/assets/boulder.sfx` (`people/Clug/sound/pack.js`). All others are in `public/assets/boulder2.sfx`, mixed from Cameron's sound board by `people/Clug/sound/cameron.js`: change `PICKS` there and run it. `BOULD2` in `sound.js` lists them, `BOULD` and `BOULDUP` in `game.js` say which event plays which. The event `swinghit` is his E hitting somebody, only for its sound. These take the place of the stand ins on Cameron's branch (`FILL`, `boulderfill.sfx`). A fifth number in `REC` (`sound.js`) lets a sound's pitch wander.
- His coat swings with `public/tails.js`. Settings for one model go in `OWN` there. The tune files in `tools/blender/tune/` can also have `coat`, `plant` and `face`, explained at the top of `tools/blender/moves.py`.
- A long zone can have `spots`: the other team sees it when any of them is in sight.

## Tarot's kit

- A fortune teller between support and mage. The design is in `people/Clug/designs/tarot.md`, all her numbers are sliders, `test/tarot.js` and `test/tarot-online.js` check her.
- Passive, The High Priestess: she and her allies see the ult cooldown of every enemy champion on the scoreboard. `seesUlts: 1` in a kit gives a team this, `w.ults(team)` has the list (sent as `ul`, only to that team).
- Q is one of five cards, always in this order: shield, damage, heal, slow, more damage. A tap places the first, holding goes through them (`u.taQ`), letting go places the one that is up. A card stays 4 s and does a part when it lands, the rest over time.
- W throws a card that takes 0.25 s, also to herself, and makes them untouchable and held still for 0.5 s. It goes to whoever of her team is closest within 100 units of the cursor. Burns go on (`u.fool`). E throws two cards, the line between them stuns one champion or charms more, 1.2 to 1.6 s by rank.
- Her cards are Clug's pictures (`public/assets/fx/tarot-*.jpg`), made by `people/Clug/tarot/cards.js`.
- R, Wheel of Fortune, lasts 8 s: Q is ready at once and each press places the next of the five cards, without mana (`u.taR`, `u.taN`).
- For any champion: a kit with `hold` and `let(u, c)` hears when a held key comes up (the command `let`), and `bold(t, share, seconds)` makes somebody deal more damage.

## Shields and allies, for any champion

- Every shield is its own entry in `u.shields` with its own size and time. They add up, and damage goes into the one that ends soonest. Give one with `shield(t, size, seconds)` or `ward()` in a kit. `u.shield` is only the sum, for reading. `test/shields.js` checks it.
- `pals: 'w'` in a kit sends the ally champion under the mouse with that key, as `c.id`. `per: { eStun: 'eStunUp' }` in a champion's block makes the ability card show a number for each rank.
- `node people/Clug/icons/pack.js <key>` puts a champion's pictures from `people/Cameron/icons/pics` into `public/icons.js` without Python.

## When effects meet, for any champion

- **Slows** never add up: the strongest counts, and a weaker one that lasts longer takes over after it. Attack slows (`dull`), charms and fears work the same way. The waiting ones are in `u.slows` and `u.dulls`, on the server only: whatever sets `u.slow` or `u.dull` to 0 has to clear them too.
- **Charms** slow by 50% (Charm slows by, under All champions). Somebody charmed walks around walls. `meet(list)` in a kit gives the spot where a group meets. A pink heart beats over them (`public/fx/charmed.js`).
- **Burns** run side by side: `ablaze(t, id, { by, left, dps, hot })` in a kit, never `t.burn =`. **Bursts of speed** add up: `zip(t, by, seconds, id)`, with `true` after the id for one that fades out. The same id again starts over in both.
- **Stuns** do not stop a dash or a leap, but the hit after it does not happen if they are still stunned. Knock ups, pushes, roots and charms do end a dash.
- **Knock ups:** the longest counts, and nobody acts before they land. `lift(t, up, then)` can stun for a while after the landing.
- **Held still:** `halt(u, seconds)` in a kit: no moving and nothing new, what they already started goes on.
- **Revealed:** `reveal(t, seconds)` in a kit (`u.revT`, sent as `rev`) lets the other team see somebody, unless they are invisible. See-through eyes show over them only while they would not be seen without it (`u.eyed`, `public/fx/revealed.js`).
- **Over somebody's head:** `o.mount(u, x, y, units, px, nearer)` (`mount()` in `game.js`) puts something 3D on their health bar, so it stays in place at the edges of the screen. Health bars find their own height from the model.
- `test/slows.js` and `test/stacks.js` check this.

## Summoner spells

- D and F hold summoner spells: Blink, Rush, Ignite, Heal, Barrier, Exhaust, Cleanse and Teleport (`SPELL` and `SPELLS` in `engine.js`, `summon()` runs them). Each champion has `u.spells = { d, f }`, Blink and Rush to start. Their numbers are sliders under Summoner spells in Numbers (Blink and Rush moved there from All champions).
- Picked in the menu under the champion (`spells()` in `game.js`, saved in `o.spells`, sent with the join and as `{ k: 'spells' }` in a lobby) and in the testing tools under Summoner spells (`pt` `spells`, the tool `spells` in the engine). Picking the spell the other key has swaps them. `pickSpells()` cleans any pair.
- Ignite and Exhaust need the cursor within 300 units of an enemy champion in range. Ignite is true damage every half second (`u.ign`), cuts healing (`u.cutT`, regen and every heal) and shows them. Exhaust uses the slow and `weakT`. Heal also heals the most hurt ally within reach and gives both a speed burst (the `zip` buff). Cleanse works while stunned, but not on knock ups, and makes new slows, stuns and roots shorter (`u.tenT`, `ten()`).
- Teleport: point at one of your towers, minions or other champions within 500 of the cursor. The channel is `u.port` (sent as `tp`), the landing spot a `tp` zone that everyone sees (`all`). Moving does nothing while it runs, S or the key again stops it with a 30 s cooldown, a stun or knock up stops it too.
- Particles are placeholders in `fx/spells.js`: `summonFx(e)` makes the burst when one is used (from `summon`, `portin` and `portstop` in `game.js`), `summoning()` what lingers on a champion (teleport column, Ignite embers, Exhaust dust, Barrier sparks, Heal and Cleanse motes). One glowing lump color each, `SPX`. The teleport spot (`tp` in `ground()`) sends motes up too.
- Pictures are Cameron's (`people/Cameron/icons/pics/spell.<name>.png`, kept at 256 pixels), in `ICONS` as `spell.<name>`. The sounds are stand ins (`SUMMON` in `game.js`).
- Net: `ign` and `tp` on every champion, `sp` (D times 16 plus F, in `SPELL` order, the same list is in `net.js`) in your own numbers.

## Smokey's kit

- Oil and fire: every oil zone (`oil` from W, `slick` from E) looks for fire ten times a second (`pour()` and `burning()` in his block). Fire is `flame` (oil on fire), `ember` (Q's circle), any zone with `fire` (the dragon) and the lit part of a `spill` (R). Oil on fire waits 0.06 s before it lights the next oil, so fire runs along a trail. `scorch()` gives each enemy one oil fire tick per half second.
- W cans: `u.wN` cans, `u.wR` time to the next one. The cooldown on the button only shows when both are gone. `wCans` in Numbers.
- In flames: `burn(u, t, form)` notes each of his fires on the target (`t.fires`). Two different ones within `pBoth` seconds make the burn `hot` (damage `p2`), which stays until the burn runs out. `blaze` in `net.js` tells the page, `world.js` draws the body on fire, `game.js` plays ignite when it starts.
- E: `u.eS` is 1 while pouring, 2 while he can still light it, `u.eT` counts either down. Trail spots are `slick` zones dropped every `eStep` units, drawn as oil with no ring. Trail fire is a `flame` with `half: 1`, also drawn with no ring.

## Effects

- Her Q's look (Dec 20 2026) is from Cameron's Midjourney picks: a glowing line (middle color, edge color, a tight glow, all lit by adding light) that shoots out of the gun with a fade trailing behind the front, a solid bulb of water at the front with a glow streaking back from it along the line, square drops, a flash at the gun and a crown of drops where it lands. The line is made of fixed length pieces from the front back, cut at the gun, so it never stretches. When the shot is gone the fade swallows the line and the bulb. It is in `world.js` under Snorkel's Q and every number and color is in the Effects tab.
- Her Q slows down as it flies: Q speed at the start, Q speed at the end of its range (%) and Q slows down early or late are in Numbers under Snorkel. The bot leads it at 1700.
- Her R's sniper shot uses the same water jet as her Q (`jet()` in `fx/snorkel.js`, name `r`, from the `snipertip` bone): thicker, a long bright line, splashes thrown off the sides of the line and a wet line on the street that dries in a few seconds (drawn with `pen` from `wetLines()`, called by `wetFeet()`). Each jet has the same list of settings in the Effects tab (`jetFx()`): line, front, splashes along the line, drops and flashes, wet line. Her basic attack (`a`), E (`e`, `net()`: a fan of streaks with a diamond net of water strung between them that opens as it flies, and a puddle where it lands) and the first two shots of R (`rs`, `blast()`: a fan of short streaks from the sniper and a wet fan on the street) use the same jet, each with its own settings in Effects. Her whistle (W) is `whistle()` in `fx/snorkel.js`, from Cameron's Midjourney picks: ragged glowing rings with spikes racing out to the edge, a spiky burst with an exclamation mark over her head (a card facing the camera), shards and lines flying out, and see-through blue anime sweat drops sliding down off every champion it slows (`tooted()`, from the `pmope` event). The zone `toot` itself draws nothing now. Its settings are the three Snorkel W groups in Effects.
- Her Q hit sound is Cameron's pick from round 4 (Dec 20 2026, water fastball): `pqhit1` and `pqhit2` take turns.
- The Effects tab (testing tools): how things look, from `fx()`, at the top of each champion's file in `public/fx/`. They are in the Workshop too. Only on that computer, kept in the browser (`localStorage.mobaFX`), anyone can change them, host or not. Copy gives the changed ones: bake them in as the start values in `fx()`. New effects get a line in `fx()` and are read with `F(id)`. The meshes are built again when a value changes (`fxBuild`). Whole game has Screen shake so far.
- `gfx.js`: an item can have `size: [x, y, z]` to stretch a model. The jet uses it.
- Clobber, from Cameron's Midjourney picks (Dec 20 2026), in `fx/clobber.js`: `clob(e)` takes his show events. Everything solid is one flat color: bursts (a card facing the camera) with a soft orange glow and tiny sparks, swooshes with a soft glow (`strip()`: a flat arc for hooks, a thrust straight forward for the Haymaker, one standing up and rising in the plane of the punch for the uppercut, with lines rising), shards, an orange shockwave ring on slams, and angled slivers of dust (`kick()`) when he dashes, steps or slams. `clHit()` is his basic attack. A wall stun also gets a burst. `game.js` lets `clob` draw his events instead of the flat marks.
- He breaks the street (`smash()`): the Haymaker's cracks are drawn with `pen` in the style of the crater picture (a dark dent, light broken slabs round it, dark cracks like long sharp wedges fanning out in its cone, chunks), `scarring()`. The R slam and the uppercut use Cameron's Midjourney crater, `public/assets/fx/crater.png`, multiplied onto the street (`mul` meshes in `gfx.js`). `cone.png` is no longer used. Marks stay 4 s and fade. `server.js` serves pictures in `public/assets/fx/`.
- His dust is lumpy low poly 3D clouds (`kick()`, two colors: lit tops and shadowed undersides) that puff up and shrink away behind his W step and E dash, plus little drops. The Haymaker punch itself kicks up none. His R blinks him to the target in a twinkle at both ends (`blink()`), like an instant teleport.
- Q is used three times. The first two each reset his basic attack and power up the next one (`u.qbuf`, used in `power`: a jab, then a hook, each with bonus damage and more attack speed), so a player can fit a normal punch in between. The third is the uppercut, a cone skillshot that lifts (Q uppercut reach and to each side). `u.st` counts the uses. Each powered punch has to land before the next use, then there are 4 s for it (Q time to use it again). Running out of time starts the cooldown, so does the uppercut. When damage breaks the shield of his W, his next Q is the uppercut at once, with bonus damage (`gift` and `broke` in his block), after a running cooldown. Nothing else gives it for free: not W's dodge, not R. The cone shows on the street while he winds up (`qtell`) and flashes when it hits. His gloves spark while a punch is powered. Bots time it with `wait` in his block.
- `look.snap` skips that much of a basic attack's wind up in the move, so his punch comes at once.
- Settings: Clobber groups in Effects (hit bursts, swooshes, lines shards rings and dust, ground damage).
- Goro (key `nue`): his lightning pictures are `public/assets/fx/bolt1.png` to `bolt6.png` (1 to 3 soft and pixelly, 4 to 6 sharp), `zapring1.png` and `zapring2.png` (the ring where his R lands, taking turns) and `wring.png` (his W), cut from Cameron's Midjourney sheets. `npic()` in `fx/kit.js` makes a card from one, lit by adding light. Each setting that switches a picture off (0) brings back the drawn version.
- In `fx/goro.js` with his lightning (`nue(e)`, `nuing()`), settings in Effects under Nue: bite (blood drops spurting the way he bit, a splat, a dark stain on the street), screech (wavy red rings in pieces racing out to the W edge, lines out of his mouth), lunge claws (three glowing claw streaks along his Q dash), thunderfall (a lightning trail following him through the air on his R leap, one big bolt, a crater, a blue shockwave and dust clouds bursting out from the middle). His E dust clouds also burst out from the middle (`outward()`).
- Smokey: pictures in `public/assets/fx/`: `smflame1` to `smflame5`, `smspark1` to `smspark7` (embers and stars), `smstreak1` to `smstreak3` (cigarette trail), `smfburst`, `smfring1` and `smfring2`, `smoke1` to `smoke7` (1, 2, 4, 6 puffs for fire, 3, 5, 7 wisps for the cigarette, with their own see through). Cut from Cameron's sheets. Drawn with `npic()` in `fx/kit.js` (shapes `up`, `face`, `len`, `flat`; `see` for smoke). `fire()` draws a flame picture when `sm.pic` is on, `fireRing()`, `ember()`, `smoking()`.

## New from Cameron, December 22

- **Items:** how they are built is under New from Clug, January 2. Damage from a basic attack has to say so (`basic` in the options of `damage()`), also for a champion with their own `fire`, or crit and on hit items do nothing. Bots buy from `plan` in `champs.js`: use keys that are in `items.js`, or they stop shopping.
- **Oil and tar:** Smokey's oil (`public/oil.js`) reads its material out of Servo's `tar.js` and swaps the outline. If you change `tar.js`, run `npm test oil`.
- **Shader names:** `public/blade.js` (metal, blood, dust) uses the shared functions in `glsl.js` too. A new function there must not have a name that a surface already uses, or that surface goes blank. Only a real browser shows it, the tests do not.
- **Knocks:** `ease` on a knock starts fast and slows down. Knocks move in steps of 30 units so they stop right at a wall. `on` and `done` run once a step of the game.
- **Invisible:** `hid: u => ...` in a kit hides a champion from the other team, `see` on an item in `gfx.js` draws them see through.
- **Tests that walk around** should pick the map first (`{ k: 'map', key: 'city' }`), because new rooms start on the Train map.
- **Version number above the map:** only for a branch with a file `public/patch/<branch>.json`. `node tools/push.js "a few words, a few more"` raises it.
- The details are in `people/Cameron/CLAUDE.md`.

## New from Cameron, December 23

- **Roamer** is the eighth champion: `public/fx/roamer.js` and the files it draws with (`cats`, `quake`, `ticket`, `chains`, `hex`). He has no passive yet.
- **Whole game looks:** `public/looks.js`, everything is explained at its top. Off, it costs nothing. While one is on, `gfx.js` draws solid things first and effects after. K and Shift K step through them in a match.
- **Chat:** `public/chat.js` in the page, `talk` in `server.js`, over its own line `/chat`. What people write goes on the page only as `textContent`.
- **Brush and vent smoke:** `public/fx/vents.js` draws all of it. A cloud opens only for somebody this page draws, so it never gives away a hidden enemy. Keep it that way.
- **Stunned:** `public/fx/dizzy.js` draws the chicks and rings over everyone with `u.stun`.
- **Kits:** `far(u)` names somebody only `stretch` lets them reach, `loosed(u, t, s)` changes a ranged basic attack as it leaves. An event with `sly: 1` and a `t` is not sent to its own player when they cannot see `t`.
- **Standing still after an ability:** each ability has its own number, Stands still after, in Numbers.
- **After a merge** look for leftover conflict marks in `page.html` and `world.js` too. `npm test` does not find them.

## New from Cameron, December 24

- **Drunk** is the eleventh champion, a tipsy support (a placeholder name): `public/fx/drunk.js`, her block is at the end of `champs.js`. Her R comes in two kinds, ropes or poison: a switch in Practice while you play her. `pep()` in the engine changes anybody's attack speed for a while. Models with the bones `hair0_0` and so on get swinging hair (`public/hair.js`).
- **Style 2:** abilities are drawn in style 2 from the start. The switch back to Current is in the testing tools under Practice, and in the Workshop. Clobber, Goro, Ike, Roamer, Smokey, Snorkel, Boulder, Eon and Servo have files for it, `public/fx/<champion>-cel.js`, and the summoner spells too, except Blink and Teleport. Whatever has no drawing in there keeps its current look: Tarot, Drunk (one look only) and Teleport. The hooks are in `public/fx/restyle.js`, the drawing tools in `paints.js`, how to make one in `people/Cameron/PARTICLES.md`.
- **Baked drawings:** `public/assets/fx/drawn-*.png` and `public/fx/drawn-sheets.js` come from `people/Cameron/drawn/bake.js`. Never edit them by hand.
- **Hit areas on the ground:** `public/fx/marks.js` shows where an ability hits when its own drawing does not.
- **Move click and cursor:** `public/clicks.js`, picked in Settings. Thin ring and Dot are the start, Ripple and Blade the other choices. An attack move is red.
- **Houses in front of you** fade (`public/houses.js`). J steps through the other ways.
- **On yourself:** Alt and an ability, for a kit with `pals`.
- **Coins** are in `public/fx/coins.js`. You also see the coins enemies have to catch, with a thin red circle, where you can see (`theirs()` in `server.js`, `foe` on the page's coin). What they earn is never sent.
- **Your path on the small map:** `heading()` in `game.js`.
- **Smoke** muffles everything else you hear while you stand in it: `Snd.muffle()`.
- **Workshop:** `/?effects=themes` has the effect themes, `/?effects=library` every effect by name, `/?effects=styles` the style test. `node tools/look.js` makes pictures of any effect.
- **Drunk's E twice:** E again within 0.75 s pulls back whoever the kick hit, and both ends stun for a moment (`twice`, `caught` and `reel` in her block). Her Q hurts minions too, and heals her once it has left her or bounced.
- **Champions only:** hold C and clicks and attack moves go past everybody but champions. The key is picked under Controls (`o.only` in `game.js`, `only` on an order in the engine, `test/only.js`).
- **Move speed of everyone** is one slider under All champions (`rules.move`). Minions and monsters keep their speed.
- **Ike's first kit** (he starts with his new one, see December 29): no Backstab any more. Passive Side hustle: a random 1 to 12 extra gold for each minion he last hits, 100 for a champion. W Sized up is always on once learned: three hits mark an enemy champion, his next basic attack, Q or R pops the mark for damage and a burst of move speed that fades out. Charging Q slows him less and hides him after 1.2 s. His R is a blink behind an enemy champion, or to the side the cursor is clearly on, and hits 0.1 s later (`ikeblink`). `extra(u, t)` in any kit pays gold on top of a last hit or a kill.
- **Only on Cameron's branch:** color chromas, the music, style 5, Tarot in style 2 and Teleport in style 2. Cameron's own file describes them too, but they are not on `main`.

## New from Cameron, December 29

- **Two kits for one champion:** Ike, Roamer and Snorkel start with new kits (`vKind` 2 in their numbers). The old ones are a switch away: testing tools, Practice, while you play them. In `champs.js`, `q2`, `w2` and so on are the words of the second kit, `only` says which rows and sliders belong to which, `cd2`, `pics2` and `ai2` are its cooldowns, pictures and bot. Check with `npm test ike2`, `roamer2` and `snorkel`.
- **Ike's new kit:** the three hit mark and the gold are his passive, Q is the katana, W the charge and stab, E a kick off an enemy or a dead body with a backflip, R as before, with more range and a heal.
- **Roamer's new kit:** Q also fears, W is two small slams, E is a lantern that pulls the ally who right clicks it to him with a shield (the command `grab`, `lamp`, `take()` and `grab()` in a kit).
- **Snorkel's new kit:** any ability marks a champion and the next one uses the mark up for bonus damage, W is a water balloon that leaves a slippery puddle. Her R is two shots now in both kits.
- **Shift and an ability** shows where it hits first, a left click uses it (`public/aims.js`). A new champion needs a line in `KEYS` there, or `npm test aims` fails. With a point to spend, Shift still levels up.
- **Dead champions** lie where they fell until they respawn (`fallen()` in `world.js`, `w.body(u)` in the engine).
- **Ghosted:** `ghost(t, seconds)` in a kit lets somebody walk through units and shows pale copies behind them (`public/fx/ghosted.js`, `gh` in `net.js`).
- **Splash arts:** `public/splash.js` is the list on the right of the menu. Pictures are in `public/assets/splash/`, portraits in `public/assets/face/` are cut from them with `people/Cameron/face/crop.py`. A champion without one keeps the old portrait.
- **Your face in a match:** `#mug` at the left of the bottom bar, with your level and the time until you are back.
- **An arm that reaches for a spot** while a move plays: `public/grip.js`, `env.state(u).grip`.

## New from Clug, January 1

- **Magic damage:** damage is physical (armor stops it) or magic (magic resist, `u.mr`, stops it). `magic: 1` in a champion's block makes all their abilities magic, `{ magic: 1 }` one hit or burn. Smokey, Roamer, Drunk, Boulder and Tarot deal magic damage and scale with ability power (`ap: .5` in `dmg`).
- **New stats:** `ap`, `mr`, `mpen` and `hsp` (heal and shield power), and flat armor pen `fpen` and magic pen `fmpen`. The order of all pen is in `stops()` in `engine.js`. In a kit, name the caster: `heal(t, v, u)` and `shield(t, v, s, u)`. Crits deal 200%. Life steal works only on basic attacks, unless an ability says `steals`.
- **Mana:** `mana`, `manaG`, `mreg` and `mregG` in a champion's block, and `cost: { q: [at rank 1, more per rank] }` for each ability. `w.cost(u, k)` and `w.short(u, k)` in the engine.
- **Target frame:** something new that can be on a champion gets a line in `states()` in `net.js` and in `STATES` in `target.js`, a new stat one in `stats()` in `net.js` and in `sheet()` in `game.js`.
- **Base move speed** (`ms`) is 330 for ranged champions and 340 for melee ones. A new champion gets one of the two.
- `test/stats.js`, `test/mana.js`, `test/mana-online.js` and `test/target.js` check this. The details are in `people/Clug/CLAUDE.md`.

## New from Clug, January 2

- **Items are back:** 14 tier 1 parts (400 gold), 34 tier 2 items and 6 boots (1200), 58 tier 3 items (3000), 3 to start with (400, nothing is built from them) and 2 potions (50). The names are stand ins that say what they give. Every number is a slider under Items tier 1 to 3. `WORTH` in `items.js` says what a point of each stat is worth.
- **Building:** `from: ['a', 'b']` in `items.js`, the same part twice is fine. Parts somebody owns come off the price, also parts of parts, and the new item takes their slots (`w.deal()` in `engine.js`). Parts can be owned more than once, everything else once. `boots: 1` means one pair each.
- **Potions:** `stack: 5` lets that many share one slot, `u.packs` has how many, read it with `w.count(u, k)`. Nothing else stacks.
- **Passives and actives** are in `EXTRAS`. Passives run in `wear()` (every step), `pained()` (hurt), `landed()` (basic attack hit) and `dealt()` (any damage). `u.eff` has the ones somebody owns, `u.tally` what the bag slot shows. Of two with the same one the stronger counts.
- **In a kit:** a new way to slow, stun or push an enemy has to ask `warded(t)` (Spell shield). Heal with `heal()` or multiply by `takes(t)`. Something good for an ally that is not `heal`, `shield`, `zip`, `pep` or `bold` calls `aid(u, t)`. `w.hid(u)` also covers items that make somebody invisible, and `u.statue` cannot be targeted.
- **New stats for items:** `hreg` and `breg` (% of base health and mana regen) and `msp` (% move speed). `plain: 1` on damage marks a basic attack of a minion, monster or tower.
- **Shop:** one tier at a time. The strip at the bottom shows what an item is built from and goes into, and a right click keeps it there.
- **Bots buy items:** `plan` in a champion's block is six items in order, `['msar', 'msmrten']` is armor or magic resist by who they face. An active in a plan needs a line in `PRESS` in `bots.js`. `test/botshop.js` checks it.
- `test/build.js`, `tank.js`, `power.js`, `crit.js` and `support.js` check all of it. Tests that need an item which never changes use `test/stock/items.js`. Pictures of the parts come from `people/Clug/icons/items.js`. The details are in `people/Clug/CLAUDE.md`.

## New from Cameron, January 2

- **New names:** Smokey is Jerry, Ike is Slick, Roamer is Porter, Drunk is Lush. Only what players read changed, the keys stay.
- **Rook** (key `crow`) is the twelfth champion, a marksman with a gun she has to reload. She follows the same rules as everyone: 330 move speed, magic resist, medium mana costs, physical damage. Weapon and coat are picked in the menu (`u.chroma`, `chr` in `net.js`). She starts with Quick draw (Q), Parting shot (passive) and two revolvers (R): a second gun made of light, whose shot follows each attack, 10 for each R and no limit at R's highest rank. The older kinds are switches under Practice. `second(u, t, d)` in a kit fires one more basic attack shot, for any champion, and `spirit: 1` in `holds.js` makes a held item see-through blue light (`public/spirit.js`).
- **Jerry has a second kit** and starts with it (`vKind` 2 in his numbers): oil first, fire second. It deals magic damage and scales with ability power, like his first. Tests of the first kit set `vKind` to 1.
- **Bots** are new: Beginner, Intermediate and Advanced (`skill` in `addBot`). They only know what a player would see. They keep mana for R and go home without mana. `node tools/botmatch.js` plays them against each other without a picture.
- **Bot Arena:** a tiny room, 1 against 1 with a bot (`test/duel.js`).
- **Trinket** on key 4: a circle that shows a place to your team for 10 s, in smoke too (`trinket()` in `engine.js`). Bag slots are on 1, 2, 3, 5, 6 and 7.
- **Homeguard:** everybody runs faster out of the fountain at the start and after a respawn, until they fight (`u.hg`). The fountain itself makes nobody faster: 340 for melee and 330 for ranged champions, also in the testing arena (`test/movespeed.js`).
- **Minions and towers** pick targets like in League. The rules are written above `spawnWave()` in `engine.js`.
- **Train map:** a base wall with a gate only your own team walks through (`gate` shapes), two nexus towers, baron in the top pit and the dragon in the middle.
- **Health bars** have four looks: Framed, Slash, Cutout and Plain. A new look is one block in `LOOKS`.
- The details are in `people/Cameron/CLAUDE.md`.

## New from Cameron, January 2, second round

- **Match screen:** slimmer. Eight stats are always on show, the other eight (`#more`) while the shop is open or you point at a face. Item pictures have a plate for each tier (`itemPic()` in `game.js`). Pings have no limit, and a button on the scores mutes a teammate's.
- **Shop:** the window is `public/shop.js` now. Recommended comes from `plan`, a click picks an item, a right click or double click buys it. Every item has a `name`, League's own where it does much the same. These are placeholders, the keys and numbers are Clug's as before.
- **Keys:** players can change every key under Controls. `public/keys.js` has the list. In `game.js` `k` is the start key of a job, whatever key it is on. Never write a key in a text by hand: `Keys.name('p')` in a sentence, `<kbd data-k="p">` on a button. A new key needs a row in `LIST`, or `npm test keys` fails.
- **Coins in a shared lane:** with a living teammate near, the coin of a minion nobody last hits goes only to whoever aimed a basic attack at it last, in full (`shareOut()` in `engine.js`, `test/coins.js`). Alone in a lane nothing changed. Gold catch under Numbers (`rules.gold.claim`) at 0 brings back a coin for each.
- **Pings:** `public/pings.js`, rules in `ping()` in `engine.js`, only your own team is told.
- **Recap after a match:** `public/recap.js`, counted in `u.score`. In a kit a heal has to name who gave it, or it does not count. Assists are on the scoreboard too.
- **Which ability to level next:** `LEARN` at the end of `champs.js`. A new champion needs a line there, or `npm test advise` fails.
- **First minions** come after 20 s (`rules.firstWave`), camps and gold over time start later too. Tests that need minions early set it.
- **Bot champions** can be picked in the lobby (`picks` in `server.js`).
- **Hidden while hitting:** a basic attack on a monster no longer shows you to the other team (`shows()` in `engine.js`).
- The details are in `people/Cameron/CLAUDE.md`.

## Decided so far

- The look: stylized low poly 3D at full resolution, with an ink line around characters. Match `people/Omie/designs/eon/model.png`, prompts are in `people/Omie/designs/style.md`.
- The map becomes a Japanese city: streets, alleys, smog for brush, and a railway down the middle. The map `city` (`corners: 'city'` in the generator) has the layout. Trains are not in the game yet. See `people/Omie/designs/city.md`.
- A minion you last hit pays you at once. A minion that dies near you (1.5 times your attack range) by someone else's hand throws a coin near you, and standing on it when it lands earns its gold. Several at once land together as one catch. This is the game's own idea, so protect it.
- Minions give up when pulled away from their lane.
- Every champion has mana.
- One pit: the dragon first, then baron from 10 minutes. One buff camp a side, switching between two buffs.
- Towers reach 600. The main map has 1400 units of extra middle.
- Twelve champions: Boulder, Clobber, Eon, Goro (key `nue`), Jerry (`smokey`), Lush (`drunk`), Porter (`roamer`), Rook (`crow`), Servo, Slick (`ike`), Snorkel and Tarot (a working name). Files, code and the notes above keep the old names. Servo has no sounds yet (people/Omie/designs/servo.md). Tarot has one move (her idle) and no sounds. Her cards have pictures, her other effects are simple shapes, and her numbers are first guesses. Jerry's, Rook's and Goro's damage and cooldowns are first guesses. Eon has stand-in abilities until Omie gives him his own. The older test champions are gone from `main` and kept on `cameron-legacy`. Never add Riot's characters, art or sounds.
- Beebo, a small guy with a bat, is unfinished and only in the Workshop: one basic attack, no abilities yet (`people/Omie/designs/beebo.md`).
- Auto attack is off: a champion standing still only hits what you click. Bots still fight on their own.
- Champions walk through all units for now. Turn it off with Walk through units under All champions in Numbers.
- Every branch except `main` opens in the testing arena.
