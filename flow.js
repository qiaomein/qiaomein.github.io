// Phase-portrait flow field: particles follow ẋ = f(x, y); the system morphs per section.
(() => {
  const cv = document.getElementById('phase'), ctx = cv.getContext('2d');
  const label = document.getElementById('eqn');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const systems = {
    pendulum: { name:'damped pendulum', eq:'ẋ = y,  ẏ = −sin x − 0.25y', f:(x,y)=>[y, -Math.sin(x) - 0.25*y] },
    vdp:      { name:'van der pol',     eq:'ẋ = y,  ẏ = (1 − x²)y − x',  f:(x,y)=>[y, (1 - x*x)*y - x] },
    duffing:  { name:'duffing (double well)', eq:'ẋ = y,  ẏ = x − x³ − 0.2y', f:(x,y)=>[y, x - x*x*x - 0.2*y] },
    // Classic Lyapunov stability examples (V is the Lyapunov function, V̇ < 0 away from the origin)
    lyap1:    { name:'lyapunov · V = x² + y²', eq:'ẋ = −x³ + y,  ẏ = −x − y³   V̇ = −2(x⁴ + y⁴)', f:(x,y)=>[-x*x*x + y, -x - y*y*y] },
    lyap2:    { name:'lyapunov · V = x⁴/4 + y²/2', eq:'ẋ = y,  ẏ = −x³ − y   V̇ = −y²', f:(x,y)=>[y, -x*x*x - y] },
    // Exotic nonlinear behaviour; the home page picks one at random (data-system="random").
    // sc(kx, ky, speed, g): draw field g stretched kx×/ky× on screen, sped up by `speed`, with fast regions capped so the structure stays readable.
    canard:   { name:'canard explosion · ε = 0.1', eq:'εẋ = y − (x³/3 − x),  ẏ = 0.99 − x',
                f:sc(1.5, 3, 1, (x,y)=>[(y - (x*x*x/3 - x))/0.1, 0.99 - x]) },
    homoclinic:{ name:'homoclinic orbit', eq:'ẋ = y,  ẏ = x − x²/1.5 − 0.02y',
                f:sc(2.3, 2.3, 2.5, (x,y)=>{ x += 1.1; return [y, x - x*x/1.5 - 0.02*y]; }) },
    tb:       { name:'takens–bogdanov · λ₁ = λ₂ = 0', eq:'ẋ = y,  ẏ = x² − xy',
                f:sc(1.4, 1.4, 1, (x,y)=>[y, x*x - x*y]) },
    subhopf:  { name:'subcritical hopf · fold of cycles', eq:'ṙ = −0.2r + r³ − r⁵,  θ̇ = 1',
                f:sc(2.4, 2.4, 1.5, (x,y)=>{ const r2 = x*x + y*y, g = -0.2 + r2 - r2*r2; return [x*g - y, y*g + x]; }) },
  };
  function sc(kx, ky, speed, g) { const fn = (x, y) => { const [a, b] = g(x/kx, y/ky); let u = a*kx*speed, v = b*ky*speed; const m = Math.hypot(u, v), cap = 2.6; if (m > cap) { u *= cap/m; v *= cap/m; } return [u, v]; }; fn.k = [kx, ky]; return fn; }
  systems.homoclinic.off = [1.1, 0];   // field is drawn shifted so the loop is centered
  const exotic = ['canard', 'homoclinic', 'tb', 'subhopf'];
  const forced = new URLSearchParams(location.search).get('sys');   // e.g. /?sys=canard to preview one
  if (forced in systems) document.body.dataset.system = forced;
  else if (document.body.dataset.system === 'random') document.body.dataset.system = exotic[Math.floor(Math.random()*exotic.length)];
  const bySection = { top:'pendulum', experience:'pendulum', current:'lyap1', mechatronics:'vdp', hardware:'duffing', software:'lyap2', papers:'lyap1', skills:'pendulum' };
  const home = systems[document.body.dataset.system] || systems.pendulum;
  let from = home, to = home, blend = 1;
  let W, H, S, dpr, parts = [], mouse = { x:-1e9, y:-1e9 }, colors;

  function readColors() {
    const cs = getComputedStyle(document.documentElement);
    colors = { bg: cs.getPropertyValue('--bg').trim(), fg: cs.getPropertyValue('--fg').trim(), ac: cs.getPropertyValue('--accent').trim(), dark: matchMedia('(prefers-color-scheme: dark)').matches };
  }
  function resize() {
    dpr = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight; S = Math.min(W, H) / 6.5;   // pixels per state unit
    cv.width = W*dpr; cv.height = H*dpr; ctx.setTransform(dpr,0,0,dpr,0,0);
    const n = Math.round(Math.min(420, W*H / 3500));
    parts = Array.from({ length:n }, spawn);
    ctx.fillStyle = colors.bg; ctx.fillRect(0,0,W,H);
  }
  function spawn() {
    return { x:(Math.random()-.5)*W/S, y:(Math.random()-.5)*H/S, life:60 + Math.random()*240, hot:Math.random() < .12 };
  }
  function field(x, y) {
    const a = from.f(x,y), b = to.f(x,y), t = blend*blend*(3-2*blend);
    return [a[0] + (b[0]-a[0])*t, a[1] + (b[1]-a[1])*t];
  }
  function step() {
    if (blend < 1) blend = Math.min(1, blend + 0.012);
    ctx.globalAlpha = colors.dark ? 0.07 : 0.045; ctx.fillStyle = colors.bg; ctx.fillRect(0,0,W,H);   // fading trails
    ctx.lineWidth = 1.1; ctx.lineCap = 'round';
    const mx = (mouse.x - W/2)/S, my = -(mouse.y - H/2)/S, dt = 0.016;
    for (const p of parts) {
      let [u, v] = field(p.x, p.y);
      const dx = p.x - mx, dy = p.y - my, d2 = dx*dx + dy*dy;
      if (d2 < 1.2) { const k = (1.2 - d2) * 2.5; u += -dy*k + dx*k*0.6; v += dx*k + dy*k*0.6; }   // cursor = disturbance
      const nx = p.x + u*dt, ny = p.y + v*dt;
      const sx = W/2 + p.x*S, sy = H/2 - p.y*S, ex = W/2 + nx*S, ey = H/2 - ny*S;
      ctx.globalAlpha = p.hot ? (colors.dark ? 0.55 : 0.6) : (colors.dark ? 0.22 : 0.3);
      ctx.strokeStyle = p.hot ? colors.ac : colors.fg;
      ctx.beginPath(); ctx.moveTo(sx, sy); ctx.lineTo(ex, ey); ctx.stroke();
      p.x = nx; p.y = ny;
      if (--p.life < 0 || Math.abs(p.x)*S > W*0.6 || Math.abs(p.y)*S > H*0.6) Object.assign(p, spawn());
    }
    ctx.globalAlpha = 1;
  }
  function drawStatic() {   // reduced motion: one still portrait of streamlines
    ctx.fillStyle = colors.bg; ctx.fillRect(0,0,W,H);
    for (let i = 0; i < 260; i++) { const p = spawn(); ctx.beginPath(); ctx.moveTo(W/2+p.x*S, H/2-p.y*S);
      for (let k = 0; k < 120; k++) { const [u,v] = to.f(p.x,p.y); p.x += u*.03; p.y += v*.03; ctx.lineTo(W/2+p.x*S, H/2-p.y*S); }
      ctx.globalAlpha = .12; ctx.strokeStyle = colors.fg; ctx.stroke(); }
    ctx.globalAlpha = 1;
  }
  function setSystem(key) {
    const next = systems[key]; if (!next || next === to) return;
    from = to; to = next; blend = reduce ? 1 : 0;
    label.innerHTML = `<b>${next.name}</b>  ${next.eq}`;
    if (reduce) drawStatic();
  }
  let running = true;
  function loop() { if (running) step(); requestAnimationFrame(loop); }

  readColors(); resize();
  label.innerHTML = `<b>${to.name}</b>  ${to.eq}`;
  addEventListener('resize', () => { resize(); if (reduce) drawStatic(); });
  // Readout: cursor position in the phase plane of the system on screen.
  const xy = document.createElement('div'); xy.id = 'xy'; xy.className = 'mono'; xy.setAttribute('aria-hidden', 'true');
  document.body.appendChild(xy);
  const fmt = v => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(2);
  addEventListener('pointermove', e => {
    mouse.x = e.clientX; mouse.y = e.clientY;
    if (e.pointerType === 'touch') return;
    const [kx, ky] = to.f.k || [1, 1], off = to.off || [0, 0];
    xy.textContent = `x ${fmt((mouse.x - W/2)/S/kx + off[0])}  y ${fmt(-(mouse.y - H/2)/S/ky + off[1])}`;
    xy.classList.add('on');
  });
  document.documentElement.addEventListener('mouseleave', () => xy.classList.remove('on'));
  addEventListener('pointerleave', () => { mouse.x = mouse.y = -1e9; });
  document.addEventListener('visibilitychange', () => { running = !document.hidden; });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { readColors(); resize(); });
  // Morph the system as each section scrolls into the middle of the viewport.
  const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting && setSystem(document.body.dataset.system || bySection[e.target.id] || 'pendulum')),
    { rootMargin:'-45% 0px -45% 0px' });
  document.querySelectorAll('header, section[id]').forEach(el => { if (el.tagName === 'HEADER') el.id ||= 'top'; io.observe(el); });
  if (reduce) drawStatic(); else loop();
})();
