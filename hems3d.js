// HEMS digital-twin replay: a small 3D canvas renderer driven by MATLAB simulation output.
// Each yoke sits at its simulated air gap below the steel rails (exaggerated EX×); the
// pod frame spans the four yokes, and yokes glow with coil current.
(() => {
  const EX = 8, FL = 1.2192, FW = 0.711, YH = 0.0762;
  const CORNERS = [[FL/2, -FW/2], [FL/2, FW/2], [-FL/2, FW/2], [-FL/2, -FW/2]];
  const SIM_SECONDS = 2, PLAY_SECONDS = 6, HOLD_SECONDS = 1.6;
  let dataPromise;
  const load = src => (dataPromise ||= fetch(src).then(r => r.json()));

  function boxVerts(x0, x1, y0, y1, zTop, zBot) {   // zTop/zBot: arrays of 4 per (x,y) corner or scalars
    const zt = Array.isArray(zTop) ? zTop : [zTop, zTop, zTop, zTop];
    const zb = Array.isArray(zBot) ? zBot : [zBot, zBot, zBot, zBot];
    const xy = [[x1, y0], [x1, y1], [x0, y1], [x0, y0]];
    return [...xy.map((p, i) => [p[0], p[1], zt[i]]), ...xy.map((p, i) => [p[0], p[1], zb[i]])];
  }
  const FACES = [[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]];

  function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
  function hex(c) { let h = (c || '').trim().replace('#', ''); if (/^[0-9a-f]{3}$/i.test(h)) h = h.split('').map(x => x + x).join(''); const n = /^[0-9a-f]{6}$/i.test(h) ? parseInt(h, 16) : 0x888888; return [n >> 16, (n >> 8) & 255, n & 255]; }

  function start(cv) {
    const ctx = cv.getContext('2d');
    const css = () => { const s = getComputedStyle(document.documentElement);
      return { bg: hex(s.getPropertyValue('--card') || '#ffffff'), fg: hex(s.getPropertyValue('--fg')), ac: hex(s.getPropertyValue('--accent')), mu: s.getPropertyValue('--muted').trim() }; };
    let C = css(), D, t0 = performance.now(), visible = true;
    matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { C = css(); });
    new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe(cv);
    const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const hud = cv.dataset.hud !== 'off';

    load(cv.dataset.sim).then(d => { D = d; requestAnimationFrame(frame); });

    function sample(simT) {        // linear interpolation into the (non-uniform) sample times
      const t = D.t; let k = 0; while (k < t.length - 2 && t[k + 1] < simT) k++;
      const a = Math.min(1, Math.max(0, (simT - t[k]) / (t[k + 1] - t[k] || 1)));
      const lerp = (A, B) => A.map((v, i) => v + (B[i] - v) * a);
      return { t: simT, gaps: lerp(D.gaps[k], D.gaps[k + 1]), cur: lerp(D.cur[k], D.cur[k + 1]) };
    }

    function frame(now) {
      requestAnimationFrame(frame);
      if (!visible) return;
      const dpr = Math.min(devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight;
      if (cv.width !== W * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cycle = PLAY_SECONDS + HOLD_SECONDS, el = reduce ? cycle : ((now - t0) / 1000) % cycle;
      const s = sample(Math.min(SIM_SECONDS, el / PLAY_SECONDS * SIM_SECONDS) * (D.t.at(-1) / SIM_SECONDS));

      // camera: slow orbit, looking slightly up at the pod hanging under the rails
      const yaw = -0.7 + Math.sin(now / 9000) * 0.3, pitch = 0.28, dist = 2.4;
      const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
      const zC = -0.1;
      const f = Math.min(W * 0.5, H) * 2.25;
      const proj = ([x, y, z]) => {
        const xr = x * cy - y * sy, yr = x * sy + y * cy, zr = z - zC;
        const yc = yr * cp + zr * sp, zc = -yr * sp + zr * cp;   // camera space (yc = depth axis)
        const depth = dist + yc;
        return [W / 2 + xr * f / depth, H * 0.5 - zc * f / depth, depth];
      };

      const quads = [];
      const L = [0.35, -0.55, 0.75]; const ln = Math.hypot(...L);
      const add = (verts, color, alpha = 1) => {
        for (const F of FACES) {
          const P = F.map(i => verts[i]);
          const u = P[1].map((v, i) => v - P[0][i]), w = P[3].map((v, i) => v - P[0][i]);
          const n = [u[1]*w[2]-u[2]*w[1], u[2]*w[0]-u[0]*w[2], u[0]*w[1]-u[1]*w[0]];
          const nn = Math.hypot(...n) || 1;
          const lam = Math.max(0, -(n[0]*L[0] + n[1]*L[1] + n[2]*L[2]) / (nn * ln));
          const S = P.map(proj);
          quads.push({ S, depth: S.reduce((a, p) => a + p[2], 0) / 4, color: color.map(c => Math.round(c * (0.55 + 0.45 * lam))), alpha });
        }
      };

      // steel rails (track underside at z = 0)
      const steel = mix(C.fg, [150, 160, 178], 0.6);
      for (const sgn of [-1, 1]) add(boxVerts(-1.0, 1.0, sgn * FW / 2 - 0.055, sgn * FW / 2 + 0.055, 0.04, 0), steel);

      // yokes at their simulated gaps
      const zTops = s.gaps.map(g => -g * 1e-3 * EX);
      CORNERS.forEach(([x, y], q) => {
        const heat = Math.min(1, Math.abs(s.cur[q]) / 6);
        const c = mix(mix(C.fg, C.ac, 0.45), C.ac, heat);
        add(boxVerts(x - 0.09, x + 0.09, y - 0.05, y + 0.05, zTops[q], zTops[q] - YH), c);
      });
      // frame slab spanning the four yoke bottoms (corner order matches CORNERS)
      const zb = zTops.map(z => z - YH);
      add(boxVerts(-FL/2 - 0.02, FL/2 + 0.02, -FW/2 - 0.02, FW/2 + 0.02, zb.map(z => z + 0.0), zb.map(z => z - 0.035)), mix(C.fg, C.bg, 0.15));

      quads.sort((a, b) => b.depth - a.depth);
      ctx.fillStyle = `rgb(${C.bg})`; ctx.fillRect(0, 0, W, H);
      ctx.lineJoin = 'round';
      for (const qd of quads) {
        ctx.beginPath(); qd.S.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
        ctx.fillStyle = `rgba(${qd.color},${qd.alpha})`; ctx.fill();
        ctx.strokeStyle = `rgba(${qd.color.map(c => c * 0.7)},0.9)`; ctx.lineWidth = 0.6; ctx.stroke();
      }
      // air-gap indicators
      ctx.strokeStyle = `rgba(${C.ac},0.9)`; ctx.lineWidth = 2; ctx.setLineDash([4, 3]);
      CORNERS.forEach(([x, y], q) => { const a = proj([x, y, zTops[q]]), b = proj([x, y, 0]); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); });
      ctx.setLineDash([]);

      if (hud) {
        const mean = s.gaps.reduce((a, b) => a + b, 0) / 4;
        ctx.font = `${Math.max(10, Math.round(W / 60))}px "JetBrains Mono", monospace`;
        ctx.fillStyle = C.mu; ctx.textBaseline = 'top';
        ctx.fillText(`t = ${s.t.toFixed(2)} s   mean gap ${mean.toFixed(2)} mm   ref ${D.ref.toFixed(2)} mm`, 14, 12);
        ctx.fillStyle = `rgb(${C.ac})`; ctx.textBaseline = 'bottom';
        ctx.fillText(`HEMS digital twin · MATLAB sim replay · gaps ×${EX}`, 14, H - 10);
      }
    }
  }
  const init = () => document.querySelectorAll('canvas.sim3d').forEach(cv => { if (!cv.dataset.started) { cv.dataset.started = 1; start(cv); } });
  if (document.readyState !== 'loading') init(); else document.addEventListener('DOMContentLoaded', init);
  window.initSim3d = init;
})();
