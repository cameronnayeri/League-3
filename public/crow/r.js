'use strict';
/* Crow's R. Its rules and numbers. What belongs in here is explained at the top of public/crow.js, how it looks is in public/fx/crow-r.js */
(root => {
(root.CrowParts ||= {}).r = {
  card: ['R', 'Not made yet.'],
  cd: [90, 75, 60],
  dmg: {},
  kit: {},
  make: (A, gun) => ({
    need: () => 'Not made yet',
    r(u, c) { return false; }
  })
};
})(typeof window !== 'undefined' ? window : globalThis);
