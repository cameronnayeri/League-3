// Smokey's oil borrows Gimbal's tar (oil.js reads it out of tar.js): both still fit together, and nothing of tar's own outline is left in it
const said = require('./lib.js').ok; // before there is a window: the game's files look for one
globalThis.window = {};
(async () => { const url = f => require('url').pathToFileURL(require('path').join(__dirname, '../public', f)).href, Tar = await import(url('tar.js')), Oil = await import(url('oil.js'));
  let bad = 0; const ok = (c, s) => { if (!said(s, c)) bad++; };
  try { const o = Oil.recipe(Tar), all = o.head + o.surface; ok(!/half3|texelFetch\(pieces/.test(all), 'no strip outline left'); ok((all.match(/vec3 shape\(/g) || []).length === 1 && all.includes('oilAt'), 'one outline, made of spots'); ok(Object.keys(o.params).length <= 8, 'fits in the numbers a strip can have'); }
  catch (e) { ok(0, e.message); }
  console.log(bad ? 'oil FAILED' : 'oil ok'); process.exit(bad ? 1 : 0); })();
