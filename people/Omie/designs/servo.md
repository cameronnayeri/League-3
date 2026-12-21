# Servo

A robot arm on a wheeled base with a laser emitter for a head. A fast right click marksman who rewards orb walking. No dashes, one crowd control tool, short range, damage that ramps up. The name is one constant, `SERVO_NAME` in `public/champs.js`. The key is `servo`.

## Stages

1. **Rules, with a stand-in capsule.** Done. Stage 1.5 swapped Q and W, made basic attacks bolts and changed W and E. Done.
2. **Model and motion.**
   - 2A, the model and held poses: done, approved as a foundation.
   - 2A.1, a refined model: done, waiting for artistic review.
   - Next: two-bone IK, tracking, springs, recoil and animated abilities.
3. **Effects.** Shaders in `public/vfx.js`, each one lighting the world. Comes after the capture tools (pause, step, true 120 frames a second).

## The rules

All numbers are in the kit in `champs.js`, so they are sliders under Numbers.

- **Basic attack:**
  - **Outside R:** a fast bolt (3000, `pBolt`) that homes in on its target. Damage and the emitter come when it lands. Each bolt flies on its own, whatever he does after it leaves.
  - **In R:** an instant laser. It hits the tick it fires and goes through everyone on the line to the target, never past it. Others on the line take 60%.
  - **When it is decided:** what an attack is (bolt or laser, plain or overloaded, emitters used, his damage) is decided when it leaves. Only the target's missing health is read when it lands.
  - **Wind-up:** `wind ÷ attack speed` with `wind = 0.15`, so 60 ms of the 400 ms at most speed. He can move as soon as it leaves.
- **Passive, Emitters:**
  - Six emitters. Each attack that lands lights one, once per attack even when a laser goes through several.
  - Attack speed is `(0.85 + 0.275 × emitters lit) × item bonuses`, stopping at 2.5. Levels add none for now.
  - Attacks take turns through the lit emitters. The first leaves from emitter 1.
  - After 1.5 s without a landing, one goes dark every 0.3 s.
- **Q, Overload:**
  - No cast time. It uses up the lit emitters and resets the attack timer.
  - The next attack adds, for each emitter used, 12 to 28 by rank plus 10% of his damage, plus 1.5% of the target's missing health (`qExec`).
  - With 0 emitters it is an ordinary bolt. It lights exactly one emitter when it lands, and it waits 6 s.
  - Its wind-up runs at the speed he had before Q (`windRate` in the kit), so a normal bolt and the strong one go out back to back, both in the air together.
  - Nothing else keeps the old speed. While Q waits his attack speed is the emptied one, and the attack after it waits at that speed (about 1.2 s from no emitters).
  - Outside R it is one bolt with one hit. In stage 3 it will be drawn as one curved bolt per emitter used, meeting on the target. In R it is one instant thick beam, with full width `40 + 14 × emitters used` (`wide()`) for both the hit and the drawing.
- **W, Electric shot:**
  - Charges for 0.35 s, then a slow shot (750) out to 575 that stops only on champions.
  - Damage, a 30% slow for 1.5 s, and one field (radius 160, 2 s, 20% slow) where it hits or where it ends.
  - The engine keeps only the stronger slow, so the hit and the field never multiply.
- **E, Arm swing:**
  - One full turn in 0.4 s, reach 340 from his centre, each enemy's size counted.
  - It turns the short way from where he faced toward the cursor. Straight ahead or behind turns counterclockwise.
  - Each enemy is hit once when the arm passes, then knocked 420 at 1300 along the swing (`eKnockV`). Walls stop the knock.
  - He stands still while it turns, for now.
- **R, Sentry:**
  - 0.2 s to drop low, then 8 s, not ended early. +175 range for the ring, chasing into range and the range check.
  - His attacks become lasers. A bolt fired before R stays a bolt.

## For the renderer

- **When an attack leaves:** a `show` event `servoshot` with `mode` (bolt or laser), `ap` (emitter it left from), `lit`, `emp`, `used`, `t` (the target), `dx`, `dy`.
- **Bolts:** shots `servobolt` and `servoemp`, which carry `used`. When one lands: `servoland` with `t`, `emp` and `used`. If its target dies first: `servolost`.
- **Lasers:** draw at once, `zap` or `box` (`wide` is half the beam width).
- **Champion state, sent with every update:**
  - `em`: emitters lit
  - `emA`: the next to fire
  - `ovArm` and `ovN`: Q ready, and how many it used
  - `swA`, `swS`, `swT`, `swD`: the E sweep's start angle, direction, time and length
  - `sen`: R time left
- **No doubles:** your own page shows its own attacks at once. The server's copies of `servoshot` are dropped. `servoland` and `servolost` only ever come from the server.
- **Stand-ins for now:**
  - plain bolts: a small orb
  - Q's bolt: a star that grows with the emitters used
  - lasers: a line
  - Q in R: a wide box
  - W: an orb and a ring

## Testing

- **Champions page** (Workshop, Champions), pick Servo:
  - Test layout. Attack the target. Emitters 0 or 6. Cooldowns back. Attack speed items. Reach rings: attack range in blue, E reach in yellow.
  - The readout shows the time between the last shots leaving, their damage as they landed (laser and Q marked), and who the last E hit.
- `test/servo.js` (in `npm test`) checks:
  - The ramp counted in ticks, flight time included.
  - Bolt flight and landing, one emitter per landing.
  - Q with a bolt still in the air, and what an attack was when it left staying fixed.
  - R lasers and the beam, decay, W's speed and field.
  - E's reach, knock, both directions, walls, and knocking into W's field.
  - That Eon, Snorkel and Smokey attack exactly as often as their attack speed says.

## The model (stage 2A)

Built in code in `public/servo.js` from the recipe shapes in `gfx.js`. No imported art, no pictures. It follows the reference picture's shape and colours with the written corrections: six round lenses on a ring with the centre empty, no face, no tabs, no extra lights.

- **Parts:** a chassis with four wheels, a turret ring and yoke, the upper arm, the forearm, and an oversized eight sided head with a dark muzzle.
  - Honey and ivory armour over a graphite spine.
  - Tapered, chamfered shells with ivory insets.
- **Bones:** `root` (the chassis), `wheelFL`, `wheelFR`, `wheelBL`, `wheelBR`, `turret` (turns around z), `shoulder`, `elbow` and `wrist` (bend around x).
- **Sizes, in game units:**

  | Part | Size |
  | --- | --- |
  | Chassis length | 148 |
  | Shoulder pivot | 92 above the street, over the turn axis |
  | Shoulder to elbow | 104 |
  | Elbow to wrist | 104 |
  | Wrist to muzzle | 88 |
  | Straight reach | 296 |

  He stands about 230 tall in idle, against Eon's 180. The rules' body size (56) is unchanged.
- **Arm lengths:** each link's length is a pose value (`up`, `fo`). Changing one moves the next pivot along the link and stretches nothing. The E pose sets both to 116, so the muzzle is at 320. The last 20 to E's 340 will be an energy edge in stage 3.
- **Lenses:** a separate small model in seven versions, 0 to 6 lit, placed on the muzzle each frame.
  - Lens `i` is emitter `i` in the rules (`ap`). Lens 0 is at the top, then they go round 60 degrees apart.
  - Unlit lenses are dark teal: off, but still readable.
- **Poses** (`POSES`):

  | Pose | What it is |
  | --- | --- |
  | `idle` | Folded, elbow high, head forward and tipped up a little, so the lenses face the match camera |
  | `aim` | Head level, forward |
  | `e` | Arm straight out at 320 |
  | `r` | Low: the hull sinks 10 on its wheels and the head comes down and forward |

  In a match he holds idle, R while in R, and E turned along the sweep while E is on. There is no motion between them yet.
- **For effects:**
  - `rig(pose, x, y, z, face)` gives the muzzle, the ring and each lens's world spot and direction.
  - `World.rig(u)` gives them from the last picture drawn, with `lit` and `next`.
- **Shading:** a recipe with `shade: [light, dark]` gets simple shading by the way each face points. Only Servo uses it, the rest of the game stays flat.
- **Cost:**
  - About 1090 triangles for the body, plus 600 for the lens ring when all six are lit (fewer when they are off).
  - Two draw calls, one for the body and one for the lenses. The capsule took seven.
- **Champions page:** Model pose (As in play, Folded idle, Forward aim, E reach, R sentry) and Lit lenses (As in play, 0 to 6). Both change only the picture.
  - With E reach on, a red ring shows the arm's 320 and a yellow one E's 340.
  - The test layout's side dummies are now Smokey and Snorkel, to compare his size.

## The refined model (stage 2A.1)

`servo.js` holds three versions to compare: **A** is stage 2A, **B** the new build with A's shading, and **C** the new build with the new shading. The game draws C. Model version on the Champions page switches between them (`ServoRig.use`). Bones, link lengths, E reach and the lens numbering are the same in all three.

- **Idle pose:** shoulder 118, elbow -133, wrist 19 (muzzle 4 degrees up), as the art director proposed.
  - The elbow sits behind the turret, and the head leans out over the front of the chassis.
  - Aim, R and E are unchanged.
- **Chassis:**
  - Four chunky graphite wheels with hubs.
  - A separate shaped yellow fender over each wheel.
  - A recessed graphite undercarriage, with graphite skirts between the wheels.
  - A yellow deck, an ivory bumper with cut corners, a yellow rear block with a graphite housing on top.
  - A two step dark turret platform.
- **Arm:**
  - Broad yellow side plates on the upper arm, widest near the shoulder, with a graphite spine and a piston on the inside of the fold.
  - The forearm is a graphite core with a tapered yellow shell on top and a rod underneath. A yellow fork holds the wrist.
  - Shoulder and elbow have ivory caps with dark recessed centres. The wrist caps are graphite, so they do not read as eyes.
- **Head:**
  - A stepped collar at the wrist and a tapered back.
  - Two raised yellow bands, with a darker yellow middle set in between them.
  - Ivory side armour and a yellow top plate sit flush with the bands, not on top of them.
  - A deep stepped graphite muzzle around the lenses. The head is larger than in A: 100 across.
- **New shape in gfx.js:** `prism` pushes a flat outline along an axis, for chamfered plates and blocks.
- **Shading in C** (`shade: { paint: 1 }` in `gfx.js`, Servo only):
  - Yellow goes warm in the light and deep amber in shadow.
  - Ivory stays soft. Graphite goes cool and lighter.
  - Faces turned right at the light catch a small highlight.
  - Corners near the street, inside the joints and around the turret base are darkened, worked out once from the model and stored in its colours (`shadeIn`, through the new `tint` hook in `gfx.js`).
- **Cost:**

  | | Triangles | Draw calls |
  | --- | --- | --- |
  | A body | 1,088 | 1 |
  | B and C body | 4,184 | 1 |
  | Lens ring | 360 to 600 | 1 |

  Two draw calls per Servo, the same as A.

## Art direction (approved)

- A compact honey yellow and ivory industrial robot arm with a graphite mechanical spine.
- Six luminous emitter lenses in a hexagonal ring with an empty centre. They are the only things that light up. No glowing trim, orange tabs, hazard markings or extra lights.
- The passive charge shows in the lenses' brightness, the light they throw around him, and his posture.
- Idle he is curious and expressive. Fully charged he is extremely precise and aggressive.
- Basic attacks are single energy bolts. R turns them into instant piercing lasers.
- Q is a converging volley outside R and a bundled beam in R.
- Detailed model references and animation specs come separately.

## For later (notes only)

- **Model:**
  - Six large recessed emitter lenses are the only things that light up. No perimeter lights or glowing trim, no hazard stripes, orange buttons or construction markings.
  - Clean, chunky, purposeful.
  - The number of lit emitters can also be shown in the selected unit's interface.
  - Charge shows as the strength of the light from the lenses.
- **Personality, through posture alone (no face):**
  - Curious, attentive and slightly playful outside combat.
  - Extremely precise and violently responsive in combat.
  - Likely two spring settings, soft and stiff, plus idle looking around, on the same IK.
- **Motion:**
  - The tip stays locked on the target while the base moves (the chicken head).
  - Recoil on every shot with a slight overshoot, still visible at 2.5. Spring stiffness follows attack speed.
  - W pulls back while charging, then thrusts. E follows the sweep sent from the server. R blends to a low pose in 0.2 s.
