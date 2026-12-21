# VFX handoff: League 3, Eon's Q and a pipeline for about 40 effects

Written 2026-12-21 from the code on branch `Omie`. Paths are from the repo root.
**[V]** means I checked it in the code or by rendering. **[A]** means an assumption or inference. **[P]** means proposed future work, not built.
This file is shared with another AI adviser. The repo is public and nothing private is in here.

---

## 0. Status of the things I was asked to check first

| Item | Status |
|---|---|
| D locked as provisional approved flight | **Done [V].** `people/Omie/fx/q/q_flight_D_v1.json`, with all 85 bolt keys written out, defaults included. Reference frames are in `fx/q/approved/q_flight_D_v1_t0.{1,2,3,4}000.png`. A new capture matches them at 35 to 38 dB PSNR; two captures of the same frame normally land at 32 to 38. |
| B kept as alternative | **Done [V].** `q_flight_B_v1.json` plus frames. It differs from D in only three keys: `bridge` 0 (D: 0.8), `diffuseAmount` 0.15 (D: 0.23), `tailFade` 0.35 (D: 0.15). |
| Older presets | All 51 kept, untouched (`fx/q/*.json`). |
| Protection | The sandbox's Save button now refuses to write over any `q_*` preset and writes to `sandbox.json` instead. Captures, presets and look are unchanged. |
| Reversed smoothstep | **Fixed and verified [V].** No `smoothstep(a, b)` with a > b is left in `bolt.js`: the three head lines now use `1.0 - smoothstep(lo, hi, x)`. A render before and after the fix matched at 33.4 dB, the same as noise. Edges worked out at run time keep a < b because of the slider ranges [V for the current ranges]. |
| Ground glow blending | **Fixed in code earlier, visually verified now [V].** It used AdditiveBlending with alpha 0 (so it added nothing) and sat at z = 3, under the street. It now uses custom One/One blending at z = 15. Rendered with the point lights off, the glow at 1.0 shows a soft cyan pool under the bolt (PSNR 29.5 dB against the glow at 0). **Every preset, D and B included, has `groundGlow: 0`**, so it is off in everything approved so far. |

---

## 1. Project and character context

**The game [V].** A 3v3 browser MOBA (three.js, vanilla JS, authoritative Node server at 60 steps a second) by Cameron, Omie and Clug. Omie leads graphics. Effects live only on the `Omie` branch, not in `main`.

**Champions** (`public/champs.js`, one `add(key, {...})` block each; 47 older test champions are parked on branch `cameron-legacy`):

| Champion | Owner | Identity | Model |
|---|---|---|---|
| **Eon** | Omie | Ranged. A boy of about 16 who found the power of a fallen star in its crater. White-blond, silver scarf (never "team blue"), dark leather jacket. "He carries nothing. Normal shots are quick flicks of light from his fingers. For the ultimate a bow of starlight forms." In practice the model has a small light-bow held flat like a crossbow (bones `bow`, `bowstring`, `bolt`). | `public/assets/eon.glb`, 924 tris, 67 bones |
| Clobber | Cameron | Melee boxer fighter, combo stacks | `clobber.glb` |
| Smokey | Cameron | Mage, pours oil then lights it, cigarette | `smokey.glb` (tip bones `cigtip`, `liptip`, `cantip`) |
| Snorkel | Cameron | Pool kid with water guns | `snorkel.glb` (tip bones `pistoltip`, `snipertip`, not read by code) |

**Eon's kit today is a stand-in** (the old test archer's), see `public/champs.js:66-79`. Numbers are from the `kit`:

| Ability | Behaviour | Numbers |
|---|---|---|
| Passive, Star power | Each landed ability adds a stack, up to 5, for 6 s | +10% base attack speed per stack |
| Basic attack | Homing shot from 50 ahead of the champion | range 550, shot speed 2000, wind-up 0.188 s |
| **Q, Star shot** | 0.25 s cast, then a straight skill shot that stops on the first enemy. On hit: +1 stack, 1.5 s off all cooldowns, damage | speed 2000, `w` 48 (a radius in the hit test: `dist < w + target.r*0.8`), range 1200, so at most **0.6 s of flight**. CD 5.5 to 4.5 s. Damage 20 to 120 +1.3 AD |
| W, Falling star | 0.25 s cast, an orb shot that passes minions and marks a champion for 4 s. His next hit pops the mark | speed 1700, w 54, range 1200, CD 8 s. Pop ring r 130 |
| E, Starstep | 0.25 s cast, then a blink up to 475 over walls | CD 26 to 14 s |
| R, Bow of light | 1 s cast, then a piercing wave across the map | speed 2000, w 160, len 20000. CD 120 to 90 s |

**Planned kit** (`people/Omie/designs/eon.md`, "not built yet"): the Q cooldown resets fully on hit, W makes the next ability reach further, E is a Flash-like blink that works during other abilities, R reaches across the map only when powered by W. No other new champions are named; the legacy ones return as they get models.

**Effects in the live game today** [V]:
- **Eon Q** is Effekseer, the "Night sky" set: `eon_sky_release`, then `eon_sky_shot` following the shot, then `eon_sky_hit`. It is the default of a per-browser pick on the effects page (`PICKS` in `public/juice.js:13`). **The sandbox D bolt is not in the game.** Omie's rule: the Night sky Q stays until Omie approves the new one.
- Eon basic attacks: juice.js gather and muzzle sparks, a flat glow gem, a ribbon trail, impact shards and stars.
- Eon W: orb and star glow meshes with a ribbon; the hit is juice sparks; the pop is a 2D ring. E: Effekseer `eon_e_left` and `eon_e_arrive`. R: a bow mesh, a bolt and a wide ribbon, with **no charge, release or hit effects**.
- Cameron's champions: 3D lumps and puffs (water, smoke, ash, flame), ground zones drawn with the pen, and 2D shapes. They keep their own look; only Eon has `look.fx: 1`.

**Design documents:**
- `people/Omie/designs/eon.md`: Eon's identity and planned kit.
- `designs/style.md`: the house style prompt. Low poly, flat cel colour, 4.5 heads.
- `designs/city.md`: a foggy evening Japanese city, periwinkle and slate, "no loud colours", lamps the only bright things. **Effects must read against a dark periwinkle street.**
- `designs/eon/q/1_release … 5_fade.webp`: Omie's AI-made five-stage Q concept sheet.
- `people/Omie/EFFECTS.md`: the Effekseer pipeline and effect rules.
- `people/Omie/CLAUDE.md`: Omie's standing rules.

**Constraints Omie has given** (all still in force):
- Original designs only; never Riot's art, characters, sounds or footage in the repo. Reference recordings stay on Omie's computer.
- Omie never paints. Image AI (ChatGPT, Midjourney) and scripts are fine.
- Stay in the browser. Vanilla three.js r187, GLSL through `ShaderMaterial` (no TSL or node materials), no new dependencies (lil-gui is the only one added). Ask before installing anything.
- Every number gets a plain-English slider.
- "Every effect has a clear edge exactly where the hitbox is, glow and sparkles outside it are only decoration."
- Texture sizes are powers of two.
- Shapes may be only a few hundredths lopsided.
- A shot keeps one height.
- The bright part is over in about 12 frames; leftovers are gone in under 1 s (from EFFECTS.md, written for Effekseer).
- Ink outlines go only around characters.
- Phases with a stop after each: 1 sandbox, 2 bolt, 3 world lights, **4 into the game behind a toggle (not started)**.
- One change per round, checked frame by frame.
- Player-facing text: no em dashes, plain words, sentence case.

---

## 2. Rendering architecture

### Live game [V]

- **three.js 0.187.0** from node_modules, loaded through an importmap. WebGL 2 is required.
  `new WebGLRenderer({antialias: devicePixelRatio < 1.5, powerPreference: 'high-performance'})` (`public/gfx.js:117`). Shadow map PCFSoft at 2048, but in practice unused (below).
- **No tone mapping** (NoToneMapping), and the output colour space is the default sRGB. No HDR target, no bloom, no EffectComposer, no depth texture.
  Most custom shaders (pen, shards, veil) write hex colours straight to the sRGB canvas, which is effectively no colour management for effects.
- **Flat lighting:** `look.lit` is never set in the game, so the sun and hemisphere lights are hidden and materials are MeshBasic (unlit).
  "Lights" are glow meshes (unlit, not graded) and additive radial-gradient light pools at z = 7 (`public/city.js:62`). **There are no dynamic lights and nothing lights the ground for effects.**
- **World:** z is up, 1 unit = 1 game unit, the ground is z = 0. Champions are about 190 tall; chest is z 84.
- **Camera:** perspective, fov about 40° (from the focal formula `game.js:22`), pitch 56°, yaw 0 (screen up = +y), distance D0 = 2250, near = max(2, dist/80), far 60000. It follows the player, and shake is a screen offset.
- **Reference heights:** ground marks z 11, light pools z 7, ability shots z 70, basic attacks z 112 down to chest, Eon's release spot facing×60 at z 108.
- **Quality:** pixel ratio capped at min(2, dpr, √(5 MP / screen)). "Auto" drops the pixel ratio ×0.8 (down to 0.55) when the mean frame time is ≥ 18.5 ms; "fast" uses 0.7×. No FPS cap. No stated mobile target [A: desktop first, WebGL 2].

**Frame order** (`gfx.js:254-294`, driven from `world.js:206-214`):
```
rAF (game.js) -> engine ticks at 60 Hz -> game.draw(): pen ground marks -> World3D.frame: build item list, juice step
 -> Gfx.frame
    1  camera, mood uniforms (grade, fog), lights hidden (flat)
    2  pooled Object3D per item (no GPU instancing), pose, hit-flash uniforms, ink ids
    3  MAIN render(scene) -> canvas
         opaque: city, units, glow meshes, puffs
         transparent by renderOrder: light pools (additive, 0), smog, pen (5), juice shards (6), fog veil (90, no depth test)
    4  INK: id buffer (RGBA8, characters only; effects are 'soft' so they neither get nor block ink)
         -> edge-detect quads -> alpha ink over canvas
    5  AFTER: Effekseer draws into the same framebuffer
         (over the ink, NOT darkened by fog; [A] depth-tested against scene depth)
    6  [sandbox only: redirect.after]   [retro post: exists, unused]
 -> 2D canvas on top: health bars, numbers, HUD -> minimap
```

### Sandbox (`/fx-sandbox`, `people/Omie/fx/sandbox/`) [V]

The sandbox runs the same `World3D` and `gfx.js`, the arena map, Eon and a target, at the game camera, but differs in several ways:
```
EffectComposer
  GamePass: W.frame() into the composer target (HalfFloat, verified in EffectComposer.js) with a DepthTexture
     redirect.after -> drawEffects():
        fxT (HalfFloat, at bolt.resolution x screen, D = 0.33)  <- ground glow (One/One), then bolt (premultiplied)
        bolt reads the world DepthTexture for depth fade (uMeet 155)
        fxT composited over the frame: premultiplied (One, OneMinusSrcAlpha), no depth test
  UnrealBloomPass (D: strength 0.46, radius 0, threshold 0.35)  <- blooms the WHOLE frame, city lamps included
  OutputPass: Neutral tone mapping, exposure 1, sRGB
```
- **Lit ground:** `picture.litGround: true` sets `look.lit`, so the sandbox city is lit by sun, hemisphere and shadows, **unlike the game**.
- Six PointLights are created once: `BOLT_LIGHT` follows the bolt (D: 6.7×5000 cd, reach 900, fades with `death`), `HIT_LIGHT` is at the contact point.

**This matters most for integration:** the approved look was judged with Neutral tone mapping, bloom from 0.35, lit materials and point lights. The game has none of these. Expect D to look different in the game until the effect layer gets its own HDR target, bloom and tone mapping [P, section 8].

**Performance:** nothing has been measured, not in the sandbox and not in the game with effects. No frame-time budget for effects is written down. The game's auto quality targets about 54 fps or better.

---

## 3. Eon Q, approved D: how it works [V unless marked]

Files: `people/Omie/fx/sandbox/bolt.js` (the shader and placement), `sandbox.js` (the loop and lifecycle), `people/Omie/fx/toolkit.glsl` (shared helpers: `shapeMask`, `flowNoise`, `colourRamp`, `erode`, `depthFade`).

**Geometry:** one `PlaneGeometry` quad per shot, 1 draw call, plus a ground-glow quad (hidden at 0) and the full-screen composite.
- The quad lies along the flight direction at z = `height` (103) and is turned around its own long axis to face the camera.
- In the shader, x runs from 0 at the tail to 1 at the tip and y is in game units across.
- Length: in ages-in-place mode, `len = min(length 380, travelled + length*capLength*0.5)`, so the trail grows out of Eon and is never longer than the path.
- Width: `max(headWidth, tailWidth)*1.35`.
- Uniforms are set per frame; no allocations per frame [V for `place()`; A for three internals].

**Outline:** `halfWidth(x)` with `oval: 1` gives a football shape, widest at 0.62, plus a small noise morph (0.12).
- With `fixedWidth: true` the outline only **masks**: textures keep their real size in units (`textureWidth` 120) and don't squash with the outline.
- `softness` 0.47 softens the edge; `depthFade` softens where it meets the street (155 units).

**Strands (the body), finite helical strokes in path distance:**
- `s` = distance from Eon along the path (`uTipS - (1-x)*len`). Stroke k is born at `(k + jitter)*spacing` (spacing 73).
- Each stroke takes everything from `hash1(k, seed)` with seed 8:
  - length 120 to 320
  - turn of 100 to 300° in a random direction
  - start angle
  - radius 12 to 35
  - thickness 12 to 35 (×1.3 `strandWidth`)
  - which of the 5 stroke pictures to use
- At parameter `t = (s - born)/L`, the stroke's centre is `r*sin(angle + turn*t)`. That is a helix seen from the side.
- The pixel samples the stroke picture at `(t, 0.5 + offset/(thickness*1.25))`. The far side of the turn is dimmed by up to 50%.
- The loop checks at most 6 strokes per pixel, each with up to 3 texture reads (soft layer, height, brightness noise).
- Shape = the tallest height. Crossings add `(sum - max) * 0.5`.
- **Because strokes are placed in path distance, not on the quad, they stay put in the world while the head moves on.** This is the ages-in-place idea.

**Textures:** `fx/q/tex/Strokes.png` (512×1280, 5 cells of 512×256) is the atlas of height fields made from Omie's AI brush strokes (`fx/q/source/stroke1-5.png`) by `make_height.js`.
- Each cell is the stroke straightened along its centre line, with height 1 on the spine, 0 at the edge and a round profile.
- `Noise2.png` (Effekseer CC-0) drives wobble, morph and brightness variation. The braid and strip textures are **not used by D**.

**Erosion and age:** material age = `(1-x)*len/2000 + after`, which is the time since the head passed this spot plus the time since contact. Then `ageK = age/erodeBy` (0.35 s).
- The cut is `cut + ageK*erodeAmount(0.6)*(1-cut)*1.2`, so strokes thin from their edges and break up toward the tail.
- The soft layer and backing fade by `1-ageK`. The wobble grows with age (×2).

**Layers, back to front, all premultiplied, in one shader:**
1. The backing, `env*0.2*(1-ageK)`, a faint fill.
2. The strokes. Colour runs tail `#209b9d` → body `#60efd5` (by x) → transition `#48e5f5` (x 0.35 to 0.7). The dark edge colour is `#1d7684`. Highlights `#dcfff4` come from the top of the height (cut 0.9), gated by brightness noise (`highlightBreaks` 0.6).
3. The soft layer: the same strokes, 2.25× wider, at 0.23, in the body colour.
4. **The bridge** (D only): the bright core of the strokes (height 0.55 to 0.85) for x 0.45 to 0.98, in the transition colour at 0.8. This is the thin link into the head.
5. **The head:**
   - Shape: a Gaussian blob in the cap, length ×0.8 (front kept), squashed 0.78, pointed front leaning a little (0.5), back feathered into the strands (0.7), strands showing through its back half (0.7), outline wobble 0.25 on the back and sides only.
   - Colour `#32bcff`, solidity 0.6.
   - Hot spot `#d9ffff × pow(h, 8) × 0.8`, the only part above 1, which is what blooms.
- `tailFade` 0.15 makes the tail more see-through. `resolution` 0.33 draws all of it at a third of the screen resolution, then stretches it.

**Lifecycle in the sandbox loop** (`sandbox.js:79-92`). The target is at 900, so it hits after 852 units:

| Time from release | What happens |
|---|---|
| 0 | Shot leaves 44 ahead of Eon. The trail grows out of Eon, its length = distance travelled |
| 0 to 0.426 s | Flies at 2000 u/s. The bolt light follows it |
| **0.426 s** contact | Shot stops at the contact point. The head fades out over `DIE` = 0.14 s (`uDeath`). The hit light starts at 36.1×5000 and decays `exp(-14 t)` (time constant 71 ms, 5% at 0.21 s). Target flash (juice `struck`): 55 ms full, then 50 ms fade, colour `lightColour × 0.63`. Shake 0 |
| 0.426 to 0.776 s | **The trail stays where it is and finishes eroding in place** (`erodeBy` 0.35 s). The bolt light fades with the head over 0.14 s |
| 0.776 s | Bolt gone |
| 1.276 s | Loop: the next cast, with the next seed (`cast` + 1) |
| Max range (no target) | Flies the full 1200 (0.6 s). The death cut rises from 80% of the range (`deathFrom`), then the same in-place ageing. **No separate expiry look** |

**The "trail lingering plus long target light" in the videos:**
- **The trail lingering is real and intended.** It is 0.35 s of in-place erosion after contact, the ages-in-place design Omie picked (grid round D). It is longer than the earlier 0.14 s death.
- **The long target light is a capture artifact. It does not happen in real time [V].**
  - `hitAge` (which drives the hit light's decay) only advances while the loop is playing. Captures pause it with `freezeAt`.
  - So in every captured frame after contact, the hit light is stuck at **full strength**. In real time it is at 9% 0.17 s after contact.
  - I checked by rendering 0.6 s with hit light 36.1 (as captured) against 3.3 (the true value at that moment); the target is very different.
- The target flash and flinch have the opposite problem: they run on real time and are over during the 400 ms capture wait, **so captures never show the target flash**.
- **Every captured video and sheet so far has shown contact wrongly** (too much light, no flash). Watching the live sandbox at game speed is correct.
- The fix [P, not done because you asked me not to change it]: compute `hitAge` from the frozen clock, `hitAge = k - fly`, and run the juice flash from the same clock in the sandbox.

**What changed from the original approach:**
- Original: a quad with flow noise, a colour ramp and erosion (generic smoke).
- Then: swirl strips sliding inside an outline, then a three-tone "football" oval (a conveyor belt and a blob).
- Then: the diagnostic grid, where D's ages-in-place body was the change that read like the reference.
- Then: height fields from AI masks, finite strands from a seed, the head art round, the palette round, and the material round (D).

Successes and failures are listed in `VFX_LESSONS.md`.

**Reusable or Q-specific:**
- Reusable: the premultiplied fx layer and composite, `depthFade`, the height-field pipeline (`make_height.js`), path-distance finite strokes from a seed, material-age erosion, the camera-facing directional quad (`place()`), the capture and compare tools, and full-key presets.
- Q-specific and hard-wired: the head model (Gaussian cap maths), the head/body/transition colour zones by x, the 6-stroke loop, the speed constant 2000 in the age maths (`/2000.0` is hard-coded in the shader), and the loop in `sandbox.js` (one shot, one target, on the +x axis).

---

## 4. Existing VFX infrastructure

| Capability | Status | Where |
|---|---|---|
| Camera-facing sprites | **Implemented** (juice stars, flat; Effekseer sprites) | `juice.js` `star`; Effekseer. Juice billboarding assumes pitch 56°, yaw 0 (`juice.js:26-29`) |
| Directional quads | **Implemented in sandbox** (the bolt), juice `shard` (2 tris along velocity) | `bolt.js place()`, `juice.js` |
| Particle emitters and bursts | **Partial:** CPU bursts of flat triangles (`impact`, `muzzle`, `gather`, `shatter`), 420 pieces, one dynamic buffer; 3D lumps and puffs (`puff`, `splash`, `spray`) as pooled meshes, 240 | `juice.js`, `world.js:76-108` |
| GPU-animated instanced particles | **Absent.** No InstancedMesh anywhere; every item is its own Object3D | n/a |
| Trails and ribbons | **Partial:** juice ribbon (3 nested flat strips, polyline every 12 units, shrinks at 5200 u/s when the shot stops). Effekseer ribbons inside .efkefc | `juice.js:58-61` |
| Curved strokes | **Experimental:** the D strands (path-space helix strokes from an atlas) | `bolt.js` |
| Ground effects, rings, cones, zones | **Implemented as flat colour:** pen (polygons, rings, dashes, fire bands at z 11), juice ground rings, `zone()` and `ground()`. **Sandbox:** ground glow quad (additive light, depth fade) | `gfx.js:204-213`, `world.js:100-128`, `bolt.js` |
| Mesh-based effects | **Implemented, simple:** glow meshes (BOLT/STAR/ORB/BOW), lumps, Effekseer models | `world.js:59-65` |
| Animated textures and flipbooks | **Absent in three.js** (Effekseer can, inside its files) | n/a |
| Noise, erosion, colour ramps | **Implemented (sandbox):** `toolkit.glsl` `flowNoise`, `erode`, `colourRamp`, `shapeMask`, `depthFade` | `people/Omie/fx/toolkit.glsl` |
| Lifetime curves | **Partial:** hard-coded per effect (juice shrink, exp decays). No curve asset or editor | n/a |
| Lights | **Sandbox only:** 6 pooled PointLights. **Game:** none, and the game is unlit (flat) | `sandbox.js:32` |
| Hit flash, freeze, flinch | **Implemented in game** with sliders (`flashColor` per item) | `juice.js:64-69`, `gfx.js:92` |
| Camera shake | **Implemented** (a scalar, decays 4/s, reduced-motion aware) | `game.js`, `world.js:214` |
| Object pooling | **Implemented:** gfx `pool[n]` per model; juice and pen are single dynamic buffers; Effekseer handles | `gfx.js:265-275` |
| Batching | **Partial:** juice (1 draw for all shards), pen (1 draw). Everything else is 1 draw per item | |
| Texture atlases | **Experimental:** `Strokes.png` (5 cells) | `fx/q/tex` |
| Reproducible random seeds | **Implemented in sandbox** (`hash1(k, seed)`, seed per cast). Juice uses `Math.random` | `bolt.js` |
| Data-driven presets, parameter editing | **Implemented:** sandbox JSON presets plus lil-gui sliders and Save; juice sliders and picks in localStorage; Effekseer dials in `public/fx/tune.json` (empty) | |

**Worth reusing from the game:** the pen (cheap ground decals), juice's hit feel (freeze, flash, flinch, a good contact layer), `puff()` for physical debris, the `tips` bone sockets, and the effects page `/?effects` (the real game with a dummy, slow motion, repeat).

---

## 5. Gameplay and event integration [V unless marked]

**Q lifecycle in the engine** (`engine.js`, `champs.js:74`):
1. Key press. `spell()` checks it, cancels any basic attack, sets the cooldown and calls the kit.
2. `move(u,'q',.25)` emits `move` (the animation, timed so the clip's event frame lands at release).
3. `cast(u, aim, .25, fn)` sets `u.fx/fy` to the aim and starts `u.cast {t, d}` (networked as `castT`/`castD`).
4. At t = 0.25, `fn`: `show(u,'eonq')` emits `{k:'show', u, s:'eonq', x, y}` (the caster's position, **no direction**; the renderer uses `u.fx/fy`).
5. `beam()` pushes the shot `{k:'star', x: u.x+dx*40, y, ox, oy, dx, dy, fly:1, v:2000, w:48, len:1200, hit}`.
6. Each tick it moves 33.3 units and is tested against enemies (**no swept test**).
7. On hit (**server only**): `show(u,'eonqhit',{v:'spark', x:t.x, y:t.y})`, then damage (emits `num`).
8. Max range: `len <= 0` sets done. **No event.**
9. Cancel: a stun or death during the wind-up clears `u.cast`. **No event.**

**Networking:**
- The server sends each shot once (`{id, k, team, by, x, y, dx, dy, w, ox, oy}`; **no speed or range**), then positions every tick (60 Hz, i16 ×3 precision), then `x` (removed).
- Your own champion is predicted: your cast, `show 'eonq'` and the shot run locally at once. The server's copy is matched by kind and dropped. Duplicates are swallowed through `LOCAL` and an echo list in `online.js` (`'showeonq'` for 90 ticks).
- Remote units and shots are drawn 27 to 233 ms in the past.
- The hit event `eonqhit` is never predicted; it always comes from the server, so about one round trip after your local shot visually reached the target [A].
- Your own local shot collides on its own and is never reconciled. It can vanish with no hit effect, or fly on while the hit effect plays.

**What the client knows at hit time:** the target's centre at the server's hit time (x, y), the caster. **Not sent:** a shot id, the target id (found again by a 40-unit search in `react()`), the shot direction, the contact point, a height. `W3.hit` places the effect at the target minus 0.3 of its radius toward the caster, at chest height (84), 90 units toward the camera.

**Fog of war:**
- The server sends a `show` event only if the receiver can see **the caster** (or is the caster). A Q from a hidden Eon that hits a visible enemy sends no hit event; the target only gets the `num`.
- Shots are sent only where lit. A shot entering fog gets an `x`, which looks the same as expiring.
- Effekseer draws after the fog veil, so effects aren't darkened by fog.

**Sockets:**
- `tips` reads bones named `<k>tip` (`gfx.js:270`), but only for the hard-coded keys `cig` and `lip`, and only for models with `look.rest` (`world.js:159`).
- **Eon has no tip bone and no `look.rest`.** He does have `bow`, `bowstring` and `bolt` bones (`tools/blender/moves.py:104-120`).
- Release today is a fixed offset: facing×60 at z 108.
- **Timing:** the q clip's release pose is at 0.26 s of the clip, played at rate 1.0 so it lines up with the 0.25 s cast end. This lines up within one frame.

**How to sync visuals without touching gameplay [P]:**
- Anticipation can read `u.cast.t/d`, which is networked.
- Release is `show eonq`.
- Flight reads the shot's position.
- Contact is `show eonqhit`.
- Expiry needs a new event or a guess.

**Integration limits that will matter for finishing the Q:**
1. **No max-range event.** A distinct expiry needs `emit('show', {s:'eonqend', x, y})` in `beam`'s finish, which is a small engine change (engine.js is shared with main), or a client guess (the shot removed without a hit), which is unreliable for your own predicted shot.
2. **The hit isn't tied to a shot.** To end the right trail and point the burst, the hit event needs the shot id and direction `(dx, dy)` [P: add them to the `show` data; the server forwards extra fields].
3. Remote removal (`x`) is applied at once while drawing is delayed, so a remote trail can vanish about one delay window before its hit shows.
4. **The trail must age on after the shot object is gone.** That needs a page-side effect pool that outlives the shot, keyed by shot id. Nothing like that exists today, except Effekseer `follow` (which stops its root) and the juice ribbon shrink.
5. **No bloom, HDR, tone mapping or lights in the game** (section 2).
6. The in-game effect depends on a per-browser pick (`Juice.P.q`), with no locked version.
7. No socket on Eon: add `bolttip` in the tune file and generalise the `{cig, lip}` key list, or read the `bolt` bone directly.

**Sandbox vs the live game:**
- The sandbox has one shot on +x, a fixed target, no network, no fog, no prediction, a loop with seed per cast, contact at the exact geometric point and no release event.
- It has no anticipation or release phase at all: the shot simply appears 44 ahead of Eon. Eon's animation isn't played.

---

## 6. Texture and asset pipeline

A labelled sheet of every mask: `texture_masks_contact_sheet.png` (in the package).

| Files | Origin | Purpose | Used by D |
|---|---|---|---|
| `fx/q/source/stroke1-5.png` (2172×724 RGBA) | Omie, ChatGPT | white strokes on black | via Strokes |
| `fx/q/source/braid1-5.png` | Omie, ChatGPT | braided bands | no |
| `fx/q/tex/Stroke1-5.png` (512×256), `Strokes.png` (512×1280 atlas) | `make_height.js` | straightened height fields | **yes** (atlas) |
| `fx/q/tex/Braid1-5.png` (2048×512, tiling) | `make_height.js` | tiling height-field strips | no |
| `fx/q/tex/Strip1-5.png` (2048×512) | `make_strip.py` (procedural swirls) | old strip looks | no |
| `fx/q/tex/Noise1-4, Aura, Aura_2, Particle1, Particle2, ParticleCore` | Effekseer 1.80.8 samples (Tktk), CC-0, `tex/CREDIT.txt` | noise, glows | **Noise2** |
| `public/fx/tex/*` (27) | Effekseer pipeline, Omie's AI paintings | live Night sky effects | game only |

**Scripts:**
- `make_height.js` (plain Node, its own PNG reader and writer):
  - thresholds the mask
  - runs an exact distance transform (Felzenszwalb)
  - finds the spine where |∇d| < 0.55, with a max-filter fallback for stray spines
  - normalises each pixel by its nearest spine pixel's distance
  - applies the round profile `sqrt(1-(1-k)^2)` and a blur
  - strokes are straightened along their centre line into 512×256 with the fattest part at 1/1.25 of the height; braids get a 12% cross-fade so they tile
- `make_strip.py`: procedural swirl strips.
- `make.py`: the old Effekseer 3D attempt (obsolete).

**Sampling:**
- TextureLoader defaults: colour space none (data, correct for masks), `.r` channel.
- `Strokes`: ClampToEdge, no mipmaps, LinearFilter. The cell's v is clamped to 0.02 to 0.98 so cells don't bleed.
- Others: RepeatWrapping with mipmaps (default).

**Importing a new grayscale AI mask (works today):**
1. Ask the image AI for pure white shapes on pure black, wide (about 3:1), one stroke filling the frame, no glow or texture.
2. Save it as `fx/q/source/strokeN.png` (any 8-bit PNG, not interlaced).
3. Run `node people/Omie/fx/q/make_height.js`. It rewrites `tex/StrokeN.png` and the `Strokes.png` atlas. **The atlas has 5 cells and the count is hard-coded (`uStrokeCount`)** [V: 5].
4. In the sandbox, press "Reload textures", or reload the page.
5. Check the cells on a contact sheet (the ffmpeg commands are in the package).

**Opportunities to standardise [P]:**
- One `fx/tex/` folder per effect family plus a JSON manifest (cell count, sizes, purpose).
- A `--cells` option in `make_height.js`.
- An automatic contact sheet on every run.
- A naming rule: `source/` is what the AI made, `tex/` is generated and never hand-edited.

**Known quality issues:**
- Some source strokes have hairline tails that turn into thin noisy spines (Braid5 has a fat blob).
- Stroke ends are clamped, so a stroke can end with a hard edge if the source touches the frame.
- `Strokes.png` at 512 wide is soft at close zoom (fine at game distance).
- The non-power-of-two sources are fine because they are only script input.

---

## 7. Authoring and comparison workflow

- **Parameters:** `BOLT` in `bolt.js` holds every key and its default (each "no effect" unless the preset sets it). Sliders are built in `sandbox.js` (folders: Shape, Inside, Bolt strands, Head shape, Bolt colour, Light on the world, Hit, Glow, Picture).
- **Saving:** Save POSTs the whole state to `/fx-save?name=…` and the server writes `people/Omie/fx/q/<name>.json` (local `npm start` only; the deployed server doesn't serve `people/`). A locked `q_*` name now saves to `sandbox.json` instead.
- **Loading:** open `http://localhost:8787/fx-sandbox?name=<preset>`. Saved keys are merged over the defaults.
- **Variants:** write presets (a few lines of Node that copy a base and change one key each, e.g. `mat_A` to `mat_D`), then capture each.
- **Headless render:** `people/Omie/fx/capture/capture.cjs` starts its own server (port 8799) and headless Chrome on the GPU (`--use-angle=d3d11`), opens the preset, runs an optional setup snippet, then for each time `freezeAt(t)` and a screenshot (1400×850).
  ```
  SANDBOX=q_flight_D_v1 node people/Omie/fx/capture/capture.cjs out "0" 0.1000 0.2000 0.3000
  SANDBOX=q_flight_D_v1 node people/Omie/fx/capture/capture.cjs out "S.bolt.bridge=0" 0.2000   # try a change without saving
  ```
  Run captures one at a time (fixed ports).
- **Contact sheets and videos:** `bash people/Omie/fx/capture/compare.sh <out> <preset> [preset…]` (needs ffmpeg; `FFMPEG=` path).
  - It captures 25 frames at 30 fps (0 to 0.8 s) per preset.
  - It writes `sheet.png` (0.1, 0.2, 0.3 s and 0.433 s, just after contact), `game_speed.mp4` (looped 8×) and `quarter_speed.mp4`.
  - `REF=<recording>` puts a reference on top, scaled to the same character size; reference footage stays on the local machine.
  - The zoomed head-following sheets used a crop `crop=360:100:X:295` with `X = 485 + 943*(t-0.05) - 180`, scaled to 576×160.
- **Deterministic frames:** `freezeAt(t)` sets the loop time and pauses. Going back in time resets to the first cast, so the seed is the same for every preset.
  - Two captures match at 32 to 38 dB PSNR (check with `ffmpeg -i a.png -i b.png -lavfi psnr -f null -`).
  - **Caveat (section 3):** the hit light and target flash are wrong in captures.
- **Game-speed accuracy:** videos are built from frozen frames at exactly 1/30 s, so the timing is exact (the browser's real frame rate doesn't matter). Real-time feel can only be judged in the live sandbox.
- **Directions, targets, backgrounds, distances, frame rates, overlap:** the sandbox has none of these yet.
  - The shot always flies along +x at one target distance (`show.targetAt`, slider). Both points are on the same street.
  - Direction, background and camera-relative tests would need the loop to take an angle and a start point [P].
  - Frame rate can be faked by capturing at other steps.
  - Overlapping and many simultaneous effects can't be tested: one bolt only.
- **Performance tests:** none exist for effects. The game has network tests (`test/lag.js`, `netcheck.js`, `netstress.js`) and `npm test` plays scripted matches. A stress scene of N bolts with `renderer.info` and frame times would be easy to add [P].

---

## 8. Scaling to about 40 effects: recommendation

**Smallest useful set, in this order. Each step is justified by the Q and reused by the next:**

1. **Extract an `fx` module from the sandbox [P, first].**
   - The premultiplied HalfFloat effects layer, its depth-fade input and the composite.
   - `toolkit.glsl` as the shared chunk.
   - A preset loader that fills defaults and records a version.
   - An **effect instance pool** with start time, seed, origin, direction, owner shot id, and a `phase` clock (anticipation, release, flight, contact, aftermath, expire).
   - The lifecycle that already exists implicitly in `sandbox.js:79-92` becomes explicit and data-driven. No new rendering, just moving code into a reusable shape. The capture fix (frozen-clock `hitAge`) belongs here.
2. **Shaped quad (sprite or directional) [generalise `place()`].** This covers flashes, release, contact, the bolt head, and ground decals if laid flat. Each kind is one quad plus a fragment function. It exists, it just needs a parameter for "camera-facing / along velocity / flat on the ground".
3. **Instanced burst emitter [new, small].**
   - One `InstancedMesh` (or one dynamic BufferGeometry like juice) per material.
   - Per-instance attributes: birth time, start position, velocity, size, seed, atlas cell.
   - **Motion computed in the vertex shader from time** (p = p0 + v·t with closed-form drag and gravity), so the CPU writes only at spawn.
   - Each particle is a small directional quad sampling the existing `Strokes.png` atlas or a spark texture, with a colour ramp over life.
   - That makes sparks and curved fragments the same primitive.
   - No GPU simulation or ping-pong textures are needed for the counts we have (tens to a few hundred per effect) [A: no measurements yet].
4. **Stroke or trail.**
   - D's path-space finite strokes already are the "stroke" primitive for straight paths. Generalise only the `/2000` speed constant and the stroke count.
   - For curved opening strokes at release, use an **arc quad**: a quad with polar UVs mapping a stroke cell along an arc. That is cheaper and more controllable than a history ribbon.
   - A ribbon from a position history is needed only for curving projectiles. None exist yet (Smokey's flick spins, but flies straight).
5. **Ground shape:** the ground glow quad plus `depthFade` covers rings, cones and zones as shader masks. The pen stays for flat telegraphs. **Light on the ground** in the game needs either the effect layer to add light to a ground-only pass, or a cheap additive ground quad (what the glow is) [P]; the game has no lights.
6. **Mesh effect:** postpone. Nothing in Eon's Q or the planned kit needs it; Effekseer stays for what already works.

**Is Eon's impact burst a good first emitter? Yes.**
- It is one-shot and short-lived (under 0.5 s).
- It has a clear origin and direction.
- It needs only spawn-time data: the contact point and shot direction, which the sandbox has and the game nearly has (section 5, item 2).
- It mixes sparks and curved fragments, which tests the "particle = directional quad sampling an atlas" idea.
- It can be judged against the existing D and its locked frames.
- Risk: it must also be the first thing to fix the contact capture artifact, or its frames will lie.

**Before any of that reaches the game**, the deciding issue is section 2: the game has no HDR, bloom or tone mapping.
- **Recommended [P]:** give **only the effects layer** its own HalfFloat target, bloom and tone mapping, and composite it over the untouched game frame. That keeps the game's look and makes the sandbox match the game.
- The sandbox would then switch to the same path: no bloom on the city, flat (unlit) world as in the game. This will change how the approved D looks in the sandbox, so it needs Omie's approval and a before/after.

**Not recommended without a concrete reason:**
- a framework
- new dependencies
- GPU simulation
- replacing Effekseer
- a node-based editor
- a general ribbon system

---

## 9. Finishing Eon's Q: assessment [P, nothing built]

| Element | How | Reuses | Missing or risks |
|---|---|---|---|
| Directional release flash | Shaped quad at the release point, along aim, a few frames | `place()`, the head maths | **A release socket**: the `bolt` bone or a new `bolttip`; the fixed offset 60 at z 108 is a stand-in. The sandbox doesn't play Eon's q clip, so it needs to |
| Curved strokes opening around release | 2 to 4 arc quads with stroke cells, opening over about 0.1 s | Strokes atlas, height erosion | Arc-quad UV maths (new, small). Perhaps 2 or 3 new AI strokes drawn as arcs |
| Backward residual fragments | Burst emitter, low speed backward, ageing | emitter (new) | none beyond the emitter |
| Sharp contact flash | Shaped quad, 2 to 3 frames, at the contact point, facing the camera | head glow maths | Needs the contact point and direction; the game gives only the target centre |
| Asymmetric directional impact burst | Emitter: a cone along the shot direction plus a few side pieces | emitter | Direction in the hit event [P engine/net change] |
| Curved energy fragments and fine sparks | Emitter particles as directional quads (stroke cells and a spark dot) | Strokes atlas, Particle1 | A spark texture (Particle1 CC-0 exists) |
| Independent trail decay after contact | Already exists in the sandbox (in-place ageing over 0.35 s) | D | **In the game:** the trail must outlive the shot object, so it needs the effect pool keyed by shot id (section 5) |
| Distinct, gentler max-range expiry | Same trail ageing without the flash or burst, the head dissolves | D death path | **An engine event at max range** (none exists), or a client guess |

Hardest parts:
1. The game has no expiry event and no shot id or direction on the hit.
2. Prediction means your own shot can disagree with the server.
3. Bloom and tone mapping differ between the sandbox and the game.
4. Captures of contact are currently wrong (fix this first).

---

## 10. Known problems, debt and things to challenge

- **The capture contact artifact** (section 3): every contact frame shown so far over-lit the target and missed its flash.
- **The sandbox doesn't render like the game:** lit world, bloom over everything (threshold 0.35, so city lamps bloom), Neutral tone mapping. The approved look may not survive the trip into the game. *Challenge: should look approval wait until the sandbox matches the game's picture?*
- **The point lights are sandbox-only.** The game is unlit. D's bolt light (6.7) and hit light (36.1) light the street and Eon in the approved frames and won't exist in the game.
- **Obsolete settings still in D's preset** (they don't affect D, they only add noise):
  - `stripPicture`, `stripLength`, `slideA/B`, `randomStart`: strip mode is off
  - `growTime`: ignored in ages-in-place mode
  - `deathFrom`: only for max range
  - `strandsVisible`: only sets the spacing
  - `groundGlow…`: 0
- **Hard-coded constants:** `/2000.0` in the shader's age maths, 6 strokes per pixel, 5 atlas cells, `DIE` 0.14 s, `REST`.
- **Shader cost:** up to about 20 texture reads per pixel in the strand area, at 0.33 resolution. Not profiled. Many simultaneous bolts or full resolution could be costly on weak GPUs [A].
- **Resolution 0.33** makes the effect soft. Whether that holds up at different screen sizes and pixel ratios hasn't been tested.
- **Juice billboarding assumes a fixed camera;** Effekseer colour and depth behaviour is hidden in binary files.
- **Design mismatch:** eon.md says "fingers, no weapon" and a full Q reset; the game has a light-bow and a 1.5 s refund.
- **The Effekseer rule "bright part over in 12 frames"** came from an older pipeline; D's head lasts the whole flight. Worth re-deciding.
- **The 10-step workflow you proposed fits, with these changes:**
  - Step 5 (textures) must come after step 6 (rough lifecycle) here. Our biggest loss was tuning textures for 30 rounds before the structure (ages in place) was right.
  - Step 6 should be done in the game's real picture conditions, not only the sandbox.
  - Add a "capture verified" gate before any review: identity check of A against the locked frames, and contact timing checked against the real-time clock.
  - Step 9 (performance) needs a stress scene that doesn't exist yet.
