'use strict';
/*
  Plays effects made in Effekseer, the free effects editor. This file draws nothing by itself:
  the look of every effect lives in public/fx/<name>.efkefc, which is also the file the editor opens.
  npm run fx splits them into layers and packs those into fx/layers.pack, the only file this reads.
  The guide for making one is people/Omie/EFFECTS.md.

  How an effect sits in the world: the editor's +Z is the way it flies or was hit, +Y is up,
  and 1 unit in the editor is UNIT units in the game.
*/
window.Effects = (() => {
  const UNIT = 40;
  const FOLDER = 'fx/';

  /* ---------- the sliders ---------- */
  /* key, name on the slider, smallest, largest, unit. 100 is how the layer was made */
  const DIALS = [['size', 'Size', 10, 400], ['wide', 'Width', 10, 400], ['long', 'Length', 10, 400], ['strong', 'Strength', 0, 300], ['speed', 'Speed', 20, 300]];
  const FIRST = { on: 1, size: 100, wide: 100, long: 100, strong: 100, speed: 100 };
  const tune = (() => {
    let ours = {}; // what everyone gets, public/fx/tune.json
    let mine = {}; // what was changed in this browser
    const read = () => { try { return clean(JSON.parse(localStorage.fxTune || '{}')); } catch { return {}; } };
    const save = () => { try { localStorage.fxTune = JSON.stringify(mine); } catch {} };
    /* only keys and numbers that make sense, because people paste these */
    function clean(all) {
      const out = {};
      for (const name in all || {}) {
        const v = {};
        if (all[name] && Number.isFinite(all[name].on)) v.on = all[name].on ? 1 : 0;
        for (const [k, , min, max] of DIALS) if (all[name] && Number.isFinite(all[name][k])) v[k] = Math.min(max, Math.max(min, all[name][k]));
        if (Object.keys(v).length) out[name] = v;
      }
      return out;
    }
    mine = read();
    return {
      start(all) { ours = clean(all); },
      was: (name, k) => (ours[name] || {})[k] ?? FIRST[k],
      get: (name, k) => (mine[name] || {})[k] ?? (ours[name] || {})[k] ?? FIRST[k],
      set(name, k, v) {
        const one = mine[name] || (mine[name] = {});
        one[k] = v;
        if (v === tune.was(name, k)) delete one[k];
        if (!Object.keys(one).length) delete mine[name];
        save();
      },
      changed: () => JSON.parse(JSON.stringify(mine)),
      paste(all) { mine = clean(all); save(); },
      reset() { mine = {}; save(); },
    };
  })();

  /* ---------- your own pictures in place of the ones in fx/tex ---------- */
  const SIDES = ['', '_line', '_core']; // a shape is up to three pictures: the body, the edge behind it and the light in it
  const pics = (() => {
    const links = {}; // picture file -> the address of its replacement
    let kept = {};
    try { kept = JSON.parse(localStorage.fxPics || '{}'); } catch {}
    const base = path => path.split('/').pop().replace('.png', '').replace(/_(line|core)$/, '');
    const load = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };

    /* A painting on black becomes white paint on nothing: the brighter, the more solid. The empty border is cut off. w and h: the size of the picture it replaces */
    async function prepare(src, w, h) {
      const img = await load(src);
      const k = Math.min(1, 512 / Math.max(img.width, img.height));
      const a = canvas(Math.max(1, Math.round(img.width * k)), Math.max(1, Math.round(img.height * k))), g = a.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, 0, a.width, a.height);
      const d = g.getImageData(0, 0, a.width, a.height), p = d.data;
      let top = 1, x0 = a.width, y0 = a.height, x1 = 0, y1 = 0;
      const value = i => (p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11) * p[i + 3] / 255;
      for (let i = 0; i < p.length; i += 4) top = Math.max(top, value(i));
      for (let i = 0; i < p.length; i += 4) {
        const v = Math.min(1, Math.max(0, (value(i) / top - .07) / .85)), x = i / 4 % a.width, y = Math.floor(i / 4 / a.width);
        p[i] = p[i + 1] = p[i + 2] = 255;
        p[i + 3] = Math.round(v * 255);
        if (v > .12) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      }
      if (x1 <= x0 || y1 <= y0) throw new Error('empty');
      g.putImageData(d, 0, 0);
      const c = canvas(w, h), cw = x1 - x0 + 1, ch = y1 - y0 + 1, fit = Math.min(w / cw, h / ch) * .94;
      c.getContext('2d').drawImage(a, x0, y0, cw, ch, (w - cw * fit) / 2, (h - ch * fit) / 2, cw * fit, ch * fit);
      return c.toDataURL('image/png');
    }

    /* the edge is the same picture a little fatter, the light only its brightest strokes */
    async function side(src, kind) {
      const img = await load(src), c = canvas(img.width, img.height), g = c.getContext('2d', { willReadFrequently: true });
      const fat = kind === '_line' ? Math.max(1, img.width * .018) : 0;
      for (let i = 0; i < (fat ? 10 : 1); i++) g.drawImage(img, Math.cos(i * .628) * fat, Math.sin(i * .628) * fat);
      if (kind === '_core') {
        const d = g.getImageData(0, 0, c.width, c.height);
        for (let i = 3; i < d.data.length; i += 4) d.data[i] = 255 * Math.max(0, (d.data[i] / 255 - .6) / .4) ** 1.4;
        g.putImageData(d, 0, 0);
      }
      return c.toDataURL('image/png');
    }
    const link = async data => URL.createObjectURL(await (await fetch(data)).blob()) + '#.png'; // the ending tells the player it is a picture
    async function use(name) {
      for (const s of SIDES) {
        const old = links[name + s];
        delete links[name + s];
        if (old) URL.revokeObjectURL(old.split('#')[0]);
        if (kept[name]) links[name + s] = await link(s ? await side(kept[name], s) : kept[name]);
      }
    }
    const save = () => { try { localStorage.fxPics = JSON.stringify(kept); return true; } catch { return false; } };
    return {
      base,
      ready: () => Promise.all(Object.keys(kept).map(n => use(n).catch(() => { delete kept[n]; }))),
      swap: path => links[path.split('/').pop().replace('.png', '')] || `${FOLDER}tex/${path.split('/').pop()}`,
      show: name => links[name] || `${FOLDER}tex/${name}.png`,
      has: name => !!kept[name],
      names: () => Object.keys(kept),
      async put(name, file) {
        const was = await load(`${FOLDER}tex/${name}.png`), src = URL.createObjectURL(file);
        try { kept[name] = await prepare(src, Math.max(256, was.width), Math.round(Math.max(256, was.width) * was.height / was.width)); } finally { URL.revokeObjectURL(src); }
        await use(name);
        return save();
      },
      async drop(name) { delete kept[name]; await use(name); save(); },
    };
  })();

  let pack = {}; // name -> its layers: { name, pics, blue, red }
  let reload = () => {};

  function create(renderer) {
    const gl = renderer.getContext();
    const loaded = new Map(); // 'eon_q_hit/Glow/red' -> { effect, ready }
    let context = null, data = null, from = 0;

    effekseer.initRuntime('effekseer/effekseer.wasm', start, () => console.error('Effekseer could not start'));

    async function start() {
      context = effekseer.createContext();
      context.init(gl, { instanceMaxCount: 4000, squareMaxCount: 8000 });
      context.setRestorationOfStatesFlag(false); // three.js is told to start over after each draw instead, which is cheaper
      await Promise.all([pics.ready(), fetch(FOLDER + 'tune.json').then(q => q.json()).then(tune.start).catch(() => {})]);
      await open();
    }

    async function open() {
      data = await (await fetch(FOLDER + 'layers.pack')).arrayBuffer();
      const size = new DataView(data).getUint32(0, true);
      pack = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 4, size)));
      from = 4 + size;
      loadAll(() => true);
    }

    /* Effekseer remembers a picture by its path, so a swapped one would never show. Each round of loading gets its own folder name in the file: tex becomes t01, t02 ... */
    let round = 0;
    function bytesOf(at, long) {
      const part = data.slice(from + at, from + at + long), b = new Uint8Array(part), n = String(round % 100).padStart(2, '0');
      for (let i = 0; i + 7 < b.length; i++) if (b[i] === 116 && !b[i + 1] && b[i + 2] === 101 && !b[i + 3] && b[i + 4] === 120 && !b[i + 5] && b[i + 6] === 47 && !b[i + 7]) { b[i + 2] = n.charCodeAt(0); b[i + 4] = n.charCodeAt(1); }
      return part;
    }

    function loadAll(which) {
      round++;
      for (const name in pack) for (const layer of pack[name]) if (which(layer)) for (const side of ['blue', 'red']) {
        const key = `${name}/${layer.name}/${side}`, entry = { ready: false }, [at, long] = layer[side];
        entry.effect = context.loadEffect(bytesOf(at, long), 1, () => {
          entry.ready = true;
          const old = loaded.get(key);
          loaded.set(key, entry);
          if (old) context.releaseEffect(old.effect);
        }, (why, path) => console.error(`Effect ${key} is missing something: ${path || why}`), pics.swap);
      }
      renderer.resetState();
    }
    reload = name => { if (context && data) loadAll(layer => layer.pics.some(p => pics.base(p) === name)); };

    /* Turns an effect so that its +Z points along (dx, dy) on the ground. Column by column, as Effekseer wants it */
    const matrix = new Float32Array(16);
    function place(handle, at, id) {
      const flat = Math.hypot(at.dx || 0, at.dy || 0);
      const dx = flat ? at.dx / flat : 0;
      const dy = flat ? at.dy / flat : 1;
      const all = id.split('/')[0], by = k => tune.get(id, k) / 100 * tune.get(all, k) / 100; // the layer's slider and the one for the whole effect
      const s = UNIT * (at.size || 1) * by('size'), wide = s * by('wide'), long = s * by('long');
      matrix.set([
        -dy * wide, dx * wide, 0, 0,
        0, 0, s, 0,
        dx * long, dy * long, 0, 0,
        at.x, at.y, at.z, 1,
      ]);
      handle.setMatrix(matrix);
    }

    /* at: { x, y, z, dx, dy, size }. name ends in _red for the other team. Returns its running layers, or null while it is still loading */
    function play(full, at) {
      const red = full.endsWith('_red'), name = red ? full.slice(0, -4) : full, out = [];
      if (!context || !pack[name]) return null;
      for (const layer of pack[name]) {
        const entry = loaded.get(`${name}/${layer.name}/${red ? 'red' : 'blue'}`), id = `${name}/${layer.name}`;
        if (!entry) return null;
        if (!tune.get(id, 'on') || !tune.get(name, 'on')) continue;
        /* stronger than it was made: the same layer again on top */
        for (let left = tune.get(id, 'strong') / 100 * tune.get(name, 'strong') / 100; left > .01; left--) {
          const handle = context.play(entry.effect, 0, 0, 0);
          if (!handle) break;
          place(handle, at, id);
          if (left < 1) handle.setAllColor(255, 255, 255, Math.round(left * 255));
          handle.setSpeed(tune.get(id, 'speed') / 100 * tune.get(name, 'speed') / 100);
          out.push({ handle, id });
        }
      }
      return out;
    }

    /* An effect that stays on something that moves. Call it every picture with the same key. When the calls stop, it finishes by itself */
    const followed = new Map();
    function follow(key, name, at) {
      let f = followed.get(key);
      if (!f) {
        const layers = play(name, at);
        if (!layers) return false;
        f = { layers };
        followed.set(key, f);
      }
      f.seen = true;
      for (const l of f.layers) place(l.handle, at, l.id);
      return true;
    }

    function draw(camera, dt) {
      if (!context) return;
      for (const [key, f] of followed) {
        if (!f.seen) {
          for (const l of f.layers) l.handle.stopRoot();
          followed.delete(key);
        }
        f.seen = false;
      }
      context.update(dt * 60);
      context.setProjectionMatrix(camera.projectionMatrix.elements);
      context.setCameraMatrix(camera.matrixWorldInverse.elements);
      context.draw();
      renderer.resetState();
    }

    function clear() {
      if (context) context.stopAll();
      followed.clear();
    }

    /* On your own computer: save in the editor, npm run fx, switch back to the game, and the new version is there */
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.addEventListener('focus', () => { if (context) open(); });

    return { play, follow, draw, clear };
  }

  return { create, UNIT, DIALS, tune, pics, layers: name => pack[name] || [], async picture(name, file) { const ok = file ? await pics.put(name, file) : (await pics.drop(name), true); reload(name); return ok; } };
})();
