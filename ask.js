/* The question. "Yes" works. "No" cannot be clicked: it runs away from the cursor
   (or finger), begs with a new excuse every time, and makes "Yes" more tempting. */
(() => {
  const sec = document.getElementById('ask');
  const card = document.getElementById('askCard');
  const btns = document.getElementById('askBtns');
  const yes = document.getElementById('yesBtn');
  const no = document.getElementById('noBtn');
  const note = document.getElementById('askNote');
  const done = document.getElementById('askDone');
  const replay = document.getElementById('replayBtn');
  const party = document.getElementById('party');

  const EXCUSES = [
    'Pleaseeeee \u{1F97A}',
    'I will gib u chocolateee if you say yesss \u{1F36B}',
    'Wrong button, my love \u{1F60C}',
    'Think of all the momos we will eat together \u{1F95F}',
    'You can have the window seat. Forever. ✈️',
    'Unlimited pani puri. I promise \u{1F90C}',
    'I will never steal the blanket again \u{1F6CC}',
    'Who else will laugh at my jokes?? \u{1F62D}',
    'The No button is on a coffee break ☕',
    'I already told my mom you said yes \u{1F648}',
    'Okay okay, TWO chocolates. Final offer \u{1F36B}\u{1F36B}',
    'I will carry all the shopping bags. All of them. \u{1F6CD}️',
    'Error 404: "No" not found \u{1F916}',
    '5 years of practice and you still miss the Yes? \u{1F602}',
    'I will let you pick the movie. Every time. \u{1F3AC}',
    'Pleaseeeeeeeeeeee \u{1F97A}\u{1F97A}\u{1F97A}',
    'You are not getting rid of me that easily \u{1F60F}',
    'Even the No button wants you to say yes \u{1F498}',
    'I will make chai every morning ☕❤️',
    'Ice cream at midnight, whenever you want \u{1F366}',
  ];
  const NO_LABELS = ['No', 'Are you sure?', 'Really sure??', 'Think again \u{1F914}', 'Last chance!', 'Surely not?',
    "You'll regret this \u{1F622}", 'Have a heart \u{1F494}', 'Is that your final answer?', 'Nope, try Yes', 'Catch me if you can \u{1F3C3}'];
  const COLORS = ['#f7c6d0', '#d9c8f2', '#bdeadb', '#f6dfa8', '#ffd6b8', '#cfe3f7'];

  let tries = 0, excuseOrder = [], answered = false, lastJump = 0;

  function nextExcuse() {
    if (!excuseOrder.length) excuseOrder = EXCUSES.map((_, i) => i).sort(() => Math.random() - .5);
    return EXCUSES[excuseOrder.pop()];
  }

  // the part of the section that is actually on screen, in section coordinates
  function visibleBox() {
    const r = sec.getBoundingClientRect();
    const top = Math.max(0, -r.top), bottom = Math.min(r.height, innerHeight - r.top);
    return { r, top, bottom, width: r.width };
  }

  function bubble(x, y) {
    const b = document.createElement('div');
    b.className = 'bubble';
    b.textContent = nextExcuse();
    b.style.background = COLORS[(Math.random() * COLORS.length) | 0];
    b.style.setProperty('--r', ((Math.random() - .5) * 8).toFixed(1) + 'deg');
    const v = visibleBox(), sr = v.r, yr = yes.getBoundingClientRect();
    const yx = yr.left - sr.left + yr.width / 2, yy = yr.top - sr.top + yr.height / 2;
    const live = [...sec.querySelectorAll('.bubble')];
    while (live.length >= 4) live.shift().remove();      // never more than 4 on screen
    // a free spot: on screen, clear of the Yes button and of the other bubbles
    let best = { x, y }, bestScore = -1;
    for (let i = 0; i < 30; i++) {
      const cx = v.width * (.14 + Math.random() * .72);
      const cy = v.top + (v.bottom - v.top) * (.12 + Math.random() * .76);
      let score = Math.min(Math.hypot(cx - yx, (cy - yy) * 1.6), 400);
      for (const o of live) score = Math.min(score, Math.hypot(cx - parseFloat(o.style.left), (cy - parseFloat(o.style.top)) * 2.2));
      if (score > bestScore) { bestScore = score; best = { x: cx, y: cy }; }
    }
    b.style.left = best.x + 'px'; b.style.top = best.y + 'px';
    sec.appendChild(b);
    setTimeout(() => b.remove(), 2700);
  }

  function dodge(px, py) {
    if (answered) return;
    const now = performance.now();
    if (now - lastJump < 180) return;                 // one jump per approach, not a jitter
    lastJump = now;
    const v = visibleBox();
    const sr = v.r;
    // where it was (section coords) -> leave a pleading bubble there
    const nr = no.getBoundingClientRect();
    const ox = nr.left - sr.left + nr.width / 2, oy = nr.top - sr.top + nr.height / 2;

    if (!no.classList.contains('loose')) {           // first escape: lift it out of the layout
      no.style.left = (nr.left - sr.left) + 'px'; no.style.top = (nr.top - sr.top) + 'px';
      no.classList.add('loose'); sec.appendChild(no);
      void no.offsetWidth;                            // commit the start position so it animates
    }
    tries++;
    no.textContent = NO_LABELS[Math.min(tries, NO_LABELS.length - 1)];
    no.style.transform = `scale(${Math.max(.7, 1 - tries * .025)})`;
    yes.style.transform = `scale(${Math.min(1 + tries * .1, 2.1)})`;

    // pick a new spot: on screen, far from the pointer, never on top of Yes
    const w = no.offsetWidth, h = no.offsetHeight, pad = 18;
    const yr = yes.getBoundingClientRect();
    const pX = px != null ? px - sr.left : ox, pY = py != null ? py - sr.top : oy;
    let best = null, bestScore = -1;
    for (let i = 0; i < 40; i++) {
      const x = pad + Math.random() * Math.max(1, v.width - w - pad * 2);
      const y = v.top + pad + Math.random() * Math.max(1, (v.bottom - v.top) - h - pad * 2);
      const cx = x + w / 2, cy = y + h / 2;
      const dPointer = Math.hypot(cx - pX, cy - pY);
      const overYes = !(x + w < yr.left - sr.left - 20 || x > yr.right - sr.left + 20 || y + h < yr.top - sr.top - 20 || y > yr.bottom - sr.top + 20);
      const score = overYes ? -1 : Math.min(dPointer, 520) + Math.random() * 60;
      if (score > bestScore) { bestScore = score; best = { x, y }; }
    }
    if (best) { no.style.left = best.x + 'px'; no.style.top = best.y + 'px'; }

    bubble(ox, oy);
    if (tries === 3) note.textContent = "it's not going to work, you know \u{1F60C}";
    if (tries === 8) note.textContent = 'the Yes button is getting bigger for a reason \u{1F440}';
    if (tries === 14) note.textContent = `${tries} tries... just press Yes \u{1F602}`;
    if (navigator.vibrate) navigator.vibrate(18);
  }

  // mouse: flee as soon as the pointer comes close
  sec.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse' || answered) return;
    const r = no.getBoundingClientRect();
    const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
    const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
    if (Math.hypot(dx, dy) < 70) dodge(e.clientX, e.clientY);
  });
  // touch / pen / anything that still reaches it: never let it register
  no.addEventListener('pointerdown', e => { e.preventDefault(); dodge(e.clientX, e.clientY); });
  no.addEventListener('touchstart', e => { e.preventDefault(); const t = e.touches[0]; dodge(t.clientX, t.clientY); }, { passive: false });
  no.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); dodge(null, null); });
  no.addEventListener('focus', () => { dodge(null, null); no.blur(); });
  no.addEventListener('keydown', e => { e.preventDefault(); dodge(null, null); });

  // put it back in the row if she scrolls away and comes back
  new IntersectionObserver(es => {
    if (!es[0].isIntersecting && !answered && no.classList.contains('loose')) {
      no.classList.remove('loose'); no.style.left = no.style.top = ''; btns.appendChild(no);
    }
  }).observe(sec);

  /* ---------- YES: hearts + confetti ---------- */
  const ctx = party.getContext('2d');
  let parts = [], running = false;
  const PAL = ['#e2b874', '#f2c4cf', '#cdb8ec', '#a9e4cf', '#ffffff', '#f3d08a'];
  function sizeParty() { const d = Math.min(devicePixelRatio || 1, 2); party.width = innerWidth * d; party.height = innerHeight * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
  function heart(x, y, s) {
    ctx.beginPath(); ctx.moveTo(x, y + s * .3);
    ctx.bezierCurveTo(x, y, x - s * .5, y, x - s * .5, y + s * .3);
    ctx.bezierCurveTo(x - s * .5, y + s * .6, x, y + s * .8, x, y + s);
    ctx.bezierCurveTo(x, y + s * .8, x + s * .5, y + s * .6, x + s * .5, y + s * .3);
    ctx.bezierCurveTo(x + s * .5, y, x, y, x, y + s * .3); ctx.fill();
  }
  function burst(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 11;
      parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 6, g: .22, rot: Math.random() * 6, vr: (Math.random() - .5) * .3,
        s: 6 + Math.random() * 9, c: PAL[(Math.random() * PAL.length) | 0], heart: Math.random() < .35, life: 1, decay: .004 + Math.random() * .004 });
    }
  }
  function rain() {
    parts.push({ x: Math.random() * innerWidth, y: -20, vx: (Math.random() - .5) * .6, vy: 1 + Math.random() * 1.5, g: .01, rot: 0, vr: 0,
      s: 10 + Math.random() * 14, c: PAL[(Math.random() * 3) | 0], heart: true, life: 1, decay: .0025 });
  }
  let rainUntil = 0;
  function tick(now) {
    ctx.clearRect(0, 0, innerWidth, innerHeight);
    if (now < rainUntil && Math.random() < .35) rain();
    parts = parts.filter(p => p.life > 0 && p.y < innerHeight + 40);
    for (const p of parts) {
      p.vy += p.g; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life -= p.decay;
      ctx.globalAlpha = Math.max(0, Math.min(1, p.life * 1.5)); ctx.fillStyle = p.c;
      if (p.heart) heart(p.x, p.y, p.s);
      else { ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
    }
    ctx.globalAlpha = 1;
    if (parts.length || now < rainUntil) requestAnimationFrame(tick);
    else { running = false; party.style.display = 'none'; }
  }

  yes.addEventListener('click', () => {
    if (answered) return;
    answered = true;
    no.style.opacity = 0; no.style.pointerEvents = 'none';
    sec.querySelectorAll('.bubble').forEach(b => b.remove());
    const r = yes.getBoundingClientRect();
    party.style.display = 'block'; sizeParty();
    burst(r.left + r.width / 2, r.top + r.height / 2, 220);
    setTimeout(() => burst(innerWidth * .2, innerHeight * .4, 90), 350);
    setTimeout(() => burst(innerWidth * .8, innerHeight * .4, 90), 600);
    rainUntil = performance.now() + 9000;
    if (!running) { running = true; requestAnimationFrame(tick); }
    card.classList.add('gone');
    setTimeout(() => { card.style.display = 'none'; done.classList.add('show'); }, 550);
    if (navigator.vibrate) navigator.vibrate([30, 60, 30]);
  });
  addEventListener('resize', () => { if (running) sizeParty(); });

  replay.addEventListener('click', () => scrollTo({ top: 0, behavior: 'smooth' }));
})();
