const vendors=[
 {name:'مكان لوجو ١'}, {name:'مكان لوجو ٢'}, {name:'مكان لوجو ٣'},
 {name:'مكان لوجو ٤'}, {name:'مكان لوجو ٥'}, {name:'مكان لوجو ٦'},
];
const social=[
 {name:'إنستجرام',key:'ig',pages:[{label:'إنستجرام سميحة',url:'https://www.instagram.com/sameha_khoder/'}]},
 {name:'تيك توك',key:'tt',pages:[{label:'تيك توك سميحة',url:'https://www.tiktok.com/@sameha_khoder'}]},
 {name:'فيسبوك',key:'fb',pages:[{label:'فيسبوك سميحة مارت',url:'https://www.facebook.com/profile.php?id=61574804576678'}]},
];
const icons={
 ig:'<rect x="3" y="3" width="18" height="18" rx="5" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="12" cy="12" r="4" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="17" cy="7" r="1" fill="currentColor"/>',
 tt:'<path fill="currentColor" d="M15 3c.5 3 2.1 4.4 5 4.7v3a8.2 8.2 0 0 1-5-1.5v6.4a5.4 5.4 0 1 1-5.4-5.4h1.1v3.1a2.4 2.4 0 1 0 1.2 2.1V3z"/>',
 fb:'<path fill="currentColor" d="M14.4 22v-8.7h3l.5-3.4h-3.5V7.7c0-1 .3-1.7 1.8-1.7H18V3a22 22 0 0 0-2.6-.1c-2.7 0-4.6 1.6-4.6 4.5V10H8v3.4h2.8V22z"/>',
};
const one=id=>document.getElementById(id);
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">'+(icons[k]||'')+'</svg>';
function socialLink(page,key,badge){
 const a=document.createElement('a');a.href=page.url;a.target='_blank';a.rel='noopener noreferrer';
 a.innerHTML=icon(key);
 if(badge){a.className='es-social-badge';a.setAttribute('aria-label',page.label);a.title=page.label;}else a.append(document.createTextNode(page.label));
 return a;
}
for(const platform of social){
 if(platform.pages.length===1){one('es-social-links').append(socialLink(platform.pages[0],platform.key,true));continue;}
 if(platform.pages.length<2)continue;
 const d=document.createElement('details');d.className='es-social-group';
 const s=document.createElement('summary');s.className='es-social-badge';s.setAttribute('aria-label',platform.name);s.innerHTML=icon(platform.key);
 const ul=document.createElement('ul');for(const page of platform.pages){const li=document.createElement('li');li.append(socialLink(page,platform.key,false));ul.append(li)}
 d.append(s,ul);one('es-social-links').append(d);
}
for(const b of document.querySelectorAll('[data-es-info]'))b.addEventListener('click',()=>{
 const modal=one(b.dataset.esInfo);if(b.dataset.esChannel)one('es-contact-title').textContent=b.dataset.esChannel;modal.showModal();
});
const strip=one('es-vendor-strip'), scroll=one('es-vendor-scroll'), control=one('es-vendor-toggle');
for(let copy=0;copy<2;copy++)for(const v of vendors){
 const li=document.createElement('li');if(copy)li.setAttribute('aria-hidden','true');
 if(v.logo){const img=document.createElement('img');img.src=v.logo;img.alt=copy?'':v.name;img.loading='lazy';li.append(img)}else li.textContent=v.name;
 strip.append(li);
}
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduce.matches, grab=false, resume=0, position=0, then=0, visible=false, mouse=false;
function label(){
 control.setAttribute('aria-label',paused?'شغّل اللف التلقائي':'وقف اللف التلقائي');control.setAttribute('aria-pressed',String(paused));control.textContent=paused?'▶':'Ⅱ';
}
label();control.onclick=()=>{paused=!paused;label();};
reduce.addEventListener('change',e=>{if(e.matches)paused=true;label()});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;},{threshold:.15}).observe(scroll);
scroll.addEventListener('pointerdown',()=>{grab=true});
for(const e of ['pointerup','pointercancel'])window.addEventListener(e,()=>{if(grab){grab=false;position=scroll.scrollLeft;resume=performance.now()+2800;}},{passive:true});
scroll.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')mouse=true;});
scroll.addEventListener('pointerleave',()=>{mouse=false;position=scroll.scrollLeft;});
function stopInput(){resume=performance.now()+2400;position=scroll.scrollLeft}
scroll.addEventListener('wheel',stopInput,{passive:true});scroll.addEventListener('keydown',stopInput);
function ticker(t){
 const dt=then?Math.min(34,t-then):0;then=t;
 if(!visible||document.hidden||paused||grab||mouse||document.activeElement===scroll||t<resume||document.querySelector('dialog[open]'))position=scroll.scrollLeft;
 else{
  const loop=strip.children[vendors.length].offsetLeft-strip.children[0].offsetLeft;
  if(loop>0&&scroll.scrollWidth>scroll.clientWidth){position=(position+dt*.023)%loop;scroll.scrollLeft=Math.floor(position);}
 }
 requestAnimationFrame(ticker);
}
requestAnimationFrame(ticker);
