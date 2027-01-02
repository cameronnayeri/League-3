/* The tank items over a slow line: what the bag shows, the reach drawn on the street, and a bond that both sides of it know about */
const { ok, wait, up, online } = require('./lib.js');
(async () => {
  const { srv, player, server } = online(); await up(server);
  const A = player('Cam', 'clobber', 'ARENA'); for (let i = 0; i < 100 && !(A.M && A.M.ready); i++) await wait(100);
  const B = player('Omi', 'clobber', 'ARENA'); for (let i = 0; i < 100 && !(B.M && B.M.ready); i++) await wait(100);
  const C = player('Clu', 'clobber', 'ARENA'); for (let i = 0; i < 100 && !(C.M && C.M.ready); i++) await wait(100);
  const me = () => A.M.me, pal = [B, C].find(q => A.M.w.units.some(u => u.id === q.M.me.id && u.team === 0));
  A.L.send({ k: 'pt', a: 'free', v: false }); A.L.send({ k: 'pt', a: 'gold', n: 20000 }); await wait(400);
  for (const item of ['hparms1', 'hpar1', 'hparmrhaste1']) A.M.cmd({ k: 'buy', item }); await wait(600);
  ok('bought online', me().items.join() === 'hparms1,hpar1,hparmrhaste1', me().items.join());
  ok('the page works out the same speed', Math.abs(me().ms - 340 * 1.04) < .6, me().ms);
  ok('the reach of Blaze arrives', me().blz === 325, me().blz);
  A.M.cmd({ k: 'move', x: me().x + 500, y: me().y }); await wait(1500);
  ok('the bag counts Stride', me().tally.hparms1 && me().tally.hparms1.n > 0, JSON.stringify(me().tally));
  ok('there is somebody to bind to', !!pal);
  if (pal) { A.M.cmd({ k: 'use', slot: 2, x: me().x, y: me().y }); await wait(700); const to = A.M.w.units.find(u => u.id === me().bondTo); ok('bound to the closest ally', !!to && to !== me() && to.team === me().team && me().tally.hparmrhaste1.on, me().bondTo); ok('the friend sees it too', pal.M.w.units.some(u => u.id === me().id && u.bondTo === me().bondTo)); }
  srv.kill(); process.exit(process.exitCode);
})();
