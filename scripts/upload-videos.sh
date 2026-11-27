#!/usr/bin/env bash
# Uploads the converted clips to Cloudinary with EXACT names (no random suffix).
#
# One-time setup:
#   pip3 install cloudinary-cli
#   export CLOUDINARY_URL="cloudinary://API_KEY:API_SECRET@dnw9fplsw"   # Cloudinary > Settings > API Keys
#
#   ./scripts/upload-videos.sh ~/Desktop/lookbook-originals/web
#
# Each file lands at  video/upload/birthday.joshuaedo.com/year/twenty-three/<name>.mp4
# unique_filename=false is what stops the jan-0 -> jan-0_x7k2p suffix, and
# overwrite=true lets you re-run it after fixing a clip.
set -euo pipefail

IN="${1:?Usage: upload-videos.sh <folder with the converted mp4s>}"
FOLDER="birthday.joshuaedo.com/year/twenty-three"

for f in "$IN"/*.mp4; do
  [ -f "$f" ] || continue
  id="$(basename "$f" .mp4)"
  echo "• uploading $id"
  cld uploader upload "$f" \
    resource_type=video \
    public_id="$FOLDER/$id" \
    unique_filename=false use_filename=false \
    overwrite=true invalidate=true
done

echo
echo "Check one:  curl -sI https://res.cloudinary.com/dnw9fplsw/video/upload/$FOLDER/jan-0.mp4 | head -n 5"
