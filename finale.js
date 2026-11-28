/* Finale: torn-paper edges (the dance ends as a sheet of paper is torn away, glitter caught
   in the fibres) and a ring of reels orbiting "5 years, and still dancing".

   REELS: vertical clips in video/reels/NN.mp4 with a cover image NN.jpg beside it, and the line
   shown under the clip when it plays. Tap a card: that clip opens and plays with sound; only
   one can play at a time. */
(() => {
  const REELS = [
    { n: '01', text: 'Late night pandal hopping..' },
    { n: '02', text: 'The beach memories we had together' },
    { n: '03', text: 'The last day at Pondicherry..' },
    { n: '04', text: '2025 picnic' },
    { n: '05', text: 'Late night rides' },
    { n: '06', text: 'The silly cafe dates when we have nothing to do...' },
    { n: '07', text: 'Our cute memories in Jampui' },
    { n: '08', text: "The last concert we watched together at Agartala, and it was Shreya Ghoshal's concert" },
    { n: '09', text: 'That yellow yellow combination..' },
    { n: '10', text: 'Luka chippi dates 🤣' },
    { n: '11', text: 'Sudden meetings' },
  ].map(r => ({ ...r, src: `video/reels/${r.n}.mp4`, poster: `video/reels/${r.n}.jpg` }));

  /* ---------- seeded noise ---------- */
  function rng(seed) { return () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646; }
  function noise1(seed, n) {
    const r = rng(seed), v = Array.from({ length: n + 2 }, r);
    return x => { const i = Math.floor(x), f = x - i, s = f * f * (3 - 2 * f); return v[i % (n + 1)] * (1 - s) + v[(i + 1) % (n + 1)] * s; };
  }

  /* ---------- torn edges ---------- */
  function tear(el) {
    const paper = el.dataset.paper, rim = el.dataset.rim, glint = (el.dataset.glitter || '#e2b874,#fff6dc').split(',');
    const seed = +(el.dataset.seed || 7);
    const base = el.querySelector('.tear-base'), gl = el.querySelector('.tear-glit');
    const bctx = base.getContext('2d'), gctx = gl.getContext('2d');
    let W = 0, H = 0, dpr = 1, sparks = [];
    const n1 = noise1(seed, 64), n2 = noise1(seed + 11, 256), n3 = noise1(seed + 23, 1024), nr = noise1(seed + 37, 512);
    const edgeY = x => {                     // ragged line: a broad rip with fine fibre detail
      const u = x / W;
      return H * .62 + (n1(u * 5) - .5) * H * .55 + (n2(u * 38) - .5) * H * .16 + (n3(u * 260) - .5) * H * .05;
    };
    function draw() {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = el.clientWidth; H = el.clientHeight;
      for (const c of [base, gl]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
      bctx.setTransform(dpr, 0, 0, dpr, 0, 0); gctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      bctx.clearRect(0, 0, W, H);
      const r = rng(seed + 101), step = 2;
      // 1. dust: paper crumbs scattered off the rip, thinning out into the scene above
      bctx.fillStyle = rim;
      for (let i = 0; i < W * 2.2; i++) {
        const x = r() * W, d = -Math.log(1 - r() * .995) * (H * .06), s = 1 + r() * 2.4;
        bctx.globalAlpha = Math.max(0, .95 - d / (H * .32));
        bctx.fillRect(x, edgeY(x) - 6 - d, s, s);
      }
      bctx.globalAlpha = 1;
      // 2. white fibrous rim: the torn thickness of the sheet
      bctx.beginPath(); bctx.moveTo(0, H);
      for (let x = 0; x <= W + step; x += step) bctx.lineTo(x, edgeY(x) - 2 - nr(x / W * 180) * 11 - (n2(x / W * 90) > .7 ? 5 : 0));
      bctx.lineTo(W, H); bctx.closePath(); bctx.fillStyle = rim; bctx.fill();
      // 3. the paper itself
      bctx.beginPath(); bctx.moveTo(0, H);
      for (let x = 0; x <= W + step; x += step) bctx.lineTo(x, edgeY(x) + 2 + nr(x / W * 140 + 9) * 5);
      bctx.lineTo(W, H); bctx.closePath(); bctx.fillStyle = paper; bctx.fill();
      // 4. little fibres hanging off the rim
      bctx.strokeStyle = rim; bctx.lineWidth = .8;
      for (let i = 0; i < W / 5; i++) {
        const x = r() * W, y = edgeY(x) - 4 - nr(x / W * 180) * 10, l = 3 + r() * 9, a = -Math.PI / 2 + (r() - .5) * 1.6;
        bctx.globalAlpha = .55 + r() * .45; bctx.beginPath(); bctx.moveTo(x, y + 2); bctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); bctx.stroke();
      }
      bctx.globalAlpha = 1;
      // glitter caught along the tear
      sparks = Array.from({ length: Math.round(W / 9) }, () => {
        const x = r() * W;
        return { x, y: edgeY(x) - 3 - r() * 18 - (r() < .25 ? r() * H * .25 : 0), s: .8 + r() * 2.6, ph: r() * 6.28, sp: 1.5 + r() * 3.5, c: glint[(r() * glint.length) | 0] };
      });
    }
    let on = false;
    function star(x, y, s, a, c) {
      gctx.globalAlpha = a; gctx.fillStyle = c;
      gctx.beginPath(); gctx.arc(x, y, s * .55, 0, 6.283); gctx.fill();
      if (s > 1.6) {                                         // 4-point glint on the bigger ones
        gctx.globalAlpha = a * .8;
        gctx.fillRect(x - s * 2.6, y - .4, s * 5.2, .8); gctx.fillRect(x - .4, y - s * 2.6, .8, s * 5.2);
      }
    }
    function tick(now) {
      if (!on) return;
      gctx.clearRect(0, 0, W, H);
      const t = now / 1000;
      for (const p of sparks) {
        const a = Math.pow(Math.max(0, Math.sin(t * p.sp + p.ph)), 3);
        if (a > .02) star(p.x, p.y, p.s, a, p.c);
      }
      gctx.globalAlpha = 1;
      requestAnimationFrame(tick);
    }
    new IntersectionObserver(es => { const v = es[0].isIntersecting; if (v && !on) { on = true; requestAnimationFrame(tick); } on = v; }).observe(el);
    addEventListener('resize', draw);
    draw();
  }
  document.querySelectorAll('.tear').forEach(tear);

  /* ---------- the reel ring ---------- */
  const sec = document.getElementById('finale');
  const ring = document.getElementById('finRing');
  const copy = document.getElementById('finCopy');
  const N = REELS.length;
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const cards = REELS.map((r, i) => {
    const c = document.createElement('div');
    c.className = 'reel';
    c.setAttribute('role', 'button'); c.tabIndex = 0;
    c.setAttribute('aria-label', 'Memory ' + r.n + ': ' + r.text + ' (tap to flip)');
    c.innerHTML =
      `<div class="reel-face reel-front"><img src="${ASSET(r.poster)}" alt="" loading="lazy" decoding="async">` +
        `<button type="button" class="reel-play" aria-label="Play"></button><span class="reel-n">${r.n}</span><span class="reel-flip">&#8635;</span></div>` +
      `<div class="reel-face reel-back"><div class="rb-n">${r.n}</div><div class="rb-t">${esc(r.text)}</div><div class="rb-h">&hearts;</div>` +
        `<button type="button" class="reel-play" aria-label="Play"></button></div>`;
    // the play buttons play; anywhere else on the card flips it to its story
    c.addEventListener('click', e => { if (e.target.closest('.reel-play')) openReel(i); else c.classList.toggle('flipped'); });
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.classList.toggle('flipped'); } });
    ring.appendChild(c);
    return c;
  });

  /* ---------- the player: one clip at a time ---------- */
  const view = document.getElementById('reelView');
  const vid = view.querySelector('video'), cap = view.querySelector('.rv-cap p'), num = view.querySelector('.rv-n');
  let open = -1;
  function openReel(i) {
    open = (i + N) % N;
    const r = REELS[open];
    for (const v of document.querySelectorAll('video')) if (v !== vid) v.pause();   // nothing else plays alongside
    vid.pause();
    vid.poster = ASSET(r.poster);
    vid.src = ASSET(r.src);
    cap.textContent = r.text;
    num.textContent = `${r.n} / ${String(N).padStart(2, '0')}`;
    view.hidden = false;
    requestAnimationFrame(() => view.classList.add('on'));
    document.documentElement.style.overflow = 'hidden';
    const p = vid.play(); if (p) p.catch(() => {});
  }
  function closeReel() {
    if (open < 0) return;
    open = -1;
    vid.pause(); vid.removeAttribute('src'); vid.load();
    view.classList.remove('on');
    document.documentElement.style.overflow = '';
    setTimeout(() => { if (open < 0) view.hidden = true; }, 350);
  }
  view.querySelector('.rv-x').addEventListener('click', closeReel);
  view.querySelector('.rv-prev').addEventListener('click', () => openReel(open - 1));
  view.querySelector('.rv-next').addEventListener('click', () => openReel(open + 1));
  view.addEventListener('click', e => { if (e.target === view) closeReel(); });
  addEventListener('keydown', e => {
    if (open < 0) return;
    if (e.key === 'Escape') closeReel();
    else if (e.key === 'ArrowRight') openReel(open + 1);
    else if (e.key === 'ArrowLeft') openReel(open - 1);
  });
  let hover = false;   // the ring slows down under the pointer, so a card is easy to catch
  ring.addEventListener('pointerover', () => hover = true);
  ring.addEventListener('pointerout', () => hover = false);

  let ang = 0, last = performance.now(), cur = 0;
  function prog() {
    const r = sec.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
  }
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const p = prog(); cur += (p - cur) * .08;
    const r = sec.getBoundingClientRect();
    if (r.bottom > 0 && r.top < innerHeight) {
      const vw = innerWidth, vh = innerHeight, small = vw < 700;
      const cw = Math.max(84, Math.min(vw * (small ? .22 : .095), 150));
      const RX = Math.min(vw * (small ? .62 : .44), 640), RZ = RX * .55, TILT = vh * (small ? .3 : .35);
      ang += dt * (open >= 0 ? 0 : hover ? .05 : .22);
      const a0 = ang + cur * Math.PI * 1.4;                  // scrolling spins it on, too
      const appear = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight * .9)));
      cards.forEach((c, i) => {
        const a = a0 + i / N * Math.PI * 2;
        const x = Math.sin(a) * RX, z = Math.cos(a) * RZ;     // z > 0: in front of the words
        const depth = (z / RZ + 1) / 2;                       // 0 back .. 1 front
        const s = .55 + depth * .5;
        const y = Math.cos(a) * TILT;                        // front of the ring passes below the words, the back above
        c.style.width = cw + 'px'; c.style.setProperty('--cw', cw + 'px');
        c.style.transform = `translate(-50%,-50%) translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0) rotateY(${(-Math.sin(a) * 28).toFixed(1)}deg) scale(${(s * appear).toFixed(3)})`;
        c.style.zIndex = z > 0 ? 20 + Math.round(depth * 10) : Math.round(depth * 10);
        c.style.opacity = (.35 + depth * .65) * appear;
        c.style.filter = depth < .45 ? `blur(${((.45 - depth) * 5).toFixed(1)}px)` : 'none';
      });
      copy.style.opacity = Math.min(1, appear * 1.2);
      copy.style.transform = `translate(-50%,-50%) scale(${(.92 + .08 * Math.min(1, appear)).toFixed(3)})`;
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
