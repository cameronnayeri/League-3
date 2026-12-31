# Styles 2 and 5: how every effect should look, and how to make one

Every ability, basic attack and passive gets drawn in two more styles, next to the current look. Players switch in the testing tools (Tab, Practice, Ability effects) or in the Workshop: Current, Style 2, Style 5.

- **Style 2, `cel`**: like the show Arcane, made in code. Flat shapes in a few pale steps, eaten by round holes, moving in drawn poses.
- **Style 5, `laser`**: like Gimbal without his W. Hard light: straight shards, a white hot middle, a real glow, gone at once.

**All new work is style 2** (Cameron, December 23). Style 5 stays in the switch as it is: do not change it, do not remove it, do not add to it. What this guide says about style 5 is only there to explain what exists.

Look at these first, every time. The shape language is what matters most.

- Pictures Cameron chose for style 2: `/mnt/project-files/particle-style/references/` (slashes, flames-with-holes, explosions, beam, lightning, slam-1, slam-2)
- What Cameron liked, as pictures: `/mnt/project-files/particle-style/base/`
- The same, moving: `/?effects=styles`. The code is `sweep` in `cel` and in `laser`, in `public/fx/styles.js`.

## The core of every effect

Cameron, December 23: "the core tenet of all these particle effects is that like there's a shape, there's like an aggressive shape that like has energy, and it like appears like through energy, and then it like dissipates through these like amorphous circular-ish shapes [...] I think the circles are not really disintegrating it, they're just appearing, and then it's just like getting smaller. It needs to like be engulfed by these like mask circles."

1. **An aggressive shape, full of energy.** Sharp, leaning, with a direction.
2. **It appears through energy**: a flash or a stretched first drawing, full size in 2 or 3 pictures. It never fades in.
3. **It holds** for a moment, whole. No holes yet.
4. **It is engulfed.** Circles, big, medium and small, open at its tail, grow, melt together and swallow it until nothing is left. Meanwhile the shape does **not** shrink and does **not** fade.

Holes that only appear while the shape gets smaller are what Cameron calls Swiss cheese. That is what `flame.fill()` does by itself, and any `alpha`, `s`, `sx` or `sy` that goes to 0 at the end. Use this instead:

```js
const k = D.clamp((t - .2) / .4, 0, 1);                     // whole until .2 s, gone at .6 s. An even speed: it speeds up by itself
D.engulf(C, b, [[body, 'DEEP'], [light, 'LIT'], [core, 'CORE']], q.seed, k, { from: [-1, 0], where });   // flat layers, all eaten by the same circles
D.K.flame.fill(C, b, body, q.seed, k, { from: [-1, 0], heat, hot, where });                              // or one shape in three tones
```

`from` is the side it starts at: the tail for what flies, the foot for a flame. `from: true` starts all round the rim. Examples: Ignite, Rush and Cleanse in `public/fx/spells-cel.js`.

## Every ability has its own shape

Cameron, December 23: "look to see if you are drawing unique arcane/reference i sent-like shapes or if you are just like re-using that curve shape. the reason why the slash earlier was so successful was because it was a unique shape."

That is the most important rule here. The slash was good because its shape belonged to it alone. A crescent under every other ability is not that style, it is a stamp.

1. **Say what it is in one noun, then draw that noun.** A burst cigarette, a jaw, a net, a torn ticket, a nail driven into the street. If your noun is "energy", "impact" or "swoosh", think again: who does it, with what? The noun gives you edges, weight and direction. It must not end up as an icon of that thing.
2. **Draw its leading shape yourself, point by point**, with `shape()`, in `public/fx/paints.js` under "free drawing". Two or three poses of it (pulled back, full, dying) and `morph()` between them.
3. **The shared pieces are never the leading shape.** `flat`, `shard`, `kite`, `arc`, `slivers`, `domes`, `dart`, `shards`, `hot`, `cuffs`, a plain `flame.put()` and everything in `like` may only help: small pieces, trails, dust, marks on the street.
4. **A crescent is only for a blade or claws that really slash**, and then it is the sweeping slash of the style test. Not for wind, dust, shields, water, punches or rings.
5. **The same in style 5.** The pointed diamond with a white middle is a splinter. It may fly off something, it is not the something.
6. **Not a rim round everything.** One color all along the edge of every piece reads as an outline, also when it is not black. Let the deep color show on one side only, put the light where the light comes from, leave some pieces in a single color.

**What the reference pictures teach, besides the slash** (look at them, do not remember them)
- *explosions*: lopsided masses, one big calm bulge beside a small torn one, on a thin neck. The light sits only in the gaps between the lumps, as thin forked webs, never on the rim. Long crooked legs run out along the ground.
- *lightning*: one line that changes its mind. It is fat only at the knees, a thread in between, doubles back, and a second, much thinner line wanders beside it. It lands in a small splash with a flat foot.
- *beam*: the front is a creature: a beak, an eye hole, swept back fins at uneven angles. Behind it one straight core with a loose see-through ribbon wound round it.
- *flames-with-holes*: two or three leaning towers that share one foot. The holes are so big that only bridges are left. No tower is as tall as its neighbor.
- *slam*: torn planks with a step in one side, next to round calm dust. Sharp against round, big against small.
- *slashes*: fat blunt head, bites out of the inside, pale only at the head.

- *moving/water-splash* (`references/moving/`, sent by Cameron, step through its frames): **three drawn things, each in ONE flat color**: a tall pale spear with small steps in its sides, a dark cup of thick petals round its foot, thin broken rings on the water. No rim, no white core, almost no glow: they read because they lie against each other. **Its timing**, 25 pictures a second: a dot, then full height in 3 pictures, then it stands for 8 with only a slight swell, small upright holes open inside it for 6 while the cup sinks, the holes eat it down to one crooked strand in 4, and a few drops are left. It dies from the inside, it does not fade or shrink.

- **`references/moving/` is the most important folder: Cameron keeps adding to it.** Look what is new before you start. Each GIF has its frames on one sheet beside it. Step through them. What they all share:
  - **The outline itself changes from picture to picture.** Nothing is one shape that is scaled up and faded out. *wind-puff*: a fat tongue, then a thin neck with a heavy head, the neck tears, a hook is left, then scraps. *smoke-sparkle*: one skewed spark, then two or three lopsided lobes folding over each other, a hole opens in the middle, odd pieces drift off. *fire-smoke*: a flat jet, a wave of dark smoke on a thin foot with fire only in its folds, then the fire goes out piece by piece while the smoke hangs. *fire*: long licks with a curl at the end that swallow each other.
  - **Big calm areas** in one flat color, with the detail in one or two places. The rest is quiet.
  - **It ends by holes and tears** that leave a few odd pieces, each of another size.
  - So draw four or five poses with the same number of points and run through them: `D.shape(D.through([A, B, C, D], [0, .08, .3, .5], t))`.

- **`references/hits-shapes.jpg` and `hits-15-16.jpg`: hits, for every champion.** Seven hits in one style, and each has another uneven outline: a lopsided star with two long and two short points, a boomerang, a thin torn streak, a hand with four fingers, a sail with a bite out of it. The middle is one big calm white patch, the detail is small teeth on the edge, and one or two points are three times as long as the rest and show the way the hit came from. In the second picture each hit goes small seed, full shape, torn thin, gone, in four drawings. Give each ability its own hit from this family, never the same star. The thin dark outline in them is **not** for us, take only the shapes.
- `references/blood-patterns.jpg` and the `blood-` files in `moving` are for blood.

**Cameron meant this mostly for style 2, and style 5 a bit.**

**Check it with the sheet of silhouettes**, before you work on colors and again at the end:
- `node tools/look.js clobber shapes` draws every effect of one champion as a black shape on white. `node tools/look.js all shapes` does it for everyone.
- It takes 1 to 5 minutes for a champion, so run it in the background.
- Two that look alike: redraw one. You can't say what it is: redraw it. A round star of spikes, a crescent or a ring as the whole answer: redraw it.

## What Cameron said about the first champions (December 23)

For every effect:

- **Never uniform. Always clearly big, medium and small.** Cameron says this more often than anything else. It goes for holes, bolts, shards, claw marks, rings, sparks and gaps: one big one that leads, one or two medium ones, a few small ones, at uneven distances. If you can swap two pieces and nobody notices, change one of them. A loop that draws the same piece six times with a little chance in it is still uniform: write the sizes down by hand.
- **Every violent slash is the sweeping slash of the style test**, in different flavors: claws, blades, bloody cuts. This is the one exception to a shape of its own for each ability. Use it as it is, `like.cel.sweep.cut(q, t)` with your own colors and `q.slash` as its reach, and make the flavor with the colors, the size, how many there are and what flies off it.
- **It looks like the champion causes it.** Trace it back to the feet, the claws, the muzzle or the fist: a trail starts there with thin traces and then swells, dust comes from the foot that pushed off, a hit starts at the hand. Nothing just appears near somebody.
- **Lightning is not a fan of even zigzag lines.** One fat bolt that changes its mind, a medium one that splits off it, a few short thin ones. A ring of it is thin and crackly, with a few thick spots and gaps.
- **Dust is not a flat sticker.** Uneven lumps of a few sizes with a light and a dark side, that roll away from what kicked them up.
- **Keep it simple where the effect is small.** A basic attack's hit is a simple, sharp burst of energy, not a picture of a thing. Save the big idea for the big abilities.
- **Summoner spells are small too.** Cameron: "It's just supposed to be like a green glow." One idea each: a glow, a beam, one sweep. Champions' own abilities carry the big shapes.
- **Fire, not a symbol of fire.** One flame outline with a point on top is an emoji. Fire is a body that sweeps along a path, with a few big and small torn tongues that lean the way it burns, and it is eaten from its root. `blaze()` in `public/fx/spells-cel.js` draws it.
- **Not too many round sides.** Mix long straight edges and sharp corners in, or it looks soft and cartoony.
- **No icons.** Objects drawn as a clean picture, an eye, a suitcase, boxing gloves, a pool float, a heart, look cartoony every time. Take the edges, the direction and the weight of the thing, not its portrait: claws are three torn cuts, not a paw.
- **No drop shadows.** A darker copy of a shape, moved a little to one side, looks like a retro graphic. If a shape needs an edge, give it one all the way round whose corners stay sharp: `D.edged(S, 8)` is the shape grown by 8 with sharp corners, draw it underneath in the deep color. A stroke rounds them off.
- **Round is fine, dull is not.** A round shape has to be dynamic, sharp and interesting: a lean, a crisp edge, a bite, one thick side and one thin side, an outline that changes as it moves. Snorkel's old bubble was a plain, even circle that did nothing, and that is what to avoid.
- **No cartoon bubbles, no drips, no droopy goo.** Water, oil and blood are torn flat shapes with a direction.
- **No hole at the head of something that flies.** The front is whole and solid. Holes belong in its tail, or everywhere once it falls apart.
- **Water is round at the front and spiky at the back.** A full, heavy head, and behind it the torn points. Never thin and jagged all over: that is ice or glass.
- **Holes that eat a shape come in big, medium and small**, never all about the same size. The ones `flame.fill()` makes by itself are quite even, so draw one or two big ones yourself, as holes in `shape()`, and let the small ones come by themselves.
- **The parts of one ability are one family.** The first, second and third use of the same key share their shape, colors and way of moving, and only grow.
- **No flat bottom on a flame.** Its foot is round and fades out a little, also on a hand and on the street.
- **One ability reads as one thing.** If it looks like three separate pieces, join them into one shape.
- **A hit is not bigger or longer than the blow deserves.** A basic attack or a small Q is small. When in doubt, smaller.
- **The point of a hit follows the line of what hit them**: along the shot or the punch, never just up or sideways.
- **Layers.** A mark on the ground in one or two tones looks empty next to the current look. Give it at least as many layers as that has.
- No frames, boxes or marks around somebody that do not tell the player anything.

## The sweeping slash, and what made it work

Read its code (`sweep` in `public/fx/styles.js`) for its layers and its pace, not to take its shape, unless your effect is a violent slash too.

1. **One big shape says it all**, fat near its head, thin at its tail. In black on white you still know what it is and which way it goes.
2. **It covers what it hits.** The outer edge is the reach of the hit.
3. **Layers of flat color**: a dark ghost trailing behind it only while it moves (never beside it, that is a drop shadow), the deep color, a paler leaf inside it, a pale core where it is hottest, pieces torn off its edge.
4. **Fast, then almost still, then gone.** It crosses in 0.13 s, hangs, and is eaten from its tail.
5. **Everything flies the way the blade went.** No piece just pops out in a circle.

## Rules for both styles

**Shapes**
- Few and big before many and small. One leading shape, two or three helpers, then small pieces.
- Very thick to thin inside one shape. Uneven sizes: a tall one beside a short one, never a fan of equal spikes.
- Never hair thin lines at a hit. When a piece fades it gets shorter as it gets thinner.
- **Never black outlines.** No ink line round an effect in any color. Edges come from the next flat color beside them. The darkest a shape may be is a dark tone of its own color (`INK`, `DARK`), and only for a ghost behind, rocks or cracks.
- **Not too cartoony.** No comic stars, no POW bursts, no bouncy round blobs, no sweat drops, no candy pink and purple. If it could be a sticker, start again.
- No soft blurry blobs as the effect itself. Glow lies behind a crisp shape and never blurs it.

**Color**
- Layers of flat color: deep, light, almost white. No smooth fades across a shape.
- One color family for one ability, so you can tell abilities apart in a fight. Stay close to the colors the ability has now.
- White only where it is hottest, and small. If more than a third of an effect is white, turn `white` or `heat` down.

**Pace**
- Before: pull back a little (0.05 to 0.2 s, or as long as the wind up). Then full speed at once, long and thin. Shoot a bit past the end (`pop`). Stand almost still for a moment (0.1 to 0.3 s). Then let go, faster and faster (`leave`).
- Never one even speed. Cameron calls that stiff. Nothing just fades out where it is.
- Style 2 may hold a drawing for 1/12 to 1/20 s (`held`), what flies or swings moves in every picture.
- Hits are short: most of it is over in 0.5 s. What stays on the street only fades. Its shape never moves again.

**Clear in a fight**
- What it hits must be readable: the drawing reaches exactly as far as the ability does. Take sizes from the event (`e.r`, `e.deg`, `e.wide`) or the kit (`u.def.kit`), never typed in, so the sliders still work.
- A warning before a hit is information: use `danger(q, k)` or the same clear edge, in every style. Keep the team colors that tell friend from enemy (`q.team` on a zone: 0 is yours).
- Warning circles without a name of their own (`zones` with no kind) are drawn by `zone.plain` in a champion's style file. It works for everybody since v134.
- People stay visible. Big things on the ground are drawn `under: true`. Nothing covers a champion for more than about 0.15 s.
- Never draw something for a champion this page does not show. `body` and `on` only get those it does.

**From every direction**
- Check all eight, always. What flies uses `q.b`, what lies on the street `q.f` or `GROUND`, what stands up `CARD` or `STAND`.
- What flies on after a hit uses `q.w`: longer up and down the screen, where it would look short.
- **What breaks when it is turned gets a drawing for each view**: up, diagonal up, sideways, diagonal down and down. Left is the mirror of right. `swing()` does this for anything that goes over the head (hammers, tails, uppercuts). Give it your own five drawings when yours moves another way. The hammer slam of the style test is the example.

**True to the ability**
- Think about who does it first. Oil is heavy and glossy, a cigarette flicks embers, a sniper shot is one hard line, a ticket is paper, claws come in threes. Someone who never saw the game should guess what it is.
- Keep what people know from the current look: its colors, its idea, its size. It is the same ability in another hand, not a new one.
- Every part counts: the wind up, the thing itself, its trail, the hit, the miss, what stays, and the marks and passives on people.

## How to make one

Each champion has two files, already on the page. Nobody else touches them:

`public/fx/<champion>-cel.js` and `public/fx/<champion>-laser.js` (Goro's key is `nue`, his files are `goro-...`)

What a file does not draw yet is drawn the current way. All the hooks are explained at the top of `public/fx/restyle.js`, all the tools are in `public/fx/paints.js`.

```js
(window.Restyle ||= {})['clobber-cel'] = D => {
  const { play, like, use, K, C, pop, leave, out, CARD, STAND, GROUND, spot, flat, behind, shard, trace, swing } = D; // K and C change: read D.K and D.C while drawing instead
  D.palette('clobber', { DEEP: '#ea3518', LIT: '#ff9d2b', CORE: '#fff4c2' });
  return {
    show: {
      /* the end of his R: a hit on the ground, as big as the rules say */
      slam(e, u) { if (e.v !== 'blast') return false; // the cone of his E stays the current look
        play({ x: e.x, y: e.y, dx: u.fx, dy: u.fy, area: e.r }, 2.4, (q, t) => like.cel.slam.hit(q, t), { color: 'clobber', under: true }); }
    },
    basic: { hit(u, t) { /* ... */ } },
    body(u, x, y, dt, m) { if (u.qbuf > 0) { D.use('clobber'); D.behind([x, y, 95], 60, .5); } },
    off: ['fists']
  }; };
```

- Free drawing, for the leading shape: `const jaw = D.shape([[0, 0], [40, 30, 1], [90, 10]])`, then `D.K.flame.fill(C, b, jaw, q.seed, age)` in style 2 or `D.glowing(C, b, jaw, [[teeth, 'CORE']])` in style 5. A 1 behind a point makes the line run softly through it.
- `like` holds the effects of the style test. Helpers at most, never the leading shape, except the sweep for violent slashes.
- `play(cast, seconds, draw, { color, under, wait, follow })` for things with an end. In `body`, `on`, `shot` and `zone` you draw right away, once a picture: call `use('your color')` first.
- `D.K` is what you draw on: `flame.put(form, ...)` for flames with holes (0 burst, 1 out of the ground, 2 tail, 3 slash, 4 ring, 5 pool), `flame.bend()` for a slash along a path, `top`, `air` and `low` for flat shapes (`strip`, `round`, `beam`), `hot` for style 5. Easier: `flat()`, `shard()`, `strand()`, `slivers()`, `domes()` in style 2, `hot()`, `dart()`, `shards()`, `broken()`, `pierced()` in style 5.
- Random numbers come from `dice(q.seed)`, so a drawing does not flicker. Time comes from `t` or `D.env.NOW`, never from the computer's clock.
- **Pieces that run by themselves** (auras, sparks off gloves, trails) are not started by an event, so they must be told to stop. Name them in `off`, and in the champion's own current file put `if (env.off('clobber', 'glove sparks')) ...` in front of them. Already there: `fists` (moves with `look.hold`), `hand` (goo in the hand), `burning` (Smokey), `wet` (Snorkel), `lasting` (summoner spells).
- Sounds, screen shake, damage numbers and the flinch of whoever is hit stay as they are. So do the rules.
- A mistake in a drawing never stops the game. It is written in the console and the current look is used.

## The library of themes

One effect for each theme (fire, runes, chains, stealth and so on), that belongs to nobody. Players browse them in the Workshop, page Themes (`/?effects=themes`), by the picture on each button. All rules above count here too, and **unique shapes count the most**: around 70 effects lie next to each other, so one that looks like another stands out at once.

- **Style**: style 2's flat shapes, also for lasers, neon and hextech. Themes that were already made in style 5's hard light can stay. `style` says which one it is.
- **Find the noun first.** Not "ice" but a row of icicles that fall like a gate. Not "time" but a clock hand that sweeps back and undoes the crack. Take what only this theme can do.
- **Use the whole stage.** Something thrown, something that grows out of the street, something that closes round somebody, something on the champion alone. Not ten hits on the dummy in a row.
- One effect for each theme, 1 to 3 seconds long, with a start, a hold and an end.

**One file for each group**: `public/fx/themes-elements.js`, `themes-magic.js`, `themes-dark.js`, `themes-arms.js`, `themes-signals.js`. Only touch yours. The top of `public/fx/themes.js` lists what a theme needs and what it may use, and `crystal` in `themes-elements.js` is the example. The planned keys of each group are at the top of its file. Nothing of this is loaded in a match, so drawings may be long, but they still have to run smoothly.

1. Add the theme to your file: `key`, `name`, `say` (one plain sentence, no em dash), `style`, `lasts`, `pic`, `play(S)`.
2. `node tools/themes.js fire` makes a sheet of five moments. Look at it. `node tools/themes.js fire .1,.3,.6 all` shows all eight directions, needed for everything that flies or is swung.
3. `node tools/themes.js fire pic` makes the picture on its button by itself, at the second in `pic`. Choose the second where it is at its best, and run it again after every change of the drawing.
4. `node tools/themes.js shapes` draws the whole library as black shapes. Fetch the others' work first, then compare. Two that look alike: change yours.
5. `npm test themes` checks that every theme is complete and has its picture.

Give your colors names that start with `t ` and the theme (`D.palette('t fire', ...)`), so they never overwrite a champion's.

## Check it

- `node tools/look.js clobber` lists the names of all his effects. Work through that list: it is the list of what has to be done. Skip "Not used now".
- `node tools/look.js "Clobber R slam"` makes one picture: Current, Style 2 and Style 5 under each other.
- `node tools/look.js "Clobber R slam" cel all .3,.4,.6` shows style 2 in all eight directions. Do this for every effect, and look at the picture.
- `node tools/look.js "Clobber R slam" laser 0 .4 close big out=/tmp/x.png` makes one to send.
- In the Workshop, `/?effects=library` plays any effect in any look and any direction, slowly if you like.
- `npm test restyle` checks that every name you hook onto exists.

An effect is done when: its silhouette is like no other on the sheet, you know what it is and whose from one still picture, it reaches exactly as far as the ability, all eight directions are good, it has a pull back, a hold and an end, it has no black outlines, and it is as much its own thing as the sweeping slash.

## Several people at once

- Only touch your champion's two files, and their own current files for `off`. Something missing in `paints.js` or `restyle.js`? Make it in your own file. If others need it too, add it at the end of `paints.js` in a push of its own, and do not change what is there.
- `game.js`, `world.js`, `page.html` and this guide are done. If a hook is missing there, keep the change to that one line.
- The log in `people/Cameron/CLAUDE.md` joins by itself when two people add lines (`.gitattributes`). Always `git fetch origin Cameron` and merge before you push.
