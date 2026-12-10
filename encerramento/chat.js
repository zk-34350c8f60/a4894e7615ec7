/* HYAKKIZIN1 · Encerramento — caixa de chat (lado esquerdo)
   Liga-se de forma anónima ao chat da Twitch (só leitura, sem login nem chave).
   Tudo se configura em config.js > chat. Teste rápido: ?chat=sim (simulação) | ?chat=off (desliga).
   Todo o texto, avatares e etiquetas são desenhados em canvas com supersampling (bordas lisas). */
(function () {
  'use strict';
  var D = {
    ativado: true,
    modo: 'twitch',              // 'twitch' = chat real | 'simulacao' = mensagens de exemplo em ciclo
    canal: 'hyakkizin1',
    titulo: 'CHAT',
    mostrarEstado: true,         // texto pequeno "A LIGAR / LIGADO / SIMULAÇÃO"
    textoVazio: 'As mensagens do chat aparecem aqui',
    x: 64, y: 236, largura: 420, altura: 620,   // posição/tamanho em px da arte 1920x1080
    maxMensagens: 7,
    linhasMax: 3,
    tamanhoTexto: 25, tamanhoNome: 22,
    mostrarAvatar: true,
    mostrarBadges: true,
    mostrarHora: false,
    tempoVida: 0,
    ocultarComandos: false,      // true = esconde mensagens que começam por "!"
    ocultarBots: [],             // logins a esconder, ex.: ['nightbot', 'streamelements']  (vazio = mostra tudo, como no HUD v8)
    intervaloEntrada: 0.38,      // segundos entre uma mensagem e a seguinte a entrar (fluxo)
    filaMax: 30,                 // mensagens à espera quando o chat enche muito
    suavizacao: 2,               // 2 = supersampling (recomendado) | 3 = mais suave | 1 = pixel nativo
    efeitos: { fumaca: 1, led: 1, nomes: 1, avatar: 1, cabecalho: 1 },   // 0 desliga, 1 = normal, 1.5 = mais forte
    cores: {
      barra: '', nome: '', texto: '#eaf4ff',
      fundo: '6,14,32', fundoOpacidade: 0.5,
      corTwitchNoNome: false
    },
    simulacao: {
      intervalo: 3.2,
      mensagens: [
        ['IoniaMid', 'Cheguei! Vai de Zed nessa próxima?', 'sub'],
        ['luaazul', 'Essa arte do Zed está linda demais'],
        ['kuro.gg', 'Quero ver o matchup contra a Ahri 👀', 'vip'],
        ['Mika', 'Boa live, Hyakki! Já estou aqui', 'sub'],
        ['shen_na_moita', 'Qual runa vais usar hoje?'],
        ['HyakkiMod', 'Lembrem-se de seguir o canal ✨', 'mod']
      ]
    }
  };
  function merge(a, b) {
    var o = {}, k; for (k in a) o[k] = a[k];
    if (b && typeof b === 'object') for (k in b) {
      if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k])) o[k] = merge(a[k], b[k]); else o[k] = b[k];
    }
    return o;
  }
  var SC = window.ENC_CONFIG || {}, C = merge(D, SC.chat || {}), TH = SC.cores || {};
  function hx(h, d) { try { h = String(h).replace('#', ''); if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2]; var n = parseInt(h, 16); if (isNaN(n)) return d; return ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255); } catch (e) { return d; } }
  var GOLD = TH.ouro || '#ffb43a', GOLDL = TH.ouroClaro || '#ffe7ae', ENR = hx(TH.energia, '111,123,255'), ENL = hx(TH.energiaClara, '169,184,255'), GOLDR = hx(GOLD, '255,180,58'), GOLDLR = hx(GOLDL, '255,231,174');
  var qs = {}; try { location.search.replace(/^\?/, '').split('&').forEach(function (p) { var s = p.split('='); if (s[0]) qs[s[0]] = decodeURIComponent(s[1] || ''); }); } catch (e) {}
  if (qs.chat === 'off' || C.ativado === false) return;
  var MODO = qs.chat === 'sim' ? 'simulacao' : C.modo;
  var intro = !(SC.efeitos && SC.efeitos.intro === false) && !qs.t;

  var art, root, list, empty, headEl, lineEl, stat, statItem, dot, fxc, queue = [], stopped = false;
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function num(v, d, mn, mx) { v = Number(v); if (!isFinite(v)) v = d; return Math.max(mn, Math.min(mx, v)); }
  function fxk(n) { return num(C.efeitos && C.efeitos[n], 1, 0, 3); }

  /* ================= canvas de texto (supersampling) ================= */
  var SS = Math.round(num(C.suavizacao, 2, 1, 3)), reg = [];
  var ROOT = document.documentElement;
  var PPK = null, PPV = 1;   // cache do px por rem: só recalcula quando o font-size do <html> muda (ler o estilo inline não força layout)
  function ppr() { var k = ROOT.style.fontSize; if (k && k === PPK) return PPV; PPV = parseFloat(getComputedStyle(ROOT).fontSize) || 1; PPK = k; return PPV; }
  function K() { return ppr() * Math.min(window.devicePixelRatio || 1, 2) * SS; }
  var mctx = document.createElement('canvas').getContext('2d');
  function setFont(x, font, ls) { x.font = font; try { x.letterSpacing = (ls || 0) + 'px'; } catch (e) {} }
  function paint(it) {
    var c = it.c, dp = Math.min(window.devicePixelRatio || 1, 2), pr = ppr();
    var dw = Math.max(1, Math.ceil(it.w * pr * dp - 0.001)), dh = Math.max(1, Math.ceil(it.h * pr * dp - 0.001));   // tamanho em pixels do ecrã (inteiro)
    c.width = dw * SS; c.height = dh * SS;
    c.style.width = (dw / dp / pr) + 'rem'; c.style.height = (dh / dp / pr) + 'rem';
    var x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
    x.setTransform(c.width / it.w, 0, 0, c.height / it.h, 0, 0); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    try { it.draw(x, c.width / it.w); } catch (e) {}
  }
  function mk(cls, w, h, draw) { var c = document.createElement('canvas'); c.className = cls; var it = { c: c, w: w, h: h, draw: draw }; reg.push(it); paint(it); c._it = it; return it; }
  function repaintAll() {
    reg.forEach(paint);
  }
  // desenha uma linha de texto: brilho (sombra) + corpo nítido
  function drawLine(x, k, txt, font, ls, fill, px, base, glow, blur, shade) {
    setFont(x, font, ls); x.textBaseline = 'alphabetic'; x.fillStyle = fill;
    if (glow && blur) { x.save(); x.shadowColor = glow; x.shadowBlur = blur * k; x.fillText(txt, px, base); x.restore(); }
    x.save();
    if (shade) { x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = shade * k; x.shadowOffsetY = 1 * k; }
    x.fillText(txt, px, base); x.restore();
  }
  function metrics(font, ls, txt) { setFont(mctx, font, ls); var m = mctx.measureText(txt); return { w: m.width }; }
  // texto simples em canvas -> <span class=wrap> (com camada .hi opcional para o brilho que passa)
  function textEl(cls, txt, font, o) {
    o = o || {}; var ls = o.ls || 0, pad = o.pad == null ? 12 : o.pad, fs = o.fs, lh = o.lh || fs * 1.25, base = o.base || fs * 0.92;
    var tw = Math.ceil(metrics(font, ls, txt).w) + (ls ? 0 : 0);
    var wrap = el('span', cls); wrap.style.width = tw + 'rem'; wrap.style.height = lh + 'rem';
    function mkLayer(layerCls, fillFn, glow, blur) {
      var it = mk(layerCls, tw + pad * 2, lh + pad * 2, function (x, k) {
        drawLine(x, k, txt, font, ls, fillFn(x), pad, pad + base, glow, blur, o.shade);
      });
      it.c.style.left = -pad + 'rem'; it.c.style.top = -pad + 'rem'; wrap.appendChild(it.c); return it;
    }
    var main = mkLayer('tx-b', function (x) { if (o.grad) { var g = x.createLinearGradient(0, pad, 0, pad + lh); o.grad.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; } return o.color || '#fff'; }, o.glow, o.blur);
    if (o.shine) { var hi = mkLayer('tx-h', function () { return 'rgba(255,255,255,.95)'; }, '', 0); hi.c.style.setProperty('--sw', o.shine + 's'); hi.c.style.setProperty('--swd', (Math.random() * o.shine).toFixed(2) + 's'); }
    return { wrap: wrap, w: tw, main: main };
  }

  /* ================= estrutura ================= */
  function build() {
    art = document.getElementById('art'); if (!art) return false;
    root = el('div', 'chat'); root.id = 'chat';
    var s = root.style;
    s.left = (num(C.x, 64, -400, 1900) - 16) + 'rem'; s.top = (num(C.y, 236, 0, 1080) - 16) + 'rem';   // 16 px de folga em volta para os brilhos não serem cortados
    s.width = (num(C.largura, 420, 200, 1200) + 32) + 'rem'; s.height = (num(C.altura, 620, 120, 1080) + 16) + 'rem';
    var bar = C.cores.barra || GOLD;
    s.setProperty('--c-bar', bar); s.setProperty('--c-bg', C.cores.fundo || '10,8,24'); s.setProperty('--c-bga', String(num(C.cores.fundoOpacidade, 0.5, 0, 1)));
    s.setProperty('--c-d', (intro ? 5.0 : 0) + 's');
    s.setProperty('--f-led', String(fxk('led'))); s.setProperty('--f-av', String(fxk('avatar'))); s.setProperty('--f-nm', String(fxk('nomes'))); s.setProperty('--f-hd', String(fxk('cabecalho')));
    if (!fxk('led')) root.classList.add('no-led');
    if (!fxk('avatar')) root.classList.add('no-av-fx');
    if (!fxk('nomes')) root.classList.add('no-nm-fx');
    if (!fxk('cabecalho')) root.classList.add('no-hd-fx');
    var head = el('div', 'chat-head');
    dot = el('i', 'chat-dot'); head.appendChild(dot);
    var ice = GOLDL;
    var t = textEl('chat-title', String(C.titulo || ''), '600 19px HKBarlow, Barlow Condensed, sans-serif', { fs: 19, ls: 8, pad: 28, color: ice, glow: 'rgba(' + ENR + ',.75)', blur: 10, shade: 2, shine: fxk('cabecalho') ? 6 : 0 });
    head.appendChild(t.wrap);
    head.appendChild(el('i', 'chat-line'));
    stat = el('span', 'chat-stat'); if (C.mostrarEstado === false) stat.style.display = 'none';
    head.appendChild(stat);
    list = el('div', 'chat-list');
    empty = el('div', 'chat-empty'); empty.appendChild(textEl('', String(C.textoVazio || ''), '500 20px HKBarlow, Barlow Condensed, sans-serif', { fs: 20, ls: 1, pad: 8, color: 'rgba(' + ENL + ',.6)', shade: 2 }).wrap);
    root.appendChild(head); root.appendChild(list); root.appendChild(empty);
    headEl = head; lineEl = head.querySelector('.chat-line'); fitLine();
    // fumaça branca ao lado das barras
    fxc = el('canvas', 'chat-fx'); root.appendChild(fxc);
    var ref = document.getElementById('marca'); art.insertBefore(root, ref || null);
    return true;
  }
  function fitLine() {
    try { var pr = ppr(), dp = Math.min(window.devicePixelRatio || 1, 2); lineEl.style.height = (Math.max(1, Math.round(2 * pr * dp)) / dp / pr) + 'rem'; } catch (e) {}
  }
  function status(txt, mode) {
    try {
      dot.setAttribute('data-m', mode || '');
      if (!stat || C.mostrarEstado === false) return;
      reg = reg.filter(function (it) { return !stat.contains(it.c); }); stat.innerHTML = ''; var live = mode === 'live' || mode === 'sim';
      var e = textEl('', txt, '600 14px HKBarlow, Barlow Condensed, sans-serif', { fs: 14, ls: 3.4, pad: 20, color: live ? '#f4f1ff' : 'rgba(' + ENL + ',.72)', glow: live ? 'rgba(' + ENL + ',.8)' : '', blur: live ? 8 : 0, shade: 2, lh: 18, shine: (live && fxk('cabecalho')) ? 5 : 0 });
      stat.appendChild(e.wrap);
    } catch (x) {}
  }

  /* ---------- avatar (DecAPI, reserva IVR; cache local 24 h) ---------- */
  var AK = 'hyakkizin1:enc:avatars:v1', pend = {}, cache = {};
  try { cache = JSON.parse(localStorage.getItem(AK)) || {}; } catch (e) {}
  function official(u) { return typeof u === 'string' && /^https:\/\/static-cdn\.jtvnw\.net\/[^\s"'()<>]+$/.test(u) ? u : ''; }
  function timed(url) {
    var ac = (window.AbortController ? new AbortController() : null), t = setTimeout(function () { try { ac && ac.abort(); } catch (e) {} }, 4000);
    return fetch(url, ac ? { signal: ac.signal } : {}).then(function (r) { clearTimeout(t); if (!r.ok) throw 0; return r; }, function (e) { clearTimeout(t); throw e; });
  }
  function lookup(login) {
    return timed('https://decapi.me/twitch/avatar/' + login).then(function (r) { return r.text(); }).then(function (t) { var u = official(t.trim()); if (u) return u; throw 0; })
      .catch(function () { return timed('https://api.ivr.fi/v2/twitch/user?login=' + login).then(function (r) { return r.json(); }).then(function (d) { return official(d && d[0] && d[0].logo) || ''; }); })
      .catch(function () { return ''; });
  }
  function avatarFor(login) {
    if (!/^[a-z0-9_]{1,25}$/.test(login)) return Promise.resolve('');
    var h = cache[login]; if (h && Date.now() - h.t < (h.u ? 864e5 : 3 * 36e5)) return Promise.resolve(h.u);
    if (!pend[login]) pend[login] = lookup(login).then(function (u) {
      delete pend[login]; cache[login] = { u: u, t: Date.now() };
      var ks = Object.keys(cache); if (ks.length > 300) delete cache[ks[0]];
      try { localStorage.setItem(AK, JSON.stringify(cache)); } catch (e) {}
      return u;
    });
    return pend[login];
  }
  function hue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function chamfer(x, w, h, c) { x.beginPath(); x.moveTo(c, 0); x.lineTo(w, 0); x.lineTo(w, h - c); x.lineTo(w - c, h); x.lineTo(0, h); x.lineTo(0, c); x.closePath(); }

  var AV = 38;
  function avatarEl(name, low, login) {
    var wrap = el('span', 'cm-av'), img = null, hh = hue(low || name), pad = 3;
    var it = mk('av-c', AV + pad * 2, AV + pad * 2, function (x, k) {
      x.save(); x.translate(pad, pad); x.beginPath(); x.arc(AV / 2, AV / 2, AV / 2, 0, Math.PI * 2); x.closePath(); x.clip();
      var g = x.createLinearGradient(0, 0, AV, AV); g.addColorStop(0, 'hsl(' + hh + ',55%,36%)'); g.addColorStop(1, 'hsl(' + ((hh + 30) % 360) + ',60%,16%)');
      x.fillStyle = g; x.fillRect(0, 0, AV, AV);
      if (img) { x.drawImage(img, 0, 0, AV, AV); }
      else { setFont(x, '800 19px HKSaira, sans-serif', 0); x.fillStyle = '#eaf6ff'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillText((name || '?').charAt(0).toUpperCase(), AV / 2, AV / 2 + 6.6); }
      x.restore();
      x.save(); x.translate(pad, pad); x.beginPath(); x.arc(AV / 2, AV / 2, AV / 2 - .8, 0, Math.PI * 2); x.closePath();
      var bg = x.createLinearGradient(0, 0, AV, AV); bg.addColorStop(0, 'rgba(' + GOLDLR + ',.95)'); bg.addColorStop(.5, 'rgba(' + GOLDR + ',.7)'); bg.addColorStop(1, 'rgba(' + ENL + ',.9)');
      x.strokeStyle = bg; x.lineWidth = 1.6; x.stroke(); x.restore();
    });
    it.c.style.left = -pad + 'rem'; it.c.style.top = -pad + 'rem';
    wrap.appendChild(it.c);
    var sh = el('i', 'av-shine'); sh.style.setProperty('--sd', (Math.random() * 6).toFixed(2) + 's'); wrap.appendChild(sh);
    if (login) avatarFor(login).then(function (u) {
      if (!u) return; var im = new Image(); im.referrerPolicy = 'no-referrer'; im.decoding = 'async';
      var go = function () { img = im; paint(it); }; im.onload = function () { if (im.decode) im.decode().then(go, go); else go(); }; im.onerror = function () {}; im.src = u;
    });
    return wrap;
  }

  /* ---------- texto da mensagem (quebra de linha + emotes) ---------- */
  var emotes = {}, TLS = 0.5;   // espaçamento extra entre letras (px da arte)
  function emoteImg(id, owner) {
    var e = emotes[id]; if (!e) { var im = new Image(); e = emotes[id] = { im: im, ok: false, fail: false, cbs: [] }; im.referrerPolicy = 'no-referrer'; im.decoding = 'async'; var go = function () { e.ok = true; e.cbs.forEach(function (f) { f(); }); e.cbs = []; }; im.onload = function () { if (im.decode) im.decode().then(go, go); else go(); }; im.onerror = function () { e.fail = true; e.cbs = []; }; im.src = 'https://static-cdn.jtvnw.net/emoticons/v2/' + id + '/default/dark/2.0'; }
    if (!e.ok && !e.fail) e.cbs.push(owner);
    return e;
  }
  function parts(text, ranges) {
    var chars = Array.from(text), pieces = [], i, j, out = [], cur = 0;
    var groups = (ranges || '').split('/');
    for (i = 0; i < groups.length; i++) {
      var p = groups[i].split(':'); if (!p[1] || !/^[\w-]+$/.test(p[0])) continue;
      var rs = p[1].split(',');
      for (j = 0; j < rs.length; j++) { var se = rs[j].split('-').map(Number); if (isFinite(se[0]) && isFinite(se[1]) && se[0] >= 0 && se[1] >= se[0] && se[1] < chars.length) pieces.push({ s: se[0], e: se[1], id: p[0] }); }
    }
    pieces.sort(function (a, b) { return a.s - b.s; });
    for (i = 0; i < pieces.length; i++) { var g = pieces[i]; if (g.s < cur) continue; if (g.s > cur) out.push(chars.slice(cur, g.s).join('')); out.push({ id: g.id, alt: chars.slice(g.s, g.e + 1).join('') }); cur = g.e + 1; }
    if (cur < chars.length) out.push(chars.slice(cur).join(''));
    return out;
  }
  function layout(ps, maxW, fs, maxLines, font) {
    setFont(mctx, font, TLS);
    var spW = mctx.measureText(' ').width, emW = fs * 1.12, toks = [], lines = [[]], cw = 0, over = false;
    ps.forEach(function (p) {
      if (typeof p === 'string') p.split(/( +)/).forEach(function (s) { if (!s) return; if (/^ +$/.test(s)) toks.push({ k: 'sp', w: spW * s.length }); else toks.push({ k: 'w', t: s, w: mctx.measureText(s).width }); });
      else toks.push({ k: 'e', e: p, w: emW });
    });
    function cur() { return lines[lines.length - 1]; }
    function nl() { if (lines.length >= maxLines) { over = true; return false; } lines.push([]); cw = 0; return true; }
    outer: for (var i = 0; i < toks.length; i++) {
      var t = toks[i];
      if (t.k === 'sp') { if (cw === 0) continue; if (cw + t.w > maxW) { if (!nl()) break; continue; } cur().push(t); cw += t.w; continue; }
      if (t.k === 'w' && t.w > maxW) {
        var buf = '', chs = Array.from(t.t);
        for (var j = 0; j < chs.length; j++) {
          var w2 = mctx.measureText(buf + chs[j]).width;
          if (cw + w2 > maxW && (buf || cw > 0)) { if (buf) { cur().push({ k: 'w', t: buf, w: mctx.measureText(buf).width }); } if (!nl()) break outer; buf = chs[j]; } else buf += chs[j];
        }
        if (buf) { var bw = mctx.measureText(buf).width; cur().push({ k: 'w', t: buf, w: bw }); cw += bw; }
        continue;
      }
      if (cw + t.w > maxW && cw > 0) { if (!nl()) break; }
      cur().push(t); cw += t.w;
    }
    if (over) {
      var L = cur(), ew = mctx.measureText('…').width, lw = L.reduce(function (a, t) { return a + t.w; }, 0);
      while (L.length && (lw + ew > maxW || L[L.length - 1].k === 'sp')) { lw -= L.pop().w; }
      L.push({ k: 'w', t: '…', w: ew });
    }
    return { lines: lines, emW: emW };
  }
  function bodyEl(text, ranges, maxW) {
    var fs = num(C.tamanhoTexto, 25, 10, 60), font = '600 ' + fs + 'px HKBarlow, Barlow Condensed, sans-serif', lh = Math.round(fs * 1.22), pad = 8;
    var L = layout(parts(text, ranges), maxW, fs, Math.round(num(C.linhasMax, 3, 1, 8)), font), h = L.lines.length * lh;
    var wrap = el('div', 'cm-text'); wrap.style.height = h + 'rem'; wrap.style.width = maxW + 'rem';
    var it;   // (declarado antes: o callback do emote repinta este canvas)
    L.lines.forEach(function (line) { line.forEach(function (t) { if (t.k === 'e') t.e.ref = emoteImg(t.e.id, function () { paint(it); }); }); });
    it = mk('tx-b', maxW + pad * 2, h + pad * 2, function (x, k) {
      setFont(x, font, TLS); x.textBaseline = 'alphabetic'; x.fillStyle = C.cores.texto || '#f1eefc'; x.lineJoin = 'round'; x.lineWidth = 3.2; x.strokeStyle = 'rgba(6,4,16,.55)';
      L.lines.forEach(function (line, li) {
        var px = pad, base = pad + li * lh + fs * 0.9;
        line.forEach(function (t) {
          if (t.k === 'sp') { px += t.w; return; }
          if (t.k === 'w') { x.save(); x.shadowColor = 'rgba(0,0,0,.7)'; x.shadowBlur = 3 * k; x.shadowOffsetY = 1 * k; x.strokeText(t.t, px, base); x.restore(); x.fillText(t.t, px, base); px += t.w; return; }
          var e = t.e.ref; if (e && e.ok) x.drawImage(e.im, px, pad + li * lh + (lh - L.emW) / 2 - 1, L.emW, L.emW);
          px += t.w;
        });
      });
    });
    it.c.style.left = -pad + 'rem'; it.c.style.top = -pad + 'rem'; wrap.appendChild(it.c);
    return wrap;
  }

  var BADGES = {
    broadcaster: ['STREAMER', 'str'], moderator: ['MOD', 'mod'], vip: ['VIP', 'vip'], subscriber: ['SUB', 'sub']
  };
  function badgeEl(label, kind) {
    var font = '600 15px HKBarlow, Barlow Condensed, sans-serif', ls = 1.6, tw = Math.ceil(metrics(font, ls, label).w), W = tw + 16, H = 22, pad = 3;
    var wrap = el('span', 'cm-badge'); wrap.style.width = W + 'rem'; wrap.style.height = H + 'rem';
    var it = mk('bd-c', W + pad * 2, H + pad * 2, function (x, k) {
      x.save(); x.translate(pad, pad);
      chamfer(x, W, H, 5);
      var fill, tc;
      if (kind === 'str') { fill = x.createLinearGradient(0, 0, W, 0); fill.addColorStop(0, GOLDL); fill.addColorStop(1, GOLD); tc = '#1c0f02'; }
      else if (kind === 'mod') { fill = 'rgba(' + ENL + ',.95)'; tc = '#0b0d2e'; }
      else if (kind === 'vip') { fill = x.createLinearGradient(0, 0, W, 0); fill.addColorStop(0, '#ffb1e0'); fill.addColorStop(1, '#c68cff'); tc = '#1d0b2e'; }
      else { fill = 'rgba(' + ENR + ',.32)'; tc = '#e6e9ff'; }
      x.fillStyle = fill; x.fill();
      if (kind === 'sub') { x.save(); x.translate(.5, .5); chamfer(x, W - 1, H - 1, 5); x.strokeStyle = 'rgba(' + ENL + ',.85)'; x.lineWidth = 1; x.stroke(); x.restore(); }
      setFont(x, font, ls); x.fillStyle = tc; x.textBaseline = 'alphabetic'; x.fillText(label, 8 + ls / 2, H / 2 + 5.2);
      x.restore();
    });
    it.c.style.left = -pad + 'rem'; it.c.style.top = -pad + 'rem'; wrap.appendChild(it.c);
    return wrap;
  }

  /* ---------- mensagens ---------- */
  function relayout() {
    var rows = list.children, live = [], i;
    for (i = 0; i < rows.length; i++) if (!rows[i].classList.contains('out')) live.push(rows[i]);
    var maxN = Math.round(num(C.maxMensagens, 7, 1, 40));
    var H = Math.max(60, root.clientHeight / ppr() - headEl.offsetHeight / ppr() - 16 - 46) * ppr(), sum = 0;
    function h(r) { var n = r.firstChild; return n ? n.scrollHeight : 0; }
    for (i = 0; i < live.length; i++) sum += h(live[i]);
    while (live.length > 1 && (live.length > maxN || sum > H)) { var o = live.shift(); sum -= h(o); drop(o); }
    for (i = 0; i < live.length; i++) live[i].style.setProperty('--age', String(live.length - 1 - i));
    root.classList.toggle('has', live.length > 0);
  }
  function drop(r) {
    if (r.classList.contains('out')) return;
    r.classList.add('out'); r.classList.remove('in');
    setTimeout(function () { try { reg = reg.filter(function (it) { return !r.contains(it.c); }); r.remove(); } catch (e) {} }, 700);
  }
  function add(name, text, tags) {
    tags = tags || {};
    var low = (tags.login || name || '').toLowerCase();
    if (C.ocultarBots && C.ocultarBots.indexOf(low) >= 0) return;
    if (C.ocultarComandos && /^\s*!/.test(text)) return;
    var W = num(C.largura, 420, 200, 1200), ind = C.mostrarAvatar !== false ? AV + 10 : 0;
    var row = el('article', 'cmsg'); row.setAttribute('data-id', tags.id || ''); row.setAttribute('data-user', tags['user-id'] || '');
    var inner = el('div', 'cm-in'), head = el('div', 'cm-head');
    inner.appendChild(el('i', 'cm-glow')); inner.appendChild(el('i', 'cm-spark'));
    if (C.mostrarAvatar !== false) head.appendChild(avatarEl(name, low, tags.login));
    var nsz = num(C.tamanhoNome, 22, 10, 50), nm = String(name || low || 'Twitch'), nfont = '800 ' + nsz + 'px HKSaira, sans-serif';
    var maxNameW = W - 20 - ind - 16 - 120;
    while (nm.length > 1 && metrics(nfont, 0.6, nm).w > maxNameW) nm = nm.slice(0, -1);
    var ncol = (C.cores.corTwitchNoNome && /^#[0-9a-f]{6}$/i.test(tags.color || '')) ? tags.color : (C.cores.nome || GOLDL);
    var ne = textEl('cm-name', nm, nfont, { fs: nsz, ls: 0.6, pad: 24, lh: Math.round(nsz * 1.2), base: nsz * 0.9, grad: [[0, '#ffffff'], [1, ncol]], glow: 'rgba(' + ENR + ',.6)', blur: 9, shade: 2, shine: fxk('nomes') ? 6.5 : 0 });
    head.appendChild(ne.wrap);
    if (C.mostrarBadges !== false) {
      var bs = String(tags.badges || '').split(',');
      for (var i = 0; i < bs.length; i++) { var b = BADGES[bs[i].split('/')[0]]; if (b) head.appendChild(badgeEl(b[0], b[1])); }
    }
    if (C.mostrarHora) { var d = new Date(Number(tags['tmi-sent-ts']) || Date.now()); var te = textEl('cm-time', ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2), '500 15px HKBarlow, sans-serif', { fs: 15, ls: 1.5, pad: 8, color: 'rgba(' + ENL + ',.6)', shade: 2 }); head.appendChild(te.wrap); }
    var body = bodyEl(String(text || ''), tags.emotes, W - 20 - ind - 18);
    body.style.marginLeft = (20 + ind) + 'rem';
    inner.appendChild(head); inner.appendChild(body); row.appendChild(inner);
    list.appendChild(row);
    relayout();   // já leu medidas (layout forçado): o estado inicial (fechado) da linha já tem estilo calculado e a transição começa
    row.classList.add('in');
    var life = num(C.tempoVida, 0, 0, 3600);
    if (life > 0) setTimeout(function () { drop(row); relayout(); }, life * 1000);
  }
  function enqueue(name, text, tags) { if (queue.length < Math.round(num(C.filaMax, 30, 1, 200))) queue.push([name, text, tags]); }
  setInterval(function () { var q = queue.shift(); if (q) { try { add(q[0], q[1], q[2]); } catch (e) {} } }, num(C.intervaloEntrada, 0.38, 0.05, 10) * 1000);

  /* ---------- fumaça branca ao longo das barras ---------- */
  function smoke() {
    var f = fxk('fumaca'); if (!f || !fxc) return;
    var x = fxc.getContext('2d'), sprite = document.createElement('canvas'); sprite.width = sprite.height = 64;
    var sx = sprite.getContext('2d'), g = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(.35, 'rgba(255,240,222,.4)'); g.addColorStop(1, 'rgba(255,240,222,0)');
    sx.fillStyle = g; sx.fillRect(0, 0, 64, 64);
    var P = [], last = performance.now(), rects = [], rt = 0, acc = {}, kk = 1, W = 0, H = 0, dirty = false;
    function size() {
      W = root.clientWidth / ppr(); H = root.clientHeight / ppr(); kk = ppr() * Math.min(window.devicePixelRatio || 1, 2) * 0.75;
      fxc.width = Math.max(1, Math.round(W * kk)); fxc.height = Math.max(1, Math.round(H * kk)); fxc.style.width = W + 'rem'; fxc.style.height = H + 'rem';
    }
    size(); window.addEventListener('resize', function () { setTimeout(size, 200); });
    function frame(now) {
      var dt = Math.min(0.06, (now - last) / 1000); last = now;
      try {
        if (now - rt > 160) {
          rt = now; rects = []; var pr = ppr();
          for (var i = 0; i < list.children.length; i++) { var r = list.children[i]; if (r.classList.contains('out') || !r.classList.contains('in')) continue; rects.push({ id: i, top: r.offsetTop / pr, h: Math.max(0, r.offsetHeight / pr - 12), age: Number(r.style.getPropertyValue('--age')) || 0 }); }
        }
        if (P.length < 90) rects.forEach(function (r) {
          if (r.h < 20) return;
          acc[r.id] = (acc[r.id] || 0) + dt * (r.h / 38) * f * Math.max(0.35, 1 - r.age * 0.12);
          while (acc[r.id] > 1) { acc[r.id] -= 1; P.push({ x: 18 + Math.random() * 3, y: r.top + 4 + Math.random() * (r.h - 8), vx: 9 + Math.random() * 13, vy: -(4 + Math.random() * 14), r0: 8 + Math.random() * 5, r1: 28 + Math.random() * 22, l: 3.2 + Math.random() * 2, a: 0, ph: Math.random() * 6.28, pk: .2 + Math.random() * .12 }); }
        });
        if (!P.length) { if (dirty) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, fxc.width, fxc.height); dirty = false; } requestAnimationFrame(frame); return; }   // parado: não repinta o canvas
        dirty = true;
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, fxc.width, fxc.height); x.setTransform(kk, 0, 0, kk, 0, 0);
        for (var j = P.length - 1; j >= 0; j--) {
          var p = P[j]; p.a += dt; var u = p.a / p.l; if (u >= 1) { P.splice(j, 1); continue; }
          p.x += (p.vx + Math.sin(p.a * 1.7 + p.ph) * 6) * dt; p.y += (p.vy + Math.cos(p.a * 1.3 + p.ph) * 4) * dt;
          var rad = p.r0 + (p.r1 - p.r0) * Math.sqrt(u), al = Math.sin(Math.PI * Math.pow(u, 0.7)) * p.pk * Math.min(1.4, f);
          x.globalAlpha = Math.max(0, al); x.drawImage(sprite, p.x - rad, p.y - rad, rad * 2, rad * 2);
        }
        x.globalAlpha = 1;
      } catch (e) {}
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- simulação ---------- */
  function simulate() {
    var L = (C.simulacao && C.simulacao.mensagens) || [], i = 0, iv = num(C.simulacao && C.simulacao.intervalo, 3.2, 0.6, 60) * 1000;
    status('SIMULAÇÃO', 'sim');
    function next() {
      var m = L[i % L.length]; i++;
      if (m) enqueue(m[0], m[1], { login: '', badges: m[2] === 'sub' ? 'subscriber/1' : m[2] === 'mod' ? 'moderator/1' : m[2] === 'vip' ? 'vip/1' : m[2] === 'str' ? 'broadcaster/1' : '', 'tmi-sent-ts': Date.now() });
    }
    var warm = qs.t ? 3 : 0;
    for (var k = 0; k < Math.min(warm, L.length); k++) next();
    setInterval(next, iv);
  }

  /* ---------- Twitch (IRC por WebSocket, anónimo) ---------- */
  function twitch() {
    var channel = String(C.canal || '').toLowerCase().trim();
    if (!/^[a-z0-9_]{1,25}$/.test(channel)) { status('CANAL INVÁLIDO', 'err'); return; }
    var sock, attempt = 0, retry, tmo, lastRx = Date.now();
    function parse(line) {
      var m = /^(?:@([^ ]+) )?(?::([^ ]+) )?(\w+)(?: ([^:]*?))?(?: :(.*))?$/.exec(line); if (!m) return;
      var tags = {}; (m[1] || '').split(';').forEach(function (pr) { if (!pr) return; var i = pr.indexOf('='); tags[pr.slice(0, i)] = pr.slice(i + 1).replace(/\\s/g, ' '); });
      var cmd = m[3], body = m[5] || '';
      if (cmd === 'PING') { sock.send('PONG :' + body + '\r\n'); return; }
      if (cmd === '001') { sock.send('JOIN #' + channel + '\r\n'); return; }
      if ((cmd === 'JOIN' || cmd === '366') && (m[4] || '').split(' ').indexOf('#' + channel) >= 0) { clearTimeout(tmo); attempt = 0; status('LIGADO', 'live'); return; }
      if (cmd === 'PRIVMSG') { var login = ((m[2] || '').split('!')[0] || '').toLowerCase(); tags.login = login; enqueue(tags['display-name'] || login || 'Twitch', body, tags); return; }
      if (cmd === 'CLEARMSG' || cmd === 'CLEARCHAT') {
        Array.prototype.slice.call(list.children).forEach(function (r) {
          if (cmd === 'CLEARMSG' ? r.getAttribute('data-id') === tags['target-msg-id'] : (!tags['target-user-id'] || r.getAttribute('data-user') === tags['target-user-id'])) drop(r);
        });
        relayout(); return;
      }
      if (cmd === 'RECONNECT') sock.close();
    }
    function connect() {
      status(attempt ? 'A RELIGAR' : 'A LIGAR', 'wait');
      try { sock = new WebSocket('wss://irc-ws.chat.twitch.tv:443'); } catch (e) { status('SEM LIGAÇÃO', 'err'); return; }
      tmo = setTimeout(function () { try { sock.close(); } catch (e) {} }, 18000);
      sock.onopen = function () {
        sock.send('CAP REQ :twitch.tv/tags twitch.tv/commands twitch.tv/membership\r\n');
        sock.send('PASS SCHMOOPIIE\r\n');
        sock.send('NICK justinfan' + Math.floor(100000 + Math.random() * 899999) + '\r\n');
      };
      sock.onmessage = function (e) { lastRx = Date.now(); String(e.data).split('\r\n').filter(Boolean).forEach(function (l) { try { parse(l); } catch (x) {} }); };
      sock.onclose = function () {
        clearTimeout(tmo); if (stopped) return; status('SEM LIGAÇÃO', 'err');
        retry = setTimeout(connect, Math.min(60000, 2000 * Math.pow(2, Math.min(attempt++, 5))));
      };
      sock.onerror = function () { try { sock.close(); } catch (e) {} };
    }
    // mantém a ligação viva: PING a cada 4 min e religa se ficar 7 min sem receber nada
    setInterval(function () { try { if (sock && sock.readyState === 1) sock.send('PING :tmi.twitch.tv\r\n'); } catch (e) {} }, 240000);
    setInterval(function () { try { if (sock && sock.readyState === 1 && Date.now() - lastRx > 420000) sock.close(); } catch (e) {} }, 30000);
    window.addEventListener('pagehide', function () { stopped = true; clearTimeout(retry); clearTimeout(tmo); try { sock && sock.close(); } catch (e) {} });
    connect();
  }

  function init() {
    try {
      if (!build()) return;
      if (MODO === 'simulacao') simulate(); else twitch();
      smoke();
      var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(function () { fitLine(); repaintAll(); relayout(); }, 220); });
    } catch (e) {}
  }
  var ready = false;
  function go() { if (ready) return; ready = true; init(); }
  function boot() {
    try {
      if (document.fonts && document.fonts.load) {
        Promise.all(['800 20px HKSaira', '600 20px HKBarlow', '500 20px HKBarlow'].map(function (f) { return document.fonts.load(f, 'ÁÇ0aA'); })).then(go, go);
        setTimeout(go, 1500);
      } else go();
    } catch (e) { go(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
