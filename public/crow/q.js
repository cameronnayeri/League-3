'use strict';
/* Crow's Q. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-q.js */
(root => {
(root.CrowParts ||= {}).q = {
  card: ['Q', 'Not made yet.'],
  cd: [9, 8.5, 8, 7.5, 7],
  dmg: {},
  kit: {},
  make: (A, gun) => ({
    need: () => 'Not made yet',
    q(u, c) { return false; }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
