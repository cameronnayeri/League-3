'use strict';

/* The champions page, /?effects, from Workshop in the menu. The real game with one champion and one dummy, repeating one ability,
   or played by hand: a click on the ground or a key takes over,
   and next to it everything about how hits feel (feel() in panel.js, numbers in juice.js).
   Nothing is drawn here: it presses the keys and holds the camera, so what you see is exactly what a match shows.
   c is what game.js lends it: w, me, ask, feel(), spot() where the champion is, look(x, y, distance, ...), speed(n), and for the effects library react(event), mark(spot) and pick(champion). Call step() every picture. */
window.Show = c => {
  const { el } = c;
  const S = { key: c.me.key, what: 'q', far: 1, rate: 1, play: true };
  const MOVES = [['run', 'Run'], ['a', 'Attack'], ['q', 'Q'], ['w', 'W'], ['e', 'E'], ['r', 'R'], ['all', 'All']];
  const LONG = { run: 4.4, a: 2.4, q: 1.9, w: 2.2, e: 2.2, r: 4.6 }; // seconds before it starts over
  const street = { x: c.w.map.pad0.x + 620, y: 0 }; // the open square in front of the fountain
  let dummy = null;
  let start = 0;
  let done = 0;
  let turn = 0;
  let now = 'q';
  let extra = [];
  let rings = false;

  for (const a of ['waves', 'jungle', 'towers']) c.ask({ k: 'pt', a, v: false });
  c.ask({ k: 'pt', a: 'fog', v: true });

  const put = (u, x, y) => {
    u.x = u.px = x;
    u.y = u.py = y;
  };

  function ready() {
    const me = c.me;
    script = null; // a scene that was still running was for the champion before
    if (dummy) c.w.leave(dummy);
    for (const d of extra) c.w.leave(d.u);
    extra = [];
    c.ask({ k: 'pt', a: 'level', n: 18 });
    c.ask({ k: 'pt', a: 'god', v: true });

    for (let i = 0; i < 18; i++) {
      for (const k of 'rqwe') {
        if (c.w.canRank(me, k)) {
          me.pts--;
          me.rank[k]++;
        }
      }
    }

    c.ask({ k: 'pt', a: 'free', v: S.play });
    dummy = c.w.hack.dummy(street.x + 300, street.y, me.key === 'eon' ? 'clobber' : 'eon');
    again();
  }
  const apart = () => (c.me.key === 'clobber' ? (now === 'e' ? 300 : 165) : 330);
  function again() {
    const me = c.me;
    const order = ['a', 'q', 'w', 'e', 'r'];
    now = S.what === 'all' ? order[turn++ % order.length] : S.what;
    put(me, street.x - (now === 'run' ? 380 : 0), street.y);
    put(dummy, street.x + apart(), street.y + (now === 'run' ? 420 : 0));
    dummy.post = { x: dummy.x, y: dummy.y };
    dummy.max = dummy.hp = 5000;
    Object.assign(dummy, { knock: null, stun: 0, up: 0, slow: 0, burn: null, marks: null, wetT: 0, revT: 0, ghT: 0, snQ: null, snE: null, dead: false });
    Object.assign(me, { order: null, path: null, dash: null, cast: null, wind: null, sbuf: null, fx: 1, fy: 0, st: 0, stT: 0, qT: 0, qG: 0, rG: 0, inv: 0, atk: 0 });
    for (const k of 'qwer') me.cd[k] = 0;
    c.w.zones.length = c.w.shots.length = 0;
    start = c.w.t;
    done = 0;
  }
  const press = k => c.w.send('me', { k, x: dummy.x, y: dummy.y, let: { x: dummy.x, y: dummy.y } }); // let: a key that is held comes up at once
  /* by hand, or back to repeating. Cooldowns are nearly gone while playing by hand */
  function hand(v) {
    if (S.play === v) return;
    S.play = v;
    c.ask({ k: 'pt', a: 'free', v });
    if (!v) {
      script = null;
      again();
    }
    for (const f of paints) f();
  }
  function pick(v) {
    calmDown();
    if (S.play) return v === 'a' ? c.w.send('me', { k: 'attack', id: dummy.id }) : press(v); // once, at the dummy
    S.what = v;
    turn = 0;
    again();
  }
  /* what to press and when, in seconds after it starts */
  function plan() {
    const key = c.me.key;
    const go = x => () => c.w.send('me', { k: 'move', x: street.x + x, y: street.y });
    if (now === 'run')
      return [
        [.1, go(480)],
        [2.2, go(-380)]
      ];
    if (now === 'a') return [[.3, () => c.w.send('me', { k: 'attack', id: dummy.id })]];

    // as if the uppercut or the Haymaker had just hit
    if (key === 'clobber' && now === 'r') {
      return [
        [
          .3,
          () => {
            dummy.rBy = c.me;
            dummy.rT = 2;
            press('r');
          }
        ]
      ];
    }

    // the jab, the hook, then the uppercut
    if (key === 'clobber' && now === 'q') {
      return [
        [.3, () => press('q')],
        [.4, () => c.w.send('me', { k: 'attack', id: dummy.id })],
        [2.1, () => press('q')],
        [3.9, () => press('q')]
      ];
    }
    if (key === 'snorkel' && now === 'q') {
      return [
        [.3, () => press('q')],
        [1, () => press('q')]
      ];
    }
    // the net throws her back, then the big attack from where she stands
    if (key === 'snorkel' && now === 'e') {
      return [
        [.3, () => press('e')],
        [1.1, () => c.w.send('me', { k: 'attack', id: dummy.id })],
        [2, () => c.w.send('me', { k: 'stop' })]
      ];
    }
    if (key === 'snorkel' && now === 'r') {
      return [
        [.3, () => press('r')],
        [1.3, () => press('r')],
        [2.3, () => press('r')]
      ];
    }
    if (key === 'smokey' && now === 'w') {
      return [
        [.3, () => press('w')],
        [1.5, () => press('q')]
      ];
    } // oil, then lit
    if (key === 'tarot' && now === 'q') { const i = c.taShow = ((c.taShow ?? -1) + 1) % 5; return [[.3, () => { c.me.cd.q = 0; c.w.send('me', { k: 'q', x: dummy.x, y: dummy.y }); }], [.35 + c.me.def.kit.qStep * i, () => c.w.send('me', { k: 'let', a: 'q', x: dummy.x, y: dummy.y, n: i })]]; } // the next card every time
    if (key === 'tarot' && now === 'r') return [[.3, () => press('r')], ...[0, 1, 2, 3, 4].map(i => [.7 + i * .5, () => c.w.send('me', { k: 'q', x: c.me.x + (dummy.x - c.me.x) * (.3 + i * .25), y: c.me.y + (dummy.y - c.me.y) * (.3 + i * .25) })])];
    if (key === 'tarot' && now === 'e') return [[.3, () => press('e')], [.9, () => press('e')]]; // two cards
    // catches his boulder and smashes it on
    if (key === 'boulder' && now === 'e') return [[.3, () => press('q')], [.75, () => press('e')]];
    return [[.3, () => press(now)]];
  }
  const lasts = () =>
    c.me.key === 'clobber' && now === 'q' ? 5 : c.me.key === 'tarot' && 'qr'.includes(now) ? (now === 'q' ? 4.4 : 7) : c.me.key === 'smokey' && now === 'w' ? 4.4 : LONG[now];

  /* ---------- the panel ---------- */
  const box = el('div', 'pn');
  box.id = 'show';
  const paints = [];
  const seg = (list, get, set, cls = 'seg') => {
    const row = el('div', cls);
    const paint = () => {
      for (const b of row.children) b.classList.toggle('on', b.value === String(get()));
    };
    for (const [v, name] of list) {
      const b = el('button', '');
      b.value = v;

      if (cls === 'faces') {
        const i = el('i', 'face');
        i.style.backgroundImage = `url(${window.at(`assets/face/${v}.jpg`)})`;
        b.append(i);
      }

      b.append(name);

      b.onclick = () => {
        b.blur();
        set(v);
        paint();
      };

      row.append(b);
    }
    paint();
    paints.push(paint);
    return row;
  };
  const top = el('h2', 'ph', 'Workshop');
  const back = el('a', 'x', 'Back to the menu');
  back.href = '/#bathhouse';
  top.append(back);
  const body = el('div', 'in');
  /* ---------- how each ability looks: sliders for the shader effects in vfx.js ---------- */
  const kit = c.feel();
  const layers = el('div', 'layers');
  function drawLayers() {
    kit.again();
    layers.replaceChildren();
    if (c.me.key === 'eon') eonQ();
    // the sliders of this champion if there are any, otherwise all of them
    const name = c.me.def.name;
    const own = window.FX && FX.list.some(t => t.group.startsWith(name));
    layers.append(el('h3', '', 'Effects'), ...kit.effects(own ? name : ''));
  }
  function eonQ() {
    layers.append(el('h3', '', 'How the Q looks'));
    layers.append(el('p', 'mut', 'Stays in this browser. Copy, at the bottom, takes these too.'));
    for (const [k, n, a, b, st] of Vfx.QLIST) {
      layers.append(
        kit.dial(
          n,
          a,
          b,
          st,
          '',
          () => Vfx.Q[k],
          v => Vfx.set(k, v),
          () => Vfx.Q0[k]
        )
      );
    }

    for (const [k, n] of Vfx.COLOURS) {
      const l = el('label', 'chk', n);
      const i = el('input');
      i.type = 'color';
      i.value = Vfx.Q[k];
      i.oninput = () => Vfx.set(k, i.value);
      l.prepend(i);
      layers.append(l);
    }

    layers.append(
      kit.btn('Put back the approved look', () => {
        Vfx.reset();
        drawLayers();
      })
    );
  }

  /* ---------- Gimbal: a test layout, controls and what the rules are doing ---------- */
  const gimbal = el('div', 'layers');
  const read = el('pre', 'mut');

  read.style.cssText = 'white-space:pre-wrap;font:12px/1.5 monospace;margin:4px 0';

  // a line to shoot through, one on each side for the arm, one to knock into a Q field, one that walks
  function layout() {
    drill = null;
    hand(true);
    for (const d of extra) c.w.leave(d.u);
    extra = [];
    const me = c.me;
    const x0 = street.x;
    const y0 = street.y;
    put(me, x0, y0);
    Object.assign(me, { fx: 1, fy: 0, order: null, path: null });
    put(dummy, x0 + 440, y0);
    dummy.post = { x: dummy.x, y: dummy.y };
    for (const [name, dx, dy, walk, key] of [['Line 1', 220, 0], ['Line 2', 330, 0], ['Left', 0, -280, 0, 'smokey'], ['Right', 0, 280, 0, 'snorkel'], ['Field', 200, 250], ['Walker', 300, -330, 1]]) {
      // Left and Right are other champions, to see his size beside them
      const u = c.w.hack.dummy(x0 + dx, y0 + dy, key || 'eon');
      u.max = u.hp = 5000;
      if (walk) u.mode = 'walk';
      extra.push({ name, u });
    }
    c.w.zones.length = c.w.shots.length = 0;
  }
  /* Gimbal's motion: the sliders that matter, and scripted moves that play the same way every time, to compare settings */
  const ANIM0 = { ...GimbalAnim.ANIM };
  const ANIMDIALS = [['size', 'How big he is drawn (1 is as he was made)', .85, 1, .01], ['stabHz', 'Held muzzle, spring (Hz)', .5, 8, .1], ['stabZeta', 'Held muzzle, damping', .3, 1, .01], ['stabMax', 'Held muzzle, most it lags', 10, 150, 1],
    ['aimHz0', 'Aim at 0 emitters (Hz)', 1, 15, .1], ['aimHz6', 'Aim at 6 emitters (Hz)', 1, 15, .1], ['kick', 'Recoil, units back', 0, 40, .5], ['kickPitch', 'Recoil, degrees up', 0, 20, .5],
    ['settle', 'Recoil settles in this share of a shot', .2, 1, .01], ['kickZeta', 'Recoil damping', .2, 1, .01], ['steerTime', 'Wheel steering, seconds for 90 degrees', .02, .4, .01], ['hdHz', 'Chassis heading, following travel (Hz)', .1, 2, .05], ['hdFight', 'Chassis heading in a fight (Hz)', .05, 2, .05], ['susp', 'Suspension strength', 0, 3, .05],
    ['kickIn', 'Recoil, share that folds the elbow', 0, .8, .01], ['kickRise', 'Recoil, seconds to full kick (0 is a push)', 0, .1, .005], ['kickHold', 'Recoil, seconds held back', 0, .1, .005], ['kickMax', 'Recoil, most it can pile up', 20, 90, 1],
    ['aimRate', 'Head, top turn speed on a target (degrees a second)', 120, 1500, 10], ['retain', 'Head, seconds it keeps aiming after a target is gone', 0, 1.5, .05]];
  let script = null;
  const MOVER = 'R: two enemies, while moving';
  const at = (x, y) => c.w.send('me', { k: 'move', x: street.x + x, y: street.y + y });
  const hit = t => c.w.send('me', { k: 'attack', id: t.id });
  const cast = k => c.w.send('me', { k, x: dummy.x, y: dummy.y });

  // only the target and the two side dummies stay
  function scene(em) {
    layout();
    for (const d of extra) if (!/Left|Right/.test(d.name)) c.w.leave(d.u);
    extra = extra.filter(d => /Left|Right/.test(d.name));
    Object.assign(c.me, { em, emA: 0, emIdle: 0, emDrop: 0, sen: 0, stun: 0, up: 0, fin: null, due: null, ovArm: 0 });
    for (const k of 'qwer') c.me.cd[k] = 0;
  }
  // only the target
  function alone(em) {
    scene(em);
    for (const d of extra) c.w.leave(d.u);
    extra = [];
  }
  /* more enemies for the lock-on scenes, around the target. Minions stand still, hit nothing and go when the scene changes */
  const champ = (name, dx, dy, key) => {
    const u = c.w.hack.dummy(dummy.x + dx, dummy.y + dy, key || 'clobber');
    u.max = u.hp = 5000;
    u.post = { x: u.x, y: u.y };
    extra.push({ name, u });
    return u;
  };

  const minion = (dx, dy, team, hp) => {
    const K = c.w.num.MINION.melee;
    const x = dummy.x + dx;
    const y = dummy.y + dy;
    const u = c.w.unit({ kind: 'minion', type: 'melee', k: K, team, x, y, r: K.r, max: hp, ad: 0, range: K.range, lane: 0, pts: [{ x, y }, { x, y }], i: 1, side: 0 });
    u.hp = hp;
    extra.push({ name: 'Minion', u });
    return u;
  };

  // the new kit picks its side by itself
  const isNew = () => c.me.key === 'gimbal' && c.me.def.kit.kitNew === 2;
  const reachE = () => c.me.def.kit[isNew() ? 'neReach' : 'eReach'];
  const aimE = (dx, dy, s) =>
    c.w.send('me', {
      k: 'e',
      x: street.x + dx,
      y: street.y + dy,
      ...(isNew() ? {} : { a: Math.atan2(street.y + dy - c.me.y, street.x + dx - c.me.x), s })
    });
  const stand = (dx, dy) => {
    put(dummy, street.x + dx, street.y + dy);
    dummy.post = { x: dummy.x, y: dummy.y };
  };
  const fresh = () => {
    for (const k of 'qwer') c.me.cd[k] = 0;
  };

  const aimW = (dx, dy) => c.w.send('me', { k: 'w', x: street.x + dx, y: street.y + dy });
  const fired = () => ((c.me.fired || []).length ? c.me.fired[c.me.fired.length - 1] : -1);
  const aimR = (dx, dy) => c.w.send('me', { k: 'r', x: street.x + dx, y: street.y + dy });
  const SCRIPTS = {
    /* the new kit. These start over by themselves, the last line says when */
    'New: Q through a minion into a champion': () => {
      alone(4);
      stand(640, 0);
      const m = minion(-340, 0, 1, 9000);
      return [
        [.5, () => cast('q')],
        [.5, () => hit(m)],
        [1, () => c.w.send('me', { k: 'stop' })],
        [2.4, () => {}]
      ];
    },
    'New: Q through two champions': () => {
      alone(4);
      stand(400, 0);
      champ('Behind', 240, 15, 'smokey');
      return [
        [.5, () => cast('q')],
        [.5, () => hit(dummy)],
        [1, () => c.w.send('me', { k: 'stop' })],
        [2.4, () => {}]
      ];
    },
    'New: E carries a diver onto a second enemy, then Q': () => {
      alone(4);
      stand(70, 230);
      champ('Second', 330, -230, 'smokey');
      return [
        [.6, () => aimE(400, 0)],
        [.75, () => cast('q')],
        [1.05, () => hit(dummy)],
        [1.7, () => c.w.send('me', { k: 'stop' })],
        [3, () => {}]
      ];
    },
    'New: E, then W: stuck': () => {
      alone(3);
      stand(120, 240);
      return [
        [.6, () => aimE(400, 0)],
        [.7, () => aimW(500, 0)],
        [3.4, () => {}]
      ];
    },
    'New: W, then E: stuck': () => {
      alone(3);
      stand(120, 240);
      return [
        [.5, () => aimW(500, 0)],
        [1.3, () => aimE(400, 0)],
        [3.4, () => {}]
      ];
    },
    'New: R, the sixth wide laser and the last shot': () => {
      alone(6);
      stand(400, 0);
      champ('Behind', 330, 10, 'smokey');
      return [
        [.4, () => aimR(400, 0)],
        [.5, () => hit(dummy)],
        [4.2, () => aimR(600, 0)],
        [4.3, () => c.w.send('me', { k: 'stop' })],
        [6, () => {}]
      ];
    },
    'Drive, strafe, reverse, turn': () => {
      scene(0);
      const L = [
        [.3, () => at(380, 0)],
        [1.8, () => at(100, 0)],
        [3, () => at(100, 330)],
        [4.3, () => at(100, 0)],
        [5.5, () => at(330, 230)]
      ];

      for (let i = 0; i < 6; i++) L.push([6.8 + i * .25, () => at(i % 2 ? 330 : 250, 230)]);

      L.push([8.6, () => at(-420, -300)]);
      return L;
    },
    'Ramp to six, then keep firing': () => {
      scene(0);
      return [[.3, () => hit(dummy)]];
    },
    'Orb walk around the target': () => {
      scene(6);
      const L = [[.2, () => hit(dummy)]];
      for (let i = 0; i < 24; i++) {
        const a = Math.PI + .3 * Math.sin(i * .7) + (i % 2 ? .22 : -.22);
        const r = 400;
        L.push(
          [
            .5 + i * .4,
            () =>
              c.w.send('me', {
                k: 'move',
                x: dummy.x + Math.cos(a) * r,
                y: dummy.y + Math.sin(a) * r + (i % 4 < 2 ? 60 : -60)
              })
          ],
          [.5 + i * .4 + .22, () => hit(dummy)]
        );
      }
      return L;
    },
    'Strafe while firing': () => {
      scene(6);
      const L = [[.2, () => hit(dummy)]];
      for (let i = 0; i < 20; i++) {
        L.push(
          [.5 + i * .4, () => at(0, i % 6 < 3 ? 50 + 50 * (i % 3) : 150 - 50 * (i % 3))],
          [.5 + i * .4 + .22, () => hit(dummy)]
        );
      }
      return L;
    },
    'Attack, then Q at once': () => {
      scene(6);
      let n0 = -1;
      return [
        [
          .3,
          () => {
            n0 = fired();
            hit(dummy);
          }
        ],
        [
          [() => fired() !== n0 && n0 !== -2],
          () => {
            n0 = -2;
            cast('q');
          }
        ],
        [
          3,
          () => {
            n0 = fired();
            hit(dummy);
          }
        ],
        [
          [() => fired() !== n0 && n0 !== -2],
          () => {
            n0 = -2;
            cast('q');
          }
        ]
      ];
    },
    'Attack, E, attack, walk off': () => {
      scene(6);
      return [
        [.2, () => hit(dummy)],
        [1.3, () => cast('e')],
        [1.5, () => at(-250, 120)],
        [2.2, () => hit(dummy)],
        [3.6, () => cast('e')],
        [4.4, () => hit(dummy)],
        [5.6, () => at(-700, 0)]
      ];
    },
    'Retreat while firing, then lose the target': () => {
      scene(6);
      const L = [[.2, () => hit(dummy)]];
      for (let i = 0; i < 8; i++) {
        L.push([.8 + i * .45, () => at(-120 - 70 * i, i % 2 ? 40 : -40)], [.8 + i * .45 + .25, () => hit(dummy)]);
      }
      L.push([4.6, () => at(-1100, 0)], [7.5, () => hit(dummy)]);
      return L;
    },
    'R, then Q in R, then W': () => {
      scene(6);
      let n0 = -1;
      return [
        [.2, () => hit(dummy)],
        [1.2, () => cast('r')],
        [1.6, () => hit(dummy)],
        [
          3.2,
          () => {
            n0 = fired();
          }
        ],
        [
          [() => n0 !== -1 && fired() !== n0 && n0 !== -2],
          () => {
            n0 = -2;
            cast('q');
          }
        ],
        [5, () => cast('w')],
        [6, () => hit(dummy)]
      ];
    },
    'Whole kit': () => {
      scene(0);
      let n0 = -1;
      return [
        [.2, () => hit(dummy)],
        [
          3.5,
          () => {
            n0 = fired();
          }
        ],
        [
          [() => n0 !== -1 && fired() !== n0 && n0 !== -2],
          () => {
            n0 = -2;
            cast('q');
          }
        ],
        [4.6, () => at(-200, 150)],
        [5.2, () => hit(dummy)],
        [6.2, () => cast('w')],
        [7, () => hit(dummy)],
        [8, () => cast('e')],
        [8.9, () => hit(dummy)],
        [9.8, () => cast('r')],
        [10.3, () => hit(dummy)],
        [12, () => cast('q')],
        [13.5, () => at(-500, -100)]
      ];
    },
    /* basic attack scenes (stage 3B) */
    'Basic attacks: fire toward the camera': () => {
      scene(6);
      put(dummy, street.x + 110, street.y - 420);
      dummy.post = { x: dummy.x, y: dummy.y };
      return [[.3, () => hit(dummy)]];
    },
    'Basic attacks: ramp, then orb walk': () => {
      scene(0);
      const L = [[.3, () => hit(dummy)]];
      for (let i = 0; i < 8; i++) {
        const a = Math.PI + (i % 2 ? .35 : -.35);
        const r = 420;
        L.push(
          [
            4.2 + i * .45,
            () =>
              c.w.send('me', {
                k: 'move',
                x: dummy.x + Math.cos(a) * r,
                y: dummy.y + Math.sin(a) * r + (i % 4 < 2 ? 70 : -70)
              })
          ],
          [4.2 + i * .45 + .25, () => hit(dummy)]
        );
      }
      return L;
    },
    'Basic attacks: very close, then far': () => {
      scene(6);
      put(dummy, street.x + 150, street.y);
      dummy.post = { x: dummy.x, y: dummy.y };
      return [
        [.3, () => hit(dummy)],
        [
          2.5,
          () => {
            put(dummy, street.x + 640, street.y + 60);
            dummy.post = { x: dummy.x, y: dummy.y };
          }
        ],
        [2.55, () => hit(dummy)]
      ];
    },
    /* passive and Q scenes (stage 3C). Facing the camera unless it says from behind */
    ...Object.fromEntries(
      [0, 1, 3, 6].map(n => [
        `Overload: Q with ${n} emitters`,
        () => {
          scene(n);
          put(dummy, street.x + 110, street.y - 420);
          dummy.post = { x: dummy.x, y: dummy.y };
          return [
            [.2, () => cast('q')],
            [.25, () => hit(dummy)]
          ];
        }
      ])
    ),
    'Overload: Q waits and runs out': () => {
      scene(6);
      put(dummy, street.x + 110, street.y - 420);
      dummy.post = { x: dummy.x, y: dummy.y };
      return [[.3, () => cast('q')]];
    },
    'Overload: Q up close': () => {
      scene(6);
      put(dummy, street.x + 150, street.y - 60);
      dummy.post = { x: dummy.x, y: dummy.y };
      return [
        [.2, () => cast('q')],
        [.25, () => hit(dummy)]
      ];
    },
    'Overload: Q from behind': () => {
      scene(6);
      put(dummy, street.x + 110, street.y + 420);
      dummy.post = { x: dummy.x, y: dummy.y };
      return [
        [.2, () => cast('q')],
        [.25, () => hit(dummy)]
      ];
    },
    /* W and E. aimW and aimE: toward a spot beside the street's middle (dx, dy). side: 1 counterclockwise, -1 clockwise */
    /* R. The same moves every time, to compare the looks */
    ...(() => {
      const go = () => cast('r');
      const sit = (dx, dy) => {
        for (const d of extra) c.w.leave(d.u);
        extra = [];
        stand(dx, dy);
      };
      const line = () => {
        champ('Behind 1', 180, 10, 'smokey');
        champ('Behind 2', 370, -15, 'snorkel');
        champ('Beside', 120, 190, 'nue');
      };

      return {
        'R: from no emitters up to six': () => {
          scene(0);
          sit(400, 0);
          return [
            [.2, go],
            [.5, () => hit(dummy)]
          ];
        },
        'R: at six, keep firing': () => {
          scene(6);
          sit(400, 0);
          return [
            [.2, go],
            [.6, () => hit(dummy)]
          ];
        },
        'R: through a line of enemies': () => {
          scene(6);
          sit(330, 0);
          line();
          return [
            [.2, go],
            [.6, () => hit(dummy)]
          ];
        },
        [MOVER]: () => {
          scene(6);
          sit(400, 0);
          champ('Behind', 160, 0, 'smokey');
          const L = [[.2, go]];
          for (let i = 0; i < 6; i++) {
            L.push([.56 + i * .4, () => hit(dummy)], [.66 + i * .4, () => at(0, i % 4 < 2 ? 90 : -90)]);
          }
          return L;
        },
        'R: empowered, Q in R': () => {
          scene(6);
          sit(400, 0);
          champ('Behind', 160, 0, 'smokey');
          champ('Beside', 60, 72, 'nue');
          return [
            [.2, go],
            [.56, () => hit(dummy)],
            [
              1.3,
              () => {
                fresh();
                cast('q');
              }
            ],
            [
              1.9,
              () => {
                fresh();
                cast('q');
              }
            ],
            [2.7, () => at(0, 160)]
          ];
        },
        'R: orb walking': () => {
          scene(6);
          sit(0, 0);
          stand(420, 0);
          const L = [
            [.2, go],
            [.5, () => hit(dummy)]
          ];
          for (let i = 0; i < 13; i++) {
            L.push(
              [.85 + i * .4, () => at(30 + 50 * Math.sin(i), i % 4 < 2 ? 130 : -130)],
              [.85 + i * .4 + .21, () => hit(dummy)]
            );
          }
          return L;
        },
        'R: attack, then Q at once': () => {
          scene(6);
          sit(380, 0);
          let n0 = -1;
          const q = t => [
            [
              t,
              () => {
                n0 = fired();
              }
            ],
            [
              [() => n0 !== -1 && n0 !== -2 && fired() !== n0],
              () => {
                n0 = -2;
                cast('q');
              }
            ]
          ];
          return [
            [.2, go],
            [.5, () => hit(dummy)],
            ...q(1.4),
            [
              2.6,
              () => {
                fresh();
              }
            ],
            ...q(2.7),
            [
              4,
              () => {
                fresh();
              }
            ],
            ...q(4.1)
          ];
        },
        'R: very close, firing down': () => {
          scene(6);
          sit(95, 10);
          line();
          return [
            [.2, go],
            [.6, () => hit(dummy)]
          ];
        },
        'R: opens and closes, no shots': () => {
          scene(3);
          sit(700, 300);
          return [[.3, go]];
        },
        'R: W standing, W driving': () => {
          scene(3);
          sit(420, 0);
          return [
            [.3, () => aimW(500, 0)],
            [
              2.6,
              () => {
                fresh();
                at(0, 260);
              }
            ],
            [2.8, () => aimW(500, 150)]
          ];
        },
        'R: with W and E in it': () => {
          scene(6);
          sit(300, 0);
          return [
            [.2, go],
            [.5, () => hit(dummy)],
            [1.6, () => aimW(500, 60)],
            [2.2, () => hit(dummy)],
            [3.2, () => aimE(300, 0, 1)],
            [3.8, () => hit(dummy)],
            [
              5.9,
              () => {
                fresh();
                aimW(500, 0);
              }
            ],
            [7, () => hit(dummy)]
          ];
        }
      };
    })(),
    /* the longer reach. kite: shoot, drive on, shoot, at the pace he has. away: where to, for every shot. chase: the
       target drives after him at this speed */
    ...(() => {
      const kite = (t0, n, away, who = () => dummy, step = .4) => {
        const L = [];
        for (let i = 0; i < n; i++) {
          L.push(
            [t0 + i * step, () => hit(who(i))],
            [
              t0 + i * step + .1,
              () => {
                const [x, y] = away(i);
                at(x, y);
              }
            ]
          );
        }
        return L;
      };
      const chase = (T, v, from = 430) => {
        const L = [];
        let x = from;
        for (let i = 0; i < T * 60; i++) {
          L.push([
            .5 + i / 60,
            () => {
              const d = Math.hypot(c.me.x - dummy.x, c.me.y - dummy.y);
              if (d > 330) {
                const s = v / 60;
                put(dummy, dummy.x + ((c.me.x - dummy.x) / d) * s, dummy.y + ((c.me.y - dummy.y) / d) * s);
                dummy.post = { x: dummy.x, y: dummy.y };
              }
            }
          ]);
        }
        return L;
      };

      return {
        'Reach: back from somebody who stands still': () => {
          scene(6);
          stand(330, 0);
          return [...kite(.4, 9, () => [-900, 0]), [4.2, () => at(-900, 0)]];
        },
        'Reach: kiting somebody who follows': () => {
          scene(6);
          stand(450, 0);
          return [...chase(7, 165), ...kite(.4, 16, i => [-1500, i % 4 < 2 ? 60 : -60])];
        },
        'Reach: slantwise and sideways': () => {
          scene(6);
          stand(430, 0);
          return [...kite(.4, 5, () => [-300, 420]), ...kite(2.6, 5, i => [-160, i % 2 ? 300 : 100])];
        },
        'Reach: back, then in again': () => {
          scene(6);
          stand(400, 0);
          return [
            ...kite(.4, 3, () => [-500, 0]),
            [1.7, () => at(300, 0)],
            [2.5, () => at(-500, 0)],
            [3, () => hit(dummy)]
          ];
        },
        'Reach: two in different directions': () => {
          scene(6);
          stand(420, -190);
          const o = champ('Other', 0, 380, 'smokey');
          return [
            ...kite(.4, 4, () => [-700, 0]),
            [2.1, () => hit(o)],
            ...kite(
              3.2,
              4,
              () => [-700, 0],
              () => o
            )
          ];
        },
        'Reach: three close together, the next one after a kill': () => {
          scene(6);
          stand(430, 60);
          const a = champ('Close by', 60, 90, 'smokey');
          minion(-10, -110, 1, 150);
          const m = extra[extra.length - 1].u;
          return [
            ...kite(
              .4,
              3,
              () => [-700, 0],
              () => m
            ),
            [1.75, () => hit(dummy)],
            ...kite(2.2, 3, () => [-700, 0]),
            ...kite(
              3.5,
              3,
              () => [-700, 0],
              () => a
            )
          ];
        },
        'Reach: losing the lock': () => {
          scene(6);
          stand(400, 0);
          return [
            ...kite(.4, 4, () => [-700, 0]),
            [1.95, () => at(-700, 0)],
            [4.4, () => at(-60, 0)],
            [5.4, () => hit(dummy)]
          ];
        },
        'Reach: they step just out of it, again and again': () => {
          scene(6);
          stand(430, 0);
          const L = [...kite(.4, 3, () => [-700, 0])];
          for (let i = 0; i < 5; i++) {
            L.push(
              [
                1.6 + i * .8,
                () => {
                  const r = c.w.rangeTo(c.me, dummy) + c.me.r + dummy.r + 14;
                  put(dummy, c.me.x + r, c.me.y);
                  dummy.post = { x: dummy.x, y: dummy.y };
                  hit(dummy);
                }
              ],
              [2.15 + i * .8, () => at(c.me.x - street.x - 60, 0)]
            );
          }
          return L;
        },
        'Reach: chase them, then back off as they turn on him': () => {
          scene(6);
          stand(430, 0);
          const L = [[.3, () => hit(dummy)]];
          for (let i = 0; i < 66; i++) {
            L.push([
              .5 + i / 60,
              () => {
                put(dummy, dummy.x + 4.4, dummy.y);
                dummy.post = { x: dummy.x, y: dummy.y };
              }
            ]);
          }

          for (let i = 0; i < 5; i++) L.push([.7 + i * .25, () => hit(dummy)]);

          for (let i = 0; i < 160; i++) {
            L.push([
              2 + i / 60,
              () => {
                put(dummy, dummy.x - 4.4, dummy.y);
                dummy.post = { x: dummy.x, y: dummy.y };
              }
            ]);
          }
          return [...L, ...kite(2, 7, () => [-1200, 0])];
        },
        'R: shooting somebody he drives through': () => {
          scene(6);
          stand(330, 0);
          return [[.3, () => cast('r')], [.45, () => hit(dummy)], ...kite(.9, 11, () => [700, 40])];
        },
        'Reach: a whole fight': () => {
          scene(6);
          stand(430, 0);
          return [
            ...chase(9.4, 290),
            ...kite(.4, 5, i => [-1700, i % 4 < 2 ? 70 : -70]),
            [
              2.4,
              () => {
                fresh();
                cast('q');
              }
            ],
            [2.45, () => hit(dummy)],
            [2.6, () => at(-1700, 0)],
            [2.95, () => c.w.send('me', { k: 'stop' })],
            [
              3,
              () => {
                fresh();
                c.w.send('me', { k: 'w', x: dummy.x, y: dummy.y });
              }
            ],
            ...kite(3.85, 2, () => [-1700, 60]),
            [4.6, () => c.w.send('me', { k: 'stop' })],
            [
              4.7,
              () => {
                fresh();
                c.w.send('me', {
                  k: 'e',
                  x: dummy.x,
                  y: dummy.y,
                  a: Math.atan2(dummy.y - c.me.y, dummy.x - c.me.x),
                  s: 1
                });
              }
            ],
            [
              5.25,
              () => {
                fresh();
                cast('r');
              }
            ],
            ...kite(5.35, 4, i => [-1900, i % 4 < 2 ? 70 : -70]),
            [
              7,
              () => {
                fresh();
                cast('q');
              }
            ],
            ...kite(7.05, 5, () => [-2100, 0])
          ];
        }
      };
    })(),
    /* everything he has, one after the other, the way a fight goes */
    'Everything: a whole fight': () => {
      scene(2);
      stand(380, 0);
      champ('Second', 60, -190, 'smokey');
      champ('Third', 210, 40, 'clobber');
      const L = [
        [.2, () => hit(dummy)],
        [1.15, () => at(20, 70)],
        [1.35, () => hit(dummy)],
        [
          1.95,
          () => {
            fresh();
            cast('q');
          }
        ],
        [
          2.45,
          () => {
            fresh();
            aimW(520, -20);
          }
        ],
        [2.6, () => at(-20, -40)],
        [
          3.15,
          () => {
            fresh();
            aimE(300, -150, 1);
          }
        ],
        [3.75, () => hit(dummy)],
        [
          4.3,
          () => {
            fresh();
            cast('r');
          }
        ]
      ];

      for (let i = 0; i < 4; i++) {
        L.push([4.65 + i * .4, () => hit(dummy)], [4.8 + i * .4, () => at(0, i % 2 ? -60 : 70)]);
      }
      L.push(
        [
          6.3,
          () => {
            fresh();
            cast('q');
            hit(dummy);
          }
        ],
        [7.05, () => at(10, 0)],
        [
          7.25,
          () => {
            fresh();
            aimW(520, 40);
          }
        ],
        [7.75, () => hit(dummy)],
        [
          8.5,
          () => {
            fresh();
            cast('q');
          }
        ],
        [9.1, () => at(-160, 60)]
      );
      return L;
    },
    'Meltdown: through two enemies': () => {
      scene(3);
      stand(330, 30);
      champ('Second', 210, -40, 'smokey');
      return [[.3, () => aimW(500, 0)]];
    },
    'Meltdown: while driving across': () => {
      scene(3);
      stand(380, 0);
      return [
        [.1, () => at(0, -300)],
        [.4, () => aimW(500, -100)],
        [.9, () => at(0, 200)]
      ];
    },
    'Meltdown: stopped halfway': () => {
      scene(3);
      stand(480, 0);
      return [
        [.3, () => aimW(500, 0)],
        [
          .58,
          () => {
            c.me.stun = .5;
          }
        ]
      ];
    },
    /* E's reach: the same three swings whatever the slider says. The three stand just inside reach, just outside it,
       and close in */
    'E: one swing, at the edge of his reach': () => {
      scene(3);
      const R = c.me.def.kit.eReach;
      stand(R + dummy.r - 12, 0);
      champ('Too far', 100, 130, 'smokey');
      champ('Close', 190 - R - dummy.r, -40, 'snorkel');
      return [[.4, () => aimE(300, 0, 1)]];
    },
    'E: all round, one after the other': () => {
      scene(3);
      stand(-900, 0);
      const L = [];
      for (let i = 0; i < 4; i++) {
        const a = .5 + i * 1.75;
        L.push([
          .4 + i * 1.1,
          () => {
            fresh();
            aimE(Math.cos(a) * 300, Math.sin(a) * 300, i % 2 ? -1 : 1);
          }
        ]);
      }
      return L;
    },
    'E: while driving': () => {
      scene(3);
      stand(330, 90);
      return [
        [.1, () => at(0, -260)],
        [
          .5,
          () => {
            fresh();
            aimE(300, -120, 1);
          }
        ],
        [1.3, () => at(60, 260)],
        [
          1.8,
          () => {
            fresh();
            aimE(300, 140, -1);
          }
        ]
      ];
    },
    'E: out of an attack, then attack, Q, R and W': () => {
      scene(6);
      stand(400, 0);
      const back = () => stand(400, 0);
      return [
        [.2, () => hit(dummy)],
        [.9, () => aimE(300, 0, 1)],
        [1.2, () => hit(dummy)],
        [
          2.4,
          () => {
            back();
            fresh();
            aimE(300, 0, -1);
          }
        ],
        [
          2.7,
          () => {
            cast('q');
            hit(dummy);
          }
        ],
        [
          3.9,
          () => {
            back();
            fresh();
            aimE(300, 0, 1);
          }
        ],
        [
          4.2,
          () => {
            cast('r');
            hit(dummy);
          }
        ],
        [
          5.6,
          () => {
            back();
            fresh();
            aimE(300, 0, -1);
          }
        ],
        [5.9, () => aimW(500, -60)]
      ];
    },
    'E: stunned, then knocked up in the middle': () => {
      scene(3);
      stand(900, 0);
      return [
        [
          1.6,
          () => {
            fresh();
            aimE(300, 0, 1);
          }
        ],
        [
          1.8,
          () => {
            c.me.stun = .5;
          }
        ],
        [
          3,
          () => {
            fresh();
            aimE(300, 0, 1);
          }
        ],
        [
          3.18,
          () => {
            c.me.up = .7;
          }
        ]
      ];
    },
    'Paddle: left, then right': () => {
      scene(3);
      stand(270, 0);
      return [
        [.4, () => aimE(300, 0, 1)],
        [
          2.2,
          () => {
            stand(270, 0);
            fresh();
          }
        ],
        [2.6, () => aimE(300, 0, -1)]
      ];
    },
    'Paddle: turned right round, driving': () => {
      scene(3);
      stand(270, 0);
      return [
        [.1, () => at(-160, 0)],
        [
          .45,
          () => {
            stand(180, 0);
            aimE(200, 0, 1);
          }
        ],
        [1.4, () => at(0, 0)]
      ];
    },
    'Paddle: three at once': () => {
      scene(3);
      stand(290, 0);
      champ('Left', 0, 120, 'smokey');
      champ('Right', 0, -120, 'snorkel');
      return [[.4, () => aimE(300, 0, -1)]];
    },
    'Both: E, then W gets them': () => {
      scene(3);
      stand(270, 0);
      return [
        [.4, () => aimE(300, 0, 1)],
        [.5, () => aimW(270, 290)]
      ];
    },
    'Both: straight into the tar': () => {
      scene(3);
      stand(250, -160);
      return [
        [.3, () => aimW(500, 60)],
        [1.2, () => aimE(250, -160, 1)]
      ];
    },
    'Both: from the other side, at an angle': () => {
      scene(3);
      stand(240, 140);
      return [
        [.3, () => aimW(500, -90)],
        [1.2, () => aimE(240, 140, -1)]
      ];
    },
    'Both: straight after a shot and Q': () => {
      scene(6);
      stand(250, -160);
      return [
        [.2, () => aimW(500, 60)],
        [.8, () => hit(dummy)],
        [
          1.15,
          () => {
            cast('q');
            aimE(250, -160, 1);
          }
        ]
      ];
    },
    /* close range (stage 2B.2): the target is moved along a line 30 times a second while he attacks at six emitters */
    'Close range: target walks through him': () => {
      scene(6);
      const L = [];
      const T = 8;
      const A = [420, -50];
      const B = [-420, 40];
      put(dummy, street.x + A[0], street.y + A[1]);
      dummy.post = { x: dummy.x, y: dummy.y };
      L.push([.2, () => hit(dummy)]);

      for (let i = 0; i <= T * 30; i++) {
        const k = i / (T * 30);
        L.push([
          .4 + i / 30,
          () => {
            put(dummy, street.x + A[0] + (B[0] - A[0]) * k, street.y + A[1] + (B[1] - A[1]) * k);
            dummy.post = { x: dummy.x, y: dummy.y };
          }
        ]);
      }
      return L;
    },
    'Close range: target crosses in front': () => {
      scene(6);
      const L = [];
      put(dummy, street.x + 120, street.y - 260);
      dummy.post = { x: dummy.x, y: dummy.y };
      L.push([.2, () => hit(dummy)]);

      for (let i = 0; i <= 150; i++) {
        const k = i / 150;
        L.push([
          .4 + i / 30,
          () => {
            put(dummy, street.x + 120, street.y - 260 + 520 * k);
            dummy.post = { x: dummy.x, y: dummy.y };
          }
        ]);
      }
      return L;
    },
    'Close range: Q, then R, up close': () => {
      scene(6);
      put(dummy, street.x + 90, street.y + 20);
      dummy.post = { x: dummy.x, y: dummy.y };
      return [
        [.2, () => hit(dummy)],
        [1.2, () => cast('q')],
        [1.25, () => hit(dummy)],
        [2.4, () => cast('r')],
        [2.5, () => hit(dummy)],
        [4.2, () => cast('q')],
        [4.25, () => hit(dummy)]
      ];
    },
    'Passive: ramp, Q at six, walk off': () => {
      scene(0);
      put(dummy, street.x + 330, street.y - 300);
      dummy.post = { x: dummy.x, y: dummy.y };
      let n0 = -1;
      return [
        [.3, () => hit(dummy)],
        [
          5.4,
          () => {
            n0 = fired();
          }
        ],
        [
          [() => n0 !== -1 && fired() !== n0 && n0 !== -2],
          () => {
            n0 = -2;
            cast('q');
          }
        ],
        [8.3, () => at(-420, 60)]
      ];
    },
    ...Object.fromEntries(
      [0, 3, 6].flatMap(n =>
        [['front', -420], ['from behind', 420]].map(([w, y]) => [
          `Passive: ${n} emitters, ${w}`,
          () => {
            scene(n);
            put(dummy, street.x + 110, street.y + y);
            dummy.post = { x: dummy.x, y: dummy.y };
            return [[.1, () => hit(dummy)]];
          }
        ])
      )
    ),
    /* lock-on scenes (stage 3A): the same moves for every look */
    'Lock-on: acquire, fire, back off, switch, walk away': () => {
      scene(6);
      const side = champ('Beside', 30, 130, 'smokey');
      const L = [[.3, () => hit(dummy)]];

      for (let i = 0; i < 5; i++) {
        L.push([1.6 + i * .5, () => at(-60 - 70 * i, i % 2 ? 50 : -50)], [1.6 + i * .5 + .25, () => hit(dummy)]);
      }

      L.push(
        [4.4, () => hit(side)],
        [5.6, () => hit(dummy)],
        [5.75, () => hit(side)],
        [5.9, () => hit(side)],
        [6.9, () => at(-900, -200)]
      );
      return L;
    },
    'Lock-on: a target dies': () => {
      scene(6);
      const m = minion(-120, 60, 1, 260);
      const m2 = minion(-120, -60, 1, 260);
      return [
        [.3, () => hit(m)],
        [[() => m.dead], () => hit(m2)],
        [[() => m2.dead], () => hit(dummy)],
        [4.5, () => at(-500, 0)]
      ];
    },
    'Lock-on: crowd': () => {
      scene(6);
      const a = champ('Crowd 1', -40, 120, 'smokey');
      const b = champ('Crowd 2', 60, -110, 'snorkel');
      for (const [dx, dy, tm] of [[-130, 30, 1], [-110, -70, 1], [-60, 190, 1], [80, 60, 1], [-200, 140, 0], [-220, -110, 0], [-160, -10, 0]]) {
        minion(dx, dy, tm, 9000);
      }

      return [
        [.3, () => hit(dummy)],
        [2.2, () => hit(a)],
        [3.6, () => at(-120, 60)],
        [3.85, () => hit(a)],
        [4.6, () => hit(b)],
        [6, () => at(-800, 0)]
      ];
    },
    'Switch targets, then rest': () => {
      scene(3);
      const left = extra.find(d => d.name === 'Left').u;
      const right = extra.find(d => d.name === 'Right').u;
      return [
        [.3, () => hit(dummy)],
        [2.6, () => hit(left)],
        [4.9, () => hit(right)],
        [7.2, () => at(-80, 0)]
      ];
    }
  };
  /* a place to practise W and E by hand: three who stand (and walk back to their spot when they were knocked away), two
     who walk across. drill holds them, or nothing */
  let drill = null,
    quickCd = 1;
  function practise() {
    script = null;
    scene(3);
    for (const d of extra) c.w.leave(d.u);
    extra = [];
    stand(300, 0);
    drill = [{ u: dummy, home: [dummy.x, dummy.y] }];

    for (const [dx, dy, key] of [[150, 330, 'smokey'], [150, -330, 'snorkel']]) {
      const u = c.w.hack.dummy(street.x + dx, street.y + dy, key);
      u.max = u.hp = 5000;
      extra.push({ name: 'Practice', u });
      drill.push({ u, home: [u.x, u.y] });
    }

    for (const [x, y0, y1, key] of [[430, -380, 380, 'eon'], [-300, 340, -340, 'nue']]) {
      const u = c.w.hack.dummy(street.x + x, street.y + y0, key);
      u.max = u.hp = 5000;
      u.mode = 'patrol';
      u.wait = 1e9;
      /* no mind of its own: it only goes where it is told */
      extra.push({ name: 'Walker', u });
      drill.push({
        u,
        path: [
          [street.x + x, street.y + y1],
          [street.x + x, street.y + y0]
        ],
        i: 0
      });
    }

    put(c.me, street.x, street.y);
    fresh();
  }
  function drilling() {
    if (!drill) return;
    if (c.me.key !== 'gimbal' || !drill.every(d => c.w.units.includes(d.u))) {
      drill = null;
      return;
    }
    if (quickCd) for (const k of 'qwer') if (c.me.cd[k] > .5) c.me.cd[k] = .5;

    for (const d of drill) {
      const u = d.u;
      if (d.chase) {
        u.mode = 'patrol';
        u.wait = 1e9;
        const m = c.me;
        const l = Math.hypot(m.x - u.x, m.y - u.y);
        if (l > 380 && !u.knock) {
          u.order = { k: 'move', x: m.x, y: m.y };
        } else {
          u.order = null;
        }
        u.post = { x: u.x, y: u.y };
        continue;
      }
      /* drives after him, never closer than a good shooting distance */
      if (d.path) {
        const q = d.path[d.i];
        if (Math.hypot(u.x - q[0], u.y - q[1]) < 40) d.i ^= 1;
        if (!u.order && !u.knock) {
          const g = d.path[d.i];
          u.order = { k: 'move', x: g[0], y: g[1] };
        }
      } else {
        const go = u.hurtT > 2.4 && !u.knock && Math.hypot(u.x - d.home[0], u.y - d.home[1]) > 30;
        u.mode = go ? 'patrol' : '';
        u.wait = 1e9;
        if (go) {
          if (!u.order) u.order = { k: 'move', x: d.home[0], y: d.home[1] };
        } else {
          u.order = null;
        }
      }
    }
  }
  /* W's and E's numbers, the same ones the match and the ability cards use. They change at once, also for the tar
     already there where that makes sense */
  function tunes() {
    const out = [];
    const T = [...Moba.TUNE.values()].filter(t => t.id.startsWith('CHAMPS.gimbal.kit.'));
    const key = t => t.id.split('.').pop();
    const of = f => T.filter(t => f(key(t)));
    for (const [n, list] of [
      ['W, Meltdown', of(k => k[0] === 'w')],
      // the new kit has its own E numbers, further up
      ...(isNew() ? [] : [['E, Paddle', of(k => k[0] === 'e' && k !== 'eReach' && k !== 'eThen' && !k.startsWith('eCatch') && !k.startsWith('eSlow'))]]),
      ['E: slow, and stuck in the tar', of(k => k.startsWith('eCatch') || k.startsWith('eSlow') || k === 'eThen')]
    ]) {
      out.push(
        el('h3', '', n),
        ...list.map(t =>
          kit.dial(
            t.name.replace(/^[WE] /, '').replace(/^./, s => s.toUpperCase()),
            t.min,
            t.max,
            t.step,
            t.unit,
            () => c.w.tuned[t.id] ?? c.w.was(t.id),
            v => c.ask({ k: 'tune', set: { [t.id]: v } }),
            () => c.w.was(t.id)
          )
        ),
        ...(n[0] === 'W'
          ? [['wHigh', 'Pose: higher or lower', -70, 25, 1], ['wOut1', 'Pose: how far the arm reaches out', 110, 260, 5], ['wRise', 'Pose: hull rises on its springs', 0, 8, .5]].map(([k, m, a, b, st]) =>
              kit.dial(
                m,
                a,
                b,
                st,
                '',
                () => GimbalAnim.ANIM[k],
                v => {
                  GimbalAnim.ANIM[k] = v;
                },
                () => ANIM0[k]
              )
            )
          : []),
        kit.btn('Back to the usual numbers', () => {
          if (n[0] === 'W') for (const k of ['wHigh', 'wOut1', 'wRise']) GimbalAnim.ANIM[k] = ANIM0[k];
          c.ask({ k: 'tune', set: Object.fromEntries(list.map(t => [t.id, null])) });
          drawGimbal();
        })
      );
    }
    return out;
  }
  /* E's reach. One number for the rules, the arm, the marks on the street and the smear behind the head. The arm slides
     out as far as it takes */
  let eShow = 0;
  /* the new kit: the switch, all of its numbers by key, and its scenes */
  const NEW = 'CHAMPS.gimbal.kit.kitNew';
  const newKit = v => {
    calmDown();
    c.ask({ k: 'tune', set: { [NEW]: +v } });
    setTimeout(drawGimbal, 0);
  };
  function newPart() {
    const on = () => c.w.tuned[NEW] ?? c.w.was(NEW);
    const T = [...Moba.TUNE.values()].filter(t => /^CHAMPS\.gimbal\.kit\.n[qer][A-Z]/.test(t.id));
    const get = id => c.w.tuned[id] ?? c.w.was(id);
    return [
      el('h3', '', 'Kit'),
      seg([[1, "Kit: today's"], [2, 'New']], on, newKit),
      ...(on() === 2
        ? [
            el('p', 'mut', 'W is the same in both, its numbers are below. The scenes start over by themselves, any click takes over.'),
            ...Object.keys(SCRIPTS)
              .filter(n => n.startsWith('New: '))
              .map(n => kit.btn(n.slice(5), () => run(n))),
            ...[['q', 'New kit: emitters and Q'], ['e', 'New kit: E'], ['r', 'New kit: R']].flatMap(([k, n]) => {
              const list = T.filter(t => t.id.split('.').pop()[1] === k);
              return [
                el('h3', '', n),
                ...list.map(t =>
                  kit.dial(
                    t.name.replace(/^New [QER] /, '').replace(/^and tar/, 'hit and tar').replace(/^./, s => s.toUpperCase()),
                    t.min,
                    t.max,
                    t.step,
                    t.unit,
                    () => get(t.id),
                    v => c.ask({ k: 'tune', set: { [t.id]: v } }),
                    () => c.w.was(t.id)
                  )
                ),
                kit.btn('Back to the usual numbers', () => {
                  c.ask({ k: 'tune', set: Object.fromEntries(list.map(t => [t.id, null])) });
                  setTimeout(drawGimbal, 0);
                })
              ];
            })
          ]
        : [])
    ];
  }
  const REACH = 'CHAMPS.gimbal.kit.eReach';
  function ePart() {
    const t = Moba.TUNE.get(REACH);
    const get = () => c.w.tuned[REACH] ?? c.w.was(REACH);
    const set = v => c.ask({ k: 'tune', set: { [REACH]: +v } });
    return [
      el('h3', '', isNew() ? 'E, how it looks' : 'E, how far he reaches'),
      ...(isNew()
        ? []
        : [
            kit.dial('Reach', t.min, t.max, t.step, t.unit, get, set, () => c.w.was(REACH)),
            seg([[260, '260'], [340, '340'], [450, '450'], [550, '550'], [600, '600']], get, v => {
              set(v);
              setTimeout(drawGimbal, 0);
            })
          ]),
      kit.dial(
        'Head bigger while it hits',
        0,
        .2,
        .01,
        ' x',
        () => GimbalAnim.ANIM.eSwell,
        v => {
          GimbalAnim.ANIM.eSwell = v;
        },
        () => ANIM0.eSwell
      ),
      seg(
        [[1, 'Show what really hurts'], [0, 'Hide']],
        () => eShow,
        v => {
          eShow = +v;
        }
      ),
      ...Object.keys(SCRIPTS)
        .filter(n => !isNew() && n.startsWith('E: '))
        .map(n => kit.btn(n, () => run(n)))
    ];
  }
  /* what E can hit, on the street, from the rules: the cone while he winds up, and the line that hurts while the head
     goes through it. An enemy is hit when that line touches their ring */
  function eMark(pen) {
    const u = c.me;
    const S = u.eUp || u.sweep;
    if (!eShow || u.key !== 'gimbal' || !S) return;
    const K = u.def.kit;
    const [x, y] = c.spot();
    const h = ((isNew() ? K.neArc : K.eArc) * Math.PI) / 360;
    const R = reachE();
    pen.wedge(x, y, R, S.a0 - h, S.a0 + h, 32);
    pen.fill('#ffb020', u.sweep ? .28 : .14);
    pen.st('#ffb020', 3);

    if (u.sweep && S.at != null) {
      pen.line(x, y, x + Math.cos(S.at) * R, y + Math.sin(S.at) * R, '#ff5a2a', 6);
    }
    for (const t of c.w.champs) {
      if (t.team !== u.team && !t.dead) {
        pen.circ(t.x, t.y, t.r, 32);
        pen.st(u.sweep && S.hit && S.hit.has(t) ? '#ff5a2a' : '#ffb020', 3);
      }
    }
  }
  /* R: the numbers of the rules, they are everyone's */
  function rPart() {
    const T = [...Moba.TUNE.values()].filter(t => /^CHAMPS\.gimbal\.kit\.r/.test(t.id));
    return [
      el('h3', '', 'R, Convergence'),
      kit.dial(
        'Barrel opens in',
        .1,
        .6,
        .01,
        ' s',
        () => GimbalAnim.ANIM.rOpen,
        v => {
          GimbalAnim.ANIM.rOpen = v;
        },
        () => ANIM0.rOpen
      ),
      ...T.map(t =>
        kit.dial(
          t.name.replace(/^R /, '').replace(/^./, s => s.toUpperCase()),
          t.min,
          t.max,
          t.step,
          t.unit,
          () => c.w.tuned[t.id] ?? c.w.was(t.id),
          v => c.ask({ k: 'tune', set: { [t.id]: v } }),
          () => c.w.was(t.id)
        )
      ),
      kit.btn('Back to the usual numbers', () => {
        GimbalAnim.ANIM.rOpen = ANIM0.rOpen;
        c.ask({ k: 'tune', set: Object.fromEntries(T.map(t => [t.id, null])) });
        drawGimbal();
      }),
      ...Object.keys(SCRIPTS)
        .filter(n => n.startsWith('R: '))
        .map(n => kit.btn(n, () => run(n)))
    ];
  }
  /* look at one moment of the last shot: hold it, step a picture at a time, leave layers out (fx/timeline.js) */
  let layersOpen = false;
  function score() {
    const T = Timeline;
    const step = d => () => {
      T.hold = Math.min(.3, Math.max(0, (T.hold ?? 0) + d));
      drawGimbal();
    };

    return [
      kit.dial(
        'Hold this moment of the last shot',
        0,
        300,
        1,
        ' ms',
        () => Math.round((T.hold ?? 0) * 1000),
        v => {
          T.hold = v / 1000;
        },
        () => 0
      ),
      kit.btn('One picture back', step(-1 / 60)),
      kit.btn('One picture on', step(1 / 60)),
      kit.btn('Let it run', () => {
        T.hold = null;
        drawGimbal();
      }),
      kit.btn(layersOpen ? 'Close the layers' : 'Layers of the shot and the impact', () => {
        layersOpen = !layersOpen;
        drawGimbal();
      }),
      ...(layersOpen
        ? [...T.all.values()]
            .filter(t => t.name.startsWith('R'))
            .flatMap(t => [
              el('p', 'mut', t.name),
              ...Object.entries(t.layers).map(([k, n]) =>
                seg(
                  [[1, n], [0, 'off']],
                  () => (t.off[k] ? 0 : 1),
                  v => {
                    t.off[k] = !+v;
                  }
                )
              )
            ])
        : [])
    ];
  }
  /* his longer reach: which of the three ways, the numbers, and scenes to try it */
  const KITX = 'CHAMPS.gimbal.kit.';
  const numX = k => c.w.tuned[KITX + k] ?? c.w.was(KITX + k);
  const setX = (k, v) => c.ask({ k: 'tune', set: { [KITX + k]: v } });
  /* the arena counts as home, where everyone drives 40% faster. To judge kiting he and whoever follows him drive as
     fast as in a match */
  let pace = 1;
  function paced() {
    for (const u of [c.me, dummy]) {
      if (u.msPace !== u.ms) {
        u.msFull = u.ms;
        u.msPace = null;
      }
      const to = pace && c.me.key === 'gimbal' ? u.msFull / 1.4 : u.msFull;
      if (u.ms !== to) u.ms = to;
      u.msPace = to;
    }
  }
  /* what the longer reach is doing right now, for finding out why something felt off. Only here, never in a match */
  let was = null;
  function reachRead(u) {
    const t = u.lk;
    const now = { x: u.x, y: u.y, e: u.ext || 0 };
    const p = was || now;
    const drove = Math.hypot(now.x - p.x, now.y - p.y);
    const part = drove > .5 ? (now.e - p.e) / drove : 0;
    was = now;
    if (!t || !(u.lkG > 0)) return ['No lock', '', '', ''];

    const gap = Math.hypot(u.x - t.x, u.y - t.y) - u.r - t.r;
    const far = c.w.rangeTo(u, t);
    return [
      `Locked onto ${named(t.id)}, ${u.lkG.toFixed(2)} s left without contact`,
      `Earned ${now.e.toFixed(1)}, this moment ${part >= 0 ? '+' : ''}${part.toFixed(2)} for each unit driven`,
      `They are ${gap.toFixed(1)} away, he reaches ${far.toFixed(1)}`,
      gap <= far
        ? u.atk > 0
          ? `In reach, next shot in ${u.atk.toFixed(2)} s`
          : 'In reach, an attack starts now'
        : `${(gap - far).toFixed(1)} too far, an attack order drives in`
    ];
  }
  function longer() {
    const all = ['pMax', 'pGain', 'pGrace', 'pCone', 'pTurn'].map(k => [k, Moba.TUNE.get(KITX + k)]);
    const dials = l =>
      l.map(([k, t]) =>
        kit.dial(
          t.name.replace(/^Passive /, '').replace(/^./, s => s.toUpperCase()),
          t.min,
          t.max,
          t.step,
          t.unit,
          () => numX(k),
          v => setX(k, v),
          () => c.w.was(KITX + k)
        )
      );
    return [
      el('h3', '', 'Range, from his head'),
      el('p', 'mut', 'His range is these two together. At the edge of it the arm is out as far as the first one says, and the shot covers the second.'),
      ...dials(['pHead', 'pShot'].map(k => [k, Moba.TUNE.get(KITX + k)])),
      el('h3', '', 'Longer reach while driving away'),
      seg(
        [[1, 'A Off'], [2, 'B Only the target'], [3, 'C A cone']],
        () => numX('pReach'),
        v => {
          setX('pReach', +v);
        }
      ),
      el('p', 'mut', 'Shoot somebody, then drive away from them and keep shooting. The cyan arc is how far you reach.'),
      seg(
        [[1, 'Drives as fast as in a match'], [0, '40% faster, as in the arena']],
        () => pace,
        v => {
          pace = +v;
        }
      ),
      kit.btn('Try it yourself: one enemy follows you', () => {
        hand(true);
        script = null;
        scene(6);
        stand(430, 0);
        drill = [{ u: dummy, chase: 1 }];
      }),
      kit.btn('Try it yourself: three stand still', () => {
        hand(true);
        script = null;
        scene(6);
        stand(430, 0);
        champ('Left', -60, -260, 'smokey');
        champ('Right', -60, 260, 'snorkel');
      }),
      ...Object.keys(SCRIPTS)
        .filter(n => n.startsWith('Reach: '))
        .map(n => kit.btn(n.slice(7), () => run(n))),
      ...dials(all),
      kit.btn('Back to the usual numbers', () => {
        c.ask({ k: 'tune', set: Object.fromEntries(['pReach', ...all.map(q => q[0])].map(k => [KITX + k, null])) });
        drawGimbal();
      }),
      el('p', 'mut', 'Mark on the target'),
      seg(
        [['amber', 'Amber'], ['pale', 'Pale'], ['red', 'Red']],
        () => Object.keys(GimbalLock.COLOURS).find(k => GimbalLock.COLOURS[k] === GimbalLock.K.colour),
        v => {
          GimbalLock.K.colour = GimbalLock.COLOURS[v];
        }
      )
    ];
  }
  /* his real shots: hold a moment of the last one, and what it really hurts */
  let shotMarks = 0;
  function moving() {
    return [
      el('h3', '', 'R, a shot picture by picture'),
      seg(
        [[1, 'Show what really hurts'], [0, 'Hide']],
        () => shotMarks,
        v => {
          shotMarks = +v;
        }
      ),
      ...score()
    ];
  }
  /* on the street: the last shot's own strip from the rules, a moment longer than its light, and a ring round everyone
     it touches */
  function mark(pen) {
    const f = GimbalShot.SEEN.shot;
    const u = c.me;
    if (!shotMarks || u.key !== 'gimbal' || !f || c.now() - f.t >= .25) return;
    const { x, y, dx, dy, n, half: h } = f;
    const q = (l, s) => [x + dx * l - dy * s, y + dy * l + dx * s];

    pen.poly([q(0, h), q(n, h), q(n, -h), q(0, -h)]);
    pen.fill('#ffb020', .35);
    pen.st('#ffb020', 2);

    for (const t of c.w.champs) {
      if (t.team !== u.team && !t.dead) {
        const on = (t.x - x) * dx + (t.y - y) * dy;
        const off = Math.abs((t.x - x) * dy - (t.y - y) * dx);
        if (on > 0 && on <= n + t.r && off < h + t.r) {
          pen.circ(t.x, t.y, t.r, 40);
          pen.st('#ffb020', 3);
        }
      }
    }
  }
  /* W's heat: the numbers that matter most. Every other number of the tar is under Change the look of the tar */
  const tarFace = () => window.Tar && window.Ground && Ground.main && Tar.shared(Ground.main);

  function hotDials() {
    const t = tarFace();
    if (!t) return [];
    return [
      kit.dial(
        'Heat: beam, sparks and light',
        .3,
        2,
        .05,
        ' x',
        () => Vfx.SV.W.power,
        v => {
          Vfx.SV.W.power = v;
        },
        () => 1
      ),
      ...[['heat', 'Heat: brightness of the melt', ' x'], ['cool', 'Heat: until it is black', ' s'], ['resid', 'Heat: what stays in the cracks', ' x'], ['hue', 'Heat: red to gold', '']].map(([k, n, unit]) =>
        kit.dial(
          n,
          ...Tar.DIALS[k].slice(1),
          unit,
          () => t.get(k),
          v => t.set(k, v),
          () => Tar.LOOKS.W[k]
        )
      )
    ];
  }

  let tarOpen = false;

  function tarLook() {
    const t = window.Tar && window.Ground && Ground.main && Tar.shared(Ground.main);
    if (!tarOpen || !t) return [];
    return [
      ...Object.entries(Tar.DIALS).map(([k, [n, a, b, s]]) =>
        kit.dial(
          n,
          a,
          b,
          s,
          '',
          () => t.get(k),
          v => t.set(k, v),
          () => Tar.LOOKS.W[k]
        )
      ),
      kit.btn(
        'Copy these numbers',
        () =>
          navigator.clipboard &&
          navigator.clipboard.writeText(
            JSON.stringify(Object.fromEntries(Object.keys(Tar.DIALS).map(k => [k, t.get(k)])))
          )
      ),
      kit.btn('Back to the usual look', () => {
        t.look('W');
        drawGimbal();
      })
    ];
  }

  function run(n) {
    drill = null;
    hand(true);
    script = { t0: c.w.t, list: SCRIPTS[n]().map(([w, f]) => ({ w, f })), again: n.startsWith('New: ') ? n : null };
  }

  // a scene that starts over by itself ends as soon as somebody plays
  function calmDown() {
    if (script && script.again) script = null;
  }

  function tickScript() {
    if (!script) return;
    const t = c.w.t - script.t0;
    for (const e of script.list) {
      if (e.done) continue;
      if (Array.isArray(e.w) ? e.w[0]() : t >= e.w) {
        e.done = 1;
        e.f();
      }
    }
    if (script.list.every(e => e.done)) {
      const n = script.again;
      script = null;
      if (n) run(n);
    }
  }

  const named = id =>
    id === dummy.id ? 'Line 3 (target)' : (extra.find(d => d.u.id === id) || { name: 'someone' }).name;
  const drawGimbal = () => kit.part('gimbal', buildGimbal);
  function buildGimbal() {
    gimbal.replaceChildren();
    if (c.me.key !== 'gimbal') return;
    const me = () => c.me;
    const emit = n => () => {
      Object.assign(me(), { em: n, emA: 0, emIdle: 0, emDrop: 0 });
    };
    gimbal.append(
      ...newPart(),
      el('h3', '', 'Practise W and E'),
      el(
        'p',
        'mut',
        'Three enemies stand still and walk back when you knock them away, two walk across. ' +
          (isNew()
            ? 'Press E: the sweep ends where you point. Carry somebody into your tar, or put the tar where they land.'
            : 'Hold E, pull the mouse to a side, let go. Knock somebody into your tar.')
      ),
      kit.btn('Set it up, or start again', () => {
        hand(true);
        practise();
      }),
      seg(
        [[1, 'Cooldowns nearly gone'], [0, 'Usual cooldowns']],
        () => quickCd,
        v => {
          quickCd = +v;
          c.ask({ k: 'pt', a: 'free', v: !!quickCd });
        }
      ),
      ...hotDials(),
      ...ePart(),
      ...tunes(),
      kit.btn(tarOpen ? 'Close the look of the tar' : 'Change the look of the tar', () => {
        tarOpen = !tarOpen;
        drawGimbal();
      }),
      ...tarLook(),
      ...longer(),
      ...moving(),
      ...rPart(),
      el('h3', '', 'Testing'),
      kit.btn('Test layout', () => {
        calmDown();
        layout();
      }),
      kit.btn('Attack the target', () => {
        calmDown();
        hand(true);
        c.w.send('me', { k: 'attack', id: dummy.id });
      }),
      kit.btn('Emitters 0', emit(0)),
      kit.btn('Emitters 6', emit(6)),
      kit.btn('Cooldowns back', () => {
        for (const k of 'qwer') me().cd[k] = 0;
      }),
      kit.btn('Reach rings on or off', () => {
        rings = !rings;
      }),
      read,
      el('h3', '', 'Animation'),
      ...[['on', 'Animation'], ['idle', 'Idle glances'], ['stab', 'Hold the muzzle in the world'], ['debug', 'Show joints']].map(([k, n]) =>
        seg(
          [
            [1, n + ' on'],
            [0, 'off']
          ],
          () => GimbalAnim.ANIM[k],
          v => {
            GimbalAnim.ANIM[k] = v;
          }
        )
      ),
      ...ANIMDIALS.map(([k, n, a, b, st]) =>
        kit.dial(
          n,
          a,
          b,
          st,
          '',
          () => GimbalAnim.ANIM[k],
          v => {
            GimbalAnim.ANIM[k] = v;
          },
          () => ANIM0[k]
        )
      ),
      el('h3', '', 'Scripted moves'),
      ...Object.keys(SCRIPTS)
        .filter(n => !/^([RE]|New): /.test(n))
        .map(n => kit.btn(n, () => run(n))),
      el('h3', '', 'Model pose'),
      seg(
        [['', 'As in play'], ['idle', 'Folded idle'], ['aim', 'Forward aim'], ['e', 'E reach'], ['r', 'R sentry']],
        () => me().gimbalPose || '',
        v => {
          me().gimbalPose = v || null;
        }
      ),
      el('h3', '', 'Lit lenses'),
      seg(
        [[-1, 'As in play'], ...[0, 1, 2, 3, 4, 5, 6].map(n => [n, String(n)])],
        () => me().gimbalLit ?? -1,
        v => {
          me().gimbalLit = v < 0 ? null : v;
        }
      )
    ); // only the picture: the rules never see these
  }
  function readout() {
    const u = c.me;
    if (u.key !== 'gimbal' || !read.isConnected) return;
    const log = u.log || [];
    const f = u.fired || [];
    const gaps = f.slice(1).map((t, i) => Math.round((t - f[i]) * 1000));
    read.textContent = [
      `Attack speed ${c.w.rate(u).toFixed(3)} a second, so ${Math.round(1000 / c.w.rate(u))} ms apart`,
      `Emitters ${u.em || 0} of 6` + (u.ovArm ? `, Q ready with ${u.ovN || 0}` : ''),
      u.sen > 0 ? `Sentry ${u.sen.toFixed(1)} s, range ${u.range}` : `Range ${u.range}: his head reaches ${u.def.kit.pHead} past his body and shoots ${u.def.kit.pShot}`,
      ...reachRead(u),
      `Last shots left ms apart: ${gaps.join(' ') || 'none yet'}`,
      `Damage as they landed: ${log.map(q => q.d + (q.mode === 'laser' ? ' laser' : '') + (q.n > 1 ? ` (${q.n} hit)` : '') + (q.emp >= 0 ? ` Q${q.emp}` : '')).join(' ') || 'none yet'}`,
      `Last E hit: ${u.eLog ? u.eLog.map(named).join(', ') || 'nobody' : 'no E yet'}`
    ].join('\n');
  }
  /* every finished model, also those not in the game yet, standing next to you */
  const models = el('div', 'layers');
  let shown = { key: '', clip: '' };
  function drawModels() {
    const all = c.W3 ? c.W3.models() : [];
    const info = all.find(m => m.name === shown.key);

    const put = () => {
      if (N.on) showNew(0);
      const [x, y] = c.spot();
      c.W3.guest(shown.key ? { ...shown, x: x + 170, y } : null);
      drawModels();
    };

    models.replaceChildren(
      pickFrom(
        [['', 'None'], ...all.filter(m => !m.of).map(m => [m.name, m.name])],
        () => shown.key,
        v => {
          shown = { key: v, clip: '' };
          put();
        }
      )
    );

    if (!info) return;

    if ((info.clips || []).length) {
      models.append(
        el('p', 'mut', 'Moves'),
        pickFrom(
          info.clips.map(k => [k, k]),
          () => shown.clip,
          v => {
            shown.clip = v;
            put();
          }
        )
      );
    }

    models.append(
      el(
        'p',
        'mut',
        [
          info.tris && info.tris + ' triangles',
          info.bones && info.bones + ' bones',
          info.tex && info.tex + ' pixel picture',
          info.note
        ]
          .filter(Boolean)
          .join('. ')
      )
    );
  }
  /* ---------- a new character, before the rules know about them: scenes, stances, sliders (show-human.js), face, size
     and shading. Everything is remembered in this browser. The name and the faces come from the model's .json (title,
     of) ---------- */
  const whoBox = el('div');
  const newBox = el('div', 'layers');
  const EYES = [['open', 'Open', 0, 1.3, .01, 1], ['size', 'Size', .4, 2, .01, 1], ['width', 'Width', .4, 2, .01, 1], ['height', 'Height', .4, 2, .01, 1], ['turn', 'Angle, outer end up', -45, 45, 1, 0], ['apart', 'Further apart', -5, 6, .1, 0], ['up', 'Higher', -5, 5, .1, 0]];
  const N0 = { face: '', eyes: {}, side: '', pct: 0, view: 'three', shade: [1, 1, 1, 1] };
  const N = { ...N0, on: 0, play: 0 };
  try {
    Object.assign(N, JSON.parse(localStorage.mobaNew || '{}'));
  } catch {}
  const keepNew = () => {
    try {
      localStorage.mobaNew = JSON.stringify(Object.fromEntries(Object.keys(N0).map(k => [k, N[k]])));
    } catch {}
  };
  const VIEWS = {
    match: ['As in a match'],
    camera: ['Match angle, close', 0, (56 * Math.PI) / 180],
    front: ['Front', 0, .04],
    three: ['Three quarter', .62, .22],
    side: ['Side', Math.PI / 2, .04],
    rear: ['Rear', Math.PI, .04],
    top: ['Top', 0, 1.5]
  };
  if (!VIEWS[N.view]) N.view = 'three';
  const newOne = () => (c.W3 ? c.W3.models().find(m => m.of) : null);
  const newAt = () => [street.x + 60, street.y - 60];
  // BENCH: for captures
  let human = null;
  const bodyOf = info =>
    human ||
    ((human = HumanBench({
      el,
      kit,
      pick: pickFrom,
      W3: c.W3,
      key: info.name,
      at: newAt,
      face: () => ({ ...info.faces[N.face], ...N.eyes }),
      scale: () => ((N.pct || info.height / 1.9) * 1.9) / info.height
    })),
    (window.BENCH = human));
  /* you and the dummy step aside, so nobody stands in the picture */
  const aside = () => {
    const [x, y] = newAt();
    put(c.me, x - 1500, y + 40);
    put(dummy, x - 1500, y + 260);
    dummy.post = { x: dummy.x, y: dummy.y };
    Object.assign(c.me, { order: null, path: null });
  };

  function placeNew() {
    keepNew();
    const info = newOne();
    const a = info && c.W3.model(info.name);
    if (!info || !N.on) return;
    if (!a) return void setTimeout(placeNew, 200);
    for (const u of a.looks) u.pLook.value.set(...N.shade);
  }
  /* Gimbal on one side and Eon on the other, everybody facing the camera */
  function beside() {
    hand(true);
    if (c.me.key !== 'gimbal') {
      S.key = 'gimbal';
      c.ask({ k: 'pt', a: 'champ', key: 'gimbal' });
      ready();
    }
    for (const d of extra) c.w.leave(d.u);
    extra = [];
    const [x, y] = newAt();
    put(c.me, x - 190, y);
    Object.assign(c.me, { order: null, path: null, fx: 0, fy: -1 });
    put(dummy, x + 190, y);
    Object.assign(dummy, { fx: 0, fy: -1 });
    dummy.post = { x: dummy.x, y: dummy.y };
  }
  /* you move and attack as him: a real champion on your own computer, only not one anybody can pick yet. Level 1, so
     his attack speed is the number he was given */
  const ME = 'beebo';
  const num = k => c.w.tuned['CHAMPS.' + ME + '.' + k] ?? c.w.was('CHAMPS.' + ME + '.' + k);
  const tuneMe = (k, v) => c.ask({ k: 'tune', set: { ['CHAMPS.' + ME + '.' + k]: v } });
  const GOES = { near: 90, usual: 150, edge: 0, far: 650 };

  function goAt(k) {
    const far = k === 'edge' ? c.me.range + c.me.r + dummy.r - 2 : GOES[k];
    put(c.me, street.x - 80, street.y);
    Object.assign(c.me, { order: null, path: null, wind: null, atk: 0, fx: 1, fy: 0 });
    put(dummy, c.me.x + far, street.y);
    dummy.post = { x: dummy.x, y: dummy.y };
    dummy.hp = dummy.max;
  }

  function playNew(on) {
    N.play = on ? 1 : 0;
    hand(true);
    if (on) {
      if (c.me.key !== ME) {
        S.key = ME;
        c.ask({ k: 'pt', a: 'champ', key: ME });
      }
      ready();
      Object.assign(c.me, { level: 1, xp: 0, pts: 0 });
      Object.assign(c.me.rank, { q: 1, w: 1, e: 1, r: 1 }); // the whole try of his kit
      c.w.refresh(c.me);
      goAt('far');
      S.far = Math.max(S.far, .7);
      human.wear(true);
    } else {
      human.wear(null);
      aside();
    }
    drawNew();
  }

  /* E has two ways, and the bat can listen to the cursor a little or not at all. Omie picks by playing them side by side */
  const EWAYS = [
    ['To the ball', 'He pulls himself to the ball, wherever it is, and picks it up. Hold W on the way and he can hit it as he gets there.'],
    ['The dive', 'The headlong dive to the cursor from before.'],
    ['The slide', 'A short free slide to the cursor, 2 charges. Toss, swing and call in the middle of it. The ball comes back to where he is, so a slide bends its way.'],
    ['The dash', 'A short dash to the cursor, 2 charges. Aimed at the bomb, or at where it comes down, it goes much further: to the bomb. Toss and wind up in the middle of it.']
  ];
  const FEEL = [['lNear', 'A tap goes'], ['lFar', 'Wound up all the way it goes'], ['hLeast', 'Met far from the top, this much of the way'], ['hSharp', 'How exact the top has to be'], ['bFuse', 'Bomb blows up after'], ['eFar', 'Dash reaches the bomb from'], ['lSpeed', 'Line, speed'], ['lGrip', 'Line, how short it stops'], ['dLen', 'Slide, how far'], ['dFast', 'Slide, speed'], ['rCreep', 'Ult, a ball coming home creeps on at'], ['wShot', 'Ball off the bat, speed'], ['wFall', 'Ball off the bat, how hard it falls'], ['wGrip', 'Ball on the street, how short it stops'], ['bounce', 'Ball bounces back up'], ['wGive', 'A moving ball gives the hit this much'], ['wRun', 'His run or dive gives the hit this much'], ['sHigh', 'Toss for himself, how high'], ['sFall', 'Toss for himself, how hard it falls'], ['wCharge', 'Swing, time to wind up all the way'], ['wPush', 'Bat pushes people'], ['cSpeed', 'Call, speed'], ['kFar', 'Rocket, wound up it goes'], ['kSpeed', 'Rocket, speed'], ['kHang', 'Rocket, everything stops first for'], ['kBlast', 'Rocket blows up within'], ['hDmg', 'Rocket, harder by'], ['bLong', 'He leaps for a called ball from further than'], ['bFar', 'He dives by himself within'], ['gFar', 'To the ball, from how far'], ['gSpeed', 'To the ball, speed'], ['cCatch', 'Catch on his feet within'], ['eLen', 'Dive, how far at most'], ['eFast', 'Dive, speed'], ['eCatch', 'Dive, he catches the ball within'], ['eHelp', 'Dive finds the spot when the cursor is within'], ['rRing', 'Ult, reaches'], ['rWait', 'Ult, holds its breath for'], ['rYank', 'Ult, the throw takes'], ['rOut', 'Ult, they land this far past the ball']];

  function playPart() {
    const s = human.state.set;
    const box = el('div', 'layers');
    const way = () => Math.round(num('kit.eWay'));
    box.append(
      el('p', 'mut', 'Hold W, press Q to toss the bomb up, let go of W to hit it. The cursor gives the way. The longer you wound up, the further and harder. In the air it arcs, further the nearer the top of the toss, and right at the top is the perfect hit. Off the street it is a flat line that always goes most of the way. It blows up on a champion it comes down on, a moment after it lies, or when you press Q again. E is a dash, and aimed inside the ring around the bomb it takes you to the bomb. R throws everybody around the bomb over it. Bomb and bat on the same champion: Two hits.'),
      el('h3', '', 'The ball off the bat'),
      pickFrom([[1, 'The cursor aims'], [0, 'Real ball: by where and how high it is']], () => num('kit.wLine'), v => { tuneMe('kit.wLine', v); tuneMe('kit.qShort', v); tuneMe('kit.kEnd', v); }),
      el('h3', '', 'E, what it does'),
      pickFrom(EWAYS.map((q, i) => [i, q[0]]), way, v => { tuneMe('kit.eWay', v); setTimeout(drawNew, 60); }),
      el('p', 'mut', EWAYS[way()][1]),
      el('h3', '', 'Who aims the hit'),
      pickFrom([[0, 'His body and the ball'], [40, 'The cursor bends it'], [100, 'The cursor']], () => num('kit.wAim'), v => tuneMe('kit.wAim', v)),
      el('p', 'mut', 'Slow motion'),
      pickFrom([[1, 'Normal'], [.5, '1/2'], [.25, '1/4']], () => S.rate, v => { S.rate = v; c.speed(v); }),
      kit.btn('Numbers as they were', () => { for (const [k] of FEEL) tuneMe('kit.' + k, c.w.was('CHAMPS.' + ME + '.kit.' + k)); setTimeout(drawNew, 60); }),
      ...FEEL.map(([k, name]) => { const s = Cast.sliders.find(s => s.key === ME && s.k === k); return kit.dial(name, s.min, s.max, s.step, s.unit, () => num('kit.' + k), v => tuneMe('kit.' + k, v)); }),
      el('p', 'mut', 'From the click to the hit'),
      pickFrom(
        [[.15, '200 ms'], [.18, '240 ms'], [.21, '280 ms']],
        () => num('wind'),
        v => tuneMe('wind', v)
      ),
      el('p', 'mut', 'Attacks a second'),
      pickFrom(
        [[.75, '0.75'], [1.5, '1.5'], [2.5, '2.5']],
        () => num('as'),
        v => tuneMe('as', v)
      ),
      el('p', 'mut', 'The bat sticks when it hits'),
      pickFrom(
        [[0, 'Not at all'], [.033, '33 ms']],
        () => s.bite ?? .033,
        v => human.setNumber('bite', v)
      ),
      el('p', 'mut', 'The dummy'),
      pickFrom(
        [['still', 'Stands still'], ['walk', 'Walks around']],
        () => dummy.mode || 'still',
        v => {
          dummy.mode = v;
          dummy.bot = v === 'walk';
          dummy.order = null;
        }
      ),
      kit.btn('Close to him', () => goAt('near')),
      kit.btn('At the edge of his reach', () => goAt('edge')),
      kit.btn('Usual distance', () => goAt('usual')),
      kit.btn('Far, for the ball', () => goAt('far'))
    );
    return box;
  }

  const showNew = on => {
    N.on = on ? 1 : 0;
    if (on) {
      const info = newOne();
      shown = { key: '', clip: '' };
      hand(true);
      N.play = 0;
      bodyOf(info);
      aside();
      human.wear(null);
      setTimeout(() => { if (N.on && !N.play) playNew(true); }, 0); // straight into playing him. Watch him is one click away
    } else {
      N.play = 0;
      if (human) human.wear(null);
      c.W3.guest(null);
      ready();
    }
    drawNew();
    drawModels();
    placeNew();
  };
  /* who you look at: every champion, and the new character next to them */
  function drawWho() {
    const info = newOne();
    if (info) c.W3.model(info.name);
    /* loads while you look around */
    whoBox.replaceChildren(
      pickFrom(
        [...Moba.ROSTER.map(k => [k, Moba.CHAMPS[k].name]), ...(info ? [[info.name, info.title]] : [])],
        () => (N.on ? info.name : S.key),
        k => {
          if (info && k === info.name) return showNew(1);
          S.key = k;
          c.ask({ k: 'pt', a: 'champ', key: k });
          if (N.on) showNew(0);
          ready();
          drawLayers();
          drawGimbal();
          drawWho();
        },
        'seg many'
      )
    );
  }

  const drawNew = () => kit.part('new', buildNew);
  function buildNew() {
    const info = newOne();
    const set = k => v => {
      N[k] = v;
      placeNew();
    };
    const E = () => (N.side ? N.eyes[N.side] || (N.eyes[N.side] = {}) : N.eyes);
    drawWho();
    newBox.replaceChildren();
    if (!info || !N.on) return tidy();
    const own = info.faces[N.face] || {};
    const tall = Math.round(info.height / 1.9);

    newBox.append(pickFrom([[0, 'Watch him'], [1, 'Play him yourself']], () => N.play, playNew));
    if (N.play) newBox.append(playPart());
    newBox.append(
      human.box,
      el('h3', '', 'Look from'),
      pickFrom(
        Object.entries(VIEWS).map(([k, q]) => [k, q[0]]),
        () => N.view,
        set('view'),
        'seg many'
      ),
      pickFrom(
        [[1, 'As it is'], [.7, 'Closer'], [.45, 'Close up']],
        () => S.far,
        v => {
          S.far = v;
        }
      ),
      el('p', 'mut', 'The wheel zooms too.'),
      kit.btn('Gimbal and Eon next to him', beside),
      kit.btn('Nobody next to him', aside),
      el('h3', '', 'Face and eyes'),
      pickFrom(
        Object.keys(info.faces).map(k => [k, k]),
        () => N.face || Object.keys(info.faces)[0],
        v => {
          N.face = v;
          N.eyes = {};
          placeNew();
          drawNew();
        }
      ),
      pickFrom(
        [['', 'Both eyes'], ['L', 'His left'], ['R', 'His right']],
        () => N.side,
        v => {
          N.side = v;
          drawNew();
        }
      ),
      ...info.shapes
        .slice(1)
        .filter(() => !N.side)
        .map(k =>
          kit.dial(
            'Shape: ' + k,
            0,
            1,
            .01,
            '',
            () => N.eyes[k] ?? own[k] ?? 0,
            v => {
              N.eyes[k] = v;
              placeNew();
            },
            () => own[k] || 0
          )
        ),
      ...EYES.map(([k, n, a, b, st, d]) =>
        kit.dial(
          n,
          a,
          b,
          st,
          '',
          () => E()[k] ?? (N.side ? d : (own[k] ?? d)),
          v => {
            E()[k] = v;
            placeNew();
          },
          () => (N.side ? d : (own[k] ?? d))
        )
      ),
      kit.btn(
        'Copy this face',
        () => navigator.clipboard && navigator.clipboard.writeText(JSON.stringify({ ...own, ...N.eyes }))
      ),
      kit.btn('Put the eyes back', () => {
        N.eyes = {};
        placeNew();
        drawNew();
      }),
      el('h3', '', 'Size and shading'),
      kit.dial(
        'Height, compared with Eon',
        60,
        120,
        1,
        ' %',
        () => N.pct || tall,
        set('pct'),
        () => tall
      ),
      ...['Triangles, 0 is smooth', 'Dark corners', 'Highlights', 'Light along the edges'].map((n, i) =>
        kit.dial(
          n,
          0,
          2,
          .05,
          ' x',
          () => N.shade[i],
          v => {
            N.shade[i] = v;
            placeNew();
          },
          () => 1
        )
      )
    );
    tidy();
  }
  /* ---------- sections open and close, on the pages of the new character and Gimbal. Which ones are open is remembered
     ---------- */
  const OPEN = new Set(['What he does', 'Ready stance', 'Look from', 'Move', 'Speed', 'Camera']);
  let open = {};
  try {
    open = JSON.parse(localStorage.mobaOpen || '{}');
  } catch {}

  function tidy() {
    const on = N.on || c.me.key === 'gimbal';
    const id = h => (N.on ? 'new ' : 'gimbal ') + h.dataset.name;
    const all = [...body.querySelectorAll('h3')];
    for (const k of body.children) {
      k.classList.toggle('gone', !!N.on && k !== whoBox && k !== newBox && k !== foldBox);
    }

    foldBox.classList.toggle('gone', !on);
    for (const h of all) {
      h.dataset.name = h.dataset.name || h.textContent;
      const is = !on || (open[id(h)] ?? OPEN.has(h.dataset.name));
      h.classList.toggle('fold', !!on);
      h.classList.toggle('open', is);
      if (on) {
        h.tabIndex = 0;
        h.setAttribute('role', 'button');
        h.setAttribute('aria-expanded', is);
        h.onclick = () => {
          open[id(h)] = !is;
          keepOpen();
          tidy();
        };
        h.onkeydown = e => {
          if (e.key === 'Enter') {
            e.preventDefault();
            h.onclick();
          }
        };
      } else {
        h.onclick = h.onkeydown = null;
        h.removeAttribute('role');
        h.removeAttribute('tabindex');
        h.removeAttribute('aria-expanded');
      }
      for (let k = h.nextElementSibling; k && k.tagName !== 'H3'; k = k.nextElementSibling) {
        if (!k.querySelector('h3')) k.classList.toggle('shut', !is);
      }
    }
  }

  const keepOpen = () => {
    try {
      localStorage.mobaOpen = JSON.stringify(open);
    } catch {}
  };
  const allOpen = v => {
    for (const h of body.querySelectorAll('h3')) open[(N.on ? 'new ' : 'gimbal ') + h.dataset.name] = v;
    keepOpen();
    tidy();
  };
  const foldBox = el('div', 'steps');
  foldBox.append(
    kit.btn('Open every section', () => allOpen(true)),
    kit.btn('Close every section', () => allOpen(false))
  );

  /* only when a part of the page came or went. Numbers that change all the time are text, and would fold the whole page
     again in every picture */
  const isPart = n => n.nodeType === 1;
  new MutationObserver(list => {
    if (list.some(m => [...m.addedNodes, ...m.removedNodes].some(isPart))) tidy();
  }).observe(body, { childList: true, subtree: true });
  const newView = () => (N.on && !N.play && N.view !== 'match' ? VIEWS[N.view] : null);

  /* rows made again and again must not pile up in paints */
  const pickFrom = (...a) => {
    const r = seg(...a);
    paints.pop();
    return r;
  };
  /* ---------- the effects library: every effect in the game by name (fx/library.js and fx/names.js). A press plays it, with its own champion, and says what it is ---------- */
  const list = c.W3 && c.W3.library || [], libBox = el('div', 'in fxlib');
  const WAYS = ['→', '↗', '↑', '↖', '←', '↙', '↓', '↘'], libWay = () => { const a = (LIB.way * Math.PI) / 4; return [Math.round(Math.cos(a) * 1e4) / 1e4, Math.round(Math.sin(a) * 1e4) / 1e4]; };
  /* Current or style 2 for every ability (fx/restyle.js) */
  const SW = c.W3 && c.W3.styleSwitch, lookSeg = make => SW ? make(SW.NAMES.map((n, i) => [i, n]), () => SW.i, v => { SW.i = +v; }) : el('span');
  const LIB = { way: 0, find: '', open: new Set(), loop: false, e: null, run: null, dials: false };
  const PARTS = ['Any time', 'Passive', 'Basic attack', 'Q', 'W', 'E', 'R', 'Not used now'], PIECES = 'Pieces to build with', champOf = e => Moba.CHAMPS[e.who] ? e.who : '' /* also somebody nobody can pick yet */;
  const homeOf = e => champOf(e) ? Moba.CHAMPS[e.who].name : e.who || PIECES, partOf = e => e.part || e.kind || '';
  const spellOf = (who, k) => { const q = 'QWER'.includes(k) && who && Moba.CHAMPS[who][k.toLowerCase()]; return Array.isArray(q) ? `${k}, ${q[0]}` : k; };
  /* what an effect may use while it plays, see the top of fx/library.js. Everything happens on the match clock, so slow motion and pause reach it */
  function stageFor(e, run) {
    const u = c.me, L = Math.hypot(u.fx, u.fy) || 1, dx = u.fx / L, dy = u.fy / L, now = () => c.w.t - run.t0, off = f => { run.off.push(f); return f; };
    const add = v => { run.props.push(v); return v; };
    const spawn = o => add(c.w.unit({ pts: [{ x: o.x, y: o.y }, { x: o.x, y: o.y }], i: 1, side: 0, lane: 0, ...o }));
    return { x: u.x + dx * 170, y: u.y + dy * 170, z: 95, dx, dy, u, foe: dummy, w: c.w, W3: c.W3, kit: u.def.kit || {},
      send: c.react, show: (s, o) => c.react({ k: 'show', u, s, x: u.x, y: u.y, ...o }), move: (s, d) => c.react({ k: 'move', u, s, d }), mark: c.mark, pick: c.pick,
      ask: (a, v) => c.ask({ k: 'pt', a, v }),
      cast: k => c.w.send('me', { k, x: dummy.x, y: dummy.y, let: { x: dummy.x, y: dummy.y } }), hit: () => c.w.send('me', { k: 'attack', id: dummy.id }), stop: () => c.w.send('me', { k: 'stop' }),
      walk: (x, y) => c.w.send('me', { k: 'move', x: u.x + x, y: u.y + y }), foeWalk: (x, y, s) => { const d = dummy, x0 = d.x, y0 = d.y, L2 = Math.hypot(x, y) || 1; run.held.push({ t: now(), end: now() + s, f: t => { d.px = d.x; d.py = d.y; d.x = x0 + x * t / s; d.y = y0 + y * t / s; d.fx = x / L2; d.fy = y / L2; } }); },
      at: (s, f) => run.todo.push({ t: now() + s, f }), hold: (s, f) => run.held.push({ t: now(), end: now() + s, f }), after: off, look: (x, y) => { run.eye = [x, y]; },
      zone: (k, x, y, r, d, o) => { const z = { k, x, y, r, t: 0, d, team: 0, own: u, fx: x, fy: y, half: 0, tk: 0, ...o }; c.w.zones.push(z); return z; },
      shot: o => { c.w.shots.push(o); return o; },
      minion: (type, x, y, team) => { const K = c.w.num.MINION[type]; return spawn({ kind: 'minion', type, k: K, team, x: u.x + x, y: u.y + y, r: K.r, max: K.hp, ad: 0, range: K.range, fx: -1, fy: 0 }); },
      monster: (type, x, y) => { const K = c.w.num.MONSTER[type], q = { x: u.x + x, y: u.y + y }; return spawn({ kind: 'monster', type, k: K, name: K.name, team: 2, ...q, hx: q.x, hy: q.y, r: K.r, max: K.hp, ad: 0, range: K.range, as: K.as, ms: K.ms, camp: { x: q.x, y: q.y, r: 500, foe: null, calm: 0, alive: [], def: { of: [type] } }, sp: 99, fx: -1, fy: -.2 }); },
      tower: (type = 'tower') => c.w.units.filter(q => q.kind === 'building' && q.type === type && !q.gone).sort((a, b) => (b.team - a.team) || Math.hypot(a.x - u.x, a.y - u.y) - Math.hypot(b.x - u.x, b.y - u.y))[0],
      smog: () => { const n = c.w.map.nav; let b = null, bd = 1e12; for (let i = 0; i < n.bush.length; i += 3) if (n.bush[i]) { const x = n.ox + (i % n.W + .5) * n.D, y = n.oy + (Math.floor(i / n.W) + .5) * n.D, d = (x - u.x) ** 2 + (y - u.y) ** 2; if (d < bd) { bd = d; b = { x, y }; } } return b; } };
  }
  /* put everything back the way it was before it played */
  function clearRun() { const r = LIB.run; if (!r || r.over) return; r.over = true; for (const f of r.off) f(); if (r.props.length) c.w.units = c.w.units.filter(u => !r.props.includes(u)); }
  function stopLib() { clearRun(); LIB.run = null; }
  function playOne(e) {
    LIB.e = e;
    clearRun();
    if (e.play) {
      if (S.play !== true) hand(true);
      const who = champOf(e) || c.me.key, was = c.me.key;
      S.key = who;
      c.ask({ k: 'pt', a: 'champ', key: who }); // also the one that is there already: a fresh one, with nothing left of the last effect
      ready();
      if (who !== was) { drawLayers(); drawGimbal(); for (const f of paints) f(); }
      if (c.W3) c.W3.reset();
      if (e.foe && e.foe !== dummy.key) { c.w.leave(dummy); dummy = c.w.hack.dummy(street.x + 300, street.y, e.foe); }
      const far = e.far || 330;
      const [wx, wy] = libWay();
      if (c.W3) c.W3.libWay = [wx, wy];
      put(dummy, street.x + wx * far, street.y + wy * far);
      Object.assign(c.me, { fx: wx, fy: wy });
      dummy.post = { x: dummy.x, y: dummy.y };
      dummy.max = dummy.hp = 5000;
      Object.assign(dummy, { fx: -wx, fy: -wy });
      LIB.run = { e, far, t0: c.w.t, todo: [], held: [], off: [], props: [], eye: null, over: false, going: false };
      LIB.run.todo.push({ t: .25, f: () => e.play(stageFor(e, LIB.run)) });
    } else LIB.run = null;
    drawNow();
    for (const b of libBox.querySelectorAll('.fxl')) b.classList.toggle('on', b.fx === e);
  }
  function stepLib() {
    const r = LIB.run;
    if (!r) return;
    if (!r.going) { if (c.W3 && !(c.W3.ready(c.me.key) && c.W3.ready(dummy.key))) { r.t0 = c.w.t; return; } r.going = true; } // the model is still on its way
    const t = c.w.t - r.t0;
    if (r.over) { if (LIB.loop && t > (r.e.lasts || 2.4) + .5) playOne(r.e); return; }
    for (let i = 0; i < r.todo.length; i++) if (t >= r.todo[i].t) r.todo.splice(i--, 1)[0].f();
    for (const h of r.held) if (t < h.end) h.f(t - h.t);
    r.held = r.held.filter(h => t < h.end);
    if (t > (r.e.lasts || 2.4) + .25) clearRun();
  }
  /* what is playing: its name, what it is, the line to copy, and its sliders */
  const nowBox = el('div', 'fxnow'), groupsBox = el('div');
  function drawNow() {
    const e = LIB.e;
    nowBox.replaceChildren();
    if (!e) { nowBox.append(el('b', '', 'Press an effect to play it'), el('p', 'mut', 'Every effect in the game is here with its name. Use the name when you ask for a change.')); }
    else {
      nowBox.append(el('b', '', e.name), el('p', 'mut', [homeOf(e), spellOf(champOf(e), partOf(e))].filter(Boolean).join(', ')), el('p', '', e.say || 'A piece any champion can use.'));
      if (e.why) nowBox.append(el('p', 'fxwhy', 'It cannot be played here. ' + e.why));
      if (e.use) nowBox.append(el('code', '', e.use));
    }
    const row = el('div', 'fxrow'), again = kit.btn('Play again', () => playOne(e)), sl = kit.btn(LIB.dials ? 'Hide its sliders' : 'Its sliders', () => { LIB.dials = !LIB.dials; drawNow(); });
    again.disabled = !e || !e.play;
    sl.disabled = !e || !e.group || !(window.FX && FX.list.some(q => q.group.startsWith(e.group)));
    row.append(again, pickFrom([[false, 'Once'], [true, 'On repeat']], () => LIB.loop, v => { LIB.loop = v === true || v === 'true'; if (LIB.loop && LIB.e && LIB.e.play && (!LIB.run || LIB.run.over)) playOne(LIB.e); }), sl);
    nowBox.append(row, lookSeg(pickFrom), pickFrom(WAYS.map((w, i) => [i, w]), () => LIB.way, v => { LIB.way = +v; if (LIB.e && LIB.e.play) playOne(LIB.e); }), pickFrom([[.1, '1/10 speed'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']], () => S.rate, v => { S.rate = v; c.speed(v); for (const f of paints) f(); }));
    if (LIB.dials && !sl.disabled) { const d = el('div', 'layers fxdials'); d.append(...kit.effects(e.group)); nowBox.append(d); }
  }
  function drawGroups() {
    const q = LIB.find.trim().toLowerCase(), hit = e => !q || [e.name, e.say, homeOf(e), partOf(e)].join(' ').toLowerCase().includes(q), all = list.filter(hit), homes = [...new Set(list.map(homeOf))].sort((a, b) => (a === PIECES) - (b === PIECES));
    groupsBox.replaceChildren();
    for (const h of homes) {
      const mine = all.filter(e => homeOf(e) === h);
      if (!mine.length) continue;
      const open = !!q || LIB.open.has(h), head = el('button', 'gh');
      head.append(el('span', '', h), el('span', 'cnt', String(mine.length)), el('span', 'mut', open ? '−' : '+'));
      head.onclick = () => { if (q) return; LIB.open.has(h) ? LIB.open.delete(h) : LIB.open.add(h); drawGroups(); };
      groupsBox.append(head);
      if (!open) continue;
      const parts = [...new Set(mine.map(partOf))], at = k => { const i = PARTS.indexOf(k); return i < 0 ? 99 : i; };
      if (champOf(mine[0])) parts.sort((a, b) => at(a) - at(b));
      for (const k of parts) {
        if (k) groupsBox.append(el('p', 'fxpart', spellOf(champOf(mine[0]), k)));
        for (const e of mine.filter(e => partOf(e) === k)) { const b = el('button', 'fxl' + (e.play ? '' : ' off') + (LIB.e === e ? ' on' : ''), e.name); b.fx = e; b.title = e.say || ''; b.onclick = () => { b.blur(); playOne(e); }; groupsBox.append(b); }
      }
    }
    if (!all.length) groupsBox.append(el('p', 'mut', 'Nothing with that name.'));
  }
  const find = el('input', 'find');
  find.type = 'search';
  find.placeholder = `Search ${list.length} effects`;
  find.oninput = () => { LIB.find = find.value; drawGroups(); };
  find.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { find.value = LIB.find = ''; drawGroups(); find.blur(); } };
  const topBox = el('div', 'fxtop'); // stays in sight while the list scrolls
  topBox.append(nowBox, find);
  libBox.append(topBox, groupsBox);
  /* the light of the city, kept in this browser */
  const city = el('div', 'layers');
  if (c.W3) {
    const m = c.W3.look.mood;
    const was = { ...m };
    const all = c.W3.MOODS;
    city.append(
      seg(
        Object.keys(all).map(k => [k, k]),
        () => Object.keys(all).find(k => all[k].time === m.time),
        k => {
          Object.assign(m, all[k]);
          c.W3.keep();
        }
      ),
      ...[['time', 'Dusk to night', 0, 1], ['tint', 'Tint', 0, 1], ['fog', 'Fog', 0, 1], ['sat', 'Colour', 0, 1.5], ['lamps', 'Lamps', 0, 2], ['smog', 'Smog', 0, 2]].map(([k, n, a, b]) =>
        kit.dial(
          n,
          a,
          b,
          .01,
          '',
          () => m[k],
          v => {
            m[k] = v;
            c.W3.keep();
          },
          () => was[k]
        )
      )
    );
  }

  // the list of models arrives a moment after the page
  (function listed() {
    if (c.W3 && !c.W3.models().length) return setTimeout(listed, 100);
    drawModels();
    drawNew();
  })();
  /* the test bench for ground.js, only fetched when asked for */
  const bench = el('div', 'layers');
  let ground = null;
  bench.append(
    kit.btn('Open or close the test bench', async () => {
      if (ground) {
        ground.close();
        ground = null;
        return;
      }

      ground = (await import('./grounddemo.js')).open({
        el,
        seg,
        dial: kit.dial,
        btn: kit.btn,
        street,
        w: () => c.w,
        me: () => c.me
      });
      // the last one is for captures
      bench.append(ground.box);
      window.GROUNDBENCH = ground;
    })
  );
  const how = el('p', 'mut');
  paints.push(() => {
    how.textContent = S.play
      ? 'Right click or tap the ground to move, right click the dummy to attack. Q, W, E and R aim at your mouse, the buttons below cast once at the dummy.'
      : 'The move you pick repeats. Click or tap the ground, or press a key, to take over.';
  });
  const moves = seg(MOVES, () => (S.play ? '' : S.what), pick);
  // those two only make sense on repeat
  paints.push(() => {
    for (const b of moves.children) b.hidden = S.play && (b.value === 'run' || b.value === 'all');
  });
  body.append(
    whoBox,
    foldBox,
    newBox,
    seg([[true, 'You play'], [false, 'On repeat']], () => S.play, hand),
    how,
    el('h3', '', 'Ability effects'),
    lookSeg(seg),
    el('h3', '', 'Hit areas on the ground'),
    seg([[true, 'On'], [false, 'Off']], () => c.W3.marks.on, v => { c.W3.marks.on = v; }),
    el('h3', '', 'Move'),
    moves,
    el('h3', '', 'Speed'),
    seg(
      [[.1, '1/10'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']],
      () => S.rate,
      v => {
        S.rate = v;
        c.speed(v);
      }
    ),
    el('h3', '', 'Camera'),
    seg(
      [[1, 'As in a match'], [.7, 'Closer'], [.4, 'Close up']],
      () => S.far,
      v => {
        S.far = v;
      }
    ),
    gimbal,
    layers,
    el('h3', '', 'Models'),
    models,
    el('h3', '', 'City light'),
    city,
    el('h3', '', 'Ground surfaces'),
    bench,
    ...kit.out
  );
  /* ---------- the style test: the same plain effects in several styles, to pick one look for the whole game (fx/styles.js) ---------- */
  const styBox = el('div', 'in'), ST = c.W3 && c.W3.styles, sty = { kind: 'bolt', style: 'cel', way: 0, turn: 0, loop: true, left: 0, gap: 0, n: 0, crowd: [] };
  const styleNames = ST ? ST.STYLES.map(([k, n, out], i) => [k, n, i + 1, out]).filter(q => !q[3]) : [];
  const crowdOff = () => { for (const u of sty.crowd) if (u.champ) c.w.leave(u); c.w.units = c.w.units.filter(u => !sty.crowd.includes(u)); sty.crowd = []; };
  /* a fight to look through: two champions and four minions a side, all standing where the effects go off */
  function crowdOn() {
    crowdOff();
    const K = c.w.num.MINION;
    [['ike', 210, -170], ['snorkel', 420, 190], ['smokey', 610, -120], ['clobber', 90, 200]].forEach(([key, x, y]) => { const d = c.w.hack.dummy(street.x + x, street.y + y, key); d.champ = 1; Object.assign(d, { fx: x > 300 ? -1 : 1, fy: 0, max: 5000, hp: 5000 }); sty.crowd.push(d); });
    for (let i = 0; i < 8; i++) { const type = i % 4 > 1 ? 'caster' : 'melee', k = K[type] || Object.values(K)[0], x = street.x + (i < 4 ? 170 : 380) + (i % 2) * 55, y = street.y + (i % 4 - 1.5) * 95; sty.crowd.push(c.w.unit({ kind: 'minion', type: K[type] ? type : Object.keys(K)[0], k, team: i < 4 ? 0 : 1, x, y, r: k.r, max: 5000, ad: 0, range: k.range, fx: i < 4 ? 1 : -1, fy: 0, pts: [{ x, y }, { x, y }], i: 1, side: 0, lane: 0 })); }
  }
  const styleFar = () => (ST.FAR || {})[sty.kind] || 500;
  /* which way it is cast: one of eight, or the next one every time it plays */
  const wayOf = () => { const a = ((sty.way === 'all' ? sty.turn : +sty.way) * Math.PI) / 4; return [Math.cos(a), Math.sin(a)]; };
  function playStyle() {
    if (!ST) return;
    ST.clear();
    clearRun();
    LIB.run = null;
    put(c.me, street.x, street.y);
    if (sty.kind !== 'fight') sty.turn++;
    const [wx, wy] = sty.kind === 'fight' ? [1, 0] : wayOf(), far = styleFar();
    put(dummy, street.x + wx * far, street.y + wy * far);
    dummy.post = { x: dummy.x, y: dummy.y };
    Object.assign(dummy, { fx: -wx, fy: -wy });
    Object.assign(c.me, { order: null, path: null, fx: wx, fy: wy });
    if ((sty.kind === 'fight') !== sty.crowd.length > 0) sty.kind === 'fight' ? crowdOn() : crowdOff();
    sty.n = 0;
    sty.gap = 0;
    sty.left = sty.kind === 'fight' ? 6 : ST.lasts[sty.kind];
    if (sty.kind !== 'fight') ST.cast({ kind: sty.kind, style: sty.style, x: street.x, y: street.y, dx: wx, dy: wy, far });
  }
  let styT = 0;
  function stepStyle() {
    const dt = Math.max(0, Math.min(.1, c.w.t - styT));
    styT = c.w.t;
    sty.left -= dt;
    /* the same fight for every style: who throws what, and when, never changes */
    if (sty.kind === 'fight' && sty.left > .8 && (sty.gap -= dt) <= 0) {
      const all = [c.me, dummy, ...sty.crowd.filter(u => u.champ)], i = sty.n++, u = all[(i * 5) % all.length], foes = all.filter(q => q !== u), t = foes[(i * 3 + 1) % foes.length];
      ST.cast({ kind: (ST.has(sty.style, 'zone') ? ['shot', 'bolt', 'slam', 'sweep', 'shot', 'zone'] : ['shot', 'bolt', 'slam', 'shot'])[i % (ST.has(sty.style, 'zone') ? 6 : 4)], style: sty.style, x: u.x, y: u.y, dx: t.x - u.x, dy: t.y - u.y, far: Math.max(260, Math.hypot(t.x - u.x, t.y - u.y)) });
      sty.gap = .33;
    }
    if (sty.left < -.35 && sty.loop) playStyle();
  }
  const kindSeg = seg([...(ST ? ST.KINDS : []), ['fight', 'Messy fight']], () => sty.kind, v => { sty.kind = v; if (v !== 'fight' && !ST.has(sty.style, v)) { sty.style = ['cel', 'drawn'].find(k => ST.has(k, v)); for (const b of styleSeg.children) b.classList.toggle('on', b.value === sty.style); } playStyle(); });
  const styleSeg = seg(styleNames.map(([k, n, i]) => [k, `${i}. ${n}`]), () => sty.style, v => { sty.style = v; if (sty.kind !== 'fight' && !ST.has(v, sty.kind)) { sty.kind = ST.KINDS.find(([k]) => ST.has(v, k))[0]; for (const b of kindSeg.children) b.classList.toggle('on', b.value === sty.kind); } playStyle(); });
  /* many names: more than one row, so each can be read */
  for (const q of [kindSeg, styleSeg]) { q.style.flexWrap = 'wrap'; for (const b of q.children) b.style.flex = '1 1 auto'; }
  const pickStyle = i => { const b = styleSeg.children[i]; if (b) b.click(); };
  addEventListener('keydown', e => {
    if (page !== 'sty' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) || !box.isConnected) return;
    const n = +e.key;
    if (styleNames.some(q => q[2] === n)) pickStyle(styleNames.findIndex(q => q[2] === n));
    else if (e.key === ' ') playStyle();
    else return;
    e.preventDefault();
    e.stopImmediatePropagation();
  }, true);
  styBox.append(
    el('p', 'mut', `Plain effects, each with the same colors, sizes and timing in every style, so you only judge the style. Keys ${styleNames.map(q => q[2]).join(', ')} switch it, Space plays it again, K turns the Cartoon look on.`),
    el('h3', '', 'Effect'), kindSeg, el('h3', '', 'Style'), styleSeg,
    el('p', 'mut', 'The sweeping slash and the poison zone are only in styles 2 and 5. The dust slam, the energy shot, the crater hit, the lightning burst, the lightning strike, the fire into smoke, the water splash, the energy orb, the angular slash, the beam, the sand spray and the fire burst are only in style 1.'),
    el('h3', '', 'Cast toward'), seg([...WAYS.map((w, i) => [i, w]), ['all', 'All in turn']], () => sty.way, v => { sty.way = v; playStyle(); }),
    el('h3', '', 'Play'), seg([[true, 'On repeat'], [false, 'Once']], () => sty.loop, v => { sty.loop = v === true || v === 'true'; if (sty.loop) playStyle(); }), kit.btn('Play again', playStyle),
    el('h3', '', 'Speed'), seg([[.1, '1/10'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']], () => S.rate, v => { S.rate = v; c.speed(v); for (const f of paints) f(); }),
    el('h3', '', 'Camera'), seg([[1, 'As in a match'], [.7, 'Closer'], [.4, 'Close up']], () => S.far, v => { S.far = v; for (const f of paints) f(); })
  );
  /* ---------- the library of themes: one effect for each theme, that belong to nobody (fx/themes.js). Its files are only loaded when this page is opened ---------- */
  const themeBox = el('div', 'in fxlib'), THEMES = { list: [], find: '', e: null, loading: null };
  const themeNow = el('div', 'fxnow'), themeGroups = el('div'), themeFind = el('input', 'find');
  const loadScript = src => new Promise((done, failed) => {
    const s = document.createElement('script');
    Object.assign(s, { src, onload: done, onerror: () => failed(new Error(src + ' did not load')) });
    document.head.append(s);
  });
  const loadThemes = () => (THEMES.loading ||= (async () => {
    await loadScript('fx/themes.js');
    const got = await Promise.allSettled(Themes.GROUPS.map(([k]) => loadScript(`fx/themes-${k}.js`)));
    for (const q of got) if (q.reason) console.error(q.reason.message);
    THEMES.list = c.W3 ? Themes.list(c.W3.paintTools).map(asEffect) : [];
    themeFind.placeholder = `Search ${THEMES.list.length} themes`;
    drawThemes();
  })());
  /* the stage of the effects library plays it: this only turns a theme into one of its effects */
  function asEffect(theme) {
    return { name: theme.name, say: theme.say, far: theme.far, lasts: theme.lasts, zoom: theme.zoom, theme, play(st) {
      const D = c.W3.paintTools, far = theme.far || 330, { u, foe, dx, dy } = st;
      const carry = (who, by, s) => {
        const x0 = who.x, y0 = who.y;
        st.hold(s, t => { const k = 1 - (1 - Math.min(1, t / s)) ** 2; who.px = who.x; who.py = who.y; who.x = x0 + dx * by * k; who.y = y0 + dy * by * k; });
      };
      D.kit();
      theme.play({
        me: { x: u.x, y: u.y, dx, dy, far, reach: far },
        foe: { x: foe.x, y: foe.y, dx, dy, far: 0, reach: 0 },
        u, t: foe, dx, dy, far,
        play: D.play,
        at: st.at,
        move: st.move,
        run: (by, s) => carry(u, by, s),
        shove: (by, s) => carry(foe, by, s)
      });
    } };
  }
  function playTheme(e) {
    THEMES.e = e;
    playOne(e);
    drawThemeNow();
    for (const b of themeGroups.querySelectorAll('.thm')) b.classList.toggle('on', b.fx === e);
  }
  function drawThemeNow() {
    const e = THEMES.e, again = kit.btn('Play again', () => playTheme(THEMES.e)), row = el('div', 'fxrow');
    again.disabled = !e;
    row.append(again, pickFrom([[false, 'Once'], [true, 'On repeat']], () => LIB.loop, v => { LIB.loop = v === true || v === 'true'; if (LIB.loop && THEMES.e && (!LIB.run || LIB.run.over)) playTheme(THEMES.e); }));
    themeNow.replaceChildren(
      el('b', '', e ? e.name : 'Press a picture to play it'),
      el('p', e ? '' : 'mut', e ? e.say : 'One effect for each theme, for ideas and to take pieces from.'),
      row,
      pickFrom(WAYS.map((w, i) => [i, w]), () => LIB.way, v => { LIB.way = +v; if (THEMES.e) playTheme(THEMES.e); }),
      pickFrom([[.1, '1/10 speed'], [.25, '1/4'], [.5, '1/2'], [1, 'Normal']], () => S.rate, v => { S.rate = v; c.speed(v); for (const f of paints) f(); })
    );
    if (e) themeNow.append(el('p', 'mut', `Style ${e.theme.style || 2}, called ${e.theme.key} in fx/themes-${e.theme.group}.js`));
  }
  function drawThemes() {
    const q = THEMES.find.trim().toLowerCase();
    themeGroups.replaceChildren();
    for (const [group, name] of Themes.GROUPS) {
      const mine = THEMES.list.filter(e => e.theme.group === group && (!q || [e.name, e.say, e.theme.key, name].join(' ').toLowerCase().includes(q)));
      if (!mine.length) continue;
      const grid = el('div', 'thms');
      for (const e of mine) {
        const b = el('button', 'thm' + (THEMES.e === e ? ' on' : '')), pic = el('i'), file = `assets/theme/${e.theme.key}.jpg`;
        if (window.TAGS && TAGS[file]) pic.style.backgroundImage = `url(${window.at(file)})`;
        b.append(pic, el('span', '', e.name));
        b.fx = e;
        b.title = e.say || '';
        b.onclick = () => { b.blur(); playTheme(e); };
        grid.append(b);
      }
      themeGroups.append(el('h3', '', `${name}, ${mine.length}`), grid);
    }
    if (!themeGroups.children.length) themeGroups.append(el('p', 'mut', q ? 'Nothing with that name.' : 'There are no themes yet.'));
  }
  themeFind.type = 'search';
  themeFind.oninput = () => { THEMES.find = themeFind.value; drawThemes(); };
  themeFind.onkeydown = e => { e.stopPropagation(); if (e.key === 'Escape') { themeFind.value = THEMES.find = ''; drawThemes(); themeFind.blur(); } };
  const themeTop = el('div', 'fxtop');
  themeTop.append(themeNow, themeFind);
  themeBox.append(themeTop, themeGroups);
  themeBox.hidden = true;
  drawThemeNow();
  /* four pages: one champion and what it does, every effect by name (/?effects=library), the themes (/?effects=themes), and the style test (/?effects=styles) */
  let page = /^\?effects=library/.test(location.search) ? 'lib' : /^\?effects=styles/.test(location.search) ? 'sty' : /^\?effects=themes/.test(location.search) ? 'thm' : 'try';
  const turnTo = v => {
    page = v;
    if (v === 'lib' && N.on) showNew(0);
    body.hidden = v !== 'try';
    libBox.hidden = v !== 'lib';
    themeBox.hidden = v !== 'thm';
    stopLib();
    if (v === 'thm') loadThemes();
    const was = !styBox.hidden;
    styBox.hidden = v !== 'sty';
    if (v === 'sty') { hand(true); playStyle(); } else if (was && ST) { ST.clear(); crowdOff(); }
  };
  /* for tools/look.js: any effect of the library, any way */
  window.LOOK = { themes: () => loadThemes().then(() => THEMES.list.map(e => e.theme)), theme(key, way = 0) { const e = THEMES.list.find(q => q.theme.key === key); if (!e) return false; LIB.way = way; LIB.loop = false; playTheme(e); return true; }, play(name, way = 0) { const e = list.find(q => q.name === name); if (!e) return false; LIB.way = way; LIB.loop = false; playOne(e); return true; }, going: () => !!(LIB.run && LIB.run.going), far(v) { S.far = v; } };
  styBox.hidden = true;
  const pages = seg([['try', 'Try a champion'], ['lib', 'Effects library'], ['thm', 'Themes'], ['sty', 'Style test']], () => page, turnTo, 'seg fxtabs');
  drawNow();
  drawGroups();
  box.append(top, pages, body, libBox, themeBox, styBox);
  document.body.append(box);
  for (const f of paints) f();
  ready();
  turnTo(page);
  drawLayers();
  drawGimbal();
  drawWho();
  // Reset all and paste change the sliders
  for (const b of kit.out.flatMap(q => [...(q.children || [])])) {
    b.addEventListener('click', () => setTimeout(drawLayers, 0));
  }

  // rings: with the E pose, how far E reaches in yellow
  return {
    mark(pen) {
      if (N.on && !N.play && human) {
        for (const g of human.sims) {
          pen.circ(g.x, g.y, 38, 22);
          pen.fill('#0a0c1c', .38);
        }
      }
      mark(pen);
      eMark(pen);
    },
    take() {
      stopLib();
      calmDown();
      hand(true);
    },
    rings: () =>
      c.me.key !== 'gimbal'
        ? []
        : [
            ...(rings ? [[c.me.range + c.me.r, 'blu'], [reachE(), 'yel']] : []),
            ...(c.me.gimbalPose === 'e' ? [[reachE(), 'yel']] : [])
          ],
    step() {
      GimbalShot.SEEN.id = c.me.id;
      paced();
      tickScript();
      drilling();
      readout();
      if (c.me.gimbalPose === 'e') Object.assign(GimbalRig.POSES.e, GimbalRig.held(reachE() / GimbalAnim.ANIM.size));
      for (const d of extra) if (d.u.hp < 1500) d.u.hp = d.u.max;

      const r = box.getBoundingClientRect();
      const wide = innerWidth > 700;
      const left = wide ? r.right : 0;
      const low = wide ? 0 : innerHeight - r.top;

      const nv = newView();
      if (c.W3) c.W3.view(nv && { yaw: nv[1], pitch: nv[2], z: N.view === 'top' ? 0 : 82, dist: 1 });
      document.body.classList.toggle('posing', !!nv);

      if (N.on && !N.play && human) {
        const f = human.focus() || newAt();
        return nv
          ? c.look(f[0], f[1], .15 * human.wide() * S.far, left, low, nv[1])
          : c.look(f[0], f[1] + 60, S.far, left, low);
      }
      if (S.play) {
        if (page === 'sty') { stepStyle(); const [wx, wy] = sty.kind === 'fight' ? [1, 0] : wayOf(), r = sty.kind === 'fight' ? 260 : styleFar() / 2; return c.look(street.x + wx * r, street.y + wy * r + 60, S.far, left, low); }
        stepLib();
        const r = LIB.run;
        if (dummy.hp < 1500 && !(r && !r.over)) dummy.hp = dummy.max;
        if (r) {
          const zoom = r.e.zoom || 1;
          if (r.eye) return c.look(r.eye[0], r.eye[1] + 60, S.far * zoom, left, low);
          const aside = r.e.zoom <= .5 && r.far >= 450 ? 30 : Math.min(r.far, 520) / 2;
          const [wx, wy] = libWay();
          return c.look(street.x + aside * wx, street.y + aside * wy + 60, S.far * zoom, left, low);
        }
        const [x, y] = c.spot();
        return c.look(x, y + 60, S.far, left, low);
      }
      const t = c.w.t - start;
      const list = plan();
      while (done < list.length && t >= list[done][0]) list[done++][1]();
      if (t > lasts()) again();
      c.look(street.x + (now === 'run' ? 50 : apart() / 2), street.y + 60, S.far, left, low);
    },
    zoom(by) {
      S.far = Math.min(1.6, Math.max(.3, S.far * by));
    }
  };
};
