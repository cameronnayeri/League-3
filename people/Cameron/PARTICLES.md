# Styles 2 and 5: how every effect should look, and how to make one

Every ability, basic attack and passive gets drawn in two more styles, next to the current look. Players switch in the testing tools (Tab, Practice, Ability effects) or in the Workshop: Current, Style 2, Style 5.

- **Style 2, `cel`**: like the show Arcane, made in code. Flat shapes in a few pale steps, eaten by round holes, moving in drawn poses.
- **Style 5, `laser`**: like Servo without his W. Hard light: straight shards, a white hot middle, a real glow, gone at once.

Look at these first, every time. The shape language is what matters most.

- Pictures Cameron chose for style 2: `/mnt/project-files/particle-style/references/` (slashes, flames-with-holes, explosions, beam, lightning, slam-1, slam-2)
- What Cameron liked, as pictures: `/mnt/project-files/particle-style/base/`
- The same, moving: `/?effects=styles`. The code is `sweep` in `cel` and in `laser`, in `public/fx/styles.js`.

## The bar: the sweeping slash

Cameron: "the most successful test particle is definitely the sweeping slash. its got great energy and shape language especially." Read its code before you draw anything. Why it works:

1. **One big shape says it all.** One crescent, fat near its head, thin at its tail. In black on white you would still know what it is and which way it goes.
2. **It covers what it hits.** The outer edge is the reach of the hit. A thin line on the street follows the same curve.
3. **Layers of flat color**: a dark ghost of the same shape a little behind, the deep color, a paler leaf inside it, a pale core where it is hottest, a smaller second blade inside, pieces torn off its edge.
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

- `like` holds the effects of the style test. Good to start from, but a champion made only of those looks like everybody else. Shape them to the ability.
- `play(cast, seconds, draw, { color, under, wait, follow })` for things with an end. In `body`, `on`, `shot` and `zone` you draw right away, once a picture: call `use('your color')` first.
- `D.K` is what you draw on: `flame.put(form, ...)` for flames with holes (0 burst, 1 out of the ground, 2 tail, 3 slash, 4 ring, 5 pool), `flame.bend()` for a slash along a path, `top`, `air` and `low` for flat shapes (`strip`, `round`, `beam`), `hot` for style 5. Easier: `flat()`, `shard()`, `strand()`, `slivers()`, `domes()` in style 2, `hot()`, `dart()`, `shards()`, `broken()`, `pierced()` in style 5.
- Random numbers come from `dice(q.seed)`, so a drawing does not flicker. Time comes from `t` or `D.env.NOW`, never from the computer's clock.
- **Pieces that run by themselves** (auras, sparks off gloves, trails) are not started by an event, so they must be told to stop. Name them in `off`, and in the champion's own current file put `if (env.off('clobber', 'glove sparks')) ...` in front of them. Already there: `fists` (moves with `look.hold`), `hand` (goo in the hand), `burning` (Smokey), `wet` (Snorkel), `lasting` (summoner spells).
- Sounds, screen shake, damage numbers and the flinch of whoever is hit stay as they are. So do the rules.
- A mistake in a drawing never stops the game. It is written in the console and the current look is used.

## Check it

- `node tools/look.js clobber` lists the names of all his effects. Work through that list: it is the list of what has to be done. Skip "Not used now".
- `node tools/look.js "Clobber R slam"` makes one picture: Current, Style 2 and Style 5 under each other.
- `node tools/look.js "Clobber R slam" cel all .3,.4,.6` shows style 2 in all eight directions. Do this for both styles, for every effect, and look at the picture.
- `node tools/look.js "Clobber R slam" laser 0 .4 close big out=/tmp/x.png` makes one to send.
- In the Workshop, `/?effects=library` plays any effect in any look and any direction, slowly if you like.
- `npm test restyle` checks that every name you hook onto exists.

An effect is done when: you know what it is and whose from one still picture, it reaches exactly as far as the ability, all eight directions are good, it has a pull back, a hold and an end, it has no black outlines, and it can stand next to the sweeping slash.

## Several people at once

- Only touch your champion's two files, and their own current files for `off`. Something missing in `paints.js` or `restyle.js`? Make it in your own file. If others need it too, add it at the end of `paints.js` in a push of its own, and do not change what is there.
- `game.js`, `world.js`, `page.html` and this guide are done. If a hook is missing there, keep the change to that one line.
- The log in `people/Cameron/CLAUDE.md` joins by itself when two people add lines (`.gitattributes`). Always `git fetch origin Cameron` and merge before you push.
