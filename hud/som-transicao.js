/* =====================================================================
   HYAKKIZIN1 · SOM DE TRANSIÇÃO DE CENA  (som-transicao.js)
   ---------------------------------------------------------------------
   Módulo ISOLADO: não mexe em nenhuma animação, layout ou lógica de
   entrada/saída da overlay. Ele só escuta o ciclo de vida da página
   (carregou / ficou visível / ficou oculta) e toca UM som sintetizado.

   - Desligado por padrão. Tudo é configurado em config.js > somTransicao.
   - Sem arquivo de áudio: o som é gerado na hora (WebAudio).
   - Com "ativado: false" o módulo não cria AudioContext nem timers.
   - Anti-duplo-disparo (4 travas):
       1) uma vez por "aparição" (só rearma depois de a fonte ficar oculta);
       2) não toca de novo enquanto o som anterior ainda está tocando;
       3) intervaloMin: tempo mínimo entre dois sons, MESMO após recarregar a
          página (guarda o horário no localStorage);
       4) se a fonte for ocultada durante o atraso/som, cancela / faz fade-out.
   - Testes no navegador comum:  index.html?som=teste  (clique na página
     toca o som, sem travas)  |  ?som=1 liga  |  ?som=0 desliga
     ?somvol=0.4  ?somtipo=vazio
   ===================================================================== */
(function () {
  'use strict';
  if (window.TransicaoSom) return;            // nunca carrega duas vezes

  /* ---------- configuração (config.js > somTransicao) + padrões ---------- */
  var KEYS = ['SS_CONFIG', 'HUD_CONFIG', 'ENC_CONFIG'], root = null;
  for (var i = 0; i < KEYS.length; i++) { if (window[KEYS[i]] && typeof window[KEYS[i]] === 'object') { root = window[KEYS[i]]; break; } }
  var DEF = {
    ativado: false,          // false = totalmente desligado
    tipo: 'abertura',        // abertura | vazio | pulso | lamina | abismo
    volume: 0.4,             // 0 a 1, curva suave (0.25 quase subliminar, 0.40 discreto, 0.70 presente). Nunca passa de ~-10 dBFS
    atraso: 0,               // segundos de espera antes de tocar
    reverb: 0.4,             // 0 a 1: "ar" do som (0 = seco)
    graves: 1,               // 0 a 1.5: quanto de grave (0 tira o corpo grave, bom em fone pequeno)
    gatilho: 'visivel',      // 'visivel' = quando a fonte aparece | 'ativo' = só quando vai pro programa (ao vivo)
    tocarAoCarregar: true,   // toca quando a página carrega já visível (OBS com "desligar fonte quando oculta")
    tocarAoMostrar: true,    // toca quando o OBS avisa que a fonte voltou a ficar visível
    pararAoOcultar: true,    // se ocultar enquanto toca: fade-out rápido
    intervaloMin: 3          // segundos mínimos entre dois sons (vale também após recarregar)
  };
  var U = (root && root.somTransicao) || {}, cfg = {};
  Object.keys(DEF).forEach(function (k) { cfg[k] = (U[k] === undefined || U[k] === null) ? DEF[k] : U[k]; });

  var q = {}; try { new URLSearchParams(location.search).forEach(function (v, k) { q[k] = v; }); } catch (e) {}
  var TESTE = q.som === 'teste';
  if (q.som === '1' || TESTE) cfg.ativado = true;
  if (q.som === '0') cfg.ativado = false;
  if (q.somvol != null && isFinite(+q.somvol)) cfg.volume = +q.somvol;
  if (q.somtipo) cfg.tipo = q.somtipo;

  function num(v, d, lo, hi) { v = +v; if (!isFinite(v)) v = d; return Math.min(hi, Math.max(lo, v)); }
  cfg.ativado = cfg.ativado === true || cfg.ativado === 'true';
  cfg.volume = num(cfg.volume, DEF.volume, 0, 1);
  cfg.atraso = num(cfg.atraso, 0, 0, 30);
  cfg.reverb = num(cfg.reverb, DEF.reverb, 0, 1);
  cfg.graves = num(cfg.graves, 1, 0, 1.5);
  cfg.intervaloMin = num(cfg.intervaloMin, 3, 0, 600);

  /* ---------- síntese (design sonoro: sombrio, grave, "aveludado") ---------- */
  /* reverb longo e ESCURO (agudos morrem rápido; graves cortados antes de entrar para não embolar) */
  function makeIR(A, sec) {
    var sr = A.sampleRate, n = Math.floor(sr * sec), b = A.createBuffer(2, n, sr), pre = Math.floor(sr * 0.022);
    for (var c = 0; c < 2; c++) {
      var d = b.getChannelData(c), lp = 0, lp2 = 0;
      for (var k = 0; k < n; k++) {
        var t = k / n, a = Math.pow(1 - t, 2.0), coef = 0.30 * Math.pow(1 - t, 1.6) + 0.025;
        lp += ((Math.random() * 2 - 1) * a - lp) * coef; lp2 += (lp - lp2) * 0.6;
        d[k] = k < pre ? 0 : lp2 * 2.2;
      }
    }
    return b;
  }
  /* cadeia: dry + reverb escuro -> saturação suave (calor) -> filtros -> compressor -> volume -> limitador -> fade de parada -> saída */
  function makeChain(A, gainMaster) {
    var dry = A.createGain(), wet = A.createGain(), wetHp = A.createBiquadFilter(), conv = A.createConvolver(), wetOut = A.createGain();
    wetHp.type = 'highpass'; wetHp.frequency.value = 140;
    conv.buffer = makeIR(A, 2.2); wetOut.gain.value = 0.9 * cfg.reverb;
    var sum = A.createGain(), sat = A.createWaveShaper(), cv = new Float32Array(1024);
    for (var i = 0; i < cv.length; i++) { var x = i / (cv.length - 1) * 2 - 1; cv[i] = Math.tanh(x * 1.5) / Math.tanh(1.5); }
    sat.curve = cv; sat.oversample = '2x';
    var hp = A.createBiquadFilter(), lp = A.createBiquadFilter(), lp2 = A.createBiquadFilter(), comp = A.createDynamicsCompressor();
    hp.type = 'highpass'; hp.frequency.value = 26; lp.type = 'lowpass'; lp.frequency.value = 7800; lp.Q.value = 0.6;
    lp2.type = 'highshelf'; lp2.frequency.value = 3200; lp2.gain.value = -5;           // tira aspereza dos agudos
    comp.threshold.value = -24; comp.knee.value = 18; comp.ratio.value = 2.6; comp.attack.value = 0.02; comp.release.value = 0.35;
    var master = A.createGain(); master.gain.value = gainMaster;
    var lim = A.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.12;
    var fade = A.createGain(); fade.gain.value = 1;
    dry.connect(sum); wet.connect(wetHp); wetHp.connect(conv); conv.connect(wetOut); wetOut.connect(sum);
    sum.connect(sat); sat.connect(hp); hp.connect(lp); lp.connect(lp2); lp2.connect(comp); comp.connect(master); master.connect(lim); lim.connect(fade); fade.connect(A.destination);
    return { A: A, dry: dry, wet: wet, fade: fade };
  }
  function kit(B) {
    var A = B.A, nbuf = null;
    function route(node, send, pan) {
      var last = node;
      if (pan && A.createStereoPanner) { var p = A.createStereoPanner(); p.pan.value = pan; last.connect(p); last = p; }
      last.connect(B.dry);
      if (send) { var s = A.createGain(); s.gain.value = send; last.connect(s); s.connect(B.wet); }
    }
    /* envelope em sino: sobe com potência "pw" (>1 = crescendo que explode no fim, estilo reverse swell) e desce suave; termina em zero */
    function swell(g, t, rise, fall, peak, pw) {
      var n = 160, c = new Float32Array(n), T = rise + fall; pw = pw || 1;
      for (var k = 0; k < n; k++) {
        var x = k / (n - 1) * T, v = x < rise ? Math.pow((1 - Math.cos(Math.PI * x / rise)) / 2, pw) : (1 + Math.cos(Math.PI * (x - rise) / fall)) / 2;
        c[k] = peak * v;
      }
      g.gain.value = 0; g.gain.setValueCurveAtTime(c, t, T);
    }
    function pluck(g, t, a, d, peak) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0.0001, t + a, d / 4.2); }
    /* oscilador. o: type f f2 pd t peak send pan det lp  +  (rise,fall,pw) OU (a,d) */
    function voice(o) {
      var os = A.createOscillator(), g = A.createGain(), total = o.rise ? o.rise + o.fall : o.a + o.d * 1.6 + 0.2;
      os.type = o.type || 'sine'; os.frequency.setValueAtTime(o.f, o.t);
      if (o.f2) os.frequency.exponentialRampToValueAtTime(o.f2, o.t + (o.pd || total * 0.6));
      if (o.det) os.detune.value = o.det;
      var last = os;
      if (o.lp) {
        var f = A.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 0.5; f.frequency.setValueAtTime(o.lp0 || o.lp, o.t);
        if (o.lp0) f.frequency.exponentialRampToValueAtTime(o.lp, o.t + (o.rise || total * 0.5));
        os.connect(f); last = f;
      }
      last.connect(g);
      if (o.rise) swell(g, o.t, o.rise, o.fall, o.peak, o.pw); else pluck(g, o.t, o.a, o.d, o.peak);
      route(g, o.send, o.pan);
      os.start(o.t); os.stop(o.t + total + 0.15);
    }
    /* ruído MARROM (graves macios, sem chiado) */
    function noiseBuf() {
      if (!nbuf) {
        var n = A.sampleRate * 3; nbuf = A.createBuffer(1, n, A.sampleRate); var d = nbuf.getChannelData(0), last = 0, mx = 0;
        for (var k = 0; k < n; k++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[k] = last; if (Math.abs(last) > mx) mx = Math.abs(last); }
        for (var j = 0; j < n; j++) d[j] = d[j] / mx * 0.9;
      }
      return nbuf;
    }
    /* sopro/whoosh: ruído marrom filtrado com varredura. o: t filt{type,f0,f1,q,d} rise fall peak pw send pan */
    function noise(o) {
      var s = A.createBufferSource(); s.buffer = noiseBuf(); s.loop = true;
      var f = A.createBiquadFilter(), g = A.createGain(), total = o.rise + o.fall;
      f.type = o.filt.type; f.Q.value = o.filt.q || 0.7;
      f.frequency.setValueAtTime(o.filt.f0, o.t); f.frequency.exponentialRampToValueAtTime(Math.max(20, o.filt.f1), o.t + (o.filt.d || total));
      s.connect(f); f.connect(g); swell(g, o.t, o.rise, o.fall, o.peak, o.pw); route(g, o.send, o.pan);
      s.start(o.t, Math.random() * 1.5); s.stop(o.t + total + 0.1);
    }
    /* impacto grave: seno que cai de tom + corpo harmônico (para soar em caixa pequena) + "pancada" de ruído grave bem curta */
    function hit(t, f0, f1, d, peak, send) {
      voice({ type: 'sine', f: f0, f2: f1, pd: 0.28, t: t, a: 0.012, d: d, peak: peak, send: send || 0.12 });
      voice({ type: 'triangle', f: f0 * 2, f2: f1 * 2, pd: 0.22, t: t, a: 0.008, d: d * 0.45, peak: peak * 0.28, send: (send || 0.12) * 1.5, lp: 420 });
      noise({ t: t, filt: { type: 'lowpass', f0: 600, f1: 90, q: 0.7, d: 0.35 }, rise: 0.02, fall: 0.3, peak: peak * 0.5, send: 0.2 });
    }
    /* pad sombrio: serras desafinadas atrás de um passa-baixa que vai abrindo (veludo) */
    function pad(t, notes, rise, fall, peak, lp, send) {
      notes.forEach(function (f, i) {
        [-9, 8].forEach(function (dt, j) {
          voice({ type: 'sawtooth', f: f, t: t + i * 0.04, rise: rise, fall: fall, peak: peak / notes.length * 0.9, send: send == null ? 0.5 : send,
            pan: ((i + j) % 2 ? 1 : -1) * 0.25, det: dt, lp: lp, lp0: lp * 0.45 });
        });
        voice({ type: 'sine', f: f / 2, t: t + i * 0.04, rise: rise, fall: fall, peak: peak / notes.length * 0.5, send: 0.1 });
      });
    }
    /* sino escuro/inarmônico bem baixo (assinatura "metálica" distante) */
    function dark(t, f0, d, peak, send) {
      [1, 2.76, 5.4].forEach(function (r, i) {
        voice({ type: 'sine', f: f0 * r, t: t, a: 0.01, d: d * (1 - i * 0.25), peak: peak * [1, 0.45, 0.18][i], send: send == null ? 0.85 : send, lp: 2400 });
      });
    }
    return { voice: voice, noise: noise, hit: hit, pad: pad, dark: dark };
  }

  /* Presets cinematográficos. f(B, t, gr) -> duração (s). "gr" = fator de graves da config.
     Notas em Ré menor (D2 73,4 | A2 110 | F3 174,6 | D3 146,8) — sombrio, sem acorde brilhante. */
  var PRE = {
    /* ABERTURA (Starting Soon): crescendo escuro de ar -> impacto grave controlado -> cauda longa */
    abertura: function (B, t, gr) {
      var h = kit(B);
      h.noise({ t: t, filt: { type: 'lowpass', f0: 140, f1: 1700, q: 0.8, d: 1.05 }, rise: 1.05, fall: 0.28, peak: 0.55, pw: 2.2, send: 0.3 });
      h.noise({ t: t + 0.3, filt: { type: 'bandpass', f0: 700, f1: 3200, q: 0.9, d: 0.8 }, rise: 0.75, fall: 0.3, peak: 0.07, pw: 2.4, send: 0.5 });
      h.pad(t, [73.4, 110, 146.8, 174.6], 1.05, 1.5, 0.3, 520);
      h.hit(t + 1.05, 64, 36, 1.5, 0.42 * gr, 0.14);
      h.dark(t + 1.05, 146.8, 2.4, 0.06, 0.9);
      return 4.2;
    },
    /* VAZIO (Encerramento): impacto suave que afunda, ar que cai e some, pad que resolve e morre */
    vazio: function (B, t, gr) {
      var h = kit(B);
      h.hit(t, 56, 32, 1.9, 0.4 * gr, 0.18);
      h.noise({ t: t, filt: { type: 'lowpass', f0: 1500, f1: 110, q: 0.7, d: 1.8 }, rise: 0.1, fall: 1.7, peak: 0.42, send: 0.45 });
      h.pad(t + 0.05, [55, 73.4, 87.3], 0.55, 2.3, 0.26, 360, 0.6);
      h.dark(t + 0.1, 110, 3.2, 0.055, 0.95);
      return 4.2;
    },
    /* PULSO (HUD): sopro curto de ar escuro + batida grave seca. Discreto para trocas durante o jogo */
    pulso: function (B, t, gr) {
      var h = kit(B);
      h.noise({ t: t, filt: { type: 'bandpass', f0: 260, f1: 1500, q: 0.8, d: 0.4 }, rise: 0.2, fall: 0.3, peak: 0.34, pw: 1.6, send: 0.25 });
      h.hit(t + 0.17, 74, 44, 0.55, 0.34 * gr, 0.1);
      h.dark(t + 0.17, 196, 1.0, 0.03, 0.8);
      return 1.9;
    },
    /* LÂMINA: corte de ar (lâmina/kunai) sem agudo estridente + batida grave + metal distante */
    lamina: function (B, t, gr) {
      var h = kit(B);
      h.noise({ t: t, filt: { type: 'bandpass', f0: 1100, f1: 4300, q: 1.1, d: 0.35 }, rise: 0.2, fall: 0.38, peak: 0.2, pw: 1.4, send: 0.35 });
      h.noise({ t: t, filt: { type: 'lowpass', f0: 200, f1: 1400, q: 0.7, d: 0.3 }, rise: 0.26, fall: 0.3, peak: 0.34, pw: 1.8, send: 0.2 });
      h.hit(t + 0.24, 82, 46, 0.9, 0.36 * gr, 0.14);
      h.dark(t + 0.25, 329.6, 1.6, 0.05, 0.9);
      return 2.7;
    },
    /* ABISMO: drone de sub + respiro grave, sem nenhum agudo. Para cenas sérias */
    abismo: function (B, t, gr) {
      var h = kit(B);
      h.voice({ type: 'sine', f: 41.2, f2: 36.7, pd: 1.6, t: t, rise: 0.95, fall: 1.35, peak: 0.34 * gr, send: 0.06 });
      h.voice({ type: 'triangle', f: 82.4, t: t, rise: 1.0, fall: 1.3, peak: 0.1 * gr, send: 0.3, lp: 240 });
      h.pad(t, [55, 82.4], 1.0, 1.5, 0.16, 260, 0.6);
      h.noise({ t: t, filt: { type: 'lowpass', f0: 90, f1: 520, q: 0.7, d: 1.1 }, rise: 0.9, fall: 1.1, peak: 0.34, pw: 1.5, send: 0.3 });
      return 3.2;
    }
  };
  /* nomes antigos continuam funcionando */
  var ALIAS = { suave: 'abertura', descida: 'vazio', rapido: 'pulso', cristal: 'lamina', grave: 'abismo' };
  /* compensação: todos os tipos com pico de ~ -10 dBFS e a mesma "energia" no volume 1 (medida por render offline, ponderação A) */
  var TRIM = { abertura: 0.21, vazio: 0.276, pulso: 0.297, lamina: 0.259, abismo: 0.281 };
  var TIPOS = Object.keys(PRE);
  function tipoOk(t) { t = ALIAS[t] || t; return PRE[t] ? t : 'abertura'; }
  function gainFrom(vol) { return vol * vol; }          // curva quadrática: controle fino nos volumes baixos

  /* ---------- reprodução ---------- */
  var ctx = null, playing = false, endTimer = 0, checkTimer = 0, delayTimer = 0, chain = null;
  function log() { if (TESTE && window.console) console.info.apply(console, ['[som-transicao]'].concat([].slice.call(arguments))); }

  function cleanup() {
    clearTimeout(endTimer); clearTimeout(checkTimer); endTimer = checkTimer = 0; playing = false;
    var c = ctx; ctx = chain = null;
    if (c) { try { c.close(); } catch (e) {} }          // fecha o áudio: a fonte some do mixer quando não há som
  }
  function play(forcar) {
    if (playing) { log('ignorado: ainda tocando'); return false; }
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
    try { ctx = new AC({ latencyHint: 'playback' }); } catch (e) { try { ctx = new AC(); } catch (e2) { ctx = null; return false; } }
    var tipo = tipoOk(cfg.tipo);
    chain = makeChain(ctx, gainFrom(cfg.volume) * (TRIM[tipo] || 1));
    var dur = 1.5;
    try { dur = PRE[tipo](chain, ctx.currentTime + 0.04, cfg.graves); } catch (e) { log('erro', e); cleanup(); return false; }
    playing = true;
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) {} }
    /* sem permissão de áudio (navegador comum sem clique): não deixa o som "atrasado" tocar depois */
    if (!TESTE) checkTimer = setTimeout(function () { if (ctx && ctx.state !== 'running') { log('áudio bloqueado: cancelado'); cleanup(); } }, 600);
    endTimer = setTimeout(cleanup, (dur + 0.5) * 1000);
    log('tocando', tipo, 'vol', cfg.volume);
    return true;
  }
  function stop(fadeSeg) {
    clearTimeout(delayTimer); delayTimer = 0;
    if (!playing || !ctx || !chain) { cleanup(); return; }
    var f = fadeSeg == null ? 0.12 : fadeSeg, t = ctx.currentTime;
    try { chain.fade.gain.cancelScheduledValues(t); chain.fade.gain.setValueAtTime(chain.fade.gain.value, t); chain.fade.gain.linearRampToValueAtTime(0, t + f); } catch (e) {}
    clearTimeout(endTimer); endTimer = setTimeout(cleanup, f * 1000 + 60);
  }

  /* ---------- travas anti-duplo-disparo ---------- */
  var LS = 'hk-som:' + (document.title || 'overlay');
  function lastPlay() { try { return +localStorage.getItem(LS) || 0; } catch (e) { return 0; } }
  function markPlay() { try { localStorage.setItem(LS, String(Date.now())); } catch (e) {} }
  var shown = false;          // trava 1: já tocou nesta "aparição"? só rearma ao ficar oculta
  var obsHidden = false;      // o OBS avisou que a fonte está oculta

  function fire(why) {
    delayTimer = 0;
    if (!cfg.ativado || obsHidden) return;
    if (!TESTE && Date.now() - lastPlay() < cfg.intervaloMin * 1000) { log('ignorado: intervaloMin', why); return; }   // trava 3
    if (play()) markPlay();                                                                                          // trava 2 dentro de play()
  }
  function arm(why) {
    if (!cfg.ativado || shown || obsHidden) return;
    shown = true;
    clearTimeout(delayTimer);
    delayTimer = setTimeout(function () { if (shown && !obsHidden && !document.hidden) fire(why); }, Math.max(0.05, cfg.atraso) * 1000);
    log('armado por', why, 'atraso', cfg.atraso);
  }
  function disarm() {
    shown = false; clearTimeout(delayTimer); delayTimer = 0;                                                         // trava 4
    if (cfg.pararAoOcultar && playing) stop(0.12);
  }

  var ev = cfg.gatilho === 'ativo' ? 'obsSourceActiveChanged' : 'obsSourceVisibleChanged';
  var temObs = !!window.obsstudio;
  if (cfg.ativado) {
    window.addEventListener(ev, function (e) {
      var v = !!(e && e.detail && e.detail.visible != null ? e.detail.visible : e && e.detail && e.detail.active);
      obsHidden = !v;
      if (v) { if (cfg.tocarAoMostrar) arm('obs-mostrar'); } else disarm();
    });
    /* fora do OBS (ou como reforço): visibilidade da página. Só age se o OBS não estiver controlando o gatilho. */
    document.addEventListener('visibilitychange', function () {
      if (cfg.gatilho === 'ativo' && temObs) return;
      if (document.hidden) disarm(); else if (cfg.tocarAoMostrar && !obsHidden) arm('pagina-visivel');
    });
    /* carregou */
    var ini = function () {
      if (cfg.tocarAoCarregar && !document.hidden) setTimeout(function () { if (!obsHidden) arm('carga'); }, 250);   // 250ms: dá tempo do OBS avisar se está oculta
    };
    if (document.readyState === 'complete') ini(); else window.addEventListener('load', ini);
    /* modo teste: clique/tecla toca na hora (sem travas), para você ouvir com calma */
    if (TESTE) ['pointerdown', 'keydown'].forEach(function (n) { window.addEventListener(n, function () { if (playing) cleanup(); play(true); }, { passive: true }); });
    /* ao fechar/recarregar a página: silencia */
    window.addEventListener('pagehide', function () { clearTimeout(delayTimer); cleanup(); });
  }

  /* ---------- API / testes ---------- */
  window.TransicaoSom = {
    config: cfg, tipos: TIPOS,
    tocar: function (tipo) { if (tipo) cfg.tipo = tipo; if (playing) cleanup(); return play(true); },   // teste manual (ignora as travas; precisa de cfg.ativado só no automático)
    parar: function () { stop(0.1); },
    estado: function () { return { ativado: cfg.ativado, tocando: playing, armado: shown, ocultoObs: obsHidden, ultimo: lastPlay() }; },
    /* render offline (medição de nível/espectro) */
    _render: function (tipo, seg, vol) {
      var sr = 44100, A = new OfflineAudioContext(2, Math.floor(sr * (seg || 3)), sr), t = tipoOk(tipo);
      var C = makeChain(A, gainFrom(vol == null ? 1 : vol) * (TRIM[t] || 1));
      PRE[t](C, 0.05, cfg.graves);
      return A.startRendering().then(function (b) { return [Array.from(b.getChannelData(0)), Array.from(b.getChannelData(1))]; });
    },
    _trim: TRIM
  };
})();
