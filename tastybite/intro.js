(()=>{"use strict";
const d=document.documentElement,button=document.querySelector('#enter'),frame=document.querySelector('#site'),status=document.querySelector('#status'),music=document.querySelector('#background-music');
let musicToggle;
let playing=false,serial=0;
let audio,master,musicSource,musicGain,rocketClip;
const rocketBytes=fetch("./assets/audio/rocket-air-sfx.mp3").then(r=>r.ok?r.arrayBuffer():null).catch(()=>null);
function enableAudio(){
 try{audio ||= new (window.AudioContext||window.webkitAudioContext)(); if(!master){master=audio.createGain();master.gain.value=.28;master.connect(audio.destination)}audio.resume().then(()=>{d.dataset.introAudio=audio.state;rocketBytes.then(b=>{if(b&&!rocketClip)audio.decodeAudioData(b.slice(0)).then(decoded=>{rocketClip=decoded}).catch(()=>{})})}).catch(()=>{d.dataset.introAudio='unavailable'})}catch{}
}
function setMusicLevel(level,fade=.22){
 if(musicGain&&audio){const now=audio.currentTime;musicGain.gain.cancelScheduledValues(now);musicGain.gain.setValueAtTime(musicGain.gain.value,now);musicGain.gain.linearRampToValueAtTime(level,now+fade)}
 else music.volume=level;
}
function updateMusic(){const on=!music.paused;if(musicToggle){musicToggle.setAttribute('aria-pressed',String(on));musicToggle.setAttribute('aria-label',on?'إيقاف الموسيقى':'تشغيل الموسيقى')}d.dataset.musicState=on?(music.muted?'armed-silent':'playing'):'paused'}
function primeMusic(){
 if(audio&&!musicSource){try{musicSource=audio.createMediaElementSource(music);musicGain=audio.createGain();musicGain.gain.value=0;musicSource.connect(musicGain);musicGain.connect(audio.destination)}catch{}}
 // Arm playback during the user's click for mobile browsers, but play no audible music before the reveal.
 music.muted=true;setMusicLevel(0,0);music.play().then(updateMusic).catch(updateMusic)
}
function startMusicAfterReveal(){
 try{music.currentTime=0}catch{}
 music.muted=false;setMusicLevel(.36,.45);music.play().then(updateMusic).catch(updateMusic)
}
music.addEventListener('playing',updateMusic);music.addEventListener('pause',updateMusic);
function connectMenuMusic(){const control=frame.contentDocument?.querySelector('#music-toggle');if(!control||control===musicToggle)return;musicToggle=control;musicToggle.addEventListener('click',()=>{if(music.paused){music.muted=false;setMusicLevel(.36);music.play().then(updateMusic).catch(updateMusic)}else music.pause()});musicToggle.hidden=false;updateMusic()}
function tone(freq1,freq2,start,len,level,type='sine'){
 if(!audio||!master)return;const t=audio.currentTime+start,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.setValueAtTime(freq1,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,freq2),t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+.018);g.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(g);g.connect(master);o.start(t);o.stop(t+len+.02)
}
function rush(start,len,f1,f2,level){
 if(!audio||!master)return;const t=audio.currentTime+start,buf=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate),data=buf.getChannelData(0);let v=0;for(let i=0;i<data.length;i++){v=(v+(Math.random()*2-1)*.16)*.89;data[i]=v}const n=audio.createBufferSource(),f=audio.createBiquadFilter(),g=audio.createGain();n.buffer=buf;f.type='bandpass';f.Q.value=.7;f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(f2,t+len);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(level,t+Math.min(.05,len*.3));g.gain.exponentialRampToValueAtTime(.0001,t+len);n.connect(f);f.connect(g);g.connect(master);n.start(t);n.stop(t+len)
}
function hit(){tone(205,69,0,.18,.58,'triangle');rush(0,.22,1500,480,.33)}
// Match the animation's exact travel duration and stagger, rather than using separate hard-coded SFX timing.
function iconTiming(){const styles=getComputedStyle(d),ms=name=>parseFloat(styles.getPropertyValue(name));return {travel:ms('--stamp-duration'),gap:ms('--stamp-gap'),tail:ms('--stamp-tail'),settle:ms('--pack-duration'),flight:ms('--flight-duration')};}
function icons(timing){
 const pitches=[392,440,523.25,587.33,659.25];
 for(let i=0;i<pitches.length;i++){
  const offset=i*timing.gap/1000,center=offset+.43*timing.travel/1000,pitch=pitches[i];
  // Airy entrance, then a quick rounded pop exactly at the center pose.
  rush(offset+.024,.17,3300+i*170,950+i*95,.75);
  tone(pitch*1.32,pitch*.85,center,.11,.53,'sine');
  tone(pitch*2.03,pitch*1.65,center+.012,.065,.14,'triangle');
 }
}
function settlePop(){tone(92,64,.14,.10,.42,'triangle');rush(.14,.14,1350,580,.33);tone(660,720,.38,.12,.13,'sine')}
function takeoffSound(){
 if(audio&&master&&rocketClip){const src=audio.createBufferSource(),gain=audio.createGain();src.buffer=rocketClip;gain.gain.value=1.20;src.connect(gain);gain.connect(master);src.start();d.dataset.rocketSfx='original-animation-sfx';}
 else{rush(0,1.22,220,1050,.77);tone(110,210,.05,.85,.34,'triangle');tone(520,830,.78,.28,.11,'sine');d.dataset.rocketSfx='fallback'}
}
const flame=document.querySelector('[id="22-Rocket-Flame"] path'),originalFlame=flame.getAttribute('d'),flameTokens=originalFlame.match(/[A-Za-z]|-?\d*\.?\d+/g);let flameFrame=0;
function stopFlame(){if(flameFrame)cancelAnimationFrame(flameFrame);flameFrame=0;flame.setAttribute('d',originalFlame)}
function startFlame(){stopFlame();const start=performance.now();function wave(now){const phase=2*Math.PI*3*(now-start)/1000,stretch=1+.13*Math.sin(phase)+.045*Math.sin(2*phase+.7);let result=[],i=0;while(i<flameTokens.length){const part=flameTokens[i++];if(/[A-Za-z]/.test(part)){result.push(part);continue}const x=Number(part),y=Number(flameTokens[i++]),f=Math.max(0,(y-955)/71),dx=(5*Math.sin(phase-3.5*f)+2*Math.sin(phase*2-5*f))*f**1.35,spread=1+.10*Math.sin(phase+1.2-3*f)*f;result.push((615.25+(x-615.25)*spread+dx).toFixed(2),(955+(y-955)*stretch).toFixed(2))}flame.setAttribute('d',result.join(' '));flameFrame=requestAnimationFrame(wave)}flameFrame=requestAnimationFrame(wave)}

// The spacecraft is independent. A growing air-shaped erase trail removes only
// the stationery yellow pixels behind the original moving flame.
const airMask=document.querySelector('#air-mask'),airSolid=document.querySelector('#air-solid'),airClip=document.querySelector('#air-clip'),airTrail=document.querySelector('#air-trail');
let airFrame=0;
function stopAir(){if(airFrame)cancelAnimationFrame(airFrame);airFrame=0;airTrail.replaceChildren();airClip.setAttribute('d','M0 0Z')}
function startAir(duration){
 stopAir();const svgNS='http://www.w3.org/2000/svg',W=innerWidth,H=innerHeight,begin=performance.now(),samples=[];let last=-100,top=H;
 airMask.setAttribute('width',W);airMask.setAttribute('height',H);airSolid.setAttribute('width',W);airSolid.setAttribute('height',H);airClip.setAttribute('d','M0 0Z');
 function sweep(now){
   const elapsed=now-begin,progress=Math.min(1,elapsed/duration),matrix=flame.getScreenCTM();
   if(matrix){
     const nozzle=new DOMPoint(615.25,955).matrixTransform(matrix),tip=new DOMPoint(615.25,1026).matrixTransform(matrix),cx=tip.x-(tip.x-nozzle.x)*.06,cy=tip.y-(tip.y-nozzle.y)*.06;
     // The leading edge is attached to the exhaust, not to the rocket body or the panel.
     top=Math.min(top,Math.max(0,cy-9));
     const center=Math.min(W,Math.max(0,cx)),curve=H*.095*(1-Math.max(0,(progress-.85)/.15)),left=Math.min(H,top+curve*(center/W)**1.35),right=Math.min(H,top+curve*((W-center)/W)**1.35);
     airClip.setAttribute('d',`M0 ${left} Q${center*.52} ${top} ${center} ${top} Q${center+(W-center)*.50} ${top} ${W} ${right} L${W} ${H} L0 ${H} Z`);
     if(cy<H+40&&elapsed-last>=33){
       last=elapsed;const shape=document.createElementNS(svgNS,'path');
       // Reuse the animated original outer contour; its hollow inner detail is excluded from an eraser mask.
       const liveOuter=flame.getAttribute('d').split(/ Z M/)[0]+' Z';
       shape.setAttribute('d',liveOuter);airTrail.append(shape);
       const angle=Math.atan2(-(tip.x-nozzle.x),tip.y-nozzle.y)*180/Math.PI;
       samples.push({shape,cx,cy,angle,t:elapsed});
     }
     const finishing=Math.max(0,(progress-.76)/.24);
     for(const sample of samples){
       const age=Math.max(0,elapsed-sample.t),growth=1-Math.exp(-age/240),width=W*.22+W*1.65*growth+Math.hypot(W,H)*3.4*finishing**2;
       const sx=width/55,sy=sx*1.12;
       sample.shape.setAttribute('transform',`translate(${sample.cx} ${sample.cy-10}) rotate(${sample.angle}) scale(${sx} ${sy}) translate(-615.25 -955)`);
     }
   }
   if(progress>.985){airClip.setAttribute('d',`M0 0H${W}V${H}H0Z`)}
   if(progress<1)airFrame=requestAnimationFrame(sweep);
 }
 airFrame=requestAnimationFrame(sweep)
}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const delay=(ms)=>new Promise(resolve=>setTimeout(resolve,reduced()?Math.min(ms,55):ms));
const stage=(name)=>{d.className='phase-'+name;d.dataset.introPhase=name};
async function run(){if(playing)return;playing=true;enableAudio();primeMusic();hit();const token=++serial;button.disabled=true;document.querySelector('#entry').inert=true;status.textContent='جاري فتح المنيو';stage('fill');await delay(470);if(token!==serial)return;stage('load');const timing=iconTiming();if(!reduced())icons(timing);await delay(timing.travel+4*timing.gap+timing.tail);if(token!==serial)return;stage('settle');if(!reduced())settlePop();await delay(timing.settle);if(token!==serial)return;
 // Wait only if the real saved menu has not finished loading, while the artwork is settled.
 const expiry=performance.now()+2500;while(performance.now()<expiry&&!frame.contentDocument?.documentElement?.dataset.layoutReady){await delay(80);if(token!==serial)return;}
 stage('flight');if(!reduced()){startFlame();startAir(timing.flight);takeoffSound()}await delay(timing.flight);if(token!==serial)return;stopFlame();stage('done');window.TastySession?.introDone();stopAir();connectMenuMusic();startMusicAfterReveal();frame.inert=false;frame.tabIndex=0;status.textContent='المنيو جاهز';playing=false;frame.focus()}
button.addEventListener('click',run);
if(window.TastySession?.introRecent()){
 stage('done');frame.inert=false;frame.tabIndex=0;status.textContent='المنيو جاهز';
 document.querySelector('#entry').inert=true;
 // A restored page does not autoplay sound or replay the intro.
 frame.addEventListener('load',connectMenuMusic);
 if(frame.contentDocument?.readyState==='complete')connectMenuMusic();
}else stage('entry');
})();
