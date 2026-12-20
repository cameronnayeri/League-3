'use strict';
/*
  Plays effects made in Effekseer, the free effects editor. This file draws nothing by itself:
  the look of every effect lives in public/fx/<name>.efkefc, which is also the file the editor opens.
  The guide for making one is people/Omie/EFFECTS.md.

  How an effect sits in the world: the editor's +Z is the way it flies or was hit, +Y is up,
  and 1 unit in the editor is UNIT units in the game.
*/
window.Effects = (() => {
  const UNIT = 40;
  const FOLDER = 'fx/';

  function create(renderer, names) {
    const gl = renderer.getContext();
    const effects = new Map(); // name -> { effect, ready, stamp }
    const playing = new Set(); // effects that follow something, see follow()
    let context = null;

    effekseer.initRuntime('effekseer/effekseer.wasm', start, () => console.error('Effekseer could not start'));

    function start() {
      context = effekseer.createContext();
      context.init(gl, { instanceMaxCount: 4000, squareMaxCount: 8000 });
      context.setRestorationOfStatesFlag(false); // three.js is told to start over after each draw instead, which is cheaper
      names.forEach(load);
    }

    function load(name) {
      const entry = { ready: false };
      const failed = (why, path) => console.error(`Effect ${name} is missing something: ${path || why}`);
      entry.effect = context.loadEffect(`${FOLDER}${name}.efkefc?${Date.now()}`, 1, () => {
        entry.ready = true;
        const old = effects.get(name);
        effects.set(name, entry);
        if (old) context.releaseEffect(old.effect);
      }, failed);
      renderer.resetState();
    }

    /* Turns an effect so that its +Z points along (dx, dy) on the ground, lifted by rise. Column by column, as Effekseer wants it */
    const matrix = new Float32Array(16);
    function place(handle, at) {
      const flat = Math.hypot(at.dx || 0, at.dy || 0);
      const dx = flat ? at.dx / flat : 0;
      const dy = flat ? at.dy / flat : 1;
      const s = UNIT * (at.size || 1);
      matrix.set([
        -dy * s, dx * s, 0, 0,
        0, 0, s, 0,
        dx * s, dy * s, 0, 0,
        at.x, at.y, at.z, 1,
      ]);
      handle.setMatrix(matrix);
    }

    /* at: { x, y, z, dx, dy, size, tint }. Returns null while the effect is still loading, so callers can fall back */
    function play(name, at) {
      const entry = effects.get(name);
      if (!entry || !entry.ready) return null;
      const handle = context.play(entry.effect, 0, 0, 0);
      place(handle, at);
      if (at.tint) handle.setAllColor(...at.tint);
      return handle;
    }

    /* An effect that stays on something that moves. Call it every picture with the same key. When the calls stop, it finishes by itself */
    const followed = new Map();
    function follow(key, name, at) {
      let f = followed.get(key);
      if (!f) {
        const handle = play(name, at);
        if (!handle) return false;
        f = { handle };
        followed.set(key, f);
      }
      f.seen = true;
      place(f.handle, at);
      return true;
    }

    function draw(camera, dt) {
      if (!context) return;
      for (const [key, f] of followed) {
        if (!f.seen) {
          f.handle.stopRoot();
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

    /* On your own computer: save in the editor, switch back to the game, and the new version is there */
    if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) {
      window.addEventListener('focus', () => { if (context) names.forEach(load); });
    }

    return { play, follow, draw, clear, ready: name => !!(effects.get(name) || {}).ready };
  }

  return { create, UNIT };
})();
