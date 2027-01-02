/* Bakes the drawn effects into sheets the game can show: node people/Cameron/drawn/bake.js [dust dash shot lightning strike splash orb angle beam fire crater ignite port rflare rbolt rhit rring rspikes rgo rcome]
   Each effect is a file here, name(d, { f, big, far }), written with the tools in fld.js. f is the way of the push on the screen (an angle), d the drawing, 25 a second.
   Out come public/assets/fx/drawn-<name>-<small|big>-<way>.png, one with -glow if a layer glows, and public/fx/drawn-sheets.js, that says what is where.
   use: exactly these files, in this order, for what belongs to one champion. Only small or only big is fine too
   gen: made by its generator, with the kit of the particle studio (kit.js) in place of fld.js. ways: only these, for what looks the same whichever way it is cast, or what the game turns by itself (turn in drawn.js). 0 drawings: there is no such size. loop: the drawings that go round while it stays, first and last. show: [12, 2] means that from drawing 12 on each one is shown twice as long, for something heavy
   ways: 0 down, 1 down and right, 2 right, 3 up and right, 4 up. The left ones are the right ones, mirrored.
   in: the files it is drawn by, when they have another name. Without small or big, only the other one is made
   A layer can have see, 0 to 1: how much of it shows. For marks on the street, which keep their shape and get fainter (crater), and for clear liquid (drunk). soft: how many units its edge takes to fade. air: 1 only its glow shows, for a soft light round somebody.
   tight: 1 every drawing is cut to its own edges and they are packed close together. For many drawings of something that moves through the picture: the same pixels in half the memory or less
   fps: drawings a second when 25 are too few, for what flies fast. The drawing gets d in sixtieths then and works out the rest itself. cuts: in how many upright strips the game cuts it, so it can bend */
const fs = require('fs'), path = require('path'), { chromium } = require('playwright');
const here = f => path.join(__dirname, f), out = path.join(__dirname, '..', '..', '..', 'public'), sheets = path.join(out, 'fx', 'drawn-sheets.js');
/* far: how far away the target stands on the test page. px: dots for each unit. flat: how much shorter a way up looks from the camera */
const GORO = ['studio/angle', 'strike', 'fire', 'sand', 'studio/cres', 'studio/sweep', 'goro'];
const GUNS = ['kit', 'studio/muzzle', 'studio/star', 'studio/comet', 'studio/pierce', 'studio/sparkhit', 'crowshots'];
const FX = {
  crater: { small: 17, big: 26, far: 420 },
  strike: { small: 9, big: 17, far: 0, gen: 1, ways: [2] },
  sand: { small: 14, big: 20, far: 420, gen: 1 },
  dust: { small: 12, big: 24, far: 420, near: ['kit', 'studio/dust', 'studio/near'] },
  dash: { small: 9, big: 12, far: 0, in: 'dust' },
  shot: { small: 9, big: 25, far: 500 },
  lightning: { small: 9, big: 18, far: 420 }, smoke: { small: 17, big: 30, far: 420 },
  angle: { small: 10, big: 14, far: 0 },
  splash: { small: 13, big: 26, far: 420 },
  snsplit: { small: 13, far: 1, in: 'snorkel' }, snsplit2: { small: 13, far: 1, in: 'snorkel' }, sncrash: { big: 17, far: 1, in: 'snorkel' }, snburst: { big: 20, far: 1, in: 'snorkel' }, // Snorkel's hits, one size each
  /* her guns going off, the ball of her E, how it breaks, and what stays round somebody: small in front of them, big behind. The game turns them */
  snmuz: { small: 7, far: 1, in: 'snorkel', ways: [2] }, snblast: { big: 9, far: 1, in: 'snorkel', ways: [2] }, snball: { small: 21, far: 0, in: 'snorkel', ways: [2], loop: { small: [4, 15] } }, snrip: { small: 11, far: 1, in: 'snorkel', ways: [2] }, snbind: { small: 25, big: 25, far: 0, in: 'snorkel', ways: [2], loop: { small: [5, 16], big: [5, 16] } }, snring: { small: 7, far: 0, in: 'snorkel', ways: [2] },
  /* her big netted attack and the last shot of her R in flight, the rings of her whistle (flat on the street), what leaves her mouth, and what washes over whoever it slows */
  snneedle: { big: 7, far: 1, in: 'snorkel', ways: [2], loop: { big: [1, 4] } }, snbore: { big: 15, far: 1, in: 'snorkel', ways: [2], loop: { big: [3, 8] } }, snwave: { big: 13, far: 0, px: .7, in: 'snorkel', ways: [2] }, snstar: { small: 10, far: 0, in: 'snorkel', ways: [2] }, snhush: { small: 24, far: 0, in: 'snorkel', ways: [2], loop: { small: [4, 11] } }, sndouse: { small: 14, far: 0, in: 'snorkel', ways: [2] }, snwash: { big: 10, far: 0, px: 1.1, in: 'snorkel', ways: [2] }, snwake: { small: 9, big: 9, far: 0, in: 'snorkel', ways: [2] },
  /* the W of her second kit, a water balloon: in flight, where it bursts (small in front of people, big behind), its puddle and somebody slipping in it, both flat on the street */
  snballoon: { small: 15, far: 0, in: ['snorkel', 'balloon'], ways: [2], loop: { small: [3, 14] } }, snpop: { small: 17, big: 17, far: 0, px: 1.1, in: ['snorkel', 'balloon'], ways: [2] }, snslick: { small: 25, far: 0, px: .9, in: ['snorkel', 'balloon'], ways: [2] }, snslip: { small: 10, far: 0, in: ['snorkel', 'balloon'], ways: [2] },
  orb: { small: 50, big: 86, far: 0, gen: 1, ways: [2], loop: { small: [9, 38], big: [19, 68] } },
  beam: { small: 10, big: 46, far: 500, gen: 1, px: 1, loop: { big: [21, 34] } },
  fire: { small: 13, big: 22, far: 0, gen: 1 },
  ...Object.fromEntries(Object.entries({ rflare: [7], rbolt: [5, 5], rhit: [8], rring: [28, 0, .75, 60], rspikes: [19, 0, 1.2, 60], rgo: [13, 0, 1], rcome: [13, 0, 1] }).map(([k, [small, big = 0, px = 1.2, fps]]) => [k, { small, big, px, ...(fps ? { fps, tight: 1 } : {}), far: 0, gen: 1, ways: [2], in: ['roamer', 'fire'] }])),
  /* his Q. Half ways too: it is long and narrow, so it has to point exactly where it is thrown */
  rcats: { small: 58, fps: 60, tight: 1, px: .8, far: 0, ways: [0, .5, 1, 1.5, 2, 2.5, 3, 3.5, 4], use: ['kit', 'cat-model', 'cat3d', 'studio/cats3', 'roamcats'] },
  rcat: { small: 624, tight: 1, px: 1, far: 0, ways: [2], use: ['kit', 'cat-model', 'cat3d', 'studio/cats3', 'roamcats'] }, // the cat of his E
  clobslam: { big: 26, far: 0, ways: [2], use: ['kit', 'crater', 'clobber'] },
  clobhit: { small: 6, big: 7, far: 0, use: ['kit', 'studio/shot', 'crater', 'clobber'] },
  clobup: { small: 15, big: 15, far: 0, use: ['kit', 'fire', 'crater', 'clobber'] },
  clobstep: { small: 12, far: 0, ways: [2], use: ['kit', 'clobstep'] }, // his W, the game turns it
  ...Object.fromEntries(Object.entries({ rflare: [7], rbolt: [5, 5], rhit: [8] }).map(([k, [small, big = 0]]) => [k, { small, big, far: 0, gen: 1, ways: [2], in: ['roamer', 'fire'] }])),
  goroclaw: { small: 6, big: 6, far: 0, gen: 1, in: GORO }, gorosting: { small: 12, far: 0, gen: 1, in: GORO }, gorofall: { big: 13, far: 0, gen: 1, ways: [2], in: GORO }, goroskid: { small: 12, far: 0, gen: 1, in: GORO },
  goroscream: { small: 15, far: 0, gen: 1, px: 1.8, ways: [2], in: GORO }, gorofury: { small: 12, big: 15, far: 0, gen: 1, ways: [2], in: GORO }, gorowarna: { small: 9, big: 9, far: 0, gen: 1, ways: [2], in: GORO }, gorowarnb: { small: 9, big: 9, far: 0, gen: 1, ways: [2], in: GORO }, gorowarnc: { small: 9, big: 9, far: 0, gen: 1, ways: [2], in: GORO },
  /* Ike's: small is the cut on somebody he passes, big the one along his dash */
  ikecut: { small: 10, big: 16, far: 300, in: 'ike' }, ikesmoke: { small: 17, far: 0, in: ['dust', 'ike'], ways: [2] },
  /* Ike's Q, R and backstab mark, made with the studio's generators. The game turns the two dashes and the crescent by itself */
  ...Object.fromEntries(Object.entries({ ikelunge: [9, 0, [2]], ikepierce: [12, 0], ikerush: [10, 0, [2]], ikegore: [16, 18], ikeback: [51, 0, [2], [4, 43]] }).map(([k, [small, big, ways, loop]]) => [k, { small, big, far: 0, ...(ways ? { ways } : {}), ...(loop ? { loop: { small: loop } } : {}), use: ['kit', 'studio/angle', 'studio/pierce', 'studio/comet', 'studio/spurt', 'ikeblade'] }])),
  ikeheart: { small: 40, px: 1.6, far: 0, ways: [2], use: ['kit', 'studio/spurt', 'ikeheart'] },
  /* Drunk's. Round a body: small is what lies in front of it, big what lies behind */
  ...Object.fromEntries(Object.entries({ drunkorb: [54, 0, [5, 40], 1], drunkheal: [16], drunksplash: [20], drunkgulp: [26], drunkbuff: [84, 84, [8, 65], 1], drunkring: [18], drunkpool: [49, 0, [7, 38], 1], drunkrope: [31, 0, [4, 23]], drunkbind: [50, 50, [6, 35], 1], drunktip: [52, 52, [6, 37], 1], drunkflick: [10, 0, [0, 7]], drunkdrop: [13], drunkthump: [14] }).map(([k, [small, big = 0, loop, px = 1.2]]) => [k, { small, big, px, far: 0, ways: [2], ...(loop ? { loop: { small: loop, big: loop } } : {}), use: ['kit', 'studio/wisps', ...['horb', 'sheet', 'hsplash', 'hpool', 'hring', 'regen'].map(f => 'studio/' + f), 'liquid', 'drunk'] }])),
  /* her toss flies for a quarter of a second, so it has 60 drawings a second. cuts: the game can bend it, see drawn.js */
  drunktoss: { small: 41, fps: 60, cuts: 12, px: 1.2, far: 0, ways: [2], use: ['kit', 'studio/wisps', 'liquid', 'drunk'] },
  drunkskid: { small: 31, px: 1.2, far: 0, ways: [2], use: ['kit', 'studio/wisps', 'liquid', 'drunk', 'skid'] },
  drunkkick: { small: 25, px: 1.2, far: 0, ways: [2], use: ['kit', 'studio/wisps', 'liquid', 'drunk', 'kick'] },
  /* the poison of her R (venom.js) */
  ...Object.fromEntries(Object.entries({ drunkcling: [94, 94, [14, 77]], drunkpuddle: [94, 0, [14, 77]], drunkblot: [24] }).map(([k, [small, big = 0, loop]]) => [k, { small, big, px: 1.2, far: 0, ways: [2], ...(loop ? { loop: { small: loop, big: loop } } : {}), use: ['kit', 'studio/wisps', 'liquid', 'venom'] }])),
  drunkflood: { small: 25, big: 25, px: .8, far: 0, ways: [2], show: [12, 2], use: ['kit', 'studio/wisps', 'liquid', 'flood'] },
  /* Smokey's in style 2. The rings and what burns on a body: small is what lies in front of people, big what lies behind. smoil and smspin lie on the street and are turned to where he faces */
  ...Object.fromEntries(Object.entries({ smburst: [21], smlit: [0, 19, , 1.1, [2]], smring: [29, 29, [5, 20], 1.1, [2], 16], smpool: [29, 29, [5, 20], 1.1, [2], 16], smwide: [29, 29, [5, 20], .8, [2], 16], smlow: [23, 23, [3, 16], 1.2, [2], 16], smsplash: [0, 11, , 1.2, [2]], smkick: [9], smrun: [12], smoil: [0, 18, , .7, [2]], smspin: [0, 34, , .7, [2]], smburn: [27, 27, [4, 19], 1.3, [2], 16], smblaze: [27, 27, [4, 19], 1.3, [2], 16], smspark: [12, 0, , 1.4], smash: [6, 0, [0, 5], 1.4, [2]], smcig: [6, 0, [0, 5], 1.4, [2]], smflick: [8, 0, , 1.4, [2]] })
    .map(([k, [small, big = 0, loop, px = 1.2, ways, fps]]) => [k, { small, big, px, far: 0, ...(ways ? { ways } : {}), ...(fps ? { fps } : {}), ...(loop ? { loop: { small: loop, big: loop } } : {}), use: ['kit', 'smokey'] }])),
  /* Jerry's R, the twister (jerryr.js). big is its far half with the column, small the near half. jrfoot and jrburn lie on the street */
  ...Object.fromEntries(Object.entries({ jroil: [33, 33, [8, 23]], jrfire: [33, 33, [8, 23]], jrfoot: [28, 0, [5, 20]], jrburn: [28, 0, [5, 20]] }).map(([k, [small, big, loop]]) => [k, { small, big, px: 1, fps: 20, far: 0, ways: [2], loop: { small: loop, big: loop }, use: ['kit', 'smokey', 'jerryr'] }])),
  /* Jerry's W in his second kit, the geyser (jerryw.js) */
  ...Object.fromEntries(Object.entries({ jwcrack: [14, 0, .95], jwspit: [12, 0, 1.5], jwlump: [7, 0, 1.2], jwpillar: [21, 22, 1], jwhole: [24, 0, .95, [3, 2]] }).map(([k, [small, big, px, show]]) => [k, { small, big, px, far: 0, ways: [2], ...(show ? { show } : {}), use: ['kit', 'smokey', 'jerryw'] }])),
  /* Jerry's E in his second kit, the slide (jerrye.js). Only the wave has ways, all others lie flat or look the same from everywhere */
  ...Object.fromEntries(Object.entries({ jebase: [18, .8], jefilm: [12, 1], jefire: [15, 1], jeflare: [7, 1], jekick: [5, .9], jewave: [9, .9, [0, 1, 2, 3, 4]], jesmoke: [16, 1.2] }).map(([k, [small, px, ways = [2]]]) => [k, { small, px, far: 0, ways, use: ['kit', 'smokey', 'jerrye'] }])),
  /* Boulder's dust: a heap his rock leaves behind (big: a wider one), dust thrown one way, dust all round (reach 100, the game makes it larger) */
  bolheap: { small: 16, big: 16, far: 0, ways: [2], use: ['kit', 'boulder'] }, bolburst: { small: 15, far: 0, use: ['kit', 'boulder'] }, bolball: { small: 16, big: 22, far: 0, px: 1.8, ways: [2], use: ['kit', 'boulder'] },
  /* Tarot's (tarot.js). Round a body or a circle: small is what lies in front, big what lies behind */
  ...Object.fromEntries(Object.entries({ tarslabs: [14], tarslabm: [14], tarslabl: [14], tarstar: [12], tarmoon: [18], tarsun: [20], tarwrap: [24, 24], tarline: [10, 0, [0, 9]], tarsnap: [15], tartie: [18, 18], tarsign: [18, 14], tarcircle: [0, 31, [9, 20], .95], tarflame: [24, 24, [4, 15]], tarchase: [22, 22, [4, 15]], tarup: [17], tardown: [19, 0, , 1], tarhit: [7] }).map(([k, [small, big = 0, loop, px = 1.2]]) => [k, { small, big, px, far: 0, ways: [2], ...(loop ? { loop: { small: loop, big: loop } } : {}), use: ['kit', 'tarot'] }])),
  /* Crow's shots (crowshots.js): three flashes that take turns, the bullet, what it leaves in the air, three hits. crowy...: her own gun, crowp...: the quick shots of her Q, crow...: the gun made of light. Smoke and shells are still in crow.js */
  ...Object.fromEntries(['p', ''].flatMap(c => Object.entries({ fla: [c ? 9 : 11], flb: [c ? 9 : 11], flc: [c ? 7 : 11], bolt: [6, [0, 5]], trail: [c ? 8 : 11], hita: [c ? 10 : 11], hitb: [8], hitc: [8] }).map(([k, [small, loop]]) => [`crow${c}${k}`, { small, px: 1.3, far: 0, ways: [2], ...(loop ? { loop: { small: loop } } : {}), use: GUNS }]))),
  /* her basic attack, yellow and blue */
  ...Object.fromEntries(['y', 'b'].flatMap(c => Object.entries({ fl: [5], bolt: [4, [0, 3]], trail: [6], hit: [6] }).map(([k, [small, loop]]) => [`crow${c}${k}`, { small, px: 1.3, far: 0, ways: [2], ...(loop ? { loop: { small: loop } } : {}), use: GUNS }]))),
  /* the gun made of light comes and goes */
  crowsform: { small: 12, px: 1.4, far: 0, ways: [2], use: GUNS }, crowsgone: { small: 9, px: 1.4, far: 0, ways: [2], use: GUNS },
  ...Object.fromEntries(Object.entries({ crowsmoke: 17, crowwisp: 14 }).map(([k, small]) => [k, { small, px: 1.4, far: 0, ways: [2], use: ['kit', 'crow'] }])),
  /* her gun burns while Q is on (crowgun.js): flames on the barrel, big: a smaller clump further back, and one puff of its smoke, two kinds */
  crowpfire: { small: 22, big: 22, px: 2, far: 0, ways: [2], fps: 20, loop: { small: [3, 16], big: [3, 16] }, use: ['kit', 'smokey', 'crowgun'] }, crowpfume: { small: 22, big: 22, px: 1.3, far: 0, ways: [2], fps: 20, use: ['kit', 'smokey', 'crowgun'] },
  crowsfire: { small: 22, big: 22, px: 2, far: 0, ways: [2], fps: 20, loop: { small: [3, 16], big: [3, 16] }, use: ['kit', 'smokey', 'crowgun'] }, crowsfume: { small: 22, big: 22, px: 1.3, far: 0, ways: [2], fps: 20, use: ['kit', 'smokey', 'crowgun'] },
  /* her W, the flashbang (crowflash.js) */
  ...Object.fromEntries(Object.entries({ crowwball: [4, 0, [0, 3], 1.4], crowwbang: [16], crowwring: [8], crowwburn: [8], crowwdust: [14] }).map(([k, [small, big = 0, loop, px = 1.2]]) => [k, { small, big, px, far: 0, ways: [2], ...(loop ? { loop: { small: loop } } : {}), use: ['kit', 'studio/cres', 'studio/dust', 'crowflash'] }])),
  /* Jerry's new Q (jerryq.js) */
  ...Object.fromEntries(Object.entries({ jqoil: [12, [0, 11]], jqrest: [20, [0, 19]], jqhit: [10], jqlit: [10], jqfire: [8, [0, 7]], jqboom: [13] }).map(([k, [small, loop]]) => [k, { small, px: 1.2, far: 0, ways: [2], ...(loop ? { loop: { small: loop } } : {}), use: ['kit', 'smokey', 'jerryq'] }])),
  /* her R, the last bullet (crowlast.js) */
  ...Object.fromEntries(Object.entries({ crowcurl: [12], crowsnap: [7], crowring: [12], crowhold: [8, [0, 7]], crowboom: [9], crowslug: [4, [0, 3]], crowlane: [11], crowhoop: [8], crowpierce: [11], crowfell: [16], crowarc: [11], crowlive: [11], crowclose: [11], crowband: [8, [0, 7]] }).map(([k, [small, loop]]) => [k, { small, px: 1.2, far: 0, ways: [2], ...(loop ? { loop: { small: loop } } : {}), use: ['kit', 'crow', 'crowlast'] }])),
  /* her Q (crowq.js) and the dust of her roll (crowroll.js) */
  ...Object.fromEntries(Object.entries({ crowqbolt: [4, [0, 3]], crowqhit: [12], crowqarc: [9], crowqring: [7] }).map(([k, [small, loop]]) => [k, { small, px: 1.3, far: 0, ways: [2], ...(loop ? { loop: { small: loop } } : {}), use: ['kit', 'crow', 'crowq'] }])),
  ...Object.fromEntries(Object.entries({ crowpush: 15, crowskid: 14, crowwhirl: 8 }).map(([k, small]) => [k, { small, px: 1.2, far: 0, ways: [2], use: ['kit', 'dust', 'crow', 'crowroll'] }])),
  /* where an ability hits, on the street (marks.js). drunkwash is hers, so it gets the color of her liquor */
  markcats: { small: 65, fps: 60, tight: 1, px: .9, far: 0, ways: [2], use: ['kit', 'marks'] }, drunkwash: { small: 26, px: 1.1, far: 0, ways: [2], use: ['kit', 'marks'] }, markupper: { small: 27, big: 27, px: 1.1, far: 0, ways: [2], use: ['kit', 'marks'] }, markhay: { small: 27, px: 1.2, far: 0, ways: [2], use: ['kit', 'marks'] }, markstab: { small: 21, px: 1.6, far: 0, ways: [2], use: ['kit', 'marks'] },
  port: { small: 33, far: 0, gen: 1, px: 1, ways: [2], loop: { small: [8, 21] }, in: ['beam', 'spells'] }
}, PX = 1.2, FLAT = .829;
const pick = process.argv.slice(2).filter(n => FX[n]), names = pick.length ? pick : Object.keys(FX).filter(n => FX[n].use || fs.existsSync(here([].concat(FX[n].in || n)[0] + '.js')));
/* in the page: finds the edges on a rough grid and only works those out finely */
function sheet(name, big, n, way, px, flat, far, tight) {
  const a = (way - 2) * Math.PI / 4, X = Math.cos(a), Y = Math.sin(a) * flat, f = Math.atan2(Y, X), H = 620, S = 1240, cell = 8, N = Math.ceil(S * px / cell), fn = (0, eval)(name), F = [];
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, glows = false; const own = []; // the edges of each drawing
  for (let d = 0; d < n; d++) { const c = document.createElement('canvas'), g = document.createElement('canvas'); c.width = c.height = g.width = g.height = N * cell; const o4 = own[d] = [1e9, -1e9, 1e9, -1e9], L = fn(d, { f, big: big ? 1 : 0, far: far * Math.hypot(X, Y), way }), q = c.getContext('2d'), I = q.createImageData(N * cell, N * cell), D = I.data, G = new ImageData(N * cell, N * cell);
    for (const l of L) { const v = parseInt(l.col.slice(1), 16), r = v >> 16, gg = v >> 8 & 255, b = v & 255, u = typeof l.glow === 'string' ? parseInt(l.glow.slice(1), 16) : v; if (l.glow) glows = true;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const m = l.f(((i + .5) * cell) / px - H, H - ((j + .5) * cell) / px); if (m > cell * 1.5 / px + 7 + (l.soft || 0) / 2) continue;
        for (let y = j * cell; y < j * cell + cell; y++) for (let x = i * cell; x < i * cell + cell; x++) { const e = Math.max(0, Math.min(1, .5 - l.f((x + .5) / px - H, H - (y + .5) / px) / (1 / px + (l.soft || 0)))) * (l.see ?? 1); if (e <= 0) continue; const k = (y * N * cell + x) * 4, A = D[k + 3] / 255, B = e + A * (1 - e); if (!l.air) { for (const [o, w] of [[0, r], [1, gg], [2, b]]) D[k + o] = (w * e + D[k + o] * A * (1 - e)) / B; D[k + 3] = B * 255; } if (l.glow) { G.data[k] = u >> 16; G.data[k + 1] = u >> 8 & 255; G.data[k + 2] = u & 255; G.data[k + 3] = Math.max(G.data[k + 3], e * 255); } if (x < o4[0]) o4[0] = x; if (x > o4[1]) o4[1] = x; if (y < o4[2]) o4[2] = y; if (y > o4[3]) o4[3] = y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } } }
    q.putImageData(I, 0, 0); g.getContext('2d').putImageData(G, 0, 0); F.push([c, g]); }
  x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 += 4; y1 += 4; const w = x1 - x0, h = y1 - y0, cols = Math.max(1, Math.min(n, Math.round(Math.sqrt(n * h / w)))), rows = Math.ceil(n / cols), C = document.createElement('canvas'), cells = [];
  /* tight: in rows, the tall ones together. cells: for each drawing its left and top edge in units, then where it lies on the sheet and how large it is, in dots */
  if (tight) { const P = own.map(([a, b, c, e], i) => b < a ? [i, 0, 0, 0, 0] : [i, Math.max(0, a - 3), Math.max(0, c - 3), b - a + 7, e - c + 7]), W = Math.max(...P.map(p => p[3]), Math.ceil(Math.sqrt(P.reduce((s, p) => s + p[3] * p[4], 0) * 1.06))); let X = 0, Y = 0, tall = 0; P.slice().sort((a, b) => b[4] - a[4]).forEach(([i, a, c, ww, hh]) => { if (X + ww > W) { X = 0; Y += tall; tall = 0; } cells[i] = [Math.round((a / px - H) * 10) / 10, Math.round((H - c / px) * 10) / 10, X, Y, ww, hh]; X += ww; tall = Math.max(tall, hh); }); C.width = W; C.height = Y + tall; const q = C.getContext('2d'); P.forEach(([i, a, c, ww, hh]) => ww && q.drawImage(F[i][0], a, c, ww, hh, cells[i][2], cells[i][3], ww, hh)); }
  else { C.width = w * cols; C.height = h * rows; const q = C.getContext('2d'); F.forEach(([c], i) => q.drawImage(c, x0, y0, w, h, i % cols * w, Math.floor(i / cols) * h, w, h)); }
  const R = { ...(tight ? { tight: { px, of: [C.width, C.height], cells } } : {}), at: [cols, rows, x0 / px - H, x1 / px - H, H - y1 / px, H - y0 / px].map(v => Math.round(v * 10) / 10), n, png: C.toDataURL('image/png') };
  if (glows) { const m = 90 * px, z = .2, W = Math.ceil((w + 2 * m) * z), T = Math.ceil((h + 2 * m) * z), E = document.createElement('canvas'); E.width = W * cols; E.height = T * rows; const e = E.getContext('2d'); F.forEach(([, g], i) => { const t = document.createElement('canvas'); t.width = W; t.height = T; const o = t.getContext('2d'); for (const [b, k] of [[5, 1], [14, .8]]) { o.filter = `blur(${b * px * z * 2.4}px)`; o.globalAlpha = k; o.globalCompositeOperation = 'lighter'; o.drawImage(g, x0, y0, w, h, m * z, m * z, w * z, h * z); } e.drawImage(t, i % cols * W, Math.floor(i / cols) * T); }); R.glow = E.toDataURL('image/png'); R.wide = 90; }
  return R; }
(async () => {
  const made = [], jobs = names.flatMap(k => ['small', 'big'].filter(s => FX[k][s]).flatMap(s => (FX[k].ways || [0, 1, 2, 3, 4]).map(w => [k, s, w]))), old = fs.existsSync(sheets) ? JSON.parse(fs.readFileSync(sheets, 'utf8').replace(/^[^{]*/, '').replace(/;\s*$/, '')) : {}, b = await chromium.launch();
  const work = async () => { const pages = {}, open = async (gen, files) => { const p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); for (const f of files || new Set([gen ? 'kit' : 'fld', ...names.filter(n => !FX[n].use && !!FX[n].gen === gen).flatMap(n => FX[n].in || n)])) await p.addScriptTag({ path: here(f + '.js') }); return p; }; for (let j; (j = jobs.shift());) { const [k, s, w] = j, near = w < 2 && FX[k].near /* other files for the ways toward the camera */, p = FX[k].use || near ? pages[k] ||= await open(true, near || FX[k].use) : pages[!!FX[k].gen] ||= await open(!!FX[k].gen), r = await p.evaluate(`(${sheet})(${JSON.stringify(k)}, ${s === 'big'}, ${FX[k][s]}, ${w}, ${FX[k].px || PX}, ${FLAT}, ${FX[k].far}, ${FX[k].tight || 0})`), name = `drawn-${k}-${s}-${w}`, save = (n, u) => fs.writeFileSync(path.join(out, 'assets', 'fx', n + '.png'), Buffer.from(u.split(',')[1], 'base64')) || made.push(path.join(out, 'assets', 'fx', n + '.png')); save(name, r.png); if (r.glow) save(name + '-glow', r.glow); old[`${k}-${s}-${w}`] = { at: r.at, n: r.n, ...(r.tight ? { tight: r.tight } : {}), ...(r.glow ? { glow: r.wide } : {}), ...(FX[k].fps ? { fps: FX[k].fps } : {}), ...(FX[k].cuts ? { cuts: FX[k].cuts } : {}), ...(FX[k].loop ? { loop: FX[k].loop[s] } : {}), ...(FX[k].show ? { show: FX[k].show } : {}) }; console.log(name, r.at.join(' '), Math.round(r.png.length * .75 / 1024) + ' KB'); } };
  await Promise.all(Array.from({ length: 4 }, work)); await b.close();
  require('child_process').execFileSync('python3', [here('small.py'), ...made]);
  fs.writeFileSync(sheets, `/* made by people/Cameron/drawn/bake.js, do not edit. at: columns, rows, left, right, bottom, top in units */\nwindow.DRAWN = {\n${Object.entries(old).sort(([a], [b]) => a < b ? -1 : 1).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n};\n`);
})();
