'use strict';
/* Crow's W. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-w.js */
(root => {
(root.CrowParts ||= {}).w = {
  card: ['W', 'Not made yet.'],
  cd: [9, 8.5, 8, 7.5, 7],
  dmg: {},
  kit: {},
  make: (A, gun) => ({
    need: () => 'Not made yet',
    w(u, c) { return false; }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
