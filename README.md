# Five Years

A scroll-through anniversary site: memories fly-through, the swarg garden and marble hall,
the dance film, the reel ring and the question at the end.

- **Code** lives here. Plain HTML/JS with no build step, and three.js is in `vendor/`.
- **Media** (dance frames, photos, textures, reels) is served from Cloudinary (cloud `dbnsofxb`,
  folder `archi/`). See `assets.js`. When opened on localhost the site uses local files instead.

## Deploy (Netlify)
Import this repo in Netlify. There's no build command, and the publish directory is the repo root (`netlify.toml` sets this).

## Updating media
Put the changed files in their usual folders (`photos/`, `video/frames*/`, `video/reels/`, `textures/`),
then run `python upload_cloudinary.py`. Credentials go in a local `.env.cloudinary` file, which is never committed.
