/* Where the heavy files (frames, photos, textures, videos) are served from.
   Online they come from Cloudinary's CDN; on this computer (localhost / file://) they load
   from this folder, so local editing keeps working. Add ?cdn=1 to a local URL to test Cloudinary,
   or ?cdn=0 online to force local files.
   Upload / refresh the files on Cloudinary with:  python upload_cloudinary.py */
(() => {
  const CLOUD = 'dbnsofxb';
  const ROOT = 'archi';                       // folder on Cloudinary that mirrors this project
  const q = new URLSearchParams(location.search).get('cdn');
  const isLocal = location.protocol === 'file:' || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const useCdn = q === '1' || (q !== '0' && !isLocal);
  const kind = p => /\.(mp4|webm|mov)$/i.test(p) ? 'video' : /\.(json|txt)$/i.test(p) ? 'raw' : 'image';
  window.ASSET = p => useCdn ? `https://res.cloudinary.com/${CLOUD}/${kind(p)}/upload/${ROOT}/${p}` : p;
  window.ASSET_CDN = useCdn;
})();
