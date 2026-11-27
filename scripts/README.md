# Lookbook videos: convert, upload, done

1. Put the 11 originals in one folder (jan-0.mov ... nov-0.MP4). Names can be any case, and july-0 is fine.
2. Install FFmpeg once:  brew install ffmpeg
3. Convert:  ./scripts/convert-videos.sh ~/Desktop/lookbook-originals
   Results land in ~/Desktop/lookbook-originals/web/ as jan-0.mp4 ... nov-0.mp4. Open a few and check them.
4. Install the Cloudinary CLI once:  pip3 install cloudinary-cli
   Then:  export CLOUDINARY_URL="cloudinary://API_KEY:API_SECRET@dnw9fplsw"
   (Cloudinary dashboard > Settings > API Keys)
5. Upload:  ./scripts/upload-videos.sh ~/Desktop/lookbook-originals/web
   Names stay exactly jan-0, feb-0, ... with no random suffix.

If a clip is wrong later, fix it, re-run steps 3 and 5. overwrite=true replaces it, no renaming.
In src/features/year/twenty-three/lib/db.ts, `focus: '50% 25%'` on a month keeps heads in frame if a crop cuts them off.
