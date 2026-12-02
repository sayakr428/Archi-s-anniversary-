/* Two songs.
   Song 1: YouTube 3hq_DhGOzik from 0:37, through the opening of the site. It starts when "Begin" is tapped
   on the loader (browsers only allow sound after a tap) and plays to its end while the visitor stays above
   the dance; the moment the dance film starts (clouds lifted) it fades out.
   Song 2: "Karone Okarone" in his voice (audio/karone_okarone.mp3), from the dance film to the end of the site.
   "Watch our story again" stops it; back at the top song 1 takes over again and the whole thing can repeat.
   Scrolling back above the dance pauses song 2 and brings song 1 back (unless song 1 already finished). */
(() => {
  const VIDEO = '3hq_DhGOzik', START = 37;
  const SONG2 = 'audio/karone_okarone.mp3';
  const STOP_AT = 0.12;              // dance film progress where the clouds have lifted
  const film = document.getElementById('film');
  const btn = document.getElementById('musicBtn');
  const replay = document.getElementById('replayBtn');

  let player = null, ready = false, wanted = false, ended = false, playing = false, muted = false;
  let vol = 0, target = 0, lastPlay = -1e9;

  // ---- song 2: a plain audio file (from Cloudinary online) ----
  const a2 = new Audio();
  a2.preload = 'auto';
  a2.src = window.ASSET ? ASSET(SONG2) : SONG2;
  let v2 = 0, stopped2 = false, lastPlay2 = -1e9;

  const holder = document.createElement('div');
  holder.setAttribute('aria-hidden', 'true');
  holder.style.cssText = 'position:fixed;left:-10000px;top:0;width:320px;height:180px;opacity:0;pointer-events:none';
  const slot = document.createElement('div');
  holder.appendChild(slot);
  document.body.appendChild(holder);

  const prev = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    if (prev) prev();
    player = new YT.Player(slot, {
      videoId: VIDEO, width: 320, height: 180,
      playerVars: { start: START, autoplay: 0, controls: 0, disablekb: 1, playsinline: 1, rel: 0, fs: 0, iv_load_policy: 3 },
      events: {
        onReady: () => { ready = true; player.setVolume(0); if (wanted && !past()) play(); },
        onStateChange: e => {
          if (e.data === YT.PlayerState.ENDED) { ended = true; playing = false; target = 0; }
          if (e.data === YT.PlayerState.PLAYING) playing = true;
        },
      },
    });
  };
  const s = document.createElement('script');
  s.src = 'https://www.youtube.com/iframe_api';
  document.head.appendChild(s);

  function past() {
    if (!film) return false;
    const r = film.getBoundingClientRect();
    return -r.top / Math.max(1, r.height - innerHeight) >= STOP_AT;
  }
  function play() {
    if (!ready || ended) return;
    lastPlay = performance.now();
    player.unMute(); player.playVideo();
    target = muted ? 0 : 100;
  }

  window.MUSIC_STATE = () => ({ ready, wanted, playing, ended, vol, t: player && player.getCurrentTime ? +player.getCurrentTime().toFixed(1) : null,
    ytState: player && player.getPlayerState ? player.getPlayerState() : null,
    song2: { playing: !a2.paused, t: +a2.currentTime.toFixed(1), vol: +v2.toFixed(2), stopped: stopped2, ended: a2.ended } });

  // called from the loader's Begin button (inside the tap, so sound is allowed).
  // Song 2 is started silently and paused here too, which unlocks it for later on iPhones.
  window.startMusic = () => {
    wanted = true;
    if (ready && !past()) play();
    a2.muted = true;
    const p = a2.play();
    if (p && p.then) p.then(() => { if (!past()) { a2.pause(); a2.currentTime = 0; } a2.muted = false; }).catch(() => { a2.muted = false; });
    else a2.muted = false;
  };

  btn.addEventListener('click', () => {
    muted = !muted;
    btn.classList.toggle('on', !muted);
    btn.setAttribute('aria-label', muted ? 'Play music' : 'Mute music');
    if (!muted && ready && !playing && !ended && !past()) play();
    target = muted ? 0 : 100;
  });

  // the last button: stop song 2 (it re-arms once the visitor is back above the dance)
  if (replay) replay.addEventListener('click', () => { stopped2 = true; });

  function tick() {
    const gone = past();
    if (ready && wanted && !ended) {
      if (gone) target = 0;
      else if (!playing && !muted && performance.now() - lastPlay > 1500) play();
      else target = muted ? 0 : 100;
      if (vol !== target) {
        vol += Math.sign(target - vol) * Math.min(Math.abs(target - vol), gone ? 2.2 : 1.6);   // ~0.8 s fade
        player.setVolume(Math.round(vol));
        if (vol === 0 && gone && playing) { player.pauseVideo(); playing = false; }
      }
    }

    if (wanted) {
      if (!gone && stopped2) { stopped2 = false; a2.pause(); a2.currentTime = 0; v2 = 0; }   // back at the top: ready to play again
      const want2 = gone && !stopped2 && !a2.ended && !muted;
      if (want2 && a2.paused && performance.now() - lastPlay2 > 1500) { lastPlay2 = performance.now(); a2.play().catch(() => {}); }
      const t2 = want2 ? 1 : 0;
      if (v2 !== t2) {
        v2 += Math.sign(t2 - v2) * Math.min(Math.abs(t2 - v2), t2 ? 0.012 : 0.025);   // ~1.4 s in, ~0.7 s out
        a2.volume = Math.max(0, Math.min(1, v2));
      }
      // fade out, then pause; iPhones ignore volume, so there it pauses straight away
      if (!want2 && !a2.paused && (v2 === 0 || /iP(hone|ad|od)/.test(navigator.userAgent))) a2.pause();
    }

    const song1On = wanted && !gone && ready && !ended;
    const song2On = wanted && gone && !stopped2 && !a2.ended;
    btn.hidden = !(song1On || song2On);
    btn.classList.toggle('on', !muted && (song1On ? playing : !a2.paused));
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
