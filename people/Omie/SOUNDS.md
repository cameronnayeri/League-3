# Making sounds

Eon's sounds are real recordings layered on top of each other. `tools/sfx/mix.json` says which ones and how loud, `npm run sfx` packs them into `public/assets/eon.sfx` (needs ffmpeg), and a restart of the game plays them.

## Two ways to change one

1. **Say what is wrong or change the numbers.** Each layer has a recording, a loudness, a pitch and a start time. The guide is at the top of `tools/sfx.js`.
2. **Make it yourself in a music program.** Export a .wav into `tools/sfx/omie/`, then make it the only layer of that sound in mix.json, like `{ "file": "omie/eonq*", "vol": 1 }`. With eonq1.wav, eonq2.wav and eonq3.wav it takes a different one each time.

## What makes one good

- Three layers: a thump you feel (below 150), a body that says what it is made of (wood, cloth, leather), and a little air on top, quiet. Noise, not notes: nothing that rings.
- It starts at once. Nothing before the hit.
- Basic attacks are short and quiet, you hear them hundreds of times. Q is bigger, R is the biggest.
- At least 3 versions of anything that repeats.
- Go easy between 2500 and 5000. That is where it gets tiring.

## Where recordings come from

Only ones we may share, because this repo is public: CC0 packs, or your own. Never sounds from other games. Most paid libraries, and the free Sonniss ones, do not allow putting the raw files online. The ones here are by Kenney (www.kenney.nl), CC0.

## The names

`eondraw` pulling the bow, `eonaa` letting go, `eonhit` it lands, `meat` under every hit, `lasthit` your last hit, `eonq` and `eonqhit`, `eonw`, `eonwhit` and `eonpop` (the mark going off), `eone` and `eonblink`, `eonrc` (charging) and `eonr`.
