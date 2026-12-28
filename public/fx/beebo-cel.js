'use strict';
/* Beebo in style 2. What is not in here is drawn the current way. How it works: public/fx/restyle.js, how it should look: people/Cameron/PARTICLES.md
   So far only the trail of his bat (W): the sweeping slash of the style test, as that guide asks for anything that slashes, in the pale violet light of his bat.
   It reaches as far as the bat does, and a swing that was wound up longer is drawn bigger and lasts a little longer */
(window.Restyle ||= {})['beebo-cel'] = D => {
  D.palette('beebo bat', { DEEP: '#6a4fd6', LIT: '#b9a2ff', CORE: '#f4f0ff' });
  return {
    show: {
      /* the bat sets off: e.dx, e.dy where to, e.n how far wound up from 0 to 1, e.r the reach of the bat */
      bbcut(e, u) {
        const f = D.clamp(e.n || 0, 0, 1), q = D.play({ x: u.x, y: u.y, dx: e.dx, dy: e.dy, far: 1e4 }, .6 + .15 * f, (q, t) => { D.like.cel.sweep.cut(q, t * (1.25 - .25 * f)); }, { color: 'beebo bat', follow: u });
        q.slash = (e.r || 175) * (.8 + .3 * f);
      }
    }
  };
};
