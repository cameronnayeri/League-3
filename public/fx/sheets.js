'use strict';
/* Gets the pictures of the drawn effects (drawn.js) ready behind the game, so nothing stands still when an ability is used for the first time.
   Such a picture is up to 4000 pixels wide, 60 MB once it is unpacked. Left to the browser, it is unpacked and sent to the graphics card in the very picture
   that needs it first, and the game stops for that long. Here a worker unpacks it, and it goes to the graphics card in strips, one a picture.
   What arrives there is the same, pixel for pixel. This file is two things: in the page it hands out the work, and it starts itself a second time as the worker.

     const Q = Sheets(R)
     const p = Q.picture(url, mips)     nothing is loaded yet. p.tex is there once p.there is true
     Q.next = () => p or null           asked whenever there is room for one more: which picture is wanted most
     Q.wake()                           something may be wanted now
     Q.free(p)                          takes it off the graphics card. It can be asked for again
     Q.busy                             something is on its way
     Q.bytes                            what all of them take there, with those on their way */
(root => {
  const STRIP = 1e6; // pixels in one strip, 4 MB
  /* upside down and with the see-through already in the colors, as the graphics card wants it */
  const HOW = { imageOrientation: 'flipY', premultiplyAlpha: 'premultiply', colorSpaceConversion: 'none' };
  async function unpack(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    const all = await createImageBitmap(await r.blob(), HOW), w = all.width, h = all.height, tall = Math.max(16, Math.floor(STRIP / w)), strips = [];
    for (let y = 0; y < h; y += tall) strips.push(await createImageBitmap(all, 0, y, w, Math.min(tall, h - y)));
    all.close();
    return { w, h, tall, strips };
  }

  if (typeof document === 'undefined' && typeof importScripts === 'function') {
    onmessage = async ({ data: { id, url } }) => {
      try { const made = await unpack(url); postMessage({ id, made }, made.strips); } catch (e) { postMessage({ id, bad: String((e && e.message) || e) }); }
    };
    return;
  }

  const SELF = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
  const AT_ONCE = 3; // pictures being unpacked or waiting for their turn. More would only fill the memory
  root.Sheets = R => {
    const THREE = R.three, gl = R.renderer, asked = new Map();
    let worker = null, id = 0, coming = [], going = false;
    const here = (n, url) => unpack(url).then(made => got({ id: n, made }), e => { const p = asked.get(n); asked.delete(n); if (p) { drop(p); p.bad = true; } console.error('Could not open an effect', url, e); wake(); });
    /* without a worker, or for a picture it could not open, the page does it. The browser still unpacks it on the side */
    const got = ({ id: n, made, bad }) => { const p = asked.get(n); if (!p) { if (made) for (const s of made.strips) s.close(); return; } if (bad) return here(n, p.url); asked.delete(n); p.made = made; p.n = 0; wake(); };
    try { worker = new Worker(SELF); worker.onmessage = e => got(e.data); worker.onerror = () => { worker.terminate(); worker = null; for (const [n, p] of asked) here(n, p.url); }; } catch { worker = null; }

    const drop = p => { coming = coming.filter(q => q !== p); if (p.made) for (const s of p.made.strips.slice(p.n)) s.close(); if (p.tex) p.tex.dispose(); p.tex = p.made = null; p.there = p.asked = false; };
    /* TEMPORARY, the way it was before: strips came out wrong in a real browser. The whole picture at once, still ahead of its first use */
    const loader = new THREE.TextureLoader();
    const start = p => {
      p.asked = true; p.id = ++id; asked.set(id, p); coming.push(p); const n = id;
      loader.load(p.url, t => { if (asked.get(n) !== p) return; asked.delete(n); p.made = { t, w: t.image.width, h: t.image.height, strips: [] }; p.n = 0; wake(); }, undefined, e => { asked.delete(n); drop(p); p.bad = true; console.error('Could not open an effect', p.url, e); wake(); });
    };
    const send = p => {
      const { t, w, h } = p.made;
      t.colorSpace = THREE.NoColorSpace; t.premultiplyAlpha = true; t.generateMipmaps = p.mips; t.minFilter = p.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true;
      gl.initTexture(t); p.tex = t; p.made = null; p.there = true; p.size = w * h * 4 * (p.mips ? 4 / 3 : 1); coming = coming.filter(q => q !== p);
    };
    const turn = () => {
      going = false;
      while (coming.length < AT_ONCE) { const p = Q.next(); if (!p || p.asked || p.bad) break; start(p); }
      /* nobody sees a stop under the loading screen or in a tab that is not in front */
      const until = performance.now() + (R.dry || document.hidden ? 25 : 0);
      do { const p = coming.find(q => q.made); if (!p) break; send(p); } while (performance.now() < until);
      if (coming.some(q => q.made)) wake();
      else if (coming.length < AT_ONCE && Q.next()) wake();
    };
    const wake = () => { if (going) return; going = true; if (document.hidden) setTimeout(turn, 50); else requestAnimationFrame(turn); };
    const all = new Set();
    const Q = {
      next: () => null, wake,
      picture(url, mips) { const p = { url: new URL(url, location.href).href, mips, tex: null, there: false, asked: false, bad: false, size: 0 }; all.add(p); return p; },
      free(p) { if (p.asked) { asked.delete(p.id); drop(p); } },
      get busy() { return coming.length > 0; },
      get bytes() { let n = 0; for (const p of all) if (p.there) n += p.size; else if (p.made) n += p.made.w * p.made.h * 5.4; return n; }
    };
    return Q;
  };
})(typeof window === 'undefined' ? self : window);
