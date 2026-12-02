"""Upload every heavy file the site loads to Cloudinary (folder 'archi/', same paths as here).

    python upload_cloudinary.py            upload new / changed files, then check they're all online
    python upload_cloudinary.py --check    only check that every file is reachable on the CDN

Credentials: put them in a file called .env.cloudinary next to this script (never deploy it):
    CLOUDINARY_CLOUD=dbnsofxb
    CLOUDINARY_KEY=your api key
    CLOUDINARY_SECRET=your api secret
or set the same names as environment variables.
"""
import hashlib, json, os, sys, time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

import requests

HERE = Path(__file__).resolve().parent
ROOT = 'archi'
STATE = HERE / '.cloudinary_uploaded.json'   # remembers what's already up, so re-runs are quick


def creds():
    env = dict(os.environ)
    f = HERE / '.env.cloudinary'
    if f.exists():
        for line in f.read_text(encoding='utf-8').splitlines():
            if '=' in line and not line.strip().startswith('#'):
                k, v = line.split('=', 1)
                env.setdefault(k.strip(), v.strip())
    c = {k: env.get('CLOUDINARY_' + k.upper()) for k in ('cloud', 'key', 'secret')}
    c['cloud'] = c['cloud'] or 'dbnsofxb'
    if not (c['key'] and c['secret']) and '--check' not in sys.argv:
        sys.exit('Missing CLOUDINARY_KEY / CLOUDINARY_SECRET (see the top of this file).')
    return c


def files():
    out = []
    for d in ('video/frames', 'video/frames_hd', 'video/frames_m'):
        out += sorted((HERE / d).glob('*.webp'))
    out.append(HERE / 'video/frames_map.json')
    out += sorted((HERE / 'photos').glob('*.jpg'))
    out += sorted(p for p in (HERE / 'textures').iterdir() if p.is_file() and p.suffix.lower() in ('.jpg', '.jpeg', '.png', '.webp'))
    if (HERE / 'video/reels').is_dir():
        out += sorted((HERE / 'video/reels').glob('*.mp4')) + sorted((HERE / 'video/reels').glob('*.jpg'))
    if (HERE / 'audio').is_dir():
        out += sorted((HERE / 'audio').glob('*.mp3'))
    return [p for p in out if p.exists()]


def kind(p):
    s = p.suffix.lower()
    return 'video' if s in ('.mp4', '.webm', '.mov', '.mp3', '.m4a') else 'raw' if s in ('.json', '.txt') else 'image'


def rel(p):
    return p.relative_to(HERE).as_posix()


def public_id(p):
    r = f'{ROOT}/{rel(p)}'
    return r if kind(p) == 'raw' else r.rsplit('.', 1)[0]   # images/videos: no extension in the id


def cdn_url(c, p):
    return f'https://res.cloudinary.com/{c["cloud"]}/{kind(p)}/upload/{ROOT}/{rel(p)}'


def sig(params, secret):
    s = '&'.join(f'{k}={params[k]}' for k in sorted(params))
    return hashlib.sha1((s + secret).encode()).hexdigest()


def upload(c, p):
    params = {'public_id': public_id(p), 'overwrite': 'true', 'invalidate': 'true', 'timestamp': str(int(time.time()))}
    data = dict(params, api_key=c['key'], signature=sig(params, c['secret']))
    url = f'https://api.cloudinary.com/v1_1/{c["cloud"]}/{kind(p)}/upload'
    for attempt in range(4):
        try:
            with open(p, 'rb') as fh:
                r = requests.post(url, data=data, files={'file': (p.name, fh)}, timeout=180)
            if r.ok:
                return
            err = r.text[:300]
            if r.status_code in (400, 401, 403):
                raise RuntimeError(err)
        except requests.RequestException as e:
            err = str(e)
        time.sleep(2 * (attempt + 1))
    raise RuntimeError(err)


def check(c, todo):
    bad = []
    def head(p):
        try:
            r = requests.head(cdn_url(c, p), timeout=60, allow_redirects=True)
            return p, r.status_code
        except requests.RequestException as e:
            return p, str(e)
    with ThreadPoolExecutor(16) as ex:
        for p, st in ex.map(head, todo):
            if st != 200:
                bad.append((rel(p), st))
    return bad


def main():
    c = creds()
    todo = files()
    if '--check' not in sys.argv:
        state = json.loads(STATE.read_text()) if STATE.exists() else {}
        sig_of = lambda p: f'{p.stat().st_size}:{int(p.stat().st_mtime)}'
        need = [p for p in todo if state.get(rel(p)) != sig_of(p)]
        print(f'{len(todo)} files, {len(need)} to upload ({sum(p.stat().st_size for p in need) / 1e6:.1f} MB)')
        done = 0
        with ThreadPoolExecutor(8) as ex:
            futs = {ex.submit(upload, c, p): p for p in need}
            for f in as_completed(futs):
                p = futs[f]
                try:
                    f.result()
                    state[rel(p)] = sig_of(p)
                    done += 1
                    if done % 25 == 0 or done == len(need):
                        print(f'  uploaded {done}/{len(need)}')
                        STATE.write_text(json.dumps(state, indent=0))
                except Exception as e:
                    print(f'  FAILED {rel(p)}: {e}')
        STATE.write_text(json.dumps(state, indent=0))
    print('Checking every file on the CDN...')
    bad = check(c, todo)
    if bad:
        print(f'{len(bad)} file(s) not reachable yet:')
        for r, st in bad[:30]:
            print('  ', st, r)
        sys.exit(1)
    print(f'All {len(todo)} files are online at https://res.cloudinary.com/{c["cloud"]}/.../{ROOT}/')


if __name__ == '__main__':
    main()
