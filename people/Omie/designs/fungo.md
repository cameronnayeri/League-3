# Fungo's kit

Rebuilt from nothing on 2026-12-31. The kit before it is in git at `fd0ad72`, older ideas in `fungo-kits.md`. Built and playable, only in the Workshop. Numbers are first guesses, all of them are sliders. Rules in `public/beebo.js`, checks in `test/beebo-bomb.js`.

**In one line:** he has one ball. He throws it out, gets it back, and hits it while it comes.

Out: the hop, the blast, a ball that sticks to people, a ball that grows, anything timed by how high the ball is.

- **Passive, Hot ball:** a ball he calls comes in hot, everybody sees it is gold. Hit a hot ball with the bat and it is a home run: 40% further and harder. The bat still counts for .2 s after the ball is in his mitt. A diving catch keeps it hot for 3 s, so he can throw it hot or hit it.
- **Q, Throw:** 520 far, hurts where it lands and lies there. **Q again** calls it, in one of three ways to choose from:
  1. **To his mitt:** straight back to him, through everybody on the way. Fast and simple. He aims it by where he stands.
  2. **Fly ball:** it goes up and comes down at the cursor, up to 560 from him, .95 s later. He has to be there: stand under it, run to it or dive for it. It hurts everybody in the ring either way, and if he catches it they are pushed away from him too.
  3. **Across:** a straight line from the ball to the cursor, up to 1000 long, through everybody.
- **W, Swing:** hold to wind up, he walks slower. Pushes people, into a wall it stuns. Hits the ball to the cursor, wherever it is in reach: lying, in the air, coming in.
- **E, Dive:** headlong to the cursor. With the ball in reach he catches it, and most of the cooldown comes back. Only a ball in the air gives that, one lying on the street he just picks up.
- **R, Bring it in:** the ball drops where it is, the ring shows, then everybody in it is pulled onto the ball and stunned. The other choice: they fly through to its far side.

## What waits for Omie

- Which Q again. Both the first and the second have the hit on the way in, only the second makes the dive a real play.
- Where the ult leaves people: on the ball, or on its far side.
- How it feels at full speed. Everything was judged from films, picture by picture.
