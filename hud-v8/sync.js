// HYAKKIZIN1 · sync.js (versão StreamElements). Mesma interface da versão com servidor local:
//   ZedHUD.watch(fn(state, connected))  e  ZedHUD.edit(change)
// Aqui o estado vive no armazém do StreamElements (SE_API.store), gerido pelo widget que abriu esta página
// (mensagens postMessage). Fora do StreamElements (página aberta direto) funciona em modo local:
// localStorage + BroadcastChannel (só entre abas do mesmo navegador).
globalThis.ZedHUD = (() => {
  const key = ZED_CONFIG.storageKey;
  const switches = ["motion", "showMatches", "showMatchup", "showSocials"];
  const defaults = {earlier: [], ...ZED_CONFIG.defaults};
  function clean(k, v) {
    if (k === "champion" || k === "opponent") { if (typeof v === "string") return v.trim().slice(0, 24); }
    else if (switches.includes(k) && typeof v === "boolean") return v;
    else if (k === "matches" && Array.isArray(v) && v.every(x => x === "V" || x === "D")) return v.slice(-5);
    else if (k === "earlier" && Array.isArray(v) && v.every(x => x === "V" || x === "D")) return v;
    else if ((k === "artLight" || k === "chatSize") && Number.isFinite(v)) {
      const [min, max] = k === "artLight" ? [60, 125] : [22, 38];
      return Math.min(max, Math.max(min, Math.round(v)));
    }
    throw Error("Valor inválido.");
  }
  function sane(o) {              // estado vindo de fora: só chaves conhecidas e válidas
    const out = {...defaults};
    if (o && typeof o === "object") for (const k of Object.keys(defaults)) if (Object.hasOwn(o, k)) { try { out[k] = clean(k, o[k]); } catch {} }
    return out;
  }
  function reduce(st, change) {   // mesma lógica do servidor local (server.cjs > edit)
    const {op, key: k, value} = change || {};
    const next = {...st};
    if (op === "append" || op === "remove" || op === "reset") {
      const games = [...st.earlier, ...st.matches];
      if (op === "append") games.push(clean("matches", [value])[0]);
      if (op === "remove") games.pop();
      if (op === "reset") games.length = 0;
      next.earlier = games.slice(0, -5);
      next.matches = games.slice(-5);
    } else if (op === "set" && k !== "earlier" && Object.hasOwn(defaults, k)) next[k] = clean(k, value);
    else throw Error("Ajuste desconhecido.");
    return next;
  }
  let cached; try { cached = JSON.parse(localStorage.getItem(key)); } catch {}
  let state = sane(cached);
  let connected = false, mode = "espera";
  const watchers = new Set(), pending = new Map();
  let seq = 0;
  const bc = typeof BroadcastChannel === "function" ? new BroadcastChannel(key) : null;
  const publish = () => { for (const fn of watchers) fn(state, connected); };
  const save = () => { try { localStorage.setItem(key, JSON.stringify(state)); } catch {} };
  window.addEventListener("message", e => {
    const d = e.data;
    if (!d || typeof d !== "object") return;
    if (Object.hasOwn(d, "zedState")) {
      mode = "se"; connected = true;
      if (d.zedState) state = sane(d.zedState);
      save(); publish();
    }
    if (d.zedAck) {
      const p = pending.get(d.zedAck);
      if (p) { pending.delete(d.zedAck); clearTimeout(p.t); d.erro ? p.rej(Error(d.erro)) : p.res(); }
    }
  });
  function goLocal() {
    if (mode !== "espera") return;
    mode = "local"; connected = true; publish();
    if (bc) bc.onmessage = e => { state = sane(e.data); publish(); };
  }
  if (window.parent !== window) {
    let tries = 0;
    const ask = () => {
      if (mode !== "espera") return;
      if (++tries > 4) { goLocal(); return; }
      try { window.parent.postMessage({zedPede: true}, "*"); } catch {}
      setTimeout(ask, 1500);
    };
    ask();
  } else goLocal();
  return {
    watch(fn) { watchers.add(fn); fn(state, connected); },
    async edit(change) {
      const next = reduce(state, change);
      if (mode === "se") {
        const id = "e" + (++seq);
        const wait = new Promise((res, rej) => pending.set(id, {res, rej, t: setTimeout(() => { pending.delete(id); rej(Error("O StreamElements não respondeu.")); }, 8000)}));
        window.parent.postMessage({zedSet: next, zedId: id}, "*");
        state = next; save(); publish();   // mostra já; se falhar, o painel avisa
        await wait;
      } else {
        state = next; save(); publish();
        if (bc) bc.postMessage(next);
      }
    }
  };
})();
