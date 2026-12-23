'use strict';

/* Summoner spells: placeholder particles, one glowing lump colour each.
   Drawing only. world.js makes this once and gives it env, what the files share: env.name is something that changes, or that is made later. The return at the end is what the others may use */
(window.Effects ||= {}).spells = env => {
  const { lumpOf, puff, state } = env;
  env.fx('Styles', [['style.barrier', 'Barrier in style 2', 0, 0, 1, 1, ['Turning bands', 'Blades of light']]]); // drawn in spells-cel.js, the buttons are in panel.js

  /* ---------- summoner spells: placeholder particles, one glowing lump color each ---------- */
  const SPX = {
    ignite: lumpOf('#ffe08a', '#ff5418', true),
    heal: lumpOf('#e4ffcf', '#59cf56', true),
    barrier: lumpOf('#fff3c8', '#ffb02e', true),
    exhaust: lumpOf('#efe1cf', '#8c6b55', false),
    cleanse: lumpOf('#f0fdff', '#4fd2ff', true),
    teleport: lumpOf('#f4ebff', '#9554ff', true)
  };

  // sizes below are times 2.6, rr2 = (a, b) => a + Math.random() * (b - a);
  const mote = (k, x, y, z, o) => {
    const p = { a: .45, b: .05, life: .6, ...o };
    p.a *= 2.6;
    p.b *= 2.6;
    puff(SPX[k], x, y, z, p);
  };
  const rr2 = (a, b) => a + Math.random() * (b - a);
  /* a burst when a spell is used. e is the summon event, or portin and portstop */
  function summonFx(e) {
    const u = e.u;
    const t = e.t;
    const h = u => 120 * (u.sz || 1);

    if (e.k === 'portin') {
      for (const [p, n] of [[e.from, 26], [u, 40]]) {
        for (let i = 0; i < n; i++) {
          const a = rr2(0, 6.28);
          const v = rr2(80, 260);
          mote('teleport', p.x + Math.cos(a) * 20, p.y + Math.sin(a) * 20, rr2(10, 60), {
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            vz: rr2(120, 420),
            g: 300,
            a: rr2(.5, .9),
            life: rr2(.5, .9)
          });
        }
      }
      for (let i = 0; i < 14; i++) {
        mote('teleport', u.x, u.y, i * 22, { vz: 260, a: .8, b: .1, life: .5 });
      }
      return;
    }

    if (e.k === 'portstop') {
      for (let i = 0; i < 14; i++) {
        const a = rr2(0, 6.28);
        mote(
          'teleport',
          u.x + Math.cos(a) * 40,
          u.y + Math.sin(a) * 40,
          rr2(20, 140),
          { vz: -80, g: 200, a: .4, life: .5 }
        );
      }
      return;
    }

    state(u).sp = { k: e.s, t: 0 };
    switch (e.s) {
      case 'ignite': {
        const n = 18;
        for (let i = 0; i < n; i++) {
          const q = i / n;
          mote('ignite', u.x + (t.x - u.x) * q, u.y + (t.y - u.y) * q, 90 + Math.sin(q * 3.14) * 60, {
            vx: (t.x - u.x) * .8,
            vy: (t.y - u.y) * .8,
            vz: 20,
            a: .5,
            b: .15,
            life: .35 * (1 - q) + .08
          });
        }
        for (let i = 0; i < 22; i++) {
          const a = rr2(0, 6.28);
          const v = rr2(60, 200);
          mote('ignite', t.x, t.y, rr2(40, 120), {
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            vz: rr2(80, 300),
            g: 260,
            a: rr2(.4, .8),
            life: rr2(.4, .8)
          });
        }
        state(t).sp = { k: 'ignited', t: 0 };
        return;
      }
      case 'exhaust': {
        for (let i = 0; i < 26; i++) {
          const a = rr2(0, 6.28);
          const r = rr2(10, 70);
          mote('exhaust', t.x + Math.cos(a) * r, t.y + Math.sin(a) * r, h(t) + rr2(20, 90), {
            vx: Math.cos(a + 1.6) * 60,
            vy: Math.sin(a + 1.6) * 60,
            vz: rr2(-160, -60),
            a: rr2(.6, 1.1),
            b: .2,
            life: rr2(.6, 1)
          });
        }
        state(t).sp = { k: 'exhausted', t: 0 };
        return;
      }
      case 'heal':
        for (const q of t ? [u, t] : [u]) {
          for (let i = 0; i < 30; i++) {
            const a = (i / 30) * 6.28;
            const r = rr2(30, 70);
            mote('heal', q.x + Math.cos(a) * r, q.y + Math.sin(a) * r, rr2(0, 40), {
              vx: -Math.sin(a) * 50,
              vy: Math.cos(a) * 50,
              vz: rr2(140, 300),
              a: rr2(.45, .8),
              b: .1,
              life: rr2(.6, 1)
            });
          }
        }
        return;
      case 'barrier':
        for (let i = 0; i < 40; i++) {
          const a = rr2(0, 6.28);
          const b = rr2(-.4, 1.2);
          const r = 95;
          mote(
            'barrier',
            u.x + Math.cos(a) * Math.cos(b) * r,
            u.y + Math.sin(a) * Math.cos(b) * r,
            70 + Math.sin(b) * r,
            { vx: -Math.cos(a) * 40, vy: -Math.sin(a) * 40, vz: 0, a: .55, b: .15, life: .45 }
          );
        }
        return;
      case 'cleanse':
        for (let i = 0; i < 36; i++) {
          const a = rr2(0, 6.28);
          const v = rr2(120, 320);
          mote('cleanse', u.x, u.y, rr2(40, 140), {
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            vz: rr2(60, 260),
            g: 380,
            a: rr2(.4, .8),
            life: rr2(.35, .7)
          });
        }
        return;
      case 'teleport':
        for (let i = 0; i < 20; i++) {
          const a = rr2(0, 6.28);
          mote('teleport', u.x + Math.cos(a) * 60, u.y + Math.sin(a) * 60, 0, {
            vz: rr2(200, 400),
            a: .6,
            b: .1,
            life: .7
          });
        }
        return;
    }
  }
  /* what lingers on a champion: a teleport column while channeling, embers while ignited, dust while exhausted, a
     bubble of sparks while the barrier holds */
  function summoning(u, x, y, z, dt) {
    const s = state(u);
    const sp = s.sp;
    const every = (k, n) => {
      s[k] = (s[k] || 0) - dt;
      if (s[k] > 0) return 0;
      s[k] = 1 / n;
      return 1;
    };
    const H = 120 * (u.sz || 1);

    if (u.dead) {
      s.sp = null;
      return;
    }
    if (sp) sp.t += dt;
    if (u.port && every('tpT', 45)) {
      const a = rr2(0, 6.28);
      const r = rr2(40, 75);
      mote('teleport', x + Math.cos(a) * r, y + Math.sin(a) * r, z, {
        vz: rr2(180, 340),
        vx: -Math.sin(a) * 40,
        vy: Math.cos(a) * 40,
        a: rr2(.35, .6),
        b: .05,
        life: .9
      });
    }
    if (u.ign && every('igT', 14)) {
      const a = rr2(0, 6.28);
      mote('ignite', x + Math.cos(a) * 30, y + Math.sin(a) * 30, z + rr2(30, H), {
        vz: rr2(60, 140),
        a: .35,
        b: .05,
        life: .7
      });
    }
    if (sp && sp.k === 'exhausted' && sp.t < 2.5 && every('exT', 10)) {
      const a = rr2(0, 6.28);
      mote('exhaust', x + Math.cos(a) * 26, y + Math.sin(a) * 26, z + H + 30, {
        vz: -70,
        vx: Math.cos(a) * 20,
        vy: Math.sin(a) * 20,
        a: .5,
        b: .25,
        life: .9
      });
    }
    if (sp && sp.k === 'barrier' && u.shield > 0 && sp.t < 3 && every('baT', 24)) {
      const a = rr2(0, 6.28);
      const b = rr2(-.3, 1.3);
      const r = 80 * (u.sz || 1);
      mote(
        'barrier',
        x + Math.cos(a) * Math.cos(b) * r,
        y + Math.sin(a) * Math.cos(b) * r,
        z + 70 + Math.sin(b) * r,
        { vz: 0, a: .3, b: .05, life: .5 }
      );
    }
    if (sp && sp.k === 'heal' && sp.t < 1 && every('heT', 20)) {
      const a = rr2(0, 6.28);
      mote('heal', x + Math.cos(a) * 34, y + Math.sin(a) * 34, z + rr2(0, 60), { vz: 220, a: .4, b: .05, life: .6 });
    }
    if (sp && sp.k === 'cleanse' && sp.t < .8 && every('clT', 20)) {
      const a = rr2(0, 6.28);
      mote('cleanse', x + Math.cos(a) * 40, y + Math.sin(a) * 40, z + rr2(0, H), { vz: 160, a: .35, b: .05, life: .5 });
    }
  }

  return { mote, summoning, SPX, summonFx };
};
