(() => {
  const box=document.getElementById("messages"), empty=document.getElementById("empty");
  const label=document.getElementById("status"), dot=document.getElementById("status-dot");
  const timeFormat=new Intl.DateTimeFormat("pt-BR",{hour:"2-digit",minute:"2-digit"});
  const notice=document.getElementById("notice");
  const alertTypes=new Map([
    ["sub","Nova inscrição"],["resub","Inscrição renovada"],
    ["subgift","Inscrição de presente"],["submysterygift","Inscrições de presente"],
    ["raid","Raid recebida"]
  ]);
  const queue=[];
  let playing=false;
  function showNext(){
    playing=queue.length>0;
    if(!playing)return;
    const event=queue.shift();
    document.getElementById("event-type").textContent=event.title;
    document.getElementById("event-name").textContent=event.name;
    notice.hidden=false;
    setTimeout(()=>{
      notice.hidden=true;
      setTimeout(showNext,250);
    },5000);
  }
  function alertEvent(type,name){
    if(!alertTypes.has(type)||!name||queue.length>=8)return;
    queue.push({title:alertTypes.get(type),name});
    if(!playing)showNext();
  }
  function status(text,mode=""){
    label.textContent=text;
    dot.dataset.mode=mode;
    label.parentElement.dataset.mode=mode;
  }
  function appendBody(body,text,ranges){
    const chars=Array.from(text);
    const pieces=[];
    for(const group of (ranges||"").split("/")){
      const [emote,positions]=group.split(":");
      if(!positions || !/^[\w-]+$/.test(emote))continue;
      for(const range of positions.split(",")){
        const [start,end]=range.split("-").map(Number);
        if(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end>=start&&end<chars.length)pieces.push({start,end,emote});
      }
    }
    let cursor=0;
    for(const part of pieces.sort((a,b)=>a.start-b.start)){
      if(part.start<cursor)continue;
      body.append(chars.slice(cursor,part.start).join(""));
      const img=document.createElement("img");img.className="emote";
      img.alt=chars.slice(part.start,part.end+1).join("");
      img.src="https://static-cdn.jtvnw.net/emoticons/v2/"+part.emote+"/default/dark/2.0";
      img.onerror=()=>img.replaceWith(document.createTextNode(img.alt));body.append(img);cursor=part.end+1;
    }
    body.append(chars.slice(cursor).join(""));
  }
  // Foto de perfil: o chat da Twitch não envia o avatar, por isso pedimos o endereço a um
  // serviço público sem chave (DecAPI; IVR como reserva), com limite de 4 s, cache por
  // utilizador (24 h no navegador) e só aceitamos imagens do CDN oficial da Twitch.
  const avatarKey="hyakkizin1:avatars:v1", pending=new Map();
  let avatarCache={};
  try{avatarCache=JSON.parse(localStorage.getItem(avatarKey))||{};}catch{}
  const official=u=>typeof u==="string"&&/^https:\/\/static-cdn\.jtvnw\.net\/[^\s"'()<>]+$/.test(u)?u:"";
  async function fetchTimed(url){
    const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),4000);
    try{const res=await fetch(url,{signal:stop.signal});if(!res.ok)throw Error(res.status);return res;}
    finally{clearTimeout(timer);}
  }
  async function lookupAvatar(login){
    try{const url=official((await (await fetchTimed("https://decapi.me/twitch/avatar/"+login)).text()).trim());if(url)return url;}catch{}
    try{const data=await (await fetchTimed("https://api.ivr.fi/v2/twitch/user?login="+login)).json();const url=official(Array.isArray(data)&&data[0]?.logo);if(url)return url;}catch{}
    return "";
  }
  function avatarFor(login){
    if(!/^[a-z0-9_]{1,25}$/.test(login))return Promise.resolve("");
    const hit=avatarCache[login];
    if(hit && Date.now()-hit.t<(hit.u?864e5:3*36e5))return Promise.resolve(hit.u);
    if(!pending.has(login))pending.set(login,lookupAvatar(login).then(u=>{
      pending.delete(login);avatarCache[login]={u,t:Date.now()};
      const names=Object.keys(avatarCache);if(names.length>400)delete avatarCache[names[0]];
      try{localStorage.setItem(avatarKey,JSON.stringify(avatarCache));}catch{}
      return u;
    }));
    return pending.get(login);
  }
  function add(name,text,tags={}){
    const row=document.createElement("article");row.className="msg";row.dataset.id=tags.id||"";row.dataset.user=tags["user-id"]||"";
    const head=document.createElement("div");head.className="msg-head";
    const who=document.createElement("b");who.className="who";who.textContent=name;
    const time=document.createElement("time");time.className="when";time.textContent=timeFormat.format(new Date(Number(tags["tmi-sent-ts"])||Date.now()));
    const avatar=document.createElement("span");avatar.className="avatar";
    if(tags.login)avatarFor(tags.login).then(url=>{
      if(!url)return;
      const img=new Image();img.alt="";img.referrerPolicy="no-referrer";img.decoding="async";
      img.onload=()=>img.classList.add("ok");img.onerror=()=>img.remove();img.src=url;avatar.append(img);
    });
    head.append(avatar,who,time);
    const body=document.createElement("p"),line=document.createElement("span");line.className="text";body.append(line);appendBody(line,text,tags.emotes);row.append(head,body);box.append(row);
    if(box.children.length>50)box.firstElementChild.remove();empty.hidden=true;
  }
  if(new URLSearchParams(location.search).get("preview")==="1"){
    setTimeout(()=>alertEvent("sub","Exemplo · IoniaMid"),6000);
    status("Prévia · mensagens de exemplo","preview");
    const lines=[["IoniaMid","Cheguei! Vai de Zed nessa próxima?"],["luaazul","Essa skin fica linda nesse cenário."],["kuro.gg","Quero ver esse matchup contra a Ahri 👀"],["Mika","Boa live, Hyakki!"],["shen_na_moita","Qual runa você tá usando hoje?"]];
    lines.forEach(([name,text],i)=>add(name,text,{"tmi-sent-ts":Date.now()-(lines.length-i)*46000}));return;
  }
  const channel=String(ZED_CONFIG.channel).toLowerCase().trim();
  if(!/^[a-z0-9_]{1,25}$/.test(channel)){status("Confira o canal em config.js");return;}
  let socket,attempt=0,retry,timeout,stopped=false;
  function parse(line){
    const m=/^(?:@([^ ]+) )?(?::([^ ]+) )?(\w+)(?: ([^:]*?))?(?: :(.*))?$/.exec(line);
    if(!m)return;
    const tags=Object.fromEntries((m[1]||"").split(";").filter(Boolean).map(pair=>{
      const i=pair.indexOf("=");return [pair.slice(0,i),pair.slice(i+1).replace(/\\s/g," ")];
    }));
    const cmd=m[3],body=m[5]||"";
    if(cmd==="PING"){socket.send("PONG :"+body+"\r\n");return;}
    if(cmd==="001"){socket.send("JOIN #"+channel+"\r\n");return;}
    if((cmd==="JOIN" || cmd==="366") && m[4]?.split(" ").includes("#"+channel)){
      clearTimeout(timeout);attempt=0;status("Chat conectado","live");return;
    }
    if(cmd==="PRIVMSG"){const login=(m[2]?.split("!")[0]||"").toLowerCase();add(tags["display-name"]||login||"Twitch",body,{...tags,login});return;}
    if(cmd==="USERNOTICE"){
      alertEvent(tags["msg-id"],tags["display-name"]||tags.login);
      return;
    }
    if(cmd==="CLEARMSG" || cmd==="CLEARCHAT"){
      for(const row of Array.from(box.children)){
        if(cmd==="CLEARMSG" ? row.dataset.id===tags["target-msg-id"] : !tags["target-user-id"] || row.dataset.user===tags["target-user-id"])row.remove();
      }
      empty.hidden=box.childElementCount!==0;
    }
    if(cmd==="RECONNECT")socket.close();
  }
  function connect(){
    status(attempt?"Reconectando ao chat":"Conectando ao chat");
    socket=new WebSocket("wss://irc-ws.chat.twitch.tv:443");
    timeout=setTimeout(()=>socket.close(),18000);
    socket.onopen=()=>{
      socket.send("CAP REQ :twitch.tv/tags twitch.tv/commands twitch.tv/membership\r\n");
      socket.send("PASS SCHMOOPIIE\r\n");
      socket.send("NICK justinfan"+Math.floor(100000+Math.random()*899999)+"\r\n");
    };
    socket.onmessage=e=>String(e.data).split("\r\n").filter(Boolean).forEach(parse);
    socket.onclose=()=>{
      clearTimeout(timeout);if(stopped)return;
      status("Chat desconectado · tentando reconectar");
      retry=setTimeout(connect,Math.min(60000,2000*2**Math.min(attempt++,5)));
    };
  }
  addEventListener("pagehide",()=>{stopped=true;clearTimeout(retry);clearTimeout(timeout);socket?.close();});
  connect();
})();
