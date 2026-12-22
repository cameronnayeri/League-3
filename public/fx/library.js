'use strict';
/* The effects library: every finished effect that any champion can use, each with a name and a way to play it. The Workshop shows them all as buttons under Effects library, so you can look at one before you use it.

   To add one, call lib() in the file that makes the effect, just above its return, once Cameron is happy with how it looks:

     env.lib({ name: 'Shing', kind: 'Metal', use: 'shing(x, y, z, dx, dy, { len, wide, life, star, color })', play: p => shing(p.x, p.y, p.z, p.dx, p.dy, { len: 230, wide: 11, life: .2, star: 26 }) });

   name and kind are what the Workshop shows, use is the line to copy into a champion's file, and play shows it once. p is a spot in front of the champion: x, y, z (chest height), dx, dy (the way they look) and u (the champion).
   An effect that belongs here: gets its place, direction, sizes and colors from whoever calls it, names no champion, and is made in code. Marks on the ground form, stay still, then only fade.
   Drawing only. world.js makes this first, so every other file can call lib */
(window.Effects ||= {}).library = env => {
const library = [];
const lib = e => { const old = library.findIndex(q => q.name === e.name); if (old >= 0) library[old] = e; else library.push(e); };
return { library, lib }; };
