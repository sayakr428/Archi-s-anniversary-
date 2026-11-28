/* Heaven walkthrough.
   Clouds part -> a decorated marble-and-gold door floating in the sky swings open ->
   walk a closed marble hall (coffered ceiling, fluted pillars, gilded frames holding
   the couple's photos) -> a matching door at the far end opens onto the sky -> out
   into the clouds (burst.js then takes over into the dance).
   Drag = look around 360°.  Scroll = move forward.
   All surfaces are photoreal textures generated in Google Flow (textures/). */
(() => {
  const sec = document.getElementById('heaven');
  const stage = sec.querySelector('.hv-stage');
  const canvas = document.getElementById('hv');
  const cloudsEl = document.getElementById('clouds');
  const darkEl = document.getElementById('hvDark');
  const hintEl = document.getElementById('hvHint');
  const texts = [...sec.querySelectorAll('.hv-text')];

  /* ---------- renderer / scene ---------- */
  const LITE = !!window.SITE_LITE;                     // phones/tablets: lighter rendering (iOS kills pages that overuse the GPU)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LITE, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);                 // transparent: the live sky shows wherever there is no geometry
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, LITE ? 1.5 : 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.NoToneMapping;

  const scene = new THREE.Scene();
  const SKY = new THREE.Color(0xfbf6ec);
  scene.fog = new THREE.Fog(SKY, 18, 130);
  const camera = new THREE.PerspectiveCamera(62, 1, 0.1, 400);
  camera.rotation.order = 'YXZ';

  const BAY = 7, BAYS = 10, W = 9, HW = 7.6;           // bay length, bays, hall width, ceiling height
  const ZIN = 9, ZOUT = -BAY * BAYS - 3;               // entry door wall / exit door wall
  const LEN = ZIN - ZOUT, MID = (ZIN + ZOUT) / 2;
  const MAXA = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();

  function tex(url, rx, ry, mirrored) {
    const t = loader.load(ASSET(url));
    t.encoding = THREE.sRGBEncoding; t.anisotropy = MAXA;
    if (rx) { t.wrapS = t.wrapT = mirrored ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping; t.repeat.set(rx, ry); }
    return t;
  }
  function canvasTex(w, h, paint) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    paint(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t;
  }
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const glowTex = canvasTex(128, 128, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.35, 'rgba(255,246,225,.55)'); r.addColorStop(1, 'rgba(255,240,210,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });
  const rayTex = canvasTex(64, 512, (g, w, h) => {
    const l = g.createLinearGradient(0, 0, 0, h);
    l.addColorStop(0, 'rgba(255,250,235,.9)'); l.addColorStop(1, 'rgba(255,250,235,0)');
    g.fillStyle = l; g.fillRect(0, 0, w, h);
    const s = g.createLinearGradient(0, 0, w, 0);
    s.addColorStop(0, 'rgba(0,0,0,1)'); s.addColorStop(.3, 'rgba(0,0,0,0)'); s.addColorStop(.7, 'rgba(0,0,0,0)'); s.addColorStop(1, 'rgba(0,0,0,1)');
    g.globalCompositeOperation = 'destination-out'; g.fillStyle = s; g.fillRect(0, 0, w, h);
  });
  const washTex = canvasTex(256, 256, (g, w, h) => {
    const r = g.createRadialGradient(w / 2, 0, 0, w / 2, 0, h);
    r.addColorStop(0, 'rgba(255,236,196,.9)'); r.addColorStop(.6, 'rgba(255,236,196,.2)'); r.addColorStop(1, 'rgba(255,236,196,0)');
    g.fillStyle = r; g.fillRect(0, 0, w, h);
  });

  /* ---------- photoreal materials (Flow textures) ----------
     Each texture already carries real surface detail, so it also drives a gentle
     emissive term: surfaces stay true to the photo while still taking scene shading. */
  const real = (map, o = {}) => new THREE.MeshStandardMaterial(Object.assign(
    { map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .38, roughness: .55, metalness: 0 }, o));
  const wallM = real(tex('textures/wall.jpg', LEN / 4.2, HW / 4.2, true));
  const ceilM = real(tex('textures/ceiling.jpg', W / 4.5, LEN / 4.5, true), { emissiveIntensity: .5 });
  const floorM = real(tex('textures/floor.jpg', W / 4, LEN / 4, true), { roughness: .2, transparent: true, opacity: .87 });
  const shaftM = real(tex('textures/pillar.jpg', 2, 1, true), { emissiveIntensity: .42 });
  const capM = real(tex('textures/wall.jpg', 1, 1, true), { emissiveIntensity: .42 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe6c27a, roughness: .38, metalness: .45, emissive: 0x8a6420, emissiveIntensity: .32 });
  const addGlow = (map, opacity) => new THREE.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });

  const world = new THREE.Group();

  /* ---------- hall shell: walls, coffered ceiling, cornices ---------- */
  for (const s of [-1, 1]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(LEN, HW), wallM);
    wall.position.set(s * W / 2, HW / 2, MID); wall.rotation.y = -s * Math.PI / 2; world.add(wall);
    for (const [y, h, d] of [[1.05, .07, .08], [HW - .3, .16, .3], [.1, .2, .12]]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(d, h, LEN), gold);
      rail.position.set(s * (W / 2 - d / 2), y, MID); world.add(rail);
    }
  }
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN), ceilM);
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, HW, MID); world.add(ceil);

  /* ---------- fluted pillars + ceiling beams at every bay ---------- */
  const lathe = pts => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 48);
  const baseGeo = lathe([[0, 0], [.62, 0], [.62, .22], [.52, .28], [.49, .42], [.4, .5], [.38, .6], [0, .6]]);
  const capGeo = lathe([[0, 5.4], [.36, 5.4], [.4, 5.5], [.48, 5.62], [.56, 5.78], [.64, 5.9], [.64, 6.1], [0, 6.1]]);
  const shaftGeo = new THREE.CylinderGeometry(.34, .37, 4.8, 48, 1, true);
  const ringGeo = new THREE.TorusGeometry(.38, .035, 8, 40);
  const pierGeo = new THREE.BoxGeometry(.9, HW - 6.1, .9);
  const beamGeo = new THREE.BoxGeometry(W, .5, .55), trimGeo = new THREE.BoxGeometry(W, .05, .6);
  for (let i = 0; i <= BAYS; i++) {
    const z = -i * BAY;
    for (const s of [-1, 1]) {
      const x = s * (W / 2 - .62);
      const b = new THREE.Mesh(baseGeo, capM); b.position.set(x, 0, z); world.add(b);
      const sh = new THREE.Mesh(shaftGeo, shaftM); sh.position.set(x, 3.0, z); world.add(sh);
      const c = new THREE.Mesh(capGeo, capM); c.position.set(x, 0, z); world.add(c);
      const ring = new THREE.Mesh(ringGeo, gold); ring.rotation.x = Math.PI / 2; ring.position.set(x, 5.42, z); world.add(ring);
      const pier = new THREE.Mesh(pierGeo, capM); pier.position.set(x, 6.1 + (HW - 6.1) / 2, z); world.add(pier);
    }
    const beam = new THREE.Mesh(beamGeo, capM); beam.position.set(0, HW - .25, z); world.add(beam);
    const trim = new THREE.Mesh(trimGeo, gold); trim.position.set(0, HW - .5, z); world.add(trim);
  }

  /* ---------- the decorated doors (Flow: textures/door.jpg) ----------
     The photo is a 2400x1792 elevation of a marble wall with an arched double door.
     Measured in the image: leaves span x 855-1545 px, bottom 1748 px, arch centre
     (1200, 630) radius 345 px. The image is mapped onto the end wall at true scale;
     the two leaves are cut out of the same image and hinged, so closed it is seamless. */
  const DOOR = { iw: 2400, ih: 1792, x0: 855, x1: 1545, bot: 1748, cy: 630, r: 345 };
  const S = HW / DOOR.ih;                              // world units per image pixel
  const IMGW = DOOR.iw * S;                            // image width in world units (> W: sides cropped)
  const OX0 = (DOOR.x0 - 1200) * S, OX1 = (DOOR.x1 - 1200) * S;
  const OBOT = (DOOR.ih - DOOR.bot) * S, OCY = (DOOR.ih - DOOR.cy) * S, OR = DOOR.r * S;
  const doorM = real(tex('textures/door.jpg'), { emissiveIntensity: .45, side: THREE.DoubleSide });

  function planarUV(geo) {                             // wall x,y -> image uv
    const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + IMGW / 2) / IMGW; uv[i * 2 + 1] = p.getY(i) / HW; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    return geo;
  }
  function openingPath(path) {                         // rectangle with a semicircular head
    path.moveTo(OX0, OBOT); path.lineTo(OX1, OBOT); path.lineTo(OX1, OCY);
    path.absarc(0, OCY, OR, 0, Math.PI, false); path.lineTo(OX0, OBOT);
    return path;
  }
  function leafGeo(side) {                             // -1 = left leaf, +1 = right leaf
    const s = new THREE.Shape();
    if (side < 0) { s.moveTo(OX0, OBOT); s.lineTo(0, OBOT); s.lineTo(0, OCY + OR); s.absarc(0, OCY, OR, Math.PI / 2, Math.PI, false); s.lineTo(OX0, OBOT); }
    else { s.moveTo(0, OBOT); s.lineTo(OX1, OBOT); s.lineTo(OX1, OCY); s.absarc(0, OCY, OR, 0, Math.PI / 2, false); s.lineTo(0, OBOT); }
    return planarUV(new THREE.ShapeGeometry(s, 48));
  }
  function makeDoorWall(z, name) {
    const g = new THREE.Group(); g.position.z = z;
    const wallShape = new THREE.Shape();
    wallShape.moveTo(-W / 2, 0); wallShape.lineTo(W / 2, 0); wallShape.lineTo(W / 2, HW); wallShape.lineTo(-W / 2, HW); wallShape.lineTo(-W / 2, 0);
    wallShape.holes.push(openingPath(new THREE.Path()));
    g.add(new THREE.Mesh(planarUV(new THREE.ShapeGeometry(wallShape, 48)), doorM));
    for (const side of [-1, 1]) {
      const hingeX = side < 0 ? OX0 : OX1;
      const hinge = new THREE.Group(); hinge.position.x = hingeX; hinge.name = name + (side < 0 ? 'L' : 'R');
      const leaf = new THREE.Mesh(leafGeo(side), doorM); leaf.position.set(-hingeX, 0, .02);
      hinge.add(leaf); g.add(hinge);
    }
    // light seeping round the closed leaves: heaven waiting on the other side
    const seep = new THREE.Mesh(new THREE.PlaneGeometry((OX1 - OX0) * 1.4, (OCY + OR - OBOT) * 1.2), addGlow(glowTex, 0));
    seep.position.set(0, (OBOT + OCY + OR) / 2, -.06); seep.name = name + 'Glow'; g.add(seep);
    return g;
  }
  world.add(makeDoorWall(ZIN, 'doorIn'));
  world.add(makeDoorWall(ZOUT, 'doorOut'));

  /* ---------- framed photos: real gilded frames (Flow: textures/frame_c.jpg) ----------
     Frame image opening (measured): x 22.52-77.42 %, y 16.67-83.33 %, aspect 0.617. */
  const frameM = real(tex('textures/frame_c.jpg'), { emissiveIntensity: .55, roughness: .35, metalness: .15 });
  const IN_H = 2.55, IN_W = IN_H * .617;
  const FR_W = IN_W / (.7742 - .2252), FR_H = IN_H / (.8333 - .1667);
  const PHOTOS = [4, 2, 13, 10, 5, 15, 19, 22, 12, 18, 9, 23, 21, 7];   // distinct from the memories fly-through
  // the story on the back of a photo (stories.js), handwritten on cream card
  function storyTex(st) {
    const w = 640, h = Math.round(w / .617);
    const t = canvasTex(w, h, () => {});
    const paint = () => {
      const g = t.image.getContext('2d');
      const bg = g.createRadialGradient(w * .3, h * .2, 10, w * .5, h * .5, h * .75);
      bg.addColorStop(0, '#fbf6ea'); bg.addColorStop(.7, '#efe3cc'); bg.addColorStop(1, '#e3d1b0');
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(184,138,60,.55)'; g.lineWidth = 3; g.strokeRect(26, 26, w - 52, h - 52);
      g.fillStyle = '#a07a3c'; g.font = '400 22px Inter, sans-serif'; g.textAlign = 'center';
      const tag = st.tag.toUpperCase().split('').join(String.fromCharCode(8202));
      g.fillText(tag, w / 2, h * .2);
      g.font = '600 64px Caveat, cursive'; g.fillStyle = '#3b2a1a';
      const lines = [], words = st.text.split(' '); let ln = '';
      for (const wd of words) { const tr = ln ? ln + ' ' + wd : wd; if (g.measureText(tr).width > w - 130 && ln) { lines.push(ln); ln = wd; } else ln = tr; }
      lines.push(ln);
      const lh = 70, y0 = h * .52 - (lines.length - 1) * lh / 2;
      g.save(); g.translate(w / 2, 0); g.rotate(-.025);
      lines.forEach((l, k) => g.fillText(l, 0, y0 + k * lh));
      g.restore();
      g.fillStyle = '#a0654a'; g.font = '600 60px Caveat, cursive'; g.fillText(String.fromCharCode(9829), w * .74, h * .86);
      t.needsUpdate = true;
    };
    paint();
    if (document.fonts) document.fonts.load('600 64px Caveat').then(paint, () => {});
    return t;
  }
  const flips = [];
  PHOTOS.forEach((n, i) => {
    const bay = 1 + Math.floor(i / 2), s = i % 2 ? 1 : -1;
    const grp = new THREE.Group(); grp.name = 'frame' + i;
    grp.position.set(s * (W / 2 - .05), 3.35, -(bay + .5) * BAY);
    grp.rotation.y = -s * Math.PI / 2;
    const flip = new THREE.Group(); flip.name = 'flip' + i; grp.add(flip);   // frame + photo (+ story behind) turn as one
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(FR_W, FR_H), frameM); frame.position.z = .03; flip.add(frame);
    const st = (window.STORIES || {})[n];
    if (st) {
      const back = new THREE.Mesh(new THREE.PlaneGeometry(FR_W, FR_H), frameM); back.rotation.y = Math.PI; back.position.z = .015; flip.add(back);
      const card = new THREE.Mesh(new THREE.PlaneGeometry(IN_W * 1.01, IN_H * 1.01), new THREE.MeshBasicMaterial({ map: storyTex(st), toneMapped: false, color: 0xf4ede0 }));
      card.rotation.y = Math.PI; card.position.z = 0; flip.add(card);
      flips.push({ i, s, z: grp.position.z, on: 0, e: 0 });
    }
    const wash = new THREE.Mesh(new THREE.PlaneGeometry(FR_W * 1.9, FR_H * 1.15), addGlow(washTex, .4)); wash.position.set(0, FR_H * .15, .01); grp.add(wash);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(FR_W * .45, .06, .12), gold); lamp.position.set(0, FR_H / 2 + .3, .14); grp.add(lamp);
    world.add(grp);
    loader.load(ASSET(`photos/p${String(n).padStart(2, '0')}.jpg`), t => {
      t.encoding = THREE.sRGBEncoding; t.anisotropy = MAXA;
      const a = t.image.width / t.image.height, ai = IN_W / IN_H;   // cover-crop into the opening
      if (a > ai) { t.repeat.set(ai / a, 1); t.offset.set((1 - ai / a) / 2, 0); }
      else { t.repeat.set(1, a / ai); t.offset.set(0, (1 - a / ai) / 2); }
      const photo = new THREE.Mesh(new THREE.PlaneGeometry(IN_W * 1.01, IN_H * 1.01), new THREE.MeshBasicMaterial({ map: t, toneMapped: false }));
      photo.position.z = .045; flip.add(photo);
      const m = mirror.getObjectByName('flip' + i); if (m) m.add(photo.clone());
    });
  });

  scene.add(world);

  // polished floor: a mirrored copy of the hall shows through the slightly translucent marble
  const mirror = world.clone(); mirror.scale.y = -1; scene.add(mirror);
  for (const f of flips) f.objs = [world.getObjectByName('flip' + f.i), mirror.getObjectByName('flip' + f.i)];
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, LEN), floorM);
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, MID); scene.add(floor);

  const doors = ['doorIn', 'doorOut'].map(n => ({
    L: [world.getObjectByName(n + 'L'), mirror.getObjectByName(n + 'L')],
    R: [world.getObjectByName(n + 'R'), mirror.getObjectByName(n + 'R')],
    glow: [world.getObjectByName(n + 'Glow'), mirror.getObjectByName(n + 'Glow')]
  }));
  function setDoor(d, open, glow) {
    const a = open * 1.75;                             // ~100°, swinging away from the viewer
    for (const h of d.L) h.rotation.y = a;
    for (const h of d.R) h.rotation.y = -a;
    for (const g of d.glow) g.material.opacity = glow;
  }

  /* ================= SWARG: gardens and the mahal outside the entry door =================
     All photoreal assets are Google Flow generations: palace facade, lawn, plant cut-outs
     (generated on pure blue, keyed to alpha offline). Nothing here is mirrored: the reflective floor is indoors. */
  const outside = new THREE.Group(); scene.add(outside);
  const PW = 17.5, PH = 15, PD = 1.4;            // sized to the facade's central pishtaq (39-62 % of its width)                    // entrance portal: width, height, depth
  const ZF = ZIN + PD;                                 // facade plane sits flush with the portal front
  const FW = 76, FH = FW * 1502 / 2752;                // facade size (keyed elevation, base on the bottom edge)

  // ground: heavenly lawn, with a marble path running to the door
  // The lawn is cut away under the hall: grass beneath the translucent marble would hide the
  // mirrored hall below it and kill the reflection on the near bays.
  const lawnShape = new THREE.Shape(); lawnShape.moveTo(-260, -260); lawnShape.lineTo(260, -260); lawnShape.lineTo(260, 260); lawnShape.lineTo(-260, 260); lawnShape.lineTo(-260, -260);
  const hallHole = new THREE.Path(), hy0 = 60 - .2, hy1 = 60 + LEN + .2;   // local y = (ZIN + 60) - world z
  hallHole.moveTo(-W / 2, hy0); hallHole.lineTo(-W / 2, hy1); hallHole.lineTo(W / 2, hy1); hallHole.lineTo(W / 2, hy0); hallHole.lineTo(-W / 2, hy0);
  lawnShape.holes.push(hallHole);
  const lawn = new THREE.Mesh(new THREE.ShapeGeometry(lawnShape),           // ShapeGeometry uv = local units
    real(tex('textures/swarg_lawn.jpg', 1 / 4, 1 / 4, true), { emissiveIntensity: .32, roughness: .95 }));
  lawn.rotation.x = -Math.PI / 2; lawn.position.set(0, -.02, ZIN + 60); outside.add(lawn);
  const PATH_LEN = 100;
  const path = new THREE.Mesh(new THREE.PlaneGeometry(6, PATH_LEN), real(tex('textures/floor.jpg', 1.5, PATH_LEN / 4, true), { roughness: .3 }));
  path.rotation.x = -Math.PI / 2; path.position.set(0, 0, ZF + PATH_LEN / 2); outside.add(path);
  for (const s of [-1, 1]) {
    const edge = new THREE.Mesh(new THREE.BoxGeometry(.14, .08, PATH_LEN), gold); edge.position.set(s * 3.05, .04, ZF + PATH_LEN / 2); outside.add(edge);
  }
  for (let i = 0; i < 3; i++) {                        // three broad steps up to the portal
    const st = new THREE.Mesh(new THREE.BoxGeometry(PW - 1 - i * 1.2, .16, 1.4 - i * .35), capM);
    st.position.set(0, .08 + i * .16, ZF + .7 - i * .17); outside.add(st);
  }

  // the facade: one big photoreal elevation, with a cut-out where the 3D portal sits
  function planarUVBox(geo, w, h) {
    const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
    for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + w / 2) / w; uv[i * 2 + 1] = p.getY(i) / h; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
  }
  const rectPath = (P, w, h) => { P.moveTo(-w / 2, 0); P.lineTo(w / 2, 0); P.lineTo(w / 2, h); P.lineTo(-w / 2, h); P.lineTo(-w / 2, 0); return P; };
  const fShape = rectPath(new THREE.Shape(), FW, FH);
  fShape.holes.push(rectPath(new THREE.Path(), PW, PH));
  const facadeM = real(tex('textures/swarg_facade.webp'), { emissiveIntensity: .62, roughness: .7, alphaTest: .45, side: THREE.FrontSide });
  const facade = new THREE.Mesh(planarUVBox(new THREE.ShapeGeometry(fShape, 4), FW, FH), facadeM);
  facade.position.z = ZF; outside.add(facade);

  // the entrance portal (pishtaq): real depth, an arched recess holding the decorated door
  const ARCH_R = W / 2;
  const pShape = rectPath(new THREE.Shape(), PW, PH);
  const pHole = new THREE.Path(); pHole.moveTo(-W / 2, 0); pHole.lineTo(W / 2, 0); pHole.lineTo(W / 2, HW);
  pHole.absarc(0, HW, ARCH_R, 0, Math.PI, false); pHole.lineTo(-W / 2, 0); pShape.holes.push(pHole);
  // its front face shows exactly the facade pixels it replaces (so it reads as the palace's own
  // pishtaq, extruded into real depth); the recess sides are marble
  const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: PD, bevelEnabled: false, curveSegments: 48 });
  {
    const pos = pGeo.attributes.position, uv = pGeo.attributes.uv, caps = pGeo.groups[0];
    for (let i = caps.start; i < caps.start + caps.count; i++) uv.setXY(i, (pos.getX(i) + FW / 2) / FW, pos.getY(i) / FH);
    uv.needsUpdate = true;
  }
  const portal = new THREE.Mesh(pGeo, [facadeM, real(tex('textures/wall.jpg', 1 / 4.2, 1 / 4.2, true), { emissiveIntensity: .45 })]);
  portal.position.z = ZIN; outside.add(portal);
  const tym = new THREE.Mesh(new THREE.CircleGeometry(ARCH_R, 64, 0, Math.PI), real(tex('textures/ceiling.jpg', 2, 1, true), { emissiveIntensity: .5 }));
  tym.position.set(0, HW, ZIN + .01); outside.add(tym);             // gilded coffers in the arch above the door
  const archTrim = new THREE.Mesh(new THREE.TorusGeometry(ARCH_R + .12, .14, 10, 80, Math.PI), gold);
  archTrim.position.set(0, HW, ZF + .05); outside.add(archTrim);
  for (const s of [-1, 1]) {
    const j = new THREE.Mesh(new THREE.BoxGeometry(.28, HW, .2), gold); j.position.set(s * (W / 2 + .12), HW / 2, ZF + .05); outside.add(j);
  }

  // plants: keyed Flow cut-outs as camera-facing billboards
  const billboards = [];
  function plant(url, h, list) {
    const t = tex(url);
    const m = new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .45, roughness: .8, alphaTest: .4, side: THREE.DoubleSide });
    const geo = new THREE.PlaneGeometry(1, 1); geo.translate(0, .5, 0);
    const meshes = list.map(([x, z, k = 1]) => {
      const me = new THREE.Mesh(geo, m); me.position.set(x, 0, z); me.scale.set(h * k, h * k, 1); outside.add(me); billboards.push(me); return me;
    });
    loader.load(ASSET(url), im => { const a = im.image.width / im.image.height; for (const me of meshes) me.scale.x = me.scale.y * a; });
  }
  const avenue = (x0, step, from, to) => { const out = []; for (let z = from; z < to; z += step) out.push([x0, z]); return out; };
  const scatter = (n, xmin, xmax, z0, z1) => Array.from({ length: n }, () => [(rnd() < .5 ? -1 : 1) * (xmin + rnd() * (xmax - xmin)), z0 + rnd() * (z1 - z0), .8 + rnd() * .5]);
  plant('textures/plant_tree.webp', 7.5, [...avenue(-10.5, 12, ZF + 10, ZF + 96), ...avenue(10.5, 12, ZF + 10, ZF + 96), ...scatter(26, 15, 46, ZF + 4, ZF + 110)]);
  plant('textures/plant_cypress.webp', 4.2, [...avenue(-4.8, 12, ZF + 4, ZF + 96), ...avenue(4.8, 12, ZF + 4, ZF + 96), [-8.6, ZF + 1.2], [8.6, ZF + 1.2]]);
  plant('textures/plant_urn.webp', 1.9, [...avenue(-3.9, 12, ZF + 10, ZF + 96), ...avenue(3.9, 12, ZF + 10, ZF + 96)]);
  plant('textures/plant_hedge.webp', 1.5, [...avenue(-7, 6, ZF + 3, ZF + 98), ...avenue(7, 6, ZF + 3, ZF + 98)]);

  // a living world around the path: flower beds, meadow grass, flowering shrub mounds,
  // marble statues and lotus fountains out on the lawns (all keyed Flow cut-outs)
  const sym = list => list.flatMap(([x, z, k]) => [[-x, z, k], [x, z, k]]);
  const field = (n, xmin, xmax, z0, z1, k0 = .75, k1 = .6) => Array.from({ length: n }, () =>
    [(rnd() < .5 ? -1 : 1) * (xmin + rnd() * (xmax - xmin)), z0 + rnd() * (z1 - z0), k0 + rnd() * k1]);
  plant('textures/plant_flowerbed.webp', 1.25, [...avenue(-9.2, 6, ZF + 6, ZF + 104), ...avenue(9.2, 6, ZF + 9, ZF + 104),
    ...avenue(-5.9, 6, ZF + 7, ZF + 104), ...avenue(5.9, 6, ZF + 4, ZF + 104), ...field(34, 12, 60, ZF - 4, ZF + 120)]);   // a flowering border along the path
  plant('textures/plant_grass.webp', 1.05, [...field(150, 3.6, 12, ZF + 3, ZF + 100, .45, .5), ...field(130, 12, 75, ZF - 8, ZF + 135)]);
  plant('textures/plant_shrub.webp', 2.6, [...sym([[14, ZF + 4], [16, ZF + 38], [15, ZF + 74], [18, ZF + 98]]), ...field(30, 20, 80, ZF - 10, ZF + 130, .8, .7)]);
  plant('textures/plant_statue.webp', 4.4, sym([[13.5, ZF + 26], [13.5, ZF + 62], [24, ZF + 44, 1.1], [24, ZF + 86, 1.1]]));
  plant('textures/plant_fountain.webp', 2.3, sym([[20, ZF + 14], [21, ZF + 76], [34, ZF + 40, 1.2]]));

  // the far horizon: two rings of blossoming forest (a keyed Flow panorama) closing the world.
  // Only while outdoors: from inside the hall the exit door must open onto sky alone.
  const horizon = new THREE.Group(); outside.add(horizon);
  // The near ring (R 125) would pass through the far end of the hall (it reaches z -60, the hall
  // runs to ZOUT -73) and show through the doorway, so it leaves a gap straight behind the mahal,
  // where the facade hides it anyway. The far ring sits wholly beyond the hall.
  for (const [R, k, off, gap] of [[125, 1, 0, .34], [190, 1.45, .5, 0]]) {
    const H = (2 * Math.PI * R * (220 / 360)) / (k > 1 ? 5 : 4) / (2752 / 871);
    const segs = gap ? [[Math.PI - 1.92, 1.92 - gap], [Math.PI + gap, 1.92 - gap]] : [[Math.PI - 1.92, 3.84]];
    for (const [a0, len] of segs) {
      const t = tex('textures/swarg_horizon.webp');
      t.wrapS = THREE.MirroredRepeatWrapping; t.repeat.set(R * len / (H * 2752 / 871), 1); t.offset.x = off;
      const ring = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 48, 1, true, a0, len),
        new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .04, depthWrite: false, side: THREE.BackSide, color: k > 1 ? 0xe6ecef : 0xffffff }));
      ring.position.set(0, H / 2 - .6, ZF + 55); ring.renderOrder = -1; horizon.add(ring);
    }
  }


  /* ---------- light: soft heavenly fill, shafts, floating motes ---------- */
  scene.add(new THREE.HemisphereLight(0xffffff, 0xe9d9bb, 0.5));
  const sun = new THREE.DirectionalLight(0xfff1da, 0.5); sun.position.set(4, 12, 6); scene.add(sun);
  scene.add(new THREE.AmbientLight(0xfff8ee, 0.12));

  const rays = [];
  for (let i = 0; i < 12; i++) {
    const r = new THREE.Mesh(new THREE.PlaneGeometry(2 + rnd() * 2.2, HW + 1), addGlow(rayTex, .12));
    r.position.set((rnd() - .5) * (W - 3), HW / 2, ZIN - 6 - rnd() * (LEN - 12));
    r.rotation.z = (rnd() - .5) * .3; r.userData.ph = rnd() * 6.28;
    scene.add(r); rays.push(r);
  }
  const MOTES = 900, pos = new Float32Array(MOTES * 3), spd = new Float32Array(MOTES);
  for (let i = 0; i < MOTES; i++) {
    pos[i * 3] = (rnd() < .5 ? -1 : 1) * (.9 + rnd() * (W / 2 - 1.4)); pos[i * 3 + 1] = rnd() * HW; pos[i * 3 + 2] = ZIN - rnd() * LEN;
    spd[i] = .002 + rnd() * .005;
  }
  const mg = new THREE.BufferGeometry(); mg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(mg, new THREE.PointsMaterial({ size: .045, map: glowTex, transparent: true, opacity: .65, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9bd })));

  /* ---------- look around (drag) ---------- */
  let yaw = 0, pitch = 0, tYaw = 0, tPitch = 0, hx = 0, hy = 0, thx = 0, thy = 0, dragging = false, lx = 0, ly = 0, moved = false;
  stage.addEventListener('pointerdown', e => { dragging = true; moved = true; lx = e.clientX; ly = e.clientY; stage.classList.add('grabbing'); stage.setPointerCapture(e.pointerId); });
  stage.addEventListener('pointermove', e => {
    if (dragging) {
      tYaw += (e.clientX - lx) * 0.0055; tPitch = Math.max(-.55, Math.min(.5, tPitch + (e.clientY - ly) * 0.004));
      lx = e.clientX; ly = e.clientY;
    } else if (e.pointerType === 'mouse') {
      thx = (e.clientX / innerWidth - .5) * -.18; thy = (e.clientY / innerHeight - .5) * -.1;
    }
  });
  const endDrag = () => { dragging = false; stage.classList.remove('grabbing'); };
  stage.addEventListener('pointerup', endDrag); stage.addEventListener('pointercancel', endDrag);

  // click a framed photo to turn it over and read its story; click again to turn it back
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function flipAt(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    let best = null, bd = Infinity;
    for (const f of flips) {
      const h = ray.intersectObject(f.objs[0], true)[0];
      if (h && h.distance < bd && h.distance < 30) { bd = h.distance; best = f; }
    }
    return best;
  }
  let downX = 0, downY = 0, downT = 0;
  stage.addEventListener('pointerdown', e => { downX = e.clientX; downY = e.clientY; downT = performance.now(); });
  stage.addEventListener('pointerup', e => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 7 || performance.now() - downT > 600) return;   // that was a drag
    const f = flipAt(e.clientX, e.clientY); if (f) f.on = f.on ? 0 : 1;
  });
  stage.addEventListener('pointermove', e => {
    if (dragging || e.pointerType !== 'mouse') return;
    stage.style.cursor = flipAt(e.clientX, e.clientY) ? 'pointer' : '';
  });

  /* ---------- the sky (Vanta) behind the canvas ---------- */
  const SKYOPTS = {
    mouseControls: true, touchControls: true, gyroControls: false, minHeight: 200.0, minWidth: 200.0, speed: 1.5,
    skyColor: 0x8fc8f0, cloudColor: 0xc9d6ea, cloudShadowColor: 0x5d7697,
    sunColor: 0xffb35c, sunGlareColor: 0xffc89a, sunlightColor: 0xffe2b8
  };
  // Vanta's clouds are a full-screen ray-marched shader in their own WebGL context. On phones that,
  // on top of the hall, is more GPU than iOS allows, so touch devices get soft CSS clouds instead.
  const killVanta = v => { try { v.destroy(); } catch (e) {} try { v.renderer && v.renderer.forceContextLoss(); } catch (e) {} };
  const makeSky = el => {
    if (LITE) { el.classList.add('css-sky'); return null; }
    return window.VANTA ? VANTA.CLOUDS(Object.assign({ el }, SKYOPTS)) : null;
  };
  let vanta = null;
  const cloudsOn = () => { if (!vanta) vanta = makeSky(cloudsEl); };
  const cloudsOff = () => { if (vanta) { killVanta(vanta); vanta = null; } };

  /* ---------- helpers ---------- */
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  /* ---------- entry veil: clouds roll in over the last photos, then part onto the door ---------- */
  const veilEl = document.getElementById('skyVeil');
  const veilText = document.getElementById('skyVeilText');
  const memSec = document.getElementById('memories');
  let veilVanta = null;
  const rawProg = el => { const r = el.getBoundingClientRect(); return -r.top / Math.max(1, r.height - innerHeight); };
  function veilLoop() {
    requestAnimationFrame(veilLoop);
    if (!memSec || !veilEl) return;
    const m = rawProg(memSec), h = rawProg(sec);
    const up = smooth(.84, .96, m), part = smooth(.004, .045, h);
    veilEl.style.opacity = up * (1 - part);
    veilEl.style.transform = `scale(${1 + part * .35})`;
    if (veilText) veilText.style.opacity = smooth(.9, .97, m) * (1 - smooth(-.02, .03, h));
    const near = m > .74 && h < .1;
    if (near && !veilVanta) veilVanta = makeSky(veilEl);
    else if (!near && veilVanta) { killVanta(veilVanta); veilVanta = null; }
  }
  requestAnimationFrame(veilLoop);

  /* ---------- loop ---------- */
  function prog() { if (window.HV_FORCE != null) return window.HV_FORCE; const r = sec.getBoundingClientRect(); return clamp(-r.top / (r.height - innerHeight), 0, 1); }
  function resize() {
    const w = stage.clientWidth, h = stage.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camera.fov = w / h < 1 ? 78 : 62;
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  let P = window.HV_FORCE != null ? window.HV_FORCE : 0, visible = window.HV_FORCE != null;
  if (window.HV_FORCE == null) new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { rootMargin: '200px' }).observe(sec);

  /* choreography (heaven progress 0..1)
     0.00-0.04  clouds part: the closed door floating in the sky
     0.045-0.12 the entry doors swing open; step through
     0.14-0.80  walk the hall
     0.79-0.87  the far doors open onto the sky
     0.86-0.93  walk out, rise into the clouds, the hall dissolves
     0.93-1.00  burst.js: centre burst into the dance */
  const zA = ZF + 7.5, zB = ZIN - 2.5, zC = ZOUT + 6, zD = ZOUT + 3.2, zE = ZOUT - 9;
  const zStart = ZF + 92;                              // the far end of the garden path
  const EXT = .27;                                     // share of the section spent in the gardens
  const inner = P => Math.max(0, (P - EXT) / (1 - EXT));   // the hall schedule, unchanged pacing
  function frame(now) {
    requestAnimationFrame(frame);
    if (!visible) { cloudsOff(); return; }
    const vel = prog() - P;
    P += vel * 0.08;
    const cur = inner(P);                              // 0 until the door, then the hall schedule

    const z = zStart + (zA - zStart) * smooth(.015, EXT - .01, P)
            + (zB - zA) * smooth(.06, .15, cur) + (zC - zB) * smooth(.15, .8, cur)
            + (zD - zC) * smooth(.8, .87, cur) + (zE - zD) * smooth(.86, .93, cur);
    const lift = smooth(.87, .93, cur);
    const outdoors = z > ZIN;
    scene.fog.near = outdoors ? 45 : 18; scene.fog.far = outdoors ? 215 : 130;   // vast garden, close hall
    const tt = now / 1000;
    for (const b of billboards) b.rotation.y = Math.atan2(camera.position.x - b.position.x, camera.position.z - b.position.z);
    outside.visible = z > ZIN - 30; horizon.visible = z > ZIN + .5;                    // still visible looking back through the door
    if (Math.abs(vel) > 0.0004 && !dragging) {          // while moving, the gaze settles forward
      tYaw = Math.atan2(Math.sin(tYaw), Math.cos(tYaw));
      tYaw *= 0.94; tPitch *= 0.94;
    }
    yaw += (tYaw - yaw) * 0.09; pitch += (tPitch - pitch) * 0.09;
    hx += (thx - hx) * 0.05; hy += (thy - hy) * 0.05;
    const inside = z < ZIN && z > ZOUT;
    camera.position.set(Math.sin(z * .45) * .04, 1.7 + (inside ? Math.sin(z * 1.1) * .03 : 0) + lift * 3.5, z);
    camera.rotation.y = yaw + hx; camera.rotation.x = pitch + hy + lift * .14 + (outdoors ? .09 * (1 - smooth(.12, EXT, P)) : 0);  // gaze up at the mahal from afar
    cloudsEl.style.transform = `translate(${-Math.sin(yaw + hx) * 5}%, ${(pitch + hy) * 12}%)`;

    const openIn = smooth(.045, .12, cur), openOut = smooth(.79, .87, cur);
    setDoor(doors[0], openIn, .55 * (1 - openIn));
    setDoor(doors[1], openOut, .5 * smooth(.6, .79, cur) * (1 - openOut));
    canvas.style.opacity = 1 - smooth(.895, .93, cur);  // the hall dissolves, leaving only sky
    for (const f of flips) {                           // photos with a story turn over when clicked:
      f.e += (f.on - f.e) * .085; const e = f.e * f.e * (3 - 2 * f.e);   // turns only when clicked
      const a = e * (Math.PI + f.s * .45);             // ending angled toward the visitor so it reads
      const out = .02 + (FR_W / 2 + .06) * Math.abs(Math.sin(a));   // swing clear of the wall while turning
      for (const o of f.objs) { o.rotation.y = a; o.position.z = out; }
    }

    const t = now / 1000;
    for (const r of rays) { r.rotation.y = Math.atan2(camera.position.x - r.position.x, camera.position.z - r.position.z); r.material.opacity = (.1 + .06 * Math.sin(t * .6 + r.userData.ph)) * (1 - lift) * (inside ? 1 : 0); }
    const a = mg.attributes.position.array;
    for (let i = 0; i < MOTES; i++) { a[i * 3 + 1] += spd[i]; a[i * 3] += Math.sin(t + i) * .0008; if (a[i * 3 + 1] > HW) a[i * 3 + 1] = 0; }
    mg.attributes.position.needsUpdate = true;

    cloudsOn();
    darkEl.style.opacity = 0;
    hintEl.style.opacity = (moved ? .6 * (1 - smooth(.08, .14, P)) : 1 - smooth(.12, .18, P)) * smooth(.03, .06, P);
    for (const el of texts) {
      const s = +el.dataset.in, e = +el.dataset.out, f = .03;
      const o = P < s || P > e ? 0 : Math.min(1, (P - s) / f, (e - P) / f);   // caption ranges are in section progress
      el.style.opacity = o; el.style.transform = `translateY(${(1 - o) * 18}px)`;
    }
    if (canvas.style.opacity !== '0') renderer.render(scene, camera);
  }
  requestAnimationFrame(frame);

  // debug/QA: ?hv=0.4 jumps straight to that point of the walk
  const q = new URLSearchParams(location.search).get('hv');
  if (q !== null) {
    const ld = document.getElementById('loader'); if (ld) ld.style.display = 'none';
    setTimeout(() => {
      const r = sec.getBoundingClientRect();
      scrollTo(0, scrollY + r.top + (+q) * (r.height - innerHeight));
      P = +q;
    }, 50);
  }
})();
