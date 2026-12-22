# Beebo

A tiny, anonymous, deadly serious explosives expert. The name is a placeholder: it is written once, as `title` in `tools/blender/tune/beebo.json`. The key `beebo` stays.

Stage 1 (model, shading, rig, eyes) is approved: look C. Stage 2 (bat, satchel, stances, idle, run, transitions, one attack) is built and waits for Omie. He is only in the Workshop: no kit, no bombs, no effects, no sounds. Pictures and films are in `beebo/`.

## Look at him

`npm start`, open http://localhost:8787/?effects, press **Beebo** in the row of champions at the top. Only his things show on his page. Sections open and close, and everything you change is remembered in that browser, his face too.

- **Watch him**: ten scenes, such as Standing, Run, Attack, Start and stop, Sharp turns, Run attack run. The bar is the timeline: drag it to hold any moment. The red lines are contacts. Pause, one picture back or on, To the contact, 1/10 to normal speed.
- **Play him yourself**: right click to run and attack the dummy. Clobber's rules, his body. The best way to judge how he feels.
- **Ready stance**: The Batter, The Delinquent (he starts in this one), The Little Heavyweight, or all three side by side. **Run**: trailing the bat or on the shoulder.
- Sliders: move speed, wind up, time between attacks, bat length and thickness, where the hands hold it, where the satchel hangs and how it swings, how heavy the helmet, bat and body feel, how long each change takes.
- Look from: as in a match, match angle close, front, three quarter, side, rear, top. The wheel zooms.

## How he moves

Nothing is baked into the model. `public/human.js` works his body out in every picture from the poses in `public/moves/beebo.json`: where the hips, chest, bat and feet are, and when. Its top explains every word. A new humanoid needs a skeleton with our bone names and a file like that one.

1. What he does gives a pose. A change from one thing to the next keeps the speed he had and lets it fade out, so he can be interrupted at any moment.
2. Springs on top: body, helmet, bat and satchel all arrive late.
3. A planted foot stays where it is in the world. The other one steps. Steps match how fast he really goes.
4. The body is solved last, and the hands last of all, onto the bat. That is why they cannot slide or float, in any blend. If his arms are too short the bat comes to him.

- **The attack** is written in its own seconds, contact at 0.30. The game gives the real wind up and it stretches or shrinks to fit. `H.contact` is true for the one step where it lands. That is the moment for damage, sound, freeze and effects.
- **Places for effects**: `H.at('tip')`, `barrel`, `grip`, `handL`, `handR`, `satchel` give where that is in the world and which way it points.
- **In a match**: `W3.wear({ id, key, step })` draws a champion with this body. The Workshop's Play him yourself uses it, a real champion can too.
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
