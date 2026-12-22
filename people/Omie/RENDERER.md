# Renderer and effects: assessment and plan

2026-12-21, before the clean up of the same day: `retro()` is called `mooded()` now, the retro look, lit mode and shadows are gone, and the effects of each champion moved from `world.js` to `public/fx/`. Investigation only, no production code changed. First consumer: Servo's new W (a laser that melts a strip of street into reflective tar).

Every claim is marked by how we know it: **[code]** read in the repo, **[measured]** timed, **[spike]** tried in a throwaway test that patched scripts in the browser and never touched the repo, **[estimate]** judgement.

## Summary

1. **W's ground needs no renderer rewrite.** A depth-tested shader surface under the characters already works through `R.single()`, as the bathhouse water does. [code, spike]
2. **A cubemap is the wrong reflection for our camera.** Reflect a side-on photo of the real street fronts, taken once when the map loads. It gave recognizable buildings, windows and gaps. [spike]
3. **Lights are cheap and look good.** Eight unshadowed lights inside our own material hook cost about 0.15 ms and suit the flat look. [spike]
4. **We already draw the depth we need.** The ink pass redraws the scene into its own target. Making that depth readable over the whole screen cost about 0.3 ms. [spike]
5. **Keep the main picture as it is.** Moving it to linear HDR would change how existing marks and Cameron's decals blend.
6. **CPU is the tighter limit, not the GPU.** Every solid object is drawn twice a frame.
7. **Merge with Cameron first.** Their branch has 91 commits not in `main`, changes the same renderer code, and conflicts with ours in 14 files.

## 1. How a frame is made today

```
engine.js (60 steps/s) -> server.js / online.js -> game.js draw()
  1. game.js fills the pen: ground marks, zones, lock-on, light pools
  2. world.js frame(): turns units, shots, zones into items { model, x, y, z, ... }
  3. gfx.js frame():
     a. main scene -> canvas      flat colour, mood, fog; three's depth and sorting
     b. same scene again -> ids   a number per inked thing, solid black for the rest
     c. ink line -> canvas        where numbers meet
     d. vfx.js draw() -> canvas   Eon: layer, bloom, tone map. Then Servo: the same again
  4. game.js 2D canvas on top: health bars, damage numbers, lock-on brackets
```

| Topic | What is there |
| --- | --- |
| Targets | Canvas; `ids` (8 bit, full size, own depth); `layer` (half float) plus the bloom chain; `lo` (retro, never used by the game) |
| Order in the main scene | Solid things, then see-through: city light pools 0, pen 5, shards 6, fog of war 90 |
| Heights | Street 0 to 8, rails 12, pen 11. Characters stand at 0 |
| Materials | `MeshBasicMaterial`, vertex colours, small textures. `retro()` adds mood, distance fog, the cutaway and the hit flash to every one. This is the engine's main extension point |
| Lighting | None at run time. City faces are shaded when built, lamps are additive pools. A lit mode with sun and shadows exists but nothing switches it on |
| Colour | three works in linear and converts to sRGB as it writes the canvas, so **blending happens in sRGB**. Raw shaders (pen, veil, shards) write display colours directly |
| Tone mapping, bloom | Only on the effects layer |
| Effects depth | None: `depthTest: false`, drawn after everything, including the fog of war |
| Edges | Canvas antialiasing only below 1.5 pixel ratio |

**Keep:** the items list as the only way in; `retro()` and the shared mood values; the pen; the city as merged chunks; a separate HDR effects layer so characters stay flat; the game-speed effects clock (`NOW`); effects as plain functions of time.

**Problems found on the way (not fixed):**
- Eon's Q is approved at 0.33 effect resolution. While any Servo effect shows, both share one layer at the higher setting (1.0), so Eon's Q gets sharper. Separate passes do not fully isolate them. [code]
- Ten shader programs are first linked when the first effect fires. [measured] That may cause a hitch; I did not time one.
- Automatic quality only lowers resolution. That cannot help when the CPU is the limit.
- Smog and cloth use real time, so slow motion does not slow them.

## 2. Ground materials

**Already possible.** `R.single(geometry, material, order, z)` puts any shader in the main scene, depth-tested, and marks it soft so the ink pass skips it. My spike strip was hidden correctly by Servo, lamp posts and rails. When I bypassed `single()`, the ink pass outlined it, so surfaces must go through it.

**What is missing** is a small wrapper, so each effect does not repeat the plumbing. `retro()` works by replacing three's include lines, and it worked on a custom shader that contains them. [spike]

```js
// public/ground.js
const tar = R.surface({ uniforms, frag: `
  void surface(vec2 at, vec2 uv, inout Surface s) {   // at: world. uv: along, across, in units
    s.base = ...;    // takes the mood, fog and lights
    s.glow = ...;    // added after the mood, so night does not dim it
    s.alpha = ...;   // irregular edge
    s.height = ...;  // the wrapper turns it into a normal
  }` });
tar.strip({ x, y, dx, dy, len, wide, age, seed });
```

- One quad at height 9.5, order 4: above road paint, below the pen, so range rings stay readable on it. Rails at 12 stick out, which looks right.
- The shape is a distance field in the shader with noise on the edge. **The true gameplay edge must stay readable**: noise only cuts inward or adds decoration outside.
- Normals come from a height function. No height textures or simulation.
- **Cooling per position needs no stored state.** Age at a point is `zone.t - distance / speed`. Smokey's R already does this: `Cast.spill()` gives each spot's age, and rules and drawing share it.
- Overlapping strips sort by age. Merging them into one pool is a later question.

## 3. Reflections

I cast reflected rays from 704 lane points against the real city. How often they hit a building:

| Angle of the reflected ray | Flat liquid | Where it applies |
| --- | --- | --- |
| 38 degrees | 28% | Top of the screen |
| 56 | 16% | Middle |
| 74 | 3% | Bottom |
| 28 to 12, bent toward the horizon | 50 to 82% | Artistic choice |

A physically correct puddle here mostly reflects empty sky. Two more facts: the camera's rays are nearly parallel, so a long strip sees only about 25 degrees of a cubemap; and real reflectance looking down this steeply is low. **We need a designed reflection, not a correct one.**

| Option | Verdict |
| --- | --- |
| Procedural sky or skyline | Good fallback for sky colour. Not our streets |
| Cubemap at map load | Worked technically, nearly flat colour in practice. No |
| Local probes | Same weakness, more upkeep. No |
| Planar | The only one that shows characters. Draws the scene a third time. Later, characters only, if wanted |
| Screen-space | Needs readable colour and depth, and most rays leave the screen. No |
| **Facade strip** | **Recommended** |

**Facade strip.** `bath.js` water bends the reflected ray with noise, finds where it meets the painted wall, and reads the picture there. Do the same outside: at map load, photograph each lane's north side with a side-on camera into a 4096 x 256 texture (4 MB). In the shader, meet the ray with that wall and compress its height so low windows come into view. Position along the street stays true, so tar outside a shop reflects that shop.

- Compression of 0.3 with gentle ripples read best in the spike. My ripples were too busy and the result too bright for black tar; both are art values.
- Capture without mood and apply the mood in the shader, so changing the mood needs no new photo.
- In alleys, reuse the nearest lane's strip. It is invented, and nobody can tell through ripples.
- Lanes bend, so the wall position comes from the map per strip.
- The capture took about 200 ms, once. I did not split shader compiling from drawing. Do it during loading, never on cast.

## 4. Light from effects

| | three's lights | Lights in `retro()` |
| --- | --- | --- |
| Works on current flat materials | No, needs the lit materials | Yes |
| Keeps the approved look | No | Yes, zero change with no lights |
| Reaches city and characters | Only if all are switched over | Yes, `retro()` is on both |
| Cost | Not measured | 0.15 ms for eight |

The old effects sandbox used six three point lights and only worked by lighting the whole scene. Use the second option:

```js
W3.light({ x, y, z, r, color, power })   // called each frame, like svLights today
```

- Eight at most. When there are more, keep the strongest near the camera centre.
- World position is already available, and face normals come from its derivatives, so facets catch light without new data.
- Characters should take less than the street, with a cap, so team colours and silhouettes stay readable.
- Pen, smog and shards do not receive light. Fine for now.
- `svLights` pools can stay until each one is moved over.

## 5. Depth and compositing

| Need | How |
| --- | --- |
| Ground under characters | Main scene, order 4 (section 2) |
| Effects hidden by the world | Effects layer reads the `ids` depth in the shader |
| Soft meeting with ground and walls | Same read. `depthFade()` exists in git at `7ff58ae`, `people/Omie/fx/toolkit.glsl` |
| Always visible | A per-effect setting that skips the read, or the 2D canvas |
| Shared bloom | Groups, below |

Reading depth in the shader, rather than sharing a depth buffer, matters because the effects layer can be a different resolution. When no soft effect is on screen the ink pass keeps its smaller area. The depth is not antialiased, so edges need about a pixel of softness.

Turning depth on changes approved effects: Servo's lens glow could stop fading by facing, for example. It is off by default and each effect opts in with a review.

**Bloom groups.** Replace the hard-coded Eon and Servo passes with a table:

```js
VX.group('eon',   { resolution: .33, bloom: .46, from: .35 });
VX.group('servo', { resolution: 1,   bloom: .22, from: .6 });
```

1. Each group draws into its own target at its own resolution. This fixes the Eon problem above.
2. Each group's bright parts, by its own threshold and strength, add into one shared buffer.
3. That buffer is blurred once, then everything is tone mapped and laid down.

Blur is linear and both use the same spread, so a group alone on screen should match today, apart from rounding. Where groups overlap, tone mapping will differ slightly. This is tidiness and scaling: a second group costs about 0.5 ms today, so **it should not hold up W**.

**Do not convert the main scene to linear HDR.** three writes linear to any offscreen target, so sRGB blending would change for every pen mark, light pool and fog edge. Cameron's multiply decals are tuned to display grays and would shift too. W's hot glow can come from its own shader's soft edge plus a normal effects-layer piece.

**Built (December 22), for Servo.** The effects layer reads the `ids` depth in the shader (`SOLID` in `strips.js`, on in every `VX.servo` piece and every `VX.drawing`). `frame()` hands it over in `camera.userData.solid`. The blue of the numbered picture says whose metal a pixel is.

- **Who hides what:** only the metal of the one who made the effect, and the ink line round it. Other people, houses and the street hide nothing, so a beam stays readable on everyone it crosses.
- **How to use it:** `VX.by(own)` before the pieces, `own` is `{ body, ring, dir }`: his inked item of this picture, the middle of the emitter's front and where it points. Everything asked for after it is his. A paint needs nothing: what it draws with cover is solid and hidden, what it adds without cover is light, and a little of that stays on the metal beside the emitter.
- **A part without ink of its own** (the light inside Servo's barrel) says `partOf: body` in its item, so it counts as his metal.
- **Not solved:** somebody standing in front of his head is not his metal, so the light of a hidden mouth shows on them. The numbered picture knows only the nearest thing.

## 6. Organisation

**Duplicated or in the wrong place:**
- `vfx.js`: Eon's bolt and Servo's ten modes in one shader, with `servo()` as the only general draw call.
- `world.js`: about 25 Servo functions beside match drawing. Cameron's branch adds about 550 lines more, much of it effects.
- Noise and hash functions written again in `gfx.js`, `vfx.js` and `bath.js`.
- Beams, ribbons and trails: `juice.js` trails, Snorkel's jet and net on Cameron's branch, Servo's slug and arcs.
- Cameron's additive sheets, multiply decals and flame pictures are useful to everyone but live in champion code.

**Proposed files:**

| File | Holds |
| --- | --- |
| `gfx.js` | Frame, passes, `retro()`, lights, depth. No champion names |
| `glsl.js` (new) | Shared text: hash, noise, erosion, height to normal, depth fade |
| `ground.js` (new) | `surface()`, strips, facade reflection |
| `vfx.js` | Groups, bloom, and general pieces: slug, arc, burst, beam |
| `fx/<champion>.js` (new, as each is touched) | Art direction: when, where, colours, timing |

- Rule: engine files never name a champion; champion files never create a render target.
- Move code when a champion is being worked on, not in one large rewrite.
- No build step, so shader pieces stay strings. New files must be added to the list in `server.js` and to `page.html`.

## 7. Performance

RTX 3060, Ryzen 5 3600, headless Chrome, 3 second averages. GPU timer results at light load vary by a few tenths of a millisecond, so read small differences as "small", not as exact.

| Scene | JS per frame, median / p95 | GPU | Draw calls |
| --- | --- | --- | --- |
| City match, mid lane, 2544 x 1345 | 5.3 / 8.9 ms | 3.2 ms | 105 |
| Arena, few units, 1904 x 985 | 7.6 / 12.3 | 5.3 | 197 |
| Arena, 10 champions | 9.8 / 15.9 | 6.8 | 273 |
| Arena, 10 champions and 40 minions | 12.8 / 20.4 | 8.8 | 353 |

The arena runs include about 2.5 ms of JS from the Workshop panel, which a match does not have. Our matches are 3v3, so ten champions is a stress test. Abilities were not firing in the crowd test.

**Bottlenecks, in order:**
1. Drawing objects one by one on the CPU. In the crowd, `gfx.frame` is about 8.7 ms, most of it three's `render()`, called twice.
2. The ink pass: 152 of 353 draws. Cameron's hover outline adds a third scene draw while something is highlighted.
3. Bones and matrices, about 2 ms.

| Feature | Cost | How we know |
| --- | --- | --- |
| Effects layer, per group | about 0.5 ms GPU, 15 to 18 draws | measured |
| Depth readable, full screen | about 0.3 ms GPU, no extra draws | spike |
| Eight lights | about 0.15 ms GPU | spike |
| Tar strip with reflection | under 0.3 ms GPU, 1 draw | spike |
| Facade photo | about 200 ms once | spike |
| Planar, whole scene | 3 to 5 ms JS in a crowd | estimate |
| Weak laptop graphics | 8 to 15 times these GPU numbers | estimate, **must be tested** |

Next real gain, separate from W: write ink numbers in the main draw instead of drawing everything again. It needs an offscreen main target, so it meets the colour problem above. Not now.

## 8. Roadmap

Each phase is its own commit and review. Phases 1 to 4 are what W needs.

**0. Agree first (no code)**
- Cameron's branch goes into `main`, then `main` into Omie. The `gfx.js` work should start after that.
- Settle W's rules (questions below).

**1. Ground surface**
- Files: new `ground.js` and `glsl.js`, a small hook in `gfx.js`, lists in `server.js` and `page.html`.
- Reuses: `single()`, `retro()`, bath noise.
- Result: a plain dark strip with an irregular edge in a Workshop scene.
- Risk: `retro()` depends on three's include names, so a three upgrade can break it. Add a check that fails loudly if a replacement is missed.
- Check: characters, rails and posts hide it; range rings show on it; no ink line; all three moods; pictures without it match before.

**2. Facade reflection**
- Files: `ground.js`, `world.js` (photo after the city is built, and again when the map changes).
- Depends on: 1. Reuses: the bath water's ray and wall maths.
- Risk: loading time; `city.js` faces that were never meant to be seen side-on.
- Check: a still at three places on each lane. Can someone name the building?

**3. Lights**
- Files: `gfx.js` (`retro()`), `world.js` (`W3.light`).
- Depends on: 0. Independent of 1 and 2.
- Risk: touches every material. With no lights the picture must be unchanged, compared by PSNR.
- Check: one light crossing a street with every champion, all moods.

**4. Servo W**
- Rules first, on the server: `champs.js`, a strip zone, its fields in `server.js` and `online.js`, tests. Then drawing: melt front, blue heat, cooling, tar.
- Ripples round feet: pass the nearest few unit positions to the shader. No simulation.
- Laser: a beam piece in `vfx.js`, always visible at first.
- Check: the drawn edge against the hit area view; readability with ten units on it; slow line test.

**5. Depth for effects**
- Files: `gfx.js`, `vfx.js`. Depends on: 0. Off by default; the laser is the first user.
- Risk: units hiding effects players need to see. Gameplay-critical pieces stay visible.

**6. Effect groups and one bloom**
- Files: `vfx.js`. When a third champion needs the layer.
- Check: Eon's Q and Servo's Q alone, before and after, by PSNR, then by eye.

**7. Tidy as we go**: champion effects move into `fx/` as they are next worked on. Preload effect shaders during loading.

## Not worth doing now

- **Unnecessary:** a frame graph, deferred rendering, WebGPU, three's lights and shadows, stored height maps or fluid simulation.
- **Premature:** consolidating bloom before W, planar reflections, a general particle engine. Collect Cameron's sheets into shared pieces first; add instancing when a measurement asks for it.
- **Misguided for this game:** cubemaps and screen-space reflections (our camera angle), linear HDR for the whole scene (breaks tuned blending), one shared look for all champions' bloom, physically correct tar.
- **A style question:** `designs/city.md` asks for no rain reflections and unlit colours. Shiny liquid is new. Keep it to abilities so it stays special.

## Decisions needed

1. **Does this W replace the Electric shot built in stage 3D?** The brief changes the rules (a swept strip instead of a ball and a round field), so it needs new server rules: damage, slow, width, length, speed, how long it lasts.
2. **Is the strip straight and fixed when cast?** I assumed yes. That keeps it one zone message with no history. A strip that follows a moving aim needs a stored path.
3. **Is a designed reflection acceptable?** True position along the street, invented height.
4. **Must characters show in the tar?** I assumed no for the first version.
5. **Who merges what, and when, with Cameron?**
