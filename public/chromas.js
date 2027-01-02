/* The guns and coats of one champion to pick from: the same champion and the same numbers, with other moves and another look. Everyone in the match sees them.
   This file is only lists. world.js draws them, server.js checks which one a player may have. Only Rook has any.

   weapon: 1   another weapon, picked in the menu and the testing tools. first is the name of number 0. What differs is in crow.js (six) and in her look in champs.js
   weapons, coat: [a, b]   two choices of two, each with buttons of its own. Both go into the one number: the weapon, plus 2 for the second coat, so the list has
   every mix. The first of each is what everybody starts with, bots too. Rook: only the shawl over her shoulders (bare in crow.js, and gfx.js leaves the long part out), or her long cape
   Players' choices are kept by number, so a new one goes at the end of list */
(root => {
const LIST = {
  crow: { weapon: 1, first: 'Revolver, shawl', pics: 0, parts: {}, weapons: ['Revolver', 'Repeater'], coat: ['Shawl', 'Long cape'], list: [{ name: 'Repeater, shawl' }, { name: 'Revolver, long cape' }, { name: 'Repeater, long cape' }] } };

const has = k => Object.prototype.hasOwnProperty.call(LIST, k);
/* a number that is really one of this champion's chromas, or 0 */
const clean = (k, n) => (has(k) && Number.isInteger(n) && n > 0 && n <= LIST[k].list.length ? n : 0);
/* the two colors of the button for one: his coat and what stands out next to it */
const dots = (k, n) => { const c = LIST[k], q = n ? { ...c.parts, ...c.list[n - 1] } : c.parts; return [q.coat, q.boots || q.band]; };
const nameOf = (k, n) => (n ? LIST[k].list[n - 1].name : LIST[k].first || 'Original');
/* a button for each chroma, for the menu and the testing tools. Only in the page. coat: the buttons of the second choice instead. Each keeps what the other one is at */
const buttons = (k, on, pick, off, coat) => Array.from({ length: LIST[k].coat ? 2 : LIST[k].list.length + 1 }, (_, i) => {
  const n = !LIST[k].coat ? i : coat ? (on & 1) | i << 1 : (on & 2) | i;
  const b = document.createElement('button'), arm = LIST[k].weapon, [x, y] = arm ? [] : dots(k, n), name = LIST[k].coat ? LIST[k][coat ? 'coat' : 'weapons'][i] : nameOf(k, n);
  b.type = 'button'; b.title = name; b.setAttribute('aria-label', (coat ? 'Coat: ' : arm ? 'Weapon: ' : 'Colors: ') + name); b.setAttribute('aria-pressed', n === on); b.classList.toggle('on', n === on); b.disabled = !!off;
  if (arm) { b.classList.add('arm'); b.textContent = name; } else { b.style.setProperty('--a', x); b.style.setProperty('--b', y); }
  b.onclick = () => { b.blur(); pick(n); }; return b; });
root.Chromas = { buttons, LIST, has, clean, dots, nameOf };
})(typeof window !== 'undefined' ? window : globalThis);
if (typeof module !== 'undefined') module.exports = globalThis.Chromas;
