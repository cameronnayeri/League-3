# Adjustable animations from Mixamo clips: instructions for an AI

You are given a rigged low poly character and a few Mixamo clips. The goal is one .glb where every clip can be adjusted by changing numbers, and where new moves can be added without an animator. You work in Blender from a script, without opening its window. The person judges the result and gives notes like "hold the draw longer".

Working example in this repo: `tools/blender/prep.py` (the build), `tools/blender/moves.py` (everything below), `tools/blender/tune/eon.json` (one character's numbers), `cloth()` in `public/gfx.js` (the scarf).

## Two ways to move a humanoid

- **Clips in the .glb** (this file, Eon): fine for a body with nothing heavy in its hands.
- **Poses solved while playing** (`public/human.js`, Beebo, our standard from now on for new humanoids): the same kind of key poses, kept in `public/moves/<name>.json`, but blended as poses and solved in every picture. Hands stay on a weapon and feet stay planted through every blend, timing follows the real rules, and every number is a live slider in the Workshop. What it needs is in `designs/beebo.md`.

## The main idea

1. Never edit by hand and never edit the output. Source files + one JSON file of numbers + a script = the .glb. Every note from the person becomes a number change and a rebuild.
2. Use recorded clips only for what mocap does well: running and walking. Fix their posture with small turns.
3. Make everything that must feel snappy or belong to one character from key poses. On Eon only the run is from Mixamo. His idle, attack, blink (E) and ultimate (R) were written from scratch on the same skeleton. They are not edits of Mixamo clips.
4. Let the game move cloth, not the clips.

## Step 1: merge the clips into one file

- Ask for FBX Binary, With Skin, 30 fps, no keyframe reduction, and In Place for the run. All clips must come from the same Mixamo character, so the skeletons are identical.
- Open the first FBX. Its mesh and skeleton become the character. Rename the bones to short names (`mixamorig:LeftForeArm` to `foreL`). Vertex groups and animation curves follow the rename.
- Open each other FBX, rename its bones the same way, take its action, name it after the file (Mixamo calls every clip `mixamo.com`), then delete its mesh and skeleton. The action now fits the first skeleton, because curves find bones by name.
- Put each action on its own NLA track and export the .glb with NLA strips on. Each track becomes one named clip.

Traps:
- **Mixamo clips also animate the location, rotation and scale of the whole skeleton object.** Delete every curve whose path does not start with `pose.bones`, or the character snaps back to its original size when a clip plays. Ours became 100 times too small and looked invisible.
- **New Blender versions have action slots.** After assigning an action from another skeleton, also set `animation_data.action_slot = action.slots[0]`, or it silently does not play.
- Mixamo FBX files often lose the texture. Attach the original picture again. The UVs are unchanged.

## Step 2: fix the body before the animation

Wrong proportions and feet look like bad animation. Fix them in the rest pose and every clip gets better at once.

- For each bone define a change around its joint: legs 0.8 along their length, boots 0.8, head 1.16, feet turned inward 36 degrees.
- Work from the hips outward. New joint position = the parent's change applied to the old joint position.
- Move every vertex by the weighted mix of its bones' changes, using its skin weights.
- Move the rest bones to the new joints. Keep their directions, except where you really turned something (the feet). Clips store turns relative to the rest pose, so they keep working.
- Multiply the hips' location curves by the leg factor, or he floats or sinks.
- Scale to the final height afterwards, with the feet at 0.

## Step 3: correct a recorded clip

Measure first. Print the angle of hips to chest, chest to head, and each foot, over a few frames. Our run leaned the upper back and head about 20 degrees forward.

Then turn bones by a fixed amount in every frame, measured in world directions and not in bone directions, since Mixamo's bone axes are unpredictable:

    "run": { "hips": [7,0,0], "spine1": [-8,0,0], "chest": [-10,0,0], "neck": [-5,0,0], "head": [-12,0,0] }

Each value is [lean forward, tip left, turn left] in degrees. A turn carries on to all bones above it. For every frame: take the bone's posed rotation, put the world turn in front of it, convert back to the bone's own space with its parent's new rotation, and write the key. Spread a correction over several bones. The motion stays, only the posture changes.

## Step 4: new moves from key poses

Describe a pose by what a person can picture, not by bone angles:

- `hips` offset, `turn` (hips rotation), `chest` (bend, shared by three spine bones), `head` (direction in the world, so he keeps looking at the target)
- `handL`, `handR`: where the wrist is. `elbowL`, `elbowR`: which way the elbow points
- `footL`, `footR`: position, turn out, heel lift
- `gripL`, `gripR`: open hand to fist. `size`, and show or hide values for props

A two bone IK solver turns wrist and ankle targets into arm and leg rotations. Interpolate these pose values between keys, solve at every frame (60 a second), and write rotation keys for all bones plus location and scale for the hips. Feet stay planted, because their targets do not move.

Solver notes:
- Keep a world rotation D for each bone. Bone rotation to write = `rest^-1 * D_parent^-1 * D_bone * rest`. This works whatever the bone axes are.
- Limb: the law of cosines gives the middle joint, the elbow or knee direction picks the side. Build one frame from the limb direction and hinge axis at rest and one in the pose. Their difference is the turn.
- Flip a quaternion's sign when it points away from the previous frame's, or limbs spin.

Each key has an ease into it. `snap` and `out` start fast and settle. `in` speeds up. `over` goes past and comes back. `line` is even. Let the head follow about 0.02 seconds late.

What makes a move read and feel snappy:
- **Order:** small wind up the other way, very fast main action, overshoot, slow settle.
- **Time:** the hit or shot comes early. But not earlier than the game's real wind up, or the clip plays in slow motion until the shot. Eon's attack fires at 0.30 s of 0.80 s, his Q at 0.25 s. Most of the length is recovery, which the player may cancel.
- **Whole body:** hips and chest twist with the arms. An arm moving alone looks dead.
- **Start and end near the idle pose**, so blending is clean. Blend in over 0.05 s for attacks and 0.14 s for walking and standing.
- Write down the moment things happen (`events`), so the game fires the shot or teleports exactly then.

Eon's blink (0.6 s): crouch and coil, lunge forward, shrink to nothing at 0.20 (the game moves him here), appear slightly too big in a wide low slide, settle. Eon's ultimate (1.85 s): step back and gather, bow appears while aiming high, lower into a full draw, hold with a slow creep, release at 1.12, chest and arm thrown back, settle.

## Step 5: props as bones

Build the prop as simple geometry inside the character, weighted to its own bone. Hide it by scaling that bone to 0.001, show it by scaling to 1, all inside the clip. The bow has three bones: bow (child of the hand, but turned in world directions so it stays upright), middle of the string (moves to the drawing hand), and the bolt. Remember to key the hidden scale in clips that do not use the prop.

## Step 6: the scarf

- In Blender: two flat strips of five pieces with a bone for each piece plus one at the tip, hanging from the chest bone. No animation at all.
- In the game, every frame after the clip is applied: treat the bones as a chain of points. Move each by its old speed with drag, gravity and a little wind from behind. Pull neighbours back to their fixed distance a few times. Keep points behind the back and above the ground. Then turn each bone toward its next point.
- Use small fixed time steps (about 8 ms). When the character teleports, carry the points most of the way along, so the cloth trails without exploding.

It reacts to every clip, including ones made later.

## Step 7: check with your eyes

- Render 6 to 10 frames of each clip from a front angle and the side, **at a fixed camera size**. A camera that fits itself to the model hides scale bugs.
- Test in the real game view too, at game size. Step the clock by exact frames, because short moves are over before a slow screenshot.
- Fix what looks wrong in the JSON, rebuild, look again. Then let the person play it at full speed. Feel cannot be judged from still pictures.

## Turning notes into numbers

| The person says | Change |
| --- | --- |
| Not snappy | Shorten the time to the event, add `snap` or `out`, more wind up and overshoot |
| Feels weak | More hip and chest turn, longer settle, bigger recoil |
| Floaty | Less time in the air or the hold, lower hips on landing |
| Stiff | Let parts arrive at different times, add a little motion to holds |
| Hunched or leaning | `fix` turns on spine, chest, neck and head |
| Feet slide in the run | Match the walking speed to the clip speed |
| Looks lanky or heavy | `shape`, not the clips |
