# VFX lessons from Eon's Q

What about 60 rounds on one effect taught us, so the next 40 effects skip it. Newest understanding, not history.

## How to work

1. **One change per round.** When several "good ideas" go in at once, the result gets worse and nobody can tell which change did it. Every round is one named variable, or a few variants that each change one thing, against an unchanged A.
2. **Check frame by frame, zoomed, before showing anything.** Game-speed video hides problems and invents others. Look at 0.05 s steps around the head, next to the reference, at the same scale. Then show the video.
3. **Omie decides. The implementer doesn't pick winners or iterate alone.** Stop at every review point.
4. **Omie never paints.** Textures come from image AI (ChatGPT, Midjourney) as clean black-and-white masks, or from scripts. Anything else needs a tool that does the work.
5. **Lock what was approved, with every setting written out.** Presets that only hold the changed keys silently move when a default changes. Keep reference frames and compare new captures by PSNR. Two runs of the same capture land at 32 to 38 dB, so anything far below that is a real change.
6. **Captures must be deterministic.** A loop that plays live before freezing can land on a different cast, with a different seed and a leftover hit light. `freezeAt` now starts clean when it goes back in time. Anything that ages with real time instead of the frozen clock (the hit light, the target flash) was wrong in every capture of contact. Captures must run every effect from the simulation clock, and slow motion needs real frames (120 a second), not stretched 30.
7. **Keep the reference and our version on the same scale, the same moments and the same crop.** The comparison only means something then.

## What the look needed

- **The structure mattered more than the texture.** For many rounds a texture scrolled inside a moving shape, and no tuning made it read like the reference. In the reference, the body stays behind in the world where the head passed and ages there. "Ages in place" (material age = time since the head passed that spot) was the change that made it read right.
- **Finite strokes beat endless strips.** Tiling strips look like a conveyor belt. A few separate strokes, each born at a point on the path, each making part of a turn, each with its own length and thickness from a seed, read as energy.
- **Height fields beat flat masks.** A flat AI mask can't erode nicely. Turned into a height (brightest on the spine, zero at the edge, round profile), a rising cut thins strokes from their edges, and the top of the height gives highlights for free. A linear (cone) profile broke into specks. The round profile `sqrt(1-(1-k)^2)` didn't.
- **Straighten the AI strokes.** Strokes drawn diagonally in a tall image waste resolution and turn into specks. They're straightened along their centre line into a 512x256 cell with the fattest part at a fixed height.
- **Premultiplied alpha, not pure additive.** Additive turns every overlap white and loses dark gaps on a dark street. Premultiplied keeps colour and see-through gaps, and only the hot spot goes above 1 for bloom.
- **A dark backing fills the gaps.** It was the fastest way to make the effect worse. Gaps between strands must stay open.
- **Cohesion must stay thin.** A link between the strands and the head built from the wide soft layer filled the gaps. Built from the bright core of the strokes, it stays thin.
- **Colours change after tone mapping and bloom.** Judge colours in the rendered frame, never by the hex values.

## Technical traps

- GLSL `smoothstep(a, b, x)` with a > b is undefined. Write `1.0 - smoothstep(b, a, x)`.
- `AdditiveBlending` with an alpha of 0 adds nothing. A pure light-adding layer needs custom One/One blending.
- Something at z = 3 is under the street surface. Ground layers sit at z ≥ 11 (the game's ground marks) or use depth fade.
- Feathering or warping the head forward pushes it past the end of the quad and cuts it off flat. Shape changes act on the back and sides only.
- Two captures at once collide (the same ports). Run them one after the other.
- A Python slice found `void main()` in the vertex shader first. Edit shaders by unique anchors, and render A after every code change to prove it didn't move.
- Don't install packages without asking (numpy was refused). Plain Node and ffmpeg did everything.

## Approaches that failed, so don't try them again for this kind of effect

- Effekseer shots cut from Midjourney paintings ("Night sky"): good stills, but they read as a flat sticker in motion.
- Real 3D twisted meshes in Effekseer: hard to control, no better in motion.
- Noise-only shaders (flow noise, erosion, colour ramps) without a designed shape: they read as generic smoke.
- Two sliding copies of a swirl strip: a conveyor belt, and the second copy filled the eyes.
- An oval "football" outline: it became a solid blob.
- A lower effect resolution for a "painted" feel: it helps a little (D uses 0.33), but it isn't a style by itself.

## In the game (public/vfx.js)

- The game itself has no glow, tone mapping or lights. Effects get their own layer: drawn premultiplied into a half-float picture at a third of the resolution, given their own glow, tone mapped, then laid over the game. The city keeps its look.
- three's bloom adds to alpha as well as to colour. On a see-through layer that dims the game wherever it glows. Its blend is set to add light only.
- Run the bloom at full screen size even when the layer is smaller, or its spread grows as the layer shrinks.
- The ink pass leaves a scissor box switched on. Switch it off while the effects layer draws, then restore it.
- Every soft shape must reach zero before the edge of its square, or the glow draws the square's outline.
- When tiling frames into a contact sheet, don't mistake the crop edge for a hard edge in the effect. Look at one frame whole before chasing it.
- The engine sends no event when a shot runs out of range, and a hit doesn't say which shot hit. The trail outlives its shot on the page by itself: once a shot stops arriving, it ages in place where it was last seen.
