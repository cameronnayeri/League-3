/* Every moment of Boulder's that needs a sound, with ready mixes to start from.
   `now` puts a moment on the board: they are picked a few at a time, the others still have their first mixes.
   `pair` is [name, when it plays in the pair, seconds until the pair plays again]: the board can play those together.
   `over` names a repeating sound that is already picked (picks.json): the board can play the moment on top of it.
   `and` is a picked sound that always plays at the same time.
   A layer is [sound, take, volume %, starts at in seconds, half tones]. ev is the event in public/boulder.js that plays it */
(root => {
const M = (name, oomph, ...layers) => ({ name, oomph, layers });
root.Moments = [
  { id: 'batk', pair: ['a', 0, 1.61], name: 'Attack swing', when: 'His arm starts to move, 0.2 s before the hit. Heard all the time, so quiet and short', ev: 'wind', loud: 28, mixes: [
    M('Clean air', 10, ['a_air', 3, 85, 0, 0]),
    M('Robe snap', 10, ['a_robe', 1, 60, 0, -2], ['a_air', 2, 50, 0, 0]),
    M('Bamboo stick', 10, ['a_staff', 2, 80, 0, 2], ['a_air', 4, 35, 0, 3]),
    M('Heavy stone arm', 20, ['a_air', 1, 75, 0, -5], ['a_grit', 4, 30, 0, -2]),
    M('Pocket of pebbles', 10, ['a_pebble', 3, 40, 0, 0], ['a_air', 2, 60, 0, 0]),
    M('Soft puff', 10, ['a_puff', 2, 75, 0, 3], ['a_robe', 1, 22, .02, 0])] },
  { id: 'bhit', pair: ['a', .2, 1.61], name: 'Attack hit', when: 'His fist lands. Louder than the swing, still short', ev: 'swing', loud: 50, mixes: [
    M('Stone fist', 25, ['h_stone', 1, 80, 0, 0], ['h_thump', 1, 45, 0, 0]),
    M('Stone slap', 20, ['h_slap', 1, 65, 0, -3], ['h_stone', 2, 55, 0, 0]),
    M('Chisel', 20, ['h_chisel', 2, 45, 0, -2], ['h_stone', 4, 70, 0, 0], ['h_thump', 3, 30, 0, 0]),
    M('Wooden mallet', 20, ['h_mallet', 1, 75, 0, 0], ['h_stone', 1, 40, 0, 0]),
    M('Gravel crunch', 25, ['h_stone', 2, 75, 0, -2], ['h_crunch', 3, 45, .01, 2]),
    M('Deep thump', 30, ['h_thump', 2, 85, 0, -2], ['h_stone', 3, 45, 0, -3])] },
  { id: 'bqup', pair: ['q', 0, 4], name: 'Q wind up', when: 'Rocks slide past him and lock together into a boulder. He throws after 0.3 s', ev: 'pull', loud: 45, mixes: [
    M('Your pick (in the game)', 25, ['q_dust', 2, 9, 0, -3], ['grind', 3, 13, 0, -3]),
    M('Rocks slide in', 25, ['q_scrape', 1, 70, 0, 0], ['q_scrape', 4, 40, .08, 4], ['q_dust', 2, 22, 0, 0], ['q_clack', 1, 45, .2, 0], ['q_hum', 1, 40, 0, 0]),
    M('Earth magic', 25, ['q_hum', 3, 75, 0, 2], ['q_suck', 2, 38, 0, -3], ['q_scrape', 3, 35, .04, -2], ['q_clack', 2, 35, .24, -3]),
    M('Snap together', 20, ['q_loose', 1, 45, 0, 0], ['q_scrape', 2, 50, .02, 2], ['q_clack', 3, 45, .1, 0], ['q_clack', 1, 60, .24, -4]),
    M('Pulled in', 25, ['q_suck', 3, 55, .04, -2], ['q_dust', 3, 30, 0, 2], ['q_scrape', 1, 45, 0, 3], ['t_push', 1, 35, .27, 3], ['q_hum', 4, 35, .05, 3]),
    M('Heavy ground', 30, ['q_hum', 2, 65, 0, 0], ['q_scrape', 1, 60, 0, -5], ['q_loose', 4, 40, 0, -4], ['q_clack', 4, 28, .2, -5], ['boom', 1, 30, .02, 5]),
    M('Stone garden', 20, ['bamboo', 4, 45, 0, 0], ['q_dust', 1, 30, .02, 0], ['q_scrape', 4, 50, .05, 0], ['bamboo', 3, 45, .24, 3], ['q_hum', 1, 30, 0, 4])] },
  { id: 'bq', pair: ['q', .3, 4], name: 'Q throw', when: 'The boulder leaves his hands. The rolling is its own sound now, so only the throw is needed here', ev: 'boulderq', loud: 70, mixes: [
    M('Your pick (in the game)', 10, ['rumble', 1, 65, .05, -2], ['t_roll', 2, 50, .08, 0], ['t_roll', 3, 28, .1, 4]),
    M('Soft heave', 10, ['t_push', 2, 60, 0, 0], ['t_launch', 1, 50, 0, 0], ['rumble', 1, 35, 0, 7], ['q_dust', 2, 12, .02, -2]),
    M('Deep drop', 15, ['t_drop', 1, 60, .03, -3], ['t_push', 3, 50, 0, -2], ['boom', 1, 35, 0, 2], ['grind', 3, 14, 0, -3]),
    M('Low and round', 10, ['t_push', 1, 70, 0, -2], ['t_launch', 3, 50, 0, 0], ['q_hum', 2, 40, 0, 3], ['h_thump', 3, 40, .02, 0]),
    M('Set it down', 15, ['t_drop', 4, 50, .04, 0], ['thud', 3, 45, .04, -2], ['t_launch', 1, 45, 0, 2], ['q_dust', 1, 14, .04, 0], ['h_thump', 2, 35, .04, -2]),
    M('Stone push', 15, ['q_scrape', 4, 22, 0, -5], ['t_push', 2, 60, .03, 0], ['t_drop', 3, 40, .05, -2], ['rumble', 3, 30, 0, 7]),
    M('Big heave', 30, ['t_push', 1, 75, 0, -4], ['boom', 2, 45, 0, 2], ['t_launch', 4, 45, 0, -2], ['t_drop', 1, 45, .04, -2], ['q_dust', 3, 12, .03, 0])] },
  { id: 'brollloop', pair: ['q', .3, 4], name: 'Q rolling', when: 'While a boulder rolls, up to three at once. Goes round and round, so it should be even and quiet', loop: 1, loud: 30, mixes: [
    M('Street roll', 10, ['r_cobble', 1, 60, 0, 0], ['r_deep', 2, 45, 0, 0], ['r_smooth', 2, 35, .2, 0], ['r_grit', 1, 12, 0, 0]),
    M('Deep giant', 15, ['r_deep', 3, 70, 0, -3], ['r_smooth', 4, 55, 0, -3], ['r_cobble', 2, 22, .3, -5], ['r_grit', 2, 10, 0, -4]),
    M('Smooth ball', 10, ['r_smooth', 2, 70, 0, 0], ['r_smooth', 4, 45, .4, 3], ['r_deep', 2, 30, 0, 2], ['r_grit', 1, 14, .2, 2]),
    M('Bumpy', 15, ['r_wobble', 1, 55, 0, -3], ['r_wobble', 3, 35, .5, -5], ['r_cobble', 1, 40, 0, -2], ['r_deep', 1, 45, 0, 0]),
    M('Dusty', 10, ['r_grit', 1, 30, 0, -3], ['r_deep', 2, 55, 0, 0], ['r_pebble', 3, 10, 0, -4], ['r_smooth', 1, 45, .3, 0]),
    M('Rocks along with it', 10, ['r_cobble', 2, 45, 0, -2], ['r_pebble', 1, 18, 0, -3], ['r_wobble', 2, 30, .3, 0], ['r_deep', 3, 45, 0, 0], ['r_grit', 3, 12, .2, 0])] },
  { id: 'bqhit', over: 'brollloop', name: 'Q hit', when: 'The boulder rolls over an enemy and keeps going', loud: 62, mixes: [
    M('Dull run over', 15, ['k_body', 1, 65, 0, 0], ['k_low', 1, 35, 0, 2], ['g_palm', 2, 28, 0, -3], ['k_dust', 1, 14, .03, -2]),
    M('Heavy press', 15, ['k_body', 3, 60, 0, -2], ['k_crush', 3, 22, 0, -4], ['k_low', 2, 40, .01, 0], ['grind', 3, 12, .04, -3]),
    M('Thick punch', 20, ['punch', 3, 50, 0, -1], ['k_body', 4, 55, 0, 0], ['h_stone', 3, 35, 0, -3], ['k_dust', 3, 12, .03, -3], ['k_low', 4, 25, 0, 2]),
    M('Double bump', 15, ['k_body', 1, 55, 0, 0], ['g_palm', 3, 25, 0, -3], ['k_body', 4, 38, .09, -2], ['k_dust', 2, 12, .1, -2], ['k_low', 1, 28, .09, 0]),
    M('Stone and body', 15, ['b_stone', 1, 50, 0, 0], ['k_body', 2, 50, 0, 2], ['b_tock', 3, 14, 0, -6], ['k_dust', 4, 12, .04, 0]),
    M('Big one', 35, ['k_body', 3, 65, 0, -3], ['k_low', 1, 50, 0, 0], ['punch', 3, 40, 0, -3], ['k_crush', 4, 18, .02, -5], ['b_grit', 2, 12, .08, -2])] },
  { id: 'bbounce', over: 'brollloop', name: 'Bounce off a wall', when: 'A boulder bounces off the city or his wall. Can happen many times in a row', ev: 'bouncew', loud: 48, mixes: [
    M('Dull knock', 10, ['b_stone', 4, 60, 0, 0], ['b_tock', 1, 16, 0, -5], ['b_wall', 1, 35, 0, 0], ['b_grit', 1, 6, .04, -3]),
    M('Thick wall', 15, ['b_wall', 2, 60, 0, -2], ['b_stone', 3, 45, 0, -2], ['g_palm', 3, 20, 0, -5], ['b_grit', 4, 7, .05, -4]),
    M('Round tock', 10, ['b_tock', 3, 32, 0, -5], ['b_stone', 1, 45, 0, 2], ['h_thump', 3, 35, 0, 0], ['k_dust', 1, 8, .03, 0]),
    M('Bump and grit', 10, ['b_stone', 1, 55, 0, -2], ['b_grit', 3, 10, .02, -4], ['grind', 3, 10, .02, -2], ['b_wall', 4, 35, 0, 0]),
    M('Soft bump', 5, ['h_thump', 2, 50, 0, 0], ['b_wall', 3, 40, 0, 0], ['b_tock', 2, 9, 0, -7], ['k_dust', 2, 7, .02, -2]),
    M('Heavy bump', 25, ['b_stone', 3, 60, 0, -3], ['k_low', 1, 40, 0, 2], ['thud', 3, 32, 0, 0], ['b_wall', 1, 30, .01, -2], ['b_grit', 2, 9, .06, -2])] },
  { id: 'bagain', over: 'brollloop', name: 'Q again', when: 'He sends the boulder to the cursor with a flick of his hand. Should feel good to press', ev: 'bounces', loud: 58, mixes: [
    M('Palm push', 15, ['g_palm', 3, 45, 0, -2], ['g_flick', 1, 55, 0, 0], ['t_push', 4, 40, 0, 0], ['g_turn', 1, 18, 0, 3]),
    M('Turn and go', 10, ['g_turn', 1, 45, 0, 5], ['g_flick', 2, 55, .08, 0], ['h_thump', 2, 40, .12, 0], ['k_dust', 3, 12, .12, 0]),
    M('Warm lift', 10, ['g_lift', 3, 32, 0, 0], ['g_palm', 1, 50, 0, 0], ['g_flick', 4, 50, .01, 0], ['k_dust', 1, 9, .02, -2]),
    M('Garden knock', 10, ['bamboo', 2, 35, 0, 0], ['b_tock', 3, 14, 0, -4], ['g_flick', 1, 50, .01, 2], ['t_push', 2, 40, 0, 0]),
    M('Soft whoosh', 5, ['whoosh', 2, 50, 0, 0], ['g_flick', 3, 45, 0, 0], ['h_thump', 4, 40, 0, 2], ['q_dust', 2, 9, 0, 0]),
    M('Heavy slap', 30, ['g_palm', 4, 50, 0, -4], ['k_body', 4, 50, 0, 2], ['g_flick', 2, 55, .02, -2], ['punch', 3, 30, 0, 3], ['k_low', 1, 25, 0, 3])] },
  { id: 'bstomp', now: 1, pair: ['w', 0, 2.4], name: 'W stomp', when: 'His foot hits the ground. The wall starts to come up at the same moment', ev: 'stamp', loud: 70, mixes: [
    M('Deep stomp', 15, ['s_foot', 2, 65, 0, 0], ['s_ground', 1, 40, 0, 0], ['s_dirt', 2, 25, .01, 0], ['s_slab', 3, 12, 0, -5]),
    M('Ground shake', 15, ['s_ground', 3, 65, 0, 0], ['s_foot', 4, 50, 0, -2], ['rumble', 3, 25, 0, 5], ['s_dirt', 4, 22, .02, -2]),
    M('Stone slab', 15, ['s_slab', 1, 32, 0, -5], ['s_foot', 1, 50, 0, -2], ['s_ground', 2, 40, 0, 0], ['q_dust', 1, 8, .02, -2]),
    M('Soft and heavy', 5, ['s_foot', 2, 55, 0, -3], ['k_low', 1, 45, 0, 0], ['s_dirt', 2, 30, .02, -3], ['s_ground', 4, 25, .01, 0]),
    M('Dusty stomp', 10, ['s_foot', 3, 50, 0, -3], ['s_dirt', 1, 45, .01, 0], ['k_dust', 1, 16, .02, -2], ['s_ground', 2, 35, 0, 2], ['q_dust', 2, 8, .03, -3]),
    M('Giant foot', 35, ['s_foot', 4, 65, 0, -4], ['boom', 1, 40, 0, 0], ['s_ground', 1, 50, 0, 0], ['s_slab', 2, 18, 0, -7], ['thud', 3, 30, 0, -2])] },
  { id: 'bwall', now: 1, pair: ['w', 0, 2.4], name: 'W wall forms', when: 'Rocks shift and push up out of the street', ev: 'stamp', loud: 60, mixes: [
    M('Rocks shifting', 15, ['f_shift', 3, 55, .02, 0], ['f_shift', 1, 40, .05, -3], ['f_stack', 1, 30, .3, -2], ['f_soil', 4, 8, .1, -3]),
    M('Push up and stop', 15, ['f_push', 3, 45, 0, -3], ['f_shift', 4, 40, 0, 0], ['f_stack', 1, 45, .3, -3], ['s_ground', 2, 25, .3, 0]),
    M('Blocks lock in', 15, ['f_stack', 4, 45, .06, 0], ['f_stack', 1, 50, .18, -2], ['f_stack', 3, 50, .32, -4], ['f_shift', 2, 35, 0, -2], ['f_soil', 1, 7, .2, -3]),
    M('Slow and deep', 10, ['f_shift', 1, 55, 0, -4], ['rumble', 1, 40, 0, 4], ['grind', 3, 16, .03, -4], ['f_push', 2, 22, .04, -6]),
    M('Earth and soil', 10, ['f_soil', 2, 14, .05, -3], ['f_shift', 3, 45, 0, -2], ['q_hum', 1, 35, .02, -2], ['s_dirt', 2, 28, .28, 0], ['f_stack', 4, 25, .3, -4]),
    M('Big wall', 30, ['f_push', 4, 45, 0, -4], ['f_shift', 2, 45, 0, -3], ['rise', 1, 25, .03, -4], ['f_stack', 1, 50, .34, -4], ['boom', 1, 25, .3, 0])] },
  { id: 'bburst', now: 1, over: 'brollloop', and: 'bbounce', name: 'W wall explodes', when: 'The third boulder that hits it. Hurts and stuns everyone around it', ev: 'wallbreak', loud: 92, mixes: [
    M('Deep blast', 25, ['x_burst', 4, 65, 0, 0], ['x_boom', 2, 50, 0, 0], ['x_split', 1, 25, 0, -2], ['x_fall', 2, 14, .12, -4]),
    M('Muffled', 15, ['x_boom', 4, 65, 0, 0], ['x_burst', 3, 45, 0, -3], ['s_dirt', 2, 35, .03, -2], ['x_fall', 3, 9, .15, -6]),
    M('Split apart', 25, ['x_split', 4, 45, 0, -2], ['x_burst', 2, 60, .02, 0], ['c_crack', 1, 25, 0, -4], ['x_boom', 3, 40, .01, 0], ['x_fall', 4, 14, .15, -3]),
    M('Falling rocks', 20, ['x_burst', 3, 60, 0, 0], ['x_fall', 1, 30, .08, -3], ['x_fall', 2, 16, .2, -5], ['x_boom', 1, 40, 0, 0], ['b_grit', 3, 6, .4, -3]),
    M('Short punch', 35, ['x_burst', 2, 70, 0, -1], ['k_low', 1, 50, 0, 0], ['x_split', 1, 25, 0, 0], ['s_dirt', 3, 30, .01, 0]),
    M('Huge', 50, ['x_burst', 1, 65, 0, -3], ['x_boom', 2, 65, 0, -2], ['blast', 1, 35, 0, -3], ['x_split', 2, 30, 0, -3], ['x_fall', 1, 25, .15, -3])] },
  { id: 'bcrack', now: 1, over: 'brollloop', and: 'bbounce', name: 'Boulder hits the wall', when: 'Extra, on top of the bounce sound, for the first two hits. The third one makes it explode', ev: 'wallcrack', loud: 45, mixes: [
    M('Crumble', 10, ['c_crumble', 1, 30, 0, -3], ['c_crack', 1, 40, 0, -2], ['b_wall', 1, 35, 0, 0], ['b_grit', 1, 8, .06, -3]),
    M('Deep crack', 15, ['c_crack', 4, 45, 0, -4], ['c_crumble', 3, 30, .03, -3], ['x_split', 1, 25, 0, 0], ['b_wall', 2, 35, 0, -2]),
    M('Chunks fall', 10, ['c_crumble', 2, 25, 0, -4], ['c_crumble', 4, 16, .08, -5], ['f_stack', 3, 30, .02, 0], ['c_crack', 2, 30, 0, -3]),
    M('Temple ding', 5, ['c_bell', 2, 35, 0, 0], ['b_tock', 3, 14, 0, -4], ['b_wall', 1, 30, 0, 0], ['c_crumble', 3, 14, .02, -3]),
    M('Stone chime', 5, ['c_ding', 4, 24, 0, -3], ['c_bell', 1, 16, 0, -5], ['knock', 3, 20, 0, -4], ['b_wall', 3, 30, 0, 0]),
    M('Ding and crumble', 10, ['c_bell', 4, 28, 0, -2], ['c_crack', 1, 35, 0, -3], ['c_crumble', 1, 20, .04, -4], ['b_wall', 4, 30, 0, 0], ['b_grit', 4, 7, .08, -3])] },
  { id: 'bdash', now: 1, pair: ['e', 0, 3], name: 'E dash', when: 'A slab of street carries him to the cursor. Up to 0.3 s, then he winds up the swing', ev: 'charge', loud: 58, mixes: [
    M('Stone sled', 15, ['g_turn', 1, 45, 0, 2], ['slide', 1, 12, 0, -6], ['t_launch', 1, 55, 0, 0], ['s_dirt', 2, 30, 0, -2]),
    M('Low rush', 10, ['t_launch', 3, 60, 0, 0], ['g_flick', 2, 45, .03, -2], ['rumble', 1, 35, 0, 7], ['q_dust', 2, 8, .02, -3], ['s_ground', 2, 25, 0, 2]),
    M('Slab breaks loose', 15, ['s_foot', 2, 45, 0, 0], ['q_scrape', 2, 22, .02, -6], ['f_shift', 4, 30, 0, 3], ['t_launch', 4, 40, .03, 0], ['s_dirt', 4, 18, 0, -3]),
    M('Riding the earth', 15, ['t_roll', 2, 40, 0, -2], ['whoosh', 1, 55, 0, 0], ['grind', 1, 12, 0, -5], ['s_dirt', 1, 28, 0, -2]),
    M('Soft slide', 5, ['t_push', 2, 50, 0, 0], ['g_turn', 2, 30, 0, 0], ['q_dust', 1, 10, 0, -3], ['a_air', 4, 45, .05, -3]),
    M('Big slab', 30, ['s_foot', 4, 45, 0, -3], ['g_turn', 4, 45, 0, 3], ['slide', 3, 12, 0, -7], ['whoosh', 2, 45, .04, -3], ['boom', 1, 25, 0, 3])] },
  { id: 'bswing', now: 1, pair: ['e', .49, 3], name: 'E swing', when: 'The full circle leg sweep with a ring of steel spikes', ev: 'swing', loud: 68, mixes: [
    M('Wide sweep', 10, ['whoosh', 1, 65, 0, 0], ['t_launch', 2, 35, .03, -3], ['g_flick', 1, 45, .08, -2], ['s_dirt', 2, 25, .04, -2]),
    M('Heavy leg', 20, ['whoosh', 2, 60, 0, -4], ['k_low', 1, 40, .06, 0], ['s_dirt', 1, 30, .05, -2], ['g_turn', 1, 22, 0, 2]),
    M('Round and round', 10, ['g_flick', 4, 50, 0, 0], ['g_flick', 2, 45, .1, -3], ['whoosh', 4, 55, .04, -2], ['q_dust', 2, 9, .03, -3], ['t_push', 1, 25, 0, 0]),
    M('Ring of steel', 10, ['whoosh', 3, 60, 0, -2], ['spikes', 3, 5, .03, -9], ['clang', 2, 7, .03, -9], ['t_launch', 3, 50, 0, 0]),
    M('Dust circle', 10, ['whoosh', 1, 60, 0, 2], ['q_dust', 1, 7, .03, -5], ['k_dust', 1, 18, .05, -3], ['s_dirt', 4, 28, .04, -3], ['a_air', 1, 35, .06, -4]),
    M('Giant sweep', 35, ['whoosh', 2, 65, 0, -7], ['hurl', 3, 35, 0, -4], ['boom', 1, 35, .05, 0], ['s_ground', 3, 35, .05, 0], ['grind', 3, 9, 0, -5])] },
  { id: 'bspike', now: 1, pair: ['e', .49, 3], name: 'E spiked boulder', when: 'The swing hits a boulder: spikes come out and it flies off fast. Plays on top of the swing', ev: 'redden', loud: 74, mixes: [
    M('Solid kick', 15, ['k_body', 4, 60, 0, 0], ['b_stone', 3, 40, 0, -2], ['clang', 1, 12, .02, -7], ['g_flick', 2, 45, .05, -2]),
    M('Dull iron', 15, ['clang', 3, 22, 0, -10], ['k_low', 1, 50, 0, 2], ['h_stone', 3, 40, 0, -3], ['t_launch', 1, 45, .04, 0]),
    M('Spikes push out', 10, ['b_stone', 1, 55, 0, 0], ['spikes', 3, 7, .03, -10], ['g_turn', 1, 25, 0, 4], ['clang', 2, 9, .05, -8], ['t_launch', 3, 45, .04, 0]),
    M('Deep gong', 10, ['c_bell', 2, 16, 0, -12], ['clang', 4, 15, 0, -12], ['k_body', 1, 55, 0, 0], ['k_low', 4, 35, 0, 0]),
    M('Only stone', 15, ['b_stone', 4, 55, 0, -3], ['punch', 3, 45, 0, 0], ['b_wall', 1, 30, 0, 0], ['g_flick', 1, 50, .04, 0], ['k_dust', 1, 10, .03, -3]),
    M('Cannonball', 35, ['k_body', 3, 55, 0, -3], ['boom', 2, 35, 0, 2], ['clang', 1, 14, 0, -12], ['whoosh', 1, 50, .04, 0], ['punch', 4, 40, 0, 0])] },
  { id: 'bblast', now: 1, pair: ['e', 1.2, 3], name: 'E spiked boulder explodes', when: 'At the first enemy it touches. Hurts and slows. Smaller than the wall of W', ev: 'rockblast', loud: 84, mixes: [
    M('Thick burst', 20, ['x_burst', 4, 60, 0, 0], ['k_body', 4, 45, 0, 0], ['x_boom', 3, 35, 0, 2], ['c_crumble', 1, 12, .06, -4]),
    M('Iron and rock', 20, ['x_burst', 3, 55, 0, 0], ['clang', 3, 13, 0, -10], ['x_boom', 1, 35, 0, 2], ['x_fall', 2, 9, .1, -5]),
    M('Short and deep', 25, ['x_burst', 2, 60, 0, -2], ['k_low', 1, 55, 0, 0], ['s_dirt', 2, 35, .02, -2], ['punch', 3, 35, 0, -2]),
    M('Muffled pop', 10, ['x_boom', 4, 55, 0, 3], ['k_body', 1, 50, 0, 0], ['s_dirt', 1, 30, .02, -3], ['k_dust', 3, 12, .04, -4]),
    M('Shards', 15, ['x_burst', 4, 55, 0, 2], ['clang', 2, 9, .02, -8], ['spikes', 4, 5, .04, -10], ['c_crumble', 2, 14, .05, -4], ['x_boom', 2, 35, 0, 2]),
    M('Big one', 45, ['blast', 2, 50, 0, -2], ['x_burst', 1, 50, 0, -2], ['boom', 2, 45, 0, 0], ['clang', 1, 12, 0, -12], ['x_fall', 4, 12, .12, -4])] },
  { id: 'brup', now: 1, pair: ['r', 0, 4.5], name: 'R wind up', when: 'Dirt and rocks fly up into the giant rock. He throws after 0.5 s', ev: 'heave', loud: 66, mixes: [
    M('Ground wakes', 15, ['rumble', 1, 55, 0, 4], ['f_shift', 3, 40, .03, -2], ['q_hum', 2, 40, 0, 0], ['s_dirt', 2, 22, 0, -3]),
    M('Rocks gather', 15, ['f_shift', 1, 45, 0, 2], ['f_stack', 4, 35, .15, -3], ['f_stack', 1, 35, .32, -4], ['gather', 3, 6, 0, -7], ['rumble', 3, 35, 0, 5]),
    M('Earth magic', 10, ['q_hum', 3, 60, 0, -2], ['q_hum', 1, 40, .15, 0], ['f_soil', 2, 9, .05, -4], ['rumble', 4, 35, 0, 5]),
    M('Torn out', 20, ['s_foot', 2, 40, 0, -2], ['f_push', 3, 28, .03, -6], ['g_turn', 4, 45, 0, 0], ['rumble', 2, 40, 0, 5], ['s_dirt', 4, 18, .02, -3]),
    M('Slow lift', 5, ['g_lift', 3, 30, .1, -5], ['f_shift', 4, 40, 0, -2], ['rumble', 1, 45, 0, 3], ['q_dust', 1, 8, .1, -4]),
    M('Earthquake', 35, ['rumble', 3, 60, 0, 3], ['s_ground', 1, 50, 0, 0], ['f_shift', 2, 40, 0, -4], ['rise', 2, 22, .05, -5], ['boom', 4, 30, 0, 0])] },
  { id: 'brthrow', now: 1, pair: ['r', .5, 4.5], name: 'R throw', when: 'The giant rock goes up. It lands 0.7 s later', ev: 'lob', loud: 68, mixes: [
    M('Big heave', 15, ['t_push', 1, 55, 0, -4], ['hurl', 1, 40, 0, -3], ['whoosh', 1, 55, .02, -2], ['s_foot', 2, 30, 0, -2]),
    M('Up it goes', 10, ['t_launch', 3, 55, 0, -2], ['hurl', 4, 40, 0, -2], ['t_push', 2, 45, 0, -2], ['s_dirt', 2, 22, 0, -3]),
    M('Up and coming down', 10, ['t_push', 1, 50, 0, -2], ['whoosh', 2, 50, 0, -4], ['fall', 1, 28, .25, -3], ['rumble', 1, 25, 0, 5]),
    M('Slow and huge', 15, ['hurl', 2, 35, 0, -6], ['g_turn', 1, 35, 0, -2], ['k_low', 1, 45, 0, 0], ['whoosh', 1, 50, .03, -5]),
    M('Soft push', 5, ['t_push', 3, 60, 0, -3], ['g_flick', 2, 50, .02, -5], ['q_dust', 2, 8, .02, -4], ['s_ground', 2, 25, 0, 2]),
    M('Catapult', 35, ['s_foot', 4, 50, 0, -4], ['boom', 1, 35, 0, 2], ['hurl', 3, 45, 0, -5], ['t_launch', 4, 40, 0, -4], ['grind', 1, 9, 0, -5])] },
  { id: 'brland', now: 1, pair: ['r', 1.2, 4.5], name: 'R lands', when: 'The biggest hit he has. Throws up and stuns everyone in the middle', ev: 'rockland', loud: 100, mixes: [
    M('Deep impact', 35, ['boom', 2, 65, 0, 0], ['t_drop', 1, 50, 0, -5], ['x_boom', 2, 50, 0, -2], ['s_ground', 3, 40, .02, 0], ['x_fall', 1, 14, .15, -4]),
    M('Mountain', 40, ['thud', 4, 60, 0, -7], ['boom', 4, 60, 0, 0], ['x_burst', 1, 45, 0, -4], ['rumble', 1, 40, .05, 2], ['x_fall', 3, 9, .2, -5]),
    M('Soft giant', 20, ['k_low', 2, 65, 0, 0], ['boom', 1, 60, 0, -2], ['s_dirt', 2, 45, .02, -4], ['s_ground', 1, 45, 0, -2], ['k_dust', 1, 14, .05, -5]),
    M('Long quake', 35, ['x_boom', 1, 60, 0, -3], ['s_ground', 4, 50, 0, -3], ['rumble', 3, 55, .05, 2], ['t_drop', 4, 45, 0, -4], ['b_grit', 1, 6, .4, -4]),
    M('Rock breaks', 30, ['x_burst', 3, 60, 0, -3], ['shatter', 3, 18, 0, -6], ['boom', 3, 55, 0, 0], ['x_split', 2, 25, 0, -5], ['x_fall', 4, 16, .12, -5]),
    M('Falling star', 60, ['boom', 2, 70, 0, -3], ['thud', 1, 60, 0, -6], ['x_burst', 1, 55, 0, -5], ['blast', 4, 40, 0, -5], ['x_fall', 1, 20, .15, -5])] },
].map(m => ({ ...m, mixes: m.mixes.map(x => ({ ...x, loud: m.loud, layers: x.layers.map(([s, t, v, at, p]) => ({ s, t, v, at, p })) })) }));
if (typeof module !== 'undefined') module.exports = root.Moments;
})(typeof window !== 'undefined' ? window : globalThis);
