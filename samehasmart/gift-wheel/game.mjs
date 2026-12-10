import {dateKey,draw,secure,LIMIT,DIAL_TICKS,stopForSector} from './model.mjs?v=wheel-moon-stage';
import {art as guidesLayout} from './guide-psd/layout.mjs';
import {createSantaMotion} from './santa-motion.mjs';
const $=id=>document.getElementById('gg-'+id);
const form=$('form'), spin=$('spin'), disc=$('disc'), status=$('status'), card=$('card');
const FIRST_GUIDE_MS=6400,NEXT_GUIDE_MS=5800,DONE_GUIDE_MS=7100;
const review=new URLSearchParams(location.search).get('review');
const dailyLocalKey=review==='moon'?'samehas-mart-moon-preview-v1':review==='psd'?'samehas-mart-original-psd-preview-v1':'samehas-mart-wheel-daily-preview-v4';
const anchor='gifts', link=()=>new URL('#gift-wheel',location.origin+location.pathname).href;
let busy=false, current, turn=0, readyDate, shareFile=null;
const portal=document.querySelector('.gg-portal'), dialog=document.getElementById(anchor);
const music=$('music'), stage=$('stage'), board=$('board'), flight=$('flight'), needle=$('needle-art');
const santaMotion=createSantaMotion(flight);
const padlock=$('lock'), freeze=$('freeze'), register=$('register'), formStatus=$('register-status'), startTag=$('start-tag');
const shade=$('entry-shade'), entry=$('entry-play'), interstitial=$('interstitial');
const celebrate=$('celebrate'), winningBox=$('winning-box'), ribbons=$('ribbons'), winner=$('winner'), another=$('another');
let registering=false,nextCount=LIMIT,playMotion=[],prizeMotion=[];
const laughTrack=$('laugh');laughTrack.volume=.83;
const cardPortrait=new Image();cardPortrait.src=new URL('./sameha-card.webp',import.meta.url).href;
const prizeArt=element=>element.getAttribute('href');
const pocketBoxes=Array.from(disc.querySelectorAll('[data-slot]'),element=>{const img=new Image();img.src=prizeArt(element);return img;});
let sceneKey=0, silent=false, ctx, musicGain, tickGain, tickNoise, audioRouted=false, swipeStart=null, opening=false, bedReady=false, cardURL=null;
let fadeFrame=0,voiceFrame=0,voiceGain,musicRequest=0;
const WHEEL_MUSIC_LEVEL=.68,WHEEL_FADE_IN=1360,WHEEL_FADE_OUT=1050,WHEEL_MUTE_FADE=240;
const flightImages=[...flight.querySelectorAll('img')];
function warmFlight(){for(const im of flightImages)im.decode?.().catch(()=>{});}
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
function prepareSceneSound(){
 try{
  ctx ||= new (window.AudioContext||window.webkitAudioContext)();
  if(!audioRouted){
   const gain=ctx.createGain();gain.gain.value=0;
   ctx.createMediaElementSource(music).connect(gain).connect(ctx.destination);
   musicGain=gain;audioRouted=true;
  }
  if(!voiceGain){
   const gain=ctx.createGain();gain.gain.value=1;
   ctx.createMediaElementSource(laughTrack).connect(gain).connect(ctx.destination);voiceGain=gain;
  }
  if(!tickGain){tickGain=ctx.createGain();tickGain.gain.value=1;tickGain.connect(ctx.destination);}
  ctx.resume().catch(()=>{});
 }catch{}
}
function sceneVolume(value,ms=440){
 cancelAnimationFrame(fadeFrame);
 if(!audioRouted){
  const from=music.volume,start=performance.now();
  const step=now=>{const mix=Math.max(0,Math.min(1,(now-start)/ms));music.volume=from+(value-from)*mix;if(mix<1)fadeFrame=requestAnimationFrame(step);};
  if(ms===0)music.volume=value;else fadeFrame=requestAnimationFrame(step);
  return;
 }
 const g=musicGain.gain,t=ctx.currentTime;
 if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{const from=g.value;g.cancelScheduledValues(t);g.setValueAtTime(from,t);}
 if(ms===0)g.setValueAtTime(value,t);else g.linearRampToValueAtTime(value,t+ms/1000);
}
function sceneVoice(value,ms=0){
 cancelAnimationFrame(voiceFrame);
 if(voiceGain){
  const a=voiceGain.gain,t=ctx.currentTime;
  if(a.cancelAndHoldAtTime)a.cancelAndHoldAtTime(t);else{const from=a.value;a.cancelScheduledValues(t);a.setValueAtTime(from,t);}
  if(ms)a.linearRampToValueAtTime(value,t+ms/1000);else a.setValueAtTime(value,t);
  return;
 }
 const from=laughTrack.volume,start=performance.now();
 const step=now=>{const u=Math.max(0,Math.min(1,(now-start)/ms));laughTrack.volume=from+(value-from)*u;if(u<1)voiceFrame=requestAnimationFrame(step);};
 if(ms)voiceFrame=requestAnimationFrame(step);else laughTrack.volume=value;
}
function primeBed(){
 ++musicRequest;
 sceneVolume(0,0);
 music.muted=!audioRouted&&silent;
 // Reserve playback in the trusted tap, but keep its gain at zero until the scene cue.
 if(!silent)music.play().catch(()=>{});
}
function raiseBed(id,ms=WHEEL_FADE_IN){
 if(id!==sceneKey||!dialog.open||!bedReady||silent)return;
 const pending=++musicRequest;
 sceneVolume(0,0);
 music.muted=false;
 music.dataset.scene='starting';
 music.play().then(()=>{
  if(pending!==musicRequest||id!==sceneKey||!dialog.open||!bedReady||silent)return;
  music.dataset.scene='playing';
  sceneVolume(WHEEL_MUSIC_LEVEL,ms);
 },()=>{
  if(pending!==musicRequest||id!==sceneKey||!dialog.open||silent)return;
  music.dataset.scene='blocked';status.textContent='دوس علامة النغمة عشان تشغّل المزيكا.';
 });
}
function startBed(id){
 if(id!==sceneKey||!dialog.open||bedReady)return;
 bedReady=true;
 if(silent){music.dataset.scene='muted';return;}
 raiseBed(id);
}
// Cue each word to the recording, not the render frame of the incoming sleigh.
const SANTA_PREROLL=.23, MERRY_CUE=2.035, CHRISTMAS_CUE=2.80;
let santaCueFrame=0;
function resetGreeting(){
 cancelAnimationFrame(santaCueFrame);flight.removeAttribute('data-greeting');
}
function laugh(id){
 const started=performance.now();
 let fallback=silent, mediaStarted=false;
 sceneVoice(silent?0:1,130);
 if(!fallback){
  laughTrack.currentTime=SANTA_PREROLL;
  laughTrack.play().then(()=>{mediaStarted=true},()=>{fallback=true;});
 }
 const cue=now=>{
  if(id!==sceneKey||!dialog.open||flight.hidden)return;
  const mediaTime=fallback?SANTA_PREROLL+(now-started)/1000:mediaStarted?laughTrack.currentTime:0;
  if(mediaTime>=MERRY_CUE)startBed(id);
  if(mediaTime>=CHRISTMAS_CUE){flight.dataset.greeting='both';return;}
  if(mediaTime>=MERRY_CUE)flight.dataset.greeting='merry';
  santaCueFrame=requestAnimationFrame(cue);
 };
 santaCueFrame=requestAnimationFrame(cue);
}
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function portalZoom(){
 const art=portal.querySelector('.gg-portal-medallion'), img=art.querySelector('img'), r=art.getBoundingClientRect();
 const piece=document.createElement('div');piece.className='gg-zoom-clone';piece.setAttribute('aria-hidden','true');
 Object.assign(piece.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 const frame=document.createElement('div');frame.className='gg-zoom-frame';frame.setAttribute('aria-hidden','true');
 piece.append(img.cloneNode());frame.append(piece);document.body.append(frame);
 const bounds=frame.getBoundingClientRect();
 const dx=bounds.left+bounds.width/2-r.left-r.width/2,dy=bounds.top+bounds.height/2-r.top-r.height/2;
 const end=Math.max(bounds.width,bounds.height)/r.width*1.55;
 piece.animate([{transform:'translate(0,0) scale(1)'},{transform:'translate('+dx+'px,'+dy+'px) scale('+end+')'}],{duration:1770,easing:'cubic-bezier(.42,.1,.37,1)',fill:'forwards'});
 piece.firstElementChild.animate([{transform:'scale(1.13) rotate(0deg)'},{transform:'scale(1.13) rotate(1140deg)'}],{duration:1770,easing:'cubic-bezier(.29,.15,.33,1)',fill:'forwards'});
 return frame;
}
async function openPortal(evt){
 if(evt)evt.preventDefault();
 if(dialog.open||opening)return;
 opening=true;const id=++sceneKey, calm=reduced();
 let black, piece;
 try{
  const bed=window.setGiftAudioFocus?.(true);silent=!!bed?.muted;
  setSoundLabel();prepareSceneSound();
  if(tickGain){tickGain.gain.cancelScheduledValues(ctx.currentTime);tickGain.gain.setValueAtTime(silent?0:1,ctx.currentTime);}
  bedReady=false;music.dataset.scene='waiting';primeBed();warmFlight();
  if(!silent){
   laughTrack.muted=true;
   laughTrack.play().then(()=>{laughTrack.pause();laughTrack.currentTime=0;laughTrack.muted=false},()=>{laughTrack.muted=false});
  }
  stage.setAttribute('aria-busy','true');dialog.classList.add('gg-cinematic');
  if(evt){
   black=document.createElement('div');black.className='gg-full-black';black.setAttribute('aria-hidden','true');document.body.append(black);
   if(!calm)piece=portalZoom();
   const length=Math.max(calm?230:1720,bed?.fadeMs||0);
   const dark=black.animate([{opacity:0},{opacity:0,offset:calm?.15:.22},{opacity:.68,offset:.79},{opacity:1}],{duration:length,easing:'ease-in-out',fill:'forwards'});
   await dark.finished.catch(()=>{});
   await wait(calm?80:130);
  }
  if(id!==sceneKey)return;
  resetGreeting();flight.hidden=false;
  dialog.showModal();dialog.scrollTop=0;santaMotion.start();
 }finally{piece?.remove();black?.remove();opening=false;}
 if(id!==sceneKey||!dialog.open)return;
 const laughDelay=60,shotMs=calm?4150:4750;
 setTimeout(()=>{if(id===sceneKey&&dialog.open)laugh(id)},laughDelay);
 flight.style.setProperty('--gg-shot',shotMs+'ms');
 await wait(shotMs);
 if(id!==sceneKey||!dialog.open)return;
 startBed(id);santaMotion.stop();flight.hidden=true;resetGreeting();
 dialog.classList.remove('gg-cinematic');stage.removeAttribute('aria-busy');
 await presentLocked(id,calm);
}
async function presentLocked(id,calm){
 $('play').hidden=true;startTag.setAttribute('hidden','');
 padlock.hidden=true;board.hidden=false;board.classList.remove('gg-arrived');void board.offsetWidth;board.classList.add('gg-arrived');
 stage.classList.remove('gg-approach');
 dialog.classList.add('gg-locked');
 $('next-hint').textContent='';
 shade.hidden=true;entry.hidden=true;
 if(!calm){
  disc.animate([{transform:'rotate('+(turn-340)+'deg)'},{transform:'rotate('+turn+'deg)'}],{duration:900,easing:'cubic-bezier(.16,.68,.24,1)'});
  await wait(900);
 }
 if(id!==sceneKey||!dialog.open)return;
 board.classList.remove('gg-arrived');shade.hidden=false;padlock.hidden=false;
 await wait(calm?0:240);
 if(id!==sceneKey||!dialog.open)return;
 entry.hidden=false;
}
entry.addEventListener('click',()=>{
 if(registering||!register.hidden||entry.hidden)return;
 entry.hidden=true;
 const id=sceneKey;
 padlock.classList.add('gg-key-turn');

 if(id!==sceneKey||!dialog.open)return;
 freeze.hidden=false;
 dialog.classList.add('gg-frozen');
 padlock.disabled=true;
 stage.inert=true;
 register.hidden=false;
 if(!reduced())register.animate([{opacity:0},{opacity:1}],{duration:230});
 form.elements.displayName.focus({preventScroll:true});
});
async function closePortal(){
 if(!dialog.open||dialog.classList.contains('gg-exiting'))return;
 const closed=++sceneKey, audioFadeMs=WHEEL_FADE_OUT, duration=reduced()?150:audioFadeMs;
 ++musicRequest;
 dialog.style.setProperty('--gg-exit-ms',duration+'ms');
 dialog.classList.add('gg-exiting');
 dialog.inert=true;
 bedReady=false;music.dataset.scene='fading';
 if(tickGain){
  const g=tickGain.gain,t=ctx.currentTime;
  if(g.cancelAndHoldAtTime)g.cancelAndHoldAtTime(t);else{const from=g.value;g.cancelScheduledValues(t);g.setValueAtTime(from,t);}
  g.linearRampToValueAtTime(0,t+audioFadeMs/1000);
 }
 sceneVolume(0,audioFadeMs);sceneVoice(0,audioFadeMs);
 // Keep the game rendered during the fade; closing a modal first cuts its top layer.
 const fade=dialog.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-in-out',fill:'forwards'});
 await Promise.all([fade.finished.catch(()=>{}),wait(audioFadeMs)]);
 if(closed!==sceneKey){fade.cancel();dialog.classList.remove('gg-exiting');dialog.inert=false;return;}
 santaMotion.stop();resetGreeting();
 hideGuide();interstitial.hidden=true;interstitial.classList.remove('gg-after-prize');closeCelebration();shade.hidden=true;entry.hidden=true;registering=false;stage.classList.remove('gg-approach');playMotion.forEach(a=>a.cancel());playMotion=[];
 opening=false;dialog.close();fade.cancel();dialog.inert=false;dialog.classList.remove('gg-exiting','gg-cinematic','gg-frozen','gg-locked');stage.removeAttribute('aria-busy');stage.inert=false;flight.hidden=true;board.hidden=true;register.hidden=true;freeze.hidden=true;padlock.hidden=true;padlock.disabled=false;padlock.classList.remove('gg-key-turn','gg-unlatch');startTag.setAttribute('hidden','');formStatus.textContent='';
 form.reset();$('play').hidden=true;card.hidden=true;status.textContent='';readyDate=null;
 sceneVolume(0,0);sceneVoice(0,0);
 music.pause();laughTrack.pause();music.dataset.scene='waiting';
 // Only return to the page soundtrack once every wheel track has stopped.
 window.setGiftAudioFocus?.(false);
 portal.focus({preventScroll:true});
}
portal.addEventListener('pointerenter',warmFlight,{once:true,passive:true});
portal.addEventListener('focus',warmFlight,{once:true});
portal.addEventListener('click',openPortal);
$('close').addEventListener('click',closePortal);
dialog.addEventListener('cancel',e=>{e.preventDefault();closePortal()});
function setSoundLabel(){$('sound').setAttribute('aria-pressed',String(silent));$('sound').setAttribute('aria-label',silent?'شغّل صوت اللعبة':'اكتم صوت اللعبة');$('sound').textContent=silent?'♩':'♪';}
$('sound').onclick=()=>{
 const retry=!silent&&music.dataset.scene==='blocked';
 if(!retry)silent=!silent;
 setSoundLabel();prepareSceneSound();sceneVoice(silent?0:1,180);
 if(tickGain)tickGain.gain.value=silent?0:1;
 if(!bedReady)return;
 if(!silent){status.textContent='';raiseBed(sceneKey,760);return;}
 const token=++musicRequest;
 music.dataset.scene='muted';sceneVolume(0,WHEEL_MUTE_FADE);
 if(!audioRouted)setTimeout(()=>{if(token===musicRequest&&silent)music.muted=true;},WHEEL_MUTE_FADE);
};
async function revealGame(){
 const id=sceneKey;
 register.hidden=true;freeze.hidden=true;shade.hidden=true;stage.inert=false;
 dialog.classList.remove('gg-frozen','gg-locked');
 padlock.classList.add('gg-unlatch');
 stage.classList.add('gg-approach');
 // Snap the start mark under the needle only after the lock has fully opened.
 await wait(reduced()?35:665);
 if(id!==sceneKey||!dialog.open)return false;
 padlock.hidden=true;
 if(!reduced()){
  disc.animate([{transform:'rotate('+(turn-11)+'deg)'},{transform:'rotate('+(turn+3)+'deg)',offset:.7},{transform:'rotate('+turn+'deg)'}],{duration:275,easing:'ease-out'});
  needle.animate([{transform:'rotate(-8deg)'},{transform:'rotate(3deg)',offset:.62},{transform:'rotate(0deg)'}],{duration:275,easing:'ease-out'});
  await wait(275);
 }
 if(id!==sceneKey||!dialog.open)return false;
 startTag.removeAttribute('hidden');
 return true;
}
board.addEventListener('pointerdown',e=>{if(!e.isPrimary||e.target.closest('button')||$('play').hidden)return;swipeStart={x:e.clientX,y:e.clientY};board.setPointerCapture(e.pointerId);});
board.addEventListener('pointerup',e=>{if(swipeStart&&Math.hypot(e.clientX-swipeStart.x,e.clientY-swipeStart.y)>=24&&!spin.disabled&&!$('play').hidden)spin.click();swipeStart=null});
board.addEventListener('pointercancel',()=>{swipeStart=null});

const base=()=>({days:{},grands:[],last:null});
const db=new Promise((resolve,reject)=>{
 try{
  const r=indexedDB.open(dailyLocalKey,1);
  r.onupgradeneeded=()=>r.result.createObjectStore('state');
  r.onsuccess=()=>resolve(r.result);
  r.onerror=()=>reject(r.error);
  r.onblocked=()=>reject(Error('Database blocked'));
 }catch(e){reject(e)}
});
db.catch(()=>{});
async function tx(fn){
 const d=await db;
 return new Promise((resolve,reject)=>{
  const t=d.transaction('state','readwrite'), os=t.objectStore('state'), r=os.get('demo');
  let ret;
  r.onsuccess=()=>{try{const s=r.result||base();ret=fn(s);os.put(s,'demo')}catch(e){t.abort()}};
  t.oncomplete=()=>resolve(ret); t.onabort=t.onerror=()=>reject(t.error||Error('Database unavailable'));
 });
}
const ascii=s=>s.replace(/[٠-٩]/g,c=>String(c.charCodeAt(0)-1632)).replace(/[۰-۹]/g,c=>String(c.charCodeAt(0)-1776));
// Keep copy for accessibility and render the lettering from Ahmed's actual PSD layers.
const guides=[
 ['done','محاولات النهارده خلصت .. بس لسه عندك فرصة بكرا'],
 ['last','جرب حظك. لسه معاك محاولة أخيره النهارده'],
 ['two','جرب تاني. لسه معاك محاولتين النهارده'],
 ['ready','جرب حظك و إبدأ اللعب. ليك ٣ محاولات النهارده']
];
const guideScene=$('guide'), guideCharacter=$('guide-character'), guideBubble=$('guide-bubble'), guideInk=$('guide-ink'), guideLive=$('guide-live'), guideExit=$('guide-exit');
const artUrl=(key,part)=>new URL('./guide-psd/'+key+'-'+part+'.webp',import.meta.url).href;
const ns='http://www.w3.org/2000/svg';
const guideWarm=guides.flatMap(([key])=>['actor','bubble','ink'].map(part=>{const image=new Image();image.src=artUrl(key,part);return image;}));
function hideGuide(){guideScene.hidden=true;}
function positionLayer(el,[x,y,w,h]){
 for(const [k,v,full] of [['x',x,692],['y',y,1080],['w',w,692],['h',h,1080]])el.style.setProperty('--psd-'+k,100*v/full+'%');
}
guideExit.addEventListener('click',closePortal);
function setLeft(n,openingMessage=false){
 const left=Math.max(0,Math.min(LIMIT,n)),[key,copy]=guides[left], scene=guidesLayout[key];
 const runtime=openingMessage?FIRST_GUIDE_MS:left===0?DONE_GUIDE_MS:NEXT_GUIDE_MS;
 hideGuide();guideScene.dataset.guide=key;guideScene.style.setProperty('--message-duration',runtime+'ms');
 interstitial.style.setProperty('--message-duration',runtime+'ms');
 guideCharacter.src=artUrl(key,'actor');positionLayer(guideCharacter,scene.actor);
 guideBubble.src=artUrl(key,'bubble');positionLayer(guideBubble,scene.bubble);
 guideInk.setAttribute('href',artUrl(key,'ink'));
 const inkRects=scene.ink.map((parts,i)=>{
  const rect=document.createElementNS(ns,'rect');['x','y','width','height'].forEach((prop,j)=>rect.setAttribute(prop,parts[j]));
  rect.classList.add('gg-psd-line');rect.style.setProperty('--line',i);rect.style.setProperty('--ink-start',key==='last'?'1.53s':'.94s');return rect;
 });
 document.getElementById('gg-psd-type').replaceChildren(...inkRects);
 guideLive.textContent=copy;guideExit.hidden=!scene.exit;
 if(scene.exit){positionLayer(guideExit,scene.exit);$('guide-exit-ink').src=artUrl(key,'exit');}
 void guideScene.offsetWidth;guideScene.hidden=false;
 return runtime;
}
function resetDate(){readyDate=null;nextCount=LIMIT;hideGuide();interstitial.hidden=true;interstitial.classList.remove('gg-after-prize');closeCelebration();card.hidden=true;padlock.classList.remove('gg-key-turn','gg-unlatch');presentLocked(sceneKey,reduced());status.textContent='اليوم اتغيّر. افتح القفل عشان تبدأ محاولات اليوم الجديد.';}
const refreshDay=()=>{if(readyDate&&dialog.open&&!busy&&celebrate.hidden&&interstitial.hidden&&readyDate!==dateKey())resetDate();};
setInterval(refreshDay,30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshDay();});
const remaining=(state,day)=>Math.max(0,LIMIT-(state.days[day]||0));
function setPlayState(n,pause=false){
 const locked=n===0, label=locked?'محاولاتك خلصت النهارده':n===LIMIT?'ابدأ اللعب':'إلعب';
 $('spin-label').textContent=label;$('spin-lock').toggleAttribute('hidden',!locked);
 spin.dataset.locked=locked?'yes':'no';spin.disabled=locked||pause;
 spin.setAttribute('aria-label',locked?label:label+' | لف العجلة');
}
function setHint(n){
 const hints=['جرّب حظك بكرا','فاضل محاولة واحدة النهارده','فاضل محاولتين النهارده','ليك ٣ محاولات النهارده'];
 $('next-hint').textContent=hints[n];
}
form.addEventListener('submit',async e=>{
 e.preventDefault();
 if(registering||register.hidden||!form.elements.demoConsent.checked||!form.checkValidity())return;
 const name=form.elements.displayName.value.trim(), p=form.elements.phone, digits=ascii(p.value).replace(/[\s()+-]/g,'');
 if(!/^\d{8,15}$/.test(digits)){p.setCustomValidity('اكتب رقم تليفون صحيح للتجربة.');p.reportValidity();return}
 if(name.length<2){formStatus.textContent='اكتب اسم من حرفين على الأقل.';return}
 const id=sceneKey,day=dateKey();registering=true;
 try{
  prepareSceneSound();
  const n=await tx(s=>remaining(s,day));
  if(id!==sceneKey||!dialog.open)return;
  form.reset();formStatus.textContent='';status.textContent='';
  register.hidden=true;freeze.hidden=true;interstitial.hidden=false;const guideMs=setLeft(n,true);
  await wait(guideMs);
  if(id!==sceneKey||!dialog.open)return;
  hideGuide();interstitial.hidden=true;
  if(!await revealGame())return;
  readyDate=day;nextCount=n;setHint(n);setPlayState(n);$('play').hidden=false;if(n>0)spin.focus({preventScroll:true});
 }catch{formStatus.textContent='المتصفح مش سامح بحفظ المحاولات. جرّب تفتح المعاينة في متصفح تاني.'}
 finally{if(id===sceneKey)registering=false;}
});
form.elements.phone.addEventListener('input',()=>form.elements.phone.setCustomValidity(''));
function progressAt(t){return 1-(1-t)**2.85}
function crossings(from,to){
 const marks=[];
 for(let lap=Math.floor(from/360);lap<=Math.floor(to/360);lap++){
  for(const phase of DIAL_TICKS){
   const a=360*lap+phase;if(a<=from||a>=to)continue;
   const u=(a-from)/(to-from);marks.push(1-(1-u)**(1/2.85));
  }
 }
 return marks;
}
function mechanicalClick(at,last=false){
 const ac=ctx,dest=tickGain;if(!ac||!dest)return;
 if(!tickNoise){tickNoise=ac.createBuffer(1,Math.ceil(ac.sampleRate*.041),ac.sampleRate);const d=tickNoise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}
 const dur=last?.14:.038;
 const noise=ac.createBufferSource(), body=ac.createOscillator(), ring=ac.createOscillator();
 const filter=ac.createBiquadFilter(), noiseVol=ac.createGain(), bodyVol=ac.createGain(), ringVol=ac.createGain();
 filter.type='bandpass';filter.frequency.value=last?1150:1850;filter.Q.value=1.2;
 noise.buffer=tickNoise;
 body.type='sine';body.frequency.setValueAtTime(last?255:410,at);body.frequency.exponentialRampToValueAtTime(last?116:265,at+dur);
 ring.type='sine';ring.frequency.setValueAtTime(last?945:1450,at);ring.frequency.exponentialRampToValueAtTime(last?738:1120,at+dur);
 for(const [node,vol,decay] of [[noiseVol,last?.19:.105,.03],[bodyVol,last?.22:.095,dur],[ringVol,last?.085:.042,dur*.62]]){
  node.gain.setValueAtTime(.0001,at);node.gain.linearRampToValueAtTime(vol,at+.0015);node.gain.exponentialRampToValueAtTime(.0001,at+decay);node.connect(dest);
 }
 noise.connect(filter).connect(noiseVol);body.connect(bodyVol);ring.connect(ringVol);
 noise.start(at);body.start(at);ring.start(at);body.stop(at+dur+.005);ring.stop(at+dur+.005);
}
async function mechanicalSpin(from,to,id){
 const marks=crossings(from,to), duration=3000;
 prepareSceneSound();
 if(tickGain)tickGain.gain.value=silent?0:1;
 if(!silent&&ctx?.state==='running'){
  const base=ctx.currentTime+.012;for(const f of marks)mechanicalClick(base+3*f);mechanicalClick(base+3,true);
 }
 if(reduced()){await wait(duration);if(id===sceneKey)disc.style.transform='rotate('+to+'deg)';return;}
 const keyframes=Array.from({length:91},(_,i)=>({offset:i/90,transform:'rotate('+(from+(to-from)*progressAt(i/90))+'deg)'}));
 const tremor=[{offset:0,transform:'rotate(0deg)'}];
 marks.forEach((m,i)=>{
  const prev=marks[i-1]??0,next=marks[i+1]??1;
  tremor.push({offset:m-Math.min(.0025,(m-prev)/3),transform:'rotate(0deg)'});
  tremor.push({offset:m,transform:'rotate(3deg)'});
  tremor.push({offset:m+Math.min(.012,(next-m)/4),transform:'rotate(0deg)'});
 });
 tremor.push({offset:1,transform:'rotate(0deg)'});
 const shake=needle.animate(tremor,{duration,fill:'both'});
 const reel=disc.animate(keyframes,{duration,easing:'linear',fill:'forwards'});
 playMotion=[shake,reel];
 try{await reel.finished}catch{}
 if(id!==sceneKey)return;playMotion=[];
 disc.style.transform='rotate('+to+'deg)';reel.cancel();shake.cancel();
 if(id===sceneKey)needle.animate([{transform:'rotate(3deg)'},{transform:'rotate(-1deg)',offset:.38},{transform:'rotate(0deg)'}],{duration:175,easing:'ease-out'});
}

spin.addEventListener('click',async()=>{
 if(busy||!readyDate||spin.disabled)return;
 if(readyDate!==dateKey()){resetDate();return}
 hideGuide();interstitial.hidden=true;interstitial.classList.remove('gg-after-prize');const playKey=sceneKey;busy=true;spin.disabled=true;card.hidden=true;startTag.setAttribute('hidden','');status.textContent='العجلة بتلف…';
 try{
  const result=await tx(s=>{
   const play=draw(s,readyDate,secure);
   if(play)s.last={...play.result,code:'DEMO-'+crypto.randomUUID().slice(0,12).replace('-','').toUpperCase()};
   return play?{...play,card:s.last}:null;
  });
  if(playKey!==sceneKey)return;
  if(!result){nextCount=0;setHint(0);setPlayState(0);status.textContent='محاولاتك خلصت النهارده.';return;}
  nextCount=result.remaining;
  const target=stopForSector(result.result.slot,[-6,-3,0,3,6][secure(5)]);
  const delta=(target-((turn%360+360)%360)+360)%360, final=turn+4*360+delta;
  await mechanicalSpin(turn,final,playKey);
  if(playKey!==sceneKey)return;
  turn=final; status.textContent=''; await celebratePrize(result.card,result.remaining,playKey);
 }catch{if(playKey===sceneKey){closeCelebration();status.textContent='ما قدرناش نكمّل عرض اللفة.';setHint(nextCount);setPlayState(nextCount);}}
 finally{busy=false}
});
function closeCelebration(){
 prizeMotion.forEach(a=>a.cancel());prizeMotion=[];
 winningBox.hidden=true;winner.hidden=true;winner.classList.remove('gg-card-beat');celebrate.hidden=true;stage.inert=false;ribbons.replaceChildren();
}
another.addEventListener('click',()=>{
 closeCelebration();card.hidden=true;setHint(nextCount);setPlayState(nextCount,true);
 interstitial.classList.add('gg-after-prize');interstitial.hidden=false;const guideMs=setLeft(nextCount);
 const id=sceneKey;
 setTimeout(()=>{if(id===sceneKey&&dialog.open){hideGuide();interstitial.hidden=true;interstitial.classList.remove('gg-after-prize');setPlayState(nextCount);if(nextCount>0)spin.focus({preventScroll:true});}},guideMs);
});
async function celebratePrize(res,n,id){
 const box=disc.querySelector('[data-slot="'+res.slot+'"]');
 const origin=box.getBoundingClientRect();
 nextCount=n;
 interstitial.classList.remove('gg-after-prize');interstitial.hidden=true;hideGuide();
 const art=prizeArt(box);
 winningBox.src=art;await winningBox.decode().catch(()=>{});
 if(id!==sceneKey||!dialog.open)return;winningBox.hidden=false;
 stage.inert=true;celebrate.hidden=false;
 const target=winningBox.getBoundingClientRect();
 const zoom=reduced()?null:winningBox.animate([
  {transform:'translate('+(origin.x+origin.width/2-target.x-target.width/2)+'px,'+(origin.y+origin.height/2-target.y-target.height/2)+'px) scale('+Math.max(.05,origin.width/target.width)+')',opacity:0},
  {opacity:1,offset:.22},
  {transform:'translate(0,0) scale(1.04)',opacity:1,offset:.84},
  {transform:'translate(0,0) scale(1)'}
 ],{duration:1050,fill:'both',easing:'cubic-bezier(.18,.7,.26,1)'});
 if(zoom)prizeMotion.push(zoom);
 if(!reduced())for(let i=0;i<27;i++){
  const ribbon=document.createElement('i');
  ribbon.style.setProperty('--x',((i*37)%101)+'%');
  ribbon.style.setProperty('--w',(5+i%5)+'px');
  ribbon.style.setProperty('--drift',((i%2?-1:1)*(18+i%7*10))+'px');
  ribbon.style.setProperty('--hue',[43,17,354,153,53][i%5]);
  ribbon.style.setProperty('--speed',(1350+i%6*170)+'ms');
  ribbon.style.setProperty('--delay',(380+i%9*53)+'ms');
  ribbons.append(ribbon);
 }
 if(zoom)await zoom.finished.catch(()=>{});
 if(id!==sceneKey||!dialog.open)return;
 await wait(reduced()?0:410);
 if(id!==sceneKey||!dialog.open)return;
 $('congrats-copy').textContent='مبروووووك! هديتك '+res.title;
 winner.hidden=false;
 const settle=reduced()?null:winningBox.animate([{opacity:1,scale:1},{opacity:0,scale:.72}],{duration:400,fill:'forwards'});
 if(settle)prizeMotion.push(settle);
 await wait(reduced()?0:1140);
 if(id!==sceneKey||!dialog.open)return;
 winningBox.hidden=true;winner.classList.add('gg-card-beat');show(res,false);another.focus({preventScroll:true});
}

function show(res,focus){
 current=res;shareFile=null;$('prize').textContent=res.title;$('code').textContent=res.code;
 const art=$('card-art');art.alt=res.title;art.removeAttribute('src');art.hidden=true;card.hidden=false;
 makeImage(res,true).then(blob=>{if(current!==res)return;if(cardURL)URL.revokeObjectURL(cardURL);cardURL=URL.createObjectURL(blob);art.src=cardURL;art.hidden=false;}).catch(()=>{});
 makeImage(res,false).then(blob=>{if(current===res)shareFile=new File([blob],'Samehas-Mart-Share.png',{type:'image/png'});}).catch(()=>{});
 if(focus)card.focus({preventScroll:false});
}
async function makeImage(res,personal){
 await document.fonts.ready;
 const c=document.createElement('canvas');c.width=900;c.height=620;const x=c.getContext('2d');
 const bg=x.createLinearGradient(0,0,900,620);bg.addColorStop(0,'#f4e6c9');bg.addColorStop(.7,'#fff1d7');bg.addColorStop(1,'#e6c79d');
 x.fillStyle=bg;x.fillRect(0,0,900,620);
 x.fillStyle='#262f27';x.beginPath();x.moveTo(0,0);x.lineTo(330,0);x.bezierCurveTo(305,215,410,452,270,620);x.lineTo(0,620);x.closePath();x.fill();
 x.strokeStyle='#ae7846';x.lineWidth=2;x.strokeRect(22,22,856,576);x.lineWidth=1;x.strokeRect(31,31,838,558);
 function star(a,b,r){x.fillStyle='#ba8646';x.beginPath();x.moveTo(a,b-r);x.quadraticCurveTo(a+2,b-2,a+r,b);x.quadraticCurveTo(a+2,b+2,a,b+r);x.quadraticCurveTo(a-2,b+2,a-r,b);x.quadraticCurveTo(a-2,b-2,a,b-r);x.fill();}
 for(const q of [[78,96,14],[267,122,13],[75,480,11],[293,461,10],[809,82,14]])star(...q);
 let cx=592;
 try{await cardPortrait.decode();const f=Math.min(270/cardPortrait.naturalWidth,500/cardPortrait.naturalHeight);const w=cardPortrait.naturalWidth*f,h=cardPortrait.naturalHeight*f;
  x.save();x.shadowColor='#101812a0';x.shadowBlur=20;x.shadowOffsetY=10;x.drawImage(cardPortrait,166-w/2,80,w,h);x.restore();
 }catch{}
 x.textAlign='center';x.direction='ltr';x.fillStyle='#573329';x.font='650 21px Alexandria, sans-serif';x.fillText('SAMEHA’S MART · 07',cx,125,446);
 x.direction='rtl';x.fillStyle='#8e343b';x.font='750 28px Cairo, sans-serif';x.fillText('مبروك!',cx,230,450);
 x.fillStyle='#2c3126';x.font='800 63px Cairo, sans-serif';x.fillText(res.title,cx,316,460);
 x.strokeStyle='#ba8646';x.beginPath();x.moveTo(cx-106,356);x.lineTo(cx+106,356);x.stroke();star(cx,356,7);
 if(personal){x.direction='ltr';x.fillStyle='#49382e';x.font='650 24px monospace';x.fillText(res.code,cx,429,470);}
 x.direction='rtl';x.fillStyle='#6b564d';x.font='550 23px Cairo, sans-serif';x.fillText('جايزة تجريبية',cx,493,450);
 return new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('Image')), 'image/png'));
}
function download(blob,name){const a=document.createElement('a');const url=URL.createObjectURL(blob);a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
$('save').onclick=async()=>{if(!current)return;try{download(await makeImage(current,true),'Samehas-Mart-'+current.code+'.png');status.textContent='اتجهز كارت الجايزة للحفظ.'}catch{status.textContent='تعذّر تجهيز الصورة.'}};
async function copy(){try{await navigator.clipboard.writeText(link());status.textContent='لينك اللعبة اتنسخ.'}catch{status.textContent='لينك اللعبة: '+link();}}

$('share').onclick=async()=>{
 if(!current)return;
 if(navigator.share){try{
   const data={title:'عجلة الهدايا | Sameha’s Mart',text:'طلعتلي «'+current.title+'» في تجربة عجلة الهدايا!',url:link()};
   if(shareFile&&navigator.canShare?.({files:[shareFile]}))data.files=[shareFile];
   await navigator.share(data);return
 }catch(e){if(e.name==='AbortError')return}}
 await copy();
 try{download(shareFile||await makeImage(current,false),'Samehas-Mart-Share.png');}catch{}
};
// Old shared links must never open the modal on a refresh or cover PRESS.
if(location.hash==='#'+anchor||location.hash==='#gift-wheel'){
 history.replaceState(history.state,'',location.pathname+location.search);
}
