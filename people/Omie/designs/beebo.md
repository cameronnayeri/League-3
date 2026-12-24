# Beebo

A tiny, anonymous, deadly serious explosives expert. The name is a placeholder: it is written once, as `title` in `tools/blender/tune/beebo.json`. The key `beebo` stays.

Stage 1 (model, shading, rig, eyes) is approved: look C. Stage 2 (bat, satchel, stances, idle, run, transitions) is built. The motion pass (steady carry, strut, one real basic attack with effect and sound) waits for Omie. He is only in the Workshop: `dev: 1` in `champs.js` keeps him out of the menu, bots and matches. Q (the bomb) and W (the bat) are a first try, below. E, R and the passive are not made. Pictures and films are in `beebo/`.

## Look at him

`npm start`, open http://localhost:8787/?effects, press **Beebo** in the row of champions at the top. Only his things show on his page. Sections open and close, and everything you change is remembered in that browser, his face too.

- **Watch him**: ten scenes, such as Standing, Run, Attack, Start and stop, Sharp turns, Run attack run. The bar is the timeline: drag it to hold any moment. The red lines are contacts. Pause, one picture back or on, To the contact, 1/10 to normal speed.
- **Play him yourself**: right click to run and attack the dummy. His own rules (`beebo` in `champs.js`), at level 1. Switches for the wind up (200, 240, 280 ms), attacks a second (0.75, 1.5, 2.5), how long the bat sticks when it hits (0 or 33 ms), a dummy that stands or walks, and how far away it is.
- **Ready stance**: The Batter, The Delinquent (he starts in this one), The Little Heavyweight, or all three side by side. He always runs with the bat on his shoulder, the trailing run is gone.
- Sliders: move speed, wind up, time between attacks, bat length and thickness, where the hands hold it, where the satchel hangs and how it swings, how heavy the helmet, bat and body feel, how long each change takes.
- Look from: as in a match, match angle close, front, three quarter, side, rear, top. The wheel zooms.

## The bomb and the bat

The heart of his kit, first try 2026-12-24, only in the Workshop. Rules in `public/beebo.js`, looks in `public/fx/beebo.js`, test in `test/beebo-bomb.js` (`say` prints what every moment does).

- **Q** tosses a lit bomb up in front of him, always the same way. It lands, lies there and blows up when the fuse ends.
- **W** swings the bat. The bomb flies the way it is from his body, not to the cursor, so he aims by walking around it.
- **How high the bomb is when the bat gets there** decides the rest. Too early: nearly straight up, and it can be hit again when it comes down. A little early: a home run over walls and heads, about 1500 far, with a bigger blast. At bat height: straight, very fast, into anything, walls too. Too late: it slides along the street and bounces off walls.
- It is one curve, not four moves: `strike()`. The times with today's numbers: straight up until 1.1 s after the toss, home run for about 0.12 s, straight for about 0.12 s, then the slide.
- With no bomb near, W hits whoever is in front of him and pushes them back.
- Two rings on the street meet when the bomb is at bat height. Their color says what a swing would do now.

Still open, to settle together: E, R, the passive, the bat in midair, a new name (a small Beebo with bombs and a bat is too close to Supervive's). The satchel is only looks. The bomb is not sent over the network yet, so other players would not see it fly right.

## How he moves

Nothing is baked into the model. `public/human.js` works his body out in every picture from the poses in `public/moves/beebo.json`: where the hips, chest, bat and feet are, and when. Its top explains every word. A new humanoid needs a skeleton with our bone names and a file like that one.

1. What he does gives a pose. A change from one thing to the next keeps the speed he had and lets it fade out, so he can be interrupted at any moment.
2. Springs on top: body, helmet, bat and satchel all arrive late.
3. A planted foot stays where it is in the world. The other one steps. Steps match how fast he really goes.
4. The body is solved last, and the hands last of all, onto the bat. That is why they cannot slide or float, in any blend. If his arms are too short the bat comes to him.

- **The attack** is written in its own seconds, contact at 0.24. The game gives the real wind up and it stretches or shrinks to fit. `H.contact` is true for the one step where it lands. That is the moment for damage, sound, freeze and effects.
- **Places for effects**: `H.at('tip')`, `barrel`, `grip`, `handL`, `handR`, `satchel` give where that is in the world and which way it points.
- **In a match**: a champion with `look: { human: 'beebo' }` gets this body from `person()` in `world.js`. The strike waits for the rules: `W3.landed()` says the hit counted, and the bat lands in that very step. It never strikes when the swing was called off.
- **The carry** (`ride: 1` in a pose): bat, hand and coat move as one, seen from the chest. The arm is solved from the pose alone, never from where it was a moment ago. Feeding it back is what made it shake.
- Looks only. It never moves him or holds back an order.
- `node test/beebo.js say` plays every scene in every stance and prints the worst numbers.

## Bat and satchel

`gear` in his tune file, built by `tools/blender/gear.py`: bat 146 long (90% of him), satchel on his right hip, strap that follows the cloth under it. They are in the same model on their own bones, so they get his shading and one ink line. 2069 triangles in all.

## Building him

    npm run prep -- people/Omie/art/beebo/base_basic_shaded.fbx --name beebo --look c

Looks `a` and `b` are still in the tune file but no longer built into the game. Every number is in the tune file. The tools are in `tools/blender/parts.py` and work for any one piece model: parts by colour and place, a part tied stiffly to one bone, a brim, clean colours, eyes.

## The skeleton

- Rodin's rig is good enough, Mixamo is not needed. 52 bones, 2 for the eyes, 1 for the bat, 1 for the satchel.
- The helmet was up to 19% tied to shoulders and spine, so it bent. It and the face now follow only the head.
- Weak spots: the collar stretches when he looks far up, the front flap shears in a strong twist, the coat flares out behind in a deep crouch. All small at match size.
- He is one welded skin. Collar and head cannot turn apart from each other without cutting him.
- His arms are short: two hands on a bat work in front of the chest and at the shoulder, not far behind the head. The shoulders move with the hands to win reach.

## Watch out

- Every move needs his chin a bit up, or the brim hides the eyes in a match. Facing away or sideways they are hidden, as they should be.
- Eyes are about 5 pixels tall in a match. Small changes of expression will not read there, big ones do.
- His cost in a full match in Firefox is not measured yet.
