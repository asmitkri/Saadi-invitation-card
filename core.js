/* core.js: shared state, helpers, regional themes, quality tiers, config loading */
(function(){
"use strict";
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>Array.from(r.querySelectorAll(s));
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const App=window.App={$,$$,esc,cfg:null,media:{},guest:null,q:"high",canEdit:false,_h:{},opened:false};
App.on=(e,f)=>{(App._h[e]=App._h[e]||[]).push(f)};
App.emit=(e,a)=>{(App._h[e]||[]).forEach(f=>{try{f(a)}catch(err){console.error(e,err)}})};
App.store={get(k){try{return localStorage.getItem(k)}catch(e){return null}},set(k,v){try{localStorage.setItem(k,v)}catch(e){}}};
App.toast=function(m){const t=$("#toast");t.textContent=m;t.classList.add("on");clearTimeout(App.toast.t);App.toast.t=setTimeout(()=>t.classList.remove("on"),4500)};
App.clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
App.slug=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,"").slice(0,40);
function hexRGBA(h,a){h=h.replace("#","");if(h.length===3)h=h.split("").map(c=>c+c).join("");const n=parseInt(h,16);return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`}
App.hexRGBA=hexRGBA;

/* ---------- decorative tile patterns (tiny SVGs, used as CSS backgrounds) ---------- */
const PAT={
  mandala:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' fill='none' stroke='${c}' stroke-width='1'><circle cx='28' cy='28' r='10'/><circle cx='28' cy='28' r='3'/><path d='M28 6v12M28 38v12M6 28h12M38 28h12'/></svg>`,
  bandhani:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' fill='${c}'><circle cx='10' cy='10' r='2'/><circle cx='20' cy='10' r='1'/><circle cx='10' cy='20' r='1'/><circle cx='30' cy='30' r='2'/><circle cx='20' cy='30' r='1'/><circle cx='30' cy='20' r='1'/></svg>`,
  phulkari:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' fill='none' stroke='${c}' stroke-width='1.2'><path d='M24 4L44 24 24 44 4 24Z'/><path d='M24 14L34 24 24 34 14 24Z'/><path d='M0 0l6 6M48 0l-6 6M0 48l6-6M48 48l-6-6'/></svg>`,
  jali:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='52' height='52' fill='none' stroke='${c}' stroke-width='1.1'><path d='M0 26a26 26 0 0 1 52 0M13 52V32a13 13 0 0 1 26 0v20'/><circle cx='26' cy='20' r='3'/></svg>`,
  alpona:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' fill='none' stroke='${c}' stroke-width='1.2'><circle cx='28' cy='28' r='9'/><path d='M28 19c6-8 14-4 10 4M37 28c8 6 4 14-4 10M28 37c-6 8-14 4-10-4M19 28c-8-6-4-14 4-10'/></svg>`,
  kolam:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' fill='${c}' stroke='${c}' stroke-width='1' ><circle cx='6' cy='6' r='1.5' stroke='none'/><circle cx='30' cy='6' r='1.5' stroke='none'/><circle cx='18' cy='18' r='1.5' stroke='none'/><circle cx='42' cy='18' r='1.5' stroke='none'/><circle cx='6' cy='30' r='1.5' stroke='none'/><circle cx='30' cy='30' r='1.5' stroke='none'/><circle cx='18' cy='42' r='1.5' stroke='none'/><circle cx='42' cy='42' r='1.5' stroke='none'/><path fill='none' d='M6 6Q18 6 18 18T30 30 18 42 6 30 18 18 30 6'/></svg>`,
  paithani:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44' fill='none' stroke='${c}' stroke-width='1.2'><path d='M22 2L42 22 22 42 2 22Z'/><path d='M22 12L32 22 22 32 12 22Z'/><circle cx='22' cy='22' r='2' fill='${c}'/></svg>`,
  petal:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='48' height='48' fill='none' stroke='${c}' stroke-width='1.1'><path d='M24 6c7 7 7 17 0 26-7-9-7-19 0-26Z'/><path d='M24 32c-8 0-14-6-16-14 8 0 14 5 16 14ZM24 32c8 0 14-6 16-14-8 0-14 5-16 14Z'/></svg>`,
  marigold:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='44' height='44' fill='${c}'><circle cx='11' cy='11' r='3'/><circle cx='33' cy='33' r='3'/><circle cx='11' cy='11' r='6' fill='none' stroke='${c}'/><circle cx='33' cy='33' r='6' fill='none' stroke='${c}'/></svg>`,
  leaf:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='52' height='52' fill='none' stroke='${c}' stroke-width='1.2'><path d='M10 42C10 20 26 8 42 10 44 28 30 44 10 42Z'/><path d='M10 42L34 18'/></svg>`,
  rings:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='56' height='56' fill='none' stroke='${c}' stroke-width='1.1'><circle cx='28' cy='28' r='5'/><circle cx='28' cy='28' r='13'/><circle cx='28' cy='28' r='22'/></svg>`,
  lattice:c=>`<svg xmlns='http://www.w3.org/2000/svg' width='40' height='40' fill='none' stroke='${c}' stroke-width='1'><path d='M0 20L20 0 40 20 20 40ZM20 0v40M0 20h40'/></svg>`
};
App.pattern=(kind,color)=>{const f=PAT[kind]||PAT.mandala;return `url("data:image/svg+xml,${encodeURIComponent(f(color||"#d9b25f"))}")`};
App.patternKinds=Object.keys(PAT);

/* ---------- regional themes (all motifs are decorative patterns and fully configurable) ---------- */
App.THEMES={
  classic:{label:"Royal Classic",bg:"#2e0711",bg2:"#4a0d1c",ink:"#f6ead2",acc:"#d9b25f",acc2:"#f0d9a2",rose:"#e58aa0",display:"'Cormorant Garamond','Palatino Linotype',Georgia,serif",lab:"'Marcellus','Trajan Pro',Georgia,serif",pattern:"mandala",petals:["#e8b84f","#d9803d","#f0d9a2"],tilt:10,rangoli:["#f0d9a2","#e58aa0","#d9803d","#ffffff"]},
  gujarati:{label:"Gujarati",bg:"#3a0a12",bg2:"#6e1020",ink:"#fff1dc",acc:"#f2b84b",acc2:"#ffe0a3",rose:"#ff8aa1",display:"'Playfair Display',Georgia,serif",lab:"'Marcellus',Georgia,serif",pattern:"bandhani",petals:["#f5a623","#e8423f","#ffe0a3"],tilt:12,rangoli:["#ffe0a3","#e8423f","#f5a623","#ffffff"]},
  punjabi:{label:"Punjabi",bg:"#3b0a2e",bg2:"#6d1255",ink:"#fff2e0",acc:"#ffb000",acc2:"#ffd98a",rose:"#ff5fa2",display:"'Philosopher',Georgia,serif",lab:"'Marcellus',Georgia,serif",pattern:"phulkari",petals:["#ff9f1c","#ff5fa2","#ffd166"],tilt:14,rangoli:["#ffd98a","#ff5fa2","#ff9f1c","#ffffff"]},
  rajasthani:{label:"Rajasthani",bg:"#0e2347",bg2:"#1b3a73",ink:"#fff0d9",acc:"#f0a63a",acc2:"#ffd89a",rose:"#e85d75",display:"'Cinzel',Georgia,serif",lab:"'Marcellus',Georgia,serif",pattern:"jali",petals:["#e85d75","#f0a63a","#ffd89a"],tilt:9,rangoli:["#ffd89a","#e85d75","#f0a63a","#ffffff"]},
  bengali:{label:"Bengali",bg:"#fbf3e4",bg2:"#f1e2c6",ink:"#3a1010",acc:"#b3202a",acc2:"#8f1620",rose:"#c75c5c",display:"'Playfair Display',Georgia,serif",lab:"'Marcellus',Georgia,serif",pattern:"alpona",petals:["#ffffff","#f3e7c9","#d94a52"],tilt:8,light:true,rangoli:["#b3202a","#ffffff","#d94a52","#8f1620"]},
  south:{label:"South Indian",bg:"#06281f",bg2:"#0e4a38",ink:"#fbf0d4",acc:"#e0b44c",acc2:"#f6dc99",rose:"#f4a6b8",display:"'Cinzel',Georgia,serif",lab:"'Marcellus',Georgia,serif",pattern:"kolam",petals:["#ffffff","#f6dc99","#f4a6b8"],tilt:8,rangoli:["#ffffff","#f6dc99","#f4a6b8","#e0b44c"]},
  maharashtrian:{label:"Maharashtrian",bg:"#26073f",bg2:"#47106f",ink:"#fff4e0",acc:"#e6b85c",acc2:"#f6dc99",rose:"#f08fc0",display:"'Philosopher',Georgia,serif",lab:"'Marcellus',Georgia,serif",pattern:"paithani",petals:["#ffffff","#e6b85c","#f08fc0"],tilt:10,rangoli:["#f6dc99","#f08fc0","#e6b85c","#ffffff"]}
};
App.theme=()=>App.THEMES[App.cfg&&App.cfg.theme]||App.THEMES.classic;
App.applyTheme=function(key){
  const t=App.THEMES[key]||App.THEMES.classic,r=document.documentElement.style;
  r.setProperty("--bg",t.bg);r.setProperty("--bg2",t.bg2);r.setProperty("--ink",t.ink);r.setProperty("--acc",t.acc);r.setProperty("--acc2",t.acc2);r.setProperty("--rose",t.rose);
  r.setProperty("--line",hexRGBA(t.acc,.38));
  r.setProperty("--panel",t.light?"rgba(255,255,255,.55)":"rgba(0,0,0,.22)");
  r.setProperty("--onacc",t.light?"#fff7e8":t.bg);
  r.setProperty("--display",t.display);r.setProperty("--label",t.lab);
  r.setProperty("--pat",App.pattern(t.pattern,t.acc));
  r.colorScheme=t.light?"light":"dark";
  document.body.style.background=t.bg;
};

/* ---------- mandala svg (as data URI for the invitation doors, and inline) ---------- */
App.mandalaSVG=function(stroke){
  const ring=(n,r,len,w,rot)=>{let o="";for(let i=0;i<n;i++){const a=(rot||0)+i*360/n;o+=`<path transform="rotate(${a}) translate(0 ${-r})" d="M0 0 C ${w} ${-len*.3} ${w} ${-len*.7} 0 ${-len} C ${-w} ${-len*.7} ${-w} ${-len*.3} 0 0Z"/>`}return o};
  const dots=(n,r,d)=>{let o="";for(let i=0;i<n;i++){const a=i*2*Math.PI/n;o+=`<circle cx="${(Math.cos(a)*r).toFixed(1)}" cy="${(Math.sin(a)*r).toFixed(1)}" r="${d}"/>`}return o};
  return `<g fill="none" stroke="${stroke}" stroke-width="1"><circle r="196" opacity=".5"/><circle r="188" opacity=".3"/>${ring(24,150,40,9)}${ring(24,150,40,9,7.5)}${ring(16,100,48,14)}${ring(16,100,48,14,11.25)}${ring(12,50,36,11)}<circle r="44"/><circle r="14" fill="${stroke}" fill-opacity=".35"/>${dots(48,170,2)}${dots(24,128,2.4)}</g>`;
};
App.mandalaURI=c=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-200 -200 400 400">${App.mandalaSVG(c)}</svg>`)}")`;

/* decorative bloom (marigold-like) used as depth layers */
App.bloomSVG=function(c1,c2,n){
  n=n||14;let o="";
  for(let r=0;r<3;r++){const k=n-r*3,len=44-r*11,w=16-r*3,col=r%2?c2:c1;
    for(let i=0;i<k;i++){const a=i*360/k+r*9;o+=`<path transform="rotate(${a}) translate(0 -4)" d="M0 0C${w} ${-len*.4} ${w} ${-len*.8} 0 ${-len}C${-w} ${-len*.8} ${-w} ${-len*.4} 0 0Z" fill="${col}" fill-opacity="${.55+.14*r}" stroke="rgba(0,0,0,.25)" stroke-width=".6"/>`}}
  return `<svg class="bloom" viewBox="-50 -50 100 100" aria-hidden="true">${o}<circle r="6" fill="${c2}" stroke="rgba(0,0,0,.3)" stroke-width=".6"/></svg>`;
};

/* ---------- animation quality tiers ---------- */
function hasWebGL(){try{const c=document.createElement("canvas");return !!(window.WebGLRenderingContext&&(c.getContext("webgl")||c.getContext("experimental-webgl")))&&!!window.THREE}catch(e){return false}}
App.hasWebGL=hasWebGL;
App.detectQuality=function(){
  const saved=App.store.get("shaadi-q");
  if(saved&&saved!=="auto"&&["high","medium","low","off"].indexOf(saved)>-1)return saved;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return "off";
  const cq=App.cfg.quality;if(cq&&cq!=="auto")return cq;
  const cores=navigator.hardwareConcurrency||4,mem=navigator.deviceMemory||4,mobile=/Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent);
  if(!hasWebGL())return "low";
  if(mobile)return(cores>=6&&mem>=4)?"medium":"low";
  return cores>=8?"high":"medium";
};

/* ---------- config ---------- */
const MIN={sample:true,timezone:"Asia/Kolkata",tzOffset:"+05:30",shareUrl:"",theme:"classic",quality:"auto",songFile:"",
  features:{music:true,ganesh:true,rangoli:true,petals:true,scene3d:true,story:true,rituals:true,travel:false,gifts:true,baraat:false,bot:false,gallery:true,rsvp:true},
  couple:{bride:"Bride",groom:"Groom",brideParents:"",groomParents:"",brideBio:"",groomBio:"",blessing:"",ganeshText:""},
  countdownISO:"",events:[],story:[],travel:{parking:"",instructions:"",hotels:[]},rituals:[],
  gifts:{enabled:false,note:"",preferences:"",registryLinks:[],upi:{enabled:false,id:"",name:""}},
  baraat:{status:"none",updatedAt:"",note:""},guests:[],faq:[],contact:{name:"the family",phone:""},rsvp:{by:"",whatsapp:""}};
function merge(base,over){
  if(Array.isArray(base))return Array.isArray(over)?over:base;
  if(base&&typeof base==="object"){const o={};Object.keys(base).forEach(k=>{o[k]=merge(base[k],over&&over[k]!==undefined?over[k]:undefined)});
    if(over&&typeof over==="object")Object.keys(over).forEach(k=>{if(!(k in o))o[k]=over[k]});return o}
  return over!==undefined?over:base;
}
App.normalize=c=>{const o=merge(MIN,c||{});o.features.travel=o.features.bot=o.features.baraat=false;return o};
App.loadConfig=async function(){
  const get=u=>fetch(u,{cache:"no-store"}).then(r=>r.ok?r.json():null).catch(()=>null);
  const [c,m]=await Promise.all([get("config.json"),get("media.json")]);
  App.cfg=App.normalize(c);App.media=m||{};
  App.savedCfg=JSON.stringify(App.cfg);
};

/* ---------- personalised guest links: #g-<slug> ---------- */
App.parseGuest=function(){
  const h=(location.hash||"").replace("#","");
  if(h.indexOf("g-")!==0)return null;
  const s=h.slice(2);
  return App.cfg.guests.find(g=>g.slug===s)||null;
};
App.guestLink=g=>(App.cfg.shareUrl||location.href.split("#")[0])+"#g-"+g.slug;
App.visibleEvents=function(){
  const g=App.guest;
  return App.cfg.events.filter(e=>!e.hidden&&(!g||!Array.isArray(g.events)||g.events.indexOf(e.id)>-1));
};
})();
