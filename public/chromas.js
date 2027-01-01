/* Chromas: other colors for a champion. Same model, same moves, same effects, only the clothes change. Everyone in the match sees them.
   This file is only lists. gfx.js paints them (chroma), world.js asks for them, server.js checks which one a player may have.

   For each champion:
     pics   how many pictures the model has. For each one there is a mask, assets/chroma/<key>.<n>.png, which says what part every spot belongs to
     parts  the parts, in the order of the mask, and what color each has now (what people/Cameron/chroma/mask.py prints)
     dyed   parts that turn white by a mask of their own (Clobber's hair and gloves at a full combo)
     list   the chromas: a name, and the new color of each part. A part that is not named keeps its color, light and dark stay as painted

   weapon: 1   not colors but another weapon: the same champion with other moves, picked with the same buttons. first is the name of number 0. Such a champion has no
   masks and parts. Rook has two: a revolver and a repeater. What differs is in crow.js (six) and in her look in champs.js
   weapons, coat: [a, b]   two choices of two, each with buttons of its own. Both go into the one number: the weapon, plus 2 for the second coat, so the list has
   every mix. The first of each is what everybody starts with, bots too. Rook: only the shawl over her shoulders (bare in crow.js, and gfx.js leaves the long part out), or her long cape

   A new chroma is one line in list, at the end: players' choices are kept by number. Another champion needs a mask first, see mask.py.
   0 is always the champion as made. Skin, face, stickers and buttons are never recolored */
(root => {
const LIST = {
  crow: { weapon: 1, first: 'Revolver, shawl', pics: 0, parts: {}, weapons: ['Revolver', 'Repeater'], coat: ['Shawl', 'Long cape'], list: [{ name: 'Repeater, shawl' }, { name: 'Revolver, long cape' }, { name: 'Repeater, long cape' }] },
  clobber: { pics: 1, dyed: ['gloves', 'hair'], parts: { coat: '#891d19', gloves: '#143c6e', boots: '#143c6e', shorts: '#9c9899', hair: '#2a2c29' }, list: [
    { name: 'Midnight', coat: '#22305f', gloves: '#c98a1e', boots: '#c98a1e', shorts: '#a8a39a' },
    { name: 'Jade', coat: '#1f7355', gloves: '#6e2a1e', boots: '#6e2a1e', shorts: '#aa9f82' },
    { name: 'Sakura', coat: '#cf7896', gloves: '#54357a', boots: '#54357a', shorts: '#ada3aa' },
    { name: 'Tiger', coat: '#c8641a', gloves: '#2b2a30', boots: '#2b2a30', shorts: '#aca08a' },
    { name: 'Violet', coat: '#51307e', gloves: '#1f8f84', boots: '#1f8f84', shorts: '#9c98aa' },
    { name: 'Blackout', coat: '#2b2b31', gloves: '#9c1f1d', boots: '#9c1f1d', shorts: '#66666e' }] },
  roamer: { pics: 3, parts: { coat: '#b86f43', hat: '#342627', band: '#5b2126', trousers: '#271a1e', shoes: '#211c1b', gloves: '#b29f95', case: '#483f2e', corners: '#8a482f', straps: '#a17241' }, list: [
    { name: 'Night train', coat: '#3a4d80', hat: '#1f2740', band: '#b98a35', trousers: '#1c2030', case: '#5c3a26', corners: '#33446e', straps: '#b98a45' },
    { name: 'Forest', coat: '#56774a', hat: '#2c3a26', band: '#b98a35', trousers: '#33291f', case: '#6b4526', corners: '#3f5c38', straps: '#b08a4a' },
    { name: 'Plum', coat: '#7d4a80', hat: '#33203b', band: '#c47a9e', trousers: '#241a2b', case: '#372b40', corners: '#8a4a86', straps: '#b596ae' },
    { name: 'Conductor', coat: '#96302e', hat: '#2a1c1e', band: '#b98a35', trousers: '#241a1c', case: '#2f2a2a', corners: '#b98a35', straps: '#8a5a36' },
    { name: 'Snow', coat: '#cdc8be', hat: '#77736f', band: '#8a2a2c', trousers: '#44444c', gloves: '#3a3a42', case: '#8c867e', corners: '#7a2c2c', straps: '#5a4a40' },
    { name: 'Undertaker', coat: '#36363e', hat: '#222227', band: '#6a45b5', trousers: '#1c1c21', case: '#232329', corners: '#56399a', straps: '#7e7e8a' }] } };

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
