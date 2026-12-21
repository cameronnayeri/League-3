#!/usr/bin/env bash
# Compare saved versions of the bolt: a still sheet, a game-speed video and a quarter-speed video, each version labelled.
#   bash people/Omie/fx/capture/compare.sh <outdir> <preset> [preset ...]      e.g.  compare.sh out q_flight_D_v1 q_flight_B_v1
# Needs ffmpeg (FFMPEG=<path> if it is not on PATH). Optional REF=<video of the reference, quarter speed>, REF_AT=<seconds where the cast starts>
# to put a reference on top (references stay on your computer, never in the repo).
# Frames: 30 a second for 0.8 s of the cast. The still shows 0.1, 0.2, 0.3 s and just after the hit (0.433 s). Tile: 640x100 around the flight path.
set -e
OUT=$1; shift; FF=${FFMPEG:-ffmpeg}; HERE=$(cd "$(dirname "$0")" && pwd)
FONT="fontfile=C\\\\:/Windows/Fonts/arial.ttf"; [ -f /c/Windows/Fonts/arial.ttf ] || FONT=""
TS=$(node -e "console.log(Array.from({length:25},(_,i)=>(i/30).toFixed(4)).join(' '))")
mkdir -p "$OUT"; ROWS=(); VIDS=()
for P in "$@"; do
  D="$OUT/$P"; rm -rf "$D"; mkdir -p "$D"
  SANDBOX=$P node "$HERE/capture.cjs" "$D" "0" $TS
  i=0; for t in $TS; do mv "$D/t$t.png" "$D/$(printf 'f%03d' $i).png"; i=$((i+1)); done
  "$FF" -v error -y -framerate 30 -i "$D/f%03d.png" -vf "crop=640:100:300:300,drawtext=text='$P':x=8:y=6:fontsize=24:fontcolor=white:box=1:boxcolor=black@0.6${FONT:+:$FONT}" -pix_fmt yuv420p "$D/v.mp4"
  for f in 003 006 009 013; do "$FF" -v error -y -i "$D/f$f.png" -vf "crop=640:100:300:300" "$D/c$f.png"; done
  "$FF" -v error -y -i "$D/c003.png" -i "$D/c006.png" -i "$D/c009.png" -i "$D/c013.png" -filter_complex "hstack=4,drawtext=text='$P':x=8:y=6:fontsize=26:fontcolor=white:box=1:boxcolor=black@0.6${FONT:+:$FONT}" "$D/row.png"
  ROWS+=(-i "$D/row.png"); VIDS+=(-i "$D/v.mp4")
done
N=$#
if [ -n "$REF" ]; then  # the reference, scaled to the same character size (measured for the Ezreal Q recording; check it for another one)
  AT=${REF_AT:-4.2}
  "$FF" -v error -y -ss "$AT" -t 3.36 -i "$REF" -vf "setpts=PTS/4,fps=30,crop=1018:159:491:301,scale=640:100" -an -pix_fmt yuv420p "$OUT/ref.mp4"
  for f in 3 6 9 13; do "$FF" -v error -y -ss $(node -e "console.log($AT+4*$f/30)") -i "$REF" -frames:v 1 -vf "crop=1018:159:491:301,scale=640:100" "$OUT/ref$f.png"; done
  "$FF" -v error -y -i "$OUT/ref3.png" -i "$OUT/ref6.png" -i "$OUT/ref9.png" -i "$OUT/ref13.png" -filter_complex "hstack=4" "$OUT/refrow.png"
  ROWS=(-i "$OUT/refrow.png" "${ROWS[@]}"); VIDS=(-i "$OUT/ref.mp4" "${VIDS[@]}"); N=$((N+1))
fi
"$FF" -v error -y "${ROWS[@]}" -filter_complex "vstack=$N" "$OUT/sheet.png"
"$FF" -v error -y "${VIDS[@]}" -filter_complex "vstack=$N,tpad=stop_mode=clone:stop_duration=0.3" -pix_fmt yuv420p "$OUT/once.mp4"
"$FF" -v error -y -stream_loop 7 -i "$OUT/once.mp4" -c copy "$OUT/game_speed.mp4"
"$FF" -v error -y -i "$OUT/once.mp4" -vf "setpts=4*PTS" -r 30 -pix_fmt yuv420p "$OUT/quarter_speed.mp4"
echo "wrote $OUT/sheet.png, game_speed.mp4, quarter_speed.mp4"
