/* main.js: boot, gate, floating controls, lightbox, hash routing, live-update state hand-over */
(function(){
"use strict";
const {$,$$}=App;
function wire(){
  $("#openBtn").addEventListener("click",()=>{
    App.opened=true;
    if(App.cfg.features.music)App.music.start();           /* inside the tap, so the browser allows sound */
    $("#gate").classList.add("open");document.body.classList.remove("locked");
    if(App.cfg.features.music)$("#musicBtn").classList.add("show");
    if(App.cfg.features.bot)$("#chatBtn").classList.add("show");
    if(App.canEdit)$("#manageBtn").classList.add("show");
    $("#playBtn").classList.toggle("show",App.fx.petalMode()==="three");
    setTimeout(()=>{$("#gate").hidden=true;if(window.ScrollTrigger)ScrollTrigger.refresh()},1600);
    App.fx.burst(innerWidth/2,innerHeight*.55,1.6);
    App.fx.trail.spawn(innerWidth/2,innerHeight*.6,26,3,1.2);App.fx.heartsOnOpen();
    $("#heartBtn").classList.toggle("show",App.fx.petalMode()!=="none");
  });
  $("#heartBtn").addEventListener("click",()=>{App.fx.love();App.toast("With all our love")});
  $("#musicBtn").addEventListener("click",()=>App.music.toggle());
  $("#playBtn").addEventListener("click",()=>App.fx.play(!document.body.classList.contains("play")));
  $("#playExit").addEventListener("click",()=>App.fx.play(false));
  $("#lb").addEventListener("click",()=>$("#lb").classList.remove("on"));
  $("#baraatChip").addEventListener("click",()=>{const t=$("#live");if(t)t.scrollIntoView({behavior:"smooth"})});
  addEventListener("keydown",e=>{if(e.key==="Escape")$("#lb").classList.remove("on")});
  addEventListener("hashchange",()=>{
    if(!/^#g-/.test(location.hash))return;
    const g=App.parseGuest();if(g!==App.guest){App.guest=g;App.render();App.fx.init()}
  });
  setInterval(()=>App.tickCount&&App.tickCount(),1000);
}
function skipGate(){
  /* page was refreshed in place after a publish: keep the viewer where they were */
  App.opened=true;$("#gate").hidden=true;document.body.classList.remove("locked");
  if(App.cfg.features.music)$("#musicBtn").classList.add("show");
  if(App.cfg.features.bot)$("#chatBtn").classList.add("show");
}
async function start(data){
  data=data||{};
  await App.loadConfig();
  App.q=App.detectQuality();App.guest=App.parseGuest();App.applyTheme(App.cfg.theme);
  App.render();
  if(data.opened)skipGate();else document.body.classList.add("locked");
  App.fx.init();
  wire();
  await App.initAdmin();
  if(data.opened){if(App.canEdit)$("#manageBtn").classList.add("show");$("#playBtn").classList.toggle("show",App.fx.petalMode()==="three");$("#heartBtn").classList.toggle("show",App.fx.petalMode()!=="none");setTimeout(()=>scrollTo(0,data.y||0),60)}
  try{window.claude&&window.claude.hot&&window.claude.hot.snapshot&&window.claude.hot.snapshot(()=>({opened:App.opened,y:scrollY}))}catch(e){}
}
const hot=window.claude&&window.claude.hot;
const go=d=>start(d).catch(err=>{console.error(err);document.body.classList.remove("locked");$("#gate").hidden=true});
if(hot&&hot.ready)hot.ready(go);else go((hot&&hot.data)||{});
})();
