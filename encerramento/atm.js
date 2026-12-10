/* HYAKKIZIN1 · Encerramento — ATMOSFERA (efeitos dinâmicos por cima do fundo parado).
   Módulo independente: lê ENC_CONFIG.atmosfera e cria as próprias camadas. Não mexe no cenário, no Zed, nos textos, nas redes nem no chat.
     fumaça energética  telas de fumaça tingidas (azul, violeta, ouro) que passam devagar, atrás e na frente do Zed
     feixes de luz      faixas largas e suaves de luz dourada/azul que balançam e pulsam
     pulso de energia   clarão azul/violeta que se abre atrás do Zed de tempos em tempos (sem anel)
     bokeh              luzes grandes e desfocadas ao fundo, bem sutis
     brasas             partículas incandescentes em 3 profundidades (longe, meio, perto)
     faíscas            rajadas de faíscas em arco que saem dos pontos brilhantes da arte
     brilhos            cintilações em cruz sobre os brilhos reais da arte
   Tudo com bordas suaves (gradientes), sem anéis e sem pontos duros. Qualquer falha é silenciosa. Controles: config.js > atmosfera. */
(function () {
  'use strict';
  var D = {
    ativado: true, velocidade: 1, qualidade: 1, fps: 60, fpsAuto: true,
    fumaca:  { ativado: true, intensidade: 1, velocidade: 1, cores: { azul: '', ouro: '', violeta: '' } },
    feixes:  { ativado: true, intensidade: 1, velocidade: 1, corOuro: '', corAzul: '' },
    pulso:   { ativado: true, intensidade: 1, intervalo: 5, cor: '' },
    bokeh:   { ativado: true, intensidade: 1, quantidade: 1, velocidade: 1 },
    poeira:  { ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, cor: '' },
    brasas:  { ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, tamanho: 1, cor: '', corClara: '' },
    faiscas: { ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, intervalo: 1.6, corOuro: '', corAzul: '' },
    arcos:   { ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, intervalo: 1.3, corOuro: '', corAzul: '', corVioleta: '' },
    neblinaBaixa: { ativado: true, intensidade: 1, velocidade: 1, corOuro: '', corVioleta: '' },
    brilhos: { ativado: true, intensidade: 1, quantidade: 1, velocidade: 1, cor: '' }
  };
  function merge(a, b) { var o = {}, k; for (k in a) o[k] = (a[k] && typeof a[k] === 'object') ? merge(a[k], (b && b[k]) || {}) : (b && b[k] != null ? b[k] : a[k]); return o; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function num(v, d, mn, mx) { v = Number(v); if (!isFinite(v)) v = d; return clamp(v, mn, mx); }
  function rgb(h, d) { try { h = String(h || '').replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n) || h.length !== 6) return d; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } catch (e) { return d; } }
  function rgba(c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + clamp(a, 0, 1).toFixed(3) + ')'; }
  function hex(c) { return '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1); }
  var WHITE = [255, 255, 255];

  /* pontos brilhantes reais da arte (coordenadas 1920x1080): o = dourado, a = azul/gelo */
  var HOT = [[1037, 406, 'o'], [852, 263, 'o'], [905, 330, 'o'], [700, 249, 'o'], [939, 380, 'o'], [846, 464, 'o'], [741, 294, 'o'], [842, 392, 'o'], [917, 447, 'o'], [783, 336, 'o'],
    [703, 336, 'o'], [988, 431, 'o'], [741, 385, 'o'], [1043, 462, 'o'], [780, 525, 'o'], [1095, 350, 'o'], [865, 522, 'o'], [706, 501, 'o'], [1104, 439, 'o'], [800, 430, 'o'],
    [972, 281, 'a'], [988, 228, 'a'], [1023, 337, 'a'], [918, 505, 'a'], [970, 485, 'a'], [1132, 391, 'a'], [1519, 699, 'a'], [1598, 665, 'a'], [1667, 629, 'a'], [1349, 592, 'a']];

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
  function taper(ctx, px, py, W, c, core, al) {
    var n = px.length - 1; if (n < 1 || n > 63) return;
    var gr = ctx.createLinearGradient(px[n], py[n], px[0], py[0]);
    gr.addColorStop(0, rgba(c, 0)); gr.addColorStop(0.6, rgba(c, al * 0.18)); gr.addColorStop(0.95, rgba(c, al * 0.3)); gr.addColorStop(1, rgba(c, 0));
    ctx.fillStyle = gr; tpoly(ctx, px, py, n, W, 3.2); ctx.fill();
    var g2 = ctx.createLinearGradient(px[n], py[n], px[0], py[0]);
    g2.addColorStop(0, rgba(core, 0)); g2.addColorStop(0.5, rgba(c, al * 0.6)); g2.addColorStop(0.92, rgba(core, al)); g2.addColorStop(1, rgba(core, 0));
    ctx.fillStyle = g2; tpoly(ctx, px, py, n, W, 1); ctx.fill();
  }

  /* sprite de brilho macio (gradiente radial pré-desenhado, barato de desenhar) */
  function sprite(c, size, core) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size; var x = cv.getContext('2d'), h = size / 2;
    var g = x.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, rgba(core || WHITE, 1)); g.addColorStop(0.12, rgba(core || c, 0.85)); g.addColorStop(0.32, rgba(c, 0.32)); g.addColorStop(0.62, rgba(c, 0.07)); g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g; x.fillRect(0, 0, size, size); return cv;
  }
  /* brasa definida: núcleo nítido + halo curto (nada de mancha esticada) */
  function sprEmber(c, core, size) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size; var x = cv.getContext('2d'), h = size / 2;
    var g = x.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, rgba(WHITE, 1)); g.addColorStop(0.07, rgba(core, 1)); g.addColorStop(0.15, rgba(core, 0.8)); g.addColorStop(0.24, rgba(c, 0.42)); g.addColorStop(0.42, rgba(c, 0.12)); g.addColorStop(0.7, rgba(c, 0.025)); g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g; x.fillRect(0, 0, size, size); return cv;
  }
  function spriteSoft(c, size) {
    var cv = document.createElement('canvas'); cv.width = cv.height = size; var x = cv.getContext('2d'), h = size / 2;
    var g = x.createRadialGradient(h, h, 0, h, h, h);
    g.addColorStop(0, rgba(c, 0.55)); g.addColorStop(0.45, rgba(c, 0.34)); g.addColorStop(0.8, rgba(c, 0.08)); g.addColorStop(1, rgba(c, 0));
    x.fillStyle = g; x.fillRect(0, 0, size, size); return cv;
  }

  function init() {
    var CF = window.ENC_CONFIG || {}, A = merge(D, CF.atmosfera || {}), art = document.getElementById('art'); if (!art || !A.ativado) return;
    var E = CF.efeitos || {}, CO = CF.cores || {}, IM = CF.imagens || {};
    var GOLD = rgb(CO.ouro, [255, 180, 58]), GOLDL = rgb(CO.ouroClaro, [255, 231, 174]), EN = rgb(CO.energia, [111, 123, 255]), ENL = rgb(CO.energiaClara, [169, 184, 255]), VIO = rgb(CO.violeta, [154, 99, 255]);
    var vel = num(A.velocidade, 1, 0.05, 6) * num(E.velocidade, 1, 0.05, 6), qual = num(A.qualidade, 1, 0.4, 1.6);
    var zb = art.querySelector('.zl.z-corpo'), shade = art.querySelector('.l-shade'); if (!zb || !shade) return;

    /* ---------- camadas ---------- */
    var back = document.createElement('div'); back.className = 'l atm atm-back'; zb.parentNode.insertBefore(back, zb);
    var front = document.createElement('div'); front.className = 'l atm atm-front'; shade.parentNode.insertBefore(front, shade);
    var cvB = document.createElement('canvas'), cvF = document.createElement('canvas'); cvB.className = cvF.className = 'atm-cv l';

    /* fumaça energética: tile da própria pasta, espelhado (sem emendas), tingido com a cor do config (tinta feita em canvas, sem ler pixels) */
    var SX = 1200, SY = 1200;
    function smoke(parent, imgKey, color, dx, dy, T, op, br, mask, spd) {
      if (!color) return;
      var im = new Image();
      im.onload = function () {
        try {
          var Tp = 300, S = Tp * 2, sup = document.createElement('canvas'); sup.width = sup.height = S; var sx = sup.getContext('2d'), i, j;
          for (i = 0; i < 2; i++) for (j = 0; j < 2; j++) { sx.save(); sx.translate(i * Tp + (i ? Tp : 0), j * Tp + (j ? Tp : 0)); sx.scale(i ? -1 : 1, j ? -1 : 1); sx.drawImage(im, 0, 0, Tp, Tp); sx.restore(); }
          var cv = document.createElement('canvas'); cv.width = S * 3; cv.height = S * 2; var x = cv.getContext('2d');
          for (i = 0; i < 3; i++) for (j = 0; j < 2; j++) x.drawImage(sup, i * S, j * S);
          x.globalCompositeOperation = 'source-in'; x.fillStyle = hex(color); x.fillRect(0, 0, cv.width, cv.height);
          var w = document.createElement('div'); w.className = 'l atm-sm' + (mask === true ? ' sm-mask' : (mask ? ' ' + mask : '')); w.style.opacity = op;
          cv.className = 'sm-cv'; w.appendChild(cv); parent.insertBefore(w, parent.firstChild);
          var x0 = dx > 0 ? -SX : 0, y0 = dy > 0 ? -SY : 0;
          cv.style.transform = 'translate3d(' + x0 + 'rem,' + y0 + 'rem,0)';
          var dur = T / (vel * (spd || num(A.fumaca.velocidade, 1, 0.05, 6))) * 1000;
          if (cv.animate) {
            cv.animate([{ transform: 'translate3d(' + x0 + 'rem,' + y0 + 'rem,0)' }, { transform: 'translate3d(' + (x0 + dx * SX) + 'rem,' + (y0 + dy * SY) + 'rem,0)' }], { duration: dur, iterations: Infinity });
            w.animate([{ opacity: op * 0.55 }, { opacity: op }, { opacity: op * 0.55 }], { duration: br * 1000 / vel, iterations: Infinity, easing: 'ease-in-out' });
          }
        } catch (e) {}
      };
      im.src = IM[imgKey] || (imgKey === 'fumacaA' ? 'img/fumaca-1.webp' : 'img/fumaca-2.webp');
    }
    var kF = num(A.fumaca.intensidade, 1, 0, 3);
    if (A.fumaca.ativado && kF > 0) {
      var FC = A.fumaca.cores;
      smoke(back, 'fumacaA', rgb(FC.azul, EN), 0, -1, 150, Math.min(0.9, 0.2 * kF), 11, false);
      smoke(back, 'fumacaB', rgb(FC.violeta, VIO), -1, -1, 120, Math.min(0.9, 0.16 * kF), 14, false);
      smoke(front, 'fumacaB', rgb(FC.ouro, GOLD), -1, 0, 95, Math.min(0.9, 0.13 * kF), 12, true);
      smoke(front, 'fumacaA', rgb(FC.azul, EN), 1, -1, 135, Math.min(0.9, 0.1 * kF), 16, true);
    }

    /* névoa baixa: faixa de neblina dourada e violeta rente à base do Zed (some antes de chegar nos textos) */
    var kNb = A.neblinaBaixa.ativado ? num(A.neblinaBaixa.intensidade, 1, 0, 3) : 0, vNb = num(A.neblinaBaixa.velocidade, 1, 0.05, 6);
    if (kNb > 0) {
      smoke(front, 'fumacaB', rgb(A.neblinaBaixa.corOuro, GOLD), 1, 0, 80, Math.min(0.9, 0.12 * kNb), 9, 'sm-low', vNb);
      smoke(front, 'fumacaA', rgb(A.neblinaBaixa.corVioleta, VIO), -1, 0, 110, Math.min(0.9, 0.1 * kNb), 13, 'sm-low', vNb);
    }

    /* feixes de luz suaves (só gradientes, sem recorte reto: as bordas somem) */
    var kBm = num(A.feixes.intensidade, 1, 0, 3);
    if (A.feixes.ativado && kBm > 0) {
      var cg = rgb(A.feixes.corOuro, GOLDL), cb = rgb(A.feixes.corAzul, ENL), bv = num(A.feixes.velocidade, 1, 0.05, 6) * vel;
      var BM = [[300, -26, cg, 0.27, 11, 270, 0], [1660, 24, cb, 0.27, 13, 300, -3], [1130, 13, cg, 0.18, 9, 190, -5], [760, -12, cb, 0.15, 15, 220, -8], [1480, 33, cg, 0.12, 12, 200, -6], [470, -6, cb, 0.1, 10, 170, -2]];
      BM.forEach(function (b) {
        var el = document.createElement('i'); el.className = 'atm-bm'; var w = b[5];
        el.style.left = (b[0] - w / 2) + 'rem'; el.style.width = w + 'rem'; el.style.setProperty('--a', b[1] + 'deg');
        el.style.background = 'linear-gradient(90deg,' + rgba(b[2], 0) + ',' + rgba(b[2], 0.5) + ' 50%,' + rgba(b[2], 0) + ')';
        el.style.setProperty('--o', Math.min(1, b[3] * kBm * 2.2));
        el.style.animationDuration = (b[4] / bv) + 's,' + (b[4] * 0.7 / bv) + 's'; el.style.animationDelay = b[6] + 's,' + (b[6] * 0.6) + 's';
        front.appendChild(el);
      });
    }
    back.appendChild(cvB); front.appendChild(cvF);
    var xB = cvB.getContext('2d'), xF = cvF.getContext('2d'), K = 1;
    function size() {
      var rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 1, dp = Math.min(window.devicePixelRatio || 1, 2);
      K = clamp(Math.min(rem * dp, 1.25) * qual, 0.5, 1.6);
      cvB.width = cvF.width = Math.max(2, Math.round(1920 * K)); cvB.height = cvF.height = Math.max(2, Math.round(1080 * K));
    }
    size();

    /* ---------- partículas ---------- */
    var cBr = rgb(A.brasas.cor, GOLD), cBrL = rgb(A.brasas.corClara, GOLDL);
    var spG = sprEmber(cBr, cBrL, 96), spB = sprEmber(ENL, WHITE, 96), spV = sprEmber(VIO, ENL, 96);
    var kBr = num(A.brasas.intensidade, 1, 0, 3), nBr = A.brasas.ativado ? Math.round(78 * num(A.brasas.quantidade, 1, 0, 4)) : 0, vBr = num(A.brasas.velocidade, 1, 0.05, 6) * vel, sBr = num(A.brasas.tamanho, 1, 0.2, 4);
    var em = [];
    function spawnEm(pre) {
      var r = Math.random(), d = r < 0.4 ? 0 : (r < 0.75 ? 1 : 2), x, y, z = Math.random();
      if (z < 0.55) { x = rnd(-20, 560); y = rnd(360, 1060); } else if (z < 0.85) { x = rnd(500, 1500); y = rnd(760, 1090); } else { x = rnd(560, 1250); y = rnd(420, 860); }
      var dep = [0.5, 0.85, 1.4][d], L = rnd(5, 11) / (0.6 + dep * 0.5);
      var cc = Math.random() < 0.8 ? 0 : (Math.random() < 0.6 ? 1 : 2);
      return { x: x, y: y, d: d, dep: dep, vy: -rnd(16, 44) * dep, vx: rnd(-6, 10) * dep, sw: rnd(8, 26) * dep, f: rnd(0.25, 0.7), ph: rnd(0, 6.28), L: L, age: pre ? rnd(0, L) : 0, s: rnd(9, 17) * dep * sBr, a: rnd(0.55, 1), c: cc, tw: rnd(1.5, 4.5) };
    }
    for (var i = 0; i < nBr; i++) em.push(spawnEm(true));
    function drawEm(x, p, dt) {
      p.age += dt; if (p.age >= p.L) { Object.assign(p, spawnEm(false)); return; }
      p.x += (p.vx + p.sw * Math.cos(p.f * p.age * 2 + p.ph) * p.f * 2) * dt * vBr; p.y += p.vy * dt * vBr;
      var u = p.age / p.L, env = Math.pow(Math.sin(Math.PI * u), 0.9), tw = 0.62 + 0.38 * Math.sin(p.age * p.tw + p.ph);
      var al = env * tw * p.a * kBr * (0.7 + 0.35 * p.dep); if (al < 0.01) return;
      var sp = p.c === 0 ? spG : (p.c === 1 ? spB : spV), s = p.s * 2.2;
      x.globalAlpha = Math.min(1, al); x.drawImage(sp, p.x - s / 2, p.y - s / 2, s, s);
      if (p.d === 2 && tw > 0.93 && al > 0.35) {   // as brasas mais próximas dão um pequeno brilho em cruz quando acendem
        var hl = s * 0.95, g = (tw - 0.93) / 0.07; x.globalAlpha = Math.min(1, al * g);
        var lg = x.createLinearGradient(p.x - hl, 0, p.x + hl, 0); lg.addColorStop(0, rgba(WHITE, 0)); lg.addColorStop(0.5, rgba(WHITE, 0.9)); lg.addColorStop(1, rgba(WHITE, 0)); x.fillStyle = lg; x.fillRect(p.x - hl, p.y - 0.7, hl * 2, 1.4);
        var vg = x.createLinearGradient(0, p.y - hl * 0.7, 0, p.y + hl * 0.7); vg.addColorStop(0, rgba(WHITE, 0)); vg.addColorStop(0.5, rgba(WHITE, 0.8)); vg.addColorStop(1, rgba(WHITE, 0)); x.fillStyle = vg; x.fillRect(p.x - 0.6, p.y - hl * 0.7, 1.2, hl * 1.4);
      }
    }

    /* poeira de luz: partículas minúsculas e nítidas, bem espalhadas, que cintilam devagar (plano de fundo) */
    var kPo = A.poeira.ativado ? num(A.poeira.intensidade, 1, 0, 3) : 0, nPo = Math.round(70 * num(A.poeira.quantidade, 1, 0, 4)) * (kPo > 0 ? 1 : 0), vPo = num(A.poeira.velocidade, 1, 0.05, 6) * vel, cPo = rgb(A.poeira.cor, GOLDL), spPo = sprEmber(cPo, WHITE, 48), spPoB = sprEmber(ENL, WHITE, 48), po = [];
    function newPo(pre) { var L = rnd(6, 14); return { x: rnd(10, 1910), y: rnd(60, 1060), vx: rnd(-3, 5), vy: -rnd(2, 9), s: rnd(3.2, 6.5), c: Math.random() < 0.72 ? 0 : 1, ph: rnd(0, 6.28), tw: rnd(1.2, 3.4), L: L, age: pre ? rnd(0, L) : 0, a: rnd(0.45, 1) }; }
    for (var pi = 0; pi < nPo; pi++) po.push(newPo(true));
    function drawPo(x, p, dt) {
      p.age += dt; if (p.age >= p.L) { Object.assign(p, newPo(false)); return; }
      p.x += (p.vx + Math.sin(p.age * 0.7 + p.ph) * 3) * dt * vPo; p.y += p.vy * dt * vPo;
      var u = p.age / p.L, al = Math.pow(Math.sin(Math.PI * u), 0.8) * p.a * kPo * (0.35 + 0.65 * Math.max(0, Math.sin(p.age * p.tw + p.ph))); if (al < 0.02) return;
      var s = p.s * 2.6; x.globalAlpha = Math.min(1, al); x.drawImage(p.c ? spPoB : spPo, p.x - s / 2, p.y - s / 2, s, s);
    }

    /* faíscas em arco que saem dos pontos brilhantes */
    var kSp = num(A.faiscas.intensidade, 1, 0, 3), kSpQ = A.faiscas.ativado ? num(A.faiscas.quantidade, 1, 0, 4) : 0, vSp = num(A.faiscas.velocidade, 1, 0.05, 6) * vel, iSp = num(A.faiscas.intervalo, 1.6, 0.3, 60);
    var cSpO = rgb(A.faiscas.corOuro, GOLD), cSpA = rgb(A.faiscas.corAzul, ENL), sparks = [], nextSp = 1.6;
    function burst() {
      var h = HOT[Math.floor(Math.random() * HOT.length)], n = Math.round(rnd(7, 13) * kSpQ), gold = h[2] === 'o';
      for (var i = 0; i < n; i++) {
        var ang = (-90 + rnd(-75, 75)) * Math.PI / 180, v = rnd(110, 340);
        sparks.push({ x: h[0], y: h[1], vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: -rnd(0, 0.25), L: rnd(0.9, 1.9), W: rnd(1.5, 3), c: gold ? cSpO : cSpA, core: gold ? GOLDL : WHITE, tr: [] });
      }
    }
    function drawSp(x, p, dt) {
      p.age += dt; if (p.age < 0) return; if (p.age >= p.L) { p.dead = true; return; }
      var d = dt * vSp; p.vx *= Math.exp(-1.6 * d); p.vy = p.vy * Math.exp(-1.6 * d) + 120 * d; p.x += p.vx * d; p.y += p.vy * d;
      p.tr.unshift([p.x, p.y]); if (p.tr.length > 9) p.tr.pop(); if (p.tr.length < 3) return;
      var u = p.age / p.L, env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.6) * (1 - u * 0.4), px = (SX.length = 0, SX), py = (SY.length = 0, SY);
      for (var i = 0; i < p.tr.length; i++) { px.push(p.tr[i][0]); py.push(p.tr[i][1]); }
      taper(x, px, py, p.W, p.c, p.core, env * 0.95 * kSp);
    }

    /* brilhos em cruz sobre os brilhos reais da arte */
    var kGl = num(A.brilhos.intensidade, 1, 0, 3), nGl = A.brilhos.ativado ? Math.round(9 * num(A.brilhos.quantidade, 1, 0, 4)) : 0, vGl = num(A.brilhos.velocidade, 1, 0.05, 6) * vel, cGl = rgb(A.brilhos.cor, [255, 244, 214]);
    var gl = [], spGl = sprite(cGl, 64, WHITE);
    function newGl(pre) {
      var h = HOT[Math.floor(Math.random() * HOT.length)], L = rnd(1.1, 2.1);
      return { x: h[0] + rnd(-5, 5), y: h[1] + rnd(-5, 5), L: L, age: pre ? rnd(0, L) : -rnd(0, 1.2), len: rnd(80, 170), rot: rnd(-0.4, 0.4), a: rnd(0.65, 1), c: h[2] === 'o' ? cGl : [214, 230, 255] };
    }
    for (i = 0; i < nGl; i++) gl.push(newGl(true));
    function drawGl(x, g, dt) {
      g.age += dt * vGl; if (g.age < 0) return; if (g.age >= g.L) { Object.assign(g, newGl(false)); return; }
      var u = g.age / g.L, env = Math.pow(Math.sin(Math.PI * u), 2.2) * g.a * kGl, hl = g.len * (0.45 + 0.55 * Math.sin(Math.PI * u)); if (env < 0.01) return;
      x.save(); x.translate(g.x, g.y); x.globalAlpha = Math.min(1, env); x.drawImage(spGl, -34, -34, 68, 68);
      x.rotate(g.rot);
      var lg = x.createLinearGradient(-hl, 0, hl, 0); lg.addColorStop(0, rgba(g.c, 0)); lg.addColorStop(0.5, rgba(WHITE, 1)); lg.addColorStop(1, rgba(g.c, 0)); x.fillStyle = lg; x.fillRect(-hl, -1.3, hl * 2, 2.6);
      var vl = x.createLinearGradient(0, -hl * 0.62, 0, hl * 0.62); vl.addColorStop(0, rgba(g.c, 0)); vl.addColorStop(0.5, rgba(WHITE, 0.85)); vl.addColorStop(1, rgba(g.c, 0)); x.fillStyle = vl; x.fillRect(-1.1, -hl * 0.62, 2.2, hl * 1.24);
      x.restore();
    }

    /* arcos de energia: fitas curvas e lisas que brotam da armadura e se abrem para os lados (sem raios serrilhados) */
    var kAr = num(A.arcos.intensidade, 1, 0, 3), kArQ = A.arcos.ativado ? num(A.arcos.quantidade, 1, 0, 4) : 0, vAr = num(A.arcos.velocidade, 1, 0.05, 6) * vel, iAr = num(A.arcos.intervalo, 1.3, 0.2, 60);
    var cArO = rgb(A.arcos.corOuro, GOLD), cArA = rgb(A.arcos.corAzul, ENL), cArV = rgb(A.arcos.corVioleta, VIO), arcs = [], nextAr = 0.8;
    function newArc() {
      var h = HOT[Math.floor(Math.random() * HOT.length)], dx = h[0] - 960, dy = h[1] - 430, dl = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / dl, uy = dy / dl, side = Math.random() < 0.5 ? 1 : -1, len = rnd(110, 250);
      var ex = h[0] + ux * len + (-uy) * side * rnd(40, 160), ey = h[1] + uy * len * 0.6 + ux * side * rnd(-30, 60) - rnd(20, 120);
      var cx = (h[0] + ex) / 2 + (-uy) * side * rnd(50, 170), cy = (h[1] + ey) / 2 + ux * side * rnd(50, 170) - rnd(30, 110), col = h[2] === 'o' ? (Math.random() < 0.7 ? cArO : cArV) : (Math.random() < 0.7 ? cArA : cArV);
      return { x0: h[0], y0: h[1], cx: cx, cy: cy, x1: ex, y1: ey, age: 0, L: rnd(1.1, 2.0), W: rnd(2.4, 4.2), c: col, core: col === cArO ? GOLDL : WHITE, wob: rnd(5, 14), ph: rnd(0, 6.28) };
    }
    function drawArc(x, p, dt) {
      p.age += dt * vAr; if (p.age >= p.L) { p.dead = true; return; }
      var u = p.age / p.L, head = 1 - Math.pow(1 - Math.min(1, u * 1.7), 2.2), tail = head * Math.pow(Math.max(0, (u - 0.42) / 0.58), 1.4), px = (SX.length = 0, SX), py = (SY.length = 0, SY), n = 18, i, t, k;
      for (i = 0; i <= n; i++) {
        t = head - (head - tail) * (i / n); k = 1 - t;
        var bx = k * k * p.x0 + 2 * k * t * p.cx + t * t * p.x1, by = k * k * p.y0 + 2 * k * t * p.cy + t * t * p.y1, w = Math.sin(t * 9 + p.ph + p.age * 3) * p.wob * t;
        px.push(bx + w); py.push(by - w * 0.6);
      }
      var env = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.8) * (0.8 + 0.2 * Math.sin(p.age * 24));
      taper(x, px, py, p.W, p.c, p.core, env * kAr);
      var hs = 30 + p.W * 5; x.globalAlpha = Math.min(1, env * kAr * 0.9); x.drawImage(p.c === cArO ? spG : (p.c === cArA ? spB : spV), px[0] - hs / 2, py[0] - hs / 2, hs, hs); x.globalAlpha = 1;
    }

    /* bokeh: luzes grandes e desfocadas, só atrás do Zed */
    var kBk = num(A.bokeh.intensidade, 1, 0, 3), nBk = A.bokeh.ativado ? Math.round(8 * num(A.bokeh.quantidade, 1, 0, 4)) : 0, vBk = num(A.bokeh.velocidade, 1, 0.05, 6) * vel;
    var bk = [], bkS = [spriteSoft(GOLD, 128), spriteSoft(EN, 128), spriteSoft(VIO, 128)];
    function newBk(pre) { var L = rnd(14, 28); return { x: rnd(40, 1880), y: rnd(120, 1060), vy: -rnd(4, 11), s: rnd(70, 160), c: Math.floor(Math.random() * 3), ph: rnd(0, 6.28), L: L, age: pre ? rnd(0, L) : 0, a: rnd(0.4, 1) }; }
    for (i = 0; i < nBk; i++) bk.push(newBk(true));
    function drawBk(x, b, dt) {
      b.age += dt; if (b.age >= b.L) { Object.assign(b, newBk(false)); return; }
      b.y += b.vy * dt * vBk; b.x += Math.sin(b.age * 0.3 + b.ph) * 4 * dt * vBk;
      var u = b.age / b.L, al = Math.pow(Math.sin(Math.PI * u), 1.3) * b.a * 0.16 * kBk * (0.75 + 0.25 * Math.sin(b.age * 0.9 + b.ph)); if (al < 0.005) return;
      x.globalAlpha = al; x.drawImage(bkS[b.c], b.x - b.s / 2, b.y - b.s / 2, b.s, b.s);
    }

    /* pulso de energia: clarão macio atrás do Zed (sem anel) */
    var kPu = A.pulso.ativado ? num(A.pulso.intensidade, 1, 0, 3) : 0, iPu = num(A.pulso.intervalo, 5, 1, 120), cPu = rgb(A.pulso.cor, VIO), pulses = [], nextPu = 3.2 / vel;
    function drawPulse(x, p, dt) {
      p.age += dt * vel; var u = p.age / p.L; if (u >= 1) { p.dead = true; return; }
      var e = 1 - Math.pow(1 - u, 2.4), r = 170 + 560 * e, al = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.7)), 1.4) * 0.6 * kPu;
      var g = x.createRadialGradient(p.x, p.y, 0, p.x, p.y, r); g.addColorStop(0, rgba(cPu, al)); g.addColorStop(0.35, rgba(EN, al * 0.55)); g.addColorStop(0.7, rgba(cPu, al * 0.16)); g.addColorStop(1, rgba(cPu, 0));
      x.globalAlpha = 1; x.fillStyle = g; x.fillRect(p.x - r, p.y - r, r * 2, r * 2);
    }

    /* ---------- laço ---------- */
    var last = performance.now(), acc = 0, tsec = 0, aCap = num(A.fps, 60, 10, 120), budget = 1000 / aCap;
    var gOn = A.fpsAuto !== false && aCap > 45, gPrev = 0, gSum = 0, gN = 0, gT0 = performance.now();
    function frame(now) {
      requestAnimationFrame(frame);
      if (gOn) {   // mede o ritmo real do navegador; se não chega perto de 60, volta ao limite leve de 45 (como era antes) em vez de engasgar
        var g = now - gPrev; gPrev = now;
        if (g <= 0 || g > 250 || document.hidden || now - gT0 < 4000) { gSum = 0; gN = 0; }
        else { gSum += g; if (++gN >= 180) { if (gSum / gN > 24) { aCap = 45; budget = 1000 / 45; gOn = false; } gSum = 0; gN = 0; } }
      }
      var el = now - last; if (document.hidden) { last = now; return; } if (el < budget - 2) return; last = now;
      var dt = Math.min(0.1, el / 1000); tsec += dt;
      xB.setTransform(1, 0, 0, 1, 0, 0); xB.clearRect(0, 0, cvB.width, cvB.height); xB.setTransform(K, 0, 0, K, 0, 0); xB.globalCompositeOperation = 'lighter';
      xF.setTransform(1, 0, 0, 1, 0, 0); xF.clearRect(0, 0, cvF.width, cvF.height); xF.setTransform(K, 0, 0, K, 0, 0); xF.globalCompositeOperation = 'lighter';
      var i, p;
      if (kPu > 0) { nextPu -= dt; if (nextPu <= 0) { nextPu = iPu / vel; pulses.push({ x: 960, y: 500, age: 0, L: 3.4 }); } for (i = 0; i < pulses.length; i++) drawPulse(xB, pulses[i], dt); pulses = pulses.filter(function (q) { return !q.dead; }); }
      for (i = 0; i < bk.length; i++) drawBk(xB, bk[i], dt);
      for (i = 0; i < po.length; i++) drawPo(xB, po[i], dt);
      for (i = 0; i < em.length; i++) { p = em[i]; drawEm(p.d < 2 ? xB : xF, p, dt); }
      if (kSpQ > 0 && kSp > 0) { nextSp -= dt * vSp; if (nextSp <= 0) { nextSp = iSp * rnd(0.6, 1.4); burst(); } for (i = 0; i < sparks.length; i++) drawSp(xF, sparks[i], dt); sparks = sparks.filter(function (q) { return !q.dead; }); }
      for (i = 0; i < gl.length; i++) drawGl(xF, gl[i], dt);
      if (kArQ > 0 && kAr > 0) { nextAr -= dt * vAr; if (nextAr <= 0) { nextAr = iAr * rnd(0.5, 1.5) / kArQ; arcs.push(newArc()); if (Math.random() < 0.4) arcs.push(newArc()); } for (i = 0; i < arcs.length; i++) drawArc(xF, arcs[i], dt); arcs = arcs.filter(function (q) { return !q.dead; }); }
      xB.globalAlpha = 1; xF.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 140); });
  }

  function boot() { try { init(); } catch (e) {} }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(boot, 60); }); else setTimeout(boot, 60);
})();
