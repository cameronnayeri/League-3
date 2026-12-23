/* Every moment of Boulder's that needs a sound, with ready mixes to start from.
   `now` puts a moment on the board: they are picked a few at a time, the others still have their first mixes.
   A layer is [sound, take, volume %, starts at in seconds, half tones]. ev is the event in public/boulder.js that plays it */
(root => {
const M = (name, oomph, ...layers) => ({ name, oomph, layers });
root.Moments = [
  { id: 'batk', now: 1, name: 'Attack swing', when: 'His arm starts to move, 0.2 s before the hit. Heard all the time, so quiet and short', ev: 'wind', loud: 28, mixes: [
    M('Clean air', 10, ['a_air', 3, 85, 0, 0]),
    M('Robe snap', 10, ['a_robe', 1, 60, 0, -2], ['a_air', 2, 50, 0, 0]),
    M('Bamboo stick', 10, ['a_staff', 2, 80, 0, 2], ['a_air', 4, 35, 0, 3]),
    M('Heavy stone arm', 20, ['a_air', 1, 75, 0, -5], ['a_grit', 4, 30, 0, -2]),
    M('Pocket of pebbles', 10, ['a_pebble', 3, 40, 0, 0], ['a_air', 2, 60, 0, 0]),
    M('Soft puff', 10, ['a_puff', 2, 75, 0, 3], ['a_robe', 1, 22, .02, 0])] },
  { id: 'bhit', now: 1, name: 'Attack hit', when: 'His fist lands. Louder than the swing, still short', ev: 'swing', loud: 50, mixes: [
    M('Stone fist', 25, ['h_stone', 1, 80, 0, 0], ['h_thump', 1, 45, 0, 0]),
    M('Stone slap', 20, ['h_slap', 1, 65, 0, -3], ['h_stone', 2, 55, 0, 0]),
    M('Chisel', 20, ['h_chisel', 2, 45, 0, -2], ['h_stone', 4, 70, 0, 0], ['h_thump', 3, 30, 0, 0]),
    M('Wooden mallet', 20, ['h_mallet', 1, 75, 0, 0], ['h_stone', 1, 40, 0, 0]),
    M('Gravel crunch', 25, ['h_stone', 2, 75, 0, -2], ['h_crunch', 3, 45, .01, 2]),
    M('Deep thump', 30, ['h_thump', 2, 85, 0, -2], ['h_stone', 3, 45, 0, -3])] },
  { id: 'bqup', name: 'Q wind up', when: 'Rocks slide past him into the boulder, 0.3 s', ev: 'pull', loud: 45, mixes: [
    M('Pulled together', 20, ['gather', 1, 75, 0, 5], ['gravel', 3, 30, 0, 0]),
    M('Scrape', 20, ['slide', 1, 65, 0, 2], ['gravel', 1, 40, .05, 0]),
    M('Garden', 15, ['bamboo', 1, 60, 0, 0], ['gather', 2, 55, 0, 5])] },
  { id: 'bq', name: 'Q throw', when: 'The boulder leaves his hands', ev: 'boulderq', loud: 72, mixes: [
    M('Heavy throw', 35, ['thud', 1, 75, .02, 0], ['whoosh', 1, 60, 0, 0], ['gravel', 2, 25, .06, 0]),
    M('Bowling', 30, ['whoosh', 3, 60, 0, -2], ['thud', 2, 70, .05, -2], ['roll', 1, 35, .08, 0]),
    M('Crack off', 40, ['crack', 2, 50, 0, -2], ['thud', 3, 75, .01, 0], ['whoosh', 2, 45, .02, 0]),
    M('Bamboo and stone', 30, ['bamboo', 2, 50, 0, -3], ['thud', 1, 75, .02, 0], ['whoosh', 1, 45, .02, 0])] },
  { id: 'brollloop', name: 'Q rolling', when: 'While a boulder rolls. Goes round and round, quiet', loop: 1, loud: 24, mixes: [
    M('Cobbles', 15, ['roll', 1, 80, 0, 0]),
    M('Heavier', 20, ['roll', 2, 80, 0, -4], ['rumble', 1, 30, 0, 0]),
    M('Light', 10, ['roll', 3, 75, 0, 3])] },
  { id: 'bqhit', name: 'Q hit', when: 'The boulder rolls over an enemy', loud: 66, mixes: [
    M('Run over', 35, ['punch', 1, 80, 0, -3], ['thud', 2, 55, .01, 2]),
    M('Crunch', 35, ['thud', 1, 70, 0, 2], ['crack', 3, 40, .01, 0], ['gravel', 1, 20, .05, 0]),
    M('Clean knock', 30, ['knock', 1, 65, 0, -4], ['punch', 2, 75, 0, -2])] },
  { id: 'bbounce', name: 'Bounce off a wall', when: 'A boulder bounces off the city or his wall', ev: 'bouncew', loud: 48, mixes: [
    M('Stone on stone', 25, ['knock', 2, 70, 0, -3], ['thud', 1, 40, 0, 4]),
    M('Bamboo', 20, ['bamboo', 1, 65, 0, 0], ['knock', 1, 45, 0, -2]),
    M('Dull', 25, ['thud', 3, 70, 0, 4], ['gravel', 2, 20, .03, 3])] },
  { id: 'bagain', name: 'Q again', when: 'He sends a boulder to the cursor. Good news, so it should feel nice', ev: 'bounces', loud: 62, mixes: [
    M('Garden knock', 30, ['bamboo', 1, 70, 0, 2], ['thud', 1, 55, .01, 3], ['whoosh', 1, 40, .02, 4]),
    M('Slap', 35, ['punch', 2, 65, 0, 2], ['knock', 3, 50, .01, 0], ['whoosh', 2, 50, .02, 3]),
    M('Double knock', 30, ['bamboo', 2, 55, 0, 0], ['bamboo', 2, 60, .08, 4], ['thud', 2, 55, .08, 2])] },
  { id: 'bwall', name: 'W wall rises', when: 'His foot lands and the wall comes up', ev: 'stamp', loud: 78, mixes: [
    M('Stomp and rise', 35, ['stomp', 1, 75, 0, 0], ['rise', 1, 65, .04, 0], ['crumble', 1, 20, .3, 0]),
    M('Deep', 40, ['stomp', 2, 70, 0, -3], ['rise', 2, 60, .03, -3], ['boom', 1, 40, .02, 0]),
    M('Grinding', 30, ['stomp', 3, 75, 0, 0], ['grind', 1, 60, .04, -2], ['gravel', 1, 30, .15, 0])] },
  { id: 'bcrack', name: 'W wall cracks', when: 'A boulder hit the wall. It plays higher before the last one', ev: 'wallcrack', loud: 55, mixes: [
    M('Split', 30, ['crack', 1, 75, 0, 0], ['crumble', 1, 28, .05, 2]),
    M('Low split', 30, ['crack', 2, 70, 0, -4], ['knock', 2, 40, 0, -4], ['gravel', 3, 25, .06, 0]),
    M('Two cracks', 30, ['crack', 3, 65, 0, -2], ['crack', 4, 45, .07, 2], ['crumble', 2, 22, .1, 0])] },
  { id: 'bburst', name: 'W wall explodes', when: 'Hurts and stuns everyone around it', ev: 'wallbreak', loud: 95, mixes: [
    M('Shatter', 45, ['shatter', 1, 75, 0, 0], ['boom', 1, 60, 0, 0], ['crumble', 1, 30, .25, 0]),
    M('Blast', 50, ['blast', 1, 75, 0, 0], ['shatter', 2, 50, .02, -2], ['crack', 1, 40, 0, 0]),
    M('Deep collapse', 50, ['boom', 2, 70, 0, -2], ['shatter', 3, 65, .02, -4], ['crumble', 3, 35, .2, -2])] },
  { id: 'bdash', name: 'E dash', when: 'A slab of street carries him to the cursor', ev: 'charge', loud: 58, mixes: [
    M('Slab', 25, ['slide', 1, 75, 0, 0], ['whoosh', 1, 40, 0, 3]),
    M('Heavy slab', 30, ['slide', 2, 70, 0, -4], ['grind', 2, 40, 0, 2], ['stomp', 1, 35, 0, 0]),
    M('Dirt ride', 25, ['dirt', 1, 60, 0, 0], ['slide', 3, 60, .02, 2], ['whoosh', 3, 35, 0, 2])] },
  { id: 'bswing', name: 'E swing', when: 'The full circle leg sweep with a ring of rocks', ev: 'swing', loud: 74, mixes: [
    M('Rock ring', 35, ['whoosh', 1, 75, 0, -2], ['gravel', 1, 40, .04, 0], ['dirt', 1, 40, .02, 0]),
    M('Big sweep', 40, ['whoosh', 2, 75, 0, -4], ['thud', 1, 50, .03, 0], ['crumble', 2, 25, .08, 0]),
    M('Sharp kick', 35, ['swish', 2, 55, 0, 0], ['whoosh', 3, 65, .01, 1], ['stomp', 2, 45, .04, 0])] },
  { id: 'bspike', name: 'E spiked boulder', when: 'The swing hits a boulder: spikes come out and it flies off fast', ev: 'redden', loud: 80, mixes: [
    M('Spikes out', 40, ['clang', 1, 65, 0, 0], ['spikes', 1, 50, .03, 0], ['whoosh', 1, 40, .05, 0]),
    M('Heavy iron', 45, ['clang', 2, 70, 0, -4], ['thud', 1, 60, 0, 0], ['spikes', 2, 35, .04, -2]),
    M('Sharp', 40, ['spikes', 3, 65, 0, 2], ['punch', 1, 65, 0, 0], ['knock', 1, 35, .02, -3])] },
  { id: 'bblast', name: 'E spiked boulder explodes', when: 'At the first enemy it touches. Hurts and slows', ev: 'rockblast', loud: 92, mixes: [
    M('Iron blast', 50, ['blast', 1, 75, 0, 0], ['clang', 1, 40, 0, -3], ['boom', 1, 45, 0, 0]),
    M('Rock burst', 45, ['blast', 2, 70, 0, 2], ['crack', 2, 50, 0, 0], ['gravel', 1, 35, .1, 0]),
    M('Shrapnel', 45, ['blast', 3, 70, 0, 0], ['spikes', 1, 30, .05, 4], ['crumble', 1, 35, .12, 2])] },
  { id: 'brup', name: 'R wind up', when: 'Dirt and rocks fly up into the giant rock, 0.5 s', ev: 'heave', loud: 74, mixes: [
    M('Ground opens', 35, ['rumble', 1, 65, 0, 2], ['gather', 1, 70, 0, 0], ['crumble', 1, 25, .1, 0]),
    M('Torn loose', 40, ['grind', 1, 60, 0, -4], ['gather', 2, 65, 0, 0], ['crack', 1, 40, 0, -4]),
    M('Gravel storm', 30, ['gather', 3, 75, 0, 2], ['gravel', 1, 40, 0, 0], ['gravel', 2, 40, .2, 2])] },
  { id: 'brthrow', name: 'R throw', when: 'The giant rock goes up. It lands 0.7 s later', ev: 'lob', loud: 74, mixes: [
    M('Hurl', 35, ['hurl', 1, 75, 0, 0], ['stomp', 1, 50, 0, -2]),
    M('Up and down', 30, ['hurl', 2, 65, 0, 2], ['fall', 1, 60, .2, 3]),
    M('Slow giant', 35, ['hurl', 3, 75, 0, -3], ['grind', 2, 30, 0, -3])] },
  { id: 'brland', name: 'R lands', when: 'The biggest hit he has', ev: 'rockland', loud: 100, mixes: [
    M('Meteor', 60, ['thud', 1, 80, 0, -5], ['boom', 1, 75, 0, 0], ['shatter', 1, 50, .02, -2], ['crumble', 1, 35, .3, 0]),
    M('Quake', 60, ['boom', 2, 80, 0, -3], ['blast', 1, 55, .01, -4], ['rumble', 1, 50, .06, 0], ['crumble', 2, 30, .3, -2]),
    M('Hard slam', 65, ['stomp', 1, 60, 0, -4], ['thud', 2, 80, .01, -3], ['crack', 1, 55, 0, -3], ['boom', 3, 65, .02, 0], ['gravel', 1, 25, .2, 0])] },
].map(m => ({ ...m, mixes: m.mixes.map(x => ({ ...x, loud: m.loud, layers: x.layers.map(([s, t, v, at, p]) => ({ s, t, v, at, p })) })) }));
if (typeof module !== 'undefined') module.exports = root.Moments;
})(typeof window !== 'undefined' ? window : globalThis);
