/* Sounds without a recording yet are built here from noise, strings and metal, baked once, then replayed. As soon as
   one has a recording (REC), delete its recipe */
const Snd = (() => {
  const SR = 44100;
  const rnd = (a, b) => a + Math.random() * (b - a);
  let ac = null,
    bus = null,
    wet = null,
    room = null, // everything from the match goes through here, so it can get muffled
    dull = 0,
    ear = {x:0,y:0};
  /* how loud each kind of sound is, 0 to 100. Every kind has a slider in Settings (SOUNDS in game.js), `all` is on top of
     every kind and of the music (music.js). A sound that is not in KIND is a champion's: their abilities, attacks and spells */
  const vols = { all: 100, champs: 50, world: 50, coins: 50, pings: 50, menus: 50 };
  const KIND = {};
  for (const [kind, names] of Object.entries({
    world: 'pew tick tower fire thump growl roar fall ventin ventout',
    coins: 'coin toss loot miss',
    pings: 'pinghere pingdanger pingway pinghelp pingmiss',
    menus: 'no lock buy level recall home back dead crash win die warn buffember buffflow'
  })) for (const n of names.split(' ')) KIND[n] = kind;
  const loud = n => ((vols.all * vols[KIND[n] || 'champs']) / 1e4) ** 1.5 * 2;
  const BK = {};
  const heard = {};

  const env = (c, o, t, a, d, g) => {
    const e = c.createGain();
    e.gain.setValueAtTime(0, t);
    e.gain.linearRampToValueAtTime(g, t + a);
    e.gain.exponentialRampToValueAtTime(g * .006, t + a + d * .93);
    e.gain.linearRampToValueAtTime(0, t + a + d);
    e.connect(o);
    return e;
  };

  const hiss = (c, o, { t = 0, a = .001, d = .1, f = 1000, to = f, q = 1, g = 1, type = 'bandpass' }) => {
    if (!c.nz) {
      c.nz = c.createBuffer(1, SR * 2, SR);
      const x = c.nz.getChannelData(0);
      for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1;
    }

    const s = c.createBufferSource();
    const b = c.createBiquadFilter();
    s.buffer = c.nz;
    s.loop = true;
    b.type = type;
    b.Q.value = q;
    b.frequency.setValueAtTime(f, t);
    b.frequency.exponentialRampToValueAtTime(to, t + a + d);
    s.connect(b).connect(env(c, o, t, a, d, g));
    s.start(t, Math.random() * 1.5);
    s.stop(t + a + d);
  };

  const osc = (
    c,
    o,
    { t = 0, a = .001, d = .1, f = 200, to = f, g = 1, type = 'sine', bend = d, vib = 0, vr = 6 }
  ) => {
    const s = c.createOscillator();
    s.type = type;
    s.frequency.setValueAtTime(f, t);
    s.frequency.exponentialRampToValueAtTime(to, t + a + bend);
    if (vib) {
      const l = c.createOscillator();
      const m = c.createGain();
      l.frequency.value = vr;
      m.gain.value = vib;
      l.connect(m).connect(s.frequency);
      l.start(t);
      l.stop(t + a + d);
    }
    s.connect(env(c, o, t, a, d, g));
    s.start(t);
    s.stop(t + a + d);
  };

  const metal = (c, o, { t = 0, f = 2000, d = .4, g = 1, p = [1,1.47,2.09,2.56,3.39,4.2] }) =>
    p.forEach((k, i) => osc(c, o, { t, f: f * k * rnd(.997, 1.003), d: d / (1 + i * .45), g: g / (1 + i * .8) }));
  const thud = (c, o, { t = 0, f = 150, d = .12, g = 1 }) => {
    osc(c, o, { t, f, to: f * .35, d, g });
    hiss(c, o, { t, f: f * 3, to: f * 1.2, q: .6, d: d * .5, g: g * .8, type: 'lowpass' });
  };

  /* only Heal, Cleanse and Barrier, until there are recordings. name: [seconds, versions, loudness, reverb, recipe] */
  const S = {
    buff: [
      1.2,
      1,
      .42,
      .4,
      (c, o) => {
        for (const [t, f] of [[0,196],[.1,294],[.2,440]]) osc(c, o, {t,a:.03,f,d:.7,g:.35,type:'triangle'});
        hiss(c, o, {a:.2,f:700,to:3600,q:1.5,d:.5,g:.7});
      }
    ],
    hop: [
      .35,
      3,
      .34,
      .1,
      (c, o, v) => {
        osc(c, o, { f: 180 * v, to: 420 * v, d: .11, g: .7, type: 'triangle' });
        hiss(c, o, {a:.02,f:600,to:1900,q:1,d:.12,g:.6});
      }
    ],
    counter: [
      .8,
      1,
      .66,
      .25,
      (c, o) => {
        metal(c, o, {f:820,d:.5,g:.5});
        hiss(c, o, {f:5200,to:1600,q:1.2,d:.1,g:1.2});
        thud(c, o, {f:140,d:.16});
      }
    ]
  };
  /* recorded sounds: name: [files, loudness, reverb, speed, how far the pitch may wander each time (.02 is 2% up or down, the start value)]. 'smokey/ash' is the sound ash in the pack assets/smokey.sfx
   (people/Cameron/smokey/sfx.py makes it). More than one file: one is picked at random each time. If it cannot load, nothing plays */
  const REC = {flurry:[['clobber/flurry3','clobber/flurry4','clobber/flurry5','clobber/flurry6'],0.6,0.03,1],
 grab:[['clobber/grab1','clobber/grab2'],0.55,0.08,1],
 ash:[['smokey/ash'],0.3,0.05,1],ashhit:[['smokey/ashhit'],0.3,0.05,1],flick:[['smokey/flick'],0.5,0.06,1],cigpop:[['smokey/cigpop'],0.55,0.1,1],lob:[['smokey/lob'],0.45,0.06,1],splash:[['smokey/splash'],0.6,0.1,1],
 ignite:[['smokey/ignite1','smokey/ignite2','smokey/ignite3'],0.75,0.14,1],dust:[['smokey/dust1','smokey/dust2'],0.55,0.08,1],pour:[['smokey/pour1','smokey/pour2'],0.6,0.1,1],breath:[['smokey/breath'],0.85,0.16,1],catchfire:[['smokey/catchfire1','smokey/catchfire2'],0.28,0.06,1],burnloop:[['smokey/burnloop'],0.2,0,1],
 pqhit:[['snorkel/pqhit1','snorkel/pqhit2'],0.5,0.06,1],pe:[['snorkel/pe1','snorkel/pe2'],0.79,0.08,1],
 nswing:[['nue/gaswing1','nue/gaswing2','nue/gaswing3'],0.25,0.03,1],nattack:[['nue/gahit1','nue/gahit2','nue/gahit3','nue/gahit4','nue/gahit5'],0.52,0.03,1],ncoil:[['nue/gqwind1','nue/gqwind2'],0.29,0.03,1],nrush:[['nue/gqlunge1','nue/gqlunge2','nue/gqlunge3'],0.37,0.03,1],nbite:[['nue/gqbite1','nue/gqbite2','nue/gqbite3','nue/gqbite4'],0.7,0.03,1],ncharge:[['nue/charge'],0.5,0.1,1],nrise:[['nue/rise'],0.6,0.12,1],nthunder:[['nue/thunder'],0.95,0.2,1],nskid:[['nue/gqmiss'],0.25,0.03,1],ninhale:[['nue/gwwind'],0.34,0.03,1],nroar:[['nue/gwroar1','nue/gwroar2','nue/gwroar3'],0.55,0.05,1],ntail:[['nue/gewind1','nue/gewind2','nue/gewind3'],0.24,0.03,1],nsting:[['nue/geslam'],0.66,0.05,1],
 istab:[['ike/astab1','ike/astab2'],0.5,0.06,1],islash:[['ike/slash1','ike/slash2','ike/slash3','ike/slash4'],0.55,0.06,1],iqon:[['ike/qon1'],0.4,0.04,1],iq:[['ike/stab1','ike/stab2','ike/stab3','ike/stab4'],0.65,0.07,1],ipop:[['ike/pop1'],0.7,0.1,1],imark:[['ike/mark1'],0.32,0.05,1],idraw:[['ike/draw1'],0.55,0.1,1],iwmark:[['ike/bsmark1'],0.5,0.05,1],iwstab:[['ike/bstab1'],0.8,0.07,1],iwheal:[['ike/bsheal1'],0.5,0.05,1],irdash:[['ike/rdash1'],0.6,0.08,1],irip:[['ike/rip1','ike/rip2','ike/rip3'],0.95,0.08,1],irhit:[['ike/rhit1'],0.75,0.07,1],
 no:[['game/no'],0.04,0,1],buy:[['game/buy1','game/buy2','game/buy3'],0.3,0.05,1],level:[['game/level'],0.34,0.2,1],recall:[['game/recall'],0.16,0.2,1],home:[['game/home1','game/home2'],0.42,0.2,1],win:[['game/win'],0.6,0.25,1],die:[['game/die'],0.6,0.25,1],fall:[['game/fall1','game/fall2','game/fall3'],0.85,0.22,1],buffember:[['game/buffember'],0.42,0.2,1],buffflow:[['game/buffflow'],0.42,0.2,1],blink:[['game/blink'],0.5,0.15,1],hurt:[['game/hurt'],0.42,0.05,1],crash:[['game/crash'],0.75,0.15,1],rush:[['game/rush'],0.38,0.17,1],wall:[['game/wall'],0.75,0.15,1],thump:[['game/thump'],0.45,0.07,1],fire:[['game/fire1','game/fire2','game/fire3'],0.5,0.1,1],tower:[['game/tower'],0.5,0.12,1],warn:[['game/warn'],0.34,0.05,1],tick:[['game/tick'],0.018,0.005,1],pew:[['game/pew1','game/pew2'],0.018,0.005,1],growl:[['game/growl1','game/growl2','game/growl3','game/growl4','game/growl5'],0.66,0.1,1],roar:[['game/roar'],0.6,0.2,1],miss:[['game/miss1','game/miss2'],0.2,0.03,1],
 lock:[['ui/lock'],0.035,0,1],toss:[['ui/toss'],0.17,0.04,0.85],coin:[['ui/coin'],0.42,0.06,0.88],loot:[['ui/loot1','ui/loot2'],0.5,0.08,0.9],dead:[['ui/dead'],0.9,0.2,1],back:[['ui/back'],0.6,0.16,1]};
  // Clobber's, Cameron's own mixes from his sound board. Only his E dash (grab) and R punches (flurry) are single takes
  Object.assign(REC, {
    cwind: [['clobber/cwind1', 'clobber/cwind2', 'clobber/cwind3'], .16, .04, 1], // the swing, before the hit
    chit: [['clobber/chit1', 'clobber/chit2', 'clobber/chit3'], .65, .06, 1],
    cload: [['clobber/cload'], .56, .05, 1], // Q pressed, the jab is ready
    cload2: [['clobber/cload2'], .59, .05, 1], // the hook is ready
    cjab: [['clobber/cjab1', 'clobber/cjab2'], .52, .06, 1],
    chook: [['clobber/chook'], .9, .07, 1],
    ctell: [['clobber/ctell'], .53, .04, 1], // the wind up of the uppercut
    cupper: [['clobber/cupper'], 1, .1, 1],
    cmiss: [['clobber/cmiss'], .55, .05, 1],
    cdash: [['clobber/cdash'], .67, .05, 1],
    cdodge: [['clobber/cdodge'], .7, .1, 1],
    cslam: [['clobber/cslam'], 1, .1, 1],
    cwall: [['clobber/cwall'], 1, .12, 1],
    cwarp: [['clobber/cwarp'], .77, .08, 1],
    crslam: [['clobber/crslam'], 1, .12, 1],
    cfull: [['clobber/cfull'], .41, .08, 1], // his combo reached 10. Only he hears this one and the next
    cready: [['clobber/cready'], .8, .06, 1] // his R can be used
  });
  // Snorkel's, Cameron's own mixes from her sound board. Only a plain Q hit (pqhit) and her E shot (pe) are single takes
  Object.assign(REC, {
    sa: [['snorkel/sa1', 'snorkel/sa2', 'snorkel/sa3'], .18, .04, 1], // basic attack
    sh: [['snorkel/sh1', 'snorkel/sh2', 'snorkel/sh3'], .44, .06, 1], // and it lands
    sbig: [['snorkel/sbig'], .88, .08, 1], // the big attack on a netted champion
    sbighit: [['snorkel/sbighit'], .55, .08, 1],
    spump: [['snorkel/spump1', 'snorkel/spump2'], .62, .04, 1], // Q and R pressed
    sq: [['snorkel/sq'], .7, .06, 1],
    sq2: [['snorkel/sq'], .7, .06, 1.12], // the second shot, a bit higher
    smark: [['snorkel/smark'], .42, .08, 1], // the first Q marks a champion
    spop: [['snorkel/spop'], .62, .12, 1], // the second pops the mark
    slost: [['snorkel/slost'], .13, .08, 1], // a mark or a net ran out
    sw: [['snorkel/sw'], .91, .1, 1],
    slegs: [['snorkel/slegs1', 'snorkel/slegs2'], .52, .08, 1], // slowed by the whistle
    snet: [['snorkel/snet'], .67, .08, 1], // E lands
    sback: [['snorkel/sback'], .44, .06, 1], // E throws her back
    sr1: [['snorkel/sr1'], .97, .08, 1],
    srhit: [['snorkel/srhit1', 'snorkel/srhit2'], .67, .08, 1], // the first R shot hits somebody
    saim: [['snorkel/saim'], .56, .05, 1],
    ssnipe: [['snorkel/ssnipe'], 1, .14, 1],
    ssnipehit: [['snorkel/ssnipehit'], .92, .1, 1]
  });
  // Roamer's Q, W, E (throw and travel) and R (chains land, chains break), Cameron's own mixes from the sound board
  Object.assign(REC, {
    rq: [['roamer/rq'], .75, .08, 1],
    rw: [['roamer/rw'], .9, .1, 1],
    rthrow: [['roamer/rthrow'], .5, .1, 1],
    rback: [['roamer/rback'], .65, .1, 1],
    rland: [['roamer/rland'], .7, .06, 1],
    rsnap: [['roamer/rsnap1', 'roamer/rsnap2', 'roamer/rsnap3', 'roamer/rsnap4'], .4, .1, 1], // one for each chain
    rbreak: [['roamer/rbreak'], .85, .1, 1],
    // his attack (the snap, and the mew on top that changes pitch), what lands on someone, the ticket and the chains holding
    ratk: [['roamer/ratk'], .057, .05, 1],
    rmew: [['roamer/rmew'], .018, .05, 1],
    rhit: [['roamer/rhit'], .054, .05, 1],
    rhmew: [['roamer/rhmew'], .022, .05, 1],
    rqup: [['roamer/rqup'], .51, .06, 1],
    rqhit: [['roamer/rqhit'], .43, .06, 1],
    rwhit: [['roamer/rwhit'], .71, .06, 1],
    rfear: [['roamer/rfear'], .8, .1, 1],
    rwait: [['roamer/rwaitloop'], .15, 0, 1],
    rgone: [['roamer/rgone'], .33, .1, 1],
    rhold: [['roamer/rhold'], .69, .06, 1]
  });
  // Drunk's, Cameron's own mixes from her sound board
  Object.assign(REC, {
    da: [['drunk/da1', 'drunk/da2', 'drunk/da3'], .14, .04, 1], // basic attack
    dh: [['drunk/dh1', 'drunk/dh2', 'drunk/dh3', 'drunk/dh4'], .1, .04, 1], // and it lands
    dqup: [['drunk/dqup1', 'drunk/dqup2'], .12, .04, 1], // Q pressed
    dq: [['drunk/dq'], .4, .08, 1],
    dheal: [['drunk/dheal1', 'drunk/dheal2', 'drunk/dheal3'], .2, .08, 1],
    dw: [['drunk/dw1', 'drunk/dw2'], .36, .05, 1],
    ddrink: [['drunk/ddrink'], .25, .06, 1], // the drink gets to the friend
    dhang: [['drunk/dhang1', 'drunk/dhang2'], .07, .06, 1], // and wears off
    deup: [['drunk/deup1', 'drunk/deup2'], .11, .04, 1], // E pressed
    de: [['drunk/de1', 'drunk/de2'], .32, .05, 1],
    dehit: [['drunk/dehit1', 'drunk/dehit2', 'drunk/dehit3'], .58, .06, 1],
    dskid: [['drunk/dskid1', 'drunk/dskid2', 'drunk/dskid3'], .2, .04, 1], // whoever she kicked slides back on their feet
    drup: [['drunk/drup'], .4, .06, 1], // R pressed
    dr: [['drunk/dr1', 'drunk/dr2'], .58, .1, 1], // the poison. Two picks that take turns: Bad batch and Last laugh
    dsick: [['drunk/dsick1', 'drunk/dsick2'], .17, .06, 1], // somebody has the poison
    dache: [['drunk/dache1', 'drunk/dache2', 'drunk/dache3', 'drunk/dache4'], .04, .03, 1], // and it hurts, twice a second
    dropes: [['drunk/dropes'], .38, .08, 1],
    dhold: [['drunk/dhold'], .1, .05, 1],
    dyank: [['drunk/dyank'], .77, .1, 1],
    dsnap: [['drunk/dsnap1', 'drunk/dsnap2'], .11, .05, 1],
    dhic: [['drunk/dhic1', 'drunk/dhic2', 'drunk/dhic3'], .07, .05, 1], // Tipsy goes up
    dfull: [['drunk/dfull'], .14, .06, 1] // and is full
  });
  // the cowgirl's, Cameron's own mixes from her sound board. fx/crow-sound.js says when each one plays
  Object.assign(REC, {
    crowshot: [['crow/shot1', 'crow/shot2', 'crow/shot3'], 0.53, 0.06, 1],
    crowlever: [['crow/lever1', 'crow/lever2', 'crow/lever3', 'crow/lever4'], 0.2, 0.04, 1], // with the casing on the street
    crowhit: [['crow/hit1', 'crow/hit2', 'crow/hit3', 'crow/hit4'], 0.14, 0.04, 1],
    crowqshot: [['crow/qshot1', 'crow/qshot2', 'crow/qshot3'], 0.54, 0.08, 1],
    crowqhit: [['crow/qhit1', 'crow/qhit2', 'crow/qhit3', 'crow/qhit4'], 0.2, 0.06, 1], // Each bounce is a note higher, UP in fx/crow-sound.js
    crowthrow: [['crow/throw1', 'crow/throw2', 'crow/throw3', 'crow/throw4'], 0.18, 0.04, 1],
    crowbang: [['crow/bang1', 'crow/bang2'], 0.42, 0.06, 1],
    crowroll: [['crow/roll1', 'crow/roll2', 'crow/roll3'], 0.29, 0.04, 1],
    crowquick: [['crow/load1', 'crow/load2', 'crow/load3', 'crow/load4'], 0.54, 0.04, 1], // the roll fills her gun
    crowreload: [['crow/reload1', 'crow/reload2', 'crow/reload3'], 0.36, 0.04, 1], // after six shots, 1.8 s with the lever at the end
    crowsload: [['crow/sload1', 'crow/sload2', 'crow/sload3'], 0.21, 0.04, 1], // her revolver's reload, timed to her hands (gunload in moves.json)
    crowsquick: [['crow/squick1', 'crow/squick2', 'crow/squick3'], 0.21, 0.04, 1], // and filled at once by the roll or Q. Cameron's picks: reload 3, quick 2
    crowleft4: [['crow/left4'], 0.066, 0.04, 1, 0], // shots left, Cameron picked 9 on the board
    crowleft3: [['crow/left3'], 0.066, 0.04, 1, 0],
    crowleft2: [['crow/left2'], 0.066, 0.04, 1, 0],
    crowleft1: [['crow/left1'], 0.066, 0.04, 1, 0],
    crowleft0: [['crow/left0'], 0.066, 0.04, 1, 0],
    crowbell: [['crow/rbell'], 0.42, 0.1, 1], // R pressed, the pick with the bell ringing longer, as asked
    crowready: [['crow/ready1', 'crow/ready2'], 0.41, 0.08, 1], // her last bullet is next, the pick with a raven added, as asked
    crowlast: [['crow/rshot1', 'crow/rshot2'], 0.66, 0.1, 1],
    crowlasthit: [['crow/rhit1', 'crow/rhit2', 'crow/rhit3'], 0.6, 0.06, 1],
    crowkill: [['crow/rkill1', 'crow/rkill2'], 0.31, 0.1, 1],
    crowaway: [['crow/off1', 'crow/off2', 'crow/off3'], 0.25, 0.05, 1], // the crow leaves her hat
    crowcaw: [['crow/caw1', 'crow/caw2', 'crow/caw3'], 0.05, 0.08, 1], // and calls from far away
    crowpout: [['crow/pdraw1', 'crow/pdraw2', 'crow/pdraw3', 'crow/pdraw4'], 0.17, 0.04, 1], // her pistol (Q): Cameron's picks
    crowpshot: [['crow/pshot1', 'crow/pshot2', 'crow/pshot3', 'crow/pshot4'], 0.24, 0.04, 1], // a western shot with a twang, fine for now says Cameron, the sixth too
    crowplast: [['crow/plast'], 0.52, 0.06, 1], // the sixth
    crowphit: [['crow/phit1', 'crow/phit2', 'crow/phit3'], 0.11, 0.03, 1],
    crowpaway: [['crow/paway1', 'crow/paway2'], 0.19, 0.04, 1],
    crowland: [['crow/land1', 'crow/land2'], 0.19, 0.05, 1],
  });
  // into the smoke of the brush or a vent and out of it (smoky() in game.js), Cameron's own mixes. Very quiet on purpose
  Object.assign(REC, {
    ventin: [['game/ventin1', 'game/ventin2', 'game/ventin3'], .03, .03, 1],
    ventout: [['game/ventout1', 'game/ventout2', 'game/ventout3'], .04, .03, 1]
  });
  /* Boulder's, Clug's own mixes from his sound board, packed by people/Clug/sound/pack.js. The loudness is in the mix already.
     A sound listed twice plays at a slightly different pitch every time */
  Object.assign(REC, {
    batk: [['boulder/batk', 'boulder/batk'], 1, .03, 1, .08], // his arm starts to move
    bhit: [['boulder/bhit', 'boulder/bhit'], 1, .04, 1, .08], // and his fist lands
    bqup: [['boulder/bqup', 'boulder/bqup'], 1, .05, 1, .05], // Q pressed, rocks slide past him
    bq: [['boulder/bq', 'boulder/bq'], 1, .08, 1, .05], // the boulder leaves his hands
    bqhit: [['boulder/bqhit', 'boulder/bqhit'], 1, .06, 1, .05], // it rolls over somebody
    bbounce: [['boulder/bbounce', 'boulder/bbounce'], 1, .06, 1, .08], // it bounces off a wall
    bagain: [['boulder/bagain', 'boulder/bagain'], 1, .05, 1, .05], // Q again sends it to the cursor
    broll: [['boulder/brollloop'], 1, 0, 1] // while it rolls, goes round and round (Snd.hum)
  });
  /* and what he picked on Cameron's sound board, packed by people/Clug/sound/cameron.js. The loudness is in the mix already.
     Name: how many versions, reverb, how far the pitch wanders */
  const BOULD2 = {
    bqup: [1, .05, .05], // Q pressed
    bq: [3, .08, .05], // the boulder leaves his hands, with a grunt
    bqhit: [3, .06, .05], // it rolls over somebody
    bagain: [3, .05, .05], // Q again sends it to the cursor
    bend: [3, .04, .05], // a boulder falls apart by itself
    bwup: [2, .03, .05], // W pressed
    bwall: [1, .06, .03], // his foot lands and the wall comes up
    bcrack: [3, .05, .04], // a boulder hits the wall
    bwboom: [3, .1, .03], // the wall explodes
    bdash: [1, .05, .04], // E pressed
    beup: [2, .03, .05], // the dash is over, he turns
    bswing: [3, .05, .04],
    bswhit: [1, .05, .05], // the swing hits somebody
    bspikes: [3, .06, .04], // the swing hits a boulder
    bboom: [3, .08, .04], // and that boulder explodes
    brup: [2, .06, .02], // R pressed
    bthrow: [3, .06, .03], // the giant rock goes up
    bfall: [1, .05, .01], // is in the air
    bland: [3, .1, .02], // and lands
    bmom: [3, .04, .005], // Momentum goes up
    bfull: [3, .06, .02] // and is full
  };
  for (const n in BOULD2) {
    const [many, rv, by] = BOULD2[n];
    REC[n] = [Array.from({ length: Math.max(2, many) }, (_, i) => `boulder2/${n}_${i % many + 1}`), 1, rv, 1, by];
  }
  REC.bsink = REC.bend; // his wall runs out of time: the same as a boulder, picked by Clug
  REC.batk[0] = ['boulder/batk', 'boulder/batk', 'boulder/batk', 'boulder2/batk_1', 'boulder2/batk_2', 'boulder2/batk_3']; // two picks that take turns
  REC.broll[0] = ['boulder2/brollloop'];
  /* Beebo's bat: the air before it and the crack of the wood. From tools/sfx/beebo.json with npm run sfx beebo */
  Object.assign(REC, {bbrush:[['beebo/bbrush_1','beebo/bbrush_2','beebo/bbrush_3'],0.2,0.03,1],bbcrack:[['beebo/bbcrack_1','beebo/bbcrack_2','beebo/bbcrack_3','beebo/bbcrack_4','beebo/bbcrack_5'],0.62,0.05,1]});
  /* Servo's, named after what happens (show in his block in champs.js). servobig and servobighit: Q's shot, servolaser: R's.
     From tools/sfx/servo.json with npm run sfx servo */
  const SERVO = {servoshot:[4,0.3,0.04],servoland:[4,0.24,0.04],servoq:[3,0.28,0.06],servobig:[3,0.6,0.1],servobighit:[3,0.6,0.08],servowc:[3,0.22,0.04],servow:[3,0.4,0.08],servowhit:[3,0.3,0.05],servoeup:[3,0.2,0.03],servoe:[3,0.4,0.05],servoehit:[3,0.7,0.09],servocatch:[2,0.45,0.06],servor:[3,0.55,0.1],servolaser:[5,0.25,0.04]};
  for (const n in SERVO) {
    const [many, lv, rv] = SERVO[n];
    REC[n] = [Array.from({ length: many }, (_, i) => `servo/${n}_${i + 1}`), lv, rv, 1];
  }
  /* Eon's, and a thud for his hits: how many versions, loudness, reverb. npm run sfx packs them into assets/eon.sfx
     from tools/sfx/mix.json. */
  const EON = {eonaa:[5,0.3,0.08],eondraw:[3,0.07,0.08],eonhit:[6,0.3,0.03],meat:[4,0.4,0.04],eonq:[3,0.42,0.22],eonqhit:[3,0.46,0.2],eonw:[2,0.32,0.25],eonwhit:[2,0.24,0.25],eonpop:[2,0.5,0.3],eone:[1,0.24,0.25],eonblink:[2,0.42,0.3],eonrc:[1,0.38,0.35],eonr:[1,0.75,0.5]};
  for (const n in EON) {
    const [many, lv, rv] = EON[n];
    REC[n] = [Array.from({ length: many }, (_, i) => `eon/${n}_${i + 1}`), lv, rv, 1];
  }

  /* drinking a health potion: Cameron's pick 8 from the sound board, one small glug and a warm note under it */
  REC.sip = [['potion/sip1', 'potion/sip2', 'potion/sip3', 'potion/sip4'], .178, .03, 1];

  /* pings: Cameron's pick 3 from the sound board, Sonar. Very quiet on purpose, and with no reverb, just as it was on the board */
  const PING = { here: .025, danger: .053, way: .028, help: .029, miss: .028 };
  for (const n in PING) REC['ping' + n] = [['ping/' + n], PING[n], 0, 1];

  const packs = {};
  const pack = (c, p) =>
    (packs[p] ??= fetch((window.at || String)(`assets/${p}.sfx`))
      .then(r => (r.ok ? r.arrayBuffer() : Promise.reject()))
      .then(a => {
        const n = new DataView(a).getUint32(0, true);
        const h = JSON.parse(new TextDecoder().decode(new Uint8Array(a, 4, n)));
        const x = new Int16Array(a, 4 + n);
        const out = {};
        for (const k in h.at) {
          const [i, l] = h.at[k];
          const b = c.createBuffer(1, l, h.rate);
          const z = b.getChannelData(0);

          for (let j = 0; j < l; j++) z[j] = x[i + j] / 32768;

          b.level = 1;
          out[k] = b;
        }
        return out;
      }));

  /* the recordings are 12 MB. They wait until the picture is there (Snd.go), or they would hold up the models. Until then a stand in made by code plays */
  let go = null;
  const quiet = new Promise(r => {
    go = r;
    setTimeout(r, 12000);
  });

  const hear = async () => {
    await quiet;
    const c = new OfflineAudioContext(1, 1, SR);
    const raw = {};
    for (const n in REC) {
      const [fs, lv] = REC[n];
      const out = [];
      for (const i of fs) {
        try {
          const [pk, nm] = i.split('/');
          const b = (raw[i] ??= (await pack(c, pk))[nm]);
          if (!b) continue;
          const x = b.getChannelData(0);
          const y = c.createBuffer(1, x.length, b.sampleRate);
          const z = y.getChannelData(0);
          let m = b.level || 0;
          if (!m) for (const v of x) m = Math.max(m, Math.abs(v));

          for (let j = 0; j < x.length; j++) z[j] = (x[j] / (m || 1)) * lv;

          out.push(y);
        } catch {}
      }
      if (out.length) BK[n] = out;
    }
    for (const p in packs) delete packs[p]; // every sound has its own copy now, the packs are 22 MB
  };

  let baking = null;
  const bake = () =>
    baking ||
    (baking = (async () => {
      hear();
      for (const n in S) {
        try {
          const [d, ver, lv, , fn] = S[n];
          const out = [];
          for (let i = 0; i < ver; i++) {
            const c = new OfflineAudioContext(1, Math.ceil(SR * (d + .05)), SR);
            fn(c, c.destination, ver > 1 ? .94 + (.12 * i) / (ver - 1) : 1);
            const b = await c.startRendering();
            const x = b.getChannelData(0);
            let m = 0;
            for (const v of x) m = Math.max(m, Math.abs(v));
            const k = Math.tanh(2);
            const e = SR * .01;
            for (let j = 0; j < x.length; j++) {
              x[j] = (Math.tanh((x[j] / (m || 1)) * 2) / k) * lv * Math.min(1, (x.length - j) / e);
            }
            out.push(b);
          }
          if (!REC[n] || !BK[n]) BK[n] = out;
        } catch {}
      }
    })());

  /* takes the high end out of whatever goes into `to`. The match has one, the music (music.js) its own, and both sound the same for the same k */
  function veil(c, out) {
    // two in a row, so the high end really goes. Wide open they change nothing
    const two = [0, 1].map(() => {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = c.sampleRate / 2;
      f.Q.value = -3;
      return f;
    });
    two[0].connect(two[1]).connect(out);
    return {
      to: two[0],
      set(k) {
        // in cents, so it sounds as even on the way down as on the way up. At 1 only what is under 150 Hz is left
        const cents = -1200 * Math.log2(c.sampleRate / 2 / 150) * k;
        for (const f of two) f.detune.setTargetAtTime(cents, c.currentTime, .07);
      }
    };
  }
  function wake() {
    bake();
    if (ac) {
      if (ac.state !== 'running') ac.resume?.();
      return;
    }
    try {
      ac = new AudioContext({ latencyHint: 'interactive' });
      const k = ac.createDynamicsCompressor();
      k.threshold.value = -14;
      k.ratio.value = 4;
      k.attack.value = .002;
      k.release.value = .12;
      bus = ac.createGain();
      bus.connect(k).connect(ac.destination);
      room = veil(ac, bus);
      muffle(dull, true);
      const v = ac.createConvolver();
      const n = Math.floor(ac.sampleRate * 1.2);
      const b = ac.createBuffer(2, n, ac.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const x = b.getChannelData(ch);
        let y = 0;
        for (let i = 0; i < n; i++) {
          const t = i / n;
          y += (Math.random() * 2 - 1 - y) * (.75 - .6 * t);
          x[i] = y * Math.pow(1 - t, 3.2);
        }
      }
      v.buffer = b;
      wet = ac.createGain();
      wet.gain.value = .8;
      wet.connect(v).connect(room.to);
    } catch {
      ac = null;
    }
  }
  /* takes the high end off the whole match, 0 is not at all and 1 is the most. It slides there, so nothing clicks. Call it as
     often as you like. What is in CLEAR never gets muffled: the vent sounds, pings and the clicks of the menus and the shop */
  const CLEAR = new Set(['ventin', 'ventout', 'no', 'buy', 'lock', 'pinghere', 'pingdanger', 'pingway', 'pinghelp', 'pingmiss']);
  function muffle(k, again) {
    if (k === dull && !again) return;
    dull = k;
    if (!ac) return;
    room.set(k);
  }
  function play(n, at, rate = 1, k = 1) {
    if (!ac || !loud(n) || !BK[n] || !BK[n].length) return null;
    const R = REC[n];
    const lv = R ? R[1] : S[n][2];
    const rv = R ? R[2] : S[n][3];
    rate *= R ? R[3] : 1;
    const t = ac.currentTime;
    if (t - (heard[n] ?? -1) < (n === 'no' ? .5 : lv < .1 ? .07 : .02)) return null;
    if (at) {
      const d = Math.hypot(at.x - ear.x, at.y - ear.y);
      if (d > 2600) return null;
      k /= 1 + (d / 1000) ** 2;
    }
    heard[n] = t;
    const bs = BK[n];
    const s = ac.createBufferSource();
    const g = ac.createGain();
    const p = ac.createStereoPanner();
    let pick = Math.floor(Math.random() * bs.length);
    if (bs.length > 1 && pick === bs.last) {
      pick = (pick + 1 + Math.floor(Math.random() * (bs.length - 1))) % bs.length;
    }
    bs.last = pick;
    s.buffer = bs[pick];
    s.playbackRate.value = rate * (bs.length > 1 ? 1 + rnd(-1, 1) * ((R && R[4]) || .02) : 1);
    if (at) p.pan.value = Math.max(-.7, Math.min(.7, (at.x - ear.x) / 1500));
    g.gain.value = k * loud(n);
    s.connect(g).connect(p).connect(CLEAR.has(n) ? bus : room.to);
    const e = ac.createGain();
    e.gain.value = rv;
    p.connect(e).connect(wet);
    s.start();
    /* for a long sound that has to stop early */
    s.quiet = () => {
      g.gain.setTargetAtTime(0, ac.currentTime, .04);
      s.stop(ac.currentTime + .3);
    };
    return s;
  }
  /* a sound that keeps going, like a fire. Call it every picture with the spots it comes from ({ x, y, k }, k is how
     strong). It fades out by itself when the calls stop */
  const HUM = {};
  function hum(n, spots) {
    if (!ac || !loud(n) || !BK[n] || !BK[n].length) return;
    const t = ac.currentTime;
    let h = HUM[n];
    if (h && t - h.t < .04) return;
    let sum = 0,
      side = 0;
    for (const q of spots) {
      const d = Math.hypot(q.x - ear.x, q.y - ear.y);
      if (d > 2600) continue;
      const v = q.k / (1 + (d / 1000) ** 2);
      sum += v * v;
      side += v * v * Math.max(-.7, Math.min(.7, (q.x - ear.x) / 1500));
    }
    if (!sum) return;

    if (!h) {
      const s = ac.createBufferSource();
      const g = ac.createGain();
      const p = ac.createStereoPanner();
      s.buffer = BK[n][0];
      s.loop = true;
      g.gain.value = 0;
      s.connect(g).connect(p).connect(room.to);
      s.start(t, Math.random() * s.buffer.duration);
      h = HUM[n] = {s,g,p};
      s.onended = () => {
        if (HUM[n] === h) delete HUM[n];
      };
    }

    h.t = t;
    const G = h.g.gain;
    G.cancelScheduledValues(t);
    G.setTargetAtTime(Math.min(1.4, Math.sqrt(sum)) * loud(n), t, .06);
    G.setTargetAtTime(0, t + .15, .12);
    h.p.pan.setTargetAtTime(side / sum, t, .08);
    h.s.stop(t + 1.2);
  }
  return {
    wake,
    play,
    hum,
    muffle,
    veil,
    bake,
    go: () => go(),
    vols,
    kind: n => KIND[n] || 'champs',
    set ear(v) {
      ear = v;
    }
  };
})();
