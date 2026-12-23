'use strict';
/* Ike in style 2: a thin blade of pale steel with a crimson ghost behind it, flat blood, and smoke that is eaten by holes.
   Red means his mark or a backstab, dark red is his heart rip. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md */
/* ---------- the leading shape of each ability, drawn by hand. x runs the way it goes, y up, in units of the game. ike-laser.js cuts the same shapes out of light.
   Each one has to be known by its black silhouette alone: keep it that way when you change one ---------- */
window.IkeShapes = {
  /* basic attack: the switchblade itself. Flat back, a clipped point, the notch at its foot, and a torn tail where it came from. The paler part is its cutting edge */
  knife: { fat: 27, bow: .025, out: [[[-178, 8], [-120, 19], [-130, 26], [-64, 29], [20, 31], [38, 27], [50, 10, 1], [104, 0], [70, -25, 1], [8, -33], [-38, -30], [-43, -54], [-62, -49], [-68, -27], [-118, -15], [-104, -5]]],
    holes: [[-86, 4, 15], [-28, 6, 18], [18, 8, 14], [-118, 6, 8]], lit: [[[-34, -26], [8, -29], [66, -22, 1], [96, -1], [46, -5, 1], [16, 1], [-36, 3]]], core: [[[-16, -24], [10, -26], [62, -20, 1], [84, -3], [40, -14, 1], [4, -13]]] },
  /* Q hit: it goes in thin and tears out of the back in three prongs with skin between them */
  tear: { fat: 24, out: [[[-150, -3], [-60, 9], [-8, 20], [14, 52, 1], [34, 78], [104, 122], [80, 78], [92, 72], [62, 40, 1], [92, 30], [112, 38], [196, 14], [124, -4], [128, -14], [74, -22, 1], [78, -46], [98, -58], [120, -112], [66, -72], [58, -80], [24, -42, 1], [-10, -20], [-64, -12]]],
    holes: [[44, 6, 19, .62], [26, 34, 9, .5], [56, -36, 11, .6], [94, 14, 12], [0, 0, 14], [66, 78, 9], [-50, -1, 7]], lit: [[[-80, 0], [-4, 13], [22, 46, 1], [82, 100], [48, 50, 1], [24, 18], [66, 22], [170, 14], [80, -8], [28, -10], [56, -52, 1], [104, -92], [44, -56, 1], [4, -14]]], core: [[[-50, 0], [8, 10], [30, 40, 1], [54, 66], [36, 30, 1], [30, 14], [84, 16], [130, 12], [60, -4], [20, -8]]] },
  /* Q dash: the tails of his coat, blown out behind him. x from 0 to 100 is the way he goes */
  coat: { fat: 22, out: [[[110, 4], [104, 30, 1], [86, 44], [80, 38], [64, 24, 1], [48, 44], [42, 36], [20, 30, 1], [-16, 62], [2, 26], [-4, 20], [26, 6, 1], [40, 2], [26, -6, 1], [6, -8], [10, -16], [-34, -30], [20, -46, 1], [38, -32], [46, -46], [62, -28, 1], [80, -34], [88, -50], [102, -20, 1]]],
    holes: [[72, 4, 13, .7], [50, -14, 9, .6], [52, 20, 8, .5], [90, 16, 8, .3], [24, 24, 10], [22, -26, 11], [86, -18, 10]], lit: [[[106, 4], [98, 26, 1], [84, 34], [62, 16, 1], [36, 28], [10, 36], [40, 12, 1], [64, 6], [84, 18, 1], [94, 0]], [[88, -8], [62, -20, 1], [36, -26], [-8, -28], [40, -14, 1], [66, -12]]], core: [[[104, 5], [96, 24, 1], [84, 28], [90, 10, 1]]] },
  /* passive: it is full and goes off. The cross he marks them with, shattered */
  cross: { fat: 20, out: [[[-4, 26], [16, 38], [44, 56], [36, 70], [82, 92], [134, 152], [104, 82], [116, 74], [68, 38], [32, 6], [54, -18], [80, -30], [74, -46], [116, -66], [166, -102], [88, -86], [88, -102], [42, -62], [12, -32], [-4, -26], [-26, -52], [-38, -88], [-56, -78], [-82, -118], [-124, -164], [-104, -98], [-122, -92], [-66, -38], [-32, -4], [-58, 14], [-96, 24], [-86, 40], [-132, 64], [-172, 114], [-92, 86], [-92, 102], [-40, 58], [-18, 30]]],
    holes: [[0, 2, 17, .35], [58, 58, 12], [-60, -60, 12], [66, -54, 11], [-68, 52, 11]], lit: [[[-2, 18], [40, 46], [84, 82], [112, 122], [88, 70], [20, 2], [66, -40], [128, -82], [60, -58], [2, -18], [-44, -66], [-98, -130], [-76, -66], [-22, 0], [-70, 34], [-138, 88], [-72, 62], [-16, 22]]], core: [[[0, 12], [44, 42], [70, 62], [18, 6], [50, -28], [76, -52], [0, -12], [-38, -50], [-64, -80], [-16, 0], [-58, 36], [-82, 54], [-12, 16]]] },
  /* passive: one tick on the street for each hit, like on a list. Its corner points at their feet */
  tick: { fat: 11, out: [[[52, -4], [60, 14], [84, 38], [104, 44], [92, 26], [84, 8], [118, -2], [172, -30], [116, -22], [104, -30], [76, -18]]], lit: [[[60, -3], [70, 14], [90, 34], [78, 4], [116, -7], [150, -22], [106, -20], [78, -12]]], core: [[[66, -2], [76, 13], [82, 20], [74, 0], [112, -11], [80, -9]]] },
  /* W: blood shoots up out of the back like water out of a broken pipe. Stands upright, whichever way he stabs */
  geyser: { fat: 20, out: [[[-60, -16], [-78, 26, 1], [-94, 40], [-90, 48], [-138, 84], [-84, 74], [-80, 66], [-54, 40, 1], [-44, 62], [-54, 74], [-50, 126], [-28, 88], [-32, 78], [-12, 68, 1], [-2, 112], [-16, 126], [-32, 160], [6, 176], [54, 236], [46, 180], [58, 158], [34, 140], [20, 120], [18, 76, 1], [44, 60], [60, 88], [54, 98], [116, 140], [96, 92], [104, 82], [78, 68], [58, 36, 1], [88, 24], [96, 34], [146, 32], [104, 8], [70, -8], [34, -30, 1], [-26, -32, 1]]],
    holes: [[-36, 24, 17, .75], [26, 30, 19, .75], [14, 156, 13, .5], [58, 8, 10, .5], [-6, 0, 14], [2, 92, 10], [-68, 48, 12], [82, 92, 14], [-42, 92, 9]], lit: [[[-48, -14], [-66, 40, 1], [-108, 72], [-60, 52, 1], [-46, 0, 1], [-14, 30], [2, 108], [-14, 144], [12, 162], [42, 206], [32, 160], [14, 124], [8, 60, 1], [14, 6], [46, 20, 1], [50, 56], [98, 122], [66, 56, 1], [62, 14], [112, 24], [44, -14]]], core: [[[-34, -14], [-46, 24, 1], [-24, 0, 1], [-4, 30], [6, 88], [4, 34, 1], [12, -4], [36, 6, 1], [42, 34], [44, 2, 1], [24, -20]]] },
  /* E: he draws, and every place the blade has been stays in the air: a fan */
  fan: { fat: 13, out: [[[0, -10], [15, -58], [28, -85], [45, -85], [33, -54], [44, -54], [71, -76], [89, -68], [61, -41], [71, -35], [110, -45], [125, -28], [83, -13], [91, -2], [136, 5], [143, 30], [93, 26], [94, 41], [138, 70], [133, 99], [84, 71], [81, 90], [113, 143], [94, 172], [55, 117], [-14, 20]]],
    holes: [[44, 4, 11, .5], [58, 36, 11, .4], [42, -30, 9, .3], [84, 6, 11], [50, 74, 10]], lit: [[[4, 0], [44, -47], [78, -64], [52, -38], [69, -28], [111, -30], [73, -15], [85, 3], [130, 22], [82, 19], [86, 44], [123, 84], [76, 59], [71, 89], [91, 151], [53, 101]]], core: [[[2, 14], [73, 7], [121, 21], [71, 15], [72, 41], [115, 79], [67, 50], [57, 80], [85, 141], [47, 86]]] },
  /* E dash: the wave off a bow, lying on the street, as wide as the lane he cuts. x from 0 to 100 is the way he goes */
  wake: { fat: 13, out: [[[114, 0], [96, 24, 1], [82, 32], [76, 58], [64, 40, 1], [44, 44], [36, 66], [26, 48, 1], [-8, 60], [24, 32, 1], [58, 24], [82, 10, 1], [84, -2], [78, -14, 1], [50, -24], [14, -32, 1], [-20, -62], [22, -50, 1], [34, -46], [46, -64], [54, -44, 1], [70, -40], [84, -56], [92, -26, 1]]],
    holes: [[70, 30, 6, .5], [32, 42, 5, .4], [60, -33, 6, .5], [26, -42, 6], [90, 14, 7], [48, 36, 6]], lit: [[[110, 0], [92, 18, 1], [74, 30], [36, 38], [18, 46], [44, 32, 1], [72, 20], [90, 2], [74, -20, 1], [40, -32], [6, -46], [44, -40, 1], [74, -34], [94, -16, 1]]], core: [[[108, 0], [90, 14, 1], [68, 26], [92, 2], [76, -22], [96, -12, 1]]] },
  /* E dash, on everybody he passes: one stroke with two corners */
  sever: { fat: 17, bow: .03, out: [[[-168, 16], [-104, 34], [-112, 44], [-34, 50], [26, 44], [4, 8], [-52, 10], [-108, 14]], [[-18, -8], [0, -44], [48, -46], [118, -34], [108, -26], [174, 6], [92, -6], [40, -4]]],
    holes: [[-70, 30, 13], [-18, 29, 14], [28, -26, 14], [82, -24, 12]], lit: [[[-132, 22], [-40, 42], [12, 39], [0, 22], [-60, 24]], [[-6, -14], [6, -38], [60, -38], [138, -10], [60, -16]]], core: [[[-92, 28], [-30, 36], [4, 34], [-4, 26]], [[4, -20], [12, -32], [56, -31], [94, -20]]] },
  /* R dash: a hand reaches for them. Everything left of 0 is the arm, stretched to where he started */
  hand: { fat: 17, out: [[[-100, 4], [-44, 14], [-14, 26, 1], [-8, 54, 1], [22, 70], [62, 44], [28, 46, 1], [24, 30], [58, 48, 1], [108, 24], [64, 28, 1], [46, 12], [84, 20, 1], [130, -12], [78, 0, 1], [48, -10], [76, -10, 1], [112, -48], [64, -28, 1], [34, -28], [54, -34, 1], [70, -74], [32, -46, 1], [-4, -34], [-46, -16], [-88, -14]]],
    holes: [[8, 0, 13, .35], [-46, 0, 11], [30, 8, 10], [16, 52, 8], [-10, -18, 9]], lit: [[[-70, 4], [-10, 18, 1], [10, 58, 1], [24, 62], [14, 30], [50, 40, 1], [92, 28], [36, 18], [34, 6], [80, 12, 1], [114, -6], [30, -10], [70, -22, 1], [98, -38], [10, -24], [-40, -8]]], core: [[[-30, 4], [12, 20], [52, 36, 1], [26, 10], [78, 8, 1], [98, 0], [20, -8], [-20, -8]]] },
  /* R hit, not a kill: the hole that hand tears in them, open in the middle */
  hole: { fat: 20, out: [[[-76, 20], [-60, 62, 1], [-16, 78, 1], [22, 76, 1], [46, 104, 1], [96, 128], [92, 96, 1], [84, 70], [100, 72, 1], [160, 96], [128, 56, 1], [108, 24, 1], [118, -4], [106, -30, 1], [130, -62, 1], [196, -92], [128, -88, 1], [78, -76, 1], [30, -92, 1], [-20, -84, 1], [-66, -58, 1], [-84, -16, 1]]],
    holes: [[-6, -4, 54, 1.05], [82, 40, 12, .5], [84, -44, 11, .5], [-50, 44, 9], [84, 0, 10, .3]], lit: [[[-62, 22], [-44, 54, 1], [10, 62, 1], [44, 84, 1], [72, 104], [62, 62], [88, 60, 1], [128, 74], [98, 30, 1], [94, -26, 1], [116, -66, 1], [150, -80], [80, -66, 1], [30, -80, 1], [-40, -66, 1], [-68, -20, 1]]], core: [[[28, 62], [56, 82], [58, 44], [92, 56], [80, 14, 1], [80, -30, 1], [100, -68], [70, -54], [44, -52], [58, 0]]] },
  /* going invisible: three pieces of smoke that hook into each other, and the flash they come out of */
  smokeBack: { fat: 20, out: [[[8, 66], [36, 84, 1], [44, 120, 1], [72, 150, 1], [98, 192], [104, 146, 1], [92, 116, 1], [112, 92, 1], [98, 52, 1], [54, 40, 1]]], holes: [[70, 90, 24], [90, 132, 16]], lit: [[[30, 70], [58, 90, 1], [62, 118, 1], [84, 146, 1], [76, 104, 1], [92, 76, 1], [58, 56, 1]]] },
  smokeMid: { fat: 30, out: [[[-104, 18], [-122, 58, 1], [-98, 116, 1], [-46, 146, 1], [4, 128, 1], [14, 84, 1], [-12, 36, 1], [-40, 16], [-52, 34, 1], [-76, 36, 1]]], holes: [[-52, 72, 40], [-84, 92, 18], [-20, 104, 22]], lit: [[[-96, 62], [-84, 108, 1], [-42, 130, 1], [-8, 116, 1], [-40, 108, 1], [-70, 86, 1]]] },
  smokeFront: { fat: 22, out: [[[-92, 108], [-64, 154, 1], [-4, 170, 1], [40, 138, 1], [30, 98, 1], [52, 84, 1], [94, 66, 1], [96, 18, 1], [62, -4, 1], [22, 0, 1], [-28, 4], [0, 26, 1], [12, 62, 1], [-2, 98, 1], [2, 132, 1], [-44, 136, 1]]], holes: [[46, 40, 34], [14, 124, 20], [-36, 152, 14]], lit: [[[-62, 134], [-4, 158, 1], [28, 132, 1], [20, 94, 1], [44, 72, 1], [80, 56, 1], [80, 26, 1], [60, 50, 1], [26, 66, 1], [10, 104, 1], [8, 142, 1]]] },
  flash: { fat: 22, out: [[[-118, -94], [-34, -8], [-26, 8], [24, 40], [112, 132], [50, 14], [54, -36]]], lit: [[[-84, -66], [-22, 0], [26, 28], [84, 96], [36, 6], [40, -24]]], core: [[[-60, -48], [-12, 2], [24, 18], [60, 64], [28, 2], [30, -16]]] },
  /* dust off his feet: a spoon of air thrown back along the street, thin at the foot, round at its end. What is left of it is a hook */
  puff: { fat: 16, out: [[[-4, 2], [18, 13, 1], [52, 15, 1], [84, 20, 1], [98, 42, 1], [122, 60], [126, 46, 1], [158, 44, 1], [178, 18, 1], [164, -3, 1], [120, -5, 1], [60, 0, 1]]], holes: [[120, 21, 27], [60, 9, 11], [88, 10, 12], [30, 7, 9]], lit: [[[40, 6], [84, 14, 1], [106, 38, 1], [140, 40, 1], [160, 20, 1], [146, 8, 1], [130, 26, 1], [100, 10, 1]]] },
  /* blood, option 2: a splatter thrown one way, a dark heart in a bright skin, with long gaps between its fingers. And the one that is left on the street */
  spray: { fat: 20, bow: .05, out: [[[-34, -6], [-12, 16], [6, 30], [-4, 44], [26, 48], [38, 70], [92, 112], [62, 70], [70, 62], [118, 88], [156, 126], [124, 78], [92, 52, 1], [116, 48], [176, 66], [214, 62], [164, 44], [112, 30, 1], [138, 20], [196, 18], [236, 0], [174, 2], [122, 0, 1], [114, -12], [150, -20], [194, -48], [138, -32], [94, -26, 1], [86, -38], [108, -68], [62, -44], [40, -36, 1], [28, -64], [14, -36], [-14, -30], [-4, -18]], [[222, 76], [240, 88], [262, 88], [244, 74]], [[246, 2], [264, 4, 1], [284, -8], [256, -8]], [[98, 122], [102, 134], [120, 150], [112, 126]], [[198, -60], [208, -64], [226, -84], [204, -72]]],
    lit: [[[-18, -4], [8, 18], [18, 34], [44, 42, 1], [66, 36, 1], [84, 20, 1], [88, 4, 1], [74, -16, 1], [46, -26, 1], [20, -26, 1], [2, -14]]], holes: [[104, 38, 7, .7, 2.6], [128, 10, 6, .5, 3], [100, -18, 6, .6, 2.4], [70, 58, 6, .5, 1.6], [58, 8, 20, 0, 1.3], [24, 6, 15], [60, -30, 9], [150, 56, 8, 0, 2], [160, 16, 7, 0, 2]] },
  stain: { fat: 20, bow: .05, out: [[[-64, 4], [-36, 12], [-50, 30], [-24, 26], [-22, 52], [-4, 32, 1], [8, 38], [22, 62], [28, 36], [46, 34, 1], [84, 58], [62, 28], [76, 18, 1], [126, 22], [160, 12], [92, 4], [74, -8, 1], [112, -34], [60, -24], [48, -32, 1], [54, -64], [30, -34], [6, -32, 1], [-14, -56], [-16, -26], [-44, -34], [-34, -12]], [[100, 44], [116, 56, 1], [130, 52], [116, 42, 1]], [[170, 14], [182, 16, 1], [196, 8], [180, 6, 1]], [[-44, 54], [-52, 66, 1], [-46, 74], [-38, 62, 1]], [[72, -54], [84, -60, 1], [90, -74], [76, -66, 1]]],
    lit: [[[-26, 2], [-14, 18, 1], [10, 26, 1], [44, 22, 1], [62, 8, 1], [50, -14, 1], [18, -22, 1], [-16, -16, 1]]], holes: [[74, 44, 5, .8, 1.4], [-24, 34, 4, .8]] },
  /* blood that leaves by the far side: tongues that thicken into drops at their ends. Only ever a helper */
  spill: { fat: 13, out: [[[-14, 0], [2, 14], [40, 13, 1], [62, 24, 1], [86, 26, 1], [98, 8, 1], [82, -8, 1], [56, -4, 1], [34, -10], [10, -14]], [[96, 34], [112, 46, 1], [140, 50], [122, 30, 1]], [[62, -20], [76, -14, 1], [92, -18, 1], [120, -36], [84, -36, 1]], [[124, 8], [136, 14, 1], [168, 6], [138, -2, 1]]], holes: [[24, 1, 10, .4], [78, 10, 9]], lit: [[[-2, 2], [36, 8, 1], [64, 18, 1], [86, 18, 1], [88, 8, 1], [60, 4, 1], [30, -2]]] } };
/* how each of them moves, the same in both styles: { at, eat } for drawn() and cutout(). Out at full speed, a hold, then it lets go the way it went */
window.IkeMoves = ({ pop, leave, out, mix, clamp }) => ({
  /* shot in from behind, long and thin, then short and heavy */
  knife(t, s = 1, stay = .13, life = .36) { const p = pop(t + .012, .022), z = leave(t, stay, life), go = 10 * out(t / life) + 60 * z; return { eat: z, at: (x, y) => [((x - 60) * (1 + .7 * Math.max(0, 1 - p)) + 60 - 150 * (1 - p) + go) * s, y * s * (.5 + .5 * Math.min(1.1, p))] }; },
  /* the point goes in, then the prongs open */
  tear(t, s = 1, stay = .15, life = .44) { const p = pop(t + .012, .026), z = leave(t, stay, life), o = out((t + .02) / .12, 2); return { eat: z, at: (x, y) => x < 0 ? [(x * mix(1, .3, z) + 40 * z) * s, y * s] : [(x * (.25 + .75 * p) * (1 + .16 * out(t / life)) + 46 * z) * s, y * s * (.25 + .75 * o)] }; },
  /* k: how far he is, 0 to 1, of L. The tails are longer than the way at first, and catch up at the end */
  coat(k, z, L, s = 1) { const long = Math.max(110, k * L + 30), head = k * L + 26; return { eat: z, at: (x, y) => { const f = (100 - x) / 100; return [head - f * long * (1 - .35 * z), s * y * (1 + .12 * Math.sin(f * 5 + k * 9))]; } }; },
  cross(t, s = 1, stay = .18, life = .5) { const p = pop(t + .012, .03), z = leave(t, stay, life); return { eat: z, at: (x, y) => { const m = s * (.2 + .8 * p) * (1 + .1 * out(t / life) + .18 * z); return [x * m, y * m]; } }; },
  /* up at once, hangs, and the high part flies off while the foot sinks. way: 1 or -1, the side he stabs to, lean: how much it is thrown that way */
  geyser(t, way, lean = .22, s = 1, stay = .17, life = .56) { const p = pop(t + .01, .04), z = leave(t, stay, life); return { eat: z, at: (x, y) => { const h = Math.max(0, y), Y = y < 0 ? y * (1 - z) : y * (.12 + .88 * p) + h * .3 * z - 26 * z; return [way * s * (x * (.5 + .5 * Math.min(1, p)) * (1 + .15 * out(t / life)) + h * lean * (1 + z)), s * Y]; } }; },
  /* opens round his hip like a fan, and shuts from the first blade on */
  fan(t, s = 1, stay = .13, life = .4) { const e = out((t + .015) / .09, 2), z = leave(t, stay, life), hi = mix(-1.2, 1.2, e), lo = mix(-1.4, .5, z); return { eat: z, at: (x, y) => { const r = Math.hypot(x, y), a = clamp(Math.atan2(y, x), lo, Math.max(lo, hi)); return r < 24 ? [x * s, y * s] : [Math.cos(a) * r * s, Math.sin(a) * r * s]; } }; },
  /* W: half as wide as the lane */
  wake(k, z, L, W) { const long = Math.max(120, k * L + 40), head = k * L + 10; return { eat: z, at: (x, y) => { const f = (100 - x) / 100; return [head - f * long * (1 - .3 * z), y * W / 60 * (.7 + .3 * k) * (1 + .22 * z * f)]; } }; },
  /* one stroke, and then what it cut slides apart */
  sever(t, s = 1, stay = .15, life = .42) { const p = pop(t + .012, .024), z = leave(t, stay, life), o = out((t - .035) / .2, 3); return { eat: z, at: (x, y) => { const up = y > 7, m = up ? -1 : 1; return [s * (x * (.4 + .6 * p) + m * (18 * o + 60 * z)), s * 1.5 * (y + m * 22 * (1 - o) - m * 7 * o)]; } }; },
  /* l: how far he came. The arm is stretched, the hand opens as it gets there */
  hand(t, l, z, s = 1) { const o = .45 + .55 * out(t / .13, 2); return { eat: z, at: (x, y) => x < 0 ? [x / 100 * Math.max(70, l) * (1 - .6 * z), y * s] : [x * s, y * s * o] }; },
  hole(t, s = 1, stay = .15, life = .46) { const p = pop(t + .012, .03), z = leave(t, stay, life); return { eat: z, at: (x, y) => { const m = s * (.3 + .7 * p) * (1 + .1 * out(t / life)); return [x * m + 40 * z, y * m]; } }; },
  spill(t, s = 1, stay = .1, life = .4) { const p = pop(t, .035), z = leave(t, stay, life); return { eat: z, at: (x, y) => [s * (x * (.3 + .7 * p) * (1 + .25 * out(t / life)) + 70 * z), s * y * (.5 + .5 * p) - 26 * z * z] }; } });

window.IkeDraw = D => { const { spot, turned, TAU } = D;
/* ---------- draws the shapes above. shape() in paints.js fills a drawing as it is, here it can also get thin from its edges and be eaten by holes of its own.
   shape: { out: [loop, ...], holes: [[x, y, r, open, long], ...], lit: [loop, ...], core: [loop, ...], fat }   a loop is a list of points: [x, y] is a corner, [x, y, 1] pulls the line into a curve
   out is the silhouette, lit and core the paler flat shapes inside it. bow: how much its long straight edges are drawn in, so its points get slim (.08). holes: open 0 to 1 is how big a hole is from the start, all of them grow while the shape is eaten. fat: how far it is from the edge to the middle where it is thickest */
const rounded = (P, sharp, bow) => { const n = P.length, O = [], side = turns(P) < 0 ? -1 : 1; if (sharp) return P.map(([x, y]) => [x, y]); const half = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; for (let i = 0; i < n; i++) { const p = P[i], a = P[(i + n - 1) % n], b = P[(i + 1) % n]; if (!p[2]) { O.push([p[0], p[1]]); const x = b[0] - p[0], y = b[1] - p[1]; if (!b[2] && Math.hypot(x, y) > 26) for (const f of [.3, .62]) { const k = 4 * bow * f * (1 - f) * side; O.push([p[0] + x * f - y * k, p[1] + y * f + x * k]); } continue; } const s = a[2] ? half(a, p) : a, e = b[2] ? half(p, b) : b; if (a[2]) O.push(s); for (const f of [.25, .5, .75]) O.push([(1 - f) ** 2 * s[0] + 2 * f * (1 - f) * p[0] + f * f * e[0], (1 - f) ** 2 * s[1] + 2 * f * (1 - f) * p[1] + f * f * e[1]]); } return O; };
const turns = P => P.reduce((t, a, i) => { const b = P[(i + 1) % P.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0), smoothed = [new WeakMap(), new WeakMap()];
const looped = (P, sharp, bow = .08) => { const m = smoothed[sharp ? 1 : 0]; let v = m.get(P); if (!v) { v = rounded(P, sharp, bow); if (turns(v) < 0) v.reverse(); m.set(P, v); } return v; };
/* the edge moved inward by d. What gets thinner than nothing turns inside out, and fill() leaves that away */
const inward = (P, d) => d ? P.map((p, i) => { const a = P[(i + P.length - 1) % P.length], b = P[(i + 1) % P.length], n = (q, r) => { const x = q[1] - r[1], y = r[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; }, u = n(a, p), v = n(p, b), k = d / Math.max(.45, 1 + u[0] * v[0] + u[1] * v[1]); return [p[0] + (u[0] + v[0]) * k, p[1] + (u[1] + v[1]) * k]; }) : P;
/* fills loops: those that turn left are solid, those that turn right are holes */
function fill(B, L, C, b, loops, color, alpha = 1) { const E = [], X = []; for (const P of loops) for (let i = 0; i < P.length; i++) { const p = P[i], q = P[(i + 1) % P.length]; X.push(p[0]); if (Math.abs(p[0] - q[0]) > 1e-4) E.push(p[0] < q[0] ? [p[0], p[1], q[0], q[1], 1] : [q[0], q[1], p[0], p[1], -1]); } if (!E.length) return; X.sort((a, b) => a - b);
  const span = Math.max(4, (X[X.length - 1] - X[0]) / 40), at = (e, x) => e[1] + (e[3] - e[1]) * (x - e[0]) / (e[2] - e[0]);
  for (let i = 0; i + 1 < X.length; i++) { const w = X[i + 1] - X[i]; if (w < .02) continue; for (let n = Math.ceil(w / span), j = 0; j < n; j++) { const x0 = X[i] + w * j / n, x1 = X[i] + w * (j + 1) / n, m = (x0 + x1) / 2, S = E.filter(e => e[0] < m && e[2] > m).sort((e, f) => at(e, m) - at(f, m)); let wind = 0, from = null;
    for (const e of S) { const was = wind; wind += e[4]; if (was <= 0 && wind > 0) from = e; else if (was > 0 && wind <= 0) B.strip(L, C, b, [[x0, 0, at(e, x0), -at(from, x0)], [x1, 0, at(e, x1), -at(from, x1)]], color, alpha); } } } }
/* drawn(C, b, shape, ...): at(x, y) moves every point (to stretch, bend or grow it), eat 0 to 1: it gets thin from its edges and its holes open, ghost: how far its dark twin lies behind and how it is turned [x, y, turn], heat: 1 all colors, .4 no core, 0 only the deep one, sharp: straight edges */
function drawn(C, b, shape, { at = null, eat = 0, ghost = [-9, -7], heat = 1, alpha = 1, sharp = false, B = D.K.top, L = 3, swell = 4, colors = ['DEEP', 'LIT'] } = {}) { if (eat >= 1 || alpha <= .01) return; const fat = shape.fat || 24, d = eat * fat, go = P => at ? P.map(p => at(p[0], p[1])) : P, over = turns(go(looped(shape.out[0], sharp, shape.bow))) < 0, /* mirrored: every loop turns the other way */ move = P => over ? go(P).slice().reverse() : go(P), make = (P, k) => inward(move(looped(P, sharp, shape.bow)), k);
  const holes = k => (shape.holes || []).map(([x, y, r, open = 0, long = 1]) => { const R = r * (open + (1.5 - open) * eat) - k; return R < 1.5 ? null : move(Array.from({ length: sharp ? 5 : 10 }, (_, i) => { const a = -i / (sharp ? 5 : 10) * TAU + x; return [x + Math.cos(a) * R * long, y + Math.sin(a) * R * .82]; })); }).filter(Boolean), shut = [...shape.out.map(P => make(P, d))];
  if (ghost) fill(B, L - 2, spot(C, b, ghost[0], ghost[1]), ghost[2] ? turned(b, ghost[2]) : b, [...shape.out.map(P => make(P, d * .8 - swell)), ...holes(swell)], D.C.GHOST, .75 * alpha);
  fill(B, L, C, b, [...shut, ...holes(0)], D.C[colors[0]], alpha); if (heat > .15 && shape.lit) fill(B, L + 1, C, b, [...shape.lit.map(P => make(P, d * .8)), ...holes(-3)], D.C[colors[1]], alpha); if (heat > .5 && shape.core) fill(B, L + 2, C, b, [...shape.core.map(P => make(P, d * .7)), ...holes(-5)], D.C.CORE, alpha); }
/* the same shape in hard light, for style 5: straight edges, a rim that only shows below and behind, a deep body, and the paler shapes inside it glow */
function cutout(C, b, shape, { at = null, eat = 0, white = 1, alpha = 1, rim = 3.5 } = {}) { if (eat >= 1) return; const fat = shape.fat || 24, d = eat * fat, move = P => at ? P.map(p => at(p[0], p[1])) : P, H = D.K.hot, make = (P, k) => { const M = move(looped(P, true)); return inward(turns(M) < 0 ? M.slice().reverse() : M, k); };
  fill(H, 2, C, b, shape.out.map(P => make(P, d - 2.2)), D.C.DARK, alpha * .7); fill(H, 3, C, b, shape.out.map(P => make(P, d)), D.C.H1, alpha); fill(H, 4, spot(C, b, rim * .75, rim * .75), b, shape.out.map(P => make(P, d + rim)), D.C.DEEP, alpha); if (shape.lit) fill(H, 5, C, b, shape.lit.map(P => make(P, d * .8)), D.C.H2, alpha); if (white > .05 && shape.core) fill(H, 6, C, b, shape.core.map(P => make(P, d * .8 + (1 - white) * fat * .4)), D.C.CORE, alpha); }
return { fill, inset: (P, d) => inward(turns(P) < 0 ? P.slice().reverse() : P, d), drawn, cutout }; };

/* Ike's blood in the two other ways Cameron can pick in the testing tools: 1 a splatter, 2 liquid that hangs together in strings and beads. 0 is what each style draws itself. True: it is drawn */
window.IkeBlood = D => { const { drawn, cutout } = window.IkeDraw(D), S = window.IkeShapes, { pop, leave, out, mix, clamp, dice, CARD, UP } = D, Z = 100;
return (q, t, { a = 0, spread = 1.1, size = 1, far = 1, stain = 1 }, hot) => { const mode = window.FX.get('style.blood') || 0; if (!mode) return false;
  D.use('ike blood'); const base = Math.atan2(q.dy, q.dx) + a, dx = Math.cos(base), dy = Math.sin(base), b = D.along(dx, dy), w = D.longer(b, dy), g = dice(q.seed + 71), m = .5 + .32 * size, turn = g(-.12, .12), flip = g() > .5 ? 1 : -1;
  const wide = spread > 1.8; // it bursts out of them to all sides
  /* the street: there as soon as the first drops come down, then its shape never moves again */
  const s1 = stain * 3, on = clamp((t - .05) / .07, 0, 1); if (stain && on && t < s1) { const L = clamp((s1 - t) / 1.1, 0, 1), f = D.turned({ u: [dx, dy, 0], v: [-dy, dx, 0] }, turn * 2), z = m * 1.05; drawn([q.ex + dx * 26, q.ey + dy * 26, 4], f, S.stain, { at: (x, y) => [x * z * (.6 + .4 * on), y * z * flip], alpha: L * .95, ghost: null, heat: .4, B: D.K.low, L: 1, colors: hot ? ['DEEP', 'DARK'] : ['DARK', 'GHOST'] }); }
  if (mode === 1) { const p = pop(t + .008, .032), z = leave(t, hot ? .1 : .15, hot ? .36 : .5), C = [q.E[0] - dx * 8, q.E[1] - dy * 8, q.E[2] - 4];
    for (const [r, k] of wide ? [[0, 1], [2.3, .72], [-1.9, .62]] : [[0, 1]]) { const at = (x, y) => [m * k * far * (x * (.25 + .75 * p) * (1 + .1 * out(t / .5)) + 40 * z), m * k * flip * y * (.55 + .45 * p) - 34 * z * z]; const B = D.turned(w, turn + r); if (hot) cutout(C, B, S.spray, { at, eat: z, rim: 3, white: 0 }); else drawn(C, B, S.spray, { at, eat: z, ghost: null, heat: .4, L: 2, colors: ['DEEP', 'DARK'] }); }
    return true; }
  /* strings: drops thrown at different speeds that still hold on to each other. Thick at the head, a lump on the way, thin between, and where it gets too thin it tears */
  const N = hot ? 13 : 26, life = hot ? .5 : .78, T = Math.min(t, life), dead = leave(t, life * .45, life), n = wide ? 6 : 4; if (t >= life) return true;
  for (let i = 0; i < n; i++) { const r = base + turn + (wide ? i / n * D.TAU + g(-.3, .3) : (i / (n - 1) - .5) * 1.25 * (i % 2 ? .8 : 1.1) + g(-.15, .15)), v = g(1100, 1700) * far * (i === 1 ? 1.4 : 1) * m, up = g(60, 260), W = (i === 1 ? 26 : g(12, 19)) * m, swirl = g(.9, 1.9) * (i % 2 ? 1 : -1), lump = g(.35, .6), wave = g(0, 6), drag = (1 - Math.exp(-7.5 * T)) / 7.5;
    const P = f => { const go = v * (.1 + .9 * f) * drag, c = r + swirl * (1 - f) * out(T / .35, 1.5) * .9, h = Math.max(6, Z + up * f * T - 330 * T * T * (.5 + .5 * f)); return [q.ex - q.E[0] + Math.cos(c) * go, (q.ey - q.E[1] + Math.sin(c) * go) * UP[1] + (h - q.E[2]) * UP[2]]; };
    const fat = f => W * (1 * Math.exp(-(((f - .9) / (f > .9 ? .055 : .12)) ** 2)) + .95 * Math.exp(-(((f - lump) / .085) ** 2)) + .2 * (1 - T / life) + .16 * Math.sin(f * 17 + wave)) * (1 - .75 * dead) * Math.min(1, f * 9 + .25) * Math.min(1, (1 - f) * 16) - W * (.2 * clamp(T / life, 0, 1) ** 2 - .1);
    /* cut where it is torn */
    let run = []; const put = () => { if (run.length > 2) { const C = q.E, last = run.length - 1, ends = run.map((p, j) => { const k = p[2] * Math.min(1, j / 5 + .05, ((last - j) / 3 + .02) ** .6); return [p[0], p[1], k, k]; }); /* a pointed tail, a round head */
      if (hot) { D.K.hot.strip(3, C, CARD, ends, D.C.H1); D.K.hot.strip(4, C, CARD, ends.map(p => [p[0] + p[2] * .2, p[1] + p[2] * .3, p[2] * .5, p[3] * .5]), D.C.H2); }
      else { D.K.top.strip(2, C, CARD, ends, D.C.DARK); D.K.top.strip(3, C, CARD, ends.map(p => [p[0] + p[2] * .1, p[1] + p[2] * .26, p[2] * .74, p[3] * .74]), D.C.DEEP); const top = ends.filter(p => p[2] > W * .6); if (top.length > 2) D.K.top.strip(4, C, CARD, top.map((p, j) => [p[0] + p[2] * .2, p[1] + p[2] * .5, p[2] * .2 * Math.sin(Math.PI * j / (top.length - 1)), p[2] * .2 * Math.sin(Math.PI * j / (top.length - 1))]), D.C.CORE); } } run = []; };
    for (let j = 0; j <= N * 2; j++) { const f = j / (N * 2), k = fat(f), [x, y] = P(f); if (k > .6) run.push([x, y, k]); else put(); } put(); }
  return true; }; };

(window.Restyle ||= {})['ike-cel'] = D => {
const { play, cast, use, palette, pop, leave, out, mix, clamp, dice, held, CARD, STAND, GROUND, UP, spot, turned, flat, behind, shard, trace, arc, kite, line, leaf, torn, light } = D, { drawn } = window.IkeDraw(D), S = window.IkeShapes, M = window.IkeMoves(D), other = window.IkeBlood(D);
/* ike-laser.js has the same colors under the same names, there is only room for a few */
palette('ike steel', { DEEP: '#7b89ad', LIT: '#cad4e8', CORE: '#ffffff', GHOST: '#8a1433', DARK: '#8a1433', H1: '#ff2a4a', H2: '#dce4f6', H3: '#ff1c38', H4: '#ff4a60' });
palette('ike rose', { DEEP: '#d0264c', LIT: '#ffb0b6', CORE: '#ffffff', GHOST: '#54103a', DARK: '#7a1440', H1: '#ff2f5c', H2: '#ffb8c0', H3: '#ff2450', H4: '#ff5a78' });
palette('ike red', { DEEP: '#c4122f', LIT: '#ff4d58', CORE: '#ffe9de', GHOST: '#4a0a1c', DARK: '#8a0d26', H1: '#ff1a38', H2: '#ff7a78', H3: '#ff1230', H4: '#ff3a4a' });
palette('ike blood', { DEEP: '#a30d24', LIT: '#e6283e', CORE: '#ffb3a6', GHOST: '#2e0712', DARK: '#6d0a1c', H1: '#e00f2c', H2: '#ff5a5a', H3: '#d80a26', H4: '#f0243a' });
palette('ike dust', { DEEP: '#c9bfb0', LIT: '#efe8db', CORE: '#fffaf0', GHOST: '#94897f' });
palette('ike smoke', { DEEP: '#40374f', LIT: '#64587d', CORE: '#9588b3', GHOST: '#1e1829', DARK: '#2c2539', H1: '#5b46a0', H2: '#9c86d8', H3: '#4a3590', H4: '#7058b8' });
const TAU = Math.PI * 2, Z = 100, near = (C, d) => [C[0], C[1] - UP[2] * d, C[2] + UP[1] * d]; // the same spot of the picture, but d closer to the camera

/* who is hit stands at q.E, and q goes the way from him to them (or the way he looks, for what he does while he dashes past) */
function hit(e, u, face) { const X = e.x ?? u.x, Y = e.y ?? u.y; let dx = face ? e.dx ?? u.fx : X - u.x, dy = face ? e.dy ?? u.fy : Y - u.y; const far = Math.hypot(X - u.x, Y - u.y); if (Math.hypot(dx, dy) < 1e-3) { dx = u.fx || 1; dy = u.fy || 0; } const l = Math.hypot(dx, dy); return cast({ x: X - dx / l * far, y: Y - dy / l * far, dx, dy, far, z: Z }); }
/* a path from x0 to x1 that bows h to one side, for flame.bend() and trace() */
const bow = (x0, x1, h) => ({ long: (x1 - x0) * (1 + 2.6 * (h / (x1 - x0)) ** 2), flip: h < 0 ? -1 : 1, at(s) { const n = 4 * h * (1 - 2 * s) / (x1 - x0), l = Math.hypot(n, 1) * (h < 0 ? -1 : 1); return [mix(x0, x1, s), 4 * h * s * (1 - s), 1, -n / l, 1 / l]; } });

/* the blade: it is there at once, stands, and is eaten from behind. from, to: along its way from C, wide: how fat */
function blade(C, b, t, { from, to, h, wide, seed, life = .36, stay = .13, heat = 1.15, run = .03, ghost = 1 }) {
  const head = Math.min(1, run > .05 ? t / run : pop(t, run * .7)), z = leave(t, stay, life), path = bow(from, to, h), F = D.K.flame; if (z >= 1) return;
  const tail = .72 * z, s1 = Math.max(tail + .03, head * (1 - .02 * z));
  if (ghost) F.bend(spot(C, b, -14, -Math.sign(h) * 9), path, Math.max(0, tail - .06), Math.max(.03, s1 - .03), wide * 1.3, seed + 2, Math.max(0, z - .1), { ghost: 1, alpha: .6 * (1 - z), b });
  F.bend(C, path, tail, s1, wide, seed, .8 * z, { heat, b });
  flat(D.K.top, C, b, trace(path, mix(tail, s1, .3), s1, wide * .1 * (1 - z) ** .7, { p: .82, off: wide * .02 }), { lead: .7, heat: 1 }); }

/* blood: a few drawn tongues that leave by the far side, drops in a real arc, and a stain that only fades */
function blood(q, t, { n = 8, a = 0, spread = 1.1, size = 1, far = 1, stain = 1, big = 1 }) {
  if (other(q, t, { a, spread, size, far, stain })) return;
  use('ike blood'); const g = dice(q.seed + 71), B = D.K.top, p = pop(t, .035), z = leave(t, .12, .42), base = Math.atan2(q.dy, q.dx) + a, dx = Math.cos(base), dy = Math.sin(base), C = [q.E[0] + dx * 16, q.E[1] + dy * 16, q.E[2] - 6], w = a ? D.longer(D.along(dx, dy), dy) : q.w;
  if (stain && t < stain * 3.2) { const L = clamp((stain * 3.2 - t) / 1.1, 0, 1), s = 78 * size * big * Math.min(1, .55 + t * 6), S = [q.ex + dx * s * .55, q.ey + dy * s * .55, 4], f = { u: [dx, dy, 0], v: [-dy, dx, 0] }; const d = dice(q.seed + 6), pool = (m, c, k) => { for (const [x0, y0, r0, fl] of [[0, 0, .4, .62], [.34, .16, .27, .7], [-.3, -.12, .2, .7], [.72, -.1, .13, .75]]) D.K.low.round(k, [S[0] + dx * x0 * s - dy * y0 * s, S[1] + dy * x0 * s + dx * y0 * s, 4], f, s * r0 * m * d(.85, 1.15), c, L, D.DISC, 0, fl); }; pool(1, '#4a0b1a', 1); pool(.72, D.C.DARK, 2); }
  if (big) drawn(C, w, S.spill, { ...M.spill(t, size * .92), L: 2, ghost: null, heat: .4, B });
  for (let i = 0; i < n; i++) { const r = base + (g() + g() - 1) * spread, v = g(110, 420) * far, up = g(40, 300), x = Math.cos(r), y = Math.sin(r), s = g(3.2, 7.2) * size, c = [D.C.DEEP, D.C.GHOST, D.C.DEEP, D.C.LIT][i % 4], m = (1 - Math.exp(-2.2 * t)) / 2.2, H = Z + up * t - 620 * t * t; if (H < 6) continue;
    const vx = x * v, vy = y * v * UP[1] + (up - 1240 * t) * UP[2], fast = Math.hypot(vx, vy); B.strip(4, [q.ex + x * v * m, q.ey + y * v * m, H], CARD, kite(0, 0, Math.atan2(vy, vx) + Math.PI, s * 2.4 + fast * .045, s, .18), c); } }

/* two or three splinters off the steel */
const chips = (q, C, b, t, n, wide = 1, v = 1500) => D.slivers(q, C, b, t, n, wide, v, 4.4);
/* a glint on metal: one long and one short leaf across it, never a star */
function glint(C, a, size, t, life = .24) { const k = t / life; if (k >= 1) return; const p = pop(t, .025) * (1 - leave(t, life * .35, life)), T = D.K.top; behind(C, size * 1.1, .6 * (1 - k)); for (const [d, l, w] of [[0, 1, .15], [1.75, .28, .1]]) { const P = line(f => { const x = (f - .4) * 2 * size * l * p; return [Math.cos(a + d) * x, Math.sin(a + d) * x]; }, f => size * w * p * leaf(f, .4)); flat(T, C, CARD, P, { lead: .3, heat: 1 }); } }
/* the ring on the street under a big hit */
const ring = (q, t, r, life = .4) => { if (t < life) { const R = r * (.35 + .67 * out(t / (life * .6))); D.K.street.put(4, [q.ex, q.ey, 6], GROUND, R, R, q.seed, t / life, { heat: 1.2 }); } };
/* where his blade is while he walks: in front of his chest */
const hand = (u, x, y, z = 88) => [x + u.fx * 34, y + u.fy * 34, z];
let side = 1, thrust = 1;

/* the stab of the switchblade in all its sizes */
function stab(q, t, { s = 1, chip = 3, stay, life } = {}) { behind(q.E, 105, .75 * Math.max(0, 1 - t / .16)); drawn(near(q.E, 42), q.b, S.knife, { ...M.knife(t, s * .72, stay, life), ghost: [-20, -3, .05] }); chips(q, q.E, q.w, t, chip, .6); }

/* dust off his feet, see puff. q goes the way the dust goes */
function dust(q, t, m) { const p = pop(t, .05), z = leave(t, .1, .5); drawn([q.x, q.y, 9], q.b, S.puff, { at: (x, y) => [m * (x * .8 * p + 20 * out(t / .4) + 40 * z * x / 170), m * y * .85 * (.4 + .6 * p) * (q.seed % 1 > .5 ? 1 : .8)], eat: z, ghost: [-8 * m, -3], heat: .4, B: D.K.air, L: 3, swell: 2 }); }

/* his heart, the real thing and not the sign for it: a heavy leaning body, a smaller chamber on its shoulder, and torn vessels. Flat layers, no line round it */
function heart(C, s, tilt, k = 0) { const T = D.K.top, b = turned(CARD, tilt), { DEEP, LIT, CORE, DARK } = D.C, S = (L, at, w, c, n = 16) => T.strip(L, C, b, line(f => at(f).map(v => v * s), f => w(f) * s, n), c), egg = f => f < .66 ? Math.sin(f / .66 * Math.PI / 2) ** .8 : Math.sqrt(Math.max(0, 1 - ((f - .66) / .34) ** 2)), sway = .1 * Math.sin(k * 9);
  S(5, f => [.02 + .62 * Math.sin(f * 2.5) + sway * f, .42 + .62 * Math.sin(f * 2.1)], f => .19 * (1 - .35 * f), DARK); S(5, f => [-.3 - .2 * f, .4 + .72 * f], f => .15 * (1 - .5 * f), DARK); S(5, f => [.45 + .5 * f, .25 + .16 * f - sway * f], f => .12 * (1 - .8 * f), DARK);
  S(6, f => [.34 - .62 * f + .5 * f * f, -1.08 + 1.72 * f], f => .66 * egg(f), DEEP, 20); S(6, f => [-.62 + .12 * f, -.1 + .78 * f], f => .33 * egg(f), DEEP);
  S(7, f => [-.3 + .55 * f - .5 * f * f, .5 - 1.05 * f], f => .055 * leaf(f, .3), DARK); S(7, f => [.36 - .34 * f * f, .42 - 1.15 * f], f => .2 * leaf(f, .28), LIT); S(7, f => [-.66 + .05 * f, .5 - .42 * f], f => .09 * leaf(f, .3), LIT); S(7, f => [.42 - .08 * f, .38 - .46 * f], f => .08 * leaf(f, .3), CORE); }

/* the marks round somebody's feet. They turn with them */
const POINTS = [2.094, -2.094, 0];
function facing(m, t, dt) { const to = Math.atan2(t.fy, t.fx); return m.face = m.face == null ? to : m.face + Math.atan2(Math.sin(to - m.face), Math.cos(to - m.face)) * (1 - Math.exp(-22 * dt)); }

return {
  off: ['marks', 'dash dust', 'blade glint'],
  show: {
    ikestab(e, u) { const q = hit(e, u); q.way = 1; play(q, .7, (q, t) => { blood(q, t, { n: 4, size: .7, stain: 0 }); use('ike steel'); stab(q, t); }, { color: 'ike steel' }); },
    /* it goes in thin and tears out in three prongs */
    ikeqhit(e, u) { const q = hit(e, u, 1); play(q, 3.2, (q, t) => { behind(q.E, 150, .8 * Math.max(0, 1 - t / .2)); blood(q, t, { n: 8, size: .95, big: 0 }); use('ike rose'); drawn(near(q.E, 42), q.w, S.tear, { ...M.tear(t, .8), ghost: [-14, -2, .07] }); }, { color: 'ike rose' }); },

    /* the katana: one big thin crescent through them, from the left, then from the right */
    ikeslash(e, u) { const q = hit(e, u), way = side = -side, R = 200; q.O = [q.ex - q.dx * R * .72, q.ey - q.dy * R * .72, 92]; { const vx = -q.dy * way, vy = q.dx * way, up = .46 * clamp(vy * 2.2, -1, 1), l = Math.hypot(1, up); /* tilted so that it always opens to the camera */ q.k = { u: [q.dx, q.dy, 0], v: [vx / l, vy / l, up / l] }; }
      play(q, 2.6, (q, t) => { const F = D.K.flame, T = D.K.top, e = clamp(t / .09, 0, 1), a = mix(1.8, -1.35, 1 - (1 - e) ** 2) - .2 * out((t - .08) / .3, 2), z = leave(t, .16, .46), form = 3 + mix(.06, .29, e), g = dice(q.seed + 3), O = q.O, b = q.k;
        if (t < .46) { const h = spot(O, b, Math.cos(a) * R * .85, Math.sin(a) * R * .85); behind(h, 150, .7 * (1 - z)); light(h[0], h[1], 80, 300, 1.4 * (1 - z));
          D.K.low.strip(2, [O[0], O[1], 5], { u: b.u, v: [b.v[0], b.v[1], 0] }, arc(0, 0, R, 1.4, mix(1.4, -1.4, e), 5 * (1 - z), .5, 26), D.C.DEEP, .5);
          F.put(form, O, turned(b, a + .3 + .1 * z), R * 1.1, R * 1.1, q.seed + 2, Math.max(0, z - .05), { ghost: 1, alpha: .75 * (1 - z) }); F.put(form, O, turned(b, a), R * 1.02, R * 1.02, q.seed, z, { heat: 1.25 });
          flat(T, O, b, arc(0, 0, R * .97, mix(a, a + 2.5 * e, .92 - .5 * z), a - .02, 11 * (1 - z), .8, 30), { lead: .75, heat: 1 }); flat(T, O, b, arc(0, 0, R * .7, a + 1.6 * e * (1 - .6 * z) + .3, a + .22, 7 * (1 - z), .75, 20), { lead: .75, heat: .4 }); }
        for (let i = 0; i < 9; i++) { const f = i / 8, a0 = mix(1.2, -1.35, f) + g(-.06, .06), s = t - .09 * f, k = s / g(.24, .44), go = g(150, 330) * (1 - Math.exp(-s * 8)) * .55, r = R * g(.88, 1.02), x = Math.cos(a0), y = Math.sin(a0), l = g(28, 58), w = g(4.5, 8); if (s < 0 || k >= 1) continue; T.strip(4, O, b, kite(x * (r + go * .4) + y * go, y * (r + go * .4) - x * go, a0 - Math.PI / 2 + .42, l * (1 - k * .5), w * (1 - k * k), .6), [D.C.LIT, D.C.GHOST, D.C.CORE][i % 3]); }
        blood(q, t, { n: 9, a: -.75 * way, size: .95, stain: .75 }); }, { color: 'ike steel' }); },

    /* the third hit: a cross over their head */
    ikemark(e) { const C = [e.x, e.y, 226]; play({ x: e.x, y: e.y }, .72, (q, t) => { behind(C, 95, .8 * (1 - t / .7)); drawn(C, CARD, S.cross, { ...M.cross(t, .42, .4, .7), ghost: [0, 0, .13], swell: 2, heat: t < .3 ? 1 : .5 }); }, { color: 'ike red' }); },
    /* and when it goes off the same cross breaks open, right through them */
    ikepop(e, u) { const q = hit(e, u); play(q, 3.2, (q, t) => { behind(q.E, 210, .9 * Math.max(0, 1 - t / .3)); light(q.ex, q.ey, 90, 380, 2 * Math.max(0, 1 - t / .35)); ring(q, t, 150); blood(q, t, { n: 14, spread: 2.2, size: 1.1, far: 1.2, big: 0 }); use('ike red');
        drawn(near(q.E, 30), CARD, S.cross, { ...M.cross(t, .8), ghost: [0, 0, .13] }); for (const a of [.84, 2.6, 3.98, 5.7]) chips({ seed: q.seed + a }, q.E, turned(CARD, a), t, 3, .3, 1900); }, { color: 'ike red' }); },

    /* ---- Q ---- */
    ikeqon(e, u) { play({ x: u.x, y: u.y, follow: u }, .3, (q, t) => glint(hand(u, q.x, q.y, 95), .5, 40, t), { color: 'ike rose', follow: u }); },
    ikeqgo() {}, // his feet and the streak say it
    /* the tails of his coat blow out behind him the whole way he goes */
    ikeq(e, u) { const L = e.r || 140, run = L / u.def.kit.qFast, q = cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: L, z: 92 }); play(q, run + .5, (q, t) => { const k = clamp(t / run, 0, 1), z = leave(t, run + .1, run + .46); behind(spot(q.C, q.b, k * L - 20, 0), 120, .7 * (1 - z)); D.K.low.strip(2, [q.x, q.y, 5], q.f, line(f => [f * L * k, 0], f => 9 * (1 - z) * leaf(f, .75)), D.C.DEEP, .55 * (1 - z));
        drawn(q.C, q.b, S.coat, { ...M.coat(k, z, L, .95), ghost: [-22, 2, .03] }); }, { color: 'ike rose' }); },
    /* the line that shows how far he would go: a blade laid on the street. Its tip is where he lands. One, two or three notches: how many hits it adds */
    aim(e) { const { x, y, dx, dy, len, f } = e, b = { u: [dx, dy, 0], v: [-dy, dx, 0] }, L = D.K.low, C = [x, y, 5], w = 7 + 5 * f; for (const [c, m] of [['#e39a4c', 1], ['#ffe3b4', .5]]) L.strip(m < 1 ? 7 : 6, C, b, [[42, 0, 0, 0], [70, 0, w * .5 * m, w * .5 * m], [len - 44, 0, w * m, w * m], [len - 26, 0, w * 1.9 * m, w * 1.9 * m], [len, 0, 0, 0]], c, .95);
      const n = 1 + Math.floor(2 * f + .01); for (let i = 0; i < n; i++) for (const s of [1, -1]) L.strip(7, C, b, kite(len - 46 - i * 17, s * (w + 5), Math.PI - s * .5, 20, 4.5, .3), i === 2 ? '#fff6e2' : '#ffe3b4'); },
    /* he turns invisible: a flash, and three pieces of smoke that hook into each other come out of it. They are eaten from inside, stay there, and say nothing about where he goes */
    hid(e) { play({ x: e.x, y: e.y }, 1.1, (q, t) => { const C = [e.x, e.y, 10], p = pop(t - .03, .06), g = dice(q.seed); if (t < .16) behind([e.x, e.y, 92], 150, .7 * (1 - t / .16));
        for (const [k, way, L, d, heat] of [['smokeBack', [16, 10], 1, .2, 0], ['smokeMid', [-14, 4], 2, .1, .4], ['smokeFront', [6, 12], 3, 0, .4]]) if (t > .03) { const z = leave(t, .3 - d, 1.05 - d), o = out(t / .7); drawn(C, CARD, S[k], { at: (x, y) => [x * (.3 + .7 * p) * (1 + .1 * o) + way[0] * o, 80 + (y - 80) * (.3 + .7 * p) * (1 + .1 * o) + way[1] * o + 30 * z], eat: z, ghost: null, heat: .4, B: D.K.air, L: L * 2 - 1, colors: k === 'smokeBack' ? ['GHOST', 'DARK'] : k === 'smokeMid' ? ['DEEP', 'LIT'] : ['LIT', 'CORE'] }); }
        use('ike rose'); for (const [at, x, y, a, s, life] of [[0, 0, 92, 0, 1, .13], [.12, -46, 118, .9, .42, .14], [.22, 34, 60, -.5, .34, .14]]) if (t >= at && t < at + life) { const k = pop(t - at + .01, .02), z = leave(t - at, life * .4, life); drawn(spot(C, CARD, x, y), turned(CARD, a), S.flash, { at: (u, v) => [u * s * k, v * s * k], eat: z, ghost: null }); } }, { color: 'ike smoke' }); },

    /* ---- W ---- */
    /* ready: his knife hangs over their back for a moment, point down */
    ikewmark(e) { play({ x: e.x, y: e.y }, .46, (q, t) => { const C = near([e.x, e.y, 176 - 40 * pop(t, .05)], 45); behind(C, 110, .8 * (1 - t / .46)); drawn(C, turned(CARD, -Math.PI / 2), S.knife, { ...M.knife(t, .62, .2, .44), ghost: [-9, -7], swell: 2 }); }, { color: 'ike red' }); },
    /* from behind: blood shoots up out of their back. It stands up whichever way he stabs, so it looks the same from everywhere */
    ikewstab(e, u) { const q = hit(e, u); play(q, 3.2, (q, t) => { light(q.ex, q.ey, 90, 340, 1.8 * Math.max(0, 1 - t / .3)); ring(q, t, 118, .36); behind(q.E, 190, .85 * Math.max(0, 1 - t / .3)); blood(q, t, { n: 12, size: 1.1, spread: 1.4, far: 1.15, big: 0 }); use('ike red'); drawn(near([q.ex, q.ey, 96], 40), CARD, S.geyser, { ...M.geyser(t, q.dx < -.02 ? -1 : 1, .3 * Math.abs(q.dx), .72), ghost: [q.dx < 0 ? 9 : -9, -8, q.dx < 0 ? -.05 : .05] }); }, { color: 'ike red' }); },
    /* what he took comes to him: red strands wind up round him and into his chest */
    ikewheal(e, u) { play({ x: u.x, y: u.y }, .8, (q, t) => { const n = 5; behind([q.x, q.y, 85], 90, .5 * Math.sin(Math.PI * clamp(t / .8, 0, 1))); for (let i = 0; i < n; i++) { const k = (t - i * .045) / .58; if (k <= 0 || k >= 1) continue; const way = i % 2 ? 1 : -1, a0 = i / n * TAU, P = f => { const s = clamp(out(k, 1.7) * 1.25 - (1 - f) * .5, 0, 1), a = a0 + way * s * 3.4, r = 96 * (1 - s) ** .7; return [Math.cos(a) * r, (24 + 84 * s) * UP[2] + Math.sin(a) * r * UP[1]]; }; const S = line(P, f => (i % 3 ? 5.5 : 8) * Math.sin(Math.PI * k) ** .6 * leaf(f, .72), 16); flat(D.K.top, near([q.x, q.y, 0], 50), STAND, S, { lead: .7, heat: i % 2 ? .4 : 1 }); } }, { color: 'ike red', follow: u }); },

    /* ---- E ---- */
    /* he draws: every place the blade has been stays in the air for a moment, like a fan */
    ikekatana(e, u) { const w = u.fx < -.02 ? -1 : 1; play({ x: u.x, y: u.y }, .46, (q, t) => { const C = near([q.x + 10 * w, q.y, 72], 30), b = w > 0 ? CARD : { u: [-1, 0, 0], v: UP }; behind(spot(C, b, 60, 20), 100, .5 * Math.max(0, 1 - t / .3)); drawn(C, b, S.fan, { ...M.fan(t, .74), ghost: [0, 0, -.09] }); if (t > .06) glint(spot(C, b, 62, 126), 1.1 * w, 34, t - .06, .28); }, { color: 'ike steel', follow: u }); },
    /* the dash: the wave off a bow, on the street, as wide as the lane he cuts. Over it only the edge of the blade */
    ikee(e, u) { const L = e.r || 300, run = L / 1500, q = cast({ x: e.x, y: e.y, dx: e.dx, dy: e.dy, far: L, z: 62 }); play(q, run + .55, (q, t) => { const k = clamp(t / run, 0, 1), z = leave(t, run + .1, run + .5), W = u.r + 42; behind(spot(q.C, q.b, k * L, 0), 130, .5 * (1 - z));
        drawn([q.x, q.y, 6], q.f, S.wake, { ...M.wake(k, z, L, W), B: D.K.low, L: 4, ghost: [-20, 0], swell: 7 }); D.K.top.strip(3, q.C, q.b, line(f => [mix(k * L - 130 * (1 - z), k * L + 46, f), 5], f => 7 * (1 - z) * leaf(f, .7)), D.C.LIT, 1 - z); }, { color: 'ike steel' }); },
    /* everybody he passes: one stroke, and what it cut slides apart */
    ikeecut(e, u) { const q = hit(e, u, 1); play(q, 3.2, (q, t) => { behind(q.E, 120, .7 * Math.max(0, 1 - t / .2)); blood(q, t, { n: 9, size: 1, big: 0 }); use('ike steel'); drawn(near(q.E, 42), turned(q.w, .5), S.sever, { ...M.sever(t, .8), ghost: [-14, -3, .05] }); chips(q, q.E, q.w, t, 4, .8, 1700); }, { color: 'ike steel' }); },

    /* ---- R ---- */
    /* a hand of blood reaches ahead of him, its arm stretched back to where he started */
    ikerdash(e, u) { const q = cast({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, z: 88 }); play(q, .5, (q, t) => { if (t < .02) q.real = !!u.dash; if (q.real && (u.dash || !q.P)) q.P = D.env.POS ? D.env.POS(u) : [u.x, u.y]; const f = out(t / .12), [x, y] = q.real ? q.P : [q.x + q.dx * 220 * f, q.y + q.dy * 220 * f], go = Math.max(12, Math.hypot(x - q.x, y - q.y)), z = leave(t, .16, .48), l = Math.hypot(x - q.x, y - q.y), b = l > 8 ? D.along((x - q.x) / l, (y - q.y) / l) : q.b; behind([x, y, 88], 110, .6 * (1 - z)); if (z >= 1) return false; drawn([x + q.dx * 8, y + q.dy * 8, 88], b, S.hand, { ...M.hand(t, l, z, .95), ghost: [-18, 0, .04] }); }, { color: 'ike blood' }); },
    /* the hole that hand tears in them */
    ikerhit(e, u) { const q = hit(e, u); play(q, 3.2, (q, t) => { light(q.ex, q.ey, 90, 340, 1.6 * Math.max(0, 1 - t / .3)); behind(q.E, 170, .8 * Math.max(0, 1 - t / .25)); blood(q, t, { n: 12, size: 1.1, spread: 1.3, big: 0 }); drawn(near(q.E, 42), q.w, S.hole, { ...M.hole(t, .66), ghost: [-10, 0, .1] }); }, { color: 'ike blood' }); },
    /* the kill: they burst toward him, and the heart comes along, torn out on a string of blood, into his hand. It beats once and he crushes it */
    ikerip(e, u) { const q = hit(e, u); play(q, 3.6, (q, t) => { const p = pop(t, .04), z = leave(t, .22, .62), F = D.K.flame, g = dice(q.seed), T = D.K.top, age = .02 + .24 * out(t / .2) + .74 * z; behind(q.E, 330, Math.max(0, 1 - t / .35)); light(q.ex, q.ey, 90, 460, 2.6 * Math.max(0, 1 - t / .4)); ring(q, t, 200, .4);
        blood(q, t, { n: 26, a: Math.PI, spread: 2.6, size: 1.35, far: 1.25, big: 0 }); const back = { u: q.w.u.map(v => -v), v: q.w.v };
        if (z < 1) { /* the gush: a torn wave toward him */
          for (const [a, l, h, w, d, s] of [[.1, Math.max(90, Math.min(230, q.far - 6)), 34, 150, 0, 1]]) if (t > d) { const path = bow(-20, l, h), b = turned(back, a), s1 = Math.min(1, pop(t - d, .035)); F.bend(spot(q.E, b, -10, -8), path, .6 * z, s1, w * 1.25, q.seed + s, z, { ghost: 1, alpha: .6 * (1 - z), b }); F.bend(q.E, path, .6 * z, s1, w, q.seed + s + 1, z, { heat: 1, b }); } }
        /* the heart */
        const m = clamp((t - .05) / .24, 0, 1), k = out(m, 3), [ux, uy] = D.env.POS && !u.dead ? D.env.POS(u) : [q.x, q.y], beside = 62 * (1 - Math.min(1, Math.abs(q.dx) * 1.3)), /* seen from behind or from the front he holds it out to his side */ H = [mix(q.ex, ux + q.dx * 58 - beside, k), mix(q.ey, uy + q.dy * 58 * (1 - beside / 70) - 14, k), Z + 44 * k + 66 * Math.sin(m * Math.PI)], end = leave(t, .92, 1.06), beat = Math.max(0, Math.sin((t - .42) * 16)) * (t > .42 && t < .8 ? 1 : 0), s = 48 * Math.min(1, t / .05) * (1 + .22 * beat) * (1 - .55 * end);
        if (t < 1.06) { behind(H, 90 + 40 * beat, .55 * (1 - end)); const E = q.E, dx = E[0] - H[0], dy = (E[1] - H[1]) * UP[1] + (E[2] - H[2]) * UP[2], w = leave(t, .26, .6); if (w < 1) for (const [o, f1, c] of [[0, 15, 'DEEP'], [7, 7, 'LIT'], [-13, 6, 'GHOST']]) T.strip(o ? 4 : 3, H, CARD, line(f => [dx * f * (1 - w), dy * f * (1 - w) - 34 * Math.sin(Math.PI * f) * k + o], f => f1 * (1 - w) * (1 - .75 * Math.sin(Math.PI * f))), D.C[c]); heart(H, s, .12 + .08 * beat, t); }
        if (t > .94) { const c = t - .94; for (let i = 0; i < 9; i++) { const a = g(0, TAU), k2 = c / g(.22, .42), go = 20 + 120 * out(k2); if (k2 < 1) T.strip(6, H, CARD, kite(Math.cos(a) * go, Math.sin(a) * go * .8 - 60 * c, a, g(20, 38) * (1 - .5 * k2), g(5, 9) * (1 - k2 * k2), .7), D.C[['DEEP', 'LIT', 'GHOST'][i % 3]]); } } }, { color: 'ike blood' }); }
  },

  body(u, x, y, dt, m) {
    /* the dust of every dash: a big kick where he pushes off, small ones behind his feet, one where he stops */
    const d = u.dash, kick = (dx, dy, s) => play(cast({ x: x + dx * 12, y: y + dy * 12, dx, dy }), .5, (q, t) => dust(q, t, s), { color: 'ike dust' });
    if (d) { if (!m.on) { m.on = true; m.at = [x, y]; kick(-d.dx, -d.dy, 1.6); } m.way = [d.dx, d.dy]; if (Math.hypot(x - m.at[0], y - m.at[1]) > 84) { m.at = [x, y]; kick(-d.dx, -d.dy, .85); } } else if (m.on) { m.on = false; kick(m.way[0], m.way[1], .75); }
    /* charging: slivers are drawn into the blade, and it flashes as the stab gets worth two hits, then three */
    if (!(u.ikQ > 0)) { m.step = 0; return; }
    const K = u.def.kit, f = clamp(u.ikQ / K.qMax, 0, 1), n = f >= 1 ? 2 : f >= .5 ? 1 : 0, C = hand(u, x, y), g = dice(3 + u.id), b = D.along(u.fx, u.fy); use('ike rose');
    if (n > m.step) play({ x, y }, .34, (q, t) => glint(hand(u, q.x, q.y), .5, n > 1 ? 74 : 50, t, .34), { color: 'ike rose', follow: u }); m.step = n;
    behind(C, 46 + 40 * f, .3 + .4 * f); flat(D.K.top, C, b, kite(-8, 0, 0, 34 + 46 * f, 4 + 4.5 * f, .25), { lead: .1, heat: .4 + .7 * f });
    for (let i = 0; i < 5; i++) { const k = (D.env.NOW * (1.5 + f) + i / 5) % 1, a = g(0, TAU) + Math.floor(D.env.NOW * (1.5 + f) + i / 5) * 2.4, r = mix(86, 14, k ** 1.6); D.K.top.strip(3, C, CARD, kite(Math.cos(a) * r, Math.sin(a) * r, a, (14 + 34 * k) * (1 - k * k), 4.6 * Math.sin(Math.PI * k), .3), i % 2 ? D.C.LIT : D.C.DEEP); } },

  /* on whoever wears his marks */
  on(t, x, y, dt, m) { if (t.kind !== 'champ') return; const n = t.ike ? t.ike.n : 0, f = t.ikW ? t.ikW.f : 0; if (!n && !(f > 0) && !m.busy) return;
    m.cuts ||= [{}, {}, {}]; const now = D.env.NOW, ready = n >= 3, a0 = facing(m, t, dt), C = [x, y, 5], L = D.K.low, to = (v, w, r) => v + clamp(w - v, -dt * r, dt * r); m.busy = false; const lie = a => ({ u: [Math.cos(a), Math.sin(a), 0], v: [-Math.sin(a), Math.cos(a), 0] }), beat = .5 + .5 * Math.sin(now * 7);
    m.hot = to(m.hot || 0, ready ? 1 : 0, 9);
    /* one tick on the street for every hit. The third shuts the ring and all of them turn red */
    for (let i = 0; i < 3; i++) { const c = m.cuts[i]; if (i < n) { if (!c.on) { c.on = true; c.age = 0; } c.see = 1; c.age += dt; } else { c.on = false; c.see = to(c.see || 0, 0, 5); } if (!(c.see > 0)) continue; m.busy = true; const p = pop(c.age, .035), b = lie(a0 + POINTS[i]), hot = m.hot * (ready || !n ? 1 : 0), big = 1 + .06 * hot * beat;
      use(ready || (!n && m.red) ? 'ike red' : 'ike steel'); drawn(C, b, S.tick, { at: (x, y) => [mix(50, x * big, p), y * p * big], B: L, L: 4, alpha: c.see, ghost: [8, -8], swell: 2 }); if (hot) L.round(1, spot(C, b, 92, 0), GROUND, 78, D.C.DEEP, (.4 + .25 * beat) * c.see, D.GLOW, .1); }
    if (n) m.red = ready;
    /* the curve behind their back: as wide as the side the backstab works from. It fills from its middle, and is hot when it is ready */
    if (f > 0) m.f = f >= 1 ? 1 : f; m.back = to(m.back || 0, f > 0 ? 1 : 0, 6); if (m.back > 0) { m.busy = true; const full = m.f >= 1, by = t.ikW && t.ikW.by, half = ((by && by.def && by.def.kit.wCone) || 120) / 2 * D.RAD, b = lie(a0 + Math.PI), s = m.back; if (full && !m.was) m.flash = 1; m.was = full && f > 0; m.flash = Math.max(0, (m.flash || 0) - dt * 4); use(full ? 'ike red' : 'ike steel'); const R = 104, w = full ? 15 + 2.5 * beat + 14 * m.flash : 6 + 7 * m.f, h = half * (full ? 1 : .25 + .75 * m.f);
      L.strip(1, C, b, arc(0, 0, R, -half, half, 5, .5, 26), D.C.GHOST, .5 * s); L.strip(3, C, b, arc(0, 0, R + 12, -h * .9, h * .96, w * .8, .5, 26), D.C.GHOST, .5 * s); L.strip(4, C, b, arc(0, 0, R, -h, h, w, .5, 26), D.C.DEEP, s); L.strip(5, C, b, arc(0, 0, R + 1, -h * .86, h * .86, w * .68, .5, 26), D.C.LIT, s); if (full || m.f > .6) L.strip(6, C, b, arc(0, 0, R + 2, -h * .62, h * .62, w * .4, .5, 26), D.C.CORE, s); if (full) L.round(0, spot(C, b, R * .8, 0), GROUND, 130, D.C.DEEP, (.45 + .2 * beat + .5 * m.flash) * s, D.GLOW, .1); } }
}; };
