/* Every champion in styles 2 and 5 (public/fx/<name>-cel.js and -laser.js): the files are on the page, load, and only name events, shots and zones that exist */
const { ok } = require('./lib.js');
const fs = require('fs'), path = require('path'), pub = path.join(__dirname, '..', 'public'), page = fs.readFileSync(path.join(pub, 'page.html'), 'utf8');
const rules = ['champs.js', 'engine.js', 'boulder.js', 'tarot.js', 'crow.js', ...fs.readdirSync(path.join(pub, 'crow')).map(f => 'crow/' + f)].map(f => fs.readFileSync(path.join(pub, f), 'utf8')).join('\n').replace("'tarot' + NAMES[i]", "'tarotchariot' 'tarottower' 'tarotstar' 'tarothanged' 'tarotsun'"); // Tarot puts these five names together
const said = k => rules.includes(`'${k}'`) || new RegExp(`\\b${k}\\b`).test(rules) || new RegExp(`'${k.replace(/\d$/, '')}' \\+`).test(rules);
globalThis.window = {};
/* stands in for all the drawing tools */
const any = () => new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 1 : k === Symbol.iterator ? function* () {} : any(), apply: () => any(), construct: () => any() });
const files = fs.readdirSync(path.join(pub, 'fx')).filter(f => /-(cel|laser)\.js$/.test(f));
ok('there are files for both styles', files.length > 0 && files.length % 2 === 0, files.length);
/* files a style is made from: on the page they stand before it, so they are loaded first here too */
for (const [f, by] of [['roamer-lantern.js', 'roamer-cel.js'], ['roamer-links.js', 'roamer-cel.js'], ['roamer-spot.js', 'roamer-cel.js']]) { const at = page.indexOf(`src="fx/${f}"`); ok(f + ' is on the page before ' + by, at > 0 && at < page.indexOf(`src="fx/${by}"`)); require(path.join(pub, 'fx', f)); }
/* drawings of abilities that were taken out, kept on purpose: the Workshop plays them under Not used now */
const KEPT = ['ikewmark', 'ikewstab'], shelf = fs.readFileSync(path.join(pub, 'fx', 'names.js'), 'utf8');
for (const n of KEPT) ok(n + ' is kept, and the Workshop still plays it', !said(n) && shelf.includes(`'${n}'`));
for (const f of files) {
  ok(f + ' is on the page', page.includes(`src="fx/${f}"`));
  const had = new Set(Object.keys(window.Restyle || {}));
  let made = null, why = '';
  try { require(path.join(pub, 'fx', f)); const id = Object.keys(window.Restyle).find(k => !had.has(k)); if (!id) throw new Error('it adds nothing to Restyle'); const [, key] = id.match(/^(.*)-(cel|laser)$/); if (key !== 'spells' && !Cast.LIST[key]) throw new Error('no champion ' + key); made = window.Restyle[id](any()); } catch (e) { why = e.message; }
  ok(f + ' loads', !!made && !why, why);
  if (!made) continue;
  const odd = Object.keys(made).filter(k => !['show', 'basic', 'shot', 'gone', 'zone', 'body', 'on', 'step', 'clear', 'off'].includes(k));
  const lost = ['show', 'shot', 'gone', 'zone'].flatMap(k => Object.keys(made[k] || {}).filter(n => !['wall', 'plain', 'auto', 'portin', 'portstop', ...KEPT].includes(n) && !said(n)).map(n => k + ' ' + n));
  ok(f + ' only names what exists', !odd.length && !lost.length, [...odd, ...lost].join(', '));
}
