/* music.js: original Indian-style instrumental (Raag Yaman: tanpura, sitar line, tabla) or your own song file. Starts only from a tap. */
(function(){
"use strict";
const {$}=App;
let ctx,master,dry,verb,noiseBuf,timer,on=false,el=null,fadeT=0;
let tanT=0,melT=0,mi=0,tabT=0,tabStep=0,t0=0;
const SA=146.83,R=[1,9/8,5/4,45/32,3/2,27/16,15/8],BEAT=60/72;
const F=d=>SA*R[((d%7)+7)%7]*Math.pow(2,Math.floor(d/7));
const SEQ=[[-1,1],[0,1],[2,1.5],[3,.5],[4,2],[null,1],[4,1],[3,.5],[2,.5],[3,1],[2,1],[1,1],[0,2],[null,1],
  [2,.5],[3,.5],[4,.5],[5,.5],[6,1],[7,1],[6,.5],[5,.5],[4,2],[null,1],[7,1],[6,.5],[5,.5],[4,1],[3,1],[2,1],[4,.5],[2,.5],[1,1],[-1,1],[0,3],[null,2]];
function build(){
  ctx=new (window.AudioContext||window.webkitAudioContext)();
  master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
  dry=ctx.createGain();dry.gain.value=.85;dry.connect(master);
  const len=Math.floor(ctx.sampleRate*2.8),buf=ctx.createBuffer(2,len,ctx.sampleRate);
  for(let c=0;c<2;c++){const d=buf.getChannelData(c);for(let i=0;i<len;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/len,2.4)}
  verb=ctx.createConvolver();verb.buffer=buf;const vg=ctx.createGain();vg.gain.value=.42;verb.connect(vg);vg.connect(master);
  const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),nd=nb.getChannelData(0);for(let i=0;i<nd.length;i++)nd[i]=Math.random()*2-1;noiseBuf=nb;
}
function out(n,wet){n.connect(dry);if(wet){const g=ctx.createGain();g.gain.value=wet;n.connect(g);g.connect(verb)}}
function pluck(f,t,dur,vol,bright,bend){
  const g=ctx.createGain(),lp=ctx.createBiquadFilter();lp.type="lowpass";lp.Q.value=bright>1?4:1.2;
  lp.frequency.setValueAtTime(bright*f*6,t);lp.frequency.exponentialRampToValueAtTime(Math.max(300,f*1.5),t+dur*.8);
  g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(vol,t+.006);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
  [["sawtooth",0],["triangle",5]].forEach(([ty,det])=>{const o=ctx.createOscillator();o.type=ty;o.detune.value=det;
    if(bend){o.frequency.setValueAtTime(f*.955,t);o.frequency.exponentialRampToValueAtTime(f,t+.07)}else o.frequency.setValueAtTime(f,t);
    o.connect(lp);o.start(t);o.stop(t+dur+.05)});
  lp.connect(g);out(g,.6);
}
function tone(f0,f1,t,dur,vol){const o=ctx.createOscillator(),g=ctx.createGain();o.type="sine";o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+dur);o.connect(g);out(g,.25);o.start(t);o.stop(t+dur+.02)}
function tick(t,vol){const s=ctx.createBufferSource(),hp=ctx.createBiquadFilter(),g=ctx.createGain();s.buffer=noiseBuf;hp.type="highpass";hp.frequency.value=2500;
  g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.0001,t+.06);s.connect(hp);hp.connect(g);out(g,.15);s.start(t,Math.random()*.5,.08)}
const bayan=(t,v)=>tone(120,68,t,.38,v),dayan=(t,v)=>{tone(430,380,t,.16,v*.8);tick(t,v*.35)};
const TAB=[t=>{bayan(t,.7);dayan(t,.5)},t=>bayan(t,.45),t=>dayan(t,.45),t=>dayan(t,.25),t=>dayan(t,.45),t=>tick(t,.3),t=>{bayan(t,.35);dayan(t,.4)},t=>dayan(t,.35)];
function sched(){
  const now=ctx.currentTime,ahead=now+.7;
  while(tanT<ahead){[F(4),F(7),F(7),F(0)/2].forEach((f,i)=>pluck(f,tanT+i*.34,3.2,.16,.5,false));tanT+=1.9}
  if(melT<now)melT=now+.05;
  while(now>t0+7&&melT<ahead){const [d,b]=SEQ[mi];if(d!==null){pluck(F(d),melT,Math.max(.9,b*BEAT*1.6),.3,1.6,true);if(b>=1.5)pluck(F(d)*2.003,melT+.01,b*BEAT,.04,1,false)}melT+=b*BEAT;mi=(mi+1)%SEQ.length}
  if(tabT<now)tabT=now+.05;
  while(now>t0+14&&tabT<ahead){TAB[tabStep%8](tabT);tabT+=BEAT/2;tabStep++}
}
function fade(v,s){if(!master)return;const n=ctx.currentTime;master.gain.cancelScheduledValues(n);master.gain.setValueAtTime(master.gain.value,n);master.gain.linearRampToValueAtTime(v,n+s)}
function ui(){const b=$("#musicBtn");if(!b)return;b.classList.toggle("playing",on);$("#musicTxt").textContent=on?"Music on":"Music off"}
async function start(){
  if(on||!App.cfg.features.music)return;on=true;ui();
  if(App.cfg.songFile){
    if(!el){el=new Audio(App.cfg.songFile);el.loop=true;el.preload="auto"}
    el.volume=0;try{await el.play()}catch(e){on=false;ui();return}
    let v=0;clearInterval(fadeT);fadeT=setInterval(()=>{v=Math.min(.85,v+.05);el.volume=v;if(v>=.85)clearInterval(fadeT)},120);return;
  }
  if(!window.AudioContext&&!window.webkitAudioContext){on=false;ui();return}
  if(!ctx){build();t0=ctx.currentTime;tanT=t0+.1;melT=t0;tabT=t0}
  try{await ctx.resume()}catch(e){}
  if(!timer)timer=setInterval(sched,120);
  fade(.8,3);
}
function stop(){on=false;ui();if(el){clearInterval(fadeT);el.pause();return}fade(0,.6);setTimeout(()=>{if(!on&&ctx)ctx.suspend()},700)}
document.addEventListener("visibilitychange",()=>{if(!on)return;if(document.hidden){el?el.pause():ctx&&ctx.suspend()}else{el?el.play().catch(()=>{}):ctx&&ctx.resume()}});
App.music={start,stop,toggle:()=>on?stop():start(),get on(){return on}};
})();
