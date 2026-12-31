# Ground surfaces

`public/ground.js` puts any shader on the street, under everyone. `public/glsl.js` holds the shader functions it shares. Phase 1 of [RENDERER.md](RENDERER.md). Gimbal's W and Smokey's oil are made with it.

**Try it:** Workshop, Champions, Ground surfaces, Open or close the test bench. Four views, four layouts, sliders, moods, pause, champions walking over it.

## Using it

Make the surface once, **while loading**. Its shader takes about 60 ms to get ready, in the background.

```js
const tar = Ground.of(R).surface({
  name: 'tar',
  params: { heat: 0, ripple: 4 },        // each strip's own numbers, up to 8, and their defaults
  uniforms: { wall: { value: null } },   // shared by all strips
  head: 'uniform sampler2D wall;',       // declare the uniforms, add functions
  height: 'return layers(at / 80.0, 2, strip.seed) * p_ripple;',
  surface: `
    float d = boxShape(uv - vec2(strip.len * 0.5, 0.0), vec2(strip.len, strip.wide) * 0.5, 30.0);
    s.alpha = coverage(wornEdge(d, at, 40.0, 100.0, strip.seed), 5.0);
    s.base = vec3(0.012);
    s.glow = vec3(0.1, 0.45, 1.5) * p_heat;` });
```

Then ask for strips every picture, for as long as they should be there:

```js
const stop = Ground.of(R).paint(now => {
  for (const z of melted) tar.strip({ x: z.x, y: z.y, dx: z.dx, dy: z.dy, len: 600, wide: 220, age: now - z.born, seed: z.seed, heat: 1 });
});
```

`stop()` ends the painting, `tar.drop()` frees everything.

| In the shader | What it is |
| --- | --- |
| `at` | The spot in the world, in units |
| `uv` | The spot in the strip, in units: `x` from 0 at the start to `strip.len`, `y` from minus to plus half the width |
| `strip.len .wide .age .seed .dir` | This strip |
| `p_name` | This strip's own number |
| `time` | The match clock. Stops when paused, slows in slow motion |
| `s.base` | Colour. Mood and fog change it |
| `s.glow` | Light added on top. Night does not dim it, distance fog does. It works outside the shape too: set `pad` to make room |
| `s.alpha` | How much it covers, 0 to 1 |
| `surfaceNormal(at, uv, step)` | Which way the pretend bumps face. Needs `height` |

Colours are linear, as in three.js. Other settings: `order` (4), `z` (9.5), `pad` (0).

`glsl.js`: `hash`, `noise`, `layers`, `boxShape`, `wornEdge`, `coverage`, `ageAt`, `normalFrom`, `bounce`, `fresnel`. Add one when an effect needs it.

**Edges:** `wornEdge` and `coverage` only cut inward, so nothing is drawn outside the real area. The drawn edge can be up to `amount` inside the hitbox, so an ability still needs a clear line on the true edge.

## Reflections of the street

Phase 2 of [RENDERER.md](RENDERER.md), in `public/fronts.js`. Say `fronts: true` and the surface can mirror whatever stands along it:

```js
surface: `...
  vec3 here = vec3(at, vWorld.z), n = surfaceNormal(at, uv, 3.0);
  Front f = front(here, n, 300.0, 0.5);          // 300 units of house fit in the strip, blur 0.5
  float k = fresnel(here, n, 0.5);
  s.base += f.base * 0.5 * k;                                              // walls: the mood colours them
  s.glow += (f.glow * 0.6 + skyColor() * f.sky * 0.12) * k * s.alpha;      // lit windows, signs and sky: night does not dim them`
```

- It cuts the map into rows and takes a flat picture ahead from each one. It knows nothing about lanes or houses, so any map works, also one changed while the page is open.
- **Designed, not true.** The camera looks down so steeply that a real mirror shows mostly sky. The houses stand upside down along the strip's far edge. What is where along the street is true, and it slides a little with the camera.
- `tall` is the main choice: 150 is shop windows, 300 a whole front, 480 a skyline. The bumps of the surface bend it.
- Only the map is in it: no champions, minions, towers, lamp light or smog. For our camera, which always looks the same way.
- Nothing is photographed, and no memory used, until a surface asks for it. Then one row a picture: 27 rows on the city map, 54 to 75 ms in all, about 70 MB on the graphics card. Until it is ready the surface shows only sky. Changing the mood needs no new photos.
- The plan was one long picture of each lane's north side. Rows need no lanes, so alleys, squares and the next map work too.

## Lights from effects

Phase 3 of [RENDERER.md](RENDERER.md), in `public/gfx.js`. A light that falls on the street, houses, champions, minions and ground surfaces near it. Ask again every picture, for as long as it should shine:

```js
env.light({ x, y, z: 80, r: 400, color: '#4a9dff', power: 3 });   // in public/fx/. R.light in the engine, W3.light in game.js
```

- `r` is how far it reaches, `power` 1 is faint, 3 a strong effect. Fade `power` to fade it out.
- Each face has one brightness, from the way it points, so the flat look stays. Champions take a bit less than the street and never wash out. Night does not dim it.
- 8 shine at once. When more are asked for, the weak, small and far ones are left out.
- With no lights the shaders skip it all and nothing is sent.
- A ground surface is lit by its `s.base`, so black stays black. For something wet add a glint: `if (lMany > 0) s.glow += lightShine(here, n, 60.0) * 0.8 * s.alpha;`
- No shadows: a light shines through walls. Keep `r` small in narrow alleys. Marks on the street, smog and glowing things take no light.

Try both in the test bench: Lights, and the Reflective view.

## Tar

`public/tar.js`: melted street, thick and nearly black. Gimbal's W uses the look `W`, a mix of the three studies. It is got ready when a Gimbal is first seen in a match, never otherwise. With `speed` and `left` a strip melts along its length and sinks back at the end; `cx`, `cy` and `ca` send a wave from where something fell in.

- Three looks, one shader: A heavy tar, B glossy melted asphalt, C stylized viscous liquid. Test bench: Tar A, Tar B, Tar C, each with its own sliders and a copy button. `seed` gives another shape.
- One chain: the outline is a distance, the thickness follows from it (bead, lip, basin, folds), the way it faces follows from the thickness, and everything that shines looks only at that.
- It fills about 80% of its 600 by 220 strip (74 to 83 by look and seed) and 2% lies outside (at most 4): tongues and droplets. The ability still needs a clear line on the true edge.
- The outline is worked out for every pixel, for three spots at once (here, a step along x, a step along y: the parts of a `vec3`). Its tongues and droplets are the same for a whole strip, so `pieceOf()` works them out once in the page and hands them over in a small picture, one row for each strip.
- Its 50 noises go through `MANY` in `glsl.js`, which has two ways: tar takes the one that loads quickest, Smokey's oil the one that draws quickest. A text is made for one or the other: `HEAD(many)`, `LOOK(many)`.
- Loops stand early in the shader, the long plain sums after them: for the way that draws quickest, that made it load quicker.

## Cost of reflections, lights and tar

RTX 3060, 2544 x 1345, a paused 3v3, GPU time of a whole picture, League closed. The timer sees differences of about 0.2 ms.

| | GPU ms |
| --- | --- |
| Before all of this | 5.9 to 6.1 |
| All of it there, nothing on | 5.5 to 6.3 |
| 1 mirror strip, or 8 lights | no difference seen |
| 1 tar strip, any look | 0.1 to 0.2 more |
| 24 tar strips | about 0.7 more |
| Tar over the whole screen | about 1.0 more |

In a real Firefox window the same late fight ran at 113, 138 and 142 frames a second before (three stretches, three runs each) and 105, 133 and 143 after, with nothing on. A paused copy of it showed no difference. So up to half a millisecond of idle cost is possible, close to the noise.

## How it works

- All strips of a surface are one instanced draw: one material, one shader, however many. The newest strip lies on top.
- It goes through `R.single()`, so units, walls and rails hide it and it gets no ink line. `mooded()` gives it mood and fog. If a three.js update breaks that, the console says so.
- Each strip is a few numbers sent every picture. Nothing is stored, so there is nothing to clean up when one ends.

**Changed from the plan:** the plan had `s.height`. A normal needs the height at three spots, so height is its own function.

## Where it touches other files

| File | Change |
| --- | --- |
| `public/world.js` | One line in `frame()`, before the scene is drawn |
| `server.js` | One new line with the three files |
| `public/page.html` | One script tag |
| `public/show.js` | The button for the test bench |

Checked against Cameron's branch: the same 14 files conflict with and without this, and no file got more conflicts.

## Checked

- Size: the flat strip is 600 by 220 on screen, within 4 units on every side.
- Clock: 1.00 times real time normally, 0.25 in quarter speed, 0 when paused.
- Champions and towers hide it, range and selection rings lie on top, no ink line round it, all three moods, three overlapping strips.
- Glow is the same in Dusk and Night, within 3 of 255.
- 600 surfaces made and dropped: shaders, shapes and textures the same as before.
- `npm test` passes.

**Cost** (RTX 3060, Ryzen 5 3600, 2544 x 1345, headless Chrome, test bench open for all):

| | Draw calls | Shaders | GPU, three runs |
| --- | --- | --- | --- |
| No strips | 125 | same | 4.04, 3.98, 4.00 ms |
| 1 strip | 126 | same | 4.19, 4.00, 3.80 |
| 24 strips | 126 | same | 4.17, 3.98, 4.07 |
| 1 strip over the whole screen | 126 | same | about 0.4 more than a small one |

A normal strip costs less than this can measure, and so does its JavaScript. The timer only sees differences above about 0.2 ms. The open test bench itself costs about 0.7 ms of JavaScript, which a match does not have.

## Limits

- **Shoes sink in.** Anything below height 9.5 is covered, but its ink line is still drawn over the surface. Ground marks do the same. It may suit a liquid; to be judged with the real tar.
- A very slanted or upright strip stretches the houses, since the same height has to fill it.
- Flat strips only. Another shape can be drawn inside a strip with its own distance function.
- Overlapping strips cover each other, they do not melt together.
- The street is treated as flat. Rails (12) stick out of it.
- The fog of war darkens it like the street. It does not hide it: whoever draws an enemy's strip must decide if it may be seen.
- Strips off screen are still sent. Fine for dozens.
- Only tested on one graphics card.
