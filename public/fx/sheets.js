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
  /* Our sheets are pictures with a list of at most 256 colors. This reads the file itself and gives plain bytes: upside down and with the see-through already in
     the colors, as the graphics card wants it. Not through ImageBitmap: pieces cut from one came out wrong on Cameron's computer (v287), and bytes are the same in every browser */
  async function unpack(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`${r.status} ${url}`);
    const file = new Uint8Array(await r.arrayBuffer()), see = new DataView(file.buffer), parts = [];
    if (see.getUint32(0) !== 0x89504e47) throw new Error('Not a PNG');
    let w = 0, h = 0, list = null, clear = [];
    for (let at = 8; at < file.length; ) {
      const n = see.getUint32(at), kind = String.fromCharCode(...file.subarray(at + 4, at + 8)), body = file.subarray(at + 8, at + 8 + n);
      if (kind === 'IHDR') { w = see.getUint32(at + 8); h = see.getUint32(at + 12); if (body[8] !== 8 || body[9] !== 3 || body[12]) throw new Error('Not a picture with a list of colors'); }
      else if (kind === 'PLTE') list = body;
      else if (kind === 'tRNS') clear = body;
      else if (kind === 'IDAT') parts.push(body);
      at += n + 12;
    }
    /* the colors as they arrive on the card, one number each */
    const four = new Uint8Array(1024), ink = new Uint32Array(four.buffer);
    for (let i = 0; i * 3 < list.length; i++) { const a = clear[i] ?? 255; for (let c = 0; c < 3; c++) four[i * 4 + c] = Math.round(list[i * 3 + c] * a / 255); four[i * 4 + 3] = a; }
    const raw = new Uint8Array(await new Response(new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
    if (raw.length !== (w + 1) * h) throw new Error('The picture is cut off');
    const out = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) {
      const at = y * (w + 1) + 1, how = raw[at - 1], up = at - w - 1, to = (h - 1 - y) * w;
      if (how) for (let x = 0; x < w; x++) {
        const a = x ? raw[at + x - 1] : 0, b = y ? raw[up + x] : 0, c = x && y ? raw[up + x - 1] : 0;
        let more = how === 1 ? a : how === 2 ? b : (a + b) >> 1;
        if (how === 4) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); more = pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }
        raw[at + x] += more;
      }
      for (let x = 0; x < w; x++) out[to + x] = ink[raw[at + x]];
    }
    return { w, h, tall: Math.max(16, Math.floor(STRIP / w)), data: new Uint8Array(out.buffer) };
  }

  if (typeof document === 'undefined' && typeof importScripts === 'function') {
    onmessage = async ({ data: { id, url } }) => {
      try { const made = await unpack(url); postMessage({ id, made }, [made.data.buffer]); } catch (e) { postMessage({ id, bad: String((e && e.message) || e) }); }
    };
    return;
  }

  const SELF = typeof document !== 'undefined' && document.currentScript ? document.currentScript.src : '';
  const AT_ONCE = 3; // pictures being unpacked or waiting for their turn. More would only fill the memory
  root.Sheets = R => {
    const THREE = R.three, gl = R.renderer, asked = new Map();
    let worker = null, id = 0, coming = [], going = false;
    const loader = new THREE.TextureLoader();
    /* any other kind of picture, or a browser that cannot do this: the browser's own way, all at once but still ahead of its first use */
    const here = (n, url) => loader.load(url, t => got({ id: n, made: { t, w: t.image.width, h: t.image.height } }), undefined, e => { const p = asked.get(n); asked.delete(n); if (p) { drop(p); p.bad = true; } console.error('Could not open an effect', url, e); wake(); });
    const got = ({ id: n, made, bad }) => { const p = asked.get(n); if (!p) return; if (bad) { console.warn('An effect is loaded the slow way', p.url, bad); return here(n, p.url); } asked.delete(n); p.made = made; p.n = 0; wake(); };
    try { worker = new Worker(SELF); worker.onmessage = e => got(e.data); worker.onerror = () => { worker.terminate(); worker = null; for (const [n, p] of asked) here(n, p.url); }; } catch { worker = null; }

    const drop = p => { coming = coming.filter(q => q !== p); if (p.tex) p.tex.dispose(); p.tex = p.made = null; p.there = p.asked = false; };
    const start = p => { p.asked = true; coming.push(p); asked.set(++id, p); p.id = id; if (worker) worker.postMessage({ id, url: p.url }); else here(id, p.url); };
    const looks = (p, t) => { t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = p.mips; t.magFilter = THREE.LinearFilter; t.minFilter = p.mips ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t; };
    /* one strip */
    const send = p => {
      const { t, w, h, tall, data } = p.made;
      if (t) { t.premultiplyAlpha = true; p.tex = looks(p, t); gl.initTexture(t); }
      else {
        if (!p.tex) { p.tex = looks(p, new THREE.DataTexture(null, w, h)); p.tex.source.dataReady = false; /* only makes room for it */ gl.initTexture(p.tex); }
        const y = p.n++ * tall, rows = Math.min(tall, h - y), last = y + rows >= h;
        p.tex.generateMipmaps = p.mips && last; // the small versions are made once, from the whole
        gl.copyTextureToTexture(new THREE.DataTexture(data.subarray(y * w * 4, (y + rows) * w * 4), w, rows), p.tex, null, new THREE.Vector2(0, y));
        if (!last) return;
      }
      p.made = null;
      p.there = true;
      p.size = w * h * 4 * (p.mips ? 4 / 3 : 1);
      coming = coming.filter(q => q !== p);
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
