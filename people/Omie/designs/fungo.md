# Fungo's kit

Reworked on 2026-12-31 after Omie played it twice. Playable, only in the Workshop. Every number is a slider. Rules in `public/beebo.js`, checks in `test/beebo-bomb.js`. Kits before it are in git: `8000445` (the call to a marked spot, the dive on E), `3fbea84`, `fd0ad72`.

**In one line:** he has one ball. He throws it, rips it back through people, and hits it out of the air. Everything he does is about the ball, also how he moves.

- **Passive, Rocket:** a ball he calls is hot until he has it. A hot ball that meets the bat is his big moment: everything stops for .1 s, then it flies 1900 straight through everybody (all of them get the whole hit, 40% harder), and blows up where it ends (220 around it, 70% of the hit). The ring shows where at once. A tap makes one of 1000.
- **Q, Throw:** 520 far, hits where it lands (slows a little, never pushes) and stays. While he winds up, or with the cursor close to him, it is a toss in front of him instead, always the same one.
- **Q again, Call:** straight to his mitt, through everybody. Always, wherever he points.
- **The dramatic catches come by themselves,** no button: called from further than 650, or while he runs away from it, he leaps for it. A fly ball that comes down a step too far away while he runs to it, he dives for. Both keep the ball hot for 3 s (so his next toss can be a rocket) and get him running.
- **W, Swing:** hold to wind up. Pushes people, into a wall it stuns.
- **E, Go get it (to try):** the call the other way round: he pulls himself to the ball, 1300 far, over walls, also after a ball that is still flying. He catches it on arriving, or, winding up, hits it there. So where he can go is wherever he has put the ball. The old dive is one switch away in the Workshop (`eWay`).
- **R, Bring it in:** the ball stops and hangs (.6 s in all), then one snap throws everybody within 360 up and over it, and they land together.

## How the bat sends the ball

- **Which way:** from his body through the ball. The cursor does not aim it (a switch in the Workshop bends it).
- **How high it is** when the bat gets there: over the top half of the toss straight up (it comes down about 350 to 700 away, far enough to chase with a dive), lower a home run of about 1500 over walls and heads, at the belt a line drive through everybody, on the street a grounder.
- **How it moves:** a third of its own speed goes into the hit. 40% of his own run or dive goes in too. A ball that crosses him is pulled along.
- After the toss from full wind up: home run right as it leaves his hand, then straight up from .15 s to .65 s, home run until .78 s, line drive until .82 s, then grounders, with a second small chance on the bounce.
- **The perfect hit**, written nowhere in the game: wound up all the way, the last .05 s before it is too low for a home run. About 3300, over to the next lane. Everybody sees the ring where it lands.
- The line while he winds up shows what a swing right now would do. It never gives away the perfect hit.
- A high hit is made a little shorter or longer so it never ends on a roof.

## What waits for Omie

- Whether the rocket is the right kind of special, and whether it is too easy: the call takes .32 s at least (`cLeast`), that is the time to swing in.
- E: to the ball, the dive, or no E of this kind at all.
- Whether the leap comes often enough (`bLong`) and the dive on his own feels like his doing (`bFar`).
- Whether the cursor should bend the hit at all.
