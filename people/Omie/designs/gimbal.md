# Gimbal

Called Servo until 2026-12-31.

A robot arm on a wheeled base with a laser emitter for a head. A fast right click marksman who rewards orb walking. No dashes, one crowd control tool, short range, damage that ramps up. The name is one constant, `GIMBAL_NAME` in `public/champs.js`. The key is `gimbal`.

## Stages

1. **Rules, with a stand-in capsule.** Done. Stage 1.5 swapped Q and W, made basic attacks bolts and changed W and E. Done.
2. **Model and motion.**
   - 2A, the model and held poses: done, approved as a foundation.
   - 2A.1, a refined model: done, version C approved.
   - 2B, motion: IK, springs, a four module swerve drive, suspension, idle, the held muzzle and recoil. Approved.
   - Cleanup pass: wheel clearance, recoil presets A, B and C, heavier Q and R, smooth transitions, E's wind up. Approved, recoil B is the default.
   - 3A, lock-on: four looks to compare, and a red targeting optic. Done, waiting for review.
   - Next (2C): detailed W, E, R and Q animation.
3. **Effects.** Shaders in `public/vfx.js`, each one lighting the world. Comes after the capture tools (pause, step, true 120 frames a second).

## The rules

All numbers are in the kit in `champs.js`, so they are sliders under Numbers.

- **Basic attack:**
  - **Outside R:** a fast bolt (3000, `pBolt`) that homes in on its target. Damage and the emitter come when it lands. Each bolt flies on its own, whatever he does after it leaves.
  - **In R:** an instant laser. It hits the tick it fires and goes through everyone on the line to the target, never past it. Others on the line take 70%.
  - **When it is decided:** what an attack is (bolt or laser, plain or overloaded, emitters used, his damage) is decided when it leaves. Only the target's missing health is read when it lands.
  - **Wind-up:** `wind ÷ attack speed` with `wind = 0.15`, so 60 ms of the 400 ms at most speed. He can move as soon as it leaves.
- **Passive, Emitters:**
  - Six emitters. Each attack that lands lights one, once per attack even when a laser goes through several.
  - Attack speed is `0.65 × (1 + 2% for each level, plus items) + 0.115 × emitters lit`, stopping at 2.5 (numbers of 2027-01-02, see the last section).
  - Attacks take turns through the lit emitters. The first leaves from emitter 1.
  - After 2.5 s without a landing, one goes dark every 0.5 s.
- **Q, Overload** (changed 2026-12-22: it uses nothing up any more):
  - No cast time. It resets the attack timer. The emitters stay lit and his attack speed stays.
  - The next attack adds, for each emitter lit as it leaves, 14 to 34 by rank plus 10% of his damage, plus 1.5% of the target's missing health (`qExec`). It lights one more when it lands, like any attack.
  - With 0 emitters it is an ordinary bolt. It waits 6 s.
  - The choice: early, to reach full speed sooner, or late, for the most damage.
- **W, Meltdown** and **E, Paddle**: see "W and E" below.
- **R, Convergence**: see "R" below.

## For the renderer

- **When an attack leaves:** a `show` event `gimbalshot` with `mode` (bolt or laser), `ap` (emitter it left from), `lit`, `emp`, `used`, `t` (the target), `dx`, `dy`.
- **Bolts:** shots `gimbalbolt` and `gimbalemp`, which carry `used`. When one lands: `gimballand` with `t`, `emp` and `used`. If its target dies first: `gimballost`.
- **Lasers:** draw at once, `zap` or `box` (`wide` is half the beam width).
- **Champion state, sent with every update:**
  - `em`: emitters lit
  - `emA`: the next to fire
  - `ovArm` and `ovN`: Q ready, and how many it used
  - `swA`, `swS`, `swT`, `swD`: the E swing's middle, side, time and length. `euA`, `euS`, `euT`, `euD`: the same for its wind up
  - `wuA`, `wuT`, `wuD`: W's wind up, where it points, time and length. `lase`: the laser is on
  - `sen`: R time left
- **No doubles:** your own page shows its own attacks at once. The server's copies of `gimbalshot` are dropped. `gimballand` and `gimballost` only ever come from the server.
- **Stand-ins for now:**
  - plain bolts: a small orb
  - Q's bolt: a star that grows with the emitters used

## Testing

- **Champions page** (Workshop, Champions), pick Gimbal:
  - Test layout. Attack the target. Emitters 0 or 6. Cooldowns back. Attack speed items. Reach rings: attack range in blue, E reach in yellow.
  - The readout shows the time between the last shots leaving, their damage as they landed (laser and Q marked), and who the last E hit.
- `test/gimbal.js` (in `npm test`) checks:
  - The ramp counted in ticks, flight time included.
  - Bolt flight and landing, one emitter per landing.
  - Q with a bolt still in the air, and what an attack was when it left staying fixed.
  - R lasers and the beam, decay, W's speed and field.
  - E's reach, knock, both directions, walls, and knocking into W's field.
  - That Eon, Snorkel and Smokey attack exactly as often as their attack speed says.

## The model (stage 2A)

Built in code in `public/gimbal.js` from the recipe shapes in `gfx.js`. No imported art, no pictures. It follows the reference picture's shape and colours with the written corrections: six round lenses on a ring with the centre empty, no face, no tabs, no extra lights.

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
- **Shading:** a recipe with `shade: [light, dark]` gets simple shading by the way each face points. Only Gimbal uses it, the rest of the game stays flat.
- **Cost:**
  - About 1090 triangles for the body, plus 600 for the lens ring when all six are lit (fewer when they are off).
  - Two draw calls, one for the body and one for the lenses. The capsule took seven.
- **Champions page:** Model pose (As in play, Folded idle, Forward aim, E reach, R sentry) and Lit lenses (As in play, 0 to 6). Both change only the picture.
  - With E reach on, a ring shows E's reach.
  - The test layout's side dummies are now Smokey and Snorkel, to compare his size.

## The refined model (stage 2A.1)

`gimbal.js` holds three versions to compare: **A** is stage 2A, **B** the new build with A's shading, and **C** the new build with the new shading. The game draws C. Model version on the Champions page switches between them (`GimbalRig.use`). Bones, link lengths, E reach and the lens numbering are the same in all three.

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
- **Shading in C** (`shade: { paint: 1 }` in `gfx.js`, Gimbal only):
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

  Two draw calls per Gimbal, the same as A.

## Motion (stage 2B)

All of it is on the page only, in `GimbalAnim` at the end of `public/gimbal.js`. The game's movement, attack timing, hit boxes and damage are untouched. `world.js` calls `GimbalAnim.step` once a picture with the game clock (slow motion slows it, a pause stops it), and `GimbalAnim.fire` on each `gimbalshot` event. The feel is all in `ANIM`, with sliders under Animation on the Champions page.

- **Springs.** Each is a damped spring solved exactly for the step (`spr`), set by turns a second (Hz) and damping. The same at 30, 60 and 120 pictures a second (the muzzle path differs by under 1 unit in the test). A jump of more than 240 units (respawn, teleport) starts everything over.
- **IK.** The muzzle is the target, never the enemy. The turret turns to face it. The wrist goes 88 behind it along the barrel, and the two 104 links reach the wrist with the elbow folded up, as in idle. Out of reach, the wrist is pulled back into reach. Too near the turning axis, it is pushed out. Joint limits: shoulder -25 to 165, elbow -172 to -6, wrist -95 to 95. It is solved in the leaning hull's own frame, so suspension is cancelled out. `World.rig(u)` is the animated model, every picture.
- **Swerve drive.** Each of the four modules steers (bone `steer..`) and rolls (bone `wheel..`). A module's travel is the chassis' travel plus its turn times where it sits (v + w x r). It takes the steering, forward or backward, that turns it least, so backing up rolls the wheels the other way instead of turning them round. It flips its choice only 15 degrees past 90, and keeps its angle when nearly still. 90 degrees takes about 90 ms. The wheels roll exactly the distance travelled; hub spokes and a tread block show it.
- **Chassis heading.** Its own, apart from where he moves and where the turret points. Out of fights it slowly follows travel that lasts (averaged over 1.2 s, only above 200 a second), so quick moves and reversals leave it alone. In a fight it turns slowly toward the target and lets 15 degrees go, so orb walking leaves it nearly still. Never more than 150 degrees a second.
- **Suspension.** The hull leans about a point 45 above the street: back when he speeds up, forward when he brakes, outward from a push sideways, 2 to 3 degrees. The wheel modules hang from `base`, which never moves, so they stay on the street.
- **Idle.** Mostly completely still. Now and then he notices something to one side, turns to look, leans in, sometimes looks again, then settles back. Timing differs every time, from his own seed.
- **The held muzzle.** In a fight the muzzle point is held in the world by springs while the chassis moves under it, and the elbow and shoulder make up the difference. It may lag at most 70. Sideways it is tighter, so the aim stays true, and tighter still with more emitters lit. Out of fights it follows more closely.
- **Recoil.** Each `gimbalshot` kicks once (the same shot seen twice within 30 ms counts once). The shot leaves from where the lens was before the kick. The kick is back along the barrel, a little up and a varied amount sideways, with a slight overshoot. It settles within a set share of the time between shots, so at 2.5 a second it kicks just as far and still settles before the next. A Q right after a shot adds to the kick already going.
- **Emitters.** 0 lit: relaxed fold, softer tracking. 6 lit: forward and ready, tighter and faster. Smooth between.
- **E** comes first: the arm is straight out at 320 and turns with the server's sweep. The springs pick up from there afterward.

| Setting | Value |
| --- | --- |
| Held muzzle | 2.4 Hz, damping 0.85, lags at most 70 |
| Sideways aim | 4 Hz at 0 emitters, 8.5 Hz at 6 |
| Out of fights | 5 Hz, damping 0.9 |
| Recoil | 15 back plus 7 degrees up, damping 0.42, settles in 55% of the time between shots, Q 1.6 times |
| Steering | 0.08 s for 90 degrees (about 0.09 s with easing), keeps its angle under 12 a second, flips 15 degrees past 90 |
| Chassis heading | 0.45 Hz following travel, 0.3 Hz in fights |
| Suspension | 2.4 Hz, damping 0.45, at most 3.5 degrees |

Measured (`test/gimbal-anim.js`): at 6 emitters (400 ms apart) the muzzle kicks 20.6 at 33 ms, is within 10% by 183 ms and 0.02 off when the next shot leaves. At 0 emitters it kicks 20.7 and settles by 367 ms.

**Model changes for the swerve drive** (C, also B): the modules sit 62 out from the middle (was 51), and the fenders turn with their wheels, a little slimmer (22 thick, 90% as long). Each module has a graphite knuckle and a graphite arm to the hull. The deck and rear block are 62 wide (were 74 and 70), and the dark frame underneath 50 (was 66), so a wheel turned 90 degrees clears them. Body: 4,840 triangles (was 4,184), still one draw call.

**Limits:**
- The barrel points where the turret turns, so holding the muzzle sideways costs a little aim while he moves sideways. A tighter sideways spring keeps it small.
- Bolts are drawn from the lens for their first 140 units, then join the game's path. Lasers start at the lens.
- Wheels slip a little while a module steers.
- Version A has no separate steering bones; its wheels steer and roll as one.

## Cleanup pass

- **Wheels.** What poked through: tread blocks wider than the tread, fenders as thick as the tire so their faces met, the hull arm passing through the fender top, and in R the hull sinking 10 into the fenders. Now the tread blocks are narrower, the fenders wider and lower, each wheel has a steering post joined to the hull by a thicker arm above the fender, and R sinks 6. The hull's lean is held softly under 3.5 degrees (1.4 in R), the limit `test/gimbal-clear.js` checks against every steering angle, wheel turn and lean.
- **Recoil.** Each shot is its own small spring, its stiffness fixed when it fires, and they add up, softly held under `kickMax` (60). Before, one spring was retuned every picture from the last gap between shots, so a Q reset or a change of emitters changed a kick already moving: that was the glitch at the slider's maximum. Stiffness comes from his real attack speed (`w.rate`), handed to the drawing by game.js.
  - **A**: stage 2B's, unchanged in steady fire. **B**: the old maximum (40 back), with the glitch gone and less sideways jitter. **C**: shaped. Pulled back to full by about 40 ms, held to 80, back by 180, a small overshoot until about 240, still by 300.
  - **Q**: about 2.5 times a plain kick, held longer, folding the elbow, and the hull rocks up to about 1.5 degrees, more with more emitters used. Back before the next shot even at 2.5 a second.
  - **R**: lasers kick a little harder but tighter, no sideways part, the hull rocks a little. **R and Q** is the strongest, still under `kickMax`.
  - **W**: the arm draws back 16 while it charges, then kicks like a smaller Q on release.
  - Pick A, B or C under Recoil on the champions page. All of it is drawing only.
- **Aim.** The head's aim is one angle that turns the short way, with a top speed (600 degrees a second on a target, 300 when he turns back on his own). On a new target it swings over with a small settle (about 3 degrees). When the target is gone it keeps the last aim for 0.35 s (`retain`), then turns back. Before, it blended between two angles and could flip round the wrong side when a target crossed behind him.
- **E.** The wind up unfolds the arm from wherever it is into the start of the sweep, arriving as the server's sweep begins. Leaving E, the head carries on with the sweep's speed and the arm settles on a spring (follow through), so nothing jumps. Kicks that were still moving carry on after E.
- **For the effects stage** `W3.gimbal(u)` gives: the current target, the one before, when he took it (`lockT`), when he last let one go (`lostT`), the last shot (lens and direction before the kick) and the rig (muzzle and lenses).
- **Limits.** Captures are in a headless browser, so their frame rate wanders (25 to 45 a second); the fixed step tests cover frame rate. Low angle clips use the same renderer in a bare scene, since the champions page has no low camera.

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

## W and E (2026-12-22, waiting for Omie's review)

Electric shot and the full turn are gone. What older parts of this file say about them is history. All numbers are in the kit in `champs.js` and have sliders in the Workshop under Practise W and E.

**W, Meltdown.**
- 0.12 s wind up, then a laser runs 600 units straight away from him in 0.25 s (0.25 and 0.41 until 2027-01-02). It starts 90 in front of him. Where it lies is fixed when the laser starts.
- It goes through everyone. Each enemy is hit once, as the front passes them, across the whole 220 width. Damage is what Electric shot did.
- What is melted turns to tar for 2 s after the laser is done: 30% slow, no damage. The slow lasts 0.25 s after leaving it, like every ground slow, so it also works over a slow line.
- He drives all the while. A stun, a knock or his death stops the laser there, and what is melted stays. Houses do not stop it: it burns into the wall and comes out behind.
- It is one zone, `gimbaltar`: `fx`, `fy` where it starts, `x`, `y` its middle, `half` half its width, `v` how fast the laser runs. Rules, laser, head and tar all read that, so they cannot drift apart.

**E, Paddle.**
- Hold E: where you point is the middle of a 90 degree cone and stays that way in the world. Pull the mouse to a side to pick the way he swings, pull back to change it. Let go to swing. S, Esc or another ability calls it off. A quick tap starts from the edge he faces the most.
- 0.19 s wind up, 0.15 s swing, reach 450, knock 300 straight along the tangent, seen from where they stand.
- **You must see when the head can hurt.** Wind up: head drawn in and cocked back, lenses dark. The moment it can hit, the arm has snapped to full reach, the head and lenses burn warm and the smear starts. All of it ends with the last step that can hit (`svLive` and `svSmear` in `fx/gimbal.js`). The way he faced before changes nothing.
- `Cast.swing` is how far through the cone the head is. The hit and the drawing both use it. Each step is looked at in slices, with everyone's movement, so nobody is skipped.
- While his arm is busy W, E and R wait and go off right after (`tied`). Q never waits.

**E, then W.** Pressed during the swing or right after it, W winds up in 0.07 s instead of 0.25 s, so the laser gets them while they are still flying. Since 2027-01-02 W is always quick, see the last section.

**W, then E.** An enemy his E knocks into his own tar gets stuck in it: 70% slow for 0.8 s.
- They stop where their own path crosses the middle of the strip's width. If the knock ends in the tar before that, right there. If they were in it already and are flying out, a little further on.
- Clipping a corner and flying on does not count. Tar must be there already. Never further than the knock, and walls still stop them first.

**Motion** (`gimbal.js`). `step` takes one `act`: `drawPose` for W, `swingPose` for E. `carry` makes every change smooth: the arm goes on from where it is, at the speed it has.
- W: he rises up like something surveying the street: upper arm up, elbow opened, the head far above its usual place and drawn in over the chassis, the hull up on its springs. He stays tall and reaches out as the spot runs away. The wrist aims by itself (`aimWrist`), whatever shoulder and elbow are still doing, so the barrel's line is exactly on the spot, and within 4 degrees while he drives fast. `wHigh`, `wOut0`, `wOut1`, `wUp0`, `wUp1` and `wRise` in `ANIM` set the pose.
- E: the head stays drawn in for the first 58% of the wind up (`eSnap`) while the turret and the chassis turn, then snaps out over the top, and goes through the cone at full reach, within 1 degree of the rules. The hull leans against it and rocks when it hits. While it can hurt the head is 7% bigger (`eSwell`), its front still exactly on the reach.

**Look** (`fx/gimbal.js`, `tar.js`, `vfx.js`). The tar's look is `LOOKS.W`: mostly B's reflections, C's blacks, A's lip, made softer on 2026-12-22: Omie found it too shiny. Each spot goes white, blue, black by its own age. The dark wet street around it reaches out to the true edge. The Workshop and the test bench change the same tar the ability shows.

**Tests:** `test/gimbal.js` (rules), `test/gimbal-anim.js` (motion from every facing, 30 to 144 pictures a second), `test/gimbal-online.js` (two players over a slow line).

**Not done:** no menu pictures. The laser and the arcs are drawn over everything, like all glowing effects.

## R, Convergence (2026-12-22, waiting for Omie's choice)

**Rules** (`champs.js`, sliders in the Workshop):
- 6 s. No cast time, no extra range, emitters or speed, and nothing he cannot do meanwhile. It can start in the middle of W or E.
- Basic attacks hit at once. The line goes from him through the target to 850, fixed as it leaves. The target takes the full hit, everyone else on the line 70%, before and behind. Each once. One emitter for all of it.
- It always reaches the target, however short the beam is set. Walls do not stop it, like W.
- Q in R: the same with Q's damage and a wider beam, 40 plus 14 for each emitter lit.
- Events: `gimbalshot` with `mode: 'laser'`, `r` how far the target is, `n` how far the beam goes, `wide` half its width. `gimbalpierce` for everyone else it hits, only from the server.

**The barrel** (`open` in `gimbal.js`): the ivory armour lifts, the two yellow bands slide apart, the dark muzzle draws back, one after the other in 0.3 s, and the same way back. Inside is a graphite core with rings of light (`inner`). `a.open` runs from 0 to 1 and can turn round at any moment. The muzzle ring is slimmer in the normal model too, so the lenses show from the side. He crouches and leans forward, W still rises up and E still swings.

**Three looks for the same shot** (`Vfx.SV.R.variant`, `svRShot` to `svRBody` in `fx/gimbal.js`):
- **A**: the whole face fires at once: full width for 35 ms, a thread by 90 ms, gone by 150 ms.
- **B**: six pulses in 0.12 s, each from its own lens to its own spot. The first is the hit, the others only looks, with a small jolt each.
- **C** (the default): the lenses light up in turn in the last 60 ms of the wind up, never longer than the wind up itself, then A. Stopped, they go back out.
- **Q** is the same in all three: wider, longer, a harder kick, and one strand of light inside for each emitter lit.
- Two palettes, cyan and violet. Looks are kept in the browser, only for whoever plays there.
- The light starts at the muzzle, which is higher than the rules' line, and goes down to that line's end through the target. Close up it goes into the target first and then on, low over the street.
- At most three of the eight lights for each Gimbal.

## Lock-on (stage 3A)

Drawing only, for the player playing Gimbal. `public/lock.js`, joined in `draw()` in game.js. It knows only what this picture shows (`w.view(0)` is fogged, and online the server sends only what you see), so an enemy that goes out of sight or dies is let go at once, where it was last seen, and never followed.

- **Looks**, picked under Lock-on on the champions page (C, the ground reticle, was picked and is the default; A, B and D stay to compare):
  - **A**: as before, the red ring at the feet of what you attack.
  - **B**: four small corner brackets around the body, pale cyan-white over a dark edge, in screen space under the health bars.
  - **C**: a ground reticle at the feet: four arcs and four short ticks, cyan-white, outside the team ring.
  - **D**: B's brackets and a hair-thin dotted line from his muzzle: a quick scan out to the target as it locks, then barely there, gone while subdued, dimmed as he fires.
  - B, C and D hide A's red ring for Gimbal only. Hover rings, team rings, bars and the attack-move mark stay.
- **States**: acquire (converges in 0.1 s, firing is never held back), track (still), fire (a short contraction and brighter edge with each gimbalshot, set and never added, gone in 0.07 s), subdued (told to move while the head still aims there: faint, opened a little), release (opens outward and fades: 0.35 s when the head lets go, as long as it keeps its aim, 0.18 s on a switch, death or lost sight).
- **Switching** lets the old one go and acquires the new one at once. Only one lock. The same order again does not restart it, and going back to the one it was letting go carries on from there.
- **Red optic**: a small recessed red optic in the middle of the six lenses. Dark when idle, lit while his head tracks an enemy. In `lenses(lit, eye)`.
- `test/lock.js` checks every state.
- **Limits**: brackets and the line are drawn flat over the picture, so they are not hidden behind buildings or other champions. With two champions overlapping, one's brackets can cross the other's health bar.

## Basic attack (stage 3B)

Drawing only. The normal bolt (`gimbalbolt`) is a short cyan rail slug; Q's overload shot (`gimbalemp`) and the R lasers keep their own looks.

- **Lifecycle**, all in `world.js` (`svLensFx`, `svSlug`, `svEnd`, `svAfter`), drawn by one shader in `vfx.js` (`gimbal()`, modes slug, muzzle, hit, shard, glint):
  1. Preparation: during the wind up, the lens the server will fire next (`emA` mod lit) warms toward white cyan. It goes back to normal if the attack is cancelled.
  2. Discharge: the server's own aperture (`ap`) flashes white cyan for 35 ms, dims, and is back by 140 ms. The other lenses and the red optic are untouched. With six emitters the shots walk around the ring.
  3. Muzzle flash: a small forward wedge with two side accents at the exact lens, gone in 50 ms, at the moment of the recoil kick.
  4. Slug: white hot core, cyan body, tapered tail, about 90 long. It starts at its own lens before the kick, flies straight at the target's near side and arrives on the frame the server lands it (progress comes from the server's own landing rule, and it never goes backwards).
  5. Impact: a 40 ms contact flash, a sliver across the shot and three small shards that fly back toward Gimbal, gone by 150 ms. A lost shot just fades with no hit.
- **Numbers** are in `Vfx.SV` at the top of `vfx.js` (sizes, times, colours #F2FFFF, #55F5FF, #00BDEB, #008FD8, brightness). No sliders.
- **Old orb**: the old drawing blended from the muzzle to the simulated shot over its first 140 units, which made it stall and move backwards for a moment when the lens was well ahead of the spawn point. The slug replaces that blend.
- **Pairing**: each normal bolt takes the oldest unclaimed shot from the same Gimbal, so an attack followed at once by Q cannot swap their looks.
- **Limits**: the effects layer has no depth, so a lens that faces away from the camera would glow through the head; its flash and glint fade by how much it faces away. There are no real lights on models: the light is a cyan pool drawn on the street under the muzzle, the slug and the hit (one frame behind), plus the glow. Gimbal's shots use a lighter glow of their own unless an Eon effect is on screen.
- **Workshop scenes**: Basic attacks: fire toward the camera; ramp, then orb walk; very close, then far.

## Basic attack polish (stage 3B.1)

- **Pointing**: the slug lies along its real 3D line, from its own lens down (or up) to the point it aims at, and so does its tail. `along()` in vfx.js takes a height part now (Eon's effects pass none and draw as before), handles a line pointing straight at the camera, and a zero sideways part is no longer turned into 1.
- **Contact point**: the impact is placed at the land event, on the target's near side where it stands now, not where the slug was last drawn. Gimbal aims at 72 percent of the chest height (`Vfx.SV.aim`), on the torso, under the health bar and the damage numbers.
- **Hit timing**: the engine sends `swing` when a basic attack is released, and the page played every champion's white flash and flinch on it. For Gimbal's travelling shots that was 120 ms before contact. Now his flash and flinch come with `gimballand` (and with `gimbalshot` for R's lasers, which hit at once). Measured on a first shot against a fresh dummy, 60 steps a second: wind up at step 17, fire, muzzle flash and recoil at 21, slug from 22, damage, land, impact, flash and flinch together at 28. Gameplay timing is unchanged.
- **Body flash**: Gimbal's hits flash the body a deep cyan for half as long, so his own impact is what reads at contact.
- **Impact**: a white-hot contact point with a tight cyan glow (0 to 30 ms), two unequal wedges across the shot leaning back toward Gimbal (15 to 60 ms), and 3 to 5 chunky tapered fragments thrown sideways and back, quick then slowing, shrinking away by 160 ms. Flat saturated colours, white only in the middle, kept under the glow threshold so they stay crisp.
- **Grain**: it was the shader, not the recording. Past the end of the tail the slug's width reached nothing and the shader's minimum width left a one pixel dotted line all along the rest of its square. Fixed, and the two thin streaks are gone. The slug is a little fuller, with a tighter glow.
- **Glow**: Gimbal's pieces get their own pass and glow, so they look the same whether or not Eon's Q is on screen (before, Eon's stronger glow was used for both).
- **Recoil**: preset B snap (`s`) next to B: the same peak (43 units) reached in 29 ms at any attack speed (B takes 44 to 90 ms), a firm return, a 5 percent settle. B stays the default.
- **Between steps**: the slug moves on by the share of a game step already gone, so it glides at any frame rate (shots from the server are already placed smoothly).
- **Captures**: `SIMSTEP()` in game.js draws exactly one 60th of a second and stops the normal loop, `CAP` gives a capture the world, Gimbal and pause, and `window.SVLOG` turns on a log of each step of a shot. None of them do anything in play.

### Frame rate audit (findings only, nothing changed)

- **Cap**: none in the code. The game and the champions page share one loop on requestAnimationFrame, which runs at the screen's refresh rate. Only the time step is clamped (at most 0.05 s a picture). The game itself always steps at 60 a second.
- **Smooth above 60**: the camera, every unit offline (drawn between their last two steps), other players online (placed from a buffer on a continuous clock), your own champion online (between steps plus a correction that eases out), Gimbal's IK and recoil (springs solved exactly for any step length, tested at 30, 60 and 120), the effects clock and every shader effect, and now Gimbal's slug.
- **Only on game steps**: other shots offline (drawn where the last step left them, so they move in 60 a second jumps), events (a flash or hit starts on a step), health, cooldowns, zones and anything read straight from the rules.
- **Needed for 120, 144 or 165**: draw every shot between its last two steps (keep the previous position, as units do), check that facing and zones interpolate too, keep the same 60 a second game, test on a real high refresh screen (the recorder runs headless at 60), and watch the frame budget, since the effects layer adds two passes when Gimbal and Eon fire together.
- **Recommended**: keep the game at 60, finish interpolation for shots and anything else that still jumps, then add an optional frame rate limit in the settings. No renderer rewrite is needed.

## Passive and Q, Overload (stage 3C)

Drawing only. Read from the real rules: `em` (emitters lit), `emA`, `ovArm` and `ovN` (Q armed and how many it took), all already sent to every page. Numbers are in `Vfx.SV` (the passive and Q lines). The code is in world.js (`svPassive`, `svQ`, `svEndQ`) and the halo and scaled impact in vfx.js.

- **Lenses**: each of the six has its own state now (`lenses(..., spec)` in gimbal.js). A lens coming online flashes white, then warm, then settles. At 4 and 5 lit they are a brighter cyan (`on2`), at 6 brighter still with a white core (`on3`). Reaching 6 makes all six surge together once, with a flare that settles in 200 ms; staying at 6 never repeats it. Running out (1.5 s without a hit, then one every 0.3 s) powers lenses down one at a time: a dim step, then dark.
- **Glow**: from 4 lit, a soft glow on the ring of lenses, strongest at 6, with a very small flutter and an occasional tick at 6. It fades as the muzzle turns away from the camera (the effects layer has no depth), so from behind and the side the charge shows as cyan light on the street around the muzzle. No new lights or parts on the model.
- **Q armed**: the lenses Q took stay near white (warm with a white core) with a soft glow until the strong shot leaves. If Q runs out unused (6 s), they power down together. Q's own use of the emitters never looks like the passive running out.
- **Q's shot**: the rule is unchanged: one shot (`gimbalemp`) at the bolt's speed, damage when it lands. On screen it is one round per emitter used, each from its own lens before the kick, with a small muzzle flash at every lens and a shared one that grows with them. The rounds fan out sideways (widest at 40 percent of the way, 26 percent of the distance, at most 150 units, a little lift in the middle), ordered so their paths never cross, and close in exactly on the contact point. They are exactly as far along as the real shot, so they arrive together on its land event. Each round is a slimmer slug, and more rounds dim each a little so six stay controlled. With nothing in it, Q's shot is a single dimmer round.
- **Q's impact**: one impact, bigger with each emitter used (13 percent each), lasting 230 ms, with more and bigger fragments and a brief light on the street.
- **Unchanged**: R's lasers and Q in R (the beam), W and E.
- **Workshop scenes**: Overload: Q with 0, 1, 3 or 6 emitters; Q waits and runs out; Q up close; Q from behind. Passive: ramp, Q at six, walk off; and the passive at 0, 3 and 6, front and from behind.

## Close range aiming (stage 2B.2)

Drawing only, in `step()` in gimbal.js. Numbers are the `close...` lines in `ANIM`.

- **The pose**: inside 300 units (fully by about 80) he looms over the target like an inspection lamp: elbow up, head above the target, barrel pitched down at its torso (30 below the usual aim point). The nearer, the steeper, up to 84 degrees down.
- **How it is solved**: `hover()` picks the barrel angle first and the stand-off along it second. It starts from the steepest angle wanted for that distance and the longest stand-off (120), and takes the first pair the two links reach with every joint at least 14 degrees inside its limits (room for recoil). If none fits, the barrel tilts less. The muzzle point and angle then go to the same `solve()` as always, which puts the wrist the head's length behind the muzzle. Close up, the barrel aims from where the muzzle really is after its springs, because small offsets are big angles there.
- **Why it starts at 300, not 40 percent of range (190)**: the approved ready pose holds the muzzle about 200 in front of the turret, so at 190 to 260 it was already past the target and aiming away. A blend that starts at 300 fixes that band too.
- **Wrist limit**: it folds down to 112 degrees now (was 95). At 95 the head could not look down from above the target. Checked from the side: the head clears the forearm.
- **Right on top of him**: within 40 units the turret keeps its last turn, so the aim never spins. A target that walks out behind him gets the normal switch: the turret swings round at its top speed.
- **Recoil**: unchanged. It was already along the real barrel, so a downward shot pushes the head up and back toward the shoulder. With the arm nearly straight, the elbow takes most of it.
- **R**: keeps 45 percent of the close pose (`closeR`), so the low R stance stays.
- **Light**: a small cyan pool where the barrel meets the street, only while he looks steeply down at a target. Faint while tracking, brighter with emitters and for 160 ms after each shot (`spot...` in `Vfx.SV`).
- **Tests**: test/gimbal-anim.js walks a target straight through him: at least 75 degrees down, aim within 16 degrees between 70 and 160, joints inside limits and at most 6 degrees a frame, and the usual shallow angle far away.
- **Workshop**: Close range: target walks through him; target crosses in front; Q, then R, up close.

## W, Electric shot (stage 3D)

Drawing only. The rules are unchanged: 0.35 s charge (`gimbalwc`), release (`gimbalw`), a shot at 750 that passes through minions and stops on the first champion (`gimbalwhit`), and the field `gimbalfield` (160 across each way from the middle, 2 s, 20 percent slow) where it hit or at the end of its 575 range. Every number is in `Vfx.SV.W`. The code is `svW`, `svWCharge`, `svWBall`, `svWHit`, `svField` and `svWAfter` in world.js, and shader modes 6 to 9 (arc, ball, wake, burst) in vfx.js.

- **Palette**: its own, drawn with the same shader and glow as his other effects: a near white lavender core, saturated violet, a blue violet glow. Each draw now sets its own colours, so cyan and violet effects can share the pool.
- **Charge**: brief kinked arcs jump between the real lens positions, from one to four, faster and more often to the middle as it builds, with a violet glow on the ring of lenses and light on the street. The last 70 ms adds an arc and a flare. The lenses themselves are not changed, so the passive's look is exactly right afterwards. Like his other glows it fades when the muzzle faces away from the camera, and the light on the street carries it from behind.
- **Interrupted**: if the cast ends with no release (a stun), the arcs fade in 70 ms and the arm lets go of its pull back with no kick (`GimbalAnim.drop`). Before, a cancelled W left the arm pulled back for up to 9 s.
- **Release**: a white violet discharge at the muzzle before the kick, with three short branches forward, 110 ms, and light on the street.
- **Flight**: on the real shot, every frame, with the sub-step like the basic attack. It leaves from the muzzle and eases onto the shot's line over the first stretch, never slower than half the shot's speed, so it never stalls or runs back. A small hot core, an uneven violet envelope kept smoother at the front, three arcs that crawl round it (smooth in time, nothing reseeded per frame), and a short broken wake whose gaps stay where they were left. The envelope is 19 across each way, the hitbox 15.
- **Contact and full range**: one rupture where the field appears: a discharge with branches and a wave that runs out to the field's edge in 170 ms. Only a real hit gives the champion a violet flash and short arcs over its body for 160 ms. At full range there is no victim reaction.
- **Field**: drawn on the street under everyone, at the rules' exact spot and size from its first frame. A light violet fill, a soft band inside the edge, an edge whose brightness and thickness vary slowly round it, short discharges running along the edge and now and then partway across, and a faint light. In its last 250 ms it flickers and dims, the edge still readable, and it is gone exactly when the rules remove it. The middle stays clear.
- **Replaced**: the stand-in orb and the ring on hit.
- **Q's volley**: at 4 to 6 emitters each round's soft glow is 18 percent lower (`qGlow`), cores, paths, timing and impact unchanged.
- **Workshop**: Electric shot: hits a champion; misses, field at full range; through minions to a champion; charge interrupted; E knocks a champion into the field.

## Cleaned up (2026-12-21)

Only what was picked is left: the refined model with painted shading, recoil B, and the ground reticle. Models A and B, recoils A, C and B snap, and the other lock-on looks are gone (they are in git before `8154fb1`). His effects are in `public/fx/gimbal.js`.

### R: the shot (Hybrid)

`public/fx/gimbal-shot.js`, from the rules' own event: 850 long, 30 wide (`wide` in the event is half of it). Strokes run inside it, the white is cut off between 53 and 61 ms, then the cyan lets go in five pieces from the muzzle on, gone by 150 ms. The next shot at top speed comes at 400 ms. The bright beam is exactly as wide as what hurts, shards and dark blades outside it are decoration. Impacts belong to the shot (`q.hits` in `fx/gimbal.js`): one for each enemy the rules name, never two. Q in R: light is drawn into the muzzle, then a beam 40 wide and 14 more for each lens, with a strand for every lens. Between the strands it is see-through, so enemies stay visible.

### E: the arm slides out

`eReach` is the only number: 450, slider 260 to 525 (600 until he was drawn smaller on 2027-01-02). `GimbalRig.held(reach)` turns it into link lengths and angles, `GimbalRig.slide()` moves the nested sections. The front of the head is where the damage ends, to within 3 units. Below about 295 the arm stays closed and the elbow bends.

## The final look (picked 2026-12-22)

Warm ceramic metal, one head, the first hot metal laser for W, Hybrid for R. The other choices and their switches are gone, git has them before the commit that says so.

- **Material.** `public/metal.js` is the shading, for any model built in code. The light stands in the world, so it slides over him as he turns. No extra pass. A recipe asks for it with `shade: { metal: Gfx.metal.look(...) }`. His colours are in `public/fx/gimbal-metal.js`.
- **Hiding.** Effects are painted over the finished picture, so nothing used to hide them. The picture drawn for the ink line also gives its depth and whose metal each pixel is, and `VX.by(...)` says whose metal hides the next pieces. Only his own metal hides his effects: beams stay readable on enemies and houses.

### What was learned from the looks that were not picked

- **W as a thin cutting laser with a molten seam:** sharp and precise, but the wider hot beam says more at match zoom. Amber light that is only added turns pink on the blue street: it has to cover a little of what is behind it. Sparks thrown backwards are left behind in one picture, they must fly the way the laser runs.
- **R as Pulse** (steady, then snaps thin) was clean but still. **R as Breakup** (torn into running streaks) was lively but had no clear end. Hybrid is the inside of one with the end of the other.
- **A still study first** settled R's shapes faster than motion did: exact width, a few shards, darks inside the light. A light 100 wide for a hit 30 wide lied to the player.
- **Violet** for W had nothing to do with the rest of him. Cyan is his shots, orange is his heat, and nothing else.
- **Steel, celadon and precision palettes:** cold greys sink into the blue street. Warm white with dark joints is what reads as a shape.
- **The slimmer head** was built, compared and went away with the switches: aim and effects hang on the lens ring and the muzzle, so a head can change without touching them.
- **Too many switches cost more than they gave.** One switch for one question, removed once it is answered.

## Longer reach (2026-12-22, final pass, waiting for Omie's playtest)

He shoots somebody, drives away from them, and his arm stays on them: up to 150 units more than his 550 (125 and 475 until 2027-01-02, the measurements below are from then). Rules in his block in `champs.js` (`lockOn`, `hold`, `letGo`, `stretch`, `late`). Everything that asks whether he can hit somebody asks `rangeTo(u, t)` in `engine.js`: right click, attack and move, driving into range, bots, the ring, the arc and the arm. The arm only shows it, it never decides.

**Numbers**, all sliders: `pReach` 1 off, 2 only the target (the default), 3 a cone (only to try in the Workshop). `pMax` 150, `pGain` 1 for each unit, `pGrace` 0.75 s, `pCone` 60 degrees, `pTurn` 90 degrees a second.

**How it is earned**

- A basic attack that leaves (also Q's, also a laser) locks him onto the one he aimed at. The first one needs the usual 550.
- Only his own driving counts, and only the part of it that makes the distance to them bigger. Up to 53 degrees off straight back all of that part counts (straight 1, 45 degrees 0.71), then it fades: 60 degrees 0.37, from 72 degrees nothing.
- It counts for as long as the lock lives, also when they are a little out of reach.
- Driving toward them takes it back, one for one. Closing a gap from out of reach costs half: at the full price the edge would run away as fast as he drives, for free one retreat would last a whole chase. The other half he owes, but never more than 25 units (`OWE`), and drives back first: enough that clicking in and out quickly gains little, too little to feel after a chase.
- Driving back with the 150 already full is remembered (`lkO`), so driving that bit in again costs nothing.
- What they do never earns anything. Shooting them again keeps it and adds nothing.

**An attack order when they are out of reach.** For the one he holds he drives in only as late as he has to, so that he is in reach when the next shot is ready (`late`). Before, he drove in at once, also while the shot still loaded, and lost the reach he had. He counts in how fast they run from him, and goes after somebody quick at once. With half of the 0.75 s gone he goes in whatever happens, or the lock would run out while he waits. For anybody else he drives in at once, as every champion does.

**When it ends**

| What happens | What it does |
| --- | --- |
| Another target | Starts from nothing. With the cone it stays if they are inside it |
| They die | Ends at once. With the cone the arm waits out the 0.75 s for the next one |
| Out of reach, out of sight or untouchable | 0.75 s, then it is gone. Only the place where they were last seen is used |
| He is stunned, slowed or held | The lock stays, nothing is earned |
| He is thrown, or blinks | Never earns. If it brings him nearer, it costs |
| W, E, R start or end | Nothing. Driving during them counts as always |
| Minions and camps | Can be locked onto, the same rules |
| Towers and buildings | Never, and shooting one ends the lock |
| Attack and move | Takes the one nearest to the cursor. If that one is out of reach and not the one he holds: the one he holds, or else the nearest one he can shoot from where he stands |
| He dies, or it is switched off | Ends at once |

One tolerance everywhere, 2 units (`GIVE`), for shooting and for keeping the lock. He often stands exactly on the edge, and there a rounded number from the server was enough to send him driving in.

**Online.** The server decides. The page plays the same rules for its own Gimbal, so the arm moves at once. `lk` and `ext` go to everyone who sees him, the time left (`lkG`) only to him: it would tell the other player whether he sees them.

**What everyone sees.** The arm: links slide out with `ext`, a spring smooths it, the hull leans back, and at the end the elbow is still bent. **What only he sees:** the amber ring on the target and one thin cyan arc at the end of his reach. The ring says what an attack order would do:

| Ring | Means |
| --- | --- |
| Four pieces with ticks | In his usual reach |
| Thicker, nearly closed | In reach only thanks to the longer reach |
| Four short pieces, turning, then fading | Out of reach, the 0.75 s are running |
| Gone | No lock |

The arc is brightest in the second case. Red and the older pale ring can still be picked in the Workshop.

**What felt wrong before, and why the rules changed**

- After a chase, driving back earned nothing. Closing a gap left a hidden debt of 32 after half a second and 251 after three, and it had to be driven back first. Now it is 25 at most. With no debt at all, clicking back and in every 0.1 s while they walked off gave the full 125. Now that gives 30.
- One unit out of reach also earned nothing.
- An attack order a little too far away drove in while the shot still loaded.
- More than 61 degrees to the side fell from half to nothing in one step.

**Things to know**

- The angle rule is still needed. Without it two who both dance from side to side for 10 s hand him about 30 on average and up to 125. Now it is 8 on average at 300 units apart and nothing from 500.
- Standing in range keeps the lock for as long as he likes. Left as it is: it never grows, it is for one target only, and shooting anything else, a last hit too, ends it. If playtests say otherwise, end it some seconds after his last shot at them.
- Slower dances of 0.2 to 0.5 s each way, with an enemy who walks off, still give up to about 70 more than he drove back.
- When he backs off from somebody who stands still and clicks attack only briefly from too far, he waits instead of creeping in. That costs some shots (17 instead of 21 in 24 s at 1.5 a second). `late` in `champs.js` decides: `pGrace / 2` is how long he may wait at most, a larger share taken off means less waiting.
- Driving 130 in and 130 back gives the full 125 at the same place. He has to go close first, that is the price.
- The Workshop, under Gimbal, reads out what he has earned, what this moment earns, the real distance, how far he reaches and whether an attack can start.

**R up close.** Near a target (under 460, fully at 260) the arm folds up instead of lying low, so his head covers less of them. Somebody straight up the screen from him and very close is still mostly behind the arm: it lies on the camera's own line there.

## Sounds (2026-12-23, first set, waiting for Omie's ears)

A precise industrial robot: short, dry, a punch and a little electricity. The basic shot and R's laser stay light, they come up to 2.5 times a second.

- 47 ElevenLabs recordings in `people/Omie/art/gimbal/sfx`, kept off GitHub. `tools/sfx/gimbal.json` layers them (`@` in front means that folder), `npm run sfx gimbal` packs them into `public/assets/gimbal.sfx`. Without the recordings the pack cannot be built again.
- A sound has the name of what happens (`show` in his block in `champs.js`), so it plays by itself. Two are split in `gimbalSays()` in `game.js`: Q's shot is `gimbalbig` and its hit `gimbalbighit`, R's laser is `gimballaser`. How loud each is: `GIMBAL` in `sound.js`. Other people's Gimbal plays at 55%.
- The laser hits at once, so it has no hit sound of its own. Neither have the ones it goes through.
- Left out because they came out almost silent: shot4, slam2, splat1.
- Not there: driving, the arm sliding out, lenses lighting up, R ending, tar bubbling.

## A second kit to try (2026-12-26, waiting for Omie)

The switch is the slider `kitNew`: 1 is today's kit, 2 the new one. Its numbers start with `n` and the key (`nqLen`, `neReach`, `nrAim`), all sliders. `test/gimbal-kit2.js` checks every rule, `test/gimbal-kit2-online.js` plays it over a slow line.

- **Emitters belong to Q:** none before it is learned. The same .65 attacks a second as today's kit, and .115 more for each one lit, at every rank (since the second pass of 2027-01-02).
- **Q:** the next attack is a beam (`ray()`), 800 long and 50 wide. Who was clicked decides what the others take: all of it behind a champion or monster, 60% behind a minion. Champions nothing can touch do not count. Two or more champions on it take 50% more each. He drives on while it winds up, and a move order does not call it off (`rolls()`), so the line moves with him until it leaves.
- **E:** one press. A quarter turn that ends at the mouse, from the side of the nearest champion (`sideOf()`). The page sends the end and the side along (`press()`), so the server swings the same way. `carry()` steers whoever is caught round onto the line, then out along it, up to where he can just still shoot them. If he Blinks or is thrown during the sweep, whoever he carries drops where they are.
- **E and tar:** whoever E hit and who touches the tar within 1.5 s before or after (`eThen`) is stuck (`sticky()`). It starts when they stop flying.
- **R:** every sixth laser is wide. R again, or the end of the time, aims a last shot (`u.fin`) for .5 s. Which way it goes is fixed as the aim starts, he can drive meanwhile. R still turns it to the mouse up to .2 s after the time ran out. A stun as the time runs out loses it.

## Range from the head, E then W, first real numbers (2027-01-02, waiting for Omie's playtest)

**Range.** His range is two numbers now: how far his head reaches past his body (`pHead` 185) and how far it shoots from there (`pShot` 365). `reach()` adds them up to the range the rules use, 550, edge to edge like everyone's. So both sliders move the ring, and there is no third one for the whole.

- **The arm shows it** (`outFrom` to `outBack` in `ANIM`): the further away the target, the further out the head, and at the edge the light leaves exactly 185 past his body. It gets there within the wind up of the first shot.
- **Measured** at the edge, against somebody 58 wide, the same in eight directions, standing and driving:

  | From the middle of | Before | Now |
  | --- | --- | --- |
  | him to them | 589 | 664 |
  | him to his muzzle | 168 with nothing lit, 208 with six | 241 |
  | his muzzle to them | 421 to 381 | 423 |
  | his muzzle to them, arm stretched all the way | 333 to 381 | 391 to 423 |

- Eon, Snorkel and Smokey shoot from 50 in front of their middle, so their shots fly 616, 591 and 541. To fly as far from his head as Snorkel's he would need a range of about 718. That is `pShot` 533, if it still feels short.

**W between two shots.** Omie: W is way too slow, not worth stopping for. It takes 0.12 s to wind up and its laser 0.25 s now (`wWind`, `wSweep`), always, and he can shoot the moment the laser is done. Not earlier: the head is busy drawing it. What it costs, in time his later shots come later:

| Attacks a second | Right after a shot, before | now | Worst moment, before | now |
| --- | --- | --- | --- | --- |
| 1 | 0 s | 0 s | 0.73 s, 0.73 of an attack | 0.45 s, 0.45 |
| 1.5 | 0.12 s | 0 s | 0.72 s, 1.07 | 0.43 s, 0.65 |
| 2 | 0.27 s | 0 s | 0.72 s, 1.43 | 0.43 s, 0.87 |

The worst moment is while the next shot winds up: W calls that one off.

**E, then W**, both kits.

- **E slows whoever it hits** by 35% for 1.25 s (`eSlow`, `eSlowT`). That is the one change that lets W reach somebody who runs straight away while he stands still. Without it they are out of reach at 0.8 s. A longer W (750) would do it too, but makes every W stronger.
- **Whoever E hit gets stuck** when they touch the tar within 1.5 s (`eThen`), once. A W pressed inside that time counts until its laser is through (`u.eLate`).
- **W always goes the way the mouse was from him as it was pressed** (Omie, 2027-01-02). The page sends that angle along (`c.a`, `fixed: 'w'` in his kit, `wayTo()` in game.js), and nothing turns it after that: not the mouse, not E's swing, not where he drives. The laser starts where he is by then. Pressed while E is still going, W waits and keeps its angle. For one day a waiting W followed the mouse (`follows()`): it went wherever the mouse had moved to, so that is gone.
- **W while E is held** (today's kit): he swings now and W follows (`look.after`). Before, it called E off.
- **Marks** in both kits show where E puts them: while it is aimed, while it swings, and for 0.7 s after it hit (`landings()`, `lx` and `ly` in `gimbalehit`).
- **Measured**, he stands still, they run straight away, walk aside or stand, 0.1, 0.3, 0.5 and 0.8 s after the swing: W hits and sticks every time, in both kits. With basic boots (45 faster) and the new kit at 0.8 s only the tar gets them. At 1.2 s somebody who runs straight away is gone.
- **Limit:** today's kit throws them aside, so a W pressed at where they stood misses. Pressed during E it has to be aimed at the mark, pressed after E at them.

**Mana.** Q 40 to 52, W 45 to 57, E 50 to 62, R 80, out of 350 at level 1 and 1115 at level 18. Each of them once costs 38% of it at level 6 and 23% at level 18. Pressing everything whenever it is ready, he runs short after 36 s at level 6 and 50 s at level 18, which is long enough for a fight.

**Numbers.** Measured at match speed against somebody who stands still, Q and W whenever they are ready.

| Number | Before | Now | Why |
| --- | --- | --- | --- |
| Range | 475 | 550 | 185 to his head and 365 from there |
| Arm stretches up to | 125 | 150 | grows with the range |
| Attack damage | 58 | 50 | he attacks the most often of all |
| Attacks a second, nothing lit | .85, new kit .95 | .65 | clearly weaker than others before he is going |
| Attack speed per level | 0 | 3% | he grows like the other marksmen |
| Per emitter, today's kit | .275 | .115 | a gentle ramp, 1.34 at level 1 instead of 2.5. Levels and items only speed up the .65: when they also sped up the emitters, two attack speed items took him to 2.5 and 40% past Eon |
| Per emitter, new kit | .12 to .20 | .095 to .135 | the same top as today's kit at Q rank 3, more after |
| Emitters stay lit, then one goes dark every | 1.5 s, .3 s | 2.5 s, .5 s | he attacks more slowly, so he would lose them between two fights. Both kits the same |
| Q, each emitter, today's kit | 12 to 28 | 14 to 34 | his attacks gave some away |
| Q, each emitter, new kit | 10 to 26 + 8% | 14 to 34 + 10% | the same as today's kit, without the missing health |
| W | 60 to 200 + 50% | 70 to 230 + 60% | E, W and Q together have to be worth it |
| E, today's kit | 70 to 230 + 60% of bonus damage | 90 to 250 + 60% of all | it did nothing extra without items |
| E, new kit | 60 to 200 + 50%, 15 s | 90 to 250 + 60%, 16 s | the same hit as today's kit. Longer cooldown, it is the best part of him |
| W wind up | .25 s | .12 s | worth pressing between two shots |
| W laser | .41 s | .25 s | the same, and gets them before they walk out |
| E slows | nothing | 35% for 1.25 s | W after it reaches them |
| E then tar counts for | new kit 1 s | 1.5 s | room to press W after E |
| New R, last shot for each charge | 5% | 8% | he gets fewer charges now that he attacks more slowly |

| Damage a second over 40 s, starting with nothing lit | Level 6, no items | 18, no items | 6, two items | 18, two items |
| --- | --- | --- | --- | --- |
| Eon | 84 | 143 | 277 | 326 |
| Snorkel | 98 | 153 | 291 | 342 |
| Gimbal, today's kit | 91 | 139 | 317 | 400 |
| Gimbal, new kit | 88 | 138 | 307 | 383 |

- The two items are `critasms1` and `adcrit2` from the new shop, everybody pays mana. With `hpadas1` and `critasms1` he is at 249 to 295, Eon 210 and 274, Snorkel 233 and 285.
- **Before he is going**, level 6, first 2 s: 236 and 231, Eon 290. First 5 s: 371 and 365, Eon 513.
- **Attacks a second with those items:** 1.07 with nothing lit to 1.76 at level 6, 1.31 to 2.00 at level 18 (2.12 in the new kit). He still gets more out of items than the others.
- **E, W and Q** at level 6 (ranks 3, 1, 1) on somebody with 1110 health: 31% with six lit (30% in the new kit), 35% with the attack that follows, 19% with nothing lit. A tank with two of the new armour items loses 7%.

Tests: `test/gimbal-range.js` (where the light leaves, what W costs, E then W at each delay, marks, cards), `test/gimbal-reach.js`, `test/gimbal.js`, `test/gimbal-kit2.js`.

## Numbers and size (2027-01-02, second pass)

Omie: his numbers in main are far too strong, and he looks a little big. Nobody has played these numbers yet.

**How it was measured.** Scripts in the real rules on an empty street, no page. Limits that matter when reading the tables:

- Gold at each level comes from four whole matches between bots: 500 at level 1, 1100 at 3, 2450 at 6, 4500 at 9, 6200 at 11, 8700 at 14, 12500 at 18. No champion has a build of its own, so the builds are ours, bought in the real shop. The usual one for marksmen: `msas`, `critasms1`, `adcrit2`, `adcritpen1`, `critasms2`, `adls1`.
- Damage is on somebody who stands still 400 away, kept at half health, with a marksman's armor. Everybody uses their abilities the way their bot does, as soon as they are ready.
- Duels: 200 each, no potions, Flash or active items. Ranged ones stay at the edge of their range and step aside at random, melee ones run at you. 0.05 to 0.2 s to react, aim off by 5%. Nobody dodges on purpose.
- Gimbal: Q once 4 emitters are lit, R from 3, E when it reaches, W right after E. Against ranged ones W is thrown at them.
- **Not told by this:** how it feels, team fights, dodging, lanes with minions and towers. Mages are played badly (Gimbal beats all of them, so do Eon and Snorkel) and Tarot is not really played at all.

**What was wrong**

- Main: 94% more damage over 30 s than the next marksman at level 1, 47% at level 3, 12 to 39% later, and he beats Eon 75 to 100% of the time.
- The first numbers of 2027-01-02: fair before level 11, then too strong. At 18 he was 12 to 16% past the next one, 14 to 19% with crit damage first, and he beat Eon 79 and 82% at 16.
- The cause is attacks a second at high level times items that add damage to every attack. So he now grows less with levels, and a bit of it went into his first levels, where he was weak.

**Changed**

| Number | Before | Now | Why |
| --- | --- | --- | --- |
| Attack damage | 50 | 54 | weak before he has items |
| Attack damage per level | 3 | 2.5 | too strong late |
| Attack speed per level | 3% | 2% | the same |
| New kit, per emitter | .095 to .135 by rank | .115 at every rank | too little at level 1, too much at 18. The same as today's kit now (`nqPerUp` is 0, still a slider) |

**Damage a second**, in % of the best other marksman. 100 is the same. Today's kit / new kit, usual build:

| Level | 12 s before | 12 s now | 30 s before | 30 s now |
| --- | --- | --- | --- | --- |
| 1 | 78 / 72 | 84 / 82 | 102 / 92 | 108 / 105 |
| 3 | 74 / 78 | 77 / 84 | 92 / 90 | 97 / 98 |
| 6 | 82 / 85 | 81 / 90 | 99 / 99 | 97 / 101 |
| 9 | 81 / 90 | 81 / 88 | 92 / 96 | 92 / 92 |
| 11 | 87 / 98 | 82 / 88 | 99 / 104 | 94 / 96 |
| 14 | 101 / 109 | 96 / 102 | 107 / 111 | 103 / 104 |
| 18 | 107 / 114 | 100 / 104 | 112 / 116 | 106 / 106 |

- In his first 3 s he does 27 to 68% of it. He has to get going, as planned.
- Crit damage first, level 18: 106 and 114 before, 101 and 108 now (new kit 117 and 119, now 105 and 108).
- All attack speed items: at most 97 now. Lethality: at most 93. No items at 18: 59 and 73 (new kit 72 and 77).
- **Not reached:** all six items at once below level 14, far more gold than anybody has by then. There he is still 14 to 25% ahead over 30 s (26% at most before).

**Duels won, %**, at level 2 / 6 / 11 / 16:

| Against | Today's kit, before | now | New kit, before | now |
| --- | --- | --- | --- | --- |
| Eon | 28 38 39 79 | 32 44 42 67 | 7 43 52 82 | 33 49 31 62 |
| Snorkel | 2 0 0 5 | 3 1 1 2 | 1 0 1 2 | 3 0 1 1 |
| Ike | 100 78 63 96 | 100 70 52 92 | 100 90 80 95 | 100 84 71 89 |
| Goro | 100 0 23 99 | 100 2 21 100 | 100 1 16 100 | 100 1 12 100 |
| Clobber | 100 20 46 100 | 100 29 47 96 | 100 14 44 99 | 100 21 37 97 |
| Boulder | 100 100 92 59 | 100 100 91 67 | 100 100 92 60 | 100 100 90 67 |

- Eon over eight levels: 52% in both kits (59 and 59 before), single levels from 33 to 73.
- **Snorkel beats everybody like this**, Eon too (he wins 0 to 10%). That is her, not him: giving Gimbal a fair fight against her would make him crush Eon. Worth its own pass.
- **Caught from 300 away**, level 3 / 6 / 11 / 16, today's kit with E then W, and without E:

  | By | With E then W | Without E | New kit with | New kit without |
  | --- | --- | --- | --- | --- |
  | Ike | 100 40 88 96 | 0 0 2 43 | 100 82 86 96 | 0 0 0 22 |
  | Goro | 34 1 0 28 | 0 0 0 0 | 26 2 0 38 | about 0 |
  | Clobber | 48 0 0 72 | 3 0 2 23 | 73 0 0 56 | about the same |

  So E then W decides it against Ike. Goro and Clobber win from level 6 to 11 even when it lands (Eon wins at most 8% there). Holding them longer in the tar hardly changed that.

**His bot** uses E on whoever is right at him now (200, 240 if they shoot), also while he shoots at somebody else and while he only pokes (`peel` in `bots.js`). Before, E only looked at the one he was shooting, and in some 6 minute matches he never pressed it. Ten seeds of the three bots in the matches of `test/bots.js`: 1.1 a match before the new numbers, 0.9 with them, 1.7 with `peel`.

**Burst**, best 2 s, % of a squishy champion's health at 2 / 6 / 11 / 16, six emitters lit: today's kit 50 46 48 83 (48 45 50 86 before), new kit 50 53 57 93 (48 52 61 101). Eon 36 55 69 95, Snorkel 65 89 95 126, Ike 41 58 82 116. The biggest single hit at 16 is his though: Q with six lit that crits, 837. The others do about 650.

**Waves**, seconds for three melee and three casters at level 1 / 6 / 11: 31 11 7 (new kit 28 11 7). Third or fourth at first, fifth at 11. Goro 25 4 3, Boulder 1 and Smokey 4 at 11.

**Items.** Attack speed items only speed up the .65, never the emitters. With each of them alone at level 11 he gains at most 15 points more than Eon (`critasms2`), with all four 2.41 attacks a second, under the 2.5 limit. Crit and damage items still pay him the most, because he attacks the most.

**Mana and staying alive:** pressing everything he runs short after 37 s at level 6 and 50 s at 18, Eon after 24 and 43. 2320 health, 95 armor and 55 magic resistance at 18, a little less tough than Eon and Snorkel. Nothing changed there.

**Size.** `size` .88 in `ANIM` (gimbal.js), a slider in the Workshop under Animation (.85 to 1). Looks only.

| Standing still, real models | High | Wide x long | Street he covers | Pixels at the match camera |
| --- | --- | --- | --- | --- |
| Gimbal before | 204 | 215 x 152 | 29900 | 3778 |
| Gimbal now | 180 | 189 x 134 | 23100 | 2850 |
| Goro | 186 | 202 x 169 | 23700 | 2284 |
| Boulder | 156 | 166 x 96 | 11700 | 1246 |
| Clobber | 152 | 145 x 118 | 11600 | 1209 |
| Roamer | 198 | 84 x 87 | 6300 | 1076 |
| Ike | 193 | 94 x 81 | 6300 | 872 |
| Tarot | 219 | 73 x 94 | 5300 | 843 |
| Drunk | 184 | 65 x 85 | 4900 | 789 |
| Snorkel | 171 | 78 x 147 | 7700 | 703 |
| Smokey | 197 | 69 x 74 | 3900 | 668 |
| Eon | 186 | 58 x 80 | 3300 | 588 |

- He was the biggest of all by far, with the smallest circle in the rules (56, Eon and Snorkel 58, Goro 64). The circle and its ring stay. His wheels stood 20 outside it, now 11.
- He still covers the most of the screen, 25% more than Goro. Much smaller does not work with this arm, see below.
- **Range stays true:** `pHead` 185 and `pShot` 365 are the same, his arm slides out further instead. Measured again: the light leaves 241 from his middle, 391 with the arm stretched all the way.
- **Under about .87** the arm is too short: E stops reaching as far as its slider goes, at .8 his range no longer starts 185 out. Smaller than that needs longer arm parts or a smaller `pHead`.
- E's reach sliders (both kits) end at 525 now, not 600, for the same reason. E itself is 450 and 400 as before.
- `GimbalAnim.step()` works him out as big as he was made and gives back where his parts are at the drawn size, so wheels, lenses, shots and health bar follow the one number.

Tests: `test/gimbal.js` and `test/gimbal-kit2.js` (numbers, what items speed up), `test/gimbal-anim.js`, `test/gimbal-clear.js`, `test/gimbal-muzzle.js` (at the drawn size).
