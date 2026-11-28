"""Build the folder to drop on Netlify:  python make_deploy.py  ->  deploy/

Only the page and its scripts go to Netlify (well under 1 MB); every photo, frame and texture
is served from Cloudinary (see assets.js / upload_cloudinary.py)."""
import shutil
from pathlib import Path

HERE = Path(__file__).resolve().parent
OUT = HERE / 'deploy'
FILES = ['index.html', 'assets.js', 'stories.js', 'heaven.js', 'burst.js', 'ask.js', 'finale.js', 'music.js',
         'vendor/three.r134.min.js', 'vendor/vanta.clouds.min.js']

NETLIFY_TOML = '''[build]
  publish = "."

# the scripts carry ?v= versions in index.html, so they can be cached hard
[[headers]]
  for = "/*.js"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
[[headers]]
  for = "/vendor/*"
  [headers.values]
    Cache-Control = "public, max-age=31536000, immutable"
[[headers]]
  for = "/index.html"
  [headers.values]
    Cache-Control = "public, max-age=0, must-revalidate"
'''

if OUT.exists():
    shutil.rmtree(OUT)
for f in FILES:
    dst = OUT / f
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(HERE / f, dst)
(OUT / 'netlify.toml').write_text(NETLIFY_TOML, encoding='utf-8')
size = sum(p.stat().st_size for p in OUT.rglob('*') if p.is_file())
print(f'deploy/ ready: {len(FILES) + 1} files, {size / 1e3:.0f} KB. Drag the deploy folder onto app.netlify.com/drop')
