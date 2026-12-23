# Clug's CLAUDE.md

Loaded by itself on the `Clug` branch, on top of the shared `CLAUDE.md`. Only this branch edits it. This repo is public, so nothing private in here.

## How Clug works

- Claude pushes only to the `Clug` branch, never to `main` or to anyone else's.
- Add how you like to work here, and Claude will follow it.

## Now

Boulder, a new mage. His kit is final (it was Boulder 2). His model and first moves are in the game on this branch: an eccentric old stone gardener, from Rodin and Mixamo. He has a first pass of effects (public/fx/boulder.js). Next: judge the moves and effects in the Workshop, a menu picture (public/assets/face/boulder.jpg), then sounds. Raw downloads go in people/Clug/art/boulder/.

## Needs from others

Nothing.

## Log

Newest first. One line for each finished change, written so the others understand it.

- 2026-12-22: Boulder has a first pass of effects, all made in code: chunky warm brown rocks that roll, a wall of jagged rocks that burst out of the street, rocks whipped round his swing, a giant rock with pebbles circling it, lumpy dust, flying chips and cracked street. The outlines still show where things hit
- 2026-12-22: Boulder numbers: W wind up 0.35 s (was 0.25), R wind up 0.5 s (was 0.3), R in the air 0.7 s (was 0.9)
- 2026-12-22: Boulder has his model and his own moves: idle, run, a punch (basic attack and E's swing), a cast for Q, a flick for Q again, a stomp for W and an overhead throw for R. Built with npm run prep, tools/blender/tune/boulder.json. New for any recorded move: trim, stay (keeps him on his spot) and speed in the tune file (tools/blender/moves.py)
- 2026-12-22: Brought in main (up to 10122ec): Omie's clean up of the shared files and Servo's final pass. Boulder plays the same, his lines in the shared files are laid out like the rest now, and his walls are cleared when a new match starts
- 2026-12-22: Boulder's model came from Rodin, made from a front and side picture (1,137 triangles). people/Clug/boulder/mixamo.py saves it for Mixamo, in people/Clug/art/boulder/ (kept off GitHub). Not in the game yet
- 2026-12-22: Rebased onto main (afe108f) as one commit, ready to go into main. Both sides of every clash are kept, and the orange circle of Boulder's E still shows. The Beebo test counts eight champions now, and the online test of Boulder picks the City map
- 2026-12-22: Boulder 2 is the final character and is now just Boulder (key boulder). The old Boulder and Boulder 1 are gone, with what only they used (marks, rolling, the released boulder). His numbers and cards are unchanged, except that the passive text now says what really builds it. Tests are test/boulder.js and test/boulder-online.js
- 2026-12-22: Boulder 2: Q bounces every boulder in the circle at once, and he can have three out at most (qMost). Bounce circle 150 (was 70), R wind up 0.3 s and 0.9 s in the air again
- 2026-12-22: Boulder 2: his Q bounces in a circle around him (qRing) in place of the box. With a boulder in the circle Q bounces it, also on cooldown. With none in it Q throws another one, so he can have several out. Q cooldown 10 s from the throw, 1 s between bounces
- 2026-12-22: Boulder 2 numbers: Q speed 600 (was 500), Q again and his wall give back 2000 range (was 1000), E dash speed 1200 (was 1400), red boulder speed 1200 (was 900), R range 900 (was 1000), wind up 0.2 s (was 0.3), in the air 0.8 s (was 0.9)
- 2026-12-22: New champion Boulder 2 (key boulder2): Boulder 1 with another R, Giant rock. It flies to the cursor and lands in two circles (zone `giantrock`): the inner one hurts most and stuns, the bigger one hurts a little less and slows. His numbers are his own
- 2026-12-22: Boulder 1: new R, Giant boulder: a 1 s wind up, then the next boulder he throws is twice as big and does twice the damage. Q can be bounced again after 1 s at the soonest, and that or his own wall gives it at least 1000 units of range again. The dash of E stops at the cursor, and turning the boulder red has no marker on the street any more. Fixed: when the page stuttered during E, his own page could lose track of the boulder. For everyone: the server now sends a shot with `sure` to its owner in full (`ROCK` in net.js), and online.js puts the page's own one right when they differ
- 2026-12-22: Boulder 1: the wall of his W is smaller and lasts longer: curve radius 210 (was 400), angle 120 degrees (was 180), thickness 80 (was 100), 5 s (was 4)
- 2026-12-22: Cleanup, nothing plays differently: both Boulders moved out of champs.js into public/boulder.js (rules, numbers, cards) and public/fx/boulder.js (how they look, W3.boulder). Shared files only have short lines of their own for him now, so merging clashes less. wallAt and curveLine are in Boulder, no longer in Cast
- 2026-12-22: Brought in main (up to a5d3cb3): Servo's new Q, W, E and R, street reflections and lights from effects
- 2026-12-22: New champion Boulder 1 (key boulder1), a second version of Boulder to try other abilities on. Q again while the boulder is in the box bounces it to the cursor (once, and once more after each wall), 1 s cooldown once it is gone. E has no marks: it turns the boulder red (s.red), faster, exploding at the first enemy with a slow. W curves away from him. Both share their rules in boulders(one) in champs.js, the numbers are separate. For everyone: a shot with `sure` stays on your own page until the server says it is over
- 2026-12-22: Boulder: the swing of his E is a full circle around him. His boulder still goes to the cursor
- 2026-12-22: Boulder is melee. Q is wider and slower, and when it comes back to him within 75 units of its last bounce it rests against him first, so it does not rattle between him and a wall (walls always count again). After R lets the boulder go, R once more explodes it on the spot. At a wall the explosion is two circles: full damage inside, half in the wider one
- 2026-12-22: Boulder: at most three marks, and a basic attack or any hit of R uses them all up, with bonus damage for each. R marks nobody now. When R ends or is pressed again the boulder rolls on without him (shot `loosed`, up to 2000 units), hurting who it passes, and explodes at the first wall. A bounce of Q only counts 25 units after the last one. All of it is in Numbers
- 2026-12-22: Boulder: E no longer changes the speed of his boulder, the slider for it is gone
- 2026-12-22: Boulder: his wall explodes after three bounces of Q (damage and a 1 s stun around it). E is a dash and then a half circle swing that follows the cursor until it goes off: it marks champions, and sends his boulder to the cursor empowered for two bounces (extra damage, marks). Marks stack, each slows 10%, basic attacks use one up for extra damage. R marks and no longer knocks. All his damage and cooldowns are sliders. For everyone: in champs.js `dmg` with `{ kit: 'q' }` takes its numbers from sliders, `tuneCd: true` makes cooldown sliders, and the units damage, times, marks and bounces make sliders in whole numbers or from 0
- 2026-12-22: Boulder has a new kit around the bouncing. Passive Momentum: move speed that stacks when his abilities hit an enemy champion or his boulder hits him (u.force). W is always the curved wall. E Shoulder charge: a dash that smashes his boulder toward the cursor and shoves the first champion or monster, stunned against a wall. R Become the boulder: he rolls, click to steer, bounces off walls, can cast meanwhile. The old E mark, rooted R and small round wall are gone. For everyone: a kit with `rolls` moves itself in tick() with u.rA as its heading, which net.js sends and online.js corrects
- 2026-12-22: Boulder: his rooted W is one smooth curved wall (zone bouldercurve, shape in Cast.wallAt and Cast.curveLine) with its peak at the cursor, and Q bounces off the true curve. Its thickness replaces the rock radius in Numbers, and E ground radius while rooted is there too. A long zone can have spots, so the other team sees it when any part is in sight
- 2026-12-22: Boulder: Q bounces off a box around him that turns with him (size in Numbers), and recasting R lets a rolling Q bounce off him once without a wall first. Numbers has E recast range while rooted and all of W while rooted (cast range, curve radius and angle, rock radius, time), and E range while rooted works now. Rings on the street show the size and reach of his abilities: a champion block can have rings(u, mine), drawn in game.js
- 2026-12-22: Boulder: Q bounces off him the way he is facing. W on top of a rolling Q pushes it out of the closest side, it no longer gets stuck. R is three presses now: root, jump to the cursor (still rooted, up to 800 units), then end it and walk, and only then its cooldown starts (also when it runs out). R uses u.st and u.stT so the server and page agree. E no longer crashes the match when it carries a champion. New tests: boulder and boulder-online
- 2026-12-22: Boulder E crash fix: null guard on u.eMark (stale server correction could set eS=1 after recast cleared eMark), fixed z.u to z.own in all zone filters (emark and boulderwall zones now clean up properly on recast and R cancel)
- 2026-12-22: Boulder more fixes: W no longer traps active Q boulder (Q now unsticks from walls), R recast clears E mark, W walls and their root, boulderwall zones draw as rocks in 3D and suppress 2D ring, emark zone draws sandy circle on ground, E enemies jump over 0.25s, Boulder added to Workshop with scripted E (two presses) and R (press + recast)
- 2026-12-22: Boulder updates: mannequin placeholder model (look.shape in world.js), Q range 2000, Q radius 50, Q self-bounce now requires a wall bounce first (fly: 1 added), W radius 50 with enemy push-out, rooted W is a semicircle of 15 wall stamps at radius 400 facing away from Boulder, E recast now clamped to 200 units from the mark, rooted Q radius 100
- 2026-12-22: Added Boulder (key boulder), a new mage with a bouncing boulder (Q), a movement-blocking rock wall (W), a ground teleport (E) and a rooting ultimate that upgrades all three and blinks on recast (R)

