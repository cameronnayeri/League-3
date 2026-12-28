'use strict';

/* The bench for characters moved by human.js, used by the Workshop (show.js). Scenes are written as a short list of things to do, so any moment of them can be played, stepped and held.
   The next humanoid gets all of this for free: public/moves/<name>.json is enough.
     const B = HumanBench({ el, kit, pick, W3, key, face: () => eyes, scale: () => 1, at: () => [x, y], redraw })
     B.box: the controls     B.show(): puts him in the street     B.focus(): where the camera should look, or null     B.wear(true): the player's own champion looks the way the bench says, false: back to the bench */
window.HumanBench = o => {
  const { el, kit, pick, key } = o;
  const KEEP = 'mobaHuman.' + key;
  const RAD = Math.PI / 180;
  const FIRST = { scene: 'idle', stance: '', carry: '', rate: 1, loop: true, line: '', follow: true, v: 2, wind: .24, every: 1.333, speed: 330, set: {} };

  let old = {};
  try {
    old = JSON.parse(localStorage[KEEP] || '{}');
  } catch {}
  if (old.v !== FIRST.v) for (const k of ['wind', 'every', 'v']) delete old[k];
  const S = { ...FIRST, ...old, set: { ...(old.set || {}) } };
  const box = el('div', 'layers');
  let M = null;
  let sims = [];
  let t = 0;
  let paused = false;
  let cv = null;
  let clockEl = null;
  let playEl = null;
  let worn = null;

  const keep = () => {
    try {
      localStorage[KEEP] = JSON.stringify(S);
    } catch {}
  };

  const ready = fetch(at('moves/' + key + '.json'))
    .then(r => r.json())
    .then(j => {
      M = j;
      if (!M.stances[S.stance] || M.stances[S.stance].hide) {
        S.stance = M.first || Object.keys(M.stances)[0];
      }
      if (!M.run.carry[S.carry]) S.carry = Object.keys(M.run.carry)[0];
      draw();
      show();
    });
  /* d: how long, go: runs that way, hit: attacks that way, turn: looks that way, toss: throws. Degrees, 0 is towards
     the camera, 90 to the right of the picture. curve: degrees a second while running */
  const hit = (a, d) => ({ hit: a, d: d || S.every });
  const SCENES = {
    idle: ['Standing', () => [{ d: 24 }]],
    run: ['Run', () => [{ go: 90, d: 1.7 }, { go: -90, d: 1.7 }], -280],
    circle: ['Run in a circle', () => [{ go: 90, d: 4, curve: 90 }], 0, -200],
    attack: ['Attack', () => [{ d: .5, turn: 0 }, hit(0), hit(0), { d: .9 }]],
    stop: ['Start and stop', () => [{ d: .7, turn: 90 }, { go: 90, d: .8 }, { d: 1 }, { go: 90, d: .16 }, { d: .7 }, { go: -90, d: .96 }, { d: 1.1 }], -160],
    turns: ['Sharp turns', () => [{ go: 90, d: .5 }, { go: -90, d: .5 }, { go: 0, d: .4 }, { go: 180, d: .4 }, { go: 45, d: .45 }, { go: -135, d: .45 }, { d: .8 }], -80],
    runhit: [
      'Run, attack, run',
      () => [
        { go: 90, d: .6 },
        hit(90, S.wind + .06),
        { go: 90, d: .55 },
        hit(90, S.wind + .06),
        { go: -90, d: 1.15 },
        hit(0),
        { d: .5 }
      ],
      -190
    ],
    targets: ['One enemy, then another', () => [{ d: .3 }, hit(60), hit(-60), hit(0), hit(150), { d: .6 }]],
    toss: ['Lets go of the bat', () => [{ d: .4 }, { toss: 1, d: 1.6 }, { d: .5 }]],
    all: [
      'Everything',
      () => [
        { d: 2.2, turn: 0 },
        { go: 90, d: .75 },
        hit(90),
        hit(20, S.wind + .06),
        { go: 0, d: .4 },
        { go: 180, d: .4 },
        { d: .5, turn: 0 },
        { toss: 1, d: 1.35 },
        { go: -90, d: .75 },
        hit(0),
        { d: 1.6 }
      ],
      -120
    ]
  };
  if (!SCENES[S.scene]) S.scene = 'idle';
  const list = () => SCENES[S.scene][1]();
  const long = () => list().reduce((s, q) => s + q.d, 0);

  /* one of him, playing the scene */
  function sim(stance, carry, dx) {
    let H = null,
      from,
      x,
      y,
      face,
      i,
      e,
      id,
      goal,
      fresh;
    const st = {
      key,
      dx,
      x: 0,
      y: 0,
      face: Math.PI,
      get H() {
        return H;
      },
      reset() {
        [x, y] = [SCENES[S.scene][2] || 0, SCENES[S.scene][3] || 0];
        face = goal = Math.PI;
        i = 0;
        e = 0;
        id = 0;
        fresh = 1;
        if (H) H.reset();
      },
      step(dt, m) {
        if (H && m && m.nodes && m.nodes !== from) H = null; // another look was picked
        if (!H) {
          if (!m || !m.nodes || !M) return;
          from = m.nodes;
          H = o.W3.newHuman(key, from, M, S.set);
        }
        H.face = o.face();
        const L = list();
        const sp = S.speed;
        const k = o.scale() * o.W3.sizeOf(key);
        if (!L[i]) i = 0;
        if (e >= L[i].d) {
          e -= L[i].d;
          i++;
          fresh = 1;
          if (i >= L.length) {
            i = 0;
            [x, y] = [SCENES[S.scene][2] || 0, SCENES[S.scene][3] || 0];
          }
        }

        const q = L[i];
        const a = q.go ?? q.hit ?? q.turn;
        if (fresh) {
          fresh = 0;
          if (q.hit != null) id++;
          if (q.toss) H.toss();
        }
        if (a != null) goal = Math.PI + (a + (q.curve || 0) * e) * RAD;
        face +=
          Math.atan2(Math.sin(goal - face), Math.cos(goal - face)) * (1 - Math.exp(-dt * (q.hit != null ? 30 : 16)));
        if (q.go != null) {
          x -= Math.sin(goal) * sp * dt;
          y += Math.cos(goal) * sp * dt;
        }
        e += dt;

        const [X, Y] = o.at();
        st.x = X + x + dx;
        st.y = Y + y;
        st.face = face;
        H.step(dt, {
          x: st.x,
          y: st.y,
          z: 0,
          face,
          scale: k,
          move: q.go != null,
          stance,
          carry,
          fight: q.hit != null,
          attack: q.hit != null ? { dist: 150, id, wind: S.wind, every: q.d < S.wind + .2 ? 9 : q.d, t: e } : null,
          look: null
        });
        if (H.contact) {
          H.landed();
          if (st === sims[0]) flash = 1;
        }
      }
    };
    st.reset();
    return st;
  }
  let flash = 0;

  function show() {
    if (!M || worn) return;
    const A =
      S.line === 'stances'
        ? Object.keys(M.stances)
            .filter(k => !M.stances[k].hide)
            .map(k => [k, S.carry])
        : S.line === 'carries'
          ? Object.keys(M.run.carry).map(k => [S.stance, k])
          : [[S.stance, S.carry]];
    sims = A.map(([a, b], i) => sim(a, b, (i - (A.length - 1) / 2) * 200));
    const to = t;
    t = 0;
    put();
    seek(to);
  }

  const put = () =>
    o.W3.guest(
      sims
        .map((s, i) => ({
          key,
          x: 0,
          y: 0,
          get rig() {
            return s.H && s.H.D ? s.H : null;
          },
          step(dt, m) {
            run(i, dt, m);
            this.x = s.x;
            this.y = s.y;
            this.face = s.face;
            this.scale = o.scale();
            this.rig = s.H && s.H.D ? s.H : null;
          }
        }))
        .map(g => ({ ...g }))
    );

  let owed = 0;
  function run(i, dt, m) {
    const s = sims[i];
    if (!s) return;
    if (!i && m) {
      owed = paused ? 0 : dt * S.rate;
      if (wish != null) {
        const w = wish;
        wish = null;
        for (const q of sims) {
          q.reset();
          for (let n = 0, N = Math.max(1, Math.round(w * 60)); n < N; n++) q.step(1 / 60, m);
        }
        t = w;
        owed = 0;
      }
      t += owed;
      const T = long();
      if (t >= T) {
        if (S.loop) {
          t -= T;
        } else {
          t = T - 1e-3;
          owed = 0;
          paused = true;
        }
      }
      line();
    }
    if (s.H && s.H.D ? owed > 0 : 1) s.step(owed || 1e-4, m);
  }

  let wish = null;
  const seek = v => {
    wish = Math.max(0, Math.min(v, long() - .001));
  };
  const nudge = n => {
    paused = true;
    seek((wish ?? t) + n / 60);
    line();
  };

  /* ---------- the timeline: what happens when, a red line at each contact, drag anywhere to hold that moment ---------- */
  function line() {
    if (!cv || !cv.isConnected) return;
    const W = Math.round(cv.clientWidth * devicePixelRatio);
    const h = Math.round(40 * devicePixelRatio);
    const c = cv.getContext('2d');
    if (cv.width !== W || cv.height !== h) {
      cv.width = W;
      cv.height = h;
    } else {
      c.clearRect(0, 0, W, h);
    }
    const T = long();
    const X = v => (v / T) * W;
    let at = 0;
    c.font = 10 * devicePixelRatio + 'px Overpass, sans-serif';
    c.textBaseline = 'middle';

    for (const q of list()) {
      c.fillStyle = q.go != null ? '#cfe3ee' : q.hit != null ? '#ffd9c2' : q.toss ? '#e7dcf6' : '#e9ebee';
      c.fillRect(X(at), 0, X(q.d) - 1, h);
      const w = q.go != null ? 'run' : q.hit != null ? 'attack' : q.toss ? 'throw' : 'stand';
      if (c.measureText(w).width < X(q.d) - 6) {
        c.fillStyle = '#444b55';
        c.fillText(w, X(at) + 4, h * .28);
      }
      if (q.hit != null) {
        c.fillStyle = '#d3302f';
        c.fillRect(X(at + S.wind) - 1, 0, 3 * devicePixelRatio, h);
      }
      at += q.d;
    }

    c.fillStyle = '#111';
    c.fillRect(X(t) - 1, 0, 2 * devicePixelRatio, h);
    if (flash > 0) {
      c.fillStyle = 'rgba(211,48,47,' + flash * .35 + ')';
      c.fillRect(0, 0, W, h);
      flash = Math.max(0, flash - .06);
    }
    if (clockEl) {
      clockEl.textContent = t.toFixed(2) + ' s of ' + T.toFixed(2) + ' s, picture ' + Math.round(t * 60);
    }
    if (playEl) playEl.textContent = paused ? 'Play' : 'Pause';
  }

  /* ---------- the controls ---------- */
  const num = (n, k, a, b, st, u, f = 1) =>
    kit.dial(
      n,
      a,
      b,
      st,
      u,
      () => +((S.set[k] ?? M.numbers[k]) * f).toFixed(3),
      v => {
        S.set[k] = v / f;
        keep();
      },
      () => +(M.numbers[k] * f).toFixed(3)
    );
  const val = (n, k, a, b, st, u, again) =>
    kit.dial(
      n,
      a,
      b,
      st,
      u,
      () => S[k],
      v => {
        S[k] = v;
        keep();
        if (again) line();
      },
      () => FIRST[k]
    );

  const title = l =>
    Object.entries(l)
      .filter(([, q]) => !q.hide)
      .map(([k, q]) => [k, q.title]);
  const draw = () => kit.part('human', build);
  function build() {
    if (!M) return;
    box.replaceChildren();
    const go = (k, v) => {
      S[k] = v;
      keep();
      t = 0;
      show();
      draw();
    };
    const row = el('div', 'steps');
    cv = el('canvas', 'tline');
    cv.setAttribute('aria-label', 'Timeline. Drag to hold a moment');
    const drag = e => {
      const r = cv.getBoundingClientRect();
      paused = true;
      seek(((e.clientX - r.left) / r.width) * long());
    };
    cv.onpointerdown = e => {
      cv.setPointerCapture(e.pointerId);
      drag(e);
      cv.onpointermove = drag;
    };
    cv.onpointerup = () => {
      cv.onpointermove = null;
    };

    clockEl = el('p', 'mut');
    playEl = kit.btn('Pause', () => {
      paused = !paused;
      if (!paused && t >= long() - .01) seek(0);
    });
    row.append(
      playEl,
      kit.btn('One picture back', () => nudge(-1)),
      kit.btn('One picture on', () => nudge(1)),
      kit.btn('To the contact', () => {
        let at = 0;
        let all = [];
        for (const q of list()) {
          if (q.hit != null) all.push(at + S.wind);
          at += q.d;
        }
        if (all.length) {
          paused = true;
          seek((all.find(v => v > (wish ?? t) + .02) ?? all[0]) + .001);
        }
      })
    );

    if (!worn) {
      box.append(
        el('h3', '', 'What he does'),
        pick(
          Object.entries(SCENES).map(([k, q]) => [k, q[0]]),
          () => S.scene,
          v => go('scene', v),
          'seg many'
        ),
        cv,
        clockEl,
        row,
        pick(
          [[.1, '1/10'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']],
          () => S.rate,
          v => {
            S.rate = v;
            keep();
          }
        ),
        pick(
          [[true, 'Again and again'], [false, 'Once']],
          () => S.loop,
          v => {
            S.loop = v;
            keep();
            if (v) paused = false;
          }
        )
      );
    }

    box.append(
      el('h3', '', 'Ready stance'),
      pick(
        title(M.stances),
        () => S.stance,
        v => go('stance', v),
        'seg many'
      ),
      el('p', 'mut', M.stances[S.stance].about),
      ...(worn
        ? []
        : [
            pick(
              [['', 'One of him'], ['stances', 'All stances'], ['carries', 'Every way to carry']],
              () => S.line,
              v => go('line', v),
              'seg many'
            )
          ]),
      el('h3', '', 'Run'),
      pick(
        title(M.run.carry),
        () => S.carry,
        v => go('carry', v)
      ),
      el('p', 'mut', M.run.carry[S.carry].about),
      val('Move speed', 'speed', 150, 480, 5, ''),
      kit.btn(S.follow ? 'Camera follows him' : 'Camera stays', () => {
        S.follow = !S.follow;
        keep();
        draw();
      }),
      el('h3', '', 'Attack'),
      val('Wind up, until the contact', 'wind', .1, .7, .01, ' s', 1),
      val('Time between attacks', 'every', .4, 2, .01, ' s', 1),
      el('h3', '', 'Bat'),
      num('Length', 'batLong', 100, 180, 1, ''),
      num('Thickness', 'batWide', .6, 1.6, .02, ' x'),
      num('Bottom hand, up the handle', 'gripLow', 6, 30, .5, ''),
      num('Between the hands', 'gripGap', 8, 26, .5, ''),
      num('Fingers closed', 'close', 0, 1.6, .02, ''),
      el('h3', '', 'Satchel'),
      num('Further out', 'bagSide', -8, 12, .5, ''),
      num('Further forward', 'bagFront', -16, 16, .5, ''),
      num('Higher', 'bagHigh', -14, 14, .5, ''),
      num('How stiff it hangs', 'bagHz', .8, 5, .05, ''),
      num('How soon it settles', 'bagStop', .05, 1, .01, ''),
      el('h3', '', 'Feel of the motion'),
      num('Life while standing', 'idle', 0, 2, .05, ' x'),
      num('Body carries on when he stops', 'body', 0, 2.5, .05, ' x'),
      num('Heavy helmet', 'helmet', 0, 2.5, .05, ' x'),
      num('Heavy bat, stays behind when he turns', 'batHeavy', 0, 2, .05, ' x'),
      num('The bat sticks when it hits', 'bite', 0, .1, .001, ' s'),
      num('Into an attack', 'intoHit', .03, .3, .01, ' s'),
      num('Into the run', 'intoRun', .03, .5, .01, ' s'),
      num('Into standing', 'intoIdle', .03, .6, .01, ' s'),
      kit.btn('Copy my numbers', () => navigator.clipboard && navigator.clipboard.writeText(JSON.stringify(S))),
      kit.btn('All numbers as made', () => {
        Object.keys(S.set).forEach(k => delete S.set[k]);
        Object.assign(S, { wind: FIRST.wind, every: FIRST.every, speed: FIRST.speed });
        keep();
        draw();
      })
    );
    line();
  }

  /* the player's own champion, drawn by world.js, in the stance and with the numbers picked here */
  const dress = {
    get stance() {
      return S.stance;
    },
    get carry() {
      return S.carry;
    },
    get set() {
      return S.set;
    },
    face: () => o.face(),
    scale: () => o.scale()
  };
  o.W3.dress(key, dress);

  function wear(on) {
    worn = on || null;
    if (on) {
      o.W3.guest(null);
      draw();
    } else {
      show();
      draw();
    }
  }

  return {
    box,
    show,
    draw,
    wear,
    setNumber(k, v) {
      S.set[k] = v;
      keep();
    },
    ready,
    get on() {
      return !!worn;
    },
    get sims() {
      return sims;
    },
    seek,
    nudge,
    state: S,
    get t() {
      return t;
    },
    set paused(v) {
      paused = v;
    },
    focus: () => (S.follow && sims.length === 1 && sims[0].H ? [sims[0].x, sims[0].y] : null),
    wide: () => (sims.length > 1 ? 1 + .9 * (sims.length - 1) : 1)
  };
};
