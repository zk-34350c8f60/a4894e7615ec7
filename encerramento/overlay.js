/* Monta a mensagem de encerramento, as redes e a marca d'água a partir do config.js.
   Todo o texto é desenhado em canvas com supersampling (bordas lisas, sem serrilhado) e o brilho
   é só sombra (nada de letra de baixa resolução por baixo do texto nítido).
   Qualquer falha é silenciosa (nada de erros na tela). */
(function () {
  'use strict';
  var D = {
    texto: {
      kicker: { ativado: true, texto: 'LIVE ENCERRADA', tamanho: 24, dy: 0 },
      destaque: 'OBRIGADO',
      linha2: { ativado: true, texto: 'ATÉ A PRÓXIMA', tamanho: 46, dy: 0 },
      proxima: { ativado: false, texto: '', tamanho: 24, dy: 0 },
      y: 766, tamanho: 164, larguraMax: 1100, inclinacao: -9, suavizacao: 2
    },
    redes: { ativadas: true, disposicao: 'coluna', x: 64, y: 236, espacamento: 84, escala: 1, efeitos: { brilho: 1, reflexo: 1, estrelas: 1, lampejo: 1, flutuacao: 1 }, lista: [
      { rede: 'tiktok', nome: 'TIKTOK', usuario: 'HYAKKIZIN1' }, { rede: 'youtube', nome: 'YOUTUBE', usuario: 'HYAKKIZIN1' },
      { rede: 'twitch', nome: 'TWITCH', usuario: 'HYAKKIZIN1' }, { rede: 'livepix', nome: 'LIVEPIX', usuario: 'HYAKKIZIN1' }] },
    marca: { ativada: true, texto: 'MADE BY HYAKKIZIN', y: 1046, tamanho: 21, opacidade: 0.95, brilho: 1 },
    cores: { ouro: '#ffb43a', ouroClaro: '#ffe7ae', energia: '#6f7bff', energiaClara: '#a9b8ff', violeta: '#9a63ff' },
    fundo: { estatico: true },
    zed: { ativado: true, respiracao: 1, flutuacao: 1, rotacao: 1, paralaxe: 1, pulsoAzul: 1, brilhoOuro: 1, reflexo: 1 },
    efeitos: { velocidade: 1, movimentoFundo: 1, respiracao: 1, brilhoAzul: 1, brilhoDourado: 1, reflexo: 1, reflexoAzul: 1, aura: 1, raios: 1, nevoa: 1, fitas: 1, particulas: 1, luzAmbiente: 1, varredura: 1, lampejos: 1, vinheta: 1, titulo: { impacto: 1, pulsoIntervalo: 12, arcos: 1, brasas: 1 }, intro: true },
    imagens: { fundo: 'img/fundo.jpg', fundoCompleto: 'img/fundo-completo.jpg', zed: 'img/zed.webp', zedOuro: 'img/zed-ouro.webp', zedAzul: 'img/zed-azul.webp', zedSombra: 'img/zed-sombra.webp', zedNevoa: 'img/zed-nevoa.webp', laminaOuro: 'img/lamina-ouro.webp', energiaAzul: 'img/energia-azul.webp', nevoaAmbar: 'img/neblina-ambar.webp', nevoaVioleta: 'img/neblina-violeta.webp' },
    escala: { modo: 'cobrir' }
  };
  function merge(a, b) {
    var o = {}, k; for (k in a) o[k] = a[k];
    if (b && typeof b === 'object') for (k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) o[k] = merge(a[k], b[k]); else o[k] = b[k];
    }
    return o;
  }
  var cfg = merge(D, window.ENC_CONFIG || {});
  if (typeof cfg.texto.kicker === 'string') cfg.texto.kicker = { ativado: true, texto: cfg.texto.kicker, tamanho: 24, dy: 0 };
  if (typeof cfg.texto.linha2 === 'string') cfg.texto.linha2 = { ativado: true, texto: cfg.texto.linha2, tamanho: 46, dy: 0 };
  if (typeof cfg.texto.proxima === 'string') cfg.texto.proxima = { ativado: !!cfg.texto.proxima, texto: cfg.texto.proxima, tamanho: 24, dy: 0 };
  window.ENC_CONFIG = cfg;
  var qs = {}; try { location.search.replace(/^\?/, '').split('&').forEach(function (p) { var s = p.split('='); if (s[0]) qs[s[0]] = decodeURIComponent(s[1] || ''); }); } catch (e) {}
  var art = document.getElementById('art'), root = document.documentElement;
  var $ = function (s, r) { return (r || art).querySelector(s); };
  var intro = cfg.efeitos.intro !== false && !qs.t;
  function num(v, d, mn, mx) { v = Number(v); if (!isFinite(v)) v = d; return Math.max(mn, Math.min(mx, v)); }
  var SKEW = Math.tan(num(cfg.texto.inclinacao, -9, -30, 30) * Math.PI / 180);

  function hexRgbA(h, d) { try { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return d; return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; } catch (e) { return d; } }
  function rgbS(a) { return a[0] + ',' + a[1] + ',' + a[2]; }
  function mixC(a, b, t) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }
  var CO = cfg.cores, A_GOLD = hexRgbA(CO.ouro, [255, 180, 58]), A_GOLDL = hexRgbA(CO.ouroClaro, [255, 231, 174]), A_EN = hexRgbA(CO.energia, [111, 123, 255]), A_ENL = hexRgbA(CO.energiaClara, [169, 184, 255]), A_VIO = hexRgbA(CO.violeta, [154, 99, 255]);
  var GOLD = rgbS(A_GOLD), GOLDL = rgbS(A_GOLDL), EN = rgbS(A_EN), ENL = rgbS(A_ENL), VIO = rgbS(A_VIO);

  function applyTheme() {
    var st = root.style, e = cfg.efeitos, Zc = cfg.zed || {}, zon = Zc.ativado !== false;
    st.setProperty('--gold', CO.ouro); st.setProperty('--gold-l', CO.ouroClaro); st.setProperty('--blue', CO.energia); st.setProperty('--ice', CO.ouroClaro); st.setProperty('--cyan', CO.energiaClara); st.setProperty('--vio', CO.violeta);
    st.setProperty('--gold-rgb', GOLD); st.setProperty('--gold-l-rgb', GOLDL); st.setProperty('--blue-rgb', EN); st.setProperty('--ice-rgb', GOLDL); st.setProperty('--cyan-rgb', ENL); st.setProperty('--vio-rgb', VIO);
    st.setProperty('--vel', String(num(e.velocidade, 1, 0.05, 6)));
    var Fu = cfg.fundo || {}, estatico = Fu.estatico !== false;
    // FUNDO ESTÁTICO (padrão): cenário parado, sem zoom/deslize/respiração. Só com estatico:false o movimento antigo volta.
    if (estatico) { art.classList.add('bg-static'); root.classList.add('bg-static'); }
    var km = estatico ? 0 : num(e.movimentoFundo, 1, 0, 3);
    st.setProperty('--k-mov', String(km)); st.setProperty('--k-resp', String(estatico ? 0 : num(e.respiracao, 1, 0, 3)));
    st.setProperty('--k-amb', String(num(e.luzAmbiente, 1, 0, 3))); st.setProperty('--k-varre', String(num(e.varredura, 1, 0, 3)));
    // PROTEÇÃO DO CENÁRIO: a sobra de zoom cobre todo o deslize (+ respiração), então a borda da imagem nunca aparece
    var s0 = 1 + Math.max((15 * km + 6) / 960, (9 * km + 6) / 454) + 0.006;
    st.setProperty('--s0', estatico ? '1' : String(Math.max(1.03, s0).toFixed(4)));
    // PROTEÇÃO DAS GARRAS: neblina/luzes de ambiente mais fracas na zona ao redor do Zed (config.fundo.garras)
    var Ga = Fu.garras || {};
    st.setProperty('--gp', String(num(Ga.neblina, 0.38, 0, 1)));
    st.setProperty('--gp-rx', num(Ga.larguraZona, 820, 200, 2400) + 'rem'); st.setProperty('--gp-ry', num(Ga.alturaZona, 640, 200, 1600) + 'rem');
    st.setProperty('--gp-cx', num(Ga.centroX, 960, 0, 1920) + 'rem'); st.setProperty('--gp-cy', num(Ga.centroY, 400, 0, 1080) + 'rem');
    st.setProperty('--k-azul', String(num(e.brilhoAzul, 1, 0, 3))); st.setProperty('--k-ouro', String(num(e.brilhoDourado, 1, 0, 3)));
    st.setProperty('--k-ref', String(Math.min(1, num(e.reflexo, 1, 0, 3)))); st.setProperty('--k-ref2', String(Math.min(1, num(e.reflexoAzul, 1, 0, 3))));
    st.setProperty('--k-aura', String(num(e.aura, 1, 0, 3))); st.setProperty('--k-raios', String(num(e.raios, 1, 0, 3)));
    st.setProperty('--k-nevoa', String(num(e.nevoa, 1, 0, 3))); st.setProperty('--k-vig', String(num(e.vinheta, 1, 0, 3)));
    st.setProperty('--k-zres', String(num(Zc.respiracao, 1, 0, 3))); st.setProperty('--k-zflut', String(num(Zc.flutuacao, 1, 0, 3))); st.setProperty('--k-zrot', String(num(Zc.rotacao, 1, 0, 3))); st.setProperty('--k-zpar', String(num(Zc.paralaxe, 1, 0, 3)));
    var Em = Zc.emenda || {}; st.setProperty('--k-zsom', String(num(Em.sombra, 1, 0, 1.1))); st.setProperty('--k-znev', String(num(Em.nevoa, 1, 0, 1.3)));
    st.setProperty('--k-zazul', String(num(Zc.pulsoAzul, 1, 0, 3))); st.setProperty('--k-zouro', String(num(Zc.brilhoOuro, 1, 0, 3))); st.setProperty('--k-zref', String(Math.min(1, num(Zc.reflexo, 1, 0, 3))));
    st.setProperty('--mo', String(num(cfg.marca.opacidade, 0.95, 0, 1))); st.setProperty('--k-marca', String(num(cfg.marca.brilho, 1, 0, 3)));
    var hideIf = function (sel, cond) { if (cond) { var n = art.querySelectorAll(sel); for (var i = 0; i < n.length; i++) n[i].classList.add('hide'); } };
    hideIf('.l-gold-sweep', !num(e.reflexo, 1, 0, 3)); hideIf('.l-gold', !num(e.brilhoDourado, 1, 0, 3)); hideIf('.l-blue', !num(e.brilhoAzul, 1, 0, 3)); hideIf('.l-blue-sweep', !num(e.reflexoAzul, 1, 0, 3));
    hideIf('.l-aura', !num(e.aura, 1, 0, 3)); hideIf('.l-amb', !num(e.luzAmbiente, 1, 0, 3)); hideIf('.l-varre', !num(e.varredura, 1, 0, 3)); hideIf('.l-shafts', !num(e.raios, 1, 0, 3)); hideIf('.l-fog', !num(e.nevoa, 1, 0, 3)); hideIf('.l-vig', !num(e.vinheta, 1, 0, 3));
    hideIf('.zl', !zon); hideIf('.z-sombra', !num(Em.sombra, 1, 0, 1.1)); hideIf('.z-nevoa', !num(Em.nevoa, 1, 0, 1.3)); hideIf('.z-ouro-sweep', !num(Zc.reflexo, 1, 0, 3)); hideIf('.z-ouro', !num(Zc.brilhoOuro, 1, 0, 3)); hideIf('.z-azul', !num(Zc.pulsoAzul, 1, 0, 3));
    if (!num(e.fitas, 1, 0, 3) && !num(e.particulas, 1, 0, 3)) $('#cv-back').classList.add('hide');
  }
  function applyImages() {
    var im = cfg.imagens, i, n = art.querySelectorAll('[data-img]');
    for (i = 0; i < n.length; i++) {
      var key = n[i].getAttribute('data-img'), src = im[key]; if (key === 'fundo' && cfg.zed && cfg.zed.ativado === false) src = im.fundoCompleto || src; if (!src) continue;
      if (n[i].tagName === 'IMG') { n[i].onerror = function () { this.style.visibility = 'hidden'; }; n[i].src = src; }
      else n[i].style.backgroundImage = "url('" + src + "')";
    }
  }
  function fit() {
    var w = window.innerWidth || root.clientWidth, h = window.innerHeight || root.clientHeight;
    var f = String(cfg.escala && cfg.escala.modo).toLowerCase() === 'conter' ? Math.min(w / 1920, h / 1080) : Math.max(w / 1920, h / 1080);
    root.style.fontSize = f + 'px';
  }

  /* ================= canvas de texto (supersampling) ================= */
  var reg = [];
  function pxPerRem() { return parseFloat(getComputedStyle(root).fontSize) || 1; }
  function backScale(low) {
    var rs = pxPerRem() * Math.min(window.devicePixelRatio || 1, 2);
    var ss = Math.max(1, Math.min(3, Math.round(num(cfg.texto.suavizacao, 2, 1, 3))));
    return low ? Math.max(0.5, rs * 0.5) : rs * ss;
  }
  // brilho SEM desenhar a letra por baixo (só a sombra): evita contornos serrilhados atrás do texto
  function glowText(ctx, k, offCss, color, blur, fn) {
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur * k; ctx.shadowOffsetX = offCss * k; ctx.translate(-offCss, 0);
    fn(); ctx.restore();
  }
  function mk(cls, w, h, draw, low) {
    var c = document.createElement('canvas'); c.className = cls;
    c.style.width = w + 'rem'; c.style.height = h + 'rem';
    var item = { c: c, w: w, h: h, draw: draw, low: !!low };
    reg.push(item); paint(item); return c;
  }
  function paint(it) {
    try {
      var k = backScale(it.low), c = it.c;
      c.width = Math.max(1, Math.ceil(it.w * k)); c.height = Math.max(1, Math.ceil(it.h * k));
      c.style.width = (c.width / k) + 'rem'; c.style.height = (c.height / k) + 'rem';
      var ctx = c.getContext('2d'); ctx.setTransform(k, 0, 0, k, 0, 0); ctx.clearRect(0, 0, it.w, it.h);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      it.draw(ctx);
    } catch (e) {}
  }
  function repaintAll() {
    for (var i = reg.length - 1; i >= 0; i--) { if (!reg[i].c.isConnected) { reg.splice(i, 1); continue; } paint(reg[i]); }
  }
  var measureCtx = document.createElement('canvas').getContext('2d');
  function setFont(ctx, wt, fam, fs) { ctx.font = wt + ' ' + fs + 'px ' + fam; }

  /* ---------- texto de uma linha em canvas (brilho + gradiente + varredura opcional) ---------- */
  function lineText(o) {
    var fs = o.fs, ls = (o.ls || 0) * fs, txt = String(o.text || ''), i, tot = 0, adv = [];
    setFont(measureCtx, o.wt, o.fam, fs);
    for (i = 0; i < txt.length; i++) { var c = txt.charAt(i), a = (c === ' ' ? fs * 0.3 : measureCtx.measureText(c).width) + ls; adv.push(a); tot += a; }
    tot = Math.max(1, tot - ls);
    var capH = measureCtx.measureText('H').actualBoundingBoxAscent || fs * 0.7, h = Math.ceil(fs * 1.25), base = h / 2 + capH / 2, pad = fs * 0.7;
    var w = document.createElement('span'); w.className = 'tx'; w.style.width = tot + 'rem'; w.style.height = h + 'rem';
    function put(ctx, fill) { var x = 0; setFont(ctx, o.wt, o.fam, fs); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill; for (var j = 0; j < txt.length; j++) { ctx.fillText(txt.charAt(j), x, base); x += adv[j]; } }
    function putStroke(ctx, style, lw) { var x = 0; setFont(ctx, o.wt, o.fam, fs); ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round'; ctx.lineWidth = lw; ctx.strokeStyle = style; for (var j = 0; j < txt.length; j++) { ctx.strokeText(txt.charAt(j), x, base); x += adv[j]; } }
    var gl = null;
    if (!o.noGlow) {
      gl = mk('gl', tot + 2 * pad, h + 2 * pad, function (ctx) {
        ctx.translate(pad, pad); var k = backScale(true), col = o.glow || EN;
        glowText(ctx, k, tot + 2 * pad + 80, 'rgba(' + col + ',' + (o.glowA == null ? 0.9 : o.glowA) + ')', fs * (o.glowR || 0.4), function () { put(ctx, '#fff'); });
      }, true);
      gl.style.left = gl.style.top = -pad + 'rem';
    }
    var bd = mk('bd', tot, h, function (ctx) {
      var g = ctx.createLinearGradient(0, base - capH, 0, base), st = o.grad || [[0, '#ffffff'], [1, '#ffe7ae']];
      st.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      if (o.outline) putStroke(ctx, o.outline.color, o.outline.w);
      put(ctx, g);
      if (o.rim) { var rg = ctx.createLinearGradient(0, base - capH, 0, base); rg.addColorStop(0, 'rgba(255,255,255,.95)'); rg.addColorStop(0.5, 'rgba(255,244,214,.3)'); rg.addColorStop(1, 'rgba(255,214,150,0)'); putStroke(ctx, rg, Math.max(1.1, fs * 0.04)); }
    });
    if (gl) w.appendChild(gl); w.appendChild(bd);
    if (o.sweep) {
      var hi = mk('hi', tot, h, function (ctx) { put(ctx, '#ffffff'); }); hi.style.animationDelay = (o.delay || 0) + 's'; w.appendChild(hi);
    }
    return { el: w, w: tot, h: h };
  }

  /* flutuação suave das letras (movimento sub-pixel: bordas sempre lisas) */
  var floatEls = [], floatT0 = performance.now();
  function startFloat(els) {
    floatEls = els.map(function (e) { return { e: e, d: parseFloat(e.style.getPropertyValue('--d')) || 0, id: (parseFloat(e.style.getPropertyValue('--id')) || 0.001) }; });
    floatT0 = performance.now();
    var vel = num(cfg.efeitos.velocidade, 1, 0.05, 6);
    var kA = 7 * num(cfg.efeitos.respiracao, 1, 0, 3), pxr = pxPerRem(), pxrT = performance.now();   // pxPerRem em cache: getComputedStyle a cada quadro forçava recálculo de estilo
    (function loop() {
      try {
        var t = (performance.now() - floatT0) / 1000 * vel; if (performance.now() - pxrT > 1000) { pxr = pxPerRem(); pxrT = performance.now(); } var A = kA * pxr;
        for (var i = 0; i < floatEls.length; i++) {
          var f = floatEls[i], tt = t - f.d - f.id;
          if (tt < 0) continue;
          var ph = 0.5 - 0.5 * Math.cos(2 * Math.PI * tt / 4.2);
          f.e.style.transform = 'translate3d(0,' + (-A * ph).toFixed(2) + 'px,0)';
        }
      } catch (e) {}
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- palavra grande (letra a letra, dourada) ---------- */
  function buildWord() {
    var T = cfg.texto, host = $('.t-word'), txt = String(T.destaque || ''), fs = num(T.tamanho, 164, 20, 500), fam = "'HKSaira',sans-serif";
    host.innerHTML = '';
    function layout(fs) {
      setFont(measureCtx, 800, fam, fs);
      var ls = fs * 0.012, adv = [], tot = 0;
      for (var i = 0; i < txt.length; i++) { var ch = txt.charAt(i), a = ch === ' ' ? fs * 0.28 : measureCtx.measureText(ch).width + ls; adv.push(a); tot += a; }
      return { ls: ls, adv: adv, tot: tot };
    }
    var maxW = num(T.larguraMax, 1100, 200, 1900), L = layout(fs);
    if (L.tot > maxW) { fs = fs * maxW / L.tot; L = layout(fs); }
    setFont(measureCtx, 800, fam, fs);
    var capH = measureCtx.measureText('H').actualBoundingBoxAscent || fs * 0.7;
    host.style.width = L.tot + 'rem'; host.style.height = fs + 'rem';
    var pad = fs * 0.15, gpad = fs * 0.5, x = 0, i;
    var base = fs / 2 + capH / 2, dep = Math.max(6, Math.round(fs * 0.05)), glows = [], bodies = [];
    var cTop = '#fffaf0', cMid = CO.ouroClaro, cGold = CO.ouro, cLow = mixC(A_GOLD, [184, 82, 12], 0.6), cBot = mixC(A_GOLD, [110, 38, 8], 0.85);
    for (i = 0; i < txt.length; i++) {
      var ch = txt.charAt(i), a = L.adv[i];
      if (ch === ' ') { x += a; continue; }
      (function (ch, a, x0, idx) {
        var w = document.createElement('div'); w.className = 'ch'; var wg = document.createElement('div'); wg.className = 'ch g';
        w.style.cssText = 'left:' + x0 + 'rem;width:' + a + 'rem;height:' + fs + 'rem;--d:' + (intro ? (1.9 + idx * 0.11) : 0).toFixed(2) + 's;--id:' + (intro ? '1s' : '.001s') + ';--sw:' + (idx * 0.19).toFixed(2) + 's';
        function skew(ctx, ox, oy) { ctx.translate(ox + a / 2, oy + fs / 2); ctx.transform(1, 0, SKEW, 1, 0, 0); ctx.translate(-a / 2, -fs / 2); }
        var gl = mk('gl', a + 2 * gpad, fs + 2 * gpad, function (ctx) {
          ctx.save(); skew(ctx, gpad, gpad); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic';
          var kk = backScale(true), off = a + 2 * gpad + 80;
          ctx.fillStyle = '#fff';
          glowText(ctx, kk, off, 'rgba(' + EN + ',.95)', fs * 0.22, function () { ctx.fillText(ch, L.ls / 2, base); ctx.fillText(ch, L.ls / 2, base); });
          glowText(ctx, kk, off, 'rgba(' + GOLD + ',.85)', fs * 0.06, function () { ctx.fillText(ch, L.ls / 2, base); });
          ctx.restore();
        }, true);
        gl.style.left = -gpad + 'rem'; gl.style.top = -gpad + 'rem';
        wg.style.cssText = w.style.cssText; wg.appendChild(gl);
        var bd = mk('bd', a + 2 * pad, fs + 2 * pad, function (ctx) {
          ctx.save(); skew(ctx, pad, pad); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
          var tx = L.ls / 2, dep2 = dep * 2;
          for (var k = dep2; k >= 1; k--) { var f = k / dep2; ctx.fillStyle = mixC([66, 30, 12], [26, 14, 58], f); ctx.fillText(ch, tx, base + k * 0.58); }
          var g = ctx.createLinearGradient(0, base - capH, 0, base);
          g.addColorStop(0, cTop); g.addColorStop(0.2, cMid); g.addColorStop(0.5, cGold); g.addColorStop(0.78, cLow); g.addColorStop(1, cBot);
          ctx.fillStyle = g; ctx.fillText(ch, tx, base);
          var sg = ctx.createLinearGradient(0, base - capH, 0, base);
          sg.addColorStop(0, 'rgba(255,255,255,.9)'); sg.addColorStop(0.5, 'rgba(255,240,205,.28)'); sg.addColorStop(1, 'rgba(255,214,150,0)');
          ctx.lineWidth = Math.max(1.2, fs * 0.007); ctx.strokeStyle = sg; ctx.strokeText(ch, tx, base);
          ctx.restore();
        });
        bd.style.left = -pad + 'rem'; bd.style.top = -pad + 'rem';
        var hi = mk('hi', a + 2 * pad, fs + 2 * pad, function (ctx) {
          ctx.save(); skew(ctx, pad, pad); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic';
          var g = ctx.createLinearGradient(0, base - capH, 0, base);
          g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(255,246,226,.92)'); g.addColorStop(1, 'rgba(255,224,170,.6)');
          ctx.fillStyle = g; ctx.fillText(ch, L.ls / 2, base); ctx.restore();
        });
        hi.style.left = -pad + 'rem'; hi.style.top = -pad + 'rem';
        w.appendChild(bd); w.appendChild(hi); glows.push(wg); bodies.push(w);
      })(ch, a, x, i);
      x += a;
    }
    glows.forEach(function (e) { host.appendChild(e); }); bodies.forEach(function (e) { host.appendChild(e); });
    startFloat(glows.concat(bodies));
    return { fs: fs, w: L.tot, capH: capH, dep: dep };
  }

  /* ---------- kicker, linha 2 e aviso da próxima live ---------- */
  function buildLines(wd) {
    var T = cfg.texto, topWord = num(T.y, 766, -200, 1200), capTop = topWord + wd.fs / 2 - wd.capH / 2, capBot = capTop + wd.capH;
    var K = T.kicker, S = T.linha2, P = T.proxima, subCenter = capBot + 56;
    // posição horizontal e vertical da palavra, do halo e do clarão
    var wx = (1920 - wd.w) / 2, wordEl = $('.t-word');
    wordEl.style.left = wx + 'rem'; wordEl.style.top = topWord + 'rem';
    var halo = $('.t-halo'); halo.style.left = (wx - 280) + 'rem'; halo.style.top = (topWord - wd.fs * 0.55) + 'rem'; halo.style.width = (wd.w + 560) + 'rem'; halo.style.height = (wd.fs * 2.1) + 'rem';
    var fl = $('.t-flare'); fl.style.left = (wx - 80) + 'rem'; fl.style.width = (wd.w + 160) + 'rem'; fl.style.top = (topWord + wd.fs / 2) + 'rem';
    if (intro) fl.style.setProperty('--d', '2.75s'); else fl.classList.add('hide');

    var kEl = $('#kicker'), kHost = $('.k-text', kEl);
    if (K && K.ativado !== false && K.texto) {
      var kf = num(K.tamanho, 24, 8, 120), kt = lineText({ text: String(K.texto), fam: "'HKBarlow',sans-serif", wt: 600, fs: kf, ls: 0.5, glow: GOLD, glowA: 0.7, glowR: 0.5, grad: [[0, '#fffaf0'], [1, CO.ouroClaro]], sweep: true, delay: 0.5 });
      kHost.appendChild(kt.el); kHost.style.width = kt.w + 'rem'; kHost.style.height = kt.h + 'rem';
      kEl.style.top = (capTop - 40 - kt.h / 2 + num(K.dy, 0, -600, 600)) + 'rem'; kEl.style.setProperty('--d', (intro ? 1.4 : 0) + 's');
    } else kEl.classList.add('hide');

    var sEl = $('#sub'), sHost = $('.s-text', sEl);
    if (S && S.ativado !== false && S.texto) {
      var sf = num(S.tamanho, 46, 8, 200), fam = "'HKSairaWide','HKSaira',sans-serif", txt = String(S.texto);
      var maxw = 1500 - 2 * 264;
      function tw(fs) { setFont(measureCtx, 600, fam, fs); var t = 0; for (var i = 0; i < txt.length; i++) t += (txt.charAt(i) === ' ' ? fs * 0.3 : measureCtx.measureText(txt.charAt(i)).width) + fs * 0.3; return t - fs * 0.3; }
      var tot = tw(sf); if (tot > maxw) sf = sf * maxw / tot;
      var st = lineText({ text: txt, fam: fam, wt: 600, fs: sf, ls: 0.3, glow: EN, glowA: 0.95, glowR: 0.3, grad: [[0, '#ffffff'], [0.55, '#fff3d6'], [1, CO.ouroClaro]], sweep: true, delay: 1.2 });
      sHost.appendChild(st.el); sHost.style.width = st.w + 'rem'; sHost.style.height = st.h + 'rem';
      subCenter = capBot + wd.dep * 0.6 + 40 + st.h / 2 + num(S.dy, 0, -600, 600); sEl.style.top = (subCenter - st.h / 2) + 'rem'; sEl.style.setProperty('--d', (intro ? 3.5 : 0) + 's');
      subCenter += st.h / 2;
    } else { sEl.classList.add('hide'); subCenter = capBot + 20; }

    var pEl = $('#proxima');
    if (P && P.ativado && P.texto) {
      var pf = num(P.tamanho, 24, 8, 120), pt = lineText({ text: String(P.texto), fam: "'HKBarlow',sans-serif", wt: 600, fs: pf, ls: 0.34, glow: EN, glowA: 0.8, glowR: 0.45, grad: [[0, '#ffffff'], [1, '#d8dcff']], sweep: true, delay: 2 });
      pEl.appendChild(pt.el); pEl.style.height = pt.h + 'rem'; pEl.style.top = (subCenter + 14 + num(P.dy, 0, -600, 600)) + 'rem'; pEl.style.setProperty('--d', (intro ? 3.9 : 0) + 's');
    } else pEl.classList.add('hide');
    return { x: wx, y: topWord, w: wd.w, fs: wd.fs, capTop: capTop, capH: wd.capH };
  }

  /* ---------- redes ---------- */
  var ICON = {
    tiktok: ['#25f4ee', 'M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z'],
    youtube: ['#ff3d4a', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'],
    twitch: ['#a970ff', 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z'],
    livepix: ['#3ee6a0', 'M4 3h5.2v13.6H20V21H4zM14 3h6v6h-6z']
  };
  function setupSocials() {
    var R = cfg.redes, box = $('#redes'), L = R.lista || [], es = num(R.escala, 1, 0.4, 3), RE = R.efeitos || {};
    if (!R.ativadas || !L.length) { box.classList.add('hide'); return; }
    var st = box.style;
    st.setProperty('--k-rbri', String(num(RE.brilho, 1, 0, 3))); st.setProperty('--k-rref', String(Math.min(1, num(RE.reflexo, 1, 0, 3)))); st.setProperty('--k-rest', String(Math.min(1, num(RE.estrelas, 1, 0, 3))));
    st.setProperty('--k-rlamp', String(num(RE.lampejo, 1, 0, 3))); st.setProperty('--k-rflut', String(num(RE.flutuacao, 1, 0, 3)));
    var linha = String(R.disposicao).toLowerCase() === 'linha', gap = num(R.espacamento, 84, 20, 400), y0 = num(R.y, 236, 0, 1080), x0 = num(R.x, 64, -200, 1900);
    var isz = 44 * es, nf = 15 * es, uf = 30 * es, host = box;
    if (linha) { box.className = 'modo-linha'; host = document.createElement('div'); host.className = 'row'; host.style.top = y0 + 'rem'; host.style.gap = (gap * 0.8) + 'rem'; box.appendChild(host); }
    else box.className = 'modo-coluna';
    L.forEach(function (r, i) {
      var key = String(r.rede || '').toLowerCase(), ic = ICON[key] || ICON.livepix, user = String(r.usuario || '').replace(/^@+/, ''), acc = ic[0], accA = hexRgbA(acc, [255, 255, 255]);
      var light = mixC(accA, [255, 255, 255], 0.55), d = (intro ? 4.0 : 0) + i * 0.18, it = document.createElement('div');
      it.className = 'rede' + (linha ? '' : ' rev'); it.style.setProperty('--d', d.toFixed(2) + 's'); it.style.setProperty('--sd', (i * 0.9).toFixed(1) + 's'); it.style.setProperty('--ac', acc);
      it.style.setProperty('--ra', mixC(accA, [255, 255, 255], 0.35).replace(/[^\d,]/g, ''));
      it.style.gap = (14 * es) + 'rem';
      if (!linha) { it.style.right = x0 + 'rem'; it.style.top = (y0 + i * gap) + 'rem'; }
      var ico = document.createElement('div'); ico.className = 'rd-icon'; ico.style.width = ico.style.height = isz + 'rem';
      ico.innerHTML =
        '<svg class="g-b" viewBox="0 0 24 24" aria-hidden="true"><path fill="' + acc + '" d="' + ic[1] + '"/></svg>' +
        '<svg class="g-c" viewBox="0 0 24 24" aria-hidden="true"><path fill="' + light + '" d="' + ic[1] + '"/></svg>' +
        '<svg class="g-f" viewBox="0 0 24 24" aria-hidden="true"><defs>' +
        '<linearGradient id="gA' + i + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="' + light + '"/><stop offset="1" stop-color="' + acc + '"/></linearGradient>' +
        '<linearGradient id="gS' + i + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>' +
        '<clipPath id="cP' + i + '"><path d="' + ic[1] + '"/></clipPath></defs>' +
        '<path d="' + ic[1] + '" fill="url(#gA' + i + ')" stroke="#fff" stroke-opacity=".55" stroke-width=".3" stroke-linejoin="round"/>' +
        '<g clip-path="url(#cP' + i + ')"><g class="sh"><rect x="-8" y="-4" width="6" height="32" fill="url(#gS' + i + ')" transform="skewX(-18)"/></g></g></svg>' +
        '<div class="st" style="left:80%;top:12%"><i></i><i></i></div><i class="fx-l"></i>';
      var tb = document.createElement('div'); tb.className = 'rd-t'; tb.style.paddingBottom = (10 * es) + 'rem'; tb.style.gap = (3 * es) + 'rem';
      var sn = document.createElement('span'), su = document.createElement('span'), ac = document.createElement('i'); ac.className = 'acc';
      sn.className = 'tn'; su.className = 'tu';
      var tn = lineText({ text: String(r.nome || key).toUpperCase(), fam: "'HKBarlow',sans-serif", wt: 600, fs: nf, ls: 0.38, noGlow: true, grad: [[0, '#fff6e0'], [1, CO.ouroClaro]] });
      // HYAKKIZIN1: metal claro com contorno escuro, reflexo fino no topo, brilho suave na cor da rede e varredura de luz
      var tu = lineText({ text: user, fam: "'HKSaira',sans-serif", wt: 800, fs: uf, ls: 0.05, glow: acc.replace('#', '') ? accA.join(',') : EN, glowA: 0.55, glowR: 0.34,
        outline: { w: Math.max(2.2, uf * 0.09), color: 'rgba(8,5,20,.8)' }, rim: true,
        grad: [[0, '#ffffff'], [0.42, '#fff3d4'], [0.6, CO.ouroClaro], [1, mixC(A_GOLD, accA, 0.35)]], sweep: true, delay: i * 0.9 });
      sn.appendChild(tn.el); su.appendChild(tu.el); sn.style.width = tn.w + 'rem'; sn.style.height = tn.h + 'rem'; su.style.width = tu.w + 'rem'; su.style.height = tu.h + 'rem';
      tb.appendChild(sn); tb.appendChild(su); tb.appendChild(ac);
      it.appendChild(ico); it.appendChild(tb); host.appendChild(it);
    });
  }

  /* ---------- marca d'água ---------- */
  function setupMarca() {
    var M = cfg.marca, el = $('#marca');
    if (!M.ativada) { el.classList.add('hide'); return; }
    var t = $('.m-t'); t.innerHTML = '';
    var fs = num(M.tamanho, 21, 8, 100), mt = lineText({ text: String(M.texto || ''), fam: "'HKBarlow',sans-serif", wt: 600, fs: fs, ls: 0.5, glow: GOLD, glowA: 0.55, glowR: 0.3, grad: [[0, '#fffaf0'], [1, CO.ouroClaro]], sweep: true, delay: 0 });
    t.appendChild(mt.el); t.style.width = mt.w + 'rem'; t.style.height = mt.h + 'rem';
    el.style.top = (num(M.y, 1046, 0, 1080) - mt.h / 2) + 'rem';
    el.style.setProperty('--d', (intro ? 4.8 : 0) + 's');
    if (!num(M.brilho, 1, 0, 3)) el.classList.add('no-glow');
  }

  function start() {
    try { applyTheme(); applyImages(); fit(); } catch (e) {}
    if (!intro) art.classList.add('no-intro');
    var wd = null, geo = null;
    try { var wsel = String(cfg.texto.destaque || '') ? buildWord() : null; wd = wsel || { fs: num(cfg.texto.tamanho, 164, 20, 500), w: 0, capH: 100, dep: 8 }; if (!wsel) $('.t-word').classList.add('hide'); } catch (e) {}
    try { if (wd) geo = buildLines(wd); } catch (e) {}
    try { setupSocials(); } catch (e) {}
    try { setupMarca(); } catch (e) {}
    var fxo = null;
    try { fxo = window.ENCFX && window.ENCFX.init({ cfg: cfg, art: art, intro: intro, title: wd && wd.w ? geo : null }); } catch (e) {}
    if (fxo && intro && geo && wd && wd.w) setTimeout(function () { try { fxo.slam(1); var fl = $('.l-flash'); fl.classList.add('go'); } catch (e) {} }, 2800);
    var rt; window.addEventListener('resize', function () { fit(); clearTimeout(rt); rt = setTimeout(function () { fit(); repaintAll(); if (fxo && fxo.resize) fxo.resize(); }, 120); });
    window.addEventListener('error', function (ev) { try { ev.preventDefault(); } catch (e) {} return true; });
  }

  var fams = ["800 100px HKSaira", "600 100px HKSairaWide", "600 20px HKBarlow"], done = false;
  function go() { if (done) return; done = true; start(); }
  try {
    if (document.fonts && document.fonts.load) {
      Promise.all(fams.map(function (f) { return document.fonts.load(f, 'ÁÇ0123'); })).then(go, go);
      setTimeout(go, 1500);
    } else go();
  } catch (e) { go(); }
})();
