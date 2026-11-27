#!/usr/bin/env bash
# Turns phone clips (.mov / .MP4 ...) into small, Safari-safe MP4s named jan-0.mp4 ... nov-0.mp4.
#
#   ./scripts/convert-videos.sh ~/Desktop/lookbook-originals
#   -> writes the results to ~/Desktop/lookbook-originals/web/
#
# What it does for you:
#   - bakes the phone's rotation into the pixels and removes the rotation tag (no more sideways clips)
#   - H.264 + yuv420p + faststart, the one format every iPhone and Safari plays
#   - 720 px wide, 30 fps, no audio (the lookbook plays muted anyway)
#   - strips all metadata, including the GPS location iPhones put in every clip
#   - tone-maps HDR iPhone clips so the colours do not turn grey
#   - lowercases names and turns july-0 into jul-0 so they match the site
set -euo pipefail

IN="${1:?Usage: convert-videos.sh <folder with the originals> [output folder]}"
OUT="${2:-$IN/web}"
mkdir -p "$OUT"

for f in "$IN"/*; do
  [ -f "$f" ] || continue
  case "$f" in *.mov|*.MOV|*.mp4|*.MP4|*.m4v|*.M4V) ;; *) continue ;; esac

  name="$(basename "$f")"
  base="$(printf '%s' "${name%.*}" | tr '[:upper:]' '[:lower:]')"
  base="${base/july/jul}"

  # HLG / PQ means an HDR clip (iPhone default). Plain conversion would make it look flat and grey.
  trc="$(ffprobe -v error -select_streams v:0 -show_entries stream=color_transfer -of csv=p=0 "$f" | head -n1)"
  if [ "$trc" = "arib-std-b67" ] || [ "$trc" = "smpte2084" ]; then
    vf="fps=30,scale='min(720,iw)':-2,zscale=t=linear:npl=100,format=gbrpf32le,zscale=p=bt709,tonemap=tonemap=hable:desat=0,zscale=t=bt709:m=bt709:r=tv,format=yuv420p"
    note="HDR -> SDR"
  else
    vf="fps=30,scale='min(720,iw)':-2,format=yuv420p"
    note="SDR"
  fi

  echo "• $name  ->  $base.mp4  ($note)"
  ffmpeg -y -hide_banner -loglevel error -i "$f" \
    -map 0:v:0 -an -vf "$vf" \
    -c:v libx264 -profile:v high -level 4.0 -crf 20 -preset slow \
    -movflags +faststart -map_metadata -1 \
    "$OUT/$base.mp4"
done

echo
echo "Done. Check the clips in: $OUT"
