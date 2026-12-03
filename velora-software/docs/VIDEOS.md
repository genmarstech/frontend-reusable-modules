# Tutorial videos

Shown on the Get help page (`/help`), listed in `src/lib/support.ts` (`TUTORIALS`).

Keep each file small (a few MB) so the repo and Vercel stay light. The page uses
`preload="none"`, so nothing downloads until someone presses play.

```sh
# landscape, 720p
ffmpeg -i in-16x9.mp4 -vf scale=1280:-2 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p \
  -movflags +faststart -c:a aac -b:a 96k velora-<name>-16x9.mp4
# portrait for phones
ffmpeg -i in-9x16.mp4 -vf scale=720:-2 -c:v libx264 -preset slow -crf 27 -pix_fmt yuv420p \
  -movflags +faststart -c:a aac -b:a 96k velora-<name>-9x16.mp4
# poster frame
ffmpeg -ss 14 -i in-16x9.mp4 -frames:v 1 -vf scale=1280:-2 -q:v 5 velora-<name>-16x9.jpg
```

The originals (1080p) are in the project files under `velora-video/`.
