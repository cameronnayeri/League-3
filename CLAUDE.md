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

Run `npm test`, then open a pull request from your branch. After it is merged, everyone merges `main` into their own branch.

## Running it

`npm install` once, then `npm start` and open http://localhost:8787. `npm test` plays scripted matches, checks every ability, card and map, and tests online play over a slow line. Not using Claude? `npm run watch` pushes to your branch by itself 15 seconds after you stop editing.

## How the code fits together

| File | What it is |
| --- | --- |
| `public/engine.js` | Every rule: champions, minions, towers, gold, camps, bots, practice tools. No drawing and no sound |
| `public/champs.js` | Every champion, one block each: numbers, abilities, bot, sounds. The guide is at the top. The engine, the ability cards and the sliders are made from it |
| `public/mapgen.js`, `public/maps.js` | The map generator, terrain edits, and the two maps: `city`, the one people play, and `arena`, the testing room |
| `server.js` | Rooms, the 60 steps a second clock, checking commands, and what each player may see |
| `public/net.js` | The message format. The server and the page must agree on it |
| `public/online.js` | The player's side of the connection: moves your champion at once, then corrects it |
| `public/game.js` | Controls, shop, menus and lobby. Marks on the street go through `pen()` in `gfx.js`, so people stand in front of them. Bars and numbers are a flat canvas on top |
| `public/world.js` | Draws the match in 3D with `gfx.js` and `city.js`. Champions are `assets/<key>.glb`. An ability plays a move with `move(u, 'ult', .18)`, where the hit lands that many seconds later. Camps, the dummy and coins are simple shapes in here |
| `public/panel.js` | The testing tools (O): Practice, Numbers and Map |
| `public/page.html`, `public/ui.css` | The layout of the page, and the look of every menu |
| `public/bath.js` | The bathhouse behind the home screen |
| `public/fro.js`, `public/dangle.js` | Springy hair and the wobbling snorkel |
| `public/tips.js`, `public/icons.js`, `public/sound.js` | Ability cards, pictures and sounds |
| `public/gfx.js` | The 3D drawing (three.js), used by the game and the lab. `pen()` draws marks on the ground, `veil()` is the fog |
| `public/city.js` | Turns a map into a 3D Japanese city. Drawing only. `towers: false` hands the towers back one by one, so one can fall |
| `public/lab.html` | The model lab at `/lab`: try finished characters, the city and the train. The game's tabs Models, City, Shapes and Moves open it |
| `public/models.js`, `public/anims.js` | Simple shapes and moves for the minion and props in the lab |
| `public/assets/` | Finished 3D models. Made with `npm run prep`, see `people/Omie/PIPELINE.md` |
| `deploy/` | Runs on the server. Gives every branch its own link |
| `tools/push.js` | The automatic push and the news |

## Things that are easy to break

- **The engine runs in two places.** The server decides everything. The page runs the same file in client mode (`CL`) for your own champion only, and there damage, gold and deaths do nothing. New rules go in `engine.js`, never in `game.js`.
- **A new champion field that others should see** has to be added to the list in `net.js` and read back in `online.js`.
- **A new event** (`emit`) needs a case in `react()` in `game.js`. If your own champion causes it, add it to `LOCAL` in `online.js`, or it plays twice.
- **Every command from a player is checked** in `server.js` before the engine sees it. New commands need a check there.
- **Numbers belong in `TUNE`** in `engine.js`, so they show up as live sliders. Each match has its own copy, so one room never changes another.
- **Numbers on ability cards** are in `tips.js`, separate from the engine. `node test/tipcheck.js` compares them.
- **New files in `public/`** must be added to the list at the top of `server.js` and to the scripts in `page.html`.

## Menus

- `public/bath.js`: the bathhouse behind the menu. Shapes, pictures and light are all made in there, `menu()` in `world.js` puts the champions in. New champions show up by themselves. In `gfx.js`, an item with `flip` is drawn upside down under the floor, right after the same item the normal way up: that is the reflection in the wet floor.
- Ability pictures are 128 pixels and all come from `people/Cameron/icons/make.py` (Fluent Emoji, MIT).
- Interface sounds are in `public/assets/ui.sfx`: `toss`, `coin`, `loot` (gold for killing a player), `dead`, `back`. Made with ElevenLabs, packed with `python3 sfx.py ui`.
- M opens and closes the menu, also in full screen. The site runs on plain http, so the browser keeps Esc for itself there.
- The testing arena removes people who are away in the fountain for 45 seconds (`AFK` in `server.js`).
- `public/ui.css` is the look of every menu, in the game and in the workshop (`lab.html`). Plain and utilitarian: flat white panels, no rounded corners, no decoration. Each color has one job, listed at the top of the file, and whatever is picked is black. `page.html` has only the layout now. The typeface is Overpass (OFL).
- A new champion needs a picture for the menus, `public/assets/face/<key>.jpg`, 176 pixels square, cut from a screenshot of the home screen. A new item needs `public/assets/item/<key>.svg` and its key in `ART` in `game.js`. Without one it shows two letters.
- Tab opens and closes the testing tools, and the browser remembers if they were open. O opens and closes the scores. An item's color in the shop comes from what it gives (`kindOf` in `game.js`).

## Champions, effects and sounds

- In a champion's block, `need` says why an ability cannot be used yet and `lit` lights its button up. The command `aim` moves `u.swing`, so an ability can follow the cursor after the key is pressed. `look.hold` is a move that loops while a champion is untouchable, with gloves flying around.
- Smokey: in `look`, `rest` lists moves for standing around, `spin` is a move that follows a `spill` zone, `shot` changes how basic attacks look.
- `public/fro.js`: springy hair. Any model with the bones froTop, froBack, froFront, froL and froR under the head gets it by itself, in the game and the lab. The feel is in `FEEL` at the top.
- `public/dangle.js`: a loose tube that wobbles. Any model with the bones snorkel0, snorkel1 and so on gets it by itself, in the game and the lab. The feel is in `FEEL` at the top.
- Snorkel's clips: `idle`, `run` (borrowed from Eon until she has her own), `attack` (pistol), `draw` (pulls the pistol from behind her back), `twirl` (shows off), `whistle` (W), `blast` (E, one hand), `soak` (first two shots of R, sniper in both hands), `ult` (sniper shot) and `flair` (breakdance). The bones `pistoltip` and `snipertip` say where the water comes out.
- Water is in `world.js`: `splash()`, `spray()`, the blob of her E and wet feet. The rings of her whistle are the zone `toot`, only a drawing. `wetT` on a champion means dripping: the other team sees them, set by her passive. In a kit, `scope(u)` draws a line for a big shot while it is aimed.
- `test/snorkel-online.js` plays her over a slow line. `netcheck.js` counts the enemy's shots as yours, so give it an enemy who fights up close.
- Snorkel's sounds are ElevenLabs recordings in `public/assets/snorkel.sfx`: `paa` (basic attack) and `pe` (E) have two takes that take turns, `pq` (the second shot is the same one, a bit higher), `pqhit` (Q lands), `pw` (whistle), `pmope` (on each champion the whistle slows), `pehit` (E lands), `pr1`, `pr2`, `pr3c`, `pr3`, `pr3hit`. Packed by `python3 sfx.py snorkel` from `people/Cameron/art/snorkel/sfx/` (kept off GitHub). `pahit` and `ppump` are still made by the page. Cameron has picked all the others. The ElevenLabs flow is called League 3 - Snorkel sounds.
- Zones with a name (`can`, `oil`, `flame`, `ember`, `dust`, `spill`) are drawn by `zone()` and `ground()` in `world.js`, not by the plain circle in `game.js`. `Cast.spill` in `champs.js` says when each spot of Smokey's R is wet and when it burns, and both the rules and the drawing use it.
- A model with a bone whose name ends in `tip` can tell the game where that spot is (`tips` in `world.js`). Smokey's cigarette smokes from there.
- Recorded sounds can come from a pack: `smokey/ash` in `REC` (`sound.js`) is the sound ash in `public/assets/smokey.sfx`. `Snd.hum(name, spots)` is for a sound that keeps going. Call it every picture and it fades out by itself when you stop.

## Decided so far

- The look: stylized low poly 3D at full resolution, with an ink line around characters. Match `people/Omie/designs/eon/model.png`, prompts are in `people/Omie/designs/style.md`.
- The map becomes a Japanese city: streets, alleys, smog for brush, and a railway down the middle. The map `city` (`corners: 'city'` in the generator) has the layout. Trains work only in the lab so far. See `people/Omie/designs/city.md`.
- Last hits throw gold near you. Standing on it when it lands earns the bonus. This is the game's own idea, so protect it.
- Minions give up when pulled away from their lane.
- No mana for now.
- One pit: the dragon first, then baron from 10 minutes. One buff camp a side, switching between two buffs.
- Towers reach 600. The main map has 1400 units of extra middle.
- Four champions: Clobber, Eon, Smokey and Snorkel. Smokey's damage and cooldowns are first guesses. Eon has stand-in abilities until Omie gives him his own. The older test champions are gone from `main` and kept on `cameron-legacy`. Never add Riot's characters, art or sounds.
- Champions walk through all units for now. Turn it off with Walk through units under All champions in Numbers.
- Every branch except `main` opens in the testing arena.
