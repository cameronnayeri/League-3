# cameron-experimental's CLAUDE.md

A side branch of `Cameron`, started on 2026-12-20 from commit d42dac7, with everything up to e2fb7c2 merged in. Read `people/Cameron/CLAUDE.md` too: how Cameron works, his champions and his files are all in there and still count. Keep that file as it is on this branch, so going back into `Cameron` never clashes.

## What this branch is for

One big pass over how the whole game feels and how easy it is to use. Where there was no clear answer, the choice was what League of Legends players already have in their hands, while the look, the coins and the city stay this game's own.

## Rules here

- Push only to `cameron-experimental`. It goes into `Cameron` when Cameron says so. Nothing goes from here to `main`.
- The champions' damage, ranges and cooldowns are the same as on `Cameron`. Only the rules listed below changed.

## Now

Cameron tries it and says what stays.

## What is different on this branch

- `public/hud.js` is new: pings, aiming shapes, teammates, buffs, the going home and coming back bar, the score table. `game.js` calls it, it knows no rules.
- Its styles are in `public/ui.css` under On this branch.
- In a champion's block, `show` gives the shape of each ability for aiming. A new champion needs it, the guide at the top of `champs.js` says how.
- New events: `help` (you helped with a kill), `recap` (what killed you), `first` (first wave). `slain` also carries `first`, `multi`, `spree`, `end` and `ace`.
- New command `undo` for the shop. New message `ping`, sent by the server to your own side only, at most five in a row.
- `w.pit()` says when the pit opens next. `u.by` is who hurt a champion lately, `rules.credit` is for how long that counts.
- In `world.js`, `corpse()` makes people fall over, and the frame takes `hover` (red outline) and `grey` (while you are dead).

## Log

Newest first.

- 2026-12-20: Fixed the end of a match: the version before this one never reached the score table
- 2026-12-20: The nexus goes up in four blasts with the camera on it, quick hits add up in one number, and test/feel.js checks the new rules
- 2026-12-20: Brought in Cameron's new menus (his branch at e2fb7c2). Everything here now uses their look, his champion portraits (little map, teammates, scores) and item pictures
- 2026-12-20: Pings for your own side. Hold G (or Alt and click) and pull toward Danger, On my way, Need help or Enemy missing, or let go for Look here. V is Danger at once. They show on the street, on the little map and with a sound
- 2026-12-20: New option: hold an ability key to see its real size on the street, let go to use it, right click to cancel. Off by default
- 2026-12-20: Helping with a kill counts. Everyone who hurt them in the last 10 seconds shares half the kill gold and gets experience, and a kill by a tower or a minion goes to whoever hurt them last
- 2026-12-20: Towers really hit harder with every shot in a row now. Before, hitting a champion under their tower started the count over each time, so a dive never got more dangerous
- 2026-12-20: An ability pressed just before it was ready goes off when it is. Before, the press was swallowed and went off after your next ability, at the old spot
- 2026-12-20: Dying: people fall over instead of vanishing, the picture goes grey, and a bar counts down with a list of what killed you
- 2026-12-20: Fights read better: lost health stays pale for a moment, big hits are bigger numbers beside the target, damage you take is red, stuns and slows are named with a bar, the enemy under the cursor has a red outline, and the screen edge turns red when you are low
- 2026-12-20: Teammates with health and respawn time on the right, kills and the dragon timer along the top, faces, your path and pings on the little map, buffs with their time over the ability bar, and a score table with helped, gold, items and respawn times. It also shows when a match ends, while the camera goes to the nexus
- 2026-12-20: Shop: Undo, a tag on what to buy next, and items are only sold while the shop is open. One click on an item used to sell it
- 2026-12-20: Camera: wheel zooms, arrow keys and middle drag pan, the edge has no jerk, F1 is you, F2 and F3 are teammates, and speed and distance are options
- 2026-12-20: Keys: Ctrl levels abilities like Shift does (the browser asks before Ctrl W closes a match), H stops like S, ` only lets you click champions, attack move works on the little map, and A can attack move without a click
- 2026-12-20: Started from Cameron at d42dac7
