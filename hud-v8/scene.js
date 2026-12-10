const el = id => document.getElementById(id);
const stage = el("stage");
function scaleScene(){stage.style.setProperty("--scale", Math.min(innerWidth/1920,innerHeight/1080));}
scaleScene(); addEventListener("resize",scaleScene);
const cfg = ZED_CONFIG;
el("art").src = cfg.artwork;
stage.style.setProperty("--art", 'url("' + el("art").src + '")');
function portrait(id,name){
  const key=name.normalize("NFD").toLowerCase().replace(/[^a-z0-9]/g,"");
  const number=Object.hasOwn(CHAMPIONS,key) && CHAMPIONS[key];
  const img=el(id);
  img.hidden=!number;
  if(number && img.dataset.champion!==String(number)){
    img.src="./assets/champions/"+number+".png";
    img.dataset.champion=number;
  }
}
for(const [id,word] of [["nick",cfg.nick],["handle",cfg.handle]]){
  el(id).textContent = String(word).toUpperCase();
  el(id).classList.toggle("vector",el(id).textContent===(id==="nick"?"HYAKKIZIN1":"@HYAKKIZIN1"));
}
el("support").href = cfg.livepix;
el("donation-url").textContent = cfg.livepix.replace(/^https?:\/\//i,"");
for(const [name,link] of Object.entries(cfg.socials)){
  if(!link || !["twitch","youtube","tiktok"].includes(name)) continue;
  const a = document.createElement("a");
  a.className=name;
  a.href=link; a.target="_blank"; a.rel="noopener"; a.setAttribute("aria-label",name);
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  const use=document.createElementNS(svg.namespaceURI,"use");
  use.setAttribute("href","./assets/icons.svg#"+name);
  if(name==="tiktok"){
    for(const [offset,color] of [[-1.15,"#31e8ea"],[1.15,"#ff357a"]]){
      const layer=use.cloneNode();
      layer.setAttribute("transform","translate("+offset+" "+offset*.65+")");
      layer.style.color=color;
      svg.append(layer);
    }
  }
  svg.append(use); a.append(svg);el("socials").append(a);
}
// Gera máscaras de alta resolução só quando o texto muda. O texto original
// continua no DOM para acessibilidade e para a integração com o painel.
const typeCanvas=document.createElement("canvas");
const typeContext=typeCanvas.getContext("2d");
let fontReady=false;
// Número e sigla na mesma linha de base. A largura vem do contorno real.
function drawScore(title,size,family){
  typeContext.textAlign="left";
  const number=title.slice(0,-1), suffix=title.slice(-1);
  const face=px=>"700 "+px*4+"px "+family;
  const small=Math.round(size*.61);
  typeContext.font=face(size);
  const digits=typeContext.measureText(number);
  typeContext.font=face(small);
  const unit=typeContext.measureText(suffix);
  const start=digits.actualBoundingBoxLeft+8;
  const unitX=start+digits.actualBoundingBoxRight+12+unit.actualBoundingBoxLeft;
  typeCanvas.width=Math.ceil((unitX+unit.actualBoundingBoxRight+8)/4)*4;
  typeCanvas.height=48*4;
  const y=Math.round((typeCanvas.height+digits.actualBoundingBoxAscent-digits.actualBoundingBoxDescent)/2);
  typeContext.font=face(size);
  typeContext.fillText(number,start,y);
  typeContext.font=face(small);
  typeContext.fillText(suffix,unitX,y);
}
function smoothText(node){
  if(!fontReady || !node.textContent)return;
  const value=node.textContent;
  const style=getComputedStyle(node);
  const size=parseFloat(style.fontSize);
  const tracking=parseFloat(style.letterSpacing)||0;
  const title=style.textTransform==="uppercase"?value.toUpperCase():value;
  const font=style.fontWeight+" "+size*4+"px "+style.fontFamily;
  typeContext.font=font;
  typeContext.letterSpacing=tracking*4+"px";
  if(node.matches("#wins,#losses") && /^\d*[VD]$/.test(title)){
    drawScore(title,size,style.fontFamily);
  }else{
    typeCanvas.width=Math.ceil(typeContext.measureText(title).width/4+2)*4;
    typeCanvas.height=Math.ceil(size*1.42)*4;
    typeContext.font=font;
    typeContext.letterSpacing=tracking*4+"px";
    typeContext.textAlign="center";
    typeContext.fillText(title,typeCanvas.width/2,typeCanvas.height/2+size*1.54);
  }
  node.style.setProperty("--ink",'url("'+typeCanvas.toDataURL()+'")');
  node.style.setProperty("--ink-width",typeCanvas.width/4+"px");
  node.style.setProperty("--ink-height",typeCanvas.height/4+"px");
  node.classList.add("ink");
}
Promise.all([document.fonts.load("800 32px Shadow"),document.fonts.load('700 40px "HK Score"')]).then(()=>{
  fontReady=true;
  document.querySelectorAll("footer h3,#rate,#champion,#opponent,#wins,#losses,#score .tag,#donation-url,.result").forEach(smoothText);
});
// Reproduz o destaque só no elemento cujo valor acabou de mudar.
function highlight(node){
  if(stage.classList.contains("motion-off"))return;
  node.classList.remove("changed");
  void node.offsetWidth;
  node.classList.add("changed");
}
function updateLabel(id,value){
  const node=el(id);
  if(node.textContent===value)return;
  const populated=!!node.textContent;
  node.textContent=value;
  smoothText(node);
  if(populated)highlight(node);
}
const slots=Array.from({length:5},()=>document.createElement("b"));
el("results").append(...slots);
let previous;
ZedHUD.watch(s=>{
  stage.style.setProperty("--art-light",s.artLight/100);
  stage.style.setProperty("--chat-size",s.chatSize+"px");
  stage.classList.toggle("motion-off",!s.motion);
  el("matchup-block").hidden=!s.showMatchup;el("history-block").hidden=true;el("score-block").hidden=!s.showMatches;el("social-block").hidden=!s.showSocials;
  updateLabel("champion",s.champion || "—");
  updateLabel("opponent",s.opponent || "—");
  portrait("ally",s.champion);
  portrait("enemy",s.opponent);
  const all=[...(s.earlier||[]),...s.matches];
  const wins=all.filter(v=>v==="V").length;
  updateLabel("wins",String(wins));
  updateLabel("losses",String(all.length-wins));
  const share=all.length ? 100*wins/all.length : 0;
  el("score-block").style.setProperty("--share",share);
  const rate=all.length ? Math.round(share)+"%" : "—";
  updateLabel("rate",rate);
  el("rate").parentElement.setAttribute("aria-label",all.length ? rate+" de vitórias" : "Sem partidas");
  el("score-block").classList.toggle("unplayed",!all.length);
  slots.forEach((badge,i)=>{
    const v=s.matches[i];
    if(previous && previous.matches[i]===v)return;
    badge.className="result"+(v==="V"?" win":v==="D"?" loss":"");
    badge.replaceChildren(v||"–",el("badge-art").content.firstElementChild.cloneNode(true));
    smoothText(badge);
    badge.setAttribute("aria-label",v==="V"?"Vitória":v==="D"?"Derrota":"Sem resultado");
    if(previous)highlight(badge);
  });
  if(previous){
    if(previous.champion!==s.champion || previous.opponent!==s.opponent)highlight(el("matchup-block"));
    if(previous.matches.join("")!==s.matches.join("") || previous.earlier?.length!==s.earlier?.length){
      highlight(el("history-block"));
      highlight(el("score-block"));
      if(s.matches.length)highlight(slots[s.matches.length-1]);
    }
  }
  previous=s;
});
addEventListener("obsSourceActiveChanged",e=>{
  if (!e.detail?.active) return;
  for(const item of document.querySelectorAll(".brand, #support, .shadow-word, footer")){
    for(const animation of item.getAnimations())animation.currentTime=0;
  }
});
