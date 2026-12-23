'use strict';
/* node people/Clug/sound/pack.js   mixes what Clug picked on the board (picks.json) and packs it into public/assets/boulder.sfx.
   It is the same kind of pack people/Cameron/smokey/sfx.py makes. Which event plays which sound is in public/sound.js and public/boulder.js */
const fs = require('fs'), path = require('path');
const { render, SR } = require('./mix.js'), { load } = require('./board.js');
const picks = JSON.parse(fs.readFileSync(path.join(__dirname, 'picks.json'), 'utf8')), T = load(), at = {}, bits = [];
let p = 0;
for (const { id, mix } of picks) {
  for (const l of mix.layers) if (!l.off && !T[l.s + l.t]) throw new Error(`${id}: no take ${l.s + l.t}`);
  const x = render(mix, T, id.endsWith('loop')), b = Buffer.alloc(x.length * 2);
  x.forEach((v, i) => b.writeInt16LE(Math.round(v * 32000), i * 2));
  at[id] = [p, x.length]; p += x.length; bits.push(b);
  console.log(id.padEnd(10), mix.name.padEnd(18), (x.length / SR).toFixed(2) + ' s', 'top', x.reduce((m, v) => Math.max(m, Math.abs(v)), 0).toFixed(2));
}
let head = JSON.stringify({ rate: SR, at }); head += ' '.repeat((4 - head.length % 4) % 4);
const size = Buffer.alloc(4); size.writeUInt32LE(head.length);
const TO = path.join(__dirname, '../../../public/assets/boulder.sfx');
fs.writeFileSync(TO, Buffer.concat([size, Buffer.from(head), ...bits]));
console.log(`${Math.round(fs.statSync(TO).size / 1024)} KB`);
