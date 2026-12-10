/* Efeitos em canvas: relâmpagos, brasas, energia lateral, brilhos da armadura, ondas de choque.
   Tudo protegido com try/catch — nunca mostra erro no ecrã. Intensidades vêm do config.js. */
(function () {
  'use strict';
  var W = 1920, H = 1080;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function hex(h, d) {
    try { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      var n = parseInt(h, 16); if (isNaN(n)) return d; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } catch (e) { return d; }
  }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; }

  function init(opt) {
    var cfg = opt.cfg || {}, ef = cfg.efeitos || {}, art = opt.art;
    var K = function (n, d) { var v = ef[n]; return (typeof v === 'number') ? v : d; };
    var C = cfg.cores || {};
    var blue = hex(C.principal, [63, 169, 255]), ice = hex(C.claro, [191, 232, 255]), cy = hex(C.destaque, [127, 240, 255]);
    var gl = document.getElementById('cv-glow'), fr = document.getElementById('cv-front');
    if (!gl || !fr) return {};
    var gx = gl.getContext('2d'), fx = fr.getContext('2d');
    var breathEl = art.querySelector('.zed-breath'), armEl = art.querySelector('.z-braco');
    var S = 1, GK = 0.5, FK = 1, tb = { x0: 480, x1: 1440, y0: 590, y1: 790 };
    var t0 = performance.now(), last = t0, time = 0;
    var introOffset = opt.intro ? 2.0 : 0;

    function resize() {
      var s = parseFloat(getComputedStyle(document.documentElement).fontSize) || 1;
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      S = s;
      var pw = Math.round(W * s * dpr), ph = Math.round(H * s * dpr);
      var fk = Math.min(1, 2560 / pw);           // nunca mais que 2560 de largura de canvas
      FK = fk * pw / W; GK = FK;
      fr.width = Math.round(W * FK); fr.height = Math.round(H * FK);
      gl.width = Math.round(W * GK); gl.height = Math.round(H * GK);
      try { var r = opt.titleEl.getBoundingClientRect(), a = art.getBoundingClientRect(), k = a.width / W;
        if (r.width > 10) tb = { x0: (r.left - a.left) / k, x1: (r.right - a.left) / k, y0: (r.top - a.top) / k, y1: (r.bottom - a.top) / k }; } catch (e) {}
    }

    /* sprite de brilho redondo */
    function makeSprite(col, size) {
      var c = document.createElement('canvas'); c.width = c.height = size;
      var x = c.getContext('2d'), g = x.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, rgba([255, 255, 255], 1)); g.addColorStop(0.12, rgba(col, 0.95));
      g.addColorStop(0.45, rgba(col, 0.28)); g.addColorStop(1, rgba(col, 0));
      x.fillStyle = g; x.fillRect(0, 0, size, size); return c;
    }
    var spBlue = makeSprite(blue, 128), spCy = makeSprite(cy, 128), spGold = makeSprite([255, 190, 90], 128), spWhite = makeSprite([230, 245, 255], 128);
    var spCyS = makeSprite(cy, 32), spGoldS = makeSprite([255, 190, 90], 32), spWhiteS = makeSprite([230, 245, 255], 32);

    /* transformação animada do corpo/braço (iguala o CSS) */
    function mat(el) {
      try { var t = getComputedStyle(el).transform; if (!t || t === 'none') return null; return new DOMMatrix(t); } catch (e) { return null; }
    }
    var mB = null, mA = null;
    function apply(m, ox, oy, x, y) {
      if (!m) return [x, y];
      var px = x - ox, py = y - oy;
      return [ox + m.a * px + m.c * py + m.e, oy + m.b * px + m.d * py + m.f];
    }
    function zedPt(x, y, arm) {
      var p = arm ? apply(mA, 812, 560, x, y) : [x, y];
      return apply(mB, 960, 1010, p[0], p[1]);
    }

    /* ---------- relâmpagos ---------- */
    function bolt(x1, y1, x2, y2, rough, depth, out) {
      out = out || [[x1, y1]];
      (function sub(ax, ay, bx, by, r, d) {
        if (d <= 0) { out.push([bx, by]); return; }
        var mx = (ax + bx) / 2 + rnd(-r, r), my = (ay + by) / 2 + rnd(-r, r);
        sub(ax, ay, mx, my, r / 2, d - 1); sub(mx, my, bx, by, r / 2, d - 1);
      })(x1, y1, x2, y2, rough, depth);
      return out;
    }
    var bolts = [], wisps = [];
    function addBolt(x1, y1, x2, y2, o) {
      o = o || {};
      var len = Math.hypot(x2 - x1, y2 - y1), pts = bolt(x1, y1, x2, y2, (o.rough || len * 0.22) * 0.5, o.depth || 5);
      var b = { main: pts, br: [], born: time, life: (o.life || 0.16) * 1.7, w: o.w || 1, col: o.col || cy };
      var nb = o.branches == null ? 2 : o.branches;
      for (var i = 0; i < nb; i++) {
        var k = 1 + Math.floor(rnd(0, pts.length - 3)), p = pts[k], ang = Math.atan2(y2 - y1, x2 - x1) + rnd(-1.0, 1.0), l = len * rnd(0.18, 0.4);
        b.br.push(bolt(p[0], p[1], p[0] + Math.cos(ang) * l, p[1] + Math.sin(ang) * l, l * 0.3, 3));
      }
      bolts.push(b); if (bolts.length > 60) bolts.shift();
    }
    function strokeLine(ctx, pts, k, w) {
      var n = pts.length; ctx.beginPath(); ctx.moveTo(pts[0][0] * k, pts[0][1] * k);
      for (var i = 1; i < n - 1; i++) {
        var mx = (pts[i][0] + pts[i + 1][0]) / 2, my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0] * k, pts[i][1] * k, mx * k, my * k);
      }
      ctx.lineTo(pts[n - 1][0] * k, pts[n - 1][1] * k);
      ctx.lineWidth = w * k; ctx.stroke();
    }
    /* fita suave ao longo de uma curva de Bézier (cauda fina e transparente -> cabeça brilhante) */
    function ribbon(ctx, P0, P1, P2, u0, u1, wMax, col, alpha, k, headCol) {
      var N = 28, Lp = [], Rp = [], i, x, y, dx, dy, ln, u, v, w, x0, y0, x1, y1;
      for (i = 0; i <= N; i++) {
        u = u0 + (u1 - u0) * i / N; v = 1 - u;
        x = v * v * P0[0] + 2 * v * u * P1[0] + u * u * P2[0]; y = v * v * P0[1] + 2 * v * u * P1[1] + u * u * P2[1];
        dx = 2 * v * (P1[0] - P0[0]) + 2 * u * (P2[0] - P1[0]); dy = 2 * v * (P1[1] - P0[1]) + 2 * u * (P2[1] - P1[1]);
        ln = Math.hypot(dx, dy) || 1; w = wMax * Math.pow(i / N, 1.1) * 0.5;
        Lp.push([(x - dy / ln * w) * k, (y + dx / ln * w) * k]); Rp.push([(x + dy / ln * w) * k, (y - dx / ln * w) * k]);
        if (i === 0) { x0 = x * k; y0 = y * k; } if (i === N) { x1 = x * k; y1 = y * k; }
      }
      ctx.beginPath(); ctx.moveTo(Lp[0][0], Lp[0][1]);
      for (i = 1; i <= N; i++) ctx.lineTo(Lp[i][0], Lp[i][1]);
      for (i = N; i >= 0; i--) ctx.lineTo(Rp[i][0], Rp[i][1]);
      ctx.closePath();
      var g = ctx.createLinearGradient(x0, y0, x1, y1);
      g.addColorStop(0, rgba(col, 0)); g.addColorStop(0.65, rgba(col, alpha * 0.5)); g.addColorStop(1, rgba(headCol || col, alpha));
      ctx.fillStyle = g; ctx.fill();
    }

    /* ---------- partículas ---------- */
    var embers = [], motes = [], dust = [];
    var nEmb = Math.round(70 * K('particulas', 1)), nMote = Math.round(26 * K('energiaLateral', 1)), nDust = Math.round(34 * K('particulas', 1));
    function newEmber(init) {
      var gold = Math.random() < 0.42;
      return { x: rnd(60, 1860), y: init ? rnd(0, H) : rnd(H * 0.7, H + 40), vy: rnd(18, 70), vx: rnd(-8, 8), ph: rnd(0, 6.28), sp: rnd(1.5, 4),
        s: rnd(0.7, 2.4), gold: gold, life: rnd(0.6, 1) };
    }
    for (var i = 0; i < nEmb; i++) embers.push(newEmber(true));
    for (i = 0; i < nDust; i++) dust.push({ x: rnd(0, W), y: rnd(0, H * 0.75), r: rnd(1, 3.2), ph: rnd(0, 6.28), sp: rnd(0.3, 0.9), v: rnd(6, 18) });
    function newMote(init) {
      var left = Math.random() < 0.5;
      var sx = left ? rnd(60, 360) : rnd(1560, 1860), sy = rnd(420, 820);
      var tx = left ? rnd(700, 860) : rnd(1060, 1220), ty = rnd(300, 560);
      return { sx: sx, sy: sy, tx: tx, ty: ty, cx: (sx + tx) / 2 + rnd(-80, 80), cy: Math.min(sy, ty) - rnd(120, 360),
        u: init ? Math.random() : 0, sp: rnd(0.12, 0.3), s: rnd(0.8, 1.7), gold: Math.random() < 0.2 };
    }
    for (i = 0; i < nMote; i++) motes.push(newMote(true));


    var nextGaunt = 0, nextChest = 2, nextEye = 3, nextTitle = 3.2, nextBig = 5 + (K('intervaloRelampago', 9) || 9), nextRun = 6;
    var flashEl = art.querySelector('.l-flash');
    function doFlash() { if (!flashEl) return; flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }

    function slam() {            // impacto do título: fios de energia que sobem e se dissolvem
      try {
        doFlash();
        var cx = (tb.x0 + tb.x1) / 2, n = 9;
        for (var i = 0; i < n; i++) {
          var x = tb.x0 + 30 + (tb.x1 - tb.x0 - 60) * (i + rnd(0.1, 0.9)) / n, y = tb.y0 + (tb.y1 - tb.y0) * 0.16;
          var side = (x - cx) / ((tb.x1 - tb.x0) / 2), dx = side * rnd(40, 120) + rnd(-50, 50), len = rnd(130, 250);
          wisps.push({ P0: [x, y], P1: [x + side * rnd(50, 110) + rnd(-30, 30), y - len * 0.4], P2: [x + dx, y - len], born: time, delay: rnd(0, 0.5), life: rnd(1.1, 1.6), w: rnd(0.8, 1.4) });
        }
        for (var s = -1; s <= 1; s += 2) {
          var ex = s < 0 ? tb.x0 + 20 : tb.x1 - 20, ey = tb.y0 + (tb.y1 - tb.y0) * 0.5;
          wisps.push({ P0: [ex, ey], P1: [ex + s * 150, ey - 40], P2: [ex + s * 230, ey - 210], born: time, delay: 0.05, life: 1.5, w: 1.6 });
        }
      } catch (e) {}
    }

    function frame(now) {
      requestAnimationFrame(frame);
      try {
        var dt = Math.min(0.05, (now - last) / 1000); last = now; time = (now - t0) / 1000;
        mB = mat(breathEl); mA = mat(armEl);
        var kb = K('brilhoArmadura', 1), kz = K('relampagos', 1);

        /* ======== GLOW (atrás do personagem) ======== */
        gx.setTransform(1, 0, 0, 1, 0, 0); gx.clearRect(0, 0, gl.width, gl.height);
        gx.globalCompositeOperation = 'lighter';
        var g = GK;
        // poeira de luz nos feixes
        for (var i = 0; i < dust.length; i++) {
          var d = dust[i]; d.y += d.v * dt; d.x += Math.sin(time * d.sp + d.ph) * 6 * dt; if (d.y > H * 0.8) { d.y = -10; d.x = rnd(300, 1620); }
          var al = (0.35 + 0.65 * Math.abs(Math.sin(time * d.sp * 2 + d.ph))) * Math.max(0, 1 - Math.abs(d.x - 960) / 700);
          if (al < 0.03) continue;
          gx.globalAlpha = Math.min(1, al * 0.9); var sz = d.r * 7 * g; gx.drawImage(spWhiteS, d.x * g - sz / 2, d.y * g - sz / 2, sz, sz);
        }
        // fios de energia vindos dos encapuzados (fitas contínuas, bordas suaves)
        for (i = 0; i < motes.length; i++) {
          var m = motes[i]; m.u += m.sp * dt * (0.6 + m.u * 1.4);
          if (m.u >= 1) { motes[i] = m = newMote(false); }
          var env = Math.sin(Math.min(1, m.u) * Math.PI) * K('energiaLateral', 1);
          if (env <= 0.01) continue;
          var col = m.gold ? [255, 190, 100] : cy, P0 = [m.sx, m.sy], P1 = [m.cx, m.cy], P2 = [m.tx, m.ty], u0 = Math.max(0, m.u - 0.16);
          ribbon(gx, P0, P1, P2, u0, m.u, m.s * 7, col, 0.28 * env, g, col);
          ribbon(gx, P0, P1, P2, u0, m.u, m.s * 3.2, col, 0.9 * env, g, [255, 255, 255]);
          var hv = 1 - m.u, hx = (hv * hv * m.sx + 2 * hv * m.u * m.cx + m.u * m.u * m.tx) * g, hy = (hv * hv * m.sy + 2 * hv * m.u * m.cy + m.u * m.u * m.ty) * g, hs = 11 * m.s * g;
          gx.globalAlpha = Math.min(1, 0.8 * env); gx.drawImage(m.gold ? spGold : spCy, hx - hs, hy - hs, hs * 2, hs * 2);
          gx.globalAlpha = 1;
        }
        gx.globalAlpha = 1; gx.globalCompositeOperation = 'source-over';

        /* ======== FRONT ======== */
        fx.setTransform(1, 0, 0, 1, 0, 0); fx.clearRect(0, 0, fr.width, fr.height);
        fx.globalCompositeOperation = 'lighter';
        var k = FK;
        // brilhos pontuais da armadura (acompanham a respiração)
        var spots = [[857, 184, 70, 1.0, 0, 3.1], [1062, 246, 130, 0.75, 0, 2.7], [957, 372, 70, 0.8, 0, 2.2], [1194, 372, 70, 0.8, 0, 2.9], [640, 520, 130, 1.0, 1, 2.4]];
        for (i = 0; i < spots.length; i++) {
          var sp = spots[i], p = zedPt(sp[0], sp[1], sp[4]), al2 = (0.38 + 0.62 * (0.5 + 0.5 * Math.sin(time * sp[5] + i))) * sp[3] * kb;
          var rr = sp[2] * k * (0.9 + 0.25 * Math.sin(time * sp[5] + i));
          fx.globalAlpha = Math.min(1, al2 * 0.85); fx.drawImage(spCy, p[0] * k - rr, p[1] * k - rr, rr * 2, rr * 2);
          fx.globalAlpha = Math.min(1, al2 * 0.55); fx.drawImage(spBlue, p[0] * k - rr * 1.9, p[1] * k - rr * 1.9, rr * 3.8, rr * 3.8);
        }
        fx.globalAlpha = 1;

        // brasas
        for (i = 0; i < embers.length; i++) {
          var e = embers[i]; e.y -= e.vy * dt; e.x += (e.vx + Math.sin(time * e.sp + e.ph) * 16) * dt;
          if (e.y < -20) { embers[i] = e = newEmber(false); }
          var tw = 0.55 + 0.45 * Math.sin(time * e.sp * 3 + e.ph), fade = Math.min(1, (H - e.y) / 120) * Math.min(1, (e.y + 20) / 160);
          fx.globalAlpha = Math.max(0, Math.min(1, tw * fade * 0.95));
          var s3 = e.s * 9 * k, spr = e.gold ? spGoldS : spCyS;
          fx.drawImage(spr, e.x * k - s3 / 2, e.y * k - s3 / 2, s3, s3);
          fx.globalAlpha = Math.max(0, Math.min(1, tw * fade)); fx.fillStyle = '#fff'; fx.beginPath(); fx.arc(e.x * k, e.y * k, Math.max(0.5, e.s * 0.55 * k), 0, 6.2832); fx.fill();
        }
        fx.globalAlpha = 1;

        // gerar relâmpagos
        var tt = time - introOffset;
        if (kz > 0 && tt > 0) {
          if (tt > nextGaunt) { nextGaunt = tt + rnd(0.05, 0.14) / kz;
            var gp = zedPt(640 + rnd(-18, 18), 520 + rnd(-24, 24), 1), ang = rnd(0, 6.28), L = rnd(50, 150);
            addBolt(gp[0], gp[1], gp[0] + Math.cos(ang) * L, gp[1] + Math.sin(ang) * L * 0.8, { life: rnd(0.08, 0.16), w: 0.9, branches: 1, rough: L * 0.35, depth: 4 }); }
          if (tt > nextChest) { nextChest = tt + rnd(0.7, 1.6) / kz;
            var a1 = zedPt(950, 360, 0), a2 = zedPt(1202, 366, 0);
            var bb = bolt(a1[0], a1[1], a2[0], a2[1] - rnd(40, 90), 18, 5);
            bolts.push({ main: bb, br: [], born: time, life: 0.2, w: 1.1, col: cy }); }
          if (tt > nextEye) { nextEye = tt + rnd(0.5, 1.3) / kz; var ep = zedPt(857, 184, 0);
            addBolt(ep[0], ep[1], ep[0] - rnd(40, 110), ep[1] - rnd(-30, 70), { life: 0.14, w: 0.9, branches: 1, rough: 22, depth: 4 }); }
          if (tt > nextTitle) { nextTitle = tt + rnd(0.35, 0.9) / kz;
            var xx = rnd(tb.x0 + 30, tb.x1 - 30), yy0 = tb.y0 + (tb.y1 - tb.y0) * 0.12;
            addBolt(xx, yy0, xx + rnd(-140, 140), yy0 - rnd(70, 170), { life: rnd(0.12, 0.22), w: 1.25, branches: 2, rough: 48, depth: 5 }); }
          if (tt > nextRun) { nextRun = tt + rnd(4.5, 7);        // faísca que corre pela base do texto
            var by = tb.y1 - (tb.y1 - tb.y0) * 0.16, steps = 7, xs = tb.x0 + 20;
            for (var s5 = 0; s5 < steps; s5++) { var xe = xs + (tb.x1 - tb.x0 - 40) / steps;
              (function (ax, ay, bx, by2, dly) { setTimeout(function () { addBolt(ax, ay, bx, by2, { life: 0.22, w: 1.1, branches: 1, rough: 26, depth: 4 }); }, dly); })(xs, by + rnd(-8, 8), xe, by + rnd(-12, 12), s5 * 55);
              xs = xe; }
          }
          if (ef.relampagoGrande !== false && tt > nextBig) { nextBig = tt + (K('intervaloRelampago', 9) || 9) * rnd(0.8, 1.2);
            var hx = zedPt(1000 + rnd(-30, 30), 130, 0);
            addBolt(rnd(840, 1080), -20, hx[0], hx[1], { life: 0.34, w: 2.4, branches: 4, rough: 140, depth: 6 });
            addBolt(rnd(700, 1200), -20, hx[0] + rnd(-60, 60), hx[1] + 80, { life: 0.28, w: 1.6, branches: 3, rough: 120, depth: 6 });
            doFlash(); }
        }
        // desenhar relâmpagos
        for (i = bolts.length - 1; i >= 0; i--) {
          var b = bolts[i], ag = (time - b.born) / b.life;
          if (ag >= 1) { bolts.splice(i, 1); continue; }
          var fl = Math.pow(1 - ag, 1.4) * (0.9 + 0.1 * Math.sin(time * 60 + i));
          var all = [b.main].concat(b.br);
          fx.lineJoin = 'round'; fx.lineCap = 'round';
          for (var j = 0; j < all.length; j++) {
            var wm = (j === 0 ? 1 : 0.55) * b.w;
            fx.strokeStyle = rgba(blue, 0.10 * fl); strokeLine(fx, all[j], k, 22 * wm);
            fx.strokeStyle = rgba(blue, 0.22 * fl); strokeLine(fx, all[j], k, 11 * wm);
            fx.strokeStyle = rgba(cy, 0.55 * fl); strokeLine(fx, all[j], k, 4 * wm);
            fx.strokeStyle = 'rgba(245,252,255,' + (0.9 * fl) + ')'; strokeLine(fx, all[j], k, 1.5 * wm);
          }
        }
        // fios de energia da entrada (fitas suaves)
        for (i = wisps.length - 1; i >= 0; i--) {
          var ws = wisps[i], age = time - ws.born - ws.delay;
          if (age < 0) continue; var p = age / ws.life; if (p >= 1) { wisps.splice(i, 1); continue; }
          var hd = 1 - Math.pow(1 - Math.min(1, p / 0.6), 3), tl = hd * Math.max(0, (p - 0.3) / 0.7), al = Math.pow(1 - p, 1.3);
          if (hd - tl < 0.02) continue;
          ribbon(fx, ws.P0, ws.P1, ws.P2, tl, hd, ws.w * 11, blue, 0.30 * al, k, cy);
          ribbon(fx, ws.P0, ws.P1, ws.P2, tl, hd, ws.w * 3.4, cy, 0.6 * al, k, [235, 250, 255]);
        }
        fx.globalCompositeOperation = 'source-over';
      } catch (err) { /* silencioso */ }
    }

    resize();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(resize, 60); });
    requestAnimationFrame(frame);
    return { slam: slam, resize: resize };
  }
  window.SSFX = { init: init };
})();
