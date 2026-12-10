/* HUD in-game — redes sociais rotativas.
   Todos os textos e ícones são desenhados em canvas com supersampling e tamanho em pixels INTEIROS
   (bordas lisas, sem serrilhado). Qualquer falha é silenciosa (nada de erro na tela). */
(function () {
  'use strict';

  /* ================= configuração (config.js sobre os padrões) ================= */
  var D = {
    posicao: { ancora: 'superior-esquerda', x: 40, y: 36, escala: 1 },
    rotacao: { ativada: true, duracao: 6, inicio: 0.6, ordem: 'sequencia', barra: true, indicadores: true },
    transicao: { estilo: 'deslizar', duracao: 0.75, direcao: 'cima', distancia: 20, suavidade: 'suave', escalonar: 0.07, brilho: true },
    redes: { lista: [
      { rede: 'tiktok', nome: 'TIKTOK', usuario: 'HYAKKIZIN1' }, { rede: 'youtube', nome: 'YOUTUBE', usuario: 'HYAKKIZIN1' },
      { rede: 'twitch', nome: 'TWITCH', usuario: 'HYAKKIZIN1' }, { rede: 'livepix', nome: 'LIVEPIX', usuario: 'HYAKKIZIN1' }] },
    visual: { larguraMin: 280, tamanhoNome: 19, tamanhoUsuario: 34, tamanhoIcone: 50, mostrarNome: true, mostrarIcone: true, divisor: true },
    efeitos: { intro: true, brilhoIcone: 1, reflexo: 1, reflexoIntervalo: 4.2, linha: 1, particulas: 1 },
    cores: { principal: '#3fa9ff', claro: '#bfe8ff', destaque: '#7ff0ff' },
    texto: { suavizacao: 2, suavidadeBorda: 1.4 }
  };
  function merge(a, b) {
    var o = {}, k; for (k in a) o[k] = a[k];
    if (b && typeof b === 'object') for (k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) o[k] = merge(a[k], b[k]); else o[k] = b[k];
    }
    return o;
  }
  var cfg = merge(D, window.HUD_CONFIG || {});
  var qs = {}; try { location.search.replace(/^\?/, '').split('&').forEach(function (p) { var s = p.split('='); if (s[0]) qs[s[0]] = decodeURIComponent(s[1] || ''); }); } catch (e) {}
  if (qs.fundo) document.body.className = 'teste';

  var ICON = {
    tiktok: ['#25f4ee', 'M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48z', '#fe2c55'],
    youtube: ['#ff3d4a', 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z', '#ff9a5c'],
    twitch: ['#a970ff', 'M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714z', '#e65bff'],
    livepix: ['#3ee6a0', 'M4 3h5.2v13.6H20V21H4zM14 3h6v6h-6z', '#8fffe9']
  };
  var EASE = { suave: 'cubic-bezier(.22,.8,.24,1)', rapida: 'cubic-bezier(.3,0,.1,1)', elastica: 'cubic-bezier(.34,1.45,.5,1)', linear: 'linear' };

  function hexRgb(h, d) { try { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return d; return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); } catch (e) { return d; } }
  function arr(h, d) { return hexRgb(h, d || '255,255,255').split(',').map(Number); }
  function rgbStr(a) { return Math.round(a[0]) + ',' + Math.round(a[1]) + ',' + Math.round(a[2]); }
  function mixRGB(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function mixHex(h, to, t) { var a = hexRgb(h, '255,255,255').split(',').map(Number), b = to; return 'rgb(' + a.map(function (v, i) { return Math.round(v + (b[i] - v) * t); }).join(',') + ')'; }
  var BLUE = hexRgb(cfg.cores.principal, '63,169,255'), ICE = hexRgb(cfg.cores.claro, '191,232,255'), CY = hexRgb(cfg.cores.destaque, '127,240,255');
  var rootEl = document.documentElement, hud = document.getElementById('hud');
  rootEl.style.setProperty('--blue-rgb', BLUE); rootEl.style.setProperty('--ice-rgb', ICE); rootEl.style.setProperty('--cyan-rgb', CY);

  var SS = Math.max(1, Math.min(3, Math.round((cfg.texto && cfg.texto.suavizacao) || 2)));
  var DPR = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  var measureCtx = document.createElement('canvas').getContext('2d');
  var rs = 1, base = 1, gen = 0;               // rs = px por unidade da arte (conteúdo) | base = idem sem a escala do usuário
  var timers = [], raf = 0, S = null;           // S = estado da montagem atual
  function later(fn, ms) { var id = setTimeout(function () { try { fn(); } catch (e) {} }, ms); timers.push(id); return id; }
  function anim(el, kf, o) { try { return el.animate(kf, o); } catch (e) { return null; } }
  function px(v) { return Math.round(v * rs); }

  /* ================= canvas helpers ================= */
  // cria canvas com tamanho CSS inteiro; desenha em unidades da arte. pad = margem (art) para brilhos não serem cortados.
  function mk(wA, hA, draw, o) {
    o = o || {};
    var padP = Math.round((o.pad || 0) * rs), k = (o.low ? 0.5 : SS) * DPR;
    var wP = Math.ceil(wA * rs) + 2 * padP, hP = Math.ceil(hA * rs) + 2 * padP;
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(wP * k)); c.height = Math.max(1, Math.round(hP * k));
    c.style.width = wP + 'px'; c.style.height = hP + 'px';
    if (padP) { c.style.left = (-padP) + 'px'; c.style.top = (-padP) + 'px'; } else { c.style.left = '0px'; c.style.top = '0px'; }
    try {
      var ctx = c.getContext('2d');
      ctx.setTransform(k * rs, 0, 0, k * rs, k * padP, k * padP);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      draw(ctx, k * rs, { wP: wP, hP: hP, padP: padP });
    } catch (e) {}
    return c;
  }
  // brilho SEM desenhar a forma por baixo (só a sombra): sem contorno serrilhado atrás
  function glowShape(ctx, ppa, offArt, color, blurArt, fn) {
    ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blurArt * ppa; ctx.shadowOffsetX = offArt * ppa; ctx.translate(-offArt, 0);
    fn(); ctx.restore();
  }
  function setFont(ctx, wt, fam, fs) { ctx.font = wt + ' ' + fs + 'px ' + fam; }
  function measureText(txt, fam, wt, fs, lsF) {
    var ls = (lsF || 0) * fs, adv = [], tot = 0, i; setFont(measureCtx, wt, fam, fs);
    for (i = 0; i < txt.length; i++) { var ch = txt.charAt(i), a = (ch === ' ' ? fs * 0.3 : measureCtx.measureText(ch).width) + ls; adv.push(a); tot += a; }
    tot = Math.max(1, tot - ls);
    var capH = measureCtx.measureText('H').actualBoundingBoxAscent || fs * 0.7;
    return { adv: adv, w: tot, capH: capH, h: Math.ceil(fs * 1.25), fs: fs };
  }
  // texto numa linha: corpo (gradiente) + camada "hi" branca para o reflexo
  function textEl(txt, fam, wt, fs, lsF, grad, M) {
    var span = document.createElement('div'); span.className = 'tx pt';
    var base0 = M.h / 2 + M.capH / 2;
    function put(ctx, fill) { var x = 0, j; setFont(ctx, wt, fam, fs); ctx.textBaseline = 'alphabetic'; ctx.fillStyle = fill; for (j = 0; j < txt.length; j++) { ctx.fillText(txt.charAt(j), x, base0); x += M.adv[j]; } }
    var body = mk(M.w, M.h, function (ctx, ppa) {
      var g = ctx.createLinearGradient(0, base0 - M.capH, 0, base0); grad.forEach(function (s) { g.addColorStop(s[0], s[1]); });
      // borda suave: um fio de sombra bem curto na mesma cor do texto deixa a transição das bordas mais gradual (menos "degrau" quando o OBS reduz a imagem)
      var ed = Number(cfg.texto.suavidadeBorda) || 0;
      if (ed > 0) { ctx.shadowColor = 'rgba(214,236,255,' + Math.min(0.8, 0.42 + ed * 0.2) + ')'; ctx.shadowBlur = ed * ppa / rs; }
      put(ctx, g);
    });
    var hi = mk(M.w, M.h, function (ctx) { put(ctx, '#ffffff'); }); hi.className = 'hi';
    span.style.width = body.style.width; span.style.height = body.style.height;
    span.appendChild(body); span.appendChild(hi);
    return span;
  }
  // ícone metálico/luminoso: glifo com gradiente cromado na cor da rede + brilho especular + fio de luz na borda + luz de fundo em duas cores
  function iconEl(net, size, glowK, metalK) {
    var span = document.createElement('div'); span.className = 'pt ic-w';
    var g = size * 0.74, off = (size - g) / 2, p2d = net.p2d, A = net.a, B = net.b;
    function put(ctx, fill, dx, dy) { ctx.save(); ctx.translate(off + (dx || 0), off + (dy || 0)); ctx.scale(g / 24, g / 24); ctx.fillStyle = fill; ctx.fill(p2d); ctx.restore(); }
    var pad = size * 1.4, glow = null;
    if (glowK > 0) {
      glow = mk(size, size, function (ctx, ppa) {
        var off2 = size + 2 * pad + 120;
        glowShape(ctx, ppa, off2, 'rgba(' + net.aS + ',' + Math.min(1, 0.9 * glowK) + ')', size * 0.52, function () { put(ctx, '#fff'); });
        glowShape(ctx, ppa, off2, 'rgba(' + net.bS + ',' + Math.min(1, 0.6 * glowK) + ')', size * 0.2, function () { put(ctx, '#fff'); });
      }, { pad: pad, low: true });
      glow.className = 'gl'; span.appendChild(glow);
    }
    var body = mk(size, size, function (ctx, ppa) {
      var oc = document.createElement('canvas'); oc.width = ctx.canvas.width; oc.height = ctx.canvas.height;
      var o = oc.getContext('2d'); o.setTransform(ctx.getTransform()); o.imageSmoothingEnabled = true; o.imageSmoothingQuality = 'high';
      var ed = Number(cfg.texto.suavidadeBorda) || 0;
      if (net.duplo) { var sp = Math.max(1.1, size * 0.032); put(o, net.b, sp, sp * 0.8); put(o, net.a, -sp, -sp * 0.8); }
      var gr = o.createLinearGradient(0, off, 0, off + g);
      if (metalK > 0) {
        gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.22, mixHex(A, [255, 255, 255], 0.8)); gr.addColorStop(0.46, mixHex(A, [255, 255, 255], 0.4));
        gr.addColorStop(0.5, mixHex(A, [255, 255, 255], 0.12)); gr.addColorStop(0.78, mixHex(A, [0, 0, 0], 0.22)); gr.addColorStop(1, mixHex(A, [255, 255, 255], 0.5));
      } else { gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, A); }
      if (ed > 0) { o.shadowColor = 'rgba(' + net.aS + ',0.55)'; o.shadowBlur = ed * ppa / rs; }
      put(o, gr); o.shadowColor = 'rgba(0,0,0,0)'; o.shadowBlur = 0;
      if (metalK > 0) {
        o.save(); o.globalCompositeOperation = 'source-atop';
        var sg = o.createLinearGradient(off, off, off + g, off + g * 0.55);
        sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.3, 'rgba(255,255,255,0)'); sg.addColorStop(0.44, 'rgba(255,255,255,' + Math.min(0.85, 0.6 * metalK) + ')'); sg.addColorStop(0.56, 'rgba(255,255,255,0)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
        o.fillStyle = sg; o.fillRect(off - 3, off - 3, g + 6, g + 6);
        o.translate(off, off); o.scale(g / 24, g / 24); o.lineWidth = 1.2; o.lineJoin = 'round'; o.strokeStyle = 'rgba(255,255,255,' + Math.min(0.8, 0.55 * metalK) + ')'; o.stroke(p2d);
        o.restore();
      }
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(oc, 0, 0); ctx.restore();
    });
    var hi = mk(size, size, function (ctx) { put(ctx, '#ffffff'); }); hi.className = 'hi';
    span.style.width = body.style.width; span.style.height = body.style.height;
    span.appendChild(body); span.appendChild(hi);
    span._glow = glow;
    return span;
  }

  /* ================= montagem ================= */
  function activeList() {
    var L = (cfg.redes && cfg.redes.lista) || [];
    return L.filter(function (r) { return r && r.ativada !== false && String(r.usuario || '').replace(/^@+/, '') !== ''; });
  }
  function el(cls, parent, st) { var e = document.createElement('div'); e.className = cls; if (st) for (var k in st) e.style[k] = st[k]; if (parent) parent.appendChild(e); return e; }
  function ease(t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function easeOut(t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); }

  function build(keepIdx) {
    gen++; var myGen = gen;
    timers.forEach(clearTimeout); timers = []; if (raf) cancelAnimationFrame(raf); raf = 0;
    hud.innerHTML = '';
    var W = window.innerWidth || rootEl.clientWidth || 1920, H = window.innerHeight || rootEl.clientHeight || 1080;
    base = Math.min(W / 1920, H / 1080); var P = cfg.posicao;
    rs = base * (Number(P.escala) > 0 ? Number(P.escala) : 1);
    var list = activeList(); if (!list.length) { S = null; return; }
    var V = cfg.visual, fsN = V.tamanhoNome, fsU = V.tamanhoUsuario, SZ = V.mostrarIcone ? V.tamanhoIcone : 0;
    var showName = V.mostrarNome !== false;
    var FAM_U = "'HKSaira',sans-serif", FAM_N = "'HKBarlow',sans-serif";

    var nets = list.map(function (r) {
      var key = String(r.rede || '').toLowerCase(), user = String(r.usuario || '').replace(/^@+/, '');
      var nm = String(r.nome == null ? key : r.nome).toUpperCase();
      var ic = ICON[key] || ICON.livepix, A = r.cor || ic[0], B = r.cor2 || ic[2] || mixHex(A, [255, 255, 255], 0.4);
      if (B.indexOf('rgb') === 0) B = '#' + B.replace(/[^\d,]/g, '').split(',').map(function (v) { return ('0' + Number(v).toString(16)).slice(-2); }).join('');
      return { key: key, user: user, nm: nm, accent: A, a: A, b: B, aS: hexRgb(A, CY), bS: hexRgb(B, CY), aA: arr(A, CY), bA: arr(B, CY),
        path: ic[1], p2d: new Path2D(ic[1]), duplo: r.duplo != null ? !!r.duplo : key === 'tiktok', gk: r.brilho == null ? 1 : Number(r.brilho),
        mu: measureText(user, FAM_U, 800, fsU, 0.05), mn: measureText(nm, FAM_N, 600, fsN, 0.38) };
    });
    var maxU = 0, maxN = 0; nets.forEach(function (n) { maxU = Math.max(maxU, n.mu.w); maxN = Math.max(maxN, showName ? n.mn.w : 0); });
    var cU = nets[0].mu.capH, cN = nets[0].mn.capH, hN = nets[0].mn.h, hU = nets[0].mu.h;
    var nCapTop = showName ? (hN - cN) / 2 : 0, nCapBot = showName ? nCapTop + cN : 0;
    var uCapTop = showName ? nCapBot + 11 : 0, uTop = uCapTop - (hU - cU) / 2, uCapBot = uCapTop + cU;
    var textTop = showName ? nCapTop : uCapTop, textBot = uCapBot;
    var Tn = 3, lineY = textBot + 15, Hart = lineY + Tn;
    var textX = SZ ? SZ + 28 : 0, dvX = SZ + 12;
    var showInd = cfg.rotacao.indicadores !== false && nets.length > 1;
    var indW = showInd ? nets.length * 22 : 0;
    var Wart = Math.max(V.larguraMin || 0, textX + maxU, textX + maxN + (showInd ? 18 + indW : 0));
    var Wp = Math.ceil(Wart * rs), Hp = Math.ceil(Hart * rs), Tp = Math.max(2, px(Tn));

    var mx = Math.round(P.x * base), my = Math.round(P.y * base), an = String(P.ancora || 'superior-esquerda');
    var st = hud.style; st.left = st.right = st.top = st.bottom = 'auto';
    st.width = Wp + 'px'; st.height = Hp + 'px';
    if (an.indexOf('inferior') === 0) st.bottom = my + 'px'; else st.top = my + 'px';
    if (/direita$/.test(an)) st.right = mx + 'px'; else if (/centro$/.test(an)) st.left = Math.round((W - Wp) / 2) + 'px'; else st.left = mx + 'px';

    // ----- slides (texto + ícone em canvas supersampled)
    var slides = nets.map(function (n) {
      var s = el('sl', hud), parts = [], hi = [];
      if (SZ) {
        var ic = iconEl(n, SZ, cfg.efeitos.brilhoIcone * n.gk, cfg.efeitos.metalico == null ? 1 : cfg.efeitos.metalico);
        ic.style.left = '0px'; ic.style.top = px((textTop + textBot) / 2 - SZ / 2) + 'px'; s.appendChild(ic); parts.push(ic);
      }
      if (showName) {
        var tn = textEl(n.nm, FAM_N, 600, fsN, 0.38, [[0, '#f4fbff'], [1, mixHex(n.a, [196, 226, 255], 0.55)]], n.mn);
        tn.style.left = px(textX) + 'px'; tn.style.top = '0px'; s.appendChild(tn); parts.push(tn);
      }
      var tu = textEl(n.user, FAM_U, 800, fsU, 0.05, [[0, '#ffffff'], [0.55, '#eef6ff'], [1, mixHex(n.a, [255, 255, 255], 0.66)]], n.mu);
      tu.style.left = px(textX) + 'px'; tu.style.top = px(uTop) + 'px'; s.appendChild(tu); parts.push(tu);
      parts.forEach(function (p) { var h = p.querySelector('.hi'); if (h) hi.push(h); });
      return { el: s, parts: parts, hi: hi, net: n, accent: n.accent };
    });

    // ----- canvas único para tudo o que NÃO é texto: linha, brilhos, divisor, tracinhos, faixa e partículas
    //       (nada de clip-path nem recortes: tudo com anti-aliasing do canvas e degradês que somem sozinhos)
    var halo = Math.max(8, px(10));
    var fp = { l: px(150), t: px(140), r: px(150), b: px(70) };
    var fx = document.createElement('canvas'), fw = Wp + fp.l + fp.r, fh = Hp + fp.t + fp.b;
    fx.width = Math.round(fw * DPR); fx.height = Math.round(fh * DPR); fx.style.width = fw + 'px'; fx.style.height = fh + 'px';
    fx.style.left = (-fp.l) + 'px'; fx.style.top = (-fp.t) + 'px'; hud.appendChild(fx);
    function tmpCv(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }

    var layer = tmpCv(fw * DPR, fh * DPR), icY = px((textTop + textBot) / 2 - SZ / 2);
    var indY = showName ? px(nCapTop + cN / 2) : px(uCapTop - 10);
    S = { gen: myGen, slides: slides, cur: -1, fx: fx, fp: fp, Wp: Wp, Hp: Hp, Tp: Tp, halo: halo, lineYp: px(lineY),
      turnStart: 0, turnDur: 0, busy: false, flashes: [], wipe: null, introT0: -1, introOn: false,
      tmp: tmpCv(Wp + px(120), Tp + 2 * halo), tmp2: tmpCv(px(70), px(textBot - textTop + 24)),
      layer: layer, lctx: layer.getContext('2d'), fw: fw, fh: fh, accC: nets[0].aA.slice(), accB: nets[0].bA.slice(), chaseK: 0, iconAcc: 0,
      icon: SZ ? { x: 0, y: icY, size: px(SZ), g: SZ * 0.74 * rs, off: (SZ - SZ * 0.74) / 2 * rs } : null,
      dv: (SZ && V.divisor !== false) ? { x: px(dvX), yt: px(textTop - 6), yb: px(textBot + 6) } : null,
      ticks: showInd ? nets.map(function (n, i) { return { w: px(11), k: 0, accent: n.accent }; }) : [], indY: indY, wipeY: px(textTop - 12), wipeH: px(textBot - textTop + 24) };
    start(typeof keepIdx === 'number' ? keepIdx : -1);
  }

  /* ================= animação ================= */
  function sheenOne(h, delay, dur) {
    anim(h, [
      { opacity: 0, webkitMaskPosition: '92% 0', maskPosition: '92% 0' },
      { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.82 },
      { opacity: 0, webkitMaskPosition: '8% 0', maskPosition: '8% 0' }], { duration: dur, delay: delay, easing: 'ease-in-out' });
  }
  function sheen(sl) {
    var k = cfg.efeitos.reflexo; if (!(k > 0) || !sl) return;
    sl.hi.forEach(function (h, i) { sheenOne(h, i * 130, 1100); });
  }
  function pushFlash(dur, a) { if (S && cfg.efeitos.linha > 0) S.flashes.push({ t0: performance.now(), dur: dur, a: a }); }
  function dirVec() { var d = String(cfg.transicao.direcao || 'cima'); return d === 'baixo' ? [0, 1] : d === 'esquerda' ? [-1, 0] : d === 'direita' ? [1, 0] : [0, -1]; }

  function go(to) {
    if (!S || S.busy) return; var myGen = S.gen;
    var T = cfg.transicao, sty = String(T.estilo || 'deslizar'), turn = Math.max(1, Number(cfg.rotacao.duracao) || 6);
    var dur = Math.max(150, Math.min(Number(T.duracao) || 0.75, turn * 0.6) * 1000);
    var easeC = EASE[T.suavidade] || T.suavidade || EASE.suave, stag = Math.max(0, Number(T.escalonar) || 0) * 1000;
    var d = px(Number(T.distancia) || 0), v = dirVec();
    var from = S.cur, A = from >= 0 ? S.slides[from] : null, B = S.slides[to];
    S.busy = true; B.el.classList.add('on');
    var all = [];
    function an(el, kf, o) { var a = anim(el, kf, o); if (a) all.push(a); return a; }
    var span = dur + stag * 2;
    if (sty === 'varredura') {
      // revela com a própria transparência (sem recorte): o texto novo entra e o antigo sai com fade, enquanto a faixa de luz cruza
      B.parts.forEach(function (p, i) { an(p, [{ opacity: 0 }, { opacity: 0, offset: 0.25 + i * 0.05 }, { opacity: 1 }], { duration: dur, easing: 'ease-out', fill: 'both' }); });
      if (A) A.parts.forEach(function (p, i) { an(p, [{ opacity: 1 }, { opacity: 0, offset: 0.55 }, { opacity: 0 }], { duration: dur, easing: 'ease-in', fill: 'both' }); });
      S.wipe = { t0: performance.now(), dur: dur };
      span = dur;
    } else {
      B.parts.forEach(function (p, i) {
        var o = { duration: dur, delay: i * stag, easing: easeC, fill: 'both' }, kf;
        if (sty === 'fade') kf = [{ opacity: 0 }, { opacity: 1 }];
        else if (sty === 'zoom') kf = [{ opacity: 0, transform: 'scale(.92)', transformOrigin: '0 50%' }, { opacity: 1, transform: 'scale(1)', transformOrigin: '0 50%' }];
        else kf = [{ opacity: 0, transform: 'translate3d(' + (-v[0] * d) + 'px,' + (-v[1] * d) + 'px,0)' }, { opacity: 1, offset: 0.6 }, { opacity: 1, transform: 'translate3d(0,0,0)' }];
        an(p, kf, o);
      });
      if (A) A.parts.forEach(function (p, i) {
        var o = { duration: dur * 0.8, delay: i * stag * 0.7, easing: easeC, fill: 'both' }, kf;
        if (sty === 'fade') kf = [{ opacity: 1 }, { opacity: 0 }];
        else if (sty === 'zoom') kf = [{ opacity: 1, transform: 'scale(1)', transformOrigin: '0 50%' }, { opacity: 0, transform: 'scale(1.08)', transformOrigin: '0 50%' }];
        else kf = [{ opacity: 1, transform: 'translate3d(0,0,0)' }, { opacity: 0, offset: 0.7 }, { opacity: 0, transform: 'translate3d(' + (v[0] * d) + 'px,' + (v[1] * d) + 'px,0)' }];
        an(p, kf, o);
      });
    }
    if (T.brilho !== false && A) pushFlash(Math.max(600, dur * 1.2), 0.9);
    burst(A ? 7 : 4);
    S.cur = to;
    S.turnStart = performance.now(); S.turnDur = Math.max(1, Number(cfg.rotacao.duracao) || 6) * 1000;
    later(function () {
      if (!S || S.gen !== myGen) return;
      all.forEach(function (a) { try { a.cancel(); } catch (e) {} });
      if (A) A.el.classList.remove('on');
      S.busy = false; sheen(B);
    }, span + 120);
    if (cfg.rotacao.ativada !== false && S.slides.length > 1 && !qs.rede) later(function () { go(nextIdx()); }, turn * 1000);
  }
  function nextIdx() {
    var n = S.slides.length, c = S.cur;
    if (String(cfg.rotacao.ordem) === 'aleatoria' && n > 2) { var r; do { r = Math.floor(Math.random() * n); } while (r === c); return r; }
    return (c + 1) % n;
  }

  function start(keep) {
    var first = keep < 0, idx = first ? (qs.rede ? Math.max(0, Math.min(S.slides.length - 1, parseInt(qs.rede, 10) - 1 || 0)) : 0) : keep;
    var intro = first && cfg.efeitos.intro !== false && !qs.t;
    S.cur = -1; S.introOn = intro; S.introT0 = performance.now() + (intro ? (Number(cfg.rotacao.inicio) || 0) * 1000 : 0);
    startFx();
    function begin() {
      if (!S) return; var gg = S.gen; S.busy = false;
      if (intro) pushFlash(1000, 0.85);
      go(idx);
      later(function () { if (S && S.gen === gg) idleLoop(); }, 400);
    }
    var wait = intro ? (Number(cfg.rotacao.inicio) || 0) * 1000 : 0;
    if (wait > 0) later(begin, wait); else begin();
  }

  /* idle: reflexo periódico + respiração do brilho do ícone + faixa lenta na linha */
  function idleLoop() {
    var myGen = S.gen, iv = Math.max(1.5, Number(cfg.efeitos.reflexoIntervalo) || 4.2) * 1000;
    S.slides.forEach(function (sl) {
      var ic = sl.parts[0] && sl.parts[0]._glow; if (ic) if (cfg.efeitos.pulsoIcone !== 0) anim(ic, [{ opacity: 0.55, transform: 'scale(.93)' }, { opacity: 1, transform: 'scale(1.1)' }], { duration: 1500, direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' });
    });
    (function tick() { if (!S || S.gen !== myGen) return; if (!S.busy) sheen(S.slides[S.cur]); later(tick, iv); })();
    (function shimmer() { if (!S || S.gen !== myGen) return; if (!S.busy) pushFlash(1800, 0.28); later(shimmer, 5200); })();
  }

  /* ================= canvas de efeitos ================= */
  var parts = [], lastT = 0;
  function burst(n) { if (!S || !(cfg.efeitos.particulas > 0)) return; for (var i = 0; i < n; i++) spawn(Math.random() * S.Wp, 1.4); }
  function spawn(x, k, y0, rgb, slow) {
    if (parts.length > 30) return;
    var life = (slow ? 0.9 : 1.3) + Math.random() * 1.2, w = (1.5 + Math.random() * 1.6) * rs;
    parts.push({ x0: x, y0: y0 == null ? S.lineYp + S.Tp / 2 : y0, vx: (Math.random() - 0.5) * 8 * rs, vy: -(9 + Math.random() * 13) * rs * (k > 1 ? 1.25 : 1) * (slow ? 0.8 : 1), A: (3 + Math.random() * 5) * rs, ph: Math.random() * 6.28, fq: 1.3 + Math.random() * 1.6, life: life, age: 0, w: w, rgb: rgb || (Math.random() < 0.55 ? CY : ICE) });
  }
  function ppos(p, t) { var c = 0.35; return [p.x0 + p.vx * t + p.A * Math.sin(p.ph + p.fq * t), p.y0 + p.vy * (1 - Math.exp(-c * t)) / c]; }
  function ellipseGlow(ctx, cx, cy, rx, ry, rgb, a) {
    ctx.save(); ctx.translate(cx, cy); ctx.scale(1, ry / rx);
    var g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.fillRect(-rx, -rx, 2 * rx, 2 * rx); ctx.restore();
  }
  function drawLine(ctx, now, dt) {
    var LK = Math.min(1.5, Number(cfg.efeitos.linha) || 0), Wp = S.Wp, Tp = S.Tp, y0 = S.lineYp, halo = S.halo, fp = S.fp, i;
    var tg = S.cur >= 0 ? S.slides[S.cur].net : null, ka = 1 - Math.exp(-dt * 4);
    if (tg) for (i = 0; i < 3; i++) { S.accC[i] += (tg.aA[i] - S.accC[i]) * ka; S.accB[i] += (tg.bA[i] - S.accB[i]) * ka; }
    var AC = rgbStr(S.accC), BC = rgbStr(S.accB), TINT = rgbStr(mixRGB(arr(cfg.cores.principal, BLUE), S.accC, 0.3)), HEADC = rgbStr(mixRGB(arr(cfg.cores.destaque, CY), S.accC, 0.4));
    var intro = S.introOn, ik = intro ? easeOut((now - S.introT0 + 200) / 900) : 1;
    var Lvis = Wp * (intro ? easeOut((now - S.introT0) / 900) : 1), p = 0, env = 0, x1 = 0;
    var hasFill = cfg.rotacao.barra !== false && S.turnDur && S.cur >= 0;
    if (hasFill) { p = Math.min(1, (now - S.turnStart) / S.turnDur); env = Math.min(1, p / 0.04) * Math.min(1, (1 - p) / 0.07) * Math.min(1, LK); x1 = p * Wp; }

    // ---- 1) camada de brilhos (tudo que é luz difusa) com esmaecimento nas duas pontas: nunca há borda reta
    if (LK > 0) {
      var lc = S.lctx; lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'source-over'; lc.globalAlpha = 1; lc.clearRect(0, 0, S.layer.width, S.layer.height);
      lc.setTransform(DPR, 0, 0, DPR, fp.l * DPR, fp.t * DPR); lc.globalCompositeOperation = 'lighter';
      if (Lvis > 1) ellipseGlow(lc, Wp * 0.42, y0 + Tp / 2, Wp * 0.6, halo * 0.9, TINT, 0.07 * LK);
      if (hasFill && env > 0.01 && x1 > 2) {
        var tc = S.tmp.getContext('2d'), tw = S.tmp.width, th = S.tmp.height;
        tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, tw, th);
        var vg = tc.createLinearGradient(0, 0, 0, th); vg.addColorStop(0, 'rgba(' + TINT + ',0)'); vg.addColorStop(0.5, 'rgba(' + TINT + ',.30)'); vg.addColorStop(1, 'rgba(' + TINT + ',0)');
        tc.fillStyle = vg; tc.fillRect(0, 0, tw, th); tc.globalCompositeOperation = 'destination-in';
        var q1 = Math.min(px(30), x1 * 0.5) / tw, q2 = Math.max(q1, (x1 - px(40)) / tw), q3 = Math.min(1, Math.max(q2, (x1 + px(30)) / tw));
        var hg = tc.createLinearGradient(0, 0, tw, 0); hg.addColorStop(0, 'rgba(0,0,0,0)'); hg.addColorStop(q1, 'rgba(0,0,0,1)'); hg.addColorStop(q2, 'rgba(0,0,0,1)'); hg.addColorStop(q3, 'rgba(0,0,0,0)');
        tc.fillStyle = hg; tc.fillRect(0, 0, tw, th);
        lc.globalAlpha = env; lc.drawImage(S.tmp, 0, y0 - halo);
        ellipseGlow(lc, x1, y0 + Tp / 2, px(46), halo + Tp / 2, HEADC, 0.5); lc.globalAlpha = 1;
      }
      for (i = S.flashes.length - 1; i >= 0; i--) {
        var f = S.flashes[i], e = (now - f.t0) / f.dur; if (e >= 1) { S.flashes.splice(i, 1); continue; } if (e < 0) continue;
        var w = px(150), cxf = Wp * ease(e), al = f.a * Math.pow(Math.sin(Math.PI * e), 0.8) * Math.min(1, LK);
        var fb = lc.createLinearGradient(cxf - w / 2, 0, cxf + w / 2, 0); fb.addColorStop(0, 'rgba(' + ICE + ',0)'); fb.addColorStop(0.5, 'rgba(' + ICE + ',.95)'); fb.addColorStop(1, 'rgba(' + ICE + ',0)');
        lc.globalAlpha = al; lc.fillStyle = fb; lc.fillRect(cxf - w / 2, y0, w, Tp);
        ellipseGlow(lc, cxf, y0 + Tp / 2, w / 2, halo + Tp / 2, AC, 0.45); lc.globalAlpha = 1;
      }
      // barras (base, preenchimento, ponta em seta que se desfaz) também dentro da camada: o começo esmaece junto com a janela
      if (Lvis > 1) {
        var bg = lc.createLinearGradient(0, 0, Wp, 0); bg.addColorStop(0, 'rgba(' + ICE + ',.5)'); bg.addColorStop(0.55, 'rgba(' + BLUE + ',.3)'); bg.addColorStop(1, 'rgba(' + BLUE + ',0)');
        lc.globalAlpha = Math.min(1, LK) * Math.min(1, (now - S.introT0) / 250 + (intro ? 0 : 1)); lc.fillStyle = bg; lc.fillRect(0, y0, Lvis, Tp); lc.globalAlpha = 1;
      }
      if (hasFill && env > 0.01 && x1 > 2) {
        var fg = lc.createLinearGradient(0, 0, Wp, 0); fg.addColorStop(0, 'rgba(' + BLUE + ',.55)'); fg.addColorStop(1, 'rgba(' + HEADC + ',.95)');
        lc.globalAlpha = env; lc.fillStyle = fg; lc.fillRect(0, y0, x1, Tp);
        var hw = px(110), hb = lc.createLinearGradient(x1 - hw, 0, x1, 0); hb.addColorStop(0, 'rgba(' + HEADC + ',0)'); hb.addColorStop(0.8, 'rgba(' + ICE + ',.95)'); hb.addColorStop(1, 'rgba(255,255,255,1)');
        lc.fillStyle = hb; lc.fillRect(Math.max(0, x1 - hw), y0, Math.min(hw, x1), Tp);
        var tl = px(26), tgd = lc.createLinearGradient(x1, 0, x1 + tl, 0); tgd.addColorStop(0, 'rgba(255,255,255,.95)'); tgd.addColorStop(1, 'rgba(' + HEADC + ',0)');
        lc.fillStyle = tgd; lc.beginPath(); lc.moveTo(x1, y0); lc.lineTo(x1 + tl, y0 + Tp / 2); lc.lineTo(x1, y0 + Tp); lc.closePath(); lc.fill(); lc.globalAlpha = 1;
      }
      lc.setTransform(1, 0, 0, 1, 0, 0); lc.globalCompositeOperation = 'destination-in';
      var wg = lc.createLinearGradient(0, 0, S.fw, 0), a0 = fp.l / S.fw, a1 = (fp.l + px(44)) / S.fw, a2 = (fp.l + Wp - px(34)) / S.fw, a3 = (fp.l + Wp) / S.fw;
      wg.addColorStop(0, 'rgba(0,0,0,0)'); wg.addColorStop(a0, 'rgba(0,0,0,0)'); wg.addColorStop(a1, 'rgba(0,0,0,1)'); wg.addColorStop(a2, 'rgba(0,0,0,1)'); wg.addColorStop(a3, 'rgba(0,0,0,0)'); wg.addColorStop(1, 'rgba(0,0,0,0)');
      lc.fillStyle = wg; lc.fillRect(0, 0, S.layer.width, S.layer.height);
      ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(S.layer, 0, 0, ctx.canvas.width, ctx.canvas.height); ctx.restore();
    }

    // ---- 2) divisor inclinado (traço fino anti-aliasado, esmaece nas pontas, toma a cor da rede)
    if (S.dv) {
      var dv = S.dv, dg = ctx.createLinearGradient(0, dv.yt, 0, dv.yb), dm = rgbStr(mixRGB(arr(cfg.cores.claro, ICE), S.accC, 0.35));
      dg.addColorStop(0, 'rgba(' + dm + ',0)'); dg.addColorStop(0.5, 'rgba(' + dm + ',' + (0.9 * ik).toFixed(3) + ')'); dg.addColorStop(1, 'rgba(' + dm + ',0)');
      ctx.strokeStyle = dg; ctx.lineWidth = Math.max(1.6, 2.3 * rs); ctx.lineCap = 'butt';
      ctx.beginPath(); ctx.moveTo(dv.x + (dv.yb - dv.yt) * 0.158 / 2, dv.yt); ctx.lineTo(dv.x - (dv.yb - dv.yt) * 0.158 / 2, dv.yb); ctx.stroke();
    }
    // ---- 3) tracinhos indicadores (cor de cada rede)
    if (S.ticks.length) {
      var n = S.ticks.length, pitch = px(22), right = Wp, h = Math.max(3, px(4)), sk = h * 0.55, cx;
      for (i = 0; i < n; i++) {
        var t = S.ticks[i], on = i === S.cur, tw2 = px(on ? 20 : 10);
        t.w += (tw2 - t.w) * (1 - Math.exp(-dt * 9)); t.k += ((on ? 1 : 0) - t.k) * (1 - Math.exp(-dt * 9));
        cx = right - (n - i) * pitch + pitch / 2 - px(3);
        var x = cx - t.w / 2, y = S.indY - h / 2, rgb = hexRgb(t.accent, CY);
        ctx.beginPath(); ctx.moveTo(x + sk, y); ctx.lineTo(x + t.w, y); ctx.lineTo(x + t.w - sk, y + h); ctx.lineTo(x, y + h); ctx.closePath();
        ctx.fillStyle = 'rgba(' + ICE + ',' + (0.3 * (1 - t.k) * ik).toFixed(3) + ')'; ctx.fill();
        if (t.k > 0.01) { ctx.fillStyle = 'rgba(' + rgb + ',' + (t.k * ik).toFixed(3) + ')'; ctx.fill(); }
      }
    }
  }
  // fio de luz que percorre o contorno do ícone (energia) — só quando o ícone está parado
  function drawIconEnergy(ctx, now, dt) {
    var I = S.icon, E = Number(cfg.efeitos.energiaIcone); if (!I || !(E > 0) || S.cur < 0) return;
    S.chaseK += ((S.busy ? 0 : 1) - S.chaseK) * (1 - Math.exp(-dt * 4)); var kk = S.chaseK * Math.min(1.5, E); if (kk < 0.02) return;
    var net = S.slides[S.cur].net, t = now / 1000;
    ctx.save(); ctx.translate(I.x + I.off, I.y + I.off); ctx.scale(I.g / 24, I.g / 24); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash([10, 62]);
    ctx.lineDashOffset = -t * 26; ctx.strokeStyle = 'rgba(' + net.bS + ',' + Math.min(1, 0.4 * kk).toFixed(3) + ')'; ctx.lineWidth = 2.8; ctx.stroke(net.p2d);
    ctx.strokeStyle = 'rgba(255,255,255,' + Math.min(1, 0.9 * kk).toFixed(3) + ')'; ctx.lineWidth = 0.95; ctx.stroke(net.p2d);
    ctx.lineDashOffset = -t * 20 - 36; ctx.strokeStyle = 'rgba(' + net.aS + ',' + Math.min(1, 0.35 * kk).toFixed(3) + ')'; ctx.lineWidth = 2.2; ctx.stroke(net.p2d);
    ctx.restore();
  }
  function drawWipe(ctx, now) {
    var w = S.wipe; if (!w) return; var e = (now - w.t0) / w.dur; if (e >= 1) { S.wipe = null; return; } if (e < 0) return;
    var ww = S.tmp2.width, wh = S.tmp2.height, tc = S.tmp2.getContext('2d');
    tc.setTransform(1, 0, 0, 1, 0, 0); tc.globalCompositeOperation = 'source-over'; tc.clearRect(0, 0, ww, wh);
    var gh = tc.createLinearGradient(0, 0, ww, 0); gh.addColorStop(0, 'rgba(' + CY + ',0)'); gh.addColorStop(0.62, 'rgba(' + ICE + ',.30)'); gh.addColorStop(0.8, 'rgba(255,255,255,.75)'); gh.addColorStop(1, 'rgba(' + ICE + ',0)');
    tc.fillStyle = gh; tc.fillRect(0, 0, ww, wh); tc.globalCompositeOperation = 'destination-in';
    var gv = tc.createLinearGradient(0, 0, 0, wh); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.3, 'rgba(0,0,0,1)'); gv.addColorStop(0.7, 'rgba(0,0,0,1)'); gv.addColorStop(1, 'rgba(0,0,0,0)');
    tc.fillStyle = gv; tc.fillRect(0, 0, ww, wh);
    ctx.globalAlpha = Math.sin(Math.PI * e); ctx.drawImage(S.tmp2, (S.Wp + ww) * ease(e) - ww, S.wipeY); ctx.globalAlpha = 1;
  }
  function startFx() {
    parts = []; lastT = performance.now();
    var myGen = S.gen, fc = S.fx, ctx = fc.getContext('2d'), acc = 0;
    (function frame(now) {
      if (!S || S.gen !== myGen) return;
      raf = requestAnimationFrame(frame);
      try {
        now = performance.now();
        var dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
        var K = Number(cfg.efeitos.particulas) || 0, fp = S.fp;
        ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, fc.width / DPR, fc.height / DPR);
        ctx.translate(fp.l, fp.t);
        drawLine(ctx, now, dt); drawWipe(ctx, now); drawIconEnergy(ctx, now, dt);
        if (K > 0 && S.cur >= 0) {
          S.iconAcc += dt * 1.5 * K * (Number(cfg.efeitos.energiaIcone) > 0 ? 1 : 0);
          while (S.iconAcc > 1 && S.icon && !S.busy) { S.iconAcc -= 1; var nt = S.slides[S.cur].net; spawn(S.icon.x + S.icon.size * (0.2 + Math.random() * 0.6), 1, S.icon.y + S.icon.size * 0.3, Math.random() < 0.5 ? nt.aS : nt.bS, true); }
          if (S.iconAcc > 1) S.iconAcc = 1;
          acc += dt * 3.2 * K;
          while (acc > 1) { acc -= 1; var prog = S.turnDur ? Math.min(1, (now - S.turnStart) / S.turnDur) : 0; if (Math.random() < 0.8 && cfg.rotacao.barra !== false) spawn(prog * S.Wp, 1, null, rgbStr(mixRGB(arr(cfg.cores.destaque, CY), S.accC, 0.4))); else spawn(Math.random() * S.Wp, 1); }
        }
        ctx.globalCompositeOperation = 'lighter';
        for (var i = parts.length - 1; i >= 0; i--) {
          var p = parts[i]; p.age += dt;
          if (p.age >= p.life) { parts.splice(i, 1); continue; }
          var f = p.age / p.life, al = Math.sin(Math.PI * Math.min(1, f * 1.1)) * 0.45 * Math.min(1, K);
          if (al <= 0.01) continue;
          var h = [], n = 14, j, TR = Math.min(p.age, 1.1);
          for (j = 0; j < n; j++) h.push(ppos(p, Math.max(0, p.age - TR * (n - 1 - j) / (n - 1))));
          var L = [], R = [];
          for (j = 0; j < n; j++) {
            var a = h[Math.max(0, j - 1)], b = h[Math.min(n - 1, j + 1)], dx = b[0] - a[0], dy = b[1] - a[1], m = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / m, ny = dx / m, wd = p.w * Math.pow(Math.sin(Math.PI * (0.08 + 0.84 * j / (n - 1))), 0.8) * 0.5;
            L.push([h[j][0] + nx * wd, h[j][1] + ny * wd]); R.push([h[j][0] - nx * wd, h[j][1] - ny * wd]);
          }
          ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
          for (j = 1; j < n; j++) ctx.lineTo(L[j][0], L[j][1]);
          for (j = n - 1; j >= 0; j--) ctx.lineTo(R[j][0], R[j][1]);
          ctx.closePath(); ctx.fillStyle = 'rgba(' + p.rgb + ',' + al.toFixed(3) + ')'; ctx.fill();
        }
      } catch (e) {}
    })(performance.now());
  }

  /* ================= arranque ================= */
  var rz = 0;
  function rebuild() { try { build(S && S.cur >= 0 ? S.cur : -1); } catch (e) {} }
  window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(rebuild, 120); });
  function init() { try { build(-1); } catch (e) {} }
  var fonts = document.fonts;
  if (fonts && fonts.load) {
    var done = false, go0 = function () { if (done) return; done = true; init(); };
    Promise.all([fonts.load("800 34px HKSaira"), fonts.load("600 19px HKBarlow")]).then(go0, go0);
    setTimeout(go0, 2500);
  } else init();

  window.__hud = { next: function () { if (S) go(nextIdx()); }, state: function () { return S; } };
})();
