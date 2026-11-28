/* Centre-burst transition: sky -> dance.
   A light orb gathers in the middle of the screen and flares; a ragged, sparkling
   front races outward; inside it the dance stage appears first as glowing line-art,
   then fills with full colour from the centre out. At the end it is exactly the
   dance's first frame, so the hand-off to the pinned dance stage underneath is invisible. */
(() => {
  const sec = document.getElementById('heaven');
  const canvas = document.getElementById('burst');
  const stage = sec.querySelector('.hv-stage');
  const FRAME = window.DANCE_FIRST || (window.innerWidth * Math.min(window.devicePixelRatio || 1, 2) > 1400 ? 'video/frames_hd' : 'video/frames') + '/f_0001.webp';
  const START = 0.949;                                  // = 0.27 + 0.73 * 0.93 (gardens, then the hall)                                   // heaven progress where the burst begins

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  const uni = {
    uT: { value: 0 }, uTime: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uTexRes: { value: new THREE.Vector2(1920, 1080) },
    uTex: { value: null }
  };
  uni.uTex.value = new THREE.TextureLoader().load(/^https?:/.test(FRAME) ? FRAME : ASSET(FRAME), t => uni.uTexRes.value.set(t.image.width, t.image.height));
  uni.uTex.value.minFilter = THREE.LinearFilter;

  const mat = new THREE.ShaderMaterial({
    uniforms: uni, blending: THREE.NoBlending, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`,
    fragmentShader: `
      precision highp float;
      varying vec2 vUv;
      uniform float uT, uTime;
      uniform vec2 uRes, uTexRes;
      uniform sampler2D uTex;

      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a*noise(p); p *= 2.; a *= .5; } return v; }

      // same "cover" fit the dance canvas uses
      vec2 cover(vec2 uv){ float sr = uRes.x/uRes.y, ir = uTexRes.x/uTexRes.y;
        vec2 s = sr > ir ? vec2(1., ir/sr) : vec2(sr/ir, 1.); return (uv - .5) * s + .5; }
      vec3 tex(vec2 uv){ return texture2D(uTex, cover(uv)).rgb; }
      float luma(vec3 c){ return dot(c, vec3(.299, .587, .114)); }

      // the dance stage's CSS vignette + top/bottom shading, so the hand-off matches exactly
      vec3 vignette(vec2 uv, vec3 c){
        vec2 q = (uv - vec2(.5, .55)) / vec2(.5, .55);
        float v = smoothstep(.45, 1., length(q) / 1.4142) * .75;
        c = mix(c, vec3(.02, .012, .008), v);
        // linear-gradient(to bottom, rgba(11,8,6,.55), transparent 18%, transparent 78%, rgba(11,8,6,.9))
        c = mix(c, vec3(.043, .031, .024), clamp((uv.y - .82) / .18, 0., 1.) * .55);
        c = mix(c, vec3(.043, .031, .024), clamp((.22 - uv.y) / .22, 0., 1.) * .9);
        return c;
      }

      float stars(vec2 p, float dens, float t){
        vec2 g = floor(p*dens); vec2 f = fract(p*dens) - .5;
        float h = hash(g); if (h < .8) return 0.;
        f -= (vec2(hash(g+3.1), hash(g+7.7)) - .5) * .6;
        float tw = .55 + .45*sin(t*6. + h*40.);
        float core = smoothstep(.13, 0., length(f));
        float crs = smoothstep(.025, 0., abs(f.x)) * smoothstep(.45, 0., abs(f.y))
                  + smoothstep(.025, 0., abs(f.y)) * smoothstep(.45, 0., abs(f.x));
        return (core + crs*.7) * tw * (h - .8) * 5.;
      }

      void main(){
        vec2 uv = vUv;
        vec2 asp = vec2(uRes.x/uRes.y, 1.);
        vec2 p = (uv - .5) * asp;
        float d = length(p), ang = atan(p.y, p.x), t = uT;

        // 1. an orb of light gathers in the middle, pulses, then flares
        float orbIn = smoothstep(0., .16, t), orbOut = 1. - smoothstep(.26, .44, t);
        float orbR = .012 + .07*orbIn + .012*sin(uTime*9.)*orbIn*orbOut;
        float orb = (exp(-d / orbR) * 1.4 + exp(-d / (orbR*4.)) * .45) * orbIn * orbOut;

        // 2. a ragged, sparkling front races outward from the centre
        float R = mix(0., length(asp*.5) + .3, smoothstep(.17, .86, t));
        float front = R - fbm(vec2(ang*2., uTime*.5) + d*1.5) * .14 * smoothstep(0., .35, R);   // calm while small
        float inside = smoothstep(front + .015, front - .03, d);

        // 3. inside: the dance stage as glowing line-art, then colour floods in from the centre
        vec2 px = 1.6 / uRes;                               // a touch wider: cleaner lines
        float gx = luma(tex(uv + vec2(px.x, 0.))) - luma(tex(uv - vec2(px.x, 0.)));
        float gy = luma(tex(uv + vec2(0., px.y))) - luma(tex(uv - vec2(0., px.y)));
        float edge = smoothstep(.045, .2, length(vec2(gx, gy)));   // ignore compression noise
        vec3 col = vignette(uv, tex(uv));
        vec3 sketch = vec3(.035, .03, .045) + vec3(1., .96, .9) * edge * 1.5 + col * .15;
        float fill = clamp(smoothstep(.45, .97, t) * 2.2 - d * 1.1, 0., 1.);
        vec3 inCol = mix(sketch, col, fill);

        // 4. glitter: a bright band on the front, and sparkles drifting in the line-art
        float live = step(.17, t) * (1. - smoothstep(.86, 1., t));
        float band = exp(-abs(d - front) * 20.) * 1.3 * live;
        float sp = stars(p + vec2(uTime*.012, 0.), 36., uTime) * (band*2.6 + inside*(1.-fill)*.8*live)
                 + stars(p*1.7 + 3., 62., uTime*1.3) * band * 2.;
        vec3 glow = vec3(1., .96, .88) * (band*.9 + orb + sp);

        float a = clamp(inside + band*.85 + orb + sp, 0., 1.);
        vec3 c = inCol*inside + glow;
        gl_FragColor = vec4(min(c, vec3(a)), a);           // premultiplied
      }`
  });
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat));

  function resize() {
    renderer.setSize(innerWidth, innerHeight, false);
    uni.uRes.value.set(innerWidth, innerHeight);
  }
  addEventListener('resize', resize); resize();

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let cur = window.HV_FORCE != null ? window.HV_FORCE : 0;
  function loop(now) {
    requestAnimationFrame(loop);
    const r = sec.getBoundingClientRect();
    const span = r.height - innerHeight;
    const raw = window.HV_FORCE != null ? window.HV_FORCE : -r.top / span;   // >1 once the section scrolls away
    cur += (raw - cur) * 0.1;
    let t = clamp((cur - START) / (1 - START), 0, 1);
    if (t > .995) t = 1;

    // after the burst completes, the overlay holds the dance's first frame while the
    // heaven section scrolls off; the dance stage is pinned underneath, identical, so we
    // simply fade the overlay out over the first ~35% of a screen
    const past = clamp((cur - 1) * span / innerHeight, 0, 1);
    const fadeOut = clamp(past / .35, 0, 1);
    const on = t > 0 && fadeOut < 1;
    canvas.style.display = on ? 'block' : 'none';
    canvas.style.opacity = 1 - fadeOut;
    // once fully covered, hide the heaven stage so nothing of it can peek out
    stage.style.visibility = t >= 1 ? 'hidden' : 'visible';
    sec.style.background = t >= 1 ? 'transparent' : '';
    if (!on) return;
    uni.uT.value = t; uni.uTime.value = now / 1000;
    renderer.render(scene, cam);
  }
  requestAnimationFrame(loop);
})();
