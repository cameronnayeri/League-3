/* Draws the shop pictures of the tier 1 and tier 2 items and the potions: node people/Clug/icons/items.js
   A tier 1 item is one sign on a round plate, a tier 2 item is the signs of its two stats next to each other, a big one with a small one in front.
   The tier 3 items, the boots of tier 2 and the three to start with have pictures of their own, this leaves them alone */
const fs = require('fs'), path = require('path'), to = path.join(__dirname, '../../../public/assets/item');
/* every sign fills a field of 64 */
const S = {
  ad: '<path d="M54 6L24 36l6 6L58 12z" fill="#dfe5ec"/><path d="M14 30l20 20-5 5-20-20z" fill="#ffc72c"/><path d="M17 44l4 4-11 11-5-5z" fill="#7a4a2b"/>',
  ap: '<path d="M32 4l7 21 21 7-21 7-7 21-7-21-21-7 21-7z" fill="#a24de0"/>',
  hp: '<path d="M32 58C4 38 8 12 22 12c5 0 8 3 10 7 2-4 5-7 10-7 14 0 18 26-10 46z" fill="#3fbf6a"/>',
  ar: '<path d="M32 6l22 8v16c0 14-10 23-22 28C20 53 10 44 10 30V14z" fill="#e0a030"/><path d="M32 6v52" fill="none"/>',
  mr: '<path d="M32 6l22 8v16c0 14-10 23-22 28C20 53 10 44 10 30V14z" fill="#4a86e0"/><path d="M32 18l9 13-9 13-9-13z" fill="#dcebff"/>',
  haste: '<circle cx="32" cy="33" r="25" fill="#f6efe0"/><path d="M32 18v16l11 7" fill="none" stroke-width="5"/>',
  mana: '<path d="M32 4c13 18 20 26 20 36a20 20 0 0 1-40 0C12 30 19 22 32 4z" fill="#2f6fd0"/><path d="M22 40c0 6 4 10 9 11" fill="none" stroke="#bcd8ff" stroke-width="4"/>',
  hreg: '<path d="M25 8h14v17h17v14H39v17H25V39H8V25h17z" fill="#3fbf6a"/>',
  breg: '<path d="M32 4c13 18 20 26 20 36a20 20 0 0 1-40 0C12 30 19 22 32 4z" fill="#6fb6ff"/><path d="M29 30h6v7h7v6h-7v7h-6v-7h-7v-6h7z" fill="#fff"/>',
  crit: '<path d="M32 3l6 15 15-7-7 15 15 6-15 6 7 15-15-7-6 15-6-15-15 7 7-15-15-6 15-6-7-15 15 7z" fill="#e8403a"/><circle cx="32" cy="32" r="7" fill="#ffd75f"/>',
  as: '<path d="M8 12l18 20L8 52h12l18-20L20 12z" fill="#ff9a3c"/><path d="M28 12l18 20-18 20h12l18-20-18-20z" fill="#ffc72c"/>',
  ls: '<path d="M32 4c13 18 20 26 20 36a20 20 0 0 1-40 0C12 30 19 22 32 4z" fill="#a8123f"/><path d="M22 40c0 6 4 10 9 11" fill="none" stroke="#ff9ab0" stroke-width="4"/>',
  hsp: '<path d="M32 58C4 38 8 12 22 12c5 0 8 3 10 7 2-4 5-7 10-7 14 0 18 26-10 46z" fill="#fff"/><path d="M28 22h8v8h8v8h-8v8h-8v-8h-8v-8h8z" fill="#3fbf6a"/>',
  l: '<path d="M32 3l10 18-10 40-10-40z" fill="#8fd14f"/><path d="M22 21h20" fill="none"/>',
  pen: '<path d="M30 6l22 8v16c0 14-10 23-22 28C18 53 8 44 8 30V14z" fill="#7c8896"/><path d="M32 2L22 24l12 8-10 28" fill="none" stroke="#e8403a" stroke-width="6"/>',
  mp: '<path d="M32 3l10 18-10 40-10-40z" fill="#c05ad8"/><path d="M22 21h20" fill="none"/>',
  mpen: '<path d="M30 6l22 8v16c0 14-10 23-22 28C18 53 8 44 8 30V14z" fill="#a24de0"/><path d="M32 2L22 24l12 8-10 28" fill="none" stroke="#ffd75f" stroke-width="6"/>',
  ms: '<path d="M6 46c16 2 30-4 50-36-2 30-14 46-34 46C14 56 8 52 6 46z" fill="#6fd3c0"/><path d="M14 47c12 0 24-8 34-22" fill="none"/>',
  boots: '<path d="M20 8h20v26c8 2 16 6 18 14v6H16z" fill="#a86a3a"/><path d="M14 52h46v7H14zM17 8h26v8H17z" fill="#dfe5ec"/>' };
const svg = s => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" stroke="#14141c" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${s}</svg>\n`;
const put = (k, x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})" stroke-width="${+(3 / size).toFixed(2)}">${S[k]}</g>`;
const one = k => (k === 'boots' ? S.boots : `<circle cx="32" cy="32" r="29" fill="#48586a"/>` + put(k, 13, 13, .6));
const two = (a, b) => put(a, 1, 1, .72) + put(b, 29, 29, .54);
for (const k of ['boots', 'ad', 'ap', 'hp', 'ar', 'mr', 'haste', 'mana', 'hreg', 'breg', 'crit', 'as', 'ls', 'hsp']) fs.writeFileSync(`${to}/t1${k}.svg`, svg(one(k)));
const T2 = { hpar: 'ar hp', hpmr: 'mr hp', hpreg: 'hp hreg', hpms: 'hp ms', armr: 'ar mr', arhaste: 'ar haste', armana: 'ar mana', mrhaste: 'mr haste', mrmana: 'mr mana', mrms: 'mr ms', ad: 'ad ad', hpad: 'ad hp', adar: 'ad ar', admr: 'ad mr', adhaste: 'ad haste', adas: 'ad as', adls: 'ad ls', adl: 'ad l', adpen: 'ad pen', adms: 'ad ms', adcrit: 'ad crit', asms: 'as ms', ap: 'ap ap', hpap: 'ap hp', apar: 'ap ar', apmr: 'ap mr', aphaste: 'ap haste', apmana: 'ap mana', apmp: 'ap mp', apmpen: 'ap mpen', apms: 'ap ms', hastehsp: 'hsp haste', hastehspreg: 'hsp breg', reghsp: 'breg hsp' };
for (const k in T2) fs.writeFileSync(`${to}/t2${k}.svg`, svg(two(...T2[k].split(' '))));
/* the two potions: a flask, filled with what it gives back */
for (const [k, c, more] of [['hppot', '#e8403a', '<path d="M29 36h6v5h5v6h-5v5h-6v-5h-5v-6h5z" fill="#fff" stroke="none"/>'], ['manapot', '#2f6fd0', '<path d="M32 33c5 6 7 9 7 13a7 7 0 0 1-14 0c0-4 2-7 7-13z" fill="#fff" stroke="none"/>']])
  fs.writeFileSync(`${to}/${k}.svg`, svg(`<path d="M25 10h14v13l12 18c5 9 0 18-9 18H22c-9 0-14-9-9-18l12-18z" fill="#eef4f8"/><path d="M19 32h26l6 9c5 9 0 18-9 18H22c-9 0-14-9-9-18z" fill="${c}"/>${more}<path d="M23 4h18v8H23z" fill="#7a4a2b"/>`));
console.log(16 + Object.keys(T2).length, 'pictures');
