// a bad line between player and server: adds delay each way plus jitter, always in order, like TCP
const net = require('net');

module.exports = (from, to, delay, jit) =>
  net
    .createServer(a => {
      const b = net.connect(to, '127.0.0.1');
      a.setNoDelay(true);
      b.setNoDelay(true);
      const pipe = (s, d) => {
        let last = 0;
        const q = [];
        const go = () => {
          while (q.length && q[0].t <= performance.now()) {
            if (d.writable) {
              d.write(q.shift().x);
            } else {
              q.shift();
            }
          }
          if (q.length) setTimeout(go, Math.max(0, q[0].t - performance.now()));
        };
        s.on('data', x => {
          const t = (last = Math.max(last, performance.now() + delay + Math.random() * jit));
          q.push({t,x});
          if (q.length === 1) setTimeout(go, t - performance.now());
        });
        s.on('close', () => setTimeout(() => d.destroy(), delay));
        s.on('error', () => {});
      };
      pipe(a, b);
      pipe(b, a);
    })
    .listen(from);
