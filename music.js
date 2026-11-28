/* Background song: YouTube 3hq_DhGOzik from 0:37, through the opening of the site.
   It starts when "Begin" is tapped on the loader (browsers only allow sound after a tap).
   It keeps playing to the end of the song while the visitor stays above the dance;
   the moment the dance film starts (clouds lifted), it fades out and stops.
   Scrolling back up above the dance brings it back, unless the song already finished. */
(() => {
  const VIDEO = '3hq_DhGOzik', START = 37;
  const STOP_AT = 0.12;              // dance film progress where the clouds have lifted
  const film = document.getElementById('film');
  const btn = document.getElementById('musicBtn');

  let player = null, ready = false, wanted = false, ended = false, playing = false, muted = false;
  let vol = 0, target = 0, lastPlay = -1e9;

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
          if (e.data === YT.PlayerState.ENDED) { ended = true; playing = false; target = 0; btn.classList.remove('on'); btn.hidden = true; }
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
    btn.hidden = false; btn.classList.toggle('on', !muted);
  }

  window.MUSIC_STATE = () => ({ ready, wanted, playing, ended, vol, t: player && player.getCurrentTime ? +player.getCurrentTime().toFixed(1) : null, ytState: player && player.getPlayerState ? player.getPlayerState() : null });

  // called from the loader's Begin button (inside the tap, so sound is allowed)
  window.startMusic = () => {
    wanted = true;
    if (ready && !past()) play();
  };

  btn.addEventListener('click', () => {
    muted = !muted;
    btn.classList.toggle('on', !muted);
    btn.setAttribute('aria-label', muted ? 'Play music' : 'Mute music');
    if (!muted && ready && !playing && !ended && !past()) play();
    target = muted ? 0 : 100;
  });

  function tick() {
    if (ready && wanted && !ended) {
      const gone = past();
      if (gone) { target = 0; btn.hidden = true; }
      else if (!playing && !muted && performance.now() - lastPlay > 1500) play();
      else if (!muted) { target = 100; btn.hidden = false; }
      if (vol !== target) {
        vol += Math.sign(target - vol) * Math.min(Math.abs(target - vol), gone ? 2.2 : 1.6);   // ~0.8 s fade
        player.setVolume(Math.round(vol));
        if (vol === 0 && gone && playing) { player.pauseVideo(); playing = false; }
      }
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
})();
