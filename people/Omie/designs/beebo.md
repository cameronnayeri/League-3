# Beebo

A tiny, anonymous, deadly serious explosives expert. The name is a placeholder: it is written once, as `title` in `tools/blender/tune/beebo.json`. The key `beebo` stays.

Stage 1 (model, shading, rig, eyes) is done and waits for Omie. He is only in the Workshop: no kit, no moves of his own, no bat, satchel or bombs yet. Pictures are in `beebo/`.

## Look at him

`npm start`, open http://localhost:8787/?effects, press **Beebo** in the row of champions at the top.

- Look A, B or C, or all three together. Every face, or beside Servo and Eon.
- Look from: as in a match, front, three quarter, side, rear, top, or close at the match angle. Turn turns him.
- Height, compared with Eon: 85% to start.
- Faces: Stern, Focused, Surprised, Closed. Sliders for shape, open, size, width, height, angle, apart and higher, for both eyes or one. Copy this face puts the numbers on the clipboard.
- Moves: `idle` is Rodin's breathing. The ones that start with `rig` only test the skeleton and go away later. Hold this moment stops a move anywhere.
- Shading: triangles, dark corners, highlights, light along the edges.

## The three looks

- **A**: Rodin's model through Eon's pipeline, 256 pixel picture with its light painted in.
- **B**: the same shape with Servo's kind of shading on the clean picture.
- **C**, picked: flat clean colours for each part, darker corners, a helmet that shines, a brim 45% shorter and raised, head 6%, mittens 20% and boots 10% bigger, chin up in his idle. With A and B the brim hides the whole face from the match camera.

## Building him

    npm run prep -- people/Omie/art/beebo/base_basic_shaded.fbx --name beebo --look c

`a`, `b` or `c`. Every number is in the tune file. The tools are in `tools/blender/parts.py` and work for any one piece model: parts by colour and place, a part tied stiffly to one bone, a brim, clean colours, eyes.

## The skeleton

- Rodin's rig is good enough, Mixamo is not needed. 52 bones and 2 for the eyes, 1142 triangles with the eyes.
- The helmet was up to 19% tied to shoulders and spine, so it bent. It and the face now follow only the head.
- Weak spots: the collar stretches when he looks far up, the front flap shears in a strong twist, the coat flares out behind in a deep crouch. All small at match size.
- He is one welded skin. Collar and head cannot turn apart from each other without cutting him.
- His arms are short: two hands on a bat work in front of the chest and at the shoulder, not far behind the head.

## Watch out

- Every move needs his chin a bit up, or the brim hides the eyes in a match. Facing away or sideways they are hidden, as they should be.
- Eyes are about 5 pixels tall in a match. Small changes of expression will not read there, big ones do.
- His cost in a full match in Firefox is not measured yet.
