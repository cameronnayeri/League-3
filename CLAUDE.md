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
| `public/world.js` | Draws the match in 3D with `gfx.js` and `city.js`. Champions are `assets/<key>.glb`. An ability plays a move with `move(u, 'ult', .18)`, where the hit lands that many seconds later. Camps, the dummy, coins and the boxing ring are simple shapes in here |
| `public/panel.js` | The practice panel: Practice, Numbers and Map |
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

## Decided so far

- The look: stylized low poly 3D at full resolution, with an ink line around characters. Match `people/Omie/designs/eon/model.png`, prompts are in `people/Omie/designs/style.md`.
- The map becomes a Japanese city: streets, alleys, smog for brush, and a railway down the middle. The map `city` (`corners: 'city'` in the generator) has the layout. Trains work only in the lab so far. See `people/Omie/designs/city.md`.
- Last hits throw gold near you. Standing on it when it lands earns the bonus. This is the game's own idea, so protect it.
- Minions give up when pulled away from their lane.
- No mana for now.
- One pit: the dragon first, then baron from 10 minutes. One buff camp a side, switching between two buffs.
- Towers reach 600. The main map has 1400 units of extra middle.
- Two champions for now: Clobber and Eon. Eon has stand-in abilities until Omie gives him his own. The older test champions are gone from `main` and kept on `cameron-legacy`. Never add Riot's characters, art or sounds.
- Champions walk through all units for now. Turn it off with Walk through units under All champions in Numbers.
- Every branch except `main` opens in the testing arena.
