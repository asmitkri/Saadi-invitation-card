/* bot.js: wedding assistant. Answers only from the details the family entered. No AI service, no invented facts.
   Understands English, Hindi (Devanagari) and Hinglish. When a detail is missing it says so and points to the contact. */
(function(){
"use strict";
const {$,esc}=App;
const ALIAS={roka:["roka","engagement","sagai","सगाई","रोका"],haldi:["haldi","pithi","हल्दी"],mehendi:["mehendi","mehndi","henna","मेहंदी","मेहन्दी"],sangeet:["sangeet","संगीत"],
  wedding:["wedding","shaadi","shadi","vivah","pheras","phere","baraat","शादी","विवाह","फेरे","बारात"],reception:["reception","रिसेप्शन"]};
function lang(t){
  if(/[ऀ-ॿ]/.test(t))return "hi";
  if(/\b(kab|kahan|kaha|kya|hai|hain|kaun|kaise|kitne|baje|samay|jagah|batao|bataiye|nahi|aap|hum|kal|aaj|shaadi|shadi|mehndi|kitna)\b/i.test(t))return "hl";
  return "en";
}
const loc=l=>l==="hi"?"hi-IN":"en-IN";
function evLine(e,l){
  const d=App.fmtDate(e.start,loc(l)),t=App.fmtTime(e.start,loc(l)),v=[e.venue,e.address].filter(Boolean).join(", ");
  if(l==="hi")return `${e.title}: ${d}, ${t}${v?"। स्थान: "+v:""}।`;
  if(l==="hl")return `${e.title} ${d} ko ${t} baje hai${v?". Venue: "+v:""}.`;
  return `${e.title}: ${d}, ${t}${v?" at "+v:""}.`;
}
function fallback(l){
  const c=App.cfg.contact,who=c.name||"the family",ph=c.phone?(" ("+c.phone+")"):"";
  if(l==="hi")return `यह जानकारी अभी उपलब्ध नहीं है। कृपया ${who}${ph} से संपर्क करें।`;
  if(l==="hl")return `Ye jaankari abhi available nahi hai. Kripya ${who}${ph} se sampark karein.`;
  return `I don't have that detail yet. Please contact ${who}${ph}.`;
}
const T={
  hi:{sched:"कार्यक्रम:",venue:"स्थान:",parking:"पार्किंग:",hotel:"नज़दीकी होटल:",dress:"ड्रेस कोड:",which:"आप किस कार्यक्रम के बारे में पूछ रहे हैं?",hello:"नमस्ते! मैं शादी की जानकारी में मदद कर सकता हूँ। कार्यक्रम, स्थान, समय या पार्किंग के बारे में पूछिए।",rsvp:"RSVP के लिए पेज के नीचे फ़ॉर्म भरें।",gift:"उपहार की जानकारी पेज पर 'Shagun and gifts' सेक्शन में है।",trav:"यात्रा की जानकारी:"},
  hl:{sched:"Schedule:",venue:"Venue:",parking:"Parking:",hotel:"Nazdeeki hotels:",dress:"Dress code:",which:"Aap kis event ke baare mein pooch rahe hain?",hello:"Namaste! Main shaadi ki jaankari mein madad kar sakta hoon. Events, venue, time ya parking ke baare mein poochiye.",rsvp:"RSVP ke liye page ke neeche form bharein.",gift:"Gift ki jaankari page par 'Shagun and gifts' section mein hai.",trav:"Travel ki jaankari:"},
  en:{sched:"Schedule:",venue:"Venue:",parking:"Parking:",hotel:"Nearby hotels:",dress:"Dress code:",which:"Which event do you mean?",hello:"Hello! I can help with the schedule, venues, timings and parking. Ask me anything about the wedding.",rsvp:"Please use the RSVP form at the bottom of the page.",gift:"Gift details are in the Shagun and gifts section.",trav:"Travel details:"}
};
function findEvent(q,evs){
  const s=q.toLowerCase();
  for(const e of evs){
    const keys=[e.id,e.title].concat(ALIAS[e.id]||[],ALIAS[e.theme]||[]).filter(Boolean).map(x=>String(x).toLowerCase());
    if(keys.some(k=>s.indexOf(k)>-1))return e;
  }
  return null;
}
function faqMatch(q){
  const words=x=>x.toLowerCase().replace(/[^\p{L}\p{N}\s]/gu," ").split(/\s+/).filter(w=>w.length>2);
  const qw=words(q);if(!qw.length)return null;let best=null,score=0;
  App.cfg.faq.forEach(f=>{const fw=words(f.q);if(!fw.length)return;const hit=fw.filter(w=>qw.indexOf(w)>-1).length,sc=hit/fw.length;if(sc>score){score=sc;best=f}});
  return score>=.6?best:null;
}
App.botAnswer=function(q){
  const l=lang(q),t=T[l],s=q.toLowerCase(),cfg=App.cfg,evs=App.visibleEvents().slice().sort((a,b)=>new Date(a.start)-new Date(b.start));
  const f=faqMatch(q);if(f&&f.a)return f.a;
  if(/^(hi|hello|hey|namaste|namaskar|नमस्ते|नमस्कार)\b/i.test(q.trim()))return t.hello;
  const ev=findEvent(q,evs);
  const ask={
    time:/\b(time|when|start|date|kab|baje|samay|din|tarikh)\b|कब|बजे|समय|तारीख|दिन/i.test(s),
    venue:/\b(venue|where|address|location|kahan|kaha|jagah|place|map|direction|route|navigate)\b|कहाँ|कहां|जगह|स्थान|पता/i.test(s),
    sched:/\b(schedule|program|programme|itinerary|events|all events|karyakram|list)\b|कार्यक्रम|शेड्यूल/i.test(s),
    parking:/\b(park|parking|gaadi|gadi)\b|पार्किंग|गाड़ी/i.test(s),
    hotel:/\b(hotel|stay|room|accommodation|rukna|rehna)\b|होटल|ठहर/i.test(s),
    dress:/\b(dress|wear|outfit|kapde|kapde)\b|ड्रेस|कपड़े|पहन/i.test(s),
    gift:/\b(gift|shagun|registry|upi)\b|उपहार|शगुन/i.test(s),
    rsvp:/\b(rsvp|confirm|attend|aaunga|aaungi)\b|आऊंगा|आऊँगा/i.test(s),
    travel:/\b(travel|reach|airport|station|how to get|pahunch)\b|पहुँच|पहुंच/i.test(s),
    baraat:/\b(baraat|live|status)\b|बारात/i.test(s)&&!ev,
    ritual:/\b(ritual|varmala|jaimala|kanyadaan|pheras|phere|vidaai|rasm)\b|रस्म|वरमाला|कन्यादान/i.test(s)
  };
  if(ask.sched||(ev===null&&/\b(what is|whats|batao|bataiye)\b/.test(s)&&ask.time&&!ask.venue)){
    if(!evs.length)return fallback(l);
    return t.sched+"\n"+evs.map(e=>"• "+evLine(e,l)).join("\n");
  }
  if(ask.parking){const p=cfg.travel.parking;return p?t.parking+" "+p:fallback(l)}
  if(ask.hotel){const h=cfg.travel.hotels;return h.length?t.hotel+"\n"+h.map(x=>"• "+x.name+(x.note?" - "+x.note:"")).join("\n"):fallback(l)}
  if(ask.travel){const i=cfg.travel.instructions;return i?t.trav+" "+i:fallback(l)}
  if(ask.gift){const g=cfg.gifts;return g.enabled?t.gift+(g.preferences?"\n"+g.preferences:""):fallback(l)}
  if(ask.rsvp)return t.rsvp;
  if(ask.baraat){const b=cfg.baraat,st=App.STEPS.find(x=>x[0]===b.status);return st?`${st[1]}${b.note?" - "+b.note:""}`:fallback(l)}
  if(ask.ritual){const r=cfg.rituals.filter(x=>x.enabled).find(x=>s.indexOf(x.title.toLowerCase().split(" ")[0])>-1||s.indexOf((x.id||"").toLowerCase())>-1);return r?`${r.title}: ${r.meaning}${r.note?" ("+r.note+")":""}`:fallback(l)}
  if(ev){
    if(ask.dress)return ev.dress?`${t.dress} ${ev.dress}`:fallback(l);
    if(ask.venue&&!ask.time){const v=[ev.venue,ev.address].filter(Boolean).join(", ");return v?`${ev.title} - ${t.venue} ${v}`:fallback(l)}
    if(ask.time&&!ask.venue){const d=App.fmtDate(ev.start,loc(l)),tm=App.fmtTime(ev.start,loc(l));return ev.start?`${ev.title}: ${d}, ${tm}`:fallback(l)}
    return evLine(ev,l);
  }
  if(ask.venue){
    const vs=[];evs.forEach(e=>{const k=[e.venue,e.address].filter(Boolean).join(", ");if(k&&vs.indexOf(k)<0)vs.push(k)});
    if(!vs.length)return fallback(l);
    if(vs.length===1)return t.venue+" "+vs[0];
    return evs.map(e=>"• "+e.title+": "+[e.venue,e.address].filter(Boolean).join(", ")).join("\n");
  }
  if(ask.time||ask.dress)return t.which+" ("+evs.map(e=>e.title).join(", ")+")";
  return fallback(l);
};

/* ---------- chat UI ---------- */
let started=false;
function add(text,who){const d=document.createElement("div");d.className="msg "+who;d.textContent=text;const log=$("#chatLog");log.appendChild(d);log.scrollTop=log.scrollHeight}
function ask(q){q=String(q||"").trim().slice(0,300);if(!q)return;add(q,"me");setTimeout(()=>add(App.botAnswer(q),"bot"),250)}
App.openChat=function(on){
  const c=$("#chat");c.classList.toggle("on",on);
  if(on){
    if(!started){started=true;add(App.botAnswer("hello"),"bot");
      const chips=[["Schedule","What is the schedule?"],["Venue","Where is the venue?"],["Parking","Where can I park?"],["Dress code","Dress code?"],["हिंदी","शादी कब है?"]];
      $("#chatChips").innerHTML=chips.map(x=>`<button type="button" data-q="${esc(x[1])}">${esc(x[0])}</button>`).join("");}
    $("#chatIn").focus();
  }else $("#chatBtn").focus();
};
$("#chatBtn").addEventListener("click",()=>App.openChat(true));
$("#chatClose").addEventListener("click",()=>App.openChat(false));
$("#chatChips").addEventListener("click",e=>{const b=e.target.closest("button");if(b)ask(b.dataset.q)});
$("#chatForm").addEventListener("submit",e=>{e.preventDefault();const i=$("#chatIn");ask(i.value);i.value=""});
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&$("#chat").classList.contains("on"))App.openChat(false)});
})();
