/* fx.js: 3D scroll storytelling (GSAP), romantic hearts, sparkles and mandap (Three.js), tilt, magnetic hover, rangoli, touch petal play */
(function(){
"use strict";
const {$,$$,clamp}=App;
const fx=App.fx={};
let triggers=[],once=false,lastLove=0;

/* ---------- rangoli (gate + mandap floor) ---------- */
App.drawRangoli=function(ctx,S,p,cols){
  ctx.clearRect(0,0,S,S);ctx.save();ctx.translate(S/2,S/2);const R=S/2*.94;
  const L=[{n:8,r:.16,pl:.15,w:.07,c:cols[0]},{n:16,r:.33,pl:.16,w:.055,c:cols[1]},{n:24,r:.52,pl:.16,w:.045,c:cols[2]},{n:32,r:.72,pl:.13,w:.035,c:cols[0]}];
  const total=L.length+1;
  L.forEach((l,k)=>{
    const t=clamp(p*total-k,0,1);if(t<=0)return;
    for(let i=0;i<l.n;i++){
      ctx.save();ctx.rotate(i*2*Math.PI/l.n);ctx.translate(0,-l.r*R);ctx.globalAlpha=.92*t;ctx.fillStyle=l.c;
      ctx.beginPath();ctx.ellipse(0,0,l.w*R*t,l.pl*R*t,0,0,Math.PI*2);ctx.fill();
      ctx.globalAlpha=.9*t;ctx.fillStyle=cols[3];ctx.beginPath();ctx.arc(0,-l.pl*R*t*1.25,Math.max(1,R*.012),0,Math.PI*2);ctx.fill();ctx.restore();
    }
  });
  const t=clamp(p*total-L.length,0,1);
  if(t>0){ctx.fillStyle=cols[3];ctx.globalAlpha=.9*t;for(let i=0;i<48;i++){const a=i*Math.PI*2/48;ctx.beginPath();ctx.arc(Math.cos(a)*R*.96,Math.sin(a)*R*.96,Math.max(1.2,R*.011),0,Math.PI*2);ctx.fill()}
    ctx.beginPath();ctx.fillStyle=cols[1];ctx.arc(0,0,R*.06*t,0,Math.PI*2);ctx.fill()}
  ctx.restore();
};
let rangoliRaf=0;
function rangoli(){
  const cv=$("#rangoli");if(!cv||!App.cfg.features.rangoli)return;
  const ctx=cv.getContext("2d"),cols=App.theme().rangoli;cancelAnimationFrame(rangoliRaf);
  if(App.q==="off"||App.opened){App.drawRangoli(ctx,cv.width,1,cols);return}
  const t0=performance.now(),D=3400;
  (function step(now){const p=clamp((now-t0)/D,0,1);App.drawRangoli(ctx,cv.width,p*p*(3-2*p),cols);if(p<1)rangoliRaf=requestAnimationFrame(step)})(t0);
}

/* ---------- scroll-linked 3D storytelling ---------- */
function killTriggers(){
  if(window.ScrollTrigger)ScrollTrigger.getAll().forEach(t=>t.kill());
  if(window.gsap)gsap.killTweensOf("*");
  triggers=[];document.body.classList.remove("scrollfx");
}
function revealAll(){
  const inv=$(".inv");if(inv)inv.classList.add("open-static");
  $$(".rv").forEach(e=>{e.style.opacity=1;e.style.transform="none"});
}
function scrollFx(){
  const q=App.q;gsap.registerPlugin(ScrollTrigger);document.body.classList.add("scrollfx");
  /* 1. invitation unfolds as you scroll */
  const inv=$(".inv");
  if(inv&&q!=="low"){
    const tl=gsap.timeline({defaults:{ease:"none"}});
    tl.to(".door.l",{rotateY:-172},0).to(".door.r",{rotateY:172},0)
      .fromTo(".card-in",{scale:.94,z:-40},{scale:1.04,z:110},0)
      .fromTo(".card3d",{rotateX:10,rotateY:-14},{rotateX:0,rotateY:0},0)
      .to(".scroll-hint",{opacity:0,duration:.2},0)
      .fromTo(".names3d .ch",{rotateX:-100,z:-160,opacity:0,transformOrigin:"50% 100%"},{rotateX:0,z:0,opacity:1,stagger:.035},.28)
      .fromTo(".card-in .fade",{opacity:0,y:18},{opacity:1,y:0,stagger:.08},.45);
    ScrollTrigger.create({trigger:inv,start:"top top",end:"+=130%",pin:true,scrub:.7,animation:tl,anticipatePin:1});
  }else if(inv)inv.classList.add("open-static");
  /* 2. depth parallax for floral layers */
  $$(".layer").forEach(el=>{
    const s=parseFloat(el.dataset.speed||".3");
    gsap.fromTo(el,{yPercent:s*60},{yPercent:-s*60,ease:"none",scrollTrigger:{trigger:el.parentElement,start:"top bottom",end:"bottom top",scrub:true}});
  });
  /* 3. story: progress line + cards swing in with depth */
  $$(".story-list").forEach(list=>{
    const fill=$(".story-line i",list);
    gsap.to(fill,{scaleY:1,ease:"none",scrollTrigger:{trigger:list,start:"top 70%",end:"bottom 60%",scrub:true}});
    $$(".st",list).forEach((c,i)=>gsap.fromTo(c,{rotateY:i%2?32:-32,x:i%2?50:-50,z:-160,opacity:0},{rotateY:0,x:0,z:0,opacity:1,ease:"power2.out",scrollTrigger:{trigger:c,start:"top 88%",end:"top 52%",scrub:.5}}));
  });
  /* 4. event cards enter with depth and rotation */
  $$(".ev-card").forEach((c,i)=>gsap.fromTo(c,{rotateX:16,rotateY:i%2?-16:16,z:-240,y:70,opacity:0},{rotateX:0,rotateY:0,z:0,y:0,opacity:1,ease:"power2.out",scrollTrigger:{trigger:c,start:"top 92%",end:"top 50%",scrub:.6}}));
  /* 5. couple + gallery photo cards rotate in */
  $$(".couple .slot,.gallery .slot").forEach((c,i)=>gsap.fromTo(c,{rotateY:i%2?-40:40,opacity:0,z:-120},{rotateY:0,opacity:1,z:0,ease:"power2.out",scrollTrigger:{trigger:c,start:"top 92%",end:"top 60%",scrub:.5}}));
  /* 6. generic reveals */
  $$(".rv").forEach(el=>{
    if(el.getBoundingClientRect().top<innerHeight*.95)return;
    gsap.set(el,{opacity:0,y:40,rotateX:8});
    ScrollTrigger.create({trigger:el,start:"top 92%",once:true,onEnter:()=>gsap.to(el,{opacity:1,y:0,rotateX:0,duration:1,ease:"power2.out"})});
  });
  /* 6b. love: a small bloom of hearts at each divider, and the heart-of-hearts when the finale arrives */
  $$(".rule").forEach(r=>ScrollTrigger.create({trigger:r,start:"top 78%",once:true,onEnter:()=>{r.classList.add("lit");Trail.at(r,6)}}));
  const fin=$(".finale");if(fin)ScrollTrigger.create({trigger:fin,start:"top 55%",onEnter:()=>{if(performance.now()-lastLove>25000){lastLove=performance.now();fx.love()}}});
  /* 7. finale: slow dolly handled in the mandap loop; section title scale */
  const ft=$(".finale .title");if(ft)gsap.fromTo(ft,{scale:.85,opacity:.2},{scale:1,opacity:1,ease:"none",scrollTrigger:{trigger:ft,start:"top 95%",end:"top 55%",scrub:true}});
  ScrollTrigger.refresh();
}

/* ---------- delegated pointer effects: tilt, magnetic hover, mouse parallax ---------- */
function bindOnce(){
  if(once)return;once=true;
  let tiltEl=null,mx=0,my=0,raf=0;
  const fine=matchMedia("(hover:hover) and (pointer:fine)").matches;
  const resetTilt=el=>{if(!el)return;el.style.transition="transform .5s ease";el.style.transform=""};
  document.addEventListener("pointermove",e=>{
    const q=App.q;if(q==="low"||q==="off"||document.body.classList.contains("play"))return;
    const t=e.target.closest?e.target.closest("[data-tilt]"):null;
    if(t!==tiltEl){resetTilt(tiltEl);tiltEl=t}
    if(t){const r=t.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,k=App.theme().tilt;
      t.style.transition="transform .12s";t.style.transform=`perspective(900px) rotateX(${(-y*k).toFixed(2)}deg) rotateY(${(x*k).toFixed(2)}deg)`}
    if(fine){
      const b=e.target.closest?e.target.closest(".btn"):null;
      $$(".btn").forEach(x=>{if(x!==b&&x.style.translate)x.style.translate=""});
      if(b){const r=b.getBoundingClientRect();b.style.translate=`${clamp((e.clientX-(r.left+r.width/2))*.18,-8,8).toFixed(1)}px ${clamp((e.clientY-(r.top+r.height/2))*.25,-6,6).toFixed(1)}px`}
    }
    mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;
    if(!raf)raf=requestAnimationFrame(()=>{raf=0;const s=document.documentElement.style;s.setProperty("--mx",mx.toFixed(3));s.setProperty("--my",my.toFixed(3))});
  },{passive:true});
  document.addEventListener("pointerout",e=>{if(tiltEl&&!(e.relatedTarget&&tiltEl.contains(e.relatedTarget))&&!tiltEl.contains(e.relatedTarget||document.body)){resetTilt(tiltEl);tiltEl=null}});
  /* tap anywhere (not on controls) scatters nearby petals; touch-friendly, never blocks scrolling */
  document.addEventListener("pointerdown",e=>{
    if(!App.opened)return;
    const t=e.target;if(t.closest&&t.closest("a,button,input,select,textarea,label,#chat,#admin,#lb,.slot"))return;
    P.burst(e.clientX,e.clientY,.9);Trail.spawn(e.clientX,e.clientY,9,1.8,.9);
  },{passive:true});
  Trail.bind();
  addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("play"))fx.play(false)});
}

/* ---------- love particles: hearts, heart-in-heart, sparkles, rose petals, glow (Three.js high/medium, canvas 2D low) ---------- */
const P={mode:"none",run:false,raf:0,dispose(){},burst(){},pinch(){},wind(){},form(){}};
const reduced=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
function palette(){
  const th=App.theme(),light=!!th.light;
  return{
    heart:light?["#d6335a","#e8607f","#c71f48","#f08aa3","#b3202a"]:["#ff4d79","#ff7a9c","#ffa3bb","#e0294f","#ffd1dc","#ff6f91"],
    spark:light?["#d9a441","#c9892b","#e8607f"]:[th.acc,th.acc2,"#fff3c4","#ffd1dc"],
    petal:light?["#d94a52","#e8607f","#f3b6c0"]:[th.rose].concat(th.petals),
    glow:light?["#f08aa3","#e8b24f"]:["#ff7a9c","#ffd27a","#ff4d79","#ffb3c6"],light
  };
}
/* heart outline helpers shared by the 2D and 3D versions: unit heart, height 1, centred */
function heartPath(p,k,dx,dy){
  const X=x=>x*k+dx,Y=y=>y*k+dy;
  p.moveTo(X(0),Y(-.5));
  p.bezierCurveTo(X(-.15),Y(-.35),X(-.55),Y(-.1),X(-.55),Y(.18));
  p.bezierCurveTo(X(-.55),Y(.42),X(-.25),Y(.52),X(0),Y(.28));
  p.bezierCurveTo(X(.25),Y(.52),X(.55),Y(.42),X(.55),Y(.18));
  p.bezierCurveTo(X(.55),Y(-.1),X(.15),Y(-.35),X(0),Y(-.5));
}
function path2d(c,k,dx,dy){
  const X=x=>x*k+dx,Y=y=>y*k+dy;
  c.moveTo(X(0),Y(-.5));
  c.bezierCurveTo(X(-.15),Y(-.35),X(-.55),Y(-.1),X(-.55),Y(.18));
  c.bezierCurveTo(X(-.55),Y(.42),X(-.25),Y(.52),X(0),Y(.28));
  c.bezierCurveTo(X(.25),Y(.52),X(.55),Y(.42),X(.55),Y(.18));
  c.bezierCurveTo(X(.55),Y(-.1),X(.15),Y(-.35),X(0),Y(-.5));
}
function sparkPath2d(c,s){c.moveTo(0,-s);c.quadraticCurveTo(s*.12,-s*.12,s,0);c.quadraticCurveTo(s*.12,s*.12,0,s);c.quadraticCurveTo(-s*.12,s*.12,-s,0);c.quadraticCurveTo(-s*.12,-s*.12,0,-s)}
/* a point on the classic heart curve, scaled to roughly [-1,1] */
function heartPoint(u,r){const s=Math.sin(u),x=16*s*s*s,y=13*Math.cos(u)-5*Math.cos(2*u)-2*Math.cos(3*u)-Math.cos(4*u);return[x/17*r,y/17*r]}

function petalsStop(){P.run=false;cancelAnimationFrame(P.raf);try{P.dispose()}catch(e){}P.dispose=()=>{};P.burst=()=>{};P.pinch=()=>{};P.wind=()=>{};P.form=()=>{};P.mode="none";
  const c2=$("#petals2d");if(c2){c2.getContext("2d").clearRect(0,0,c2.width,c2.height);c2.style.display="none"}
  const c3=$("#bg3d");if(c3)c3.classList.remove("on");}
function petals(){
  petalsStop();
  if(!App.cfg.features.petals||App.q==="off")return;
  if((App.q==="high"||App.q==="medium")&&App.hasWebGL()&&App.cfg.features.scene3d){try{petals3d();return}catch(e){console.warn("3D particles unavailable",e)}}
  petals2d();
}
function petals3d(){
  const cv=$("#bg3d"),pal=palette(),hi=App.q==="high";
  const renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:false,powerPreference:"low-power"});
  renderer.setClearColor(0x000000,0);renderer.setPixelRatio(Math.min(devicePixelRatio||1,hi?2:1.25));
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(50,1,.1,60);cam.position.z=10;
  scene.add(new THREE.AmbientLight(0xffffff,.85));const dl=new THREE.DirectionalLight(0xffffff,.8);dl.position.set(2,4,6);scene.add(dl);
  /* geometries */
  const heartShape=new THREE.Shape();heartPath(heartShape,1,0,0);
  const heartGeo=new THREE.ShapeGeometry(heartShape,10);
  const ringOuter=new THREE.Shape();heartPath(ringOuter,1,0,0);const hole=new THREE.Path();heartPath(hole,.62,0,.02);ringOuter.holes.push(hole);
  const inner=new THREE.Shape();heartPath(inner,.34,0,.03);
  const ringGeo=new THREE.ShapeGeometry([ringOuter,inner],10);
  const sp=new THREE.Shape();sp.moveTo(0,.5);sp.quadraticCurveTo(.06,.06,.5,0);sp.quadraticCurveTo(.06,-.06,0,-.5);sp.quadraticCurveTo(-.06,-.06,-.5,0);sp.quadraticCurveTo(-.06,.06,0,.5);
  const sparkGeo=new THREE.ShapeGeometry(sp,4);
  const pt=new THREE.Shape();pt.moveTo(0,-.5);pt.bezierCurveTo(.45,-.3,.45,.3,0,.5);pt.bezierCurveTo(-.45,.3,-.45,-.3,0,-.5);
  const petalGeo=new THREE.ShapeGeometry(pt,6),pp=petalGeo.attributes.position;
  for(let i=0;i<pp.count;i++)pp.setZ(i,Math.pow(pp.getX(i),2)*.9);petalGeo.computeVertexNormals();
  const glowGeo=new THREE.PlaneGeometry(1,1);
  /* soft glow texture, made in code */
  const gc=document.createElement("canvas");gc.width=gc.height=64;const gx=gc.getContext("2d"),gg=gx.createRadialGradient(32,32,0,32,32,32);
  gg.addColorStop(0,"rgba(255,255,255,1)");gg.addColorStop(.35,"rgba(255,255,255,.55)");gg.addColorStop(1,"rgba(255,255,255,0)");gx.fillStyle=gg;gx.fillRect(0,0,64,64);
  const glowTex=new THREE.CanvasTexture(gc);
  const add=pal.light?THREE.NormalBlending:THREE.AdditiveBlending;
  const lam=o=>new THREE.MeshLambertMaterial(Object.assign({side:THREE.DoubleSide,transparent:true,opacity:.92},o||{}));
  /* groups: kind, count, colours, size range, rise speed (+up / -down) */
  const G=[
    {k:"heart",n:hi?44:26,geo:heartGeo,mat:lam({opacity:.8}),cols:pal.heart,sz:[.3,.68],vy:[.22,.55],form:true},
    {k:"ring",n:hi?26:16,geo:ringGeo,mat:lam({opacity:.8}),cols:pal.heart,sz:[.42,.82],vy:[.18,.45],form:true},
    {k:"spark",n:hi?40:22,geo:sparkGeo,mat:new THREE.MeshBasicMaterial({transparent:true,opacity:.95,blending:add,depthWrite:false,side:THREE.DoubleSide}),cols:pal.spark,sz:[.16,.46],vy:[-.08,.12]},
    {k:"petal",n:hi?18:9,geo:petalGeo,mat:lam({opacity:.85}),cols:pal.petal,sz:[.3,.6],vy:[-.55,-.28]},
    {k:"glow",n:hi?22:12,geo:glowGeo,mat:new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.42,blending:add,depthWrite:false}),cols:pal.glow,sz:[1.1,2.6],vy:[.05,.18]}
  ];
  const N=G.reduce((a,g)=>a+g.n,0);
  const px=new Float32Array(N),py=new Float32Array(N),pz=new Float32Array(N),pz0=new Float32Array(N),vx=new Float32Array(N),vy=new Float32Array(N),
        tvy=new Float32Array(N),spin=new Float32Array(N),ph=new Float32Array(N),sz=new Float32Array(N),gi=new Uint8Array(N),li=new Uint16Array(N);
  let W=1,H=1,aspect=1;
  const hh=z=>Math.tan(25*Math.PI/180)*(10-z),dummy=new THREE.Object3D();
  function resize(){W=innerWidth;H=innerHeight;aspect=W/H;renderer.setSize(W,H,false);cam.aspect=aspect;cam.updateProjectionMatrix()}
  resize();
  const meshes=[],part=[];let idx=0;
  G.forEach((g,gIdx)=>{
    const m=new THREE.InstancedMesh(g.geo,g.mat,g.n);m.frustumCulled=false;scene.add(m);meshes.push(m);g.mesh=m;
    const cs=g.cols.map(c=>new THREE.Color(c));
    for(let j=0;j<g.n;j++,idx++){
      const i=idx;gi[i]=gIdx;li[i]=j;
      pz[i]=g.k==="glow"?-9+Math.random()*6:-8+Math.random()*12;pz0[i]=pz[i];
      const h=hh(pz[i]);px[i]=(Math.random()*2-1)*h*aspect;py[i]=(Math.random()*2-1)*h;
      tvy[i]=g.vy[0]+Math.random()*(g.vy[1]-g.vy[0]);vy[i]=tvy[i];spin[i]=(Math.random()-.5)*1.4;ph[i]=Math.random()*6.28;
      sz[i]=g.sz[0]+Math.random()*(g.sz[1]-g.sz[0]);m.setColorAt(j,cs[j%cs.length]);
      if(g.form)part.push(i);
    }
    if(m.instanceColor)m.instanceColor.needsUpdate=true;
  });
  const ptr={x:0,y:0,on:false,t:0},wind={x:0,y:0};let bloom=1,scrollVel=0,lastY=scrollY,last=performance.now(),t=0;
  /* heart-of-hearts formation: the heart particles gather into one big heart, beat, then drift apart */
  const F={on:false,t:0,k:0,tx:new Float32Array(N),ty:new Float32Array(N),tz:new Float32Array(N),S:2,zf:1.5};
  const GATHER=1.9,HOLD=3.6;
  P.form=()=>{
    if(F.on||reduced())return;
    const zf=F.zf,h=hh(zf);F.S=Math.min(h*aspect*.84,h*.8);
    const M=part.length;
    part.forEach((i,k)=>{
      const u=(k+.5)/M*Math.PI*2,edge=k%5<3,r=edge?1:.15+.7*Math.random();
      const q=heartPoint(u,r);F.tx[i]=q[0];F.ty[i]=q[1]+.05;F.tz[i]=zf+(Math.random()-.5)*.5;
    });
    F.on=true;F.t=0;
  };
  function release(){
    F.on=false;
    part.forEach(i=>{const a=Math.atan2(py[i],px[i]),sp2=1.2+Math.random()*1.6;vx[i]=Math.cos(a)*sp2;vy[i]=Math.sin(a)*sp2+.4});
    bloom=1.35;
  }
  function push(nx,ny,R,str){
    for(let i=0;i<N;i++){const h=hh(pz[i]),dx=px[i]/(h*aspect)-nx,dy=py[i]/h-ny,d=Math.sqrt(dx*dx+dy*dy);
      if(d<R){const f=(1-d/R)*str;const m=d||1;vx[i]+=dx/m*f*h*3.2;vy[i]+=dy/m*f*h*3.2+f*h}}
  }
  P.burst=(cx,cy,s)=>push(cx/W*2-1,-(cy/H*2-1),.55,(s||.8)*1.6);
  P.pinch=d=>{bloom=clamp(bloom+d*2.5,.6,2.2);for(let i=0;i<N;i++){vx[i]+=px[i]*d*1.8;vy[i]+=py[i]*d*1.8}};
  P.wind=(dx,dy)=>{wind.x=clamp(wind.x+dx*.012,-5,5);wind.y=clamp(wind.y-dy*.012,-5,5)};
  const mv=e=>{if(e.pointerType==="touch"&&!document.body.classList.contains("play"))return;ptr.x=e.clientX/W*2-1;ptr.y=-(e.clientY/H*2-1);ptr.on=true;ptr.t=performance.now()};
  addEventListener("pointermove",mv,{passive:true});
  addEventListener("resize",resize);
  function frame(now){
    if(!P.run)return;P.raf=requestAnimationFrame(frame);
    const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
    const sy=scrollY,sv=clamp((sy-lastY)/Math.max(dt,.001)/900,-3,3);lastY=sy;scrollVel+=(sv-scrollVel)*.12;
    if(ptr.on&&now-ptr.t>1500)ptr.on=false;
    bloom+=(1-bloom)*dt*.6;wind.x*=.97;wind.y*=.97;
    if(F.on){F.t+=dt;if(F.t>GATHER+HOLD)release()}
    F.k+=((F.on?1:0)-F.k)*Math.min(1,dt*3);
    const beat=Math.pow(Math.max(0,Math.sin(t*3.4)),10)*.16;           /* lub-dub heartbeat */
    const gather=F.on?Math.min(1,F.t/GATHER):0,ease=gather*gather*(3-2*gather);
    const pulse=1+(F.on?beat*1.2:0);
    for(let i=0;i<N;i++){
      const g=G[gi[i]],j=li[i];let z=pz[i];
      const forming=F.on&&g.form;
      if(forming){
        const k=Math.min(1,dt*(1.8+ease*3.2));
        z+=(F.tz[i]-z)*k;pz[i]=z;
        const tx=F.tx[i]*F.S*pulse,ty=F.ty[i]*F.S*pulse;
        px[i]+=(tx-px[i])*k;py[i]+=(ty-py[i])*k;vx[i]*=.5;vy[i]*=.5;
      }else{
        if(g.form&&Math.abs(z-pz0[i])>.02){z+=(pz0[i]-z)*dt*.9;pz[i]=z}
        const depth=(z+9)/13,h=hh(z);
        vy[i]+=(tvy[i]*(.6+depth*.6)+wind.y-vy[i])*dt*.8;
        vx[i]+=(Math.sin(t*.55+ph[i])*.28+wind.x*(.4+depth)-vx[i])*dt*.8;
        if(ptr.on){const dx=px[i]/(h*aspect)-ptr.x,dy=py[i]/h-ptr.y,d=Math.sqrt(dx*dx+dy*dy);if(d<.2){const f=(1-d/.2)*dt*9,m=d||1;vx[i]+=dx/m*f*h;vy[i]+=dy/m*f*h}}
        px[i]+=vx[i]*dt;py[i]+=(vy[i]+scrollVel*(.3+depth*1.5))*dt;
        const lim=h*aspect+1;
        if(py[i]<-h-1.2){py[i]=h+1;px[i]=(Math.random()*2-1)*h*aspect}else if(py[i]>h+1.2){py[i]=-h-1;px[i]=(Math.random()*2-1)*h*aspect}
        if(px[i]>lim)px[i]=-lim;else if(px[i]<-lim)px[i]=lim;
      }
      const depth=(z+9)/13,calm=1-F.k*(g.form?1:0);
      let s=sz[i]*(.8+depth*.7)*bloom;
      dummy.position.set(px[i],py[i],z);
      if(g.k==="heart"||g.k==="ring"){
        /* hearts sway and turn gently, they never tumble */
        const bs=1+beat*.7;s*=bs*(forming?(aspect<.8?.8:1.05):1);
        dummy.rotation.set(Math.sin(t*.7+ph[i])*.5*calm,Math.sin(t*.5+ph[i]*1.3)*.95*calm,Math.sin(t*.4+ph[i])*.3*calm+spin[i]*.15*calm);
      }else if(g.k==="spark"){
        s*=.55+.45*Math.sin(t*3.2+ph[i]*3);dummy.rotation.set(0,0,t*spin[i]*.8+ph[i]);
      }else if(g.k==="petal"){
        dummy.rotation.set(t*spin[i]+ph[i],t*spin[i]*.7,t*spin[i]*.4);
      }else{
        s*=1+.12*Math.sin(t*.6+ph[i]);dummy.rotation.set(0,0,0);
      }
      dummy.scale.set(s,s,s);dummy.updateMatrix();g.mesh.setMatrixAt(j,dummy.matrix);
    }
    meshes.forEach(m=>m.instanceMatrix.needsUpdate=true);
    cam.position.x+=(ptr.x*.5-cam.position.x)*.04;cam.position.y+=(ptr.y*.3-cam.position.y)*.04;cam.lookAt(0,0,0);
    renderer.render(scene,cam);
  }
  P.mode="three";P.run=true;cv.classList.add("on");P.raf=requestAnimationFrame(frame);
  const vis=()=>{if(document.hidden){P.run=false;cancelAnimationFrame(P.raf)}else if(P.mode==="three"&&!P.run){P.run=true;last=performance.now();P.raf=requestAnimationFrame(frame)}};
  document.addEventListener("visibilitychange",vis);
  P.dispose=()=>{removeEventListener("pointermove",mv);removeEventListener("resize",resize);document.removeEventListener("visibilitychange",vis);
    G.forEach(g=>{g.geo.dispose();g.mat.dispose();g.mesh.dispose()});glowTex.dispose();renderer.dispose();cv.classList.remove("on")};
}
/* low tier: a lighter canvas 2D field of hearts, heart-in-heart and sparkles, with the same heart-of-hearts moment */
function petals2d(){
  const cv=$("#petals2d"),cx=cv.getContext("2d"),dpr=Math.min(devicePixelRatio||1,1.5),pal=palette();cv.style.display="block";
  let W,H,A=[];const size=()=>{W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr};size();
  const kinds=["heart","heart","heart","heart","ring","ring","spark","spark","spark","petal"];
  const mk=(y)=>{const kind=kinds[Math.floor(Math.random()*kinds.length)],pc=kind==="spark"?pal.spark:kind==="petal"?pal.petal:pal.heart,
    s=(kind==="spark"?5+Math.random()*7:9+Math.random()*12)*dpr;
    return{kind,x:Math.random()*W,y:y==null?H+30*dpr:y,s,r:(Math.random()-.5)*.5,vr:(Math.random()-.5)*.02,vy:(kind==="petal"?.5+Math.random()*.7:-(.35+Math.random()*.6))*dpr,sw:Math.random()*6.28,col:pc[Math.floor(Math.random()*pc.length)],tx:0,ty:0}};
  for(let i=0;i<40;i++)A.push(mk(Math.random()*H));
  addEventListener("resize",size);
  let tt=0,F={on:false,t:0},lastN=performance.now();
  P.form=()=>{if(F.on||reduced())return;const hs=A.filter(p=>p.kind==="heart"||p.kind==="ring"),S=Math.min(W*.36,H*.22);
    hs.forEach((p,k)=>{const q=heartPoint((k+.5)/hs.length*6.283,k%3===2?.25+.6*Math.random():1);p.tx=W/2+q[0]*S;p.ty=H*.42-q[1]*S});F.on=true;F.t=0};
  P.burst=(x,y)=>{for(const p of A){const dx=p.x-x*dpr,dy=p.y-y*dpr,d=Math.hypot(dx,dy);if(d<160*dpr){p.x+=dx/(d||1)*40*dpr;p.y+=dy/(d||1)*40*dpr}}};
  P.mode="2d";P.run=true;
  function draw(now){
    if(!P.run)return;P.raf=requestAnimationFrame(draw);cx.clearRect(0,0,W,H);
    const dt=Math.min(.05,(now-lastN)/1000),f=dt*60;lastN=now;tt+=dt;
    if(F.on){F.t+=dt;if(F.t>5.2){F.on=false}}
    const beat=1+Math.pow(Math.max(0,Math.sin(tt*3.4)),10)*.16;
    for(const p of A){
      const forming=F.on&&(p.kind==="heart"||p.kind==="ring");
      if(forming){const k=Math.min(1,dt*4);p.x+=(p.tx-p.x)*k;p.y+=(p.ty-p.y)*k}else{p.sw+=.02*f;p.x+=Math.sin(p.sw)*.5*dpr*f;p.y+=p.vy*f;if(p.y<-40*dpr)p.y=H+30*dpr;if(p.y>H+40*dpr)p.y=-30*dpr}
      p.r+=p.vr*f;
      cx.save();cx.translate(p.x,p.y);cx.globalAlpha=p.kind==="spark"?.55+.4*Math.sin(tt*3+p.sw):.82;cx.fillStyle=p.col;cx.beginPath();
      if(p.kind==="heart"){cx.rotate(p.r*.6);path2d(cx,p.s*2*beat,0,0);cx.fill()}
      else if(p.kind==="ring"){cx.rotate(p.r*.6);path2d(cx,p.s*2.2*beat,0,0);path2d(cx,p.s*1.3*beat,0,.04*p.s);cx.fill("evenodd");cx.beginPath();path2d(cx,p.s*.7*beat,0,.02*p.s);cx.fill()}
      else if(p.kind==="spark"){cx.rotate(tt+p.sw);sparkPath2d(cx,p.s);cx.fill()}
      else{cx.rotate(p.r*4+tt*.5);cx.moveTo(0,-p.s);cx.bezierCurveTo(p.s*.7,-p.s*.5,p.s*.7,p.s*.3,0,p.s*.5);cx.bezierCurveTo(-p.s*.7,p.s*.3,-p.s*.7,-p.s*.5,0,-p.s);cx.fill()}
      cx.restore();
    }
  }
  P.raf=requestAnimationFrame(draw);
  const vis=()=>{if(document.hidden){P.run=false;cancelAnimationFrame(P.raf)}else if(P.mode==="2d"&&!P.run){P.run=true;P.raf=requestAnimationFrame(draw)}};
  document.addEventListener("visibilitychange",vis);
  P.dispose=()=>{removeEventListener("resize",size);document.removeEventListener("visibilitychange",vis)};
}

/* ---------- love trail: hearts and sparkles that follow the pointer, burst on tap, bloom from section dividers ---------- */
const Trail=(function(){
  let cv,cx,dpr=1,W=0,H=0,A=[],raf=0,lastT=0,lx=-99,ly=-99,pal=null;
  function ensure(){
    if(cv)return true;cv=$("#trail2d");if(!cv)return false;cx=cv.getContext("2d");dpr=Math.min(devicePixelRatio||1,2);
    const size=()=>{W=cv.width=innerWidth*dpr;H=cv.height=innerHeight*dpr};size();addEventListener("resize",size);return true;
  }
  function spawn(x,y,n,spread,up){
    if(!App.cfg.features.petals||App.q==="off"||reduced()||!ensure())return;
    pal=palette();
    for(let i=0;i<n;i++){
      const spark=Math.random()<.38,pc=spark?pal.spark:pal.heart,a=Math.random()*6.283,sp=(.3+Math.random())*(spread||1);
      A.push({x:x*dpr,y:y*dpr,vx:Math.cos(a)*sp*dpr,vy:(Math.sin(a)*sp-(up||.8))*dpr,s:(spark?4+Math.random()*6:7+Math.random()*9)*dpr,
        life:0,max:55+Math.random()*50,spark,col:pc[Math.floor(Math.random()*pc.length)],r:(Math.random()-.5)*.6,ring:!spark&&Math.random()<.22,w:Math.random()*6.28});
    }
    if(A.length>160)A.splice(0,A.length-160);
    if(!raf)raf=requestAnimationFrame(loop);
  }
  function loop(){
    raf=0;cx.clearRect(0,0,W,H);
    for(let i=A.length-1;i>=0;i--){
      const p=A[i];p.life++;p.w+=.12;p.x+=p.vx+Math.sin(p.w)*.35*dpr;p.y+=p.vy;p.vy-=.012*dpr;p.vx*=.985;
      const k=p.life/p.max;if(k>=1){A.splice(i,1);continue}
      cx.save();cx.translate(p.x,p.y);cx.globalAlpha=(k<.15?k/.15:1-(k-.15)/.85)*.9;cx.fillStyle=p.col;cx.beginPath();
      const sc=.6+Math.min(1,k*4)*.6;
      if(p.spark){cx.rotate(p.w*.5);sparkPath2d(cx,p.s*sc);cx.fill()}
      else{cx.rotate(p.r);path2d(cx,p.s*2*sc,0,0);if(p.ring)path2d(cx,p.s*1.1*sc,0,.03*p.s);cx.fill(p.ring?"evenodd":"nonzero")}
      cx.restore();
    }
    if(A.length)raf=requestAnimationFrame(loop);
  }
  function bind(){
    document.addEventListener("pointermove",e=>{
      if(e.pointerType==="touch"||!App.opened||document.body.classList.contains("play"))return;
      const now=performance.now();if(now-lastT<55)return;if(Math.hypot(e.clientX-lx,e.clientY-ly)<16)return;
      lastT=now;lx=e.clientX;ly=e.clientY;spawn(lx,ly,1,.5,.5);
    },{passive:true});
  }
  return{spawn,bind,at(el,n){const r=el.getBoundingClientRect();spawn(r.left+r.width/2,r.top+r.height/2,n||7,1.4,.6)}};
})();
fx.trail=Trail;
fx.love=()=>{P.form();if(P.mode!=="none")Trail.spawn(innerWidth/2,innerHeight*.6,14,2.2,1)};

/* petal play mode: explicit, with its own exit; pinch and drag work with touch or mouse */
fx.play=function(on){
  if(on&&P.mode!=="three"){App.toast("Heart play needs the full animation mode. Choose Full below.");return}
  document.body.classList.toggle("play",!!on);
  const cv=$("#bg3d");cv.onpointerdown=null;
  if(!on)return;
  const pts=new Map();let startT=0,startX=0,startY=0,moved=0,pd=0;
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===1){startT=performance.now();startX=e.clientX;startY=e.clientY;moved=0}if(pts.size===2){const a=[...pts.values()];pd=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}};
  cv.onpointermove=e=>{
    const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY;
    if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);P.pinch((d-pd)/Math.max(innerWidth,300)*1.2);pd=d}
    else{moved+=Math.abs(dx)+Math.abs(dy);P.wind(dx,dy);Trail.spawn(e.clientX,e.clientY,1,.6,.4)}
  };
  const up=e=>{
    if(pts.size===1&&performance.now()-startT<300&&moved<8){P.burst(startX,startY,1.4);Trail.spawn(startX,startY,12,2,.9)}
    pts.delete(e.pointerId);
  };
  cv.onpointerup=up;cv.onpointercancel=up;
};

/* ---------- mandap finale (Three.js) ---------- */
let M={dispose(){}};
function mandap(){
  try{M.dispose()}catch(e){}M={dispose(){}};
  const wrap=$("#mandapWrap");if(!wrap)return;
  const svg=$("#mandapSvg"),cv=$("#mandapCanvas"),cap=$(".mandap-cap");
  const ok=App.hasWebGL()&&(App.q==="high"||App.q==="medium")&&App.cfg.features.scene3d;
  if(!ok){svg.style.display="block";cv.style.display="none";if(cap)cap.hidden=true;return}
  let built=false,io=null,visible=false,raf=0;
  function build(){
    built=true;const th=App.theme(),col=h=>new THREE.Color(h);
    const renderer=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:App.q==="high",powerPreference:"low-power"});
    renderer.setClearColor(0,0);renderer.setPixelRatio(Math.min(devicePixelRatio||1,App.q==="high"?2:1.25));
    const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(42,1,.1,60);
    scene.add(new THREE.AmbientLight(0xffffff,.55));
    const warm=new THREE.PointLight(0xffc880,1.1,18);warm.position.set(0,3.4,2.5);scene.add(warm);
    const fire=new THREE.PointLight(0xff8a2a,1.2,7);fire.position.set(0,.7,0);scene.add(fire);
    const gold=new THREE.MeshPhongMaterial({color:col(th.acc),shininess:90,specular:0xffffff}),cloth=new THREE.MeshLambertMaterial({color:col(th.bg2),side:THREE.DoubleSide});
    const g=new THREE.Group();scene.add(g);
    /* floor with rangoli */
    const rc=document.createElement("canvas");rc.width=rc.height=512;App.drawRangoli(rc.getContext("2d"),512,1,th.rangoli);
    const floor=new THREE.Mesh(new THREE.CircleGeometry(4.2,64),new THREE.MeshLambertMaterial({map:new THREE.CanvasTexture(rc),transparent:true}));floor.rotation.x=-Math.PI/2;floor.position.y=.225;g.add(floor);
    const plat=new THREE.Mesh(new THREE.BoxGeometry(5.6,.2,5.6),cloth);plat.position.y=.1;g.add(plat);
    const trim=new THREE.Mesh(new THREE.BoxGeometry(5.75,.06,5.75),gold);trim.position.y=.02;g.add(trim);
    /* pillars, kalash, canopy */
    [[-2.3,-2.3],[2.3,-2.3],[-2.3,2.3],[2.3,2.3]].forEach(([x,z])=>{
      const p=new THREE.Mesh(new THREE.CylinderGeometry(.13,.16,3.5,16),gold);p.position.set(x,2,z);g.add(p);
      const b=new THREE.Mesh(new THREE.CylinderGeometry(.28,.32,.18,16),gold);b.position.set(x,.3,z);g.add(b);
      const c=new THREE.Mesh(new THREE.CylinderGeometry(.3,.14,.22,16),gold);c.position.set(x,3.78,z);g.add(c);
      if(z>0){const k=new THREE.Mesh(new THREE.SphereGeometry(.2,16,12),gold);k.position.set(x*1.12,.5,z*1.12);g.add(k)}
    });
    const roof=new THREE.Mesh(new THREE.ConeGeometry(3.9,1.5,4,1,true),cloth);roof.rotation.y=Math.PI/4;roof.position.y=4.6;g.add(roof);
    const edges=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.ConeGeometry(3.9,1.5,4,1,true)),new THREE.LineBasicMaterial({color:col(th.acc2)}));edges.rotation.y=Math.PI/4;edges.position.y=4.6;g.add(edges);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(1.7,.07,10,48,Math.PI),gold);arch.position.set(0,2.2,2.3);g.add(arch);
    /* sacred fire */
    const kund=new THREE.Mesh(new THREE.BoxGeometry(.9,.25,.9),cloth);kund.position.y=.33;g.add(kund);
    const flame=new THREE.Mesh(new THREE.ConeGeometry(.28,.8,12),new THREE.MeshBasicMaterial({color:0xff9a2e}));flame.position.y=.95;g.add(flame);
    /* marigold garlands along the top edges and hanging strands */
    const beadGeo=new THREE.SphereGeometry(.09,8,6),beadMat=new THREE.MeshLambertMaterial({color:0xffffff});
    const pc=th.petals.map(c=>col(c)),lines=[];
    const edgesPts=[[-2.3,3.65,2.3,2.3,3.65,2.3],[-2.3,3.65,-2.3,2.3,3.65,-2.3],[-2.3,3.65,-2.3,-2.3,3.65,2.3],[2.3,3.65,-2.3,2.3,3.65,2.3]];
    const per=App.q==="high"?30:18,total=edgesPts.length*per+8*10;
    const beads=new THREE.InstancedMesh(beadGeo,beadMat,total);let bi=0;const dm=new THREE.Object3D();
    edgesPts.forEach(e=>{const a=new THREE.Vector3(e[0],e[1],e[2]),b=new THREE.Vector3(e[3],e[4],e[5]),m=a.clone().lerp(b,.5);m.y-=.7;
      const cur=new THREE.QuadraticBezierCurve3(a,m,b);for(let i=0;i<per;i++){const p=cur.getPoint(i/(per-1));dm.position.copy(p);dm.updateMatrix();beads.setMatrixAt(bi,dm.matrix);beads.setColorAt(bi,pc[bi%pc.length]);bi++}});
    for(let s=0;s<8;s++){const x=-1.8+(s%4)*1.2,z=s<4?2.3:-2.3;for(let i=0;i<10;i++){dm.position.set(x,3.6-i*.17,z);dm.updateMatrix();beads.setMatrixAt(bi,dm.matrix);beads.setColorAt(bi,pc[(bi+i)%pc.length]);bi++}}
    beads.count=bi;g.add(beads);
    /* rising sparks */
    const SP=App.q==="high"?90:50,sg=new THREE.BufferGeometry(),sa=new Float32Array(SP*3);
    for(let i=0;i<SP;i++){sa[i*3]=(Math.random()-.5)*5;sa[i*3+1]=Math.random()*4.5;sa[i*3+2]=(Math.random()-.5)*5}
    sg.setAttribute("position",new THREE.BufferAttribute(sa,3));
    const sparks=new THREE.Points(sg,new THREE.PointsMaterial({color:col(th.acc2),size:.06,transparent:true,opacity:.85}));g.add(sparks);
    /* controls: drag to turn, two fingers or wheel to zoom; vertical page scroll still works */
    let yaw=0,yawV=0,zoom=1,drag=null;const pts=new Map();let pd=0,hov=0;
    cv.addEventListener("pointerdown",e=>{cv.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});if(pts.size===2){const a=[...pts.values()];pd=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}cv.style.cursor="grabbing"});
    cv.addEventListener("pointermove",e=>{
      const p=pts.get(e.pointerId);
      if(!p){hov=(e.clientX/cv.clientWidth-.5);return}
      const dx=e.clientX-p.x;p.x=e.clientX;p.y=e.clientY;
      if(pts.size===2){const a=[...pts.values()],d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);zoom=clamp(zoom*(pd/d),.7,1.35);pd=d}else yawV=dx*.008;
    });
    const up=e=>{pts.delete(e.pointerId);cv.style.cursor="grab"};cv.addEventListener("pointerup",up);cv.addEventListener("pointercancel",up);
    function resize(){const w=wrap.clientWidth,h=wrap.clientHeight;renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
    resize();const ro=("ResizeObserver" in window)?new ResizeObserver(resize):null;if(ro)ro.observe(wrap);
    let last=performance.now(),t=0;
    function frame(now){
      if(!visible){raf=0;return}raf=requestAnimationFrame(frame);
      const dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;
      yaw+=yawV;yawV*=.92;
      const r=wrap.getBoundingClientRect(),p=clamp((innerHeight-r.top)/(innerHeight+r.height),0,1);
      const rad=(12-p*3.6)*zoom,ang=yaw+Math.sin(t*.25)*.35+hov*.3;
      cam.position.set(Math.sin(ang)*rad,2.6+(1-p)*1.4,Math.cos(ang)*rad);cam.lookAt(0,2,0);
      fire.intensity=1.1+Math.sin(t*14)*.25+Math.sin(t*23)*.15;flame.scale.set(1+Math.sin(t*12)*.08,1+Math.sin(t*17)*.15,1);
      const a=sg.attributes.position;for(let i=0;i<SP;i++){let y=a.getY(i)+dt*.35;if(y>4.8)y=0;a.setY(i,y)}a.needsUpdate=true;
      renderer.render(scene,cam);
    }
    M.start=()=>{if(!raf){last=performance.now();raf=requestAnimationFrame(frame)}};
    M.dispose=()=>{visible=false;cancelAnimationFrame(raf);if(ro)ro.disconnect();renderer.dispose();scene.traverse(o=>{if(o.geometry)o.geometry.dispose()});if(io)io.disconnect()};
    M.start();
  }
  io=new IntersectionObserver(es=>es.forEach(e=>{visible=e.isIntersecting;if(visible){if(!built)build();else M.start&&M.start()}}),{rootMargin:"120px"});
  io.observe(wrap);
  M.dispose=()=>{visible=false;if(io)io.disconnect()};
}

/* ---------- init ---------- */
fx.init=function(){
  document.body.dataset.q=App.q;
  killTriggers();bindOnce();
  $$(".couple .slot,.gallery .slot,.hero .slot").forEach(s=>s.setAttribute("data-tilt",""));
  const full=window.gsap&&window.ScrollTrigger&&App.q!=="off";
  if(full){try{scrollFx()}catch(e){console.warn("scroll fx",e);revealAll()}}else revealAll();
  petals();mandap();rangoli();
  $("#playBtn").classList.toggle("show",P.mode==="three"&&App.opened);$("#heartBtn").classList.toggle("show",P.mode!=="none"&&App.opened);
};
fx.burst=(x,y,s)=>P.burst(x,y,s);
fx.heartsOnOpen=()=>{lastLove=performance.now();setTimeout(()=>fx.love(),900)};
/* now and then, while someone is reading, the hearts gather again */
setInterval(()=>{if(App.opened&&!document.hidden&&performance.now()-lastLove>55000&&!document.body.classList.contains("play")){lastLove=performance.now();P.form()}},8000);
fx.petalMode=()=>P.mode;
})();
