/* admin.js: owner-only Manage panel and photo editing. Shown only to people who can edit this page. Changes are saved by publishing config.json / media.json. */
(function(){
"use strict";
const {$,$$,esc}=App;
const api={assets:null,artifact:null,downloads:null};
let draft=null,tab="couple",msgText="";
const TABS=[["couple","Couple"],["look","Look"],["events","Events"],["story","Story"],["rituals","Rituals"],["gifts","Gifts"],["guests","Guests"],["photos","Photos"],["save","Save"]];
const NEW={
  events:()=>({id:"",title:"New event",start:"2027-02-13T10:00:00"+(draft.tzOffset||"+05:30"),venue:"",address:"",mapsUrl:"",desc:"",theme:"",dress:"",hidden:false}),
  story:()=>({yr:"",title:"",text:""}),
  "travel.hotels":()=>({name:"",note:"",mapsUrl:""}),
  rituals:()=>({id:"r"+Date.now().toString(36),title:"",meaning:"",note:"",enabled:true}),
  "gifts.registryLinks":()=>({label:"",url:""}),
  guests:()=>({slug:"",name:"",message:"",events:null}),
  faq:()=>({q:"",a:""})
};
const getp=(o,p)=>p.split(".").reduce((a,k)=>a==null?a:a[k],o);
const setp=(o,p,v)=>{const ks=p.split(".");let a=o;for(let i=0;i<ks.length-1;i++)a=a[ks[i]];a[ks[ks.length-1]]=v};
const clone=o=>JSON.parse(JSON.stringify(o));
const idOf=p=>"f_"+p.replace(/\./g,"_");

/* ---------- field builders ---------- */
function F(path,label,o){
  o=o||{};const v=getp(draft,path),id=idOf(path);
  if(o.type==="check")return `<label class="chk" for="${id}"><input type="checkbox" id="${id}" data-path="${path}" data-t="check" ${v?"checked":""}>${esc(label)}</label>`;
  if(o.type==="select")return `<label for="${id}">${esc(label)}<select id="${id}" data-path="${path}" data-t="text">${o.options.map(x=>`<option value="${esc(x[0])}" ${v===x[0]?"selected":""}>${esc(x[1])}</option>`).join("")}</select></label>`;
  if(o.type==="area")return `<label for="${id}">${esc(label)}<textarea id="${id}" data-path="${path}" data-t="text" maxlength="${o.max||1200}">${esc(v)}</textarea></label>`;
  if(o.type==="dt")return `<label for="${id}">${esc(label)}<input type="datetime-local" id="${id}" data-path="${path}" data-t="dt" value="${esc(String(v||"").slice(0,16))}"></label>`;
  return `<label for="${id}">${esc(label)}<input id="${id}" type="${o.type||"text"}" data-path="${path}" data-t="text" maxlength="${o.max||300}" value="${esc(v)}" ${o.ph?`placeholder="${esc(o.ph)}"`:""}></label>`;
}
function L(path,title,fn,addLabel){
  const arr=getp(draft,path)||[];
  return `<h3>${esc(title)}</h3>`+arr.map((it,i)=>`<div class="item"><div class="grid">${fn(path+"."+i,it,i)}</div><div class="row">
    ${i>0?`<button class="abtn" data-act="up" data-path="${path}" data-i="${i}" type="button">Move up</button>`:""}
    <button class="abtn dng" data-act="del" data-path="${path}" data-i="${i}" type="button">Remove</button></div></div>`).join("")
    +`<button class="abtn pri" data-act="add" data-path="${path}" type="button">${esc(addLabel||"Add")}</button>`;
}
const note=t=>`<div class="note">${t}</div>`;

/* ---------- tabs ---------- */
const TAB={
  couple(){return `<h3>Couple</h3><div class="grid">${F("couple.bride","Bride's name")}${F("couple.groom","Groom's name")}${F("couple.brideParents","Bride's parents line")}${F("couple.groomParents","Groom's parents line")}${F("couple.brideBio","Bride short bio",{type:"area",max:300})}${F("couple.groomBio","Groom short bio",{type:"area",max:300})}</div>
   <div class="grid">${F("couple.blessing","Invitation blessing",{type:"area",max:300})}</div>
   <h3>Contact and RSVP</h3><div class="grid">${F("contact.name","Contact person (shown by the assistant)")}${F("contact.phone","Contact phone",{ph:"+91 98xxxxxx"})}${F("rsvp.whatsapp","WhatsApp number for RSVP",{ph:"919800000000"})}${F("rsvp.by","RSVP line")}</div>${note("RSVP opens WhatsApp with a ready message. Without a number, replies cannot be sent.")}`},
  look(){
    const themes=Object.keys(App.THEMES).map(k=>[k,App.THEMES[k].label]);
    return `<h3>Regional theme</h3><div class="grid">${F("theme","Theme",{type:"select",options:themes})}${F("quality","Animation quality for guests",{type:"select",options:[["auto","Auto (best for each phone)"],["high","Full"],["medium","Balanced"],["low","Light"],["off","No motion"]]})}</div>
    <div class="row"><button class="abtn" data-act="preview" type="button">Preview on this device</button></div>
    ${note("Themes change colours, patterns, fonts and heart colours only. Each event card also has its own look (Events tab).")}
    <h3>Countdown and links</h3><div class="grid">${F("countdownISO","Countdown date and time",{type:"dt"})}${F("tzOffset","Time zone offset",{ph:"+05:30"})}${F("shareUrl","Public link of this invitation (used for guest links)",{type:"url"})}</div>
    <h3>Features</h3><div class="grid">${[["music","Music"],["ganesh","Ganesh Vandana text"],["rangoli","Animated rangoli on welcome screen"],["petals","Floating hearts and sparkles"],["scene3d","3D scenes (petals and mandap)"],["story","Love story"],["rituals","Rituals guide"],["gifts","Gifts section"],["gallery","Gallery"],["rsvp","RSVP"]].map(x=>F("features."+x[0],x[1],{type:"check"})).join("")}</div>
    <h3>Music</h3><div class="grid">${F("songFile","Your own song file (optional)",{ph:"song.mp3"})}${F("couple.ganeshText","Ganesh Vandana text",{type:"area",max:300})}</div>
    ${note("Leave the song empty to use the built-in instrumental. To use your own track, send the audio file to Claude and it will be added. Religious text is optional and can be switched off above.")}
    <h3>Other</h3>${F("sample","Show the \"sample details\" notice",{type:"check"})}`},
  events(){return L("events","Events (sorted by date on the page)",(p,it)=>`${F(p+".title","Title")}${F(p+".start","Date and time",{type:"dt"})}${F(p+".venue","Venue name")}${F(p+".address","Address")}${F(p+".mapsUrl","Google Maps link (optional)",{type:"url"})}${F(p+".dress","Dress code")}${F(p+".theme","Event look",{type:"select",options:[["","Match the main theme"]].concat(Object.keys(App.EVT).map(k=>[k,k[0].toUpperCase()+k.slice(1)]))})}${F(p+".desc","Description",{type:"area",max:400})}${F(p+".hidden","Hide this event",{type:"check"})}<p class="small">Photo key: ev-${esc(it.id||"(saved on add)")}</p>`,"Add event")},
  story(){return L("story","Love story milestones",p=>`${F(p+".yr","Year or date")}${F(p+".title","Title")}${F(p+".text","Story",{type:"area",max:400})}`,"Add milestone")},
  travel(){return `<h3>Travel</h3><div class="grid">${F("travel.parking","Parking information",{type:"area"})}${F("travel.instructions","Travel instructions",{type:"area"})}</div>`+L("travel.hotels","Nearby hotels",p=>`${F(p+".name","Hotel name")}${F(p+".note","Note (distance, price range)")}${F(p+".mapsUrl","Maps link (optional)",{type:"url"})}`,"Add hotel")+note("Venues and directions come from your events. Each venue has a photo frame you can fill in the Photos tab.")},
  rituals(){return L("rituals","Rituals (only enabled ones are shown)",p=>`${F(p+".title","Title")}${F(p+".meaning","What it means, in simple words",{type:"area"})}${F(p+".note","Note about variations (optional)")}${F(p+".enabled","Show this ritual",{type:"check"})}`,"Add ritual")+note("Traditions differ between families. Edit or switch off anything your families do not follow.")},
  gifts(){return `<h3>Gift information</h3><div class="grid">${F("gifts.enabled","Show the gifts section",{type:"check"})}${F("gifts.note","Short message",{type:"area",max:300})}${F("gifts.preferences","Gift preferences or instructions",{type:"area",max:300})}</div>`
    +L("gifts.registryLinks","Registry links (https only)",p=>`${F(p+".label","Label")}${F(p+".url","Link",{type:"url"})}`,"Add link")
    +`<h3>UPI (optional)</h3>${note("Only turn this on if the family agrees to share a UPI ID. The ID is visible to everyone who opens the invitation. Never enter bank account numbers, cards or passwords.")}<div class="grid">${F("gifts.upi.enabled","Show UPI details",{type:"check"})}${F("gifts.upi.id","UPI ID")}${F("gifts.upi.name","Name shown")}</div>`},
  guests(){
    const g=draft.guests,evs=draft.events;
    return `<h3>Personal invitations</h3>${note("Each guest or family gets their own link. The page shows their name and welcome message. Event choices only change what is shown; they do not hide data from someone who inspects the page.")}`
    +g.map((x,i)=>{const link=(draft.shareUrl||location.href.split("#")[0])+"#g-"+(x.slug||"");const all=!Array.isArray(x.events);
      return `<div class="item"><div class="grid">${F("guests."+i+".name","Guest or family name")}${F("guests."+i+".slug","Link name (letters, numbers, hyphens)")}${F("guests."+i+".message","Welcome message",{type:"area",max:300})}</div>
      <div><span class="small">Events this guest sees</span><div class="grid">${evs.map(e=>`<label class="chk"><input type="checkbox" data-act="gev" data-i="${i}" data-e="${esc(e.id)}" ${all||x.events.indexOf(e.id)>-1?"checked":""}>${esc(e.title)}</label>`).join("")}</div></div>
      <input readonly value="${esc(link)}" aria-label="Invitation link" onfocus="this.select()">
      <div class="row"><button class="abtn" data-act="copylink" data-i="${i}" type="button">Copy link</button><a class="abtn" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent("Dear "+x.name+", you are warmly invited to "+draft.couple.bride+" & "+draft.couple.groom+"'s wedding. Your personal invitation: "+link)}">Share on WhatsApp</a>
      <button class="abtn" data-act="qr" data-i="${i}" type="button">Show QR</button><button class="abtn" data-act="qrsave" data-i="${i}" type="button">Save QR</button><button class="abtn dng" data-act="del" data-path="guests" data-i="${i}" type="button">Remove</button></div>
      <div class="qrbox" id="qr${i}" hidden></div></div>`}).join("")
    +`<button class="abtn pri" data-act="add" data-path="guests" type="button">Add guest</button>
    <h3>General invitation QR</h3><div class="row"><button class="abtn" data-act="qrmain" type="button">Show QR</button></div><div class="qrbox" id="qrmain" hidden></div>`},
  live(){
    const b=draft.baraat;
    return `<h3>Baraat live status</h3>${note("Tapping a status publishes it. People who already have the page open get the update when it refreshes, usually within a minute.")}
    <div class="row">${App.STEPS.map(s=>`<button class="abtn ${b.status===s[0]?"pri":""}" data-act="status" data-s="${s[0]}" type="button">${esc(s[1])}</button>`).join("")}<button class="abtn" data-act="status" data-s="none" type="button">Clear</button></div>
    <div class="grid" style="margin-top:12px">${F("baraat.note","Short note shown with the status (optional)")}</div><p class="small">Current: ${esc((App.STEPS.find(s=>s[0]===b.status)||[0,"No live update"])[1])}${b.updatedAt?" · "+esc(App.fmtTime(b.updatedAt)):""}</p>`},
  bot(){return `<h3>Assistant knowledge</h3>${note("The assistant answers only from your events, travel notes, rituals and the questions below. If something is missing it says so and points to your contact. It does not use an AI service.")}`
    +L("faq","Extra questions and answers",p=>`${F(p+".q","Question")}${F(p+".a","Answer",{type:"area",max:400})}`,"Add question")
    +`<h3>Try it</h3><div class="grid"><label for="botTest">Ask a test question<input id="botTest" maxlength="200" placeholder="Haldi kab hai?"></label></div><div class="row"><button class="abtn" data-act="bottest" type="button">Ask</button></div><div class="note" id="botOut" hidden></div>`},
  photos(){
    const keys=Object.keys(App.media);
    return `<h3>Photos</h3>${note("Tap Start editing, then use the button on any photo frame (couple, bride, groom, events, story, venues, families, gallery). Photos are shrunk on your device before upload.")}
    <div class="row"><button class="abtn pri" data-act="photoedit" type="button">Start editing photos</button></div>
    <p class="small">${api.assets?"Uploads are available.":"Uploads are not available in this view. Send photos to Claude to place them."}</p>
    <h3>Photos in use</h3>${keys.length?keys.map(k=>`<div class="row"><span class="small">${esc(k)}</span><button class="abtn dng" data-act="rmphoto" data-k="${esc(k)}" type="button">Remove</button></div>`).join(""):'<p class="small">None yet.</p>'}`},
  save(){
    const dirty=JSON.stringify(App.normalize(draft))!==App.savedCfg;
    return `<h3>Publish</h3><p class="small">${dirty?"You have unsaved changes.":"Everything shown is saved."}</p>
    <div class="row"><button class="abtn pri" data-act="publish" type="button">Publish changes</button><button class="abtn" data-act="discard" type="button">Discard changes</button><button class="abtn" data-act="copyjson" type="button">Copy settings JSON</button></div>
    ${note("Publishing makes your edits live for everyone who opens the invitation. If saving is not available in this view, copy the settings JSON and send it to Claude to publish.")}
    <h3>Import settings</h3><label for="impJson">Paste settings JSON<textarea id="impJson" style="min-height:120px" maxlength="60000"></textarea></label><div class="row"><button class="abtn" data-act="import" type="button">Load into editor</button></div>
    <h3>Not included</h3><p class="small">Guest guestbook, guest photo uploads, hand tracking and visitor analytics need a server or device permissions that this page cannot have. The assistant uses your entered details, not an AI service.</p>`}
};

/* ---------- panel ---------- */
function shell(){
  const el=$("#admin");
  el.innerHTML=`<div class="top"><b>Manage wedding</b><div class="row"><span class="small" id="adminMsg" role="status"></span><button class="abtn" data-act="close" type="button">Close</button></div></div>
  <div class="tabs" role="tablist">${TABS.map(t=>`<button role="tab" type="button" data-tab="${t[0]}" aria-selected="${t[0]===tab}">${t[1]}</button>`).join("")}</div><div class="body" id="adminBody"></div>`;
  paintTab();msg(msgText);
}
function paintTab(){
  const b=$("#adminBody");if(!b)return;const y=b.scrollTop;b.innerHTML=TAB[tab]();b.scrollTop=y;
  $$("#admin .tabs button").forEach(x=>x.setAttribute("aria-selected",x.dataset.tab===tab));
}
function msg(t){msgText=t||"";const m=$("#adminMsg");if(m)m.textContent=msgText}
function open(){draft=clone(App.cfg);tab="couple";document.body.classList.add("admin-open");$("#admin").classList.add("on");shell();}
function close(){$("#admin").classList.remove("on");document.body.classList.remove("admin-open");updateBtn()}
function updateBtn(){
  const b=$("#manageBtn");if(!b)return;
  if(document.body.classList.contains("editing"))b.textContent="Done editing";
  else b.textContent=(draft&&JSON.stringify(App.normalize(draft))!==App.savedCfg)?"Manage •":"Manage";
}

/* ---------- validation + save ---------- */
function validate(){
  const seen={};
  for(const g of draft.guests){
    g.slug=App.slug(g.slug||g.name);
    if(!g.name)return "Every guest needs a name.";
    if(!g.slug)return "Every guest needs a link name.";
    if(seen[g.slug])return "Two guests share the link name \""+g.slug+"\".";seen[g.slug]=1;
  }
  const ids={};
  for(const e of draft.events){
    if(!e.id)e.id=App.slug(e.title)||"event";
    let base=e.id,n=2;while(ids[e.id]){e.id=base+"-"+n++}ids[e.id]=1;
    if(isNaN(new Date(e.start)))return "Check the date of \""+e.title+"\".";
  }
  if(draft.countdownISO&&isNaN(new Date(draft.countdownISO)))return "Check the countdown date.";
  for(const l of draft.gifts.registryLinks)if(l.url&&!/^https:\/\//.test(l.url))return "Registry links must start with https://";
  return "";
}
function applyLocal(cfgObj){
  App.cfg=App.normalize(cfgObj);App.guest=App.parseGuest();App.applyTheme(App.cfg.theme);App.q=App.detectQuality();App.render();App.fx.init();
}
async function publish(){
  const err=validate();if(err){msg(err);return false}
  const json=JSON.stringify(App.normalize(draft),null,1);
  if(!api.artifact){msg("Saving is not available in this view. Use Copy settings JSON.");return false}
  msg("Publishing...");
  try{await api.artifact.publish({"config.json":json});}
  catch(e){const c=e&&e.code;msg(c==="conflict"?"Someone published a newer version. Reopen Manage and try again.":c==="not_writer"||c==="not_granted"?"You do not have permission to publish.":c==="capability_disabled"?"Saving is not available for this shared link. Use Copy settings JSON.":"Could not publish ("+(c||"error")+").");return false}
  App.savedCfg=json;applyLocal(JSON.parse(json));draft=clone(App.cfg);msg("Published. Everyone sees the update.");App.toast("Published");updateBtn();paintTab();return true;
}

/* ---------- QR ---------- */
function qrCanvas(text){
  if(!window.qrcode)return null;
  const q=qrcode(0,"M");q.addData(text);q.make();const n=q.getModuleCount(),cell=6,m=4,S=(n+m*2)*cell,c=document.createElement("canvas");c.width=c.height=S;
  const x=c.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,S,S);x.fillStyle="#000";
  for(let r=0;r<n;r++)for(let k=0;k<n;k++)if(q.isDark(r,k))x.fillRect((k+m)*cell,(r+m)*cell,cell,cell);
  return c;
}
function showQR(box,text){const c=qrCanvas(text);if(!c){App.toast("QR library not loaded");return}box.innerHTML="";box.appendChild(c);c.style.width="200px";box.hidden=false}
async function saveQR(text,name){
  const c=qrCanvas(text);if(!c)return;
  if(!api.downloads){App.toast("Saving files is not available here. Use Show QR and take a screenshot.");return}
  c.toBlob(async b=>{try{await api.downloads.save({filename:name+".png",data:b})}catch(e){if(e&&e.code!=="declined")App.toast("Could not save ("+(e&&e.code||"error")+")")}},"image/png");
}

/* ---------- events ---------- */
document.addEventListener("input",e=>{
  const t=e.target;if(!t.dataset||!t.dataset.path||!draft)return;
  let v=t.value;
  if(t.dataset.t==="check")v=t.checked;
  else if(t.dataset.t==="dt")v=v?v+":00"+(draft.tzOffset||"+05:30"):"";
  const m=/^guests\.(\d+)\.name$/.exec(t.dataset.path);
  if(m){const g=draft.guests[m[1]],old=g.slug,auto=!old||old===App.slug(g.name);
    setp(draft,t.dataset.path,v);
    if(auto){let s=App.slug(v),b=s,n=2;while(draft.guests.some((x,i)=>i!=m[1]&&x.slug===s))s=b+"-"+n++;g.slug=s;const si=$("#"+idOf("guests."+m[1]+".slug"));if(si)si.value=s}
  }else setp(draft,t.dataset.path,v);
  updateBtn();
});
document.addEventListener("change",e=>{
  const t=e.target;if(t.dataset&&t.dataset.act==="gev"&&draft){
    const g=draft.guests[t.dataset.i],all=draft.events.map(x=>x.id),cur=Array.isArray(g.events)?g.events.slice():all.slice();
    const i=cur.indexOf(t.dataset.e);if(t.checked&&i<0)cur.push(t.dataset.e);if(!t.checked&&i>-1)cur.splice(i,1);
    g.events=cur.length===all.length?null:cur;updateBtn();
  }
});
document.addEventListener("click",async e=>{
  const b=e.target.closest&&e.target.closest("#admin [data-act],#admin [data-tab]");if(!b)return;
  if(b.dataset.tab){tab=b.dataset.tab;paintTab();return}
  const a=b.dataset.act,i=+b.dataset.i,p=b.dataset.path;
  if(a==="close")return close();
  if(a==="add"){const arr=getp(draft,p);arr.push(NEW[p]());if(p==="events"){const ev=arr[arr.length-1];ev.id=App.slug(ev.title)+"-"+Date.now().toString(36).slice(-3)}paintTab();updateBtn();return}
  if(a==="del"){getp(draft,p).splice(i,1);paintTab();updateBtn();return}
  if(a==="up"){const arr=getp(draft,p);arr.splice(i-1,0,arr.splice(i,1)[0]);paintTab();updateBtn();return}
  if(a==="preview"){const err=validate();if(err){msg(err);return}applyLocal(draft);msg("Previewing. Not saved yet.");return}
  if(a==="publish")return publish();
  if(a==="discard"){draft=clone(JSON.parse(App.savedCfg));applyLocal(draft);paintTab();msg("Changes discarded.");updateBtn();return}
  if(a==="copyjson"){const j=JSON.stringify(App.normalize(draft),null,1);try{await navigator.clipboard.writeText(j);msg("Copied.")}catch(err){const ta=document.createElement("textarea");ta.value=j;ta.style.cssText="width:100%;min-height:200px";b.parentElement.after(ta);ta.select();msg("Select and copy the text below.")}return}
  if(a==="import"){try{const j=JSON.parse($("#impJson").value);draft=clone(App.normalize(j));paintTab();msg("Loaded. Review and publish.");updateBtn()}catch(err){msg("That is not valid JSON.")}return}
  if(a==="copylink"){const g=draft.guests[i],l=(draft.shareUrl||location.href.split("#")[0])+"#g-"+App.slug(g.slug||g.name);try{await navigator.clipboard.writeText(l);msg("Link copied.")}catch(err){msg("Select the link and copy it.")}return}
  if(a==="qr"){const g=draft.guests[i];showQR($("#qr"+i),(draft.shareUrl||location.href.split("#")[0])+"#g-"+App.slug(g.slug||g.name));return}
  if(a==="qrsave"){const g=draft.guests[i];return saveQR((draft.shareUrl||location.href.split("#")[0])+"#g-"+App.slug(g.slug||g.name),"invite-"+App.slug(g.slug||g.name))}
  if(a==="qrmain"){showQR($("#qrmain"),draft.shareUrl||location.href.split("#")[0]);return}
  if(a==="status"){
    draft.baraat.status=b.dataset.s;draft.baraat.updatedAt=b.dataset.s==="none"?"":new Date().toISOString();
    if(b.dataset.s==="none")draft.baraat.note="";
    const ok=await publish();if(ok)paintTab();return;
  }
  if(a==="bottest"){const keep=App.cfg;App.cfg=App.normalize(draft);const o=$("#botOut");try{o.textContent=App.botAnswer($("#botTest").value||"hello")}finally{App.cfg=keep}o.hidden=false;return}
  if(a==="photoedit"){close();document.body.classList.add("editing");updateBtn();App.toast("Tap the button on any photo frame. Tap Done editing when finished.");return}
  if(a==="rmphoto"){delete App.media[b.dataset.k];await saveMedia();paintTab();$$("[data-slot]").forEach(el=>{if(el.dataset.slot===b.dataset.k)App.paintSlot(el,null)});return}
});

/* ---------- photo upload ---------- */
function shrink(file){
  return new Promise((res,rej)=>{
    const u=URL.createObjectURL(file),img=new Image();
    img.onload=()=>{const k=Math.min(1,1400/Math.max(img.width,img.height)),c=document.createElement("canvas");c.width=Math.round(img.width*k);c.height=Math.round(img.height*k);
      c.getContext("2d").drawImage(img,0,0,c.width,c.height);c.toBlob(b=>{URL.revokeObjectURL(u);b?res(b):rej(new Error("encode"))},"image/jpeg",.84)};
    img.onerror=()=>rej(new Error("read"));img.src=u;
  });
}
async function saveMedia(){
  if(!api.artifact){App.toast("Could not save the photo list here. Send the photos to Claude to place them.");return false}
  try{await api.artifact.publish({"media.json":JSON.stringify(App.media)});return true}
  catch(e){App.toast("Photo added here, but saving failed ("+(e&&e.code||"error")+"). Send it to Claude to place it.");return false}
}
App.pickPhoto=function(el){
  const inp=document.createElement("input");inp.type="file";inp.accept="image/jpeg,image/png,image/webp";
  inp.onchange=async()=>{
    const f=inp.files&&inp.files[0];if(!f)return;
    if(f.size>25*1024*1024){App.toast("That file is too large. Choose a photo under 25 MB.");return}
    try{
      const blob=await shrink(f);App.paintSlot(el,URL.createObjectURL(blob));
      if(!api.assets){App.toast("Preview only. Send this photo to Claude to place it on the invitation.");return}
      const r=await api.assets.upload(blob,{type:"image/jpeg"});
      App.media[el.dataset.slot]=r.id;App.paintSlot(el,r.url);
      if(await saveMedia())App.toast("Photo saved. Everyone who opens the invitation will see it.");
    }catch(e){App.toast("That photo could not be added ("+(e&&e.code||"error")+").")}
  };
  inp.click();
};

/* ---------- capability setup ---------- */
App.initAdmin=async function(){
  const use=n=>Promise.resolve(window.claude&&window.claude.use?window.claude.use(n):null).catch(()=>null);
  const [user,assets,artifact,downloads]=await Promise.all([use("user"),use("assets"),use("artifact"),use("downloads")]);
  api.assets=assets;api.artifact=artifact;api.downloads=downloads;
  let can=false;try{can=user?await user.canEdit():false}catch(e){}
  App.canEdit=!!can;
  const b=$("#manageBtn");b.classList.toggle("show",App.canEdit&&App.opened);
  b.addEventListener("click",()=>{
    if(document.body.classList.contains("editing")){document.body.classList.remove("editing");updateBtn();return}
    open();
  });
  location.hash==="#manage"&&App.canEdit&&open();
};
App.updateManageBtn=updateBtn;
})();
