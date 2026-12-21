# Servo

A robot arm on a wheeled base with a laser emitter for a head. A fast right click marksman who rewards orb walking. No dashes, one crowd control tool, short range, damage that ramps up. The name is one constant, `SERVO_NAME` in `public/champs.js`. The key is `servo`.

## Stages

1. **Rules, with a stand-in capsule.** Done, waiting for Omie's review.
2. **Model and motion.** A low poly model built in code, moved by two-bone IK with springs. Waits for the art director's model spec.
3. **Effects.** Shaders in `public/vfx.js`, each one lighting the world. Comes after the capture tools (pause, step, true 120 frames a second).

## The rules (stage 1)

All numbers are in the kit in `champs.js`, so they are sliders under Numbers.

- **Basic attack:** an instant laser. The damage lands when it fires, with no projectile. Range 475. Wind-up is `wind ÷ attack speed` with `wind = 0.15`, so 60 ms of the 400 ms at most speed.
- **Passive, Emitters:**
  - Six emitters. Each basic that lands lights one, once per shot even when it goes through several enemies.
  - Attack speed is `(0.85 + 0.275 × emitters lit) × bonuses`: 0.85, 1.125, 1.40, 1.675, 1.95, 2.225, 2.50.
  - Bonuses are items, using the game's usual way of adding them. Levels add none for now.
  - Everything stops at 2.5 a second.
  - Shots take turns through the lit emitters. The first fires from emitter 1.
  - After 1.5 s without a hit, one goes dark every 0.3 s.
- **Q, Electric shot:**
  - Charges for 0.35 s, then a slow shot (1100) out to 575.
  - It stops only on champions, so minions never absorb it.
  - Damage, a 30% slow for 1.5 s, and one field (radius 160, 2 s, 20% slow) where it hits or where it ends.
  - The field's slow lasts 2 ticks and is renewed every tick. It starts the tick you step in and ends 2 ticks after you leave.
  - The engine keeps only the stronger slow, so the hit and the field never multiply.
- **W, Overload:**
  - No cast time. It uses up the lit emitters (it notes how many) and resets the attack timer.
  - The next basic adds, for each emitter used, 12 to 28 by rank plus 10% of his damage, plus 1.5% of that target's missing health (`wExec`).
  - With 0 emitters it is an ordinary shot. The shot can light an emitter again.
  - Until that shot goes out he keeps the attack speed he had when W was pressed, so a normal shot and the strong one go out back to back.
  - The reset never beats 2.5 afterwards. The test checks the next shot is at least 400 ms later.
  - W waits 6 s for the shot.
- **E, Arm swing:**
  - One full turn in 0.4 s, reach 260 from his centre. Each enemy's size counts.
  - It starts from the way he faced when E was pressed and turns the short way toward the cursor. Straight ahead or exactly behind turns counterclockwise.
  - Each enemy is hit once, when the arm passes them, then knocked 120 along the swing: (-ry, rx) counterclockwise, the reverse clockwise.
  - He stands still while it turns, so no basic attacks.
  - Players are sent the start angle, direction, time and length.
- **R, Sentry:**
  - 0.2 s to drop low, then 8 s. It can't be ended early.
  - +175 range. The ring, chasing into range and the range check all follow it.
  - Basics go through every enemy on the line, from him to the target and never past it, counting body sizes. Others on the line take 60% of the whole hit, execute included. The target is hit once.
  - W in R is one thick beam to the target. Its full width is `40 + 14 × emitters used` (`wide()` in champs.js), used for both the hit and the drawing.

## Testing

- **Champions page** (Workshop, Champions), pick Servo:
  - Test layout: three on a line, one on each side, one to knock into a field, one that walks.
  - Attack the target. Emitters 0 or 6. Cooldowns back. Attack speed items.
  - Reach rings: attack range in blue, E reach in yellow.
  - The readout shows attack speed, emitters, W, R time, the real milliseconds between the last shots, their damage and how many each hit, and who the last E hit.
- `test/servo.js` (in `npm test`) checks:
  - The table and the real gaps between shots in ticks. 6 emitters is exactly 24 ticks, with or without items.
  - Decay, the reset and the W damage.
  - Q passing minions, one field, the slows not stacking.
  - E hitting each enemy once, never the one out of reach, both directions and the knock.
  - R pierce, never past the target, the beam width, and that R ends.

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
  - Q pulls back while charging, then thrusts. E follows the sweep sent from the server. R blends to a low pose in 0.2 s.
