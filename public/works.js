/* Heavy work behind the page, so the page never stands still for it: making a map (mapgen.js) and turning one into the 3D city (city.js).
   This file is two things. In the page it hands out the work, and it starts itself a second time as a worker, which does it. Both run the same code
   (mapgen.js, city.js, pieces.js), so the result is the same wherever it was made. Nothing is kept from visit to visit, so nothing can be out of date.
   A browser that cannot do this makes everything in the page, as before.

   Works.map(doc)                  makes this map ahead. When the game asks makeMap() for it later, it is there at once
   Works.wait(fn)                  true when a map is still being made: fn is called when it is there
   Works.city(M, opts, tools, fn)  City.build() with all its arrays for the graphics card, given to fn. Asked again before it was there: only the last one counts
   Works.making, Works.busy        a map, a city is still being made */
(root => {
const SIZE = 1300; // how big the pieces of the city are, see mesh() in gfx.js

/* what world.js needs of a city: { solid, pool: arrays for R.mesh(), towers, lots, houses } */
function city(M, opts, { tri }) {
  const c = (M.art ? root.Coast : root.City).build(M, opts, { rng: Pieces.rng, tri });
  const cut = (layers, size) => Object.fromEntries(Object.entries(layers).map(([k, g]) => [k, Pieces.cut(g.v, size)]));
  return {
    layers: cut(c.layers, SIZE),
    towers: c.towers.map(t => ({ x: t.x, y: t.y, layers: cut(t.layers) })),
    lots: c.auto || [],
    houses: c.houses || [],
    ...(c.picture && { box: c.box, picture: c.picture.transferToImageBitmap ? c.picture.transferToImageBitmap() : c.picture }) // the painted ground, see coast.js
  };
}
const map = p => {
  const raw = root.makeMap(p);
  if (p.edits && p.edits.length) root.editMap(raw, p.edits); // it keeps its steps in raw
  return raw;
};

/* ---------- the worker ---------- */
if (typeof document === 'undefined') {
  let tools = null;
  const start = async ({ files, three }) => {
    importScripts(...files);
    const T = await import(three);
    return {
      tri: p => T.ShapeUtils.triangulateShape(p.map(v => new T.Vector2(v[0], v[1])), [])
    };
  };
  const arrays = (o, out = new Set()) => {
    if (ArrayBuffer.isView(o)) out.add(o.buffer);
    else if (o && typeof o === 'object') for (const k in o) arrays(o[k], out);
    return out;
  };
  onmessage = async ({ data: d }) => {
    try {
      if (d.files) {
        tools = start(d);
        await tools;
        return;
      }
      const at = performance.now();
      if (d.map) {
        const raw = map(d.map);
        postMessage({ id: d.id, made: raw, ms: performance.now() - at });
      } else {
        const t = await tools;
        const made = city(d.M, d.opts, t);
        postMessage({ id: d.id, made, ms: performance.now() - at }, [...arrays({ ...made, lots: 0, houses: 0, picture: 0 }), ...(made.picture ? [made.picture] : [])]);
      }
    } catch (e) {
      postMessage({ id: d.id, bad: String((e && e.message) || e) });
    }
  };
  return;
}

/* ---------- the page ---------- */
const note = (name, ms) => window.Perf && Perf.note('behind', name, performance.now() - ms, ms);
let worker = null;
let id = 0;
const jobs = new Map(); // number -> what to do with the answer. Called with nothing when there is none
const quit = why => {
  if (worker) console.warn('No help from behind the page', why);
  worker?.terminate();
  worker = null;
  const l = [...jobs.values()];
  jobs.clear();
  for (const f of l) f(null);
};
const ask = (what, fn) => {
  jobs.set(++id, fn);
  try {
    worker.postMessage({ id, ...what });
  } catch (e) {
    quit(e);
  }
};
try {
  const file = f => document.querySelector(`script[src^="${f}"], script[src^="/${f}"]`).src;
  worker = new Worker(document.currentScript.src);
  worker.onerror = e => quit(e.message);
  worker.onmessage = ({ data: { id: n, made, ms, bad } }) => {
    const f = jobs.get(n);
    if (bad && !f?.soft) return quit(bad);
    jobs.delete(n);
    f(made, ms);
  };
  worker.postMessage({
    files: ['clipper.js', 'mapgen.js', 'city.js', 'coast.js', 'pieces.js'].map(file),
    three: new URL(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports['/three/three.core.js'], location.href).href
  });
} catch (e) {
  quit(e);
}

/* ---------- maps made ahead ---------- */
const keyOf = p => JSON.stringify({ ...p, edits: 0, bld: 0, off: 0 });
const ready = new Map(); // the last few, see keyOf
const coming = new Set();
let waiting = [];
const make = root.makeMap;
root.makeMap = p => {
  const m = ready.get(keyOf(p));
  return m ? { ...m, steps: m.steps && m.steps.slice() } : make(p); // steps: each match changes its own list
};
Object.assign(root.makeMap, make);

let last = null; // the city that was asked for last, while it is not there yet
let running = false;
function next() {
  if (!last || running) return;
  const { M, opts, tools, fn } = last;
  if (!worker) {
    last = null;
    return fn(city(M, opts, tools));
  }
  const mine = last;
  running = true;
  ask({ M, opts }, (made, ms) => {
    running = false;
    if (mine === last && made) {
      last = null;
      note('The city', ms);
      fn(made);
    }
    next(); // a newer one was asked for meanwhile, or this one has to be made here
  });
}

root.Works = {
  map(p) {
    const k = keyOf(p);
    if (!worker || ready.has(k) || coming.has(k) || p.arena) return; // the arena is drawn by hand, there is nothing to work out
    coming.add(k);
    const got = (raw, ms) => {
      coming.delete(k);
      if (raw) {
        note('The map', ms);
        ready.set(k, raw);
        if (ready.size > 4) ready.delete(ready.keys().next().value);
      }
      if (coming.size) return;
      const l = waiting;
      waiting = [];
      for (const f of l) f();
    };
    got.soft = true; // a drawing that makes no map is no reason to stop working: the game asks makeMap() itself and says what is wrong
    ask({ map: p }, got);
  },
  wait(fn) {
    if (!coming.size) return false;
    waiting.push(fn);
    return true;
  },
  city(M, opts, tools, fn) {
    last = { M, opts, tools, fn };
    next();
  },
  get making() {
    return coming.size > 0;
  },
  get busy() {
    return !!last;
  }
};
/* the home screen, the Workshop and practice all start on the city map. A page that opens in the arena has no use for it yet, see `first` in game.js */
const arena = /^#arena$/i.test(location.hash) || (!/^\?effects/.test(location.search) && !location.hash && root.BUILD && BUILD.branch !== 'main');
if (!arena) Works.map(Moba.cleanMap(MAPS.city));
})(typeof window !== 'undefined' ? window : globalThis);
