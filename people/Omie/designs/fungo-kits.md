# Fungo: kit options

**Omie picked, the kit is in `fungo.md`.** This stays as a box of ideas.

2026-12-25. Fungo is the new name for Beebo (the key `beebo` stays for now). This replaces the plan in `beebo-kit.md`. Nothing here is built. Numbers are first guesses.

## What went wrong before

Toss and swing on one button made it one move with a timing. The fun was in two things with their own clocks: a bat that charges and does its own job on people, and a bomb that is alive by itself. They get two buttons again, and the bat has to be worth pressing without a bomb.

## Whose ground is whose

| Boulder has | Fungo has | So Fungo never |
| --- | --- | --- |
| Balls on the street | Height | rolls things around for long |
| Bouncing off walls, again and again | One hit that counts | gets bounces, or a ball he keeps going |
| Sends them to the cursor | Sends them away from his body | aims a bomb with the cursor |
| Makes a wall | Throws people into walls that are there | makes one |
| A giant rock from the sky | | has an R that is a bigger ball (the old Extra innings is out) |

The slide stays only as the weak result of a late swing. It stops at walls.

## The core, the same in every kit

**Q: Bomb.** Always the same toss. It grows as long as it lives, up to 150% damage and blast.

**W: Bat.** Tap for a quick swing, hold up to 0.8 s for a big one. He walks slower while holding. It hits everything in front of him, and everything flies away from his body.
- **People:** hurt and knocked back, 100 to 350. Into a wall from a full swing: stunned.
- **The bomb:** the height decides how it flies, as now (up, home run, straight, slide). The charge decides how far: 500 with a tap, up to 1800 with a full swing.
- **Both at once:** the person and the bomb fly together, and it goes off where they land. The best thing he can do up close.

**The moonshot, written on no card.** Full charge, in the air from his hop, and the bomb hit in the last 0.05 s before bat height: it flies about 4000. The lanes are about 4200 apart, so he can hit the other lane. About 2.2 s in the air, so it has grown to full size, and everybody sees where it lands. A bit early is a normal home run, a bit late is a straight shot, so trying costs little.

**Hop and bomb.** One rule: his height counts.
- Toss in the air: the bomb starts higher, stays up longer and gives more time.
- Swing in the air: the bat is higher, so the bomb is at bat height sooner. A straight shot comes down over the minions.
- The charge goes on through the hop.

**How much of his damage is the bomb?** About two thirds. All of it is too sharp: one dodge and he is nobody for 8 seconds. The bat gives him something to do in between, more by moving people than by hurting them.

## Six kits

### 1. The Slugger: he calls his shot
- **Passive, Long fuse:** a blast gives back Q for every 1000 the bomb flew.
- **E, Hop:** 300, as above.
- **R, Called shot:** points the bat at a spot up to 4500 away. Everybody sees the circle. If one of his bombs goes off in it within 6 s, it is a giant blast that throws people up. If not, nothing happens.
- **Plays like:** a sniper with a bat. The whole game stops to see if he makes it.
- **Risk:** may miss a lot. A close circle is the easy way to use it.

### 2. Human cannonball: he rides it
- **Passive, Blast proof:** his own blasts throw him instead of hurting him.
- **E, Bail out:** a hop. On his own bomb it goes off and throws him far.
- **R, All aboard:** jumps on his next bomb and rides it, a friend beside him too. The hit decides where they go. Jump off early, or stay on until it goes off.
- **Plays like:** he arrives from another lane on a bomb.
- **Risk:** strong first strike in 3v3. Needs a long warning at the landing spot.

### 3. Hot potato: people are the ball
- **Passive, Sticky:** a straight shot sticks to a champion for 1.5 s, growing, before it goes off. Their friends should get away from them.
- **E, Step in:** a short dash that keeps the charge and can end behind somebody, so he knocks them the other way.
- **R, Grand slam:** a full swing at a champion. They fly up to 1000 over walls and hurt everybody they land on. A bomb stuck to them goes off there too.
- **Plays like:** a brawler who takes one of them out of the fight, or into his team.
- **Risk:** no fun to be hit by. Needs a visible charge of 0.8 s.

### 4. Three strikes: the batting cage
- **Passive, Sweet spot:** a hit in the best 0.05 s cracks, does more, and three in a row make the next toss free.
- **E, Shuffle step:** two short sidesteps, to turn the angle while the bomb is up.
- **R, Three strikes:** bombs come up one after the other. Every hit brings the next a little faster. Three misses or 10 s and it is over.
- **Plays like:** a rhythm game in a teamfight. Highest skill, and the simplest to understand.
- **Risk:** the most damage from one place. Stuns end it.

### 5. Demolition crew: he sets the street up
- **Passive, Chain reaction:** a blast sets off his other bombs, each a bit stronger.
- **E, Fuse:** cuts it (goes off now) or stretches it (2 s more, keeps growing).
- **R, Condemned:** marks a building, a wall of the map. After 2 s it bursts, throws people away from it and stays open for 10 s.
- **Plays like:** a planner who holds ground and opens new ways.
- **Risk:** closest to Boulder, with several things lying around. The wall is a lot of work in the engine.

### 6. Battery mates: he plays for the team
- **Passive, Teamwork:** the bat throws friends too, without hurting them. They can stop it by walking.
- **E, Catch:** throws a bomb to a friend. They carry it and it goes off around them when they hit somebody or after 4 s.
- **R, Line drive:** a full swing sends a friend, shielded, 1500 in a line. The first champion they hit is stunned.
- **Plays like:** a tiny coach with explosives. Goro as a ball.
- **Risk:** needs friends who talk. Weak alone in a lane.

## Parts to mix in

**Passives**
- **Pocket sand:** a champion who gets close when Q is not ready is shoved once, every 20 s.
- **Scorched:** where a bomb went off, his bat knocks people twice as far for 3 s.
- **On deck:** hitting somebody with the bat makes the next bomb start half grown.
- **Undersized:** he is knocked further by everything, and keeps his charge while flying.

**E**
- **Slide into base:** low and fast, under ability shots.
- **Bunt:** stops the bomb dead in the air for 0.7 s. A new timing, and a mine at head height.
- **Decoy:** a bomb that looks real and does nothing.
- **Return to sender:** from the last plan. A short swing that sends dashes and shots back.
- **Pogo:** hops off whatever is under him, a bomb, a minion or a champion. Each one lets him hop once more.
- **Swap:** changes places with his bomb in flight.

**R**
- **Bleacher seats:** the next hit has no limit in distance. The bomb leaves the picture and comes down anywhere on that line, he presses again to drop it.
- **Dud:** an unlit bomb. It does nothing for 5 s, then it is the biggest blast in the game. Anybody can knock it away with an attack.
- **Lights out:** a flash. Enemies near it see only a small circle for 2 s.
- **Corked bat:** for 8 s every swing is fully charged at once.
- **Kick the bag:** throws the whole satchel. It bursts into eight small bombs in a ring, all falling at the same moment. One full swing hits every one in reach.

## The pick

Number 1 with the Hop, and **On deck** as the passive if the long fuse feels like too much. It is the only one where the hidden moonshot, the hop and the ultimate are all the same skill, and nobody else in the game has an ultimate that is a bet. Second: 3, if knocking people around turns out to be the most fun. **Grand slam** also fits kit 1 as its R.

## What to watch

- He is close to Supervive's Beebo: bat, growing bomb, knock back, stun on walls. The name helps. What makes him ours is the calling of the shot, person and bomb together, and the character. The look needs another pass with that in mind.
- The core decides everything. Build Q, W and the hop first, play them, then choose.
