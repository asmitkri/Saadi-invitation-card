/* render.js: builds every section from the config, photo slots, countdown, live Baraat status */
(function(){
"use strict";
const {$,$$,esc}=App;
const cfg=()=>App.cfg;
const tz=()=>cfg().timezone||"Asia/Kolkata";
const fmtDate=(iso,loc,o)=>{try{return new Date(iso).toLocaleDateString(loc||"en-IN",Object.assign({timeZone:tz()},o||{weekday:"long",day:"numeric",month:"long",year:"numeric"}))}catch(e){return ""}};
const fmtTime=(iso,loc)=>{try{return new Date(iso).toLocaleTimeString(loc||"en-IN",{timeZone:tz(),hour:"numeric",minute:"2-digit"}).toUpperCase()}catch(e){return ""}};
App.fmtDate=fmtDate;App.fmtTime=fmtTime;
const dirUrl=(addr,url)=>/^https:\/\//.test(url||"")?url:"https://www.google.com/maps/dir/?api=1&destination="+encodeURIComponent(addr||"");
App.dirUrl=dirUrl;
const calUrl=e=>{const s=new Date(e.start),en=new Date(s.getTime()+3*36e5),f=d=>d.toISOString().replace(/[-:]|\.\d{3}/g,"");
  return "https://calendar.google.com/calendar/render?action=TEMPLATE&text="+encodeURIComponent(cfg().couple.bride+" & "+cfg().couple.groom+" - "+e.title)+"&dates="+f(s)+"/"+f(en)+"&location="+encodeURIComponent((e.venue||"")+", "+(e.address||""))};

/* event-specific visual themes */
const EVT={
  roka:{bg:"#3b0f2b",bg2:"#5c1a45",acc:"#f6b8cb",pat:"petal"},
  haldi:{bg:"#4a3706",bg2:"#7a5a0a",acc:"#ffd23f",pat:"marigold"},
  mehendi:{bg:"#0d3321",bg2:"#17573a",acc:"#c5e89b",pat:"leaf"},
  sangeet:{bg:"#2a0f4a",bg2:"#4b1d80",acc:"#ff8ad8",pat:"rings"},
  wedding:{bg:"#5a0d1c",bg2:"#8a1a2e",acc:"#ffd98a",pat:"mandala"},
  reception:{bg:"#0c1d3d",bg2:"#1a3566",acc:"#ead9a6",pat:"lattice"}
};
App.EVT=EVT;
const evTheme=e=>EVT[e.theme]||EVT[e.id]||null;

/* ---------- photo slots ---------- */
const slot=(key,label,shape)=>`<figure class="slot ${shape}" data-slot="${esc(key)}" data-label="${esc(label)}"></figure>`;
let slotIO=null;
function paint(el,src){
  const ph=el.querySelector(".ph");if(!ph)return;
  $$("img",ph).forEach(i=>i.remove());el.classList.remove("has");
  if(!src)return;
  const img=new Image();img.alt=el.dataset.label||"Photo";img.decoding="async";
  img.onload=()=>{ph.appendChild(img);el.classList.add("has")};img.src=src;
}
App.paintSlot=paint;
function mountSlots(){
  if(slotIO)slotIO.disconnect();
  const lotus=$("#lotus").innerHTML;
  slotIO=("IntersectionObserver" in window)?new IntersectionObserver(es=>es.forEach(e=>{
    if(e.isIntersecting){const el=e.target,id=App.media[el.dataset.slot];slotIO.unobserve(el);if(id)paint(el,"/_blob/"+id)}
  }),{rootMargin:"700px"}):null;
  $$("[data-slot]").forEach(el=>{
    el.innerHTML=`<div class="frame"><div class="ph"><div class="ghost">${lotus}<small>${esc(el.dataset.label)}</small></div></div></div><button class="edit-btn" type="button">Add or change photo</button>`;
    $(".edit-btn",el).addEventListener("click",()=>App.pickPhoto&&App.pickPhoto(el));
    el.addEventListener("click",()=>{
      if(document.body.classList.contains("editing"))return;
      const img=$(".ph img",el);if(!img)return;$("#lb img").src=img.src;$("#lb").classList.add("on");
    });
    const id=App.media[el.dataset.slot];
    if(id){if(slotIO)slotIO.observe(el);else paint(el,"/_blob/"+id)}
  });
}

/* ---------- sections ---------- */
function names3d(){
  const c=cfg().couple,split=n=>Array.from(n).map(ch=>ch===" "?'<span class="ch" aria-hidden="true">&nbsp;</span>':`<span class="ch" aria-hidden="true">${esc(ch)}</span>`).join("");
  return `<span class="n">${split(c.bride)}</span><span class="amp" aria-hidden="true">and</span><span class="n">${split(c.groom)}</span>`;
}
function layers(){
  const t=App.theme(),b=(c1,c2,n)=>App.bloomSVG(c1,c2,n);
  const [p1,p2,p3]=t.petals;
  return `<div class="layer" data-speed=".5" style="left:-70px;top:90px;width:190px"><div class="px" style="--d:-14">${b(p1,p3,16)}</div></div>
  <div class="layer" data-speed="-.35" style="right:-60px;top:360px;width:150px"><div class="px" style="--d:10">${b(p2,p1,14)}</div></div>
  <div class="layer" data-speed=".25" style="left:-40px;top:720px;width:120px"><div class="px" style="--d:-8">${b(p3,p2,12)}</div></div>`;
}
function inv(){
  const f=cfg().features,c=cfg().couple;
  return `<section class="inv" id="top" aria-label="Invitation">
  <div class="inv-stage">
   <div class="card3d">
    <div class="card-in">
      ${f.ganesh?'<div class="ganesh fade">॥ श्री गणेशाय नमः ॥</div>':""}
      <div class="label fade">The wedding of</div>
      <h1 class="names3d" aria-label="${esc(c.bride)} and ${esc(c.groom)}">${names3d()}</h1>
      <div class="date-line fade">${esc(fmtDate(cfg().countdownISO||(cfg().events.find(e=>e.id==="wedding")||{}).start))}</div>
      <div class="rule fade"><i></i></div>
      <p class="mini fade">Together with their families</p>
    </div>
    <div class="door l" aria-hidden="true"><div class="face front"></div><div class="face back"></div></div>
    <div class="door r" aria-hidden="true"><div class="face front"></div><div class="face back"></div></div>
   </div>
   <div class="scroll-hint">Scroll to open</div>
  </div></section>`;
}
function hero(){
  const c=cfg().couple;
  return `<section class="hero" id="hero" data-mouse>
  ${layers()}
  <div class="label">With the blessings of our elders</div>
  <div class="stage"><svg class="mandala" viewBox="-200 -200 400 400" aria-hidden="true">${App.mandalaSVG(App.theme().acc)}</svg>${slot("couple","The couple","arch")}</div>
  <div class="rule"><i></i></div>
  <p class="sub">${esc(c.blessing)}</p>
  <div class="count" id="count"><div><b id="cd">00</b><small>Days</small></div><div><b id="ch">00</b><small>Hours</small></div><div><b id="cm">00</b><small>Minutes</small></div><div><b id="cs">00</b><small>Seconds</small></div></div>
  <p class="zero" id="zero" hidden></p>
  <div class="actions"><a class="btn" href="#rsvp">RSVP</a><a class="btn ghost" href="#events">See events</a></div>
  </section>`;
}
function welcome(){
  const g=App.guest;if(!g)return "";
  const evs=App.visibleEvents();
  return `<section class="welcome rv" id="welcome"><div class="card"><div class="label">A personal invitation</div><h2>Dear ${esc(g.name)}</h2>
  <p class="sub">${esc(g.message||"We would be honoured to have you with us.")}</p>
  <div class="chips">${evs.map(e=>`<span>${esc(e.title)}</span>`).join("")}</div></div></section>`;
}
function couple(){
  const c=cfg().couple;
  return `<section id="couple"><div class="label">Meet the couple</div><h2 class="title">Two hearts, one story</h2><div class="rule"><i></i></div>
  <div class="couple">
   <div class="rv">${slot("bride","The bride","arch")}<div class="cap"><h3>${esc(c.bride)}</h3><p>${esc(c.brideParents)}</p>${c.brideBio?`<p class="bio">${esc(c.brideBio)}</p>`:""}</div></div>
   <div class="rv">${slot("groom","The groom","arch")}<div class="cap"><h3>${esc(c.groom)}</h3><p>${esc(c.groomParents)}</p>${c.groomBio?`<p class="bio">${esc(c.groomBio)}</p>`:""}</div></div>
  </div></section>`;
}
function story(){
  const s=cfg().story;if(!cfg().features.story||!s.length)return "";
  return `<section id="story"><div class="label">Our love story</div><h2 class="title">How it began</h2><div class="rule"><i></i></div>
  <div class="story-list"><div class="story-line" aria-hidden="true"><i></i></div>
  ${s.map((x,i)=>`<article class="st"><div class="yr">${esc(x.yr)}</div><h3>${esc(x.title)}</h3><p>${esc(x.text)}</p><div data-tilt>${slot("st-"+i,x.title,"sq")}</div></article>`).join("")}
  </div></section>`;
}
function events(){
  const evs=App.visibleEvents().slice().sort((a,b)=>new Date(a.start)-new Date(b.start));
  const body=evs.length?evs.map(e=>{
    const t=evTheme(e),th=App.theme();
    const st=t?`--e-bg:${t.bg};--e-bg2:${t.bg2};--e-acc:${t.acc};--e-pat:${App.pattern(t.pat,t.acc)}`:`--e-bg:${th.bg};--e-bg2:${th.bg2};--e-acc:${th.acc};--e-pat:${App.pattern(th.pattern,th.acc)}`;
    return `<article class="ev-card" id="ev-${esc(e.id)}"><div class="ev-inner" data-tilt style="${st}">
      <div class="ev-media">${slot("ev-"+e.id,e.title+" photo","wide")}</div>
      <div class="ev-body"><div class="label">${esc(fmtDate(e.start))}</div><h3>${esc(e.title)}</h3>
      <div class="chips"><span>${esc(fmtTime(e.start))}</span>${e.dress?`<span>Dress: ${esc(e.dress)}</span>`:""}</div>
      ${e.desc?`<p class="desc">${esc(e.desc)}</p>`:""}
      ${(e.venue||e.address)?`<p class="v"><b>Venue</b>${esc(e.venue)}${e.address?", "+esc(e.address):""}</p>`:""}
      <div class="ev-actions"><a class="btn" href="${esc(dirUrl((e.venue?e.venue+", ":"")+e.address,e.mapsUrl))}" target="_blank" rel="noopener">Directions</a><a class="btn ghost" href="${esc(calUrl(e))}" target="_blank" rel="noopener">Add to calendar</a></div>
      </div></div></article>`;
  }).join(""):`<p class="empty">Event details will be shared soon.</p>`;
  return `<section id="events"><div class="label">The celebrations</div><h2 class="title">${evs.length>1?"Days of joy":"The celebration"}</h2><div class="rule"><i></i></div><div class="ev-list">${body}</div></section>`;
}
function rituals(){
  const r=cfg().rituals.filter(x=>x.enabled);if(!cfg().features.rituals||!r.length)return "";
  return `<section id="rituals"><div class="label">Wedding rituals guide</div><h2 class="title">What the ceremonies mean</h2><div class="rule"><i></i></div>
  <p class="sub">Tap a card to read about it.</p>
  <div class="flips">${r.map(x=>`<button type="button" class="flip" aria-pressed="false" aria-label="${esc(x.title)}: tap to read the meaning"><span class="fl-in"><span class="fl-f"><h3>${esc(x.title)}</h3><span class="label">Tap to read</span></span><span class="fl-b"><span>${esc(x.meaning)}</span>${x.note?`<span class="note">${esc(x.note)}</span>`:""}</span></span></button>`).join("")}</div>
  <p class="disc">Traditions differ between families and regions. This guide only shows what ${esc(cfg().couple.bride)} and ${esc(cfg().couple.groom)}'s families chose to include.</p></section>`;
}
function travel(){
  const t=cfg().travel;if(!cfg().features.travel)return "";
  const seen={},venues=[];
  App.visibleEvents().forEach(e=>{const k=(e.venue||"")+"|"+(e.address||"");if(!e.venue&&!e.address)return;if(!seen[k]){seen[k]={venue:e.venue,address:e.address,mapsUrl:e.mapsUrl,events:[]};venues.push(seen[k])}seen[k].events.push(e.title)});
  return `<section id="travel"><div class="label">Getting there</div><h2 class="title">Travel and stay</h2><div class="rule"><i></i></div>
  <div class="venues">${venues.map((v,i)=>`<div class="venue rv"><div>${slot("venue-"+i,v.venue||"Venue","wide")}</div><div class="meta"><div class="for">${esc(v.events.join(" · "))}</div><h3>${esc(v.venue||"Venue")}</h3><p>${esc(v.address)}</p><div><a class="btn" href="${esc(dirUrl((v.venue?v.venue+", ":"")+v.address,v.mapsUrl))}" target="_blank" rel="noopener">Navigate</a></div></div></div>`).join("")}</div>
  <div class="info">
   ${t.parking?`<div><h3>Parking</h3><p>${esc(t.parking)}</p></div>`:""}
   ${t.instructions?`<div><h3>Travel instructions</h3><p>${esc(t.instructions)}</p></div>`:""}
   ${t.hotels.length?`<div><h3>Nearby hotels</h3><ul class="plain">${t.hotels.map(h=>`<li>${/^https:\/\//.test(h.mapsUrl||"")?`<a href="${esc(h.mapsUrl)}" target="_blank" rel="noopener">${esc(h.name)}</a>`:`<a href="${esc(dirUrl(h.name,""))}" target="_blank" rel="noopener">${esc(h.name)}</a>`}${h.note?" · "+esc(h.note):""}</li>`).join("")}</ul></div>`:""}
  </div></section>`;
}
function gifts(){
  const g=cfg().gifts;if(!cfg().features.gifts||!g.enabled)return "";
  const upi=g.upi&&g.upi.enabled&&g.upi.id;
  return `<section id="gifts"><div class="panel rv"><div class="label">Shagun and gifts</div><h2 class="title">With love</h2>
  ${g.note?`<p class="sub" style="margin-top:10px">${esc(g.note)}</p>`:""}
  ${g.preferences?`<p class="sub" style="margin-top:12px">${esc(g.preferences)}</p>`:""}
  ${g.registryLinks.length?`<div class="actions">${g.registryLinks.filter(l=>/^https:\/\//.test(l.url)).map(l=>`<a class="btn ghost" href="${esc(l.url)}" target="_blank" rel="noopener">${esc(l.label||"Registry")}</a>`).join("")}</div>`:""}
  ${upi?`<div style="margin-top:22px"><div class="label">UPI${g.upi.name?" · "+esc(g.upi.name):""}</div><p style="margin-top:6px"><span id="upiId" style="user-select:all">${esc(g.upi.id)}</span></p><div class="actions"><button class="btn ghost" id="upiCopy" type="button">Copy UPI ID</button></div><div class="qr" id="upiQr"></div></div>`:""}
  </div></section>`;
}
const STEPS=[["prep","Baraat preparation started"],["start","Baraat started"],["near","Approaching venue"],["arrived","Baraat arrived"],["ceremony","Ceremony started"]];
function live(){
  if(!cfg().features.baraat)return "";
  const b=cfg().baraat,idx=STEPS.findIndex(s=>s[0]===b.status);
  return `<section id="live"><div class="label">Live on the wedding day</div><h2 class="title">Baraat updates</h2><div class="rule"><i></i></div>
  <div class="steps">${STEPS.map((s,i)=>`<div class="${i===idx?"on":i<idx?"done":""}" ${i===idx?'aria-current="step"':""}>${esc(s[1])}</div>`).join("")}</div>
  <p class="live-note">${idx<0?"Updates will appear here on the wedding day.":esc(b.note||STEPS[idx][1])+(b.updatedAt?" · "+esc(fmtTime(b.updatedAt)):"")}</p></section>`;
}
function gallery(){
  if(!cfg().features.gallery)return "";
  return `<section id="gallery"><div class="label">Moments</div><h2 class="title">Gallery</h2><div class="rule"><i></i></div>
  <div class="gallery">${[1,2,3,4,5].map(i=>slot("g"+i,"Photo "+i,"sq")).join("")}</div></section>`;
}
function finale(){
  const f=cfg().features;
  return `<section class="finale" id="finale"><div class="label">Join us</div><h2 class="title">${esc(cfg().couple.bride)} &amp; ${esc(cfg().couple.groom)}</h2><div class="rule"><i></i></div>
  <div id="mandapWrap"><canvas id="mandapCanvas" aria-label="A 3D wedding mandap. Drag sideways to turn it."></canvas>${mandapSVG()}<div class="mandap-cap">Drag to turn the mandap</div></div>
  ${f.rsvp?`<section id="rsvp" style="padding-bottom:0"><div class="panel rv"><div class="label">Kindly respond</div><h2 class="title">Will you join us?</h2><p class="sub" style="margin-top:8px">${esc(cfg().rsvp.by)}</p>
   <form id="rsvpForm"><label for="gName">Your name<input id="gName" required autocomplete="name" maxlength="80" value="${esc(App.guest?App.guest.name:"")}"></label>
   <label for="gCount">Guests attending<select id="gCount"><option>1</option><option>2</option><option>3</option><option>4</option><option>5</option><option>6</option></select></label>
   <label for="gAns">Your reply<select id="gAns"><option value="yes">Joyfully accept</option><option value="no">Regretfully decline</option></select></label>
   <button class="btn" type="submit">Reply on WhatsApp</button><p class="small" id="rsvpNote" style="text-align:center;font-size:.9rem;color:var(--acc2)"></p></form></div></section>`:""}
  </section>`;
}
function mandapSVG(){
  const a=App.theme().acc,b=App.theme().bg2;
  return `<svg id="mandapSvg" viewBox="0 0 400 300" aria-hidden="true"><g fill="none" stroke="${a}" stroke-width="2"><path d="M70 270V110M330 270V110M130 270V130M270 270V130"/><path d="M50 110L200 30 350 110Z" fill="${b}"/><path d="M70 110Q200 60 330 110"/><path d="M110 270V170Q200 100 290 170V270"/><path d="M40 270H360"/></g><g fill="${a}"><circle cx="200" cy="30" r="5"/><circle cx="130" cy="250" r="4"/><circle cx="270" cy="250" r="4"/></g></svg>`;
}
function footer(){
  const c=cfg().couple,cur=App.store.get("shaadi-q")||"auto";
  return `<footer><div class="ganesh">॥ शुभ विवाह ॥</div><div class="names">${esc(c.bride)} &amp; ${esc(c.groom)}</div><p class="sub">Your presence is the only gift we ask for.</p>
  <div class="qsel" role="group" aria-label="Animation quality">${["auto","high","low","off"].map(q=>`<button type="button" data-q="${q}" aria-pressed="${cur===q}">${q==="off"?"No motion":q==="low"?"Light":q==="high"?"Full":"Auto"}</button>`).join("")}</div>
  ${cfg().sample?'<div class="sample">Sample details. Replace them in Manage.</div>':""}</footer>`;
}

/* ---------- gate (Shubh Vivah welcome) ---------- */
function gate(){
  const c=cfg().couple,f=cfg().features;
  $("#gateNames").innerHTML=`${esc(c.bride)}<span>&amp;</span>${esc(c.groom)}`;
  $("#gateDate").textContent=fmtDate(cfg().countdownISO||(cfg().events.find(e=>e.id==="wedding")||{}).start);
  $("#gateGanesh").textContent=f.ganesh?"॥ श्री गणेशाय नमः ॥":"";
  $("#gateShloka").textContent=f.ganesh?c.ganeshText:"";
  $("#gateTop").textContent="Shubh Vivah";
  $("#gateHint").textContent=f.music?"Music will play when you open":"";
  $("#rangoli").style.display=f.rangoli?"":"none";
  const flame='<path class="flame" d="M23 1c5 6 6 10 0 15-6-5-5-9 0-15Z" fill="#ffb347"/>',bowl='<path d="M3 18h40c0 9-8 15-20 15S3 27 3 18Z" fill="#d9b25f"/><path d="M3 18h40" stroke="#7a4a0e"/>';
  $("#gateDeco").innerHTML=`<svg class="diya" viewBox="0 0 46 34">${flame}${bowl}</svg>
   <svg class="kalash" viewBox="0 0 44 64"><path d="M22 4c-6 4-10 8-10 12 0 3 4 5 10 5s10-2 10-5c0-4-4-8-10-12Z" fill="#c68a2c"/><path d="M10 14c-6 0-8 6-6 8 2-3 5-4 9-4M34 14c6 0 8 6 6 8-2-3-5-4-9-4M22 12c-3-8 1-11 0-12 3 3 3 8 0 12Z" fill="#3f8f4f"/><path d="M8 26c0-3 6-5 14-5s14 2 14 5c0 12-3 30-14 34C11 56 8 38 8 26Z" fill="#d9b25f" stroke="#7a4a0e"/><path d="M12 32h20M13 42h18" stroke="#7a4a0e" stroke-width="1.2"/></svg>
   <svg class="diya" viewBox="0 0 46 34">${flame}${bowl}</svg>`;
  document.documentElement.style.setProperty("--mandala",App.mandalaURI(App.theme().acc));
}

/* ---------- main render ---------- */
App.render=function(){
  gate();
  $("#main").innerHTML=[inv(),hero(),welcome(),`<section class="blessing rv"><div class="ganesh">॥ शुभ विवाह ॥</div><div class="rule"><i></i></div><div class="label">With love from</div><p class="sub" style="margin-top:8px">${esc(cfg().couple.brideParents)}<br>${esc(cfg().couple.groomParents)}</p></section>`,
    couple(),story(),events(),rituals(),travel(),gifts(),live(),gallery(),finale(),footer()].join("");
  mountSlots();
  /* interactions bound to freshly rendered nodes */
  $$(".flip").forEach(b=>b.addEventListener("click",()=>b.setAttribute("aria-pressed",b.getAttribute("aria-pressed")==="true"?"false":"true")));
  const up=$("#upiCopy");if(up)up.addEventListener("click",()=>{const v=cfg().gifts.upi.id;(navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(v):Promise.reject()).then(()=>App.toast("UPI ID copied"),()=>{const r=document.createRange();r.selectNodeContents($("#upiId"));const s=getSelection();s.removeAllRanges();s.addRange(r);App.toast("Press copy to copy the UPI ID")})});
  const uq=$("#upiQr");if(uq&&window.qrcode){try{const q=qrcode(0,"M");q.addData("upi://pay?pa="+encodeURIComponent(cfg().gifts.upi.id)+(cfg().gifts.upi.name?"&pn="+encodeURIComponent(cfg().gifts.upi.name):""));q.make();uq.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true});$("svg",uq).style.width="170px"}catch(e){uq.remove()}}
  const rf=$("#rsvpForm");if(rf)rf.addEventListener("submit",ev=>{
    ev.preventDefault();const num=(cfg().rsvp.whatsapp||cfg().contact.phone||"").replace(/\D/g,"");
    if(!num){$("#rsvpNote").textContent="The family has not added a WhatsApp number yet, so replies cannot be sent from here.";return}
    const n=$("#gName").value.trim(),c=$("#gCount").value,a=$("#gAns").value==="yes",co=cfg().couple;
    const msg=a?`Hello! This is ${n}. We are happy to attend ${co.bride} & ${co.groom}'s wedding. Guests: ${c}.`:`Hello! This is ${n}. Sorry, we won't be able to attend ${co.bride} & ${co.groom}'s wedding. Warm wishes to you both.`;
    window.open("https://wa.me/"+num+"?text="+encodeURIComponent(msg),"_blank","noopener");
  });
  $$(".qsel button").forEach(b=>b.addEventListener("click",()=>{App.store.set("shaadi-q",b.dataset.q);App.q=App.detectQuality();$$(".qsel button").forEach(x=>x.setAttribute("aria-pressed",x===b));document.body.dataset.q=App.q;App.fx&&App.fx.init();App.toast("Animation: "+b.textContent)}));
  App.updateChip();App.tickCount();
  /* feature toggles on floating buttons */
  $("#musicBtn").hidden=!cfg().features.music;$("#chatBtn").hidden=!cfg().features.bot;
  App.emit("rendered");
};

/* ---------- countdown ---------- */
const pad=n=>String(n).padStart(2,"0");
App.tickCount=function(){
  const iso=cfg().countdownISO||(cfg().events.find(e=>e.id==="wedding")||{}).start;if(!iso||!$("#cd"))return;
  let d=new Date(iso).getTime()-Date.now();
  if(d<=0){$("#count").hidden=true;const z=$("#zero");z.hidden=false;z.textContent="Today is the day. शुभ विवाह! Thank you for being part of it.";return}
  $("#count").hidden=false;$("#zero").hidden=true;
  const days=Math.floor(d/864e5);d-=days*864e5;const h=Math.floor(d/36e5);d-=h*36e5;const m=Math.floor(d/6e4);d-=m*6e4;
  $("#cd").textContent=pad(days);$("#ch").textContent=pad(h);$("#cm").textContent=pad(m);$("#cs").textContent=pad(Math.floor(d/1e3));
};

/* ---------- Baraat chip ---------- */
App.updateChip=function(){
  const chip=$("#baraatChip"),b=cfg().baraat,s=STEPS.find(x=>x[0]===b.status);
  if(!cfg().features.baraat||!s){chip.hidden=true;return}
  chip.hidden=false;chip.innerHTML=`<i></i><span>Live · ${esc(s[1])}${b.updatedAt?" · "+esc(fmtTime(b.updatedAt)):""}</span>`;
};
App.STEPS=STEPS;
})();
