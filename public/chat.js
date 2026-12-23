'use strict';
/* The chat at the bottom right: one for everyone who has this branch's site open, in the menu, the Workshop or a match.
   Enter opens it, Enter sends, Esc closes. It has its own line to the server (/chat), because in the menu there is no
   room to talk through. game.js starts it at the end and tells it the player's name.
   What people write only ever goes on the page as textContent, never as HTML */
(root => {
const SHOWN = 9000; // how long a new line stays while the chat is closed
const KEEP = 80; // lines on the page

/* on.name() and on.rename(name): the player's name. on.open(): the keys belong to the chat now. on.used(): somebody is here
   on.playing(): in a match */
function start(on) {
  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  };
  const box = el('div');
  const log = el('div', 'log');
  const hint = el('button', 'hint');
  const inp = el('input');
  box.id = 'chat';
  log.setAttribute('role', 'log');
  log.setAttribute('aria-label', 'Chat');
  hint.append(el('kbd', '', 'Enter'), 'Chat');
  inp.autocomplete = 'off';
  inp.spellcheck = false;
  box.append(log, inp, hint);
  document.body.append(box);

  let ws = null;
  let tries = 0;
  let heard = 0;
  let open = false;
  let naming = false; // the box asks for a name first
  let draft = '';
  let sent = ''; // comes back into the box when the server says it was too fast
  let tabbed = false; // moving through the menu with Tab: there Enter presses the button
  const known = new Set();

  /* ---------- lines ---------- */
  const add = (p, fresh = true) => {
    const low = log.scrollHeight - log.scrollTop - log.clientHeight < 30;
    log.append(p);
    while (log.children.length > KEEP) log.firstChild.remove();
    if (fresh) {
      setTimeout(() => p.classList.add('old'), SHOWN);
    } else {
      p.classList.add('old');
    }
    if (low || !open) log.scrollTop = log.scrollHeight;
    place();
  };
  const note = s => add(el('p', 'note', s));
  const line = (m, fresh) => {
    if (known.has(m.id)) return; // the line came back and the server sent the last ones again
    known.add(m.id);
    const p = el('p', m.me ? 'me' : '');
    p.append(el('b', '', m.name), ' ' + m.s);
    add(p, fresh);
  };

  /* ---------- where it sits: above whatever is at the bottom right already ---------- */
  function place() {
    let top = innerHeight - 8;
    let w = 0;
    for (const q of document.querySelectorAll('#corner,#menu>.patch,#bar')) {
      const r = q.getBoundingClientRect();
      if (!r.width || !r.height || r.bottom < innerHeight - 40 || r.right < innerWidth - 40) continue;
      top = Math.min(top, r.top);
      if (q.id === 'corner') w = r.width;
    }
    box.style.bottom = Math.round(innerHeight - top + 8) + 'px';
    box.style.width = w ? Math.round(Math.max(200, w - 8)) + 'px' : '';
    box.classList.toggle('play', on.playing());
  }
  setInterval(place, 300);
  addEventListener('resize', place);

  /* ---------- open and close ---------- */
  const ask = () => {
    naming = !on.name();
    inp.maxLength = naming ? 14 : 200;
    inp.value = naming ? '' : draft;
    inp.placeholder = naming ? 'Your name first, then Enter' : 'Message everyone';
    inp.setAttribute('aria-label', naming ? 'Your name' : 'Message everyone');
  };
  const show = () => {
    if (open) return;
    open = true;
    on.open();
    on.used();
    box.classList.add('open');
    ask();
    place();
    log.scrollTop = log.scrollHeight;
    inp.focus({ preventScroll: true });
  };
  const hide = () => {
    if (!open) return;
    open = false;
    if (!naming) draft = inp.value;
    box.classList.remove('open');
    log.scrollTop = log.scrollHeight;
    inp.blur();
  };

  const enter = () => {
    const s = inp.value.trim();
    if (!s) {
      inp.value = '';
      return hide();
    }
    if (naming) {
      on.rename(s);
      return ask();
    }
    if (!ws || ws.readyState !== 1) return note('No connection right now. Trying again');
    ws.send(JSON.stringify({ k: 'say', name: on.name(), s }));
    on.used();
    sent = s;
    inp.value = '';
    hide();
  };

  inp.addEventListener('keydown', e => {
    if (e.isComposing) return;
    e.stopPropagation(); // no key reaches the game while you type
    if (e.key === 'Enter') {
      e.preventDefault();
      if (!e.repeat) enter();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      hide();
    } else if (e.key === 'Tab') {
      e.preventDefault();
    }
  });
  inp.addEventListener('blur', hide);
  // reading back through the lines does not close it
  box.addEventListener('mousedown', e => {
    if (e.target !== inp) e.preventDefault();
  });
  hint.onclick = show;

  addEventListener('pointerdown', () => (tabbed = false), true);
  addEventListener('keydown', e => {
    if (e.key === 'Tab') tabbed = !on.playing();
    if (e.key !== 'Enter' || e.repeat || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.matches('textarea,select,input:not([type=range])')) return;
    if (tabbed && e.target.matches('button,a,[tabindex]')) return;
    e.preventDefault();
    show();
  });

  /* ---------- the line to the server ---------- */
  const dial = () => {
    ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/chat`);
    ws.onopen = () => {
      tries = 0;
      heard = Date.now();
    };
    ws.onmessage = e => {
      heard = Date.now();
      const m = JSON.parse(e.data);
      if (m.k === 'old') {
        m.all.forEach((q, i) => line(q, i >= m.all.length - 4)); // the last few show for a moment, the rest when you open it
      } else if (m.k === 'say') {
        line(m);
      } else if (m.k === 'slow') {
        if (!draft && !(open && inp.value)) {
          draft = sent;
          if (open && !naming) inp.value = sent;
        }
        note('Too fast. Wait a moment and send it again');
      }
    };
    ws.onclose = () => setTimeout(dial, Math.min(10000, 500 * ++tries));
    ws.onerror = () => {};
  };
  dial();
  setInterval(() => {
    if (ws.readyState !== 1) return;
    if (Date.now() - heard > 50000) return ws.close();
    ws.send('{"k":"hi"}');
  }, 20000);
  place();
}

root.Chat = { start };
})(window);
