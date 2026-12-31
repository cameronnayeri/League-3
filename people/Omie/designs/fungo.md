# Fungo's kit

Reworked on 2026-12-31 after Omie played the first rebuild: no screen shake, nothing the ball does pushes people away, the hit is physics, the dive has a job, the ult is one snap. Playable, only in the Workshop. Every number is a slider. Rules in `public/beebo.js`, checks in `test/beebo-bomb.js`. Kits before it are in git: `3fbea84`, `fd0ad72`.

**In one line:** he has one ball. He throws it, rips it back through people, and hits it out of the air.

- **Passive, Hot ball:** a ball he calls is hot until he has it, a diving catch keeps it hot for 3 s. Hot off the bat it does 40% more.
- **Q, Throw:** 520 far, hits where it lands (slows a little, never pushes) and stays. While he winds up, or with the cursor close to him, it is a toss in front of him instead, always the same one, and it keeps up with him when he runs.
- **Q again, Call:** the ball rips low through everybody to the spot he points at, jumps up there and comes down on the marked ring .62 s later. He is under it, dives for it, or waits with the bat. Pointed at himself it comes to his mitt. A switch makes it always do that.
- **W, Swing:** hold to wind up. Pushes people, into a wall it stuns.
- **E, Dive:** 330, fast out and sliding to a stop. With the cursor near the ball's spot he dives exactly onto it. He takes the ball lying flat as it falls: it stays hot, most of the cooldown comes back, and he is up and running faster.
- **R, Bring it in:** the ball stops and hangs (.6 s in all), then one snap throws everybody within 360 up and over it, and they land together.

## How the bat sends the ball

- **Which way:** from his body through the ball. The cursor does not aim it (a switch in the Workshop bends it).
- **How high it is** when the bat gets there: over the top half of the toss straight up (it comes down about 350 to 700 away, far enough to chase with a dive), lower a home run of about 1500 over walls and heads, at the belt a line drive through everybody, on the street a grounder.
- **How it moves:** a third of its own speed goes into the hit, so a called ball hit on its way in is the hardest line drive he has. 40% of his own run or dive goes in too. A ball that crosses him is pulled along.
- After the toss from full wind up: home run right as it leaves his hand, then straight up from .15 s to .65 s, home run until .78 s, line drive until .82 s, then grounders, with a second small chance on the bounce.
- **The perfect hit**, written nowhere in the game: wound up all the way, the last .05 s before it is too low for a home run. About 3300, over to the next lane. Everybody sees the ring where it lands.
- The line while he winds up shows what a swing right now would do. It never gives away the perfect hit.
- A high hit is made a little shorter or longer so it never ends on a roof.

## What waits for Omie

- How the timing feels at full speed: `sFall` and `sHigh` make the toss slower or higher, `wShot` the hit.
- Whether the cursor should bend the hit at all.
- Whether the spot or his mitt is the better call.
