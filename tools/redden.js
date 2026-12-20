'use strict';
/* The other team's colours. Blue, cyan and violet become shades around coral, as bright as before. White, grey and other colours stay */
const CORAL = 8; // the hue blue turns into, 0 to 360

module.exports = ([r, g, b]) => {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), range = max - min;
  if (!range || max !== b) return [r, g, b];
  const hue = 240 + 60 * (r - g) / range;
  const coral = (CORAL + (hue - 205) * -.3 + 360) % 360; // cyan side turns orange, violet side turns pink
  const part = n => { const k = (n + coral / 60) % 6; return max - range * Math.max(0, Math.min(k, 4 - k, 1)); };
  return [part(5), part(3), part(1)].map(Math.round);
};
