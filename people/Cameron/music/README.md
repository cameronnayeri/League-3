# Background music

Made with ElevenLabs Music v2.5 (flow League 3 - Background themes). Cameron picked 8 of 13: citypop, pads, piano, bossa, lofi, drive, dub, house. The raw takes and the other five (rain, platform, air, drone, koto) are in the Claude project files, `background-music`, not on GitHub.

- `loop.py` cuts a take into a loop: `raw/<name>.mp3` in, `wav/<name>.wav` (the exact loop) and `board/<name>.mp3` (with .25 s of extra music on both ends, that one goes in `public/assets/music/`) out. Run it in the project folder, where `raw` is.
- `plan.py <name> [bpm]` suggests where to jump, for `PLAN` in `loop.py`.
- The length in `SONGS` in `public/music.js` is the length of the wav, to the fifth decimal, or the loop clicks.
- Grooves are at -20 LUFS, the quiet ones (pads, piano) at -24.
