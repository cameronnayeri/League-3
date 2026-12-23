'use strict';
/* The effects library: every effect in the game, each with a name, a line that says what it is, and a way to play it. The Workshop (/?effects) shows them all under Effects library: press one and it plays.
   The names are what we call things when we ask for a change, so every name is used once and is plain.

   To add one, call lib() once. The best place is the row for its champion in fx/names.js. A shared piece that any champion can use goes in the file that makes it, just above its return:

     env.lib({ name: 'Clobber jab', who: 'clobber', part: 'Q', say: 'The first powered punch.', play: p => p.show('glove', { dx: 1, dy: 0, hx: p.foe.x, hy: p.foe.y }) });
     env.lib({ name: 'Shing', kind: 'Metal', use: 'shing(x, y, z, dx, dy, { len, wide, life, star, color })', play: p => shing(p.x, p.y, p.z, p.dx, p.dy, { len: 230, wide: 11, life: .2, star: 26 }) });

   name   what we call it. A name that is there already replaces the old one
   who    a champion's key ('clobber', 'nue', ...) or the name of a shared group ('Items', 'Hits and numbers', ...). A champion's effect is always played with that champion
   part   for a champion: 'Basic attack', 'Passive', 'Q', 'W', 'E', 'R', 'Any time' or 'Not used now'. For a shared group: a heading, or nothing
   say    one line in plain words
   kind   only for shared pieces, in place of who and part: the heading under Pieces to build with
   use    only for shared pieces: the line to copy into a champion's file
   group  the start of the name of its sliders in Effects, if it has any ('Clobber: E slam cracks'). Then a button opens them
   why    in place of play: why it cannot be played by itself
   far    how far away the enemy stands (330 when left out), lasts: seconds until it is over (2.4), zoom: how close the camera comes (1 as in a match, .5 close), foe: which champion the enemy is
   play   shows it once. Everything starts fresh: the champion at p.u looks right, at the enemy p.foe. The best way is to send what the game sends, so it looks exactly like in a match:
          p.x, p.y, p.z, p.dx, p.dy   a spot in front of the champion at chest height, and the way they look
          p.show(name, { ... })       what a kit sends with show(), from p.u
          p.send({ k: 'swing', ... })   any other event of the engine
          p.cast('q'), p.hit(), p.walk(x, y), p.stop()   the real ability at the enemy, a basic attack, a walk by x and y units
          p.zone(k, x, y, r, seconds, { ... }), p.shot({ ... }), p.minion(type, x, y, team), p.monster(type, x, y)   real things in the match. They are taken away afterwards
          p.at(seconds, f), p.hold(seconds, f)   later, and every picture for that long. p.after(f) puts back what you changed. p.look(x, y) points the camera, p.foeWalk(x, y, seconds) makes the enemy walk
          p.kit   the champion's own numbers, so a reach is never written twice

   A shared piece gets its place, direction, sizes and colors from whoever calls it, names no champion, and is made in code. Marks on the ground form, stay still, then only fade.
   Drawing only. world.js makes this first, so every other file can call lib */
(window.Effects ||= {}).library = env => {
const library = [];
const lib = e => { const old = library.findIndex(q => q.name === e.name); if (old >= 0) library[old] = e; else library.push(e); };
return { library, lib }; };
