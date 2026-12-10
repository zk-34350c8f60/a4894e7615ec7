/* HYAKKIZIN1 · ajustes.js — ponte entre o widget do StreamElements e a overlay hospedada.
   1) ?cfg=<JSON>  : junta (merge) esses valores por cima do config.js (SS_CONFIG / HUD_CONFIG / ENC_CONFIG).
   2) postMessage  : o widget reenvia os avisos do OBS (obsSourceVisibleChanged / obsSourceActiveChanged).
   Carrega logo depois do config.js e antes de tudo o resto. Não mexe em nenhuma animação. */
(function () {
  'use strict';
  var KEYS = ['SS_CONFIG', 'HUD_CONFIG', 'ENC_CONFIG', 'ZED_CONFIG'], root = null;
  for (var i = 0; i < KEYS.length; i++) { if (window[KEYS[i]] && typeof window[KEYS[i]] === 'object') { root = window[KEYS[i]]; break; } }
  function isObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
  function merge(a, b) {
    Object.keys(b).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      if (isObj(b[k]) && isObj(a[k])) merge(a[k], b[k]); else a[k] = b[k];
    });
  }
  var res = { ok: true, aplicado: null, erro: '' };
  try {
    var raw = new URLSearchParams(location.search).get('cfg');
    if (raw && root) { var o = JSON.parse(raw); if (isObj(o)) { merge(root, o); res.aplicado = o; } }
  } catch (e) { res.ok = false; res.erro = String(e && e.message || e); }
  window.ZED_AJUSTES_ESTADO = res;
  /* avisos do OBS reenviados pelo widget */
  window.addEventListener('message', function (e) {
    var d = e && e.data;
    if (!d || typeof d !== 'object' || !d.zedObs) return;
    var t = d.zedObs.tipo;
    if (t !== 'obsSourceVisibleChanged' && t !== 'obsSourceActiveChanged') return;
    try { window.dispatchEvent(new CustomEvent(t, { detail: d.zedObs.detalhe || {} })); } catch (x) {}
  });
  /* avisa o widget (se existir) que a overlay carregou */
  try { if (window.parent && window.parent !== window) window.parent.postMessage({ zedPronto: true, ok: res.ok, erro: res.erro, titulo: document.title }, '*'); } catch (x) {}
})();
