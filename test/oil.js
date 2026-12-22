// Smokey's oil borrows Servo's tar (oil.js reads it out of tar.js): both still fit together, and nothing of tar's own outline is left in it
globalThis.window = {};
(async () => { const url = f => require('url').pathToFileURL(require('path').join(__dirname, '../public', f)).href, Tar = await import(url('tar.js')), Oil = await import(url('oil.js'));
  let bad = 0; const ok = (c, s) => { if (!c) { bad++; console.log('BAD', s); } };
  try { const o = Oil.recipe(Tar), all = o.head + o.surface; ok(!/reach\(|prepare\(/.test(all), 'no strip outline left'); ok((all.match(/float shape\(/g) || []).length === 1 && all.includes('oilAt'), 'one outline, made of spots'); ok(Object.keys(o.params).length <= 8, 'fits in the numbers a strip can have'); }
  catch (e) { ok(0, e.message); }
  console.log(bad ? 'oil FAILED' : 'oil ok'); process.exit(bad ? 1 : 0); })();
