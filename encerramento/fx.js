/* HYAKKIZIN1 · Encerramento — efeitos em canvas.
   Três canvases:
     #cv-back   fitas de energia atrás do Zed (ouro à esquerda, azul deslizando na lâmina da direita, violeta no centro)
     #cv-flare  lampejos alongados nos olhos/ombros/peito — preso ao Zed, acompanha o movimento dele
     #cv-title  impacto do título (fitas que saem das letras), arcos de energia suaves e brasas douradas
   Tudo é contínuo e suave: fitas afuniladas com as pontas desvanecendo (sem pontinhos, sem anéis,
   sem raios serrilhados, sem linhas duras). Qualquer falha é silenciosa. Intensidades em config.js > efeitos. */
(function () {
  'use strict';
  function rgb(h, d) { try { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return d; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } catch (e) { return d; } }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
  var WHITE = [255, 255, 255];

  /* fita afunilada: pts[0] = cabeça, pts[n] = cauda. Preenchida como um único polígono (sem contas). */
  var TLx = new Float64Array(64), TLy = new Float64Array(64), TRx = new Float64Array(64), TRy = new Float64Array(64), SX = [], SY = [];
  function tpoly(ctx, px, py, n, W, scale) {
    var j, t, wd, j0, j1, tx, ty, tl, ox, oy;
    for (j = 0; j <= n; j++) {
      t = j / n; wd = W * scale * Math.pow(Math.sin(Math.PI * clamp(1 - t * 0.98, 0.001, 0.999)), 0.8) * (0.35 + 0.65 * (1 - t));
      j0 = j > 0 ? j - 1 : 0; j1 = j < n ? j + 1 : n; tx = px[j1] - px[j0]; ty = py[j1] - py[j0]; tl = Math.sqrt(tx * tx + ty * ty) || 1; ox = -ty / tl; oy = tx / tl;
      TLx[j] = px[j] + ox * wd; TLy[j] = py[j] + oy * wd; TRx[j] = px[j] - ox * wd; TRy[j] = py[j] - oy * wd;
    }
    ctx.beginPath(); ctx.moveTo(TLx[0], TLy[0]);
    for (j = 1; j <= n; j++) ctx.lineTo(TLx[j], TLy[j]);
    for (j = n; j >= 0; j--) ctx.lineTo(TRx[j], TRy[j]);
    ctx.closePath();
  }
  function taper(ctx, px, py, W, c, core, al, glowMul) {
    var n = px.length - 1; if (n < 1 || n > 63) return;
    var gr = ctx.createLinearGradient(px[n], py[n], px[0], py[0]);
    gr.addColorStop(0, rgba(c, 0)); gr.addColorStop(0.55, rgba(c, al * 0.2)); gr.addColorStop(0.92, rgba(c, al * 0.32)); gr.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = gr; tpoly(ctx, px, py, n, W, 3.4 * (glowMul || 1)); ctx.fill();
    var g2 = ctx.createLinearGradient(px[n], py[n], px[0], py[0]);
    g2.addColorStop(0, rgba(core, 0)); g2.addColorStop(0.5, rgba(c, al * 0.55)); g2.addColorStop(0.9, rgba(core, al * 0.95)); g2.addColorStop(1, rgba(core, 0));
    ctx.fillStyle = g2; tpoly(ctx, px, py, n, W, 1); ctx.fill();
  }

  function init(o) {
    var cfg = o.cfg, E = cfg.efeitos || {}, T = (E.titulo || {}), C = cfg.cores || {};
    var GOLD = rgb(C.ouro, [255, 180, 58]), GOLDL = rgb(C.ouroClaro, [255, 231, 174]), EN = rgb(C.energia, [111, 123, 255]), ENL = rgb(C.energiaClara, [169, 184, 255]), VIO = rgb(C.violeta, [154, 99, 255]);
    var kRib = Math.max(0, +(E.fitas == null ? 1 : E.fitas)), kFl = Math.max(0, +(E.lampejos == null ? 1 : E.lampejos)), vel = Math.max(0.05, +(E.velocidade == null ? 1 : E.velocidade));
    var kArc = Math.max(0, +(T.arcos == null ? 1 : T.arcos)), kEmb = Math.max(0, +(T.brasas == null ? 1 : T.brasas)), kImp = Math.max(0, +(T.impacto == null ? 1 : T.impacto)), pulseEvery = +(T.pulsoIntervalo == null ? 12 : T.pulsoIntervalo);
    var intro = !!o.intro, t0 = performance.now(), last = t0, geo = o.title || null, running = true;
    var cvB = document.getElementById('cv-back'), cvF = document.getElementById('cv-flare'), cvT = document.getElementById('cv-title');
    var xB = cvB && cvB.getContext('2d'), xF = cvF && cvF.getContext('2d'), xT = cvT && cvT.getContext('2d'), K = { b: 1, f: 1, t: 1 };
    var FZ = { x: 440, y: 0, w: 1080, h: 1000 };                       // caixa do Zed na arte (px 1920x1080)
    function size() {
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 1, dp = Math.min(window.devicePixelRatio || 1, 2), k = Math.min(rem * dp, 1.5);
      if (cvB) { cvB.width = Math.max(2, Math.round(1920 * k)); cvB.height = Math.max(2, Math.round(1080 * k)); K.b = cvB.width / 1920; }
      if (cvF) { cvF.width = Math.max(2, Math.round(FZ.w * k)); cvF.height = Math.max(2, Math.round(FZ.h * k)); K.f = cvF.width / FZ.w; }
      if (cvT) { cvT.width = Math.max(2, Math.round(1920 * Math.min(rem * dp, 2))); cvT.height = Math.max(2, Math.round(1080 * Math.min(rem * dp, 2))); K.t = cvT.width / 1920; }
    }
    size();

    /* ---------- fitas de energia (atrás do Zed) ---------- */
    var kPart = Math.max(0, +(E.particulas == null ? 1 : E.particulas));
    var rib = [], N = Math.round(14 * kRib), dust = [], ND = Math.round(16 * kPart);
    /* poeira de luz: fiapos curtos e finos que sobem bem devagar (dourado, azul e violeta), só brilho sutil */
    function spawnDust(pre) {
      var r = Math.random(), c = r < 0.5 ? GOLD : (r < 0.8 ? ENL : VIO), th = rnd(-102, -78) * Math.PI / 180, L = rnd(9, 16);
      return { x: rnd(40, 1880), y: rnd(300, 1060), dx: Math.cos(th), dy: Math.sin(th), v: rnd(7, 17), A: rnd(4, 10), f: rnd(0.02, 0.04), ph: rnd(0, 6.28), L: L, age: pre ? rnd(0, L * 0.9) : 0, len: rnd(34, 80), W: rnd(0.8, 1.5), a: rnd(0.35, 0.7), c: c, core: c === GOLD ? GOLDL : WHITE };
    }
    function drawDust(r) {
      var u = r.age / r.L, env = Math.pow(Math.sin(Math.PI * u), 1.4); if (env <= 0.01) return;
      var n = 10, px = (SX.length = 0, SX), py = (SY.length = 0, SY), nx = -r.dy, ny = r.dx, head = r.v * r.age, i, s;
      for (i = 0; i <= n; i++) { s = head - (i / n) * r.len; var lat = r.A * Math.sin(r.f * s + r.ph); px.push(r.x + r.dx * s + nx * lat); py.push(r.y + r.dy * s + ny * lat); }
      taper(xB, px, py, r.W, r.c, r.core, r.a * env * 0.8, 0.8);
    }
    function spawn(pre) {
      var r = Math.random(), type, x, y, th, v, len = rnd(150, 380), L = rnd(8, 15);
      if (r < 0.34) { type = 'gold'; x = rnd(-60, 760); y = rnd(480, 1100); th = rnd(-114, -66); v = rnd(22, 55); }
      else if (r < 0.56) { type = 'blade'; var u = Math.random(); x = 1180 + u * 700; y = 1060 - u * 560 + rnd(-40, 40); th = rnd(-50, -38); v = rnd(60, 120); len = rnd(220, 460); L = rnd(5, 9); }
      else if (r < 0.78) { type = 'vio'; x = rnd(560, 1360); y = rnd(640, 1100); th = rnd(-105, -75); v = rnd(20, 46); }
      else { type = 'leak'; x = rnd(700, 1250); y = rnd(300, 620); th = rnd(-150, -30); v = rnd(26, 60); len = rnd(110, 260); L = rnd(5, 9); }
      th = th * Math.PI / 180;
      return { type: type, x: x, y: y, dx: Math.cos(th), dy: Math.sin(th), v: v, A: rnd(12, 40), f: rnd(0.006, 0.014), ph: rnd(0, 6.28), L: L, age: pre ? rnd(0, L * 0.9) : 0, len: len, W: rnd(1.7, 3.8), a: rnd(0.55, 1) * (type === 'leak' ? 0.8 : 1) };
    }
    for (var i = 0; i < N; i++) rib.push(spawn(true));
    for (i = 0; i < ND; i++) dust.push(spawnDust(true));
    function drawRibbon(r) {
      var u = r.age / r.L, env = Math.pow(Math.sin(Math.PI * u), 1.25); if (env <= 0.01) return;
      var n = 22, px = (SX.length = 0, SX), py = (SY.length = 0, SY), nx = -r.dy, ny = r.dx, head = r.v * r.age, i, s;
      var c = r.type === 'gold' ? GOLD : (r.type === 'blade' ? ENL : (r.type === 'vio' ? VIO : GOLD)), core = (r.type === 'gold' || r.type === 'leak') ? GOLDL : WHITE;
      for (i = 0; i <= n; i++) {
        s = head - (i / n) * r.len;
        var lat = r.A * Math.sin(r.f * s + r.ph) + r.A * 0.35 * Math.sin(r.f * 2.3 * s + r.ph * 1.7);
        px.push(r.x + r.dx * s + nx * lat); py.push(r.y + r.dy * s + ny * lat);
      }
      taper(xB, px, py, r.W, c, core, r.a * env);
    }

    /* ---------- lampejos alongados (olhos, ombros, peito) — coordenadas da arte ---------- */
    var FL = [
      { x: 920, y: 230, len: 120, h: 2.2, g: 40, c: ENL, w: 0.55, ph: 0.0, ar: 1 },
      { x: 987, y: 230, len: 120, h: 2.2, g: 40, c: ENL, w: 0.5, ph: 1.7, ar: 1 },
      { x: 802, y: 381, len: 210, h: 2.6, g: 64, c: ENL, w: 0.42, ph: 0.9, ar: 1 },
      { x: 1127, y: 388, len: 210, h: 2.6, g: 64, c: ENL, w: 0.38, ph: 2.6, ar: 1 },
      { x: 979, y: 494, len: 380, h: 3.2, g: 90, c: ENL, w: 0.33, ph: 0.4, ar: 1 },
      { x: 960, y: 507, len: 980, h: 1.6, g: 40, c: GOLDL, w: 0.21, ph: 3.2, ar: 0.5 }
    ];
    function drawFlare(x, f, tt) {
      var p = 0.5 + 0.5 * Math.sin(tt * f.w * 2 * Math.PI + f.ph), tw = Math.max(0, Math.sin(tt * 0.47 + f.ph * 3.1)); tw = Math.pow(tw, 14);
      var a = (0.16 + 0.55 * p + 0.5 * tw) * kFl * f.ar; if (a <= 0.01) return;
      var hl = f.len * (0.82 + 0.28 * p + 0.35 * tw) / 2;
      x.save(); x.translate(f.x - FZ.x, f.y - FZ.y);
      x.save(); x.scale(1, f.g / f.len * 1.1);
      var rg = x.createRadialGradient(0, 0, 0, 0, 0, hl);
      rg.addColorStop(0, rgba(f.c, a * 0.34)); rg.addColorStop(0.45, rgba(f.c, a * 0.1)); rg.addColorStop(1, rgba(f.c, 0));
      x.fillStyle = rg; x.fillRect(-hl, -hl, hl * 2, hl * 2); x.restore();
      var lg = x.createLinearGradient(-hl, 0, hl, 0);
      lg.addColorStop(0, rgba(f.c, 0)); lg.addColorStop(0.5, rgba(WHITE, Math.min(1, a))); lg.addColorStop(1, rgba(f.c, 0));
      x.fillStyle = lg; x.fillRect(-hl, -f.h / 2, hl * 2, f.h);
      x.restore();
    }

    /* ---------- título: impacto, arcos e brasas ---------- */
    var burst = [], arcs = [], embers = [], nextArc = 3.2, embAcc = 0, nextPulse = pulseEvery > 0 ? 4 + pulseEvery : 1e9;
    function slam(strength) {
      if (!geo || !kImp) return;
      var n = Math.round(16 * strength * kImp), cy = geo.y + geo.fs / 2;
      for (var i = 0; i < n; i++) {
        var side = i % 2 ? 1 : -1, ang = (rnd(-24, 12)) * Math.PI / 180, sx = geo.x + geo.w / 2 + side * rnd(0, geo.w * 0.42);
        var colr = Math.random() < 0.55 ? GOLD : (Math.random() < 0.5 ? ENL : VIO);
        burst.push({ x: sx, y: cy + rnd(-geo.capH * 0.35, geo.capH * 0.35), dx: side * Math.cos(ang), dy: Math.sin(ang), smax: rnd(220, 640) * (0.6 + 0.6 * strength), L: rnd(0.9, 1.6), age: -rnd(0, 0.12), len: rnd(180, 460), W: rnd(1.6, 3.6), c: colr, core: colr === GOLD ? GOLDL : WHITE, A: rnd(6, 22), f: rnd(0.008, 0.016), ph: rnd(0, 6.28), a: rnd(0.6, 1) });
      }
      for (var j = 0; j < Math.round(10 * strength * kImp); j++) embers.push(newEmber(true));
    }
    function newEmber(up) {
      var x = geo.x + rnd(0, geo.w), y = geo.capTop + rnd(-6, geo.capH * 0.5);
      return { x: x, y: y, dx: rnd(-0.35, 0.35), dy: -1, v: rnd(26, 70), L: rnd(1.8, 3.6), age: 0, len: rnd(36, 110), W: rnd(1.1, 2.4), A: rnd(4, 12), f: rnd(0.02, 0.05), ph: rnd(0, 6.28), a: rnd(0.55, 1) * (up ? 1 : 0.8) };
    }
    function newArc() {
      var top = Math.random() < 0.6, x = geo.x + rnd(0.04, 0.8) * geo.w, y = top ? geo.capTop - 4 : geo.capTop + geo.capH + 8, len = rnd(90, 260) * (Math.random() < 0.5 ? 1 : -1);
      var amp = rnd(16, 44) * (top ? -1 : 1) * (Math.random() < 0.5 ? 1 : -1);
      return { x0: x, y0: y, x1: x + len, y1: y + rnd(-14, 14), amp: amp, L: rnd(0.45, 0.85), age: 0, W: rnd(1.4, 2.6), c: Math.random() < 0.7 ? ENL : VIO };
    }
    function drawArc(a) {
      var u = a.age / a.L, env = Math.pow(Math.sin(Math.PI * clamp(u, 0, 1)), 1.4), n = 26, px = (SX.length = 0, SX), py = (SY.length = 0, SY), i;
      var head = clamp(u * 1.5, 0, 1), tail = clamp(u * 1.5 - 0.55, 0, 1);
      var mx = (a.x0 + a.x1) / 2, my = (a.y0 + a.y1) / 2 + a.amp;
      for (i = 0; i <= n; i++) {
        var t = head + (tail - head) * (i / n), it = 1 - t;
        px.push(it * it * a.x0 + 2 * it * t * mx + t * t * a.x1); py.push(it * it * a.y0 + 2 * it * t * my + t * t * a.y1);
      }
      if (Math.abs(head - tail) < 0.02) return;
      taper(xT, px, py, a.W, a.c, WHITE, env * 0.95 * kArc, 1.1);
    }
    function drawLinear(x, r, ease) {
      var u = clamp(r.age / r.L, 0, 1); if (r.age < 0) return;
      var env = Math.pow(Math.sin(Math.PI * u), ease ? 0.7 : 1.25); if (env <= 0.01) return;
      var n = 20, px = (SX.length = 0, SX), py = (SY.length = 0, SY), nx = -r.dy, ny = r.dx, i, headS = ease ? r.smax * (1 - Math.pow(1 - u, 3)) : r.v * r.age, lenNow = ease ? r.len * Math.min(1, u * 3) : r.len;
      for (i = 0; i <= n; i++) {
        var s = headS - (i / n) * lenNow, lat = r.A * Math.sin(r.f * s + r.ph);
        px.push(r.x + r.dx * s + nx * lat); py.push(r.y + r.dy * s + ny * lat);
      }
      taper(x, px, py, r.W, r.c || GOLD, r.core || GOLDL, (r.a || 1) * env * (ease ? 0.95 : 0.9) * (ease ? 1 : kEmb));
    }

    var fxCap = Math.max(10, Math.min(120, +E.fps || 30)), fxBudget = 1000 / fxCap;   // limite de quadros dos efeitos de fx.js (efeitos.fps): movimento calculado por tempo, então não muda o visual
    var gOn = E.fpsAuto !== false && fxCap > 30, gPrev = 0, gSum = 0, gN = 0, gT0 = performance.now();
    function gov(now) {   // mede o ritmo real do navegador; se não chega perto de 60, volta ao limite leve de 30 (como era antes) em vez de engasgar
      if (!gOn) return;
      var g = now - gPrev; gPrev = now;
      if (g <= 0 || g > 250 || document.hidden || now - gT0 < 4000) { gSum = 0; gN = 0; return; }
      gSum += g; if (++gN >= 180) { if (gSum / gN > 24) { fxCap = 30; fxBudget = 1000 / 30; gOn = false; } gSum = 0; gN = 0; }
    }
    function frame(now) {
      if (!running) return;
      gov(now);
      if (document.hidden || now - last < fxBudget - 2) { if (document.hidden) last = now; requestAnimationFrame(frame); return; }
      var dt = Math.min(0.08, (now - last) / 1000) * vel; last = now;
      try {
        var tt = ((now - t0) / 1000) * vel, fadeIn = intro ? clamp((tt - 1.2) / 2.2, 0, 1) : clamp(tt / 0.6, 0, 1), i;
        if (xB) {
          xB.setTransform(1, 0, 0, 1, 0, 0); xB.clearRect(0, 0, cvB.width, cvB.height); xB.setTransform(K.b, 0, 0, K.b, 0, 0); xB.globalCompositeOperation = 'lighter'; xB.globalAlpha = fadeIn;
          for (i = 0; i < rib.length; i++) { var r = rib[i]; r.age += dt; if (r.age >= r.L) { rib[i] = spawn(false); continue; } drawRibbon(r); }
          for (i = 0; i < dust.length; i++) { var q = dust[i]; q.age += dt; if (q.age >= q.L) { dust[i] = spawnDust(false); continue; } drawDust(q); }
          xB.globalAlpha = 1; xB.globalCompositeOperation = 'source-over';
        }
        if (xF && kFl) {
          xF.setTransform(1, 0, 0, 1, 0, 0); xF.clearRect(0, 0, cvF.width, cvF.height); xF.setTransform(K.f, 0, 0, K.f, 0, 0); xF.globalCompositeOperation = 'lighter'; xF.globalAlpha = fadeIn;
          for (i = 0; i < FL.length; i++) drawFlare(xF, FL[i], tt);
          xF.globalAlpha = 1; xF.globalCompositeOperation = 'source-over';
        }
        if (xT && geo) {
          xT.setTransform(1, 0, 0, 1, 0, 0); xT.clearRect(0, 0, cvT.width, cvT.height); xT.setTransform(K.t, 0, 0, K.t, 0, 0); xT.globalCompositeOperation = 'lighter';
          var live = !intro || tt > 2.2;
          if (live) {
            nextArc -= dt; if (nextArc <= 0 && kArc) { arcs.push(newArc()); if (Math.random() < 0.35) arcs.push(newArc()); nextArc = rnd(1.1, 3.0) / Math.max(0.3, kArc); }
            embAcc += dt * 5.5 * kEmb; while (embAcc > 1) { embAcc -= 1; if (embers.length < 40 && kEmb) embers.push(newEmber(false)); }
            if (tt > nextPulse) { slam(0.45); nextPulse = tt + pulseEvery; }
          }
          for (i = burst.length - 1; i >= 0; i--) { var b = burst[i]; b.age += dt; if (b.age >= b.L) { burst.splice(i, 1); continue; } drawLinear(xT, b, true); }
          for (i = arcs.length - 1; i >= 0; i--) { var a = arcs[i]; a.age += dt; if (a.age >= a.L) { arcs.splice(i, 1); continue; } drawArc(a); }
          for (i = embers.length - 1; i >= 0; i--) { var e = embers[i]; e.age += dt; if (e.age >= e.L) { embers.splice(i, 1); continue; } drawLinear(xT, e, false); }
          xT.globalCompositeOperation = 'source-over';
        }
      } catch (e) {}
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    return {
      resize: function () { size(); },
      setTitle: function (g) { geo = g; },
      slam: function (s) { slam(s == null ? 1 : s); }
    };
  }
  window.ENCFX = { init: init };
})();
