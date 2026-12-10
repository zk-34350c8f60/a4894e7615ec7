/* Monta o texto, o cronómetro, as redes e a marca d'água a partir do config.js.
   O texto grande é desenhado em canvas com supersampling (bordas lisas, sem serrilhado).
   Qualquer falha é silenciosa (nada de erros no ecrã). */
(function () {
  'use strict';
  var D = {
    texto: { destaque: 'STREAM', linha2: 'JÁ VAI COMEÇAR', larguraMax: 980, tamanho: 236, tamanhoLinha2: 54 },
    contagem: { ativada: true, minutos: 5, segundos: 0, modo: 'duracao', horaInicio: '20:00', formato: 'auto', rotulo: 'COMEÇA EM', rotuloFim: '', esconderNoFim: false, barraProgresso: true, glitch: { ativado: true, intensidade: 1, duracao: 1.4, intervalo: 2.6 } },
    redes: { ativadas: true, disposicao: 'laterais', lista: [
      { rede: 'tiktok', nome: 'TIKTOK', usuario: 'HYAKKIZIN1' }, { rede: 'youtube', nome: 'YOUTUBE', usuario: 'HYAKKIZIN1' },
      { rede: 'twitch', nome: 'TWITCH', usuario: 'HYAKKIZIN1' }, { rede: 'livepix', nome: 'LIVEPIX', usuario: 'HYAKKIZIN1' }] },
    marca: { ativada: true, texto: 'MADE BY HYAKKIZIN', opacidade: 0.95, brilho: 1 },
    cores: { principal: '#3fa9ff', claro: '#bfe8ff', destaque: '#7ff0ff' },
    efeitos: { respiracao: 1, braco: 1, brilhoArmadura: 1, raios: 1, nevoa: 1, particulas: 1, energiaLateral: 1, relampagos: 1, relampagoGrande: true, intervaloRelampago: 9, vinheta: 1, intro: true },
    imagens: { fundo: 'img/fundo.jpg', corpo: 'img/zed-corpo.webp', braco: 'img/zed-braco.webp', brilho: 'img/zed-brilho.webp', bloom: 'img/zed-bloom.webp', nevoaA: 'img/neblina-a.webp', nevoaB: 'img/neblina-b.webp', sombra: 'img/zed-sombra.webp', nevoaBorda: 'img/zed-nevoa-borda.webp' }
  };
  function merge(a, b) {
    var o = {}, k; for (k in a) o[k] = a[k];
    if (b && typeof b === 'object') for (k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) o[k] = merge(a[k], b[k]); else o[k] = b[k];
    }
    return o;
  }
  var cfg = merge(D, window.SS_CONFIG || {});
  var qs = {}; try { location.search.replace(/^\?/, '').split('&').forEach(function (p) { var s = p.split('='); if (s[0]) qs[s[0]] = decodeURIComponent(s[1] || ''); }); } catch (e) {}
  var art = document.getElementById('art'), root = document.documentElement;
  var $ = function (s, r) { return (r || art).querySelector(s); };
  var intro = cfg.efeitos.intro !== false && !qs.t;
  var SKEW = Math.tan(-9 * Math.PI / 180);

  function hexRgb(h, d) { try { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return d; return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); } catch (e) { return d; } }
  var BLUE = hexRgb(cfg.cores.principal, '63,169,255'), ICE = hexRgb(cfg.cores.claro, '191,232,255'), CY = hexRgb(cfg.cores.destaque, '127,240,255');

  function applyTheme() {
    var c = cfg.cores, st = root.style;
    st.setProperty('--blue', c.principal); st.setProperty('--ice', c.claro); st.setProperty('--cyan', c.destaque);
    st.setProperty('--blue-rgb', BLUE); st.setProperty('--ice-rgb', ICE); st.setProperty('--cyan-rgb', CY);
    var e = cfg.efeitos;
    st.setProperty('--k-resp', e.respiracao); st.setProperty('--k-braco', e.braco); st.setProperty('--k-brilho', e.brilhoArmadura);
    st.setProperty('--k-raios', e.raios); st.setProperty('--k-nevoa', e.nevoa); st.setProperty('--k-vig', e.vinheta);
    var pr = cfg.protecaoOmbro || {}; st.setProperty('--k-prot', pr.ativada === false ? 0 : (pr.intensidade == null ? 1 : pr.intensidade)); st.setProperty('--k-nb', pr.ativada === false ? 0 : (pr.nevoaBorda == null ? 1 : pr.nevoaBorda));
    st.setProperty('--mo', cfg.marca.opacidade); st.setProperty('--k-marca', cfg.marca.brilho == null ? 1 : cfg.marca.brilho);
  }
  function applyImages() {
    var im = cfg.imagens, i, n = art.querySelectorAll('[data-img]');
    for (i = 0; i < n.length; i++) {
      var src = im[n[i].getAttribute('data-img')]; if (!src) continue;
      if (n[i].tagName === 'IMG') { n[i].onerror = function () { this.style.visibility = 'hidden'; }; n[i].src = src; }
      else n[i].style.backgroundImage = "url('" + src + "')";
    }
  }
  function fit() {
    var w = window.innerWidth || root.clientWidth, h = window.innerHeight || root.clientHeight;
    root.style.fontSize = Math.max(w / 1920, h / 1080) + 'px';
  }

  /* ================= canvas de texto (supersampling) ================= */
  var reg = [];
  function pxPerRem() { return parseFloat(getComputedStyle(root).fontSize) || 1; }
  function backScale(low) {
    var rs = pxPerRem() * Math.min(window.devicePixelRatio || 1, 2);
    var ss = Math.max(1, Math.min(3, Math.round((cfg.texto && cfg.texto.suavizacao) || 2)));
    return low ? Math.max(0.5, rs * 0.5) : rs * ss;   // 1 = um pixel do canvas por pixel do ecrã (sem redução = sem degraus)
  }
  // brilho SEM desenhar a letra por baixo (só a sombra): evita contornos serrilhados/azulados atrás do texto
  function glowText(ctx, k, offCss, color, blur, fn) {
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur * k; ctx.shadowOffsetX = offCss * k; ctx.translate(-offCss, 0);
    fn(); ctx.restore();
  }
  // cria <canvas> com tamanho css em "rem" (px da arte); draw(ctx) desenha em unidades da arte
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
      c.style.width = (c.width / k) + 'rem'; c.style.height = (c.height / k) + 'rem';   // mapeamento exato 1:1 em pixels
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
    if (!o.noGlow) {
      var gl = mk('gl', tot + 2 * pad, h + 2 * pad, function (ctx) {
        ctx.translate(pad, pad); var k = backScale(true), col = o.glow || BLUE;
        glowText(ctx, k, tot + 2 * pad + 80, 'rgba(' + col + ',' + (o.glowA == null ? 0.9 : o.glowA) + ')', fs * (o.glowR || 0.4), function () { put(ctx, '#fff'); });
      }, true);
      gl.style.left = gl.style.top = -pad + 'rem';
    }
    var bd = mk('bd', tot, h, function (ctx) {
      var g = ctx.createLinearGradient(0, base - capH, 0, base), st = o.grad || [[0, '#ffffff'], [1, '#bfe8ff']];
      st.forEach(function (s) { g.addColorStop(s[0], s[1]); }); put(ctx, g);
    });
    if (gl) w.appendChild(gl); w.appendChild(bd);
    if (o.sweep) {
      var hi = mk('hi', tot, h, function (ctx) { put(ctx, '#ffffff'); }); hi.style.animationDelay = (o.delay || 0) + 's'; w.appendChild(hi);
    }
    return w;
  }

  /* flutuação das letras em passos de pixel inteiro (nunca em meio pixel => bordas sempre nítidas) */
  var floatEls = [], floatT0 = performance.now();
  function startFloat(els) {
    floatEls = els.map(function (e) { return { e: e, d: parseFloat(e.style.getPropertyValue('--d')) || 0, id: (parseFloat(e.style.getPropertyValue('--id')) || 0.001) }; });
    floatT0 = performance.now();
    (function loop() {
      try {
        var t = (performance.now() - floatT0) / 1000, A = 9 * (cfg.efeitos.respiracao == null ? 1 : cfg.efeitos.respiracao) * pxPerRem();
        for (var i = 0; i < floatEls.length; i++) {
          var f = floatEls[i], tt = t - f.d - f.id;
          if (tt < 0) { continue; }
          var ph = 0.5 - 0.5 * Math.cos(2 * Math.PI * tt / 3.4);
          f.e.style.transform = 'translate3d(0,' + (-A * ph).toFixed(2) + 'px,0)';
        }
      } catch (e) {}
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- palavra grande (letra a letra) ---------- */
  function buildWord() {
    var T = cfg.texto, host = $('.t-word'), txt = String(T.destaque || ''), fs = T.tamanho, fam = "'HKSaira',sans-serif";
    host.innerHTML = '';
    function layout(fs) {
      setFont(measureCtx, 800, fam, fs);
      var ls = fs * 0.012, adv = [], tot = 0;
      for (var i = 0; i < txt.length; i++) { var ch = txt.charAt(i), a = ch === ' ' ? fs * 0.28 : measureCtx.measureText(ch).width + ls; adv.push(a); tot += a; }
      return { ls: ls, adv: adv, tot: tot };
    }
    var L = layout(fs);
    if (L.tot > (T.larguraMax || 980)) { fs = fs * (T.larguraMax || 980) / L.tot; L = layout(fs); }
    setFont(measureCtx, 800, fam, fs);
    var capH = measureCtx.measureText('H').actualBoundingBoxAscent || fs * 0.7;
    host.style.width = L.tot + 'rem'; host.style.height = fs + 'rem';
    var pad = fs * 0.15, gpad = fs * 0.5, x = 0, i;
    var base = fs / 2 + capH / 2, dep = Math.max(6, Math.round(fs * 0.05)), glows = [], bodies = [];
    for (i = 0; i < txt.length; i++) {
      var ch = txt.charAt(i), a = L.adv[i];
      if (ch === ' ') { x += a; continue; }
      (function (ch, a, x0, idx) {
        var w = document.createElement('div'); w.className = 'ch'; var wg = document.createElement('div'); wg.className = 'ch g';
        w.style.cssText = 'left:' + x0 + 'rem;width:' + a + 'rem;height:' + fs + 'rem;--d:' + (intro ? (1.7 + idx * 0.11) : 0).toFixed(2) + 's;--id:' + (intro ? '1s' : '.001s') + ';--sw:' + (idx * 0.17).toFixed(2) + 's';
        function skew(ctx, ox, oy) { ctx.translate(ox + a / 2, oy + fs / 2); ctx.transform(1, 0, SKEW, 1, 0, 0); ctx.translate(-a / 2, -fs / 2); }
        var gl = mk('gl', a + 2 * gpad, fs + 2 * gpad, function (ctx) {
          ctx.save(); skew(ctx, gpad, gpad); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic';
          var kk = backScale(true), off = a + 2 * gpad + 80;
          ctx.fillStyle = '#fff';
          glowText(ctx, kk, off, 'rgba(' + BLUE + ',.95)', fs * 0.2, function () { ctx.fillText(ch, L.ls / 2, base); ctx.fillText(ch, L.ls / 2, base); });
          glowText(ctx, kk, off, 'rgba(' + ICE + ',.9)', fs * 0.05, function () { ctx.fillText(ch, L.ls / 2, base); });
          ctx.restore();
        }, true);
        gl.style.left = -gpad + 'rem'; gl.style.top = -gpad + 'rem';
        wg.style.cssText = w.style.cssText; wg.appendChild(gl);
        var bd = mk('bd', a + 2 * pad, fs + 2 * pad, function (ctx) {
          ctx.save(); skew(ctx, pad, pad); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic'; ctx.lineJoin = 'round';
          var tx = L.ls / 2;
          var dep2 = dep * 2; for (var k = dep2; k >= 1; k--) { var f = k / dep2; ctx.fillStyle = 'rgb(' + Math.round(10 + 2 * (1 - f)) + ',' + Math.round(48 - 28 * f) + ',' + Math.round(124 - 62 * f) + ')'; ctx.fillText(ch, tx, base + k * 0.58); }
          var g = ctx.createLinearGradient(0, base - capH, 0, base);
          g.addColorStop(0, '#ffffff'); g.addColorStop(0.2, '#eaf8ff'); g.addColorStop(0.46, '#9fd8ff'); g.addColorStop(0.72, '#3f9bff'); g.addColorStop(1, '#1f55d6');
          ctx.fillStyle = g; ctx.fillText(ch, tx, base);
          var sg = ctx.createLinearGradient(0, base - capH, 0, base);
          sg.addColorStop(0, 'rgba(255,255,255,.85)'); sg.addColorStop(0.5, 'rgba(210,238,255,.25)'); sg.addColorStop(1, 'rgba(150,200,255,0)');
          ctx.lineWidth = Math.max(1.2, fs * 0.007); ctx.strokeStyle = sg; ctx.strokeText(ch, tx, base);
          ctx.restore();
        });
        bd.style.left = -pad + 'rem'; bd.style.top = -pad + 'rem';
        var hi = mk('hi', a + 2 * pad, fs + 2 * pad, function (ctx) {
          ctx.save(); skew(ctx, pad, pad); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic';
          var g = ctx.createLinearGradient(0, base - capH, 0, base);
          g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.6, 'rgba(230,246,255,.9)'); g.addColorStop(1, 'rgba(170,215,255,.55)');
          ctx.fillStyle = g; ctx.fillText(ch, tx0(), base); ctx.restore();
          function tx0() { return L.ls / 2; }
        });
        hi.style.left = -pad + 'rem'; hi.style.top = -pad + 'rem';
        w.appendChild(bd); w.appendChild(hi); glows.push(wg); bodies.push(w);
      })(ch, a, x, i);
      x += a;
    }
    glows.forEach(function (e) { host.appendChild(e); }); bodies.forEach(function (e) { host.appendChild(e); });
    startFloat(glows.concat(bodies));
    return { fs: fs, w: L.tot };
  }

  /* ---------- linha 2 ---------- */
  function buildSub() {
    var T = cfg.texto, host = $('.t-sub-text'), txt = String(T.linha2 || ''), fs = T.tamanhoLinha2 || 54, fam = "'HKSairaWide','HKSaira',sans-serif";
    host.innerHTML = '';
    if (!txt) { $('.t-sub').classList.add('hide'); return; }
    var maxw = 1500 - 2 * 264;
    function lay(fs) { setFont(measureCtx, 600, fam, fs); var ls = fs * 0.3, adv = [], tot = 0; for (var i = 0; i < txt.length; i++) { var c = txt.charAt(i), a = (c === ' ' ? fs * 0.3 : measureCtx.measureText(c).width) + ls; adv.push(a); tot += a; } return { ls: ls, adv: adv, tot: tot - ls }; }
    var L = lay(fs); if (L.tot > maxw) { fs = fs * maxw / L.tot; L = lay(fs); }
    setFont(measureCtx, 600, fam, fs);
    var capH = measureCtx.measureText('H').actualBoundingBoxAscent || fs * 0.7, pad = fs * 0.5, h = fs * 1.1, base = h / 2 + capH / 2;
    host.style.width = L.tot + 'rem'; host.style.height = h + 'rem';
    function put(ctx, fill) { var x = 0; setFont(ctx, 600, fam, fs); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill; for (var i = 0; i < txt.length; i++) { ctx.fillText(txt.charAt(i), x, base); x += L.adv[i]; } }
    var gl = mk('gl', L.tot + 2 * pad, h + 2 * pad, function (ctx) {
      ctx.translate(pad, pad); var k = backScale(true);
      glowText(ctx, k, L.tot + 2 * pad + 80, 'rgba(' + BLUE + ',.95)', fs * 0.28, function () { put(ctx, '#fff'); put(ctx, '#fff'); });
    }, true);
    gl.style.left = -pad + 'rem'; gl.style.top = -pad + 'rem';
    var bd = mk('bd', L.tot, h, function (ctx) {
      var g = ctx.createLinearGradient(0, base - capH, 0, base); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#d6f0ff'); g.addColorStop(1, '#8ccaff'); put(ctx, g);
    });
    host.appendChild(gl); host.appendChild(bd);
    host.style.setProperty('--d', (intro ? 3.0 : 0) + 's');
    var lns = art.querySelectorAll('.ln'); for (var i = 0; i < lns.length; i++) lns[i].style.setProperty('--d', ((intro ? 3.0 : 0) + 0.2) + 's');
  }

  /* ---------- cronómetro ---------- */
  var cd = { end: 0, total: 1, el: null, digitsEl: null, parts: [], str: '', done: false, fs: 84 };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function digitCanvas(ch) {
    var fs = cd.fs, fam = "'HKSaira',sans-serif", dw = cd.dw, p = fs * 0.3, base = fs / 2 + cd.capH / 2;
    return mk('gc', dw + 2 * p, fs + 2 * p, function (ctx) {
      ctx.translate(p, p); setFont(ctx, 800, fam, fs); ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'center';
      var k = backScale(false);
      ctx.fillStyle = '#fff';
      glowText(ctx, k, dw + 2 * p + 80, 'rgba(' + BLUE + ',.95)', fs * 0.16, function () { ctx.fillText(ch, dw / 2, base); });
      var g = ctx.createLinearGradient(0, base - cd.capH, 0, base); g.addColorStop(0, '#ffffff'); g.addColorStop(0.55, '#d8f1ff'); g.addColorStop(1, '#8fcdff');
      ctx.fillStyle = g; ctx.fillText(ch, dw / 2, base);
    });
  }
  function colonCanvas() {
    var fs = cd.fs, w = fs * 0.34, p = fs * 0.3, cy = fs / 2;
    return mk('gc', w + 2 * p, fs + 2 * p, function (ctx) {
      ctx.translate(p, p); var r = fs * 0.045, k = backScale(false);
      [cy - fs * 0.13, cy + fs * 0.13].forEach(function (y) {
        ctx.fillStyle = '#fff'; glowText(ctx, k, w + 2 * p + 80, 'rgba(' + BLUE + ',1)', fs * 0.14, function () { ctx.beginPath(); ctx.arc(w / 2, y, r, 0, 6.2832); ctx.fill(); });
        ctx.beginPath(); ctx.arc(w / 2, y, r, 0, 6.2832); ctx.fillStyle = 'rgb(' + CY + ')'; ctx.fill();
      });
    });
  }
  function setRotulo(t) {
    var host = $('.cd-rotulo'); host.innerHTML = '';
    if (!t) return;
    host.appendChild(lineText({ text: t, fam: "'HKBarlow',sans-serif", wt: 600, fs: 19, ls: 0.42, glow: BLUE, glowR: 0.5, grad: [[0, '#ffffff'], [1, '#c6e9ff']], sweep: true, delay: 1 }));
  }
  function setupCountdown() {
    var C = cfg.contagem, el = $('#contagem');
    cd.el = el;
    if (!C.ativada) { el.classList.add('hide'); return; }
    setRotulo(C.rotulo || ''); if (!C.rotulo) $('.cd-rot').classList.add('hide');
    if (C.barraProgresso === false) el.classList.add('no-bar');
    el.style.setProperty('--d', (intro ? 3.4 : 0) + 's');
    cd.digitsEl = $('.cd-digits');
    setFont(measureCtx, 800, "'HKSaira',sans-serif", cd.fs);
    cd.capH = measureCtx.measureText('0').actualBoundingBoxAscent || cd.fs * 0.7;
    cd.dw = cd.fs * 0.64;
    var now = Date.now(), mins = parseFloat(qs.min != null ? qs.min : C.minutos), secs = parseFloat(qs.sec != null ? qs.sec : C.segundos);
    if (isNaN(mins)) mins = 5; if (isNaN(secs)) secs = 0;
    if (String(C.modo).toLowerCase() === 'horario') {
      var m = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(String(C.horaInicio || '').trim()), t = new Date();
      if (m) { t.setHours(+m[1], +m[2], +(m[3] || 0), 0); if (t.getTime() <= now) t.setDate(t.getDate() + 1); cd.end = t.getTime(); }
      else cd.end = now + 300000;
      cd.wall = true; cd.total = Math.max(1000, cd.end - now);
    } else {
      // tempo medido com relógio monotónico: começa a contar quando o cronómetro aparece (depois da entrada)
      cd.total = Math.max(1000, (mins * 60 + secs) * 1000); cd.endPerf = performance.now() + (intro ? 4300 : 0) + cd.total;
    }
    tick(); setInterval(tick, 200);
    (function loop() { tick(); requestAnimationFrame(loop); })();
  }
  function fmt(sec) {
    var f = String(cfg.contagem.formato || 'auto').toLowerCase(), h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
    if (f === 'hh:mm:ss' || (f === 'auto' && h > 0)) return pad2(h) + ':' + pad2(m) + ':' + pad2(s);
    return pad2(Math.floor(sec / 60)) + ':' + pad2(s);
  }

  /* ---------- glitch no 00:00 ---------- */
  function tint(src, col) {
    var c = document.createElement('canvas'); c.width = src.width; c.height = src.height; c.className = src.className.replace(/\b(in|out)\b/g, '').trim(); c.style.cssText = src.style.cssText;
    var x = c.getContext('2d'); x.drawImage(src, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); return c;
  }
  function buildGlitchLayers() {
    var de = cd.digitsEl; de.querySelectorAll('.cd-gl').forEach(function (n) { n.parentNode.removeChild(n); });
    [['g1', 'rgb(0,255,236)'], ['g2', 'rgb(255,48,110)']].forEach(function (g) {
      var L = document.createElement('div'); L.className = 'cd-gl ' + g[0];
      cd.parts.forEach(function (p) {
        var s = p.cloneNode(false), cv = p.querySelector('canvas:not(.out)'); s.className = p.className; s.removeAttribute('id');
        if (cv) s.appendChild(tint(cv, g[1])); L.appendChild(s);
      });
      de.appendChild(L);
    });
  }
  function startGlitch() {
    try {
      var G = cfg.contagem.glitch || {}; if (G.ativado === false) return;
      cd.el.style.setProperty('--gk', G.intensidade == null ? 1 : G.intensidade);
      var dur = Math.max(0.4, G.duracao || 1.4) * 1000, gap = Math.max(0.4, G.intervalo == null ? 2.6 : G.intervalo) * 1000;
      function burst() { buildGlitchLayers(); cd.el.classList.add('glitch'); setTimeout(function () { cd.el.classList.remove('glitch'); }, dur); }
      setTimeout(burst, 350); setInterval(burst, dur + gap);
    } catch (e) {}
  }

  function mkSlot(c) {
    var sp = document.createElement('span');
    if (c === ':') { sp.className = 'co'; sp.style.width = cd.fs * 0.34 + 'rem'; sp.style.height = cd.fs + 'rem'; var cv = colonCanvas(); cv.style.left = -cd.fs * 0.3 + 'rem'; cv.style.top = -cd.fs * 0.3 + 'rem'; sp.appendChild(cv); }
    else { sp.className = 'dg'; sp.style.width = cd.dw + 'rem'; sp.style.height = cd.fs + 'rem'; var b = digitCanvas(c); b.style.left = b.style.top = -cd.fs * 0.3 + 'rem'; b.style.left = -cd.fs * 0.3 + 'rem'; sp.appendChild(b); }
    return sp;
  }
  function tick() {
    try {
      var rem = cd.wall ? cd.end - Date.now() : cd.endPerf - performance.now(); rem = Math.max(0, Math.min(cd.total, rem)); var sec = Math.ceil(rem / 1000);
      cd.el.style.setProperty('--p', (rem / cd.total).toFixed(4));
      if (rem <= 0 && !cd.done) {
        cd.done = true; cd.el.classList.add('is-done');
        if (cfg.contagem.rotuloFim) { setRotulo(cfg.contagem.rotuloFim); $('.cd-rot').classList.remove('hide'); }
        if (cfg.contagem.esconderNoFim) cd.el.classList.add('fim-out');
        startGlitch();
      }
      var s = fmt(sec); if (s === cd.str) return;
      var old = cd.str; cd.str = s;
      var de = cd.digitsEl;
      if (old.length !== s.length || !cd.parts.length) {
        de.innerHTML = ''; cd.parts = [];
        for (var i = 0; i < s.length; i++) { var sp = mkSlot(s.charAt(i)); de.appendChild(sp); cd.parts.push(sp); }
        return;
      }
      for (var j = 0; j < s.length; j++) {
        if (s.charAt(j) === old.charAt(j) || s.charAt(j) === ':') continue;
        var dg = cd.parts[j], oldB = dg.querySelector('canvas'), nb = digitCanvas(s.charAt(j));
        nb.style.left = nb.style.top = -cd.fs * 0.3 + 'rem'; nb.className += ' in'; dg.appendChild(nb);
        if (oldB && oldB.parentNode) oldB.parentNode.removeChild(oldB);
      }
    } catch (e) {}
  }

  /* ---------- redes ---------- */
  function esc(t) { return String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  var ICON = {
    tiktok: ['#25f4ee', 'M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z'],
    youtube: ['#ff3d4a', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z'],
    twitch: ['#a970ff', 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z'],
    livepix: ['#3ee6a0', 'M4 3h5.2v13.6H20V21H4zM14 3h6v6h-6z']
  };
  function itemHtml(r, i, side) {
    var key = String(r.rede || '').toLowerCase(), ic = ICON[key] || ICON.livepix, user = String(r.usuario || '').replace(/^@+/, '');
    var d = (intro ? 3.8 : 0) + i * 0.16;
    return '<div class="rede ' + side + '" style="--d:' + d.toFixed(2) + 's;--sd:' + (i * 0.8).toFixed(1) + 's;--ac:' + ic[0] + '">' +
      '<div class="rd-icon"><svg class="ring" viewBox="0 0 56 56" aria-hidden="true"><circle class="r-b" cx="28" cy="28" r="25"/><circle class="r-r" cx="28" cy="28" r="25" pathLength="100"/></svg>' +
      '<svg class="gl" viewBox="0 0 24 24" aria-hidden="true"><path d="' + ic[1] + '"/></svg></div>' +
      '<div class="rd-t"><span class="slot-n"></span><span class="slot-u"></span><i class="acc"></i></div></div>';
  }
  function setupSocials() {
    var R = cfg.redes, box = $('#redes'), L = R.lista || [];
    if (!R.ativadas || !L.length) { box.classList.add('hide'); return; }
    var html = '';
    if (String(R.disposicao).toLowerCase() === 'linha') {
      box.className = 'modo-linha';
      html = '<div class="row">' + L.map(function (r, i) { return itemHtml(r, i, 'side-l'); }).join('') + '</div>';
    } else {
      box.className = 'modo-lat';
      var half = Math.ceil(L.length / 2);
      html = '<div class="col cl">' + L.slice(0, half).map(function (r, i) { return itemHtml(r, i, 'side-l'); }).join('') + '</div>' +
             '<div class="col cr">' + L.slice(half).map(function (r, i) { return itemHtml(r, i + half, 'side-r'); }).join('') + '</div>';
    }
    box.innerHTML = html;
    var items = box.querySelectorAll('.rede'), order = [];
    if (box.className === 'modo-linha') order = L.slice(); else { var hf = Math.ceil(L.length / 2); order = L.slice(0, hf).concat(L.slice(hf)); }
    for (var i = 0; i < items.length; i++) {
      var r = order[i] || {}, key = String(r.rede || '').toLowerCase(), user = String(r.usuario || '').replace(/^@+/, '');
      items[i].querySelector('.slot-n').appendChild(lineText({ text: String(r.nome || key).toUpperCase(), fam: "'HKBarlow',sans-serif", wt: 600, fs: 15, ls: 0.38, noGlow: true, grad: [[0, '#f4fbff'], [1, '#c4e3ff']] }));
      items[i].querySelector('.slot-u').appendChild(lineText({ text: user, fam: "'HKSaira',sans-serif", wt: 800, fs: 29, ls: 0.05, noGlow: true, grad: [[0, '#ffffff'], [0.55, '#eaf6ff'], [1, '#bfe0ff']], sweep: true, delay: i * 0.9 }));
    }
  }

  function setupMarca() {
    var M = cfg.marca, el = $('#marca');
    if (!M.ativada) { el.classList.add('hide'); return; }
    var t = $('.m-t'); t.innerHTML = '';
    t.appendChild(lineText({ text: String(M.texto || ''), fam: "'HKBarlow',sans-serif", wt: 600, fs: 21, ls: 0.5, glow: BLUE, glowA: 0.5, glowR: 0.3, grad: [[0, '#ffffff'], [1, '#d4ebff']], sweep: true, delay: 0 }));
    el.style.setProperty('--d', (intro ? 4.6 : 0) + 's');
    if (!M.brilho) el.classList.add('no-glow');
  }

  function setupFlare() {
    var fl = $('.t-flare');
    if (!intro) { fl.classList.add('hide'); return; }
    fl.style.setProperty('--d', '2.75s');
  }

  function start() {
    try { applyTheme(); applyImages(); fit(); } catch (e) {}
    if (!intro) art.classList.add('no-intro');
    var tb = null;
    try { buildWord(); } catch (e) {}
    try { buildSub(); } catch (e) {}
    try { setupCountdown(); } catch (e) {}
    try { setupSocials(); } catch (e) {}
    try { setupMarca(); } catch (e) {}
    try { setupFlare(); } catch (e) {}
    var fxo = null;
    try { fxo = window.SSFX && window.SSFX.init({ cfg: cfg, art: art, titleEl: $('.t-word'), intro: intro }); } catch (e) {}
    var rt; window.addEventListener('resize', function () { fit(); clearTimeout(rt); rt = setTimeout(function () { fit(); repaintAll(); if (fxo && fxo.resize) fxo.resize(); }, 120); });
    if (fxo && fxo.slam && intro) setTimeout(function () { fxo.slam(); }, 2800);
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
