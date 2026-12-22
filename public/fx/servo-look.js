'use strict';
/* Which version of Servo is drawn, one switch for each thing and none depends on another. Only looks, only in this browser. The Workshop has the buttons (Servo, How he looks).
   material: 'new' his metals react to light, 'old' the flat paint before. palette: a key of PALETTES in fx/servo-metal.js. head: 'new' the slimmer housing, 'old' the first one. laser: 'new' or 'old', W's cutting beam */
window.ServoLook = (() => {
const START = { material: 'new', palette: 'gold', head: 'new', laser: 'new' }, L = { ...START }, told = new Set();
try { const d = JSON.parse(localStorage.servoLook || '{}'); for (const k in START) if (typeof d[k] === 'string') L[k] = d[k]; } catch {}
const set = (k, v) => { if (!(k in START)) return; L[k] = v; try { localStorage.servoLook = JSON.stringify(Object.fromEntries(Object.keys(START).filter(q => L[q] !== START[q]).map(q => [q, L[q]]))); } catch {} for (const f of told) f(k, v); };
return { START, get: k => L[k], set, changed: f => told.add(f), reset() { for (const k in START) set(k, START[k]); } }; })();
