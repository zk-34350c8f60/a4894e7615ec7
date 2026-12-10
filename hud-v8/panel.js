let resetArmed=false;
const get=id=>document.getElementById(id);
const feedback=get("feedback");
let online=false, busy=0, failed=false;
const active=new Map();
let pending=Promise.resolve();
function message(text,error=false){feedback.textContent=text;feedback.classList.toggle("error",error);}
function edit(change){
  const id=change.key || "matches";
  active.set(id,(active.get(id)||0)+1);busy++;
  message("Salvando…");
  pending=pending.then(async()=>{
    try{await ZedHUD.edit(change);failed=false;}
    catch(e){failed=true;message("Ajuste não salvo. "+(e.message||"Verifique a conexão."),true);}
    finally{busy--;active.set(id,active.get(id)-1);if(!busy&&!failed&&online)message("Ajustes salvos.");}
  });
}
ZedHUD.watch((s,connected)=>{
  const changed=connected!==online;online=connected;get("controls").disabled=!online;
  if(!connected)message("Aguardando ligação ao StreamElements…",true);
  else if(changed&&!busy)message("Painel conectado. Salvamento automático ativo.");
  const total=[...(s.earlier||[]),...s.matches];
  const wins=total.filter(v=>v==="V").length;
  get("total").textContent=wins+"V / "+(total.length-wins)+"D";
  get("remove").disabled=get("reset").disabled=!total.length;
  for(const [id,value] of [["set-wins",wins],["set-losses",total.length-wins]])if(document.activeElement!==get(id))get(id).value=value;
  for(const key of ["champion","opponent","artLight","chatSize","motion","showMatches","showMatchup","showSocials"]){
    const node=get(key);
    if(document.activeElement===node && (active.get(key) || node.type==="text"))continue;
    if(node.type==="checkbox")node.checked=s[key];else node.value=s[key];
    if(node.type==="range")get(key+"-value").value=node.value+(key==="artLight"?"%":" px");
  }
});
get("win").onclick=()=>edit({op:"append",value:"V"});
get("loss").onclick=()=>edit({op:"append",value:"D"});
get("remove").onclick=()=>edit({op:"remove"});
get("reset").onclick=()=>{
  if(resetArmed){resetArmed=false;get("reset").textContent="Nova sessão";edit({op:"reset"});}else{resetArmed=true;get("reset").textContent="Confirmar: zerar placar";setTimeout(()=>{resetArmed=false;get("reset").textContent="Nova sessão";},4000);}
};
// Ajuste manual: zera e volta a somar os resultados (o servidor guarda a sequência).
get("apply-score").onclick=()=>{
  const wins=Number(get("set-wins").value),losses=Number(get("set-losses").value);
  if(![wins,losses].every(n=>Number.isInteger(n)&&n>=0&&n<=99)){message("Use números inteiros de 0 a 99.",true);return;}
  edit({op:"reset"});
  for(let i=0;i<wins;i++)edit({op:"append",value:"V"});
  for(let i=0;i<losses;i++)edit({op:"append",value:"D"});
};
for(const key of ["champion","opponent","artLight","chatSize","motion","showMatches","showMatchup","showSocials"]){
  const node=get(key);
  const event=node.type==="range" || node.type==="checkbox" ? "change":"input";
  node.addEventListener(event,()=>edit({op:"set",key,value:node.type==="checkbox"?node.checked:node.type==="range"?Number(node.value):node.value}));
  if(node.type==="range")node.oninput=()=>{get(key+"-value").value=node.value+(key==="artLight"?"%":" px");};
}
const url=new URL("./",location.href).href;
get("source-url").textContent=url;
get("copy").onclick=async()=>{try{await navigator.clipboard.writeText(url);message("URL da cena copiada.");}catch{message("Copie o endereço exibido abaixo.",true);}};
