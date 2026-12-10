// O facho percorre só a borda. A parte central é recortada no composto final.
(() => {
  const canvas=document.getElementById("energy");
  const ctx=canvas.getContext("2d");
  const stormCanvas=document.getElementById("storm");
  const storm=stormCanvas.getContext("2d");
  // Os dois canvas desenham na resolução real da fonte do OBS (1080p, 1440p...), não só em 1920×1080:
  // o desenho continua nas mesmas coordenadas e é só a densidade de píxeis que acompanha a escala.
  function fit(){
    const k=Math.min(2,Math.max(1,Math.min(innerWidth/1920,innerHeight/1080)*(window.devicePixelRatio||1)));
    canvas.width=Math.round(1920*k);canvas.height=Math.round(1080*k);
    ctx.setTransform(k,0,0,k,0,0);
    stormCanvas.width=Math.round(240*k);stormCanvas.height=Math.round(192*k);
    storm.setTransform(4*k,0,0,4*k,120*k,96*k);
  }
  fit();addEventListener("resize",fit);
  const motes=Array.from({length:116},()=>({
    x:Math.random()*1920, y:Math.random()*147, speed:6+Math.random()*11,
    size:.45+Math.random()*1.25, phase:Math.random()*Math.PI*2
  }));
  let frame=0, last=0, enabled=false;
  // Efeito a 60 quadros (antes 33 ms = 30); o movimento é calculado pelo relógio, então o desenho é o mesmo, só mais suave.
  // Se o navegador entregar menos de ~42 quadros por segundo por 3 s, volta sozinho ao limite antigo de 30 em vez de engasgar.
  let cap=16.7, gOn=true, gPrev=0, gSum=0, gN=0, gT0=performance.now();
  // Os filamentos seguem a silhueta dos quatro braços do X, em resolução 4×.
  const contour=[[-15,-11],[-7,-12],[0,-4],[7,-12],[15,-11],[6,0],
                 [15,11],[7,12],[0,4],[-7,12],[-15,11],[-6,0]];
  function electricity(time){
    storm.clearRect(-30,-24,60,48);
    storm.lineJoin="round";
    storm.lineCap="round";
    for(let i=0;i<contour.length;i++){
      const a=contour[i], b=contour[(i+1)%contour.length];
      const charge=Math.pow((1+Math.cos(time*4-i*Math.PI/3))/2,4);
      const arc=new Path2D();
      arc.moveTo(...a);
      for(let j=1;j<7;j++){
        const f=j/7;
        const offset=(.7+1.7*charge)*Math.sin(f*Math.PI);
        const dx=Math.sin(31*i+19*j+time*25)*offset;
        const dy=Math.cos(13*i+41*j-time*32)*offset;
        arc.lineTo(a[0]+(b[0]-a[0])*f+dx,a[1]+(b[1]-a[1])*f+dy);
      }
      arc.lineTo(...b);
      storm.strokeStyle="rgba(255,32,54,"+(.18+.41*charge)+")";
      storm.lineWidth=2.5;storm.stroke(arc);
      storm.strokeStyle="rgba(255,224,200,"+(.42+.58*charge)+")";
      storm.lineWidth=.5+.55*charge;storm.stroke(arc);
    }
    for(const i of [0,4,6,10]){
      const u=(time*1.7+i*.39)%1;
      const [x,y]=contour[i];
      storm.strokeStyle="rgba(255,158,110,"+(1-u)**2+")";
      storm.lineWidth=1;
      storm.beginPath();
      storm.moveTo(x*(1+u*.6),y*(1+u*.72));
      storm.lineTo(x*(1.14+u*.6),y*(1.11+u*.72));
      storm.stroke();
    }
  }
  function shadowVeil(time){
    ctx.save();
    ctx.beginPath();
    ctx.rect(0,0,1920,1080);
    ctx.rect(40,144,1408,792);
    ctx.clip("evenodd");
    for(let i=0;i<6;i++){
      const x=(time*(25+i*4)+i*414)%2460-290;
      const y=i%2 ? 1005 : 68;
      const rise=34*Math.sin(time*.43+i);
      const shade=ctx.createLinearGradient(x-130,y+40,x+88,y-40);
      shade.addColorStop(0,"#10040800");
      shade.addColorStop(.45,"#06040889");
      shade.addColorStop(.53,"#a01b344a");
      shade.addColorStop(1,"#ff445200");
      ctx.fillStyle=shade;
      ctx.beginPath();
      ctx.moveTo(x-265,y+96);
      ctx.bezierCurveTo(x-64,y-8+rise,x+68,y+39,x+214,y-118);
      ctx.bezierCurveTo(x+40,y+12,x-152,y+104+rise,x-265,y+96);
      ctx.fill();
    }
    ctx.restore();
  }
  function glint(x,y,rotation,length,intensity){
    ctx.save();
    ctx.translate(x,y);
    ctx.rotate(rotation);
    ctx.globalCompositeOperation="lighter";
    ctx.globalAlpha=intensity;
    ctx.scale(length,15);
    const gradient=ctx.createRadialGradient(0,0,0,0,0,1);
    gradient.addColorStop(0,"rgba(255,244,237,.82)");
    gradient.addColorStop(.24,"rgba(243,185,177,.33)");
    gradient.addColorStop(1,"rgba(194,35,47,0)");
    ctx.fillStyle=gradient;
    ctx.fillRect(-1,-1,2,2);
    ctx.scale(1,.115);
    ctx.fillRect(-1,-1,2,2);
    ctx.restore();
  }
  function draw(now){
    frame=requestAnimationFrame(draw);
    if(gOn){const g=now-gPrev;gPrev=now;if(g<=0||g>250||document.hidden||now-gT0<4000){gSum=0;gN=0;}else{gSum+=g;if(++gN>=180){if(gSum/gN>24){cap=35;gOn=false;}gSum=0;gN=0;}}}
    if(now-last<cap-2)return;
    last=now;
    const t=now/1000;
    ctx.clearRect(0,0,1920,1080);
    shadowVeil(t);
    if(!document.getElementById("matchup-block").hidden)electricity(t);
    for(const p of motes){
      const y=147-((p.y+t*p.speed)%147);
      ctx.globalAlpha=(.35+.6*Math.pow(Math.sin(t*.65+p.phase),2))*Math.sin(Math.PI*y/147);
      ctx.fillStyle=p.phase<3?"#ff5966":"#fcdbcc";
      ctx.beginPath();
      ctx.ellipse(p.x+27*Math.sin(t*.32+p.phase),y+(p.phase>3.3?933:0),p.size*.63,p.size*1.75,.72,0,Math.PI*2);
      ctx.fill();
    }
    ctx.globalAlpha=1;
    const x=(1-Math.cos(t*.8))*.5;
    const y=(1-Math.cos(t*1.04))*.5;
    glint(96+x*1296,136,0,177,.8);
    glint(1392-x*1296,944,0,167,.67);
    glint(34,220+y*620,Math.PI/2,106,.65);
    glint(1454,840-y*620,Math.PI/2,106,.65);
  }
  function update(){
    cancelAnimationFrame(frame);
    ctx.clearRect(0,0,1920,1080);
    storm.clearRect(-30,-24,60,48);
    if(enabled && !document.hidden)frame=requestAnimationFrame(draw);
  }
  ZedHUD.watch(s=>{
    if(s.motion===enabled)return;
    enabled=s.motion;
    update();
  });
  document.addEventListener("visibilitychange",update);
})();
