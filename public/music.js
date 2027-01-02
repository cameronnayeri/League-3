'use strict';
/* The background music and its player, above the list of looks left of the small map. The same volume is in Settings.
   A track goes round without a gap: every file has PAD seconds of extra music on both ends, so whatever silence an mp3 player adds
   at the start never lands in the loop. It stays for STAY seconds, always whole rounds, then fades into the next one, or it
   stays for good with Repeat on.
   Only the track that plays is loaded, and nothing before the first click or key, because browsers forbid sound until then.
   In a hidden tab and in the Workshop it goes quiet. game.js starts it and keeps the choices.
   A new track: the file in assets/music/ and a line in SONGS. How the loops are cut: people/Cameron/music/README.md */
(root => {
const PAD = 0.25;
const STAY = 230;
const FADE = 1.2; // how fast one track gives way to the next
const SONGS = [
  { key: 'citypop', name: 'Late train', len: 125.72292 },
  { key: 'pads', name: 'Vending machines', len: 47.98958 },
  { key: 'piano', name: 'Empty rooftop', len: 55.70465 },
  { key: 'bossa', name: 'Corner cafe', len: 84.01321 },
  { key: 'lofi', name: 'Coin laundry', len: 63.17229 },
  { key: 'drive', name: 'Night drive', len: 83.46975 },
  { key: 'dub', name: 'Side street', len: 79.99408 },
  { key: 'house', name: 'First train', len: 88.90452 }
];

const ICON = {
  back: 'M3 2h2v12H3zM14 2v12L6 8z',
  play: 'M3 1v14l11-7z',
  pause: 'M3 2h4v12H3zM9 2h4v12H9z',
  next: 'M11 2h2v12h-2zM2 2v12l8-6z'
};

/* o: the saved choices, { song, songOn, songVol, songStay }, and vols.all, the slider for everything. save() keeps them. quiet(): no music here (the Workshop) */
function start({ o, save, quiet, box }) {
  if (!SONGS.some(s => s.key === o.song)) o.song = SONGS[0].key;
  let ac = null;
  let out = null;
  let room = null; // takes the high end out while you stand in the smoke of a vent, like every other sound
  let dull = 0;
  let now = null; // what is playing: { key, src, gain, len, until }
  let want = 0; // goes up with every change, so a slow download never starts a track nobody waits for any more
  let failed = 0;
  const shown = new Set(); // things on the page that follow every change

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const at = () => SONGS.findIndex(s => s.key === o.song);
  const loud = () => ((Math.max(0, Math.min(100, +o.songVol || 0)) * o.vols.all) / 1e4) ** 1.5;
  const wanted = () => o.songOn && loud() > 0 && !document.hidden && !quiet();

  const drop = (t = FADE) => {
    if (!now) return;
    now.gain.gain.cancelScheduledValues(ac.currentTime);
    now.gain.gain.setTargetAtTime(0, ac.currentTime, t / 3);
    now.src.stop(ac.currentTime + t * 2);
    now = null;
  };

  async function put(key) {
    const my = ++want;
    const s = SONGS.find(q => q.key === key);
    try {
      const r = await fetch((root.at || String)(`assets/music/${key}.mp3`));
      if (!r.ok) throw new Error(r.status);
      const data = await r.arrayBuffer();
      if (my !== want) return;
      const buf = await ac.decodeAudioData(data);
      if (my !== want) return;
      drop();
      const src = ac.createBufferSource();
      const gain = ac.createGain();
      src.buffer = buf;
      src.loop = true;
      src.loopStart = PAD;
      src.loopEnd = PAD + s.len;
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, ac.currentTime, FADE / 3);
      src.connect(gain).connect(out);
      src.start(0, PAD);
      now = { key, src, gain, len: s.len, until: ac.currentTime + Math.ceil(STAY / s.len) * s.len };
      failed = 0;
    } catch {
      if (my !== want) return;
      want++;
      failed = Date.now(); // tried again a bit later, see tick()
    }
    loading = '';
  }

  /* makes what you hear match the choices. Safe to call at any time */
  let loading = '';
  function tick() {
    if (!ac) return;
    if (!wanted()) {
      /* the clock stands still while paused, so a track goes on where it was */
      if (ac.state === 'running' && !tick.off) {
        out.gain.setTargetAtTime(0, ac.currentTime, 0.12);
        tick.off = setTimeout(() => {
          tick.off = 0;
          if (!wanted()) ac.suspend();
        }, 600);
      }
      return;
    }
    clearTimeout(tick.off);
    tick.off = 0;
    if (ac.state !== 'running') ac.resume().catch(() => {});
    out.gain.setTargetAtTime(loud(), ac.currentTime, 0.12);
    if (now && now.key === o.song && !loading && !o.songStay && ac.currentTime > now.until - FADE) return step(1);
    if (now && now.key === o.song) {
      want++; // back on the track that still plays: whatever was on its way is not needed
      loading = '';
      return;
    }
    if (loading === o.song) return;
    if (failed && Date.now() - failed < 10000) return;
    loading = o.song;
    put(o.song);
  }

  const change = () => {
    save();
    for (const f of shown) f();
    tick();
  };
  const pick = key => {
    o.song = key;
    o.songOn = true;
    failed = 0;
    change();
  };
  function step(by) {
    pick(SONGS[(at() + by + SONGS.length) % SONGS.length].key);
  }
  const toggle = () => {
    const silent = !(o.songVol > 0); // Play with the volume at zero would do nothing you can hear
    if (silent) o.songVol = 35;
    o.songOn = silent || !o.songOn;
    change();
  };
  const volume = v => {
    o.songVol = v;
    if (v > 0 && !o.songOn) o.songOn = true;
    change();
  };

  const wake = () => {
    if (!ac) {
      if (!wanted()) return;
      try {
        ac = new AudioContext({ latencyHint: 'playback' });
      } catch {
        return;
      }
      out = ac.createGain();
      out.gain.value = 0;
      room = Snd.veil(ac, ac.destination);
      room.set(dull);
      out.connect(room.to);
    }
    tick();
  };
  addEventListener('pointerdown', () => setTimeout(wake), true); // after the click has done its work, so Pause as the first click stays quiet
  addEventListener('keydown', () => setTimeout(wake), true);
  document.addEventListener('visibilitychange', tick);
  setInterval(tick, 500);

  /* ---------- the player ---------- */
  const button = (cls, name, icon, go) => {
    const b = el('button', cls);
    b.innerHTML = `<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path fill="currentColor" d="${ICON[icon]}"/></svg>`;
    b.title = name;
    b.setAttribute('aria-label', name);
    b.onclick = () => {
      b.blur();
      go();
    };
    return b;
  };
  const list = el('div', 'songs');
  list.hidden = true;
  const title = el('button', 'song');
  const name = el('b');
  title.append(name);
  title.insertAdjacentHTML('beforeend', '<svg width="10" height="7" aria-hidden="true"><path d="M0 7l5-6 5 6z" fill="currentColor"/></svg>');
  title.title = 'Pick a track. Only you hear the music';
  const fold = v => {
    list.hidden = v;
    title.setAttribute('aria-expanded', !v);
  };
  fold(true);
  title.onclick = () => {
    title.blur();
    fold(!list.hidden);
  };
  const play = button('', 'Pause the music', 'pause', toggle);
  const stay = el('button', 'stay', 'Repeat');
  stay.title = 'Stay on this track';
  stay.onclick = () => {
    stay.blur();
    o.songStay = !o.songStay;
    // switched off late: the round that plays now is still finished
    while (now && now.until < ac.currentTime + 5) now.until += now.len;
    change();
  };
  const vol = el('input');
  Object.assign(vol, { type: 'range', min: 0, max: 100, step: 5, id: 'songvol', title: 'Music volume' });
  vol.setAttribute('aria-label', 'Music volume');
  vol.oninput = () => volume(+vol.value);
  vol.onchange = () => vol.blur();

  const row = el('div', 'songrow');
  const low = el('div', 'songrow');
  row.append(play, title);
  low.append(button('', 'Track before', 'back', () => step(-1)), button('', 'Next track', 'next', () => step(1)), vol, stay);
  box.replaceChildren(list, row, low);

  const draw = () => {
    const on = o.songOn && loud() > 0;
    name.textContent = SONGS[at()].name;
    box.classList.toggle('off', !on);
    play.querySelector('path').setAttribute('d', on ? ICON.pause : ICON.play);
    play.title = on ? 'Pause the music' : 'Play music';
    play.setAttribute('aria-label', play.title);
    stay.classList.toggle('on', !!o.songStay);
    stay.setAttribute('aria-pressed', !!o.songStay);
    vol.value = o.songVol;
    vol.style.setProperty('--p', vol.value + '%');
    list.replaceChildren(
      ...SONGS.map(s => {
        const b = el('button', s.key === o.song ? 'on' : '', s.name);
        b.onclick = () => {
          b.blur();
          pick(s.key);
          fold(true);
        };
        return b;
      })
    );
  };
  shown.add(draw);
  draw();

  const muffle = k => {
    if (k === dull) return;
    dull = k;
    if (room) room.set(k);
  };

  return {
    volume,
    tick,
    muffle,
    step,
    pick,
    wake,
    // for tests
    get now() {
      return now && { key: now.key, time: ac.currentTime, until: now.until, state: ac.state };
    }
  };
}

root.Music = { start, SONGS };
if (typeof module !== 'undefined' && module.exports) module.exports = root.Music;
})(globalThis);
