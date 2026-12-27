"use strict";
(()=>{
 const $=id=>document.getElementById(id),dlg=$('category-dialog'),body=$('category-body'),search=$('menu-search'),ring=document.querySelector('.category-carousel'),viewport=document.querySelector('.carousel-viewport');
 const mountNewBites=()=>{
  const ring=document.querySelector('.category-carousel'),list=$('category-list');
  if(!ring||!list||$('menu-10'))return;
  const card=document.createElement('button');card.type='button';card.className='category-card';card.dataset.category='10';card.dataset.newBites='card';card.dataset.studioId='new-bites-card';
  card.innerHTML='<span data-studio-id="new-bites-title" class="card-title"><strong data-studio-id="new-bites-ar">لسه نازل</strong><small data-studio-id="new-bites-en" dir="ltr">NEW BITES</small></span><svg data-studio-id="new-bites-art" class="card-food" viewBox="0 0 800 760" preserveAspectRatio="xMidYMax meet" aria-label="مجموعة صور لسه نازل"><g data-studio-id="new-bites-rocket" aria-label="لسه نازل · الصاروخ"><image href="./assets/categories/rocket.svg" x="274" y="15" width="255" height="340" preserveAspectRatio="xMidYMid meet" transform="rotate(-14 400 270)"/></g><g data-studio-id="new-bites-crepe" aria-label="لسه نازل · الكريب"><image href="./assets/categories/00-sticker.webp" x="45" y="230" width="360" height="410" preserveAspectRatio="xMidYMid meet" transform="rotate(-12 208 490)"/></g><g data-studio-id="new-bites-burger" aria-label="لسه نازل · البرجر"><image href="./assets/categories/01-sticker.webp" x="390" y="310" width="355" height="356" preserveAspectRatio="xMidYMid meet" transform="rotate(8 580 510)"/></g></svg><img data-studio-id="new-bites-icon" class="card-icon" src="./assets/categories/rocket.svg" alt="">';
  ring.append(card);
  const cat=document.createElement('section');cat.id='menu-10';cat.className='cat';cat.dataset.newBites='alias';cat.dataset.studioId='id-menu-10';cat.setAttribute('aria-labelledby','cat-title-10');cat.innerHTML='<h3 id="cat-title-10" data-studio-id="id-cat-title-10">لسه نازل</h3><div class="menu-sub" data-studio-id="new-bites-list"><ul data-studio-id="new-bites-ul"></ul></div>';
  const ul=cat.querySelector('ul');
  for(const [i,name] of ['فريال','دليسيبس'].entries()){
   const source=[...document.querySelectorAll('#menu-0 .dish')].find(x=>x.querySelector('h5')?.textContent.trim()===name);
   if(!source)continue;
   const alias=source.cloneNode(true);alias.dataset.studioId='new-bites-dish-'+i;
   [...alias.querySelectorAll('*')].forEach((el,j)=>{el.removeAttribute('id');el.dataset.studioId='new-bites-dish-'+i+'-'+j});
   const srcs=[...source.querySelectorAll('.add-price')];[...alias.querySelectorAll('.add-price')].forEach((button,j)=>{button.addEventListener('click',()=>srcs[j]?.dispatchEvent(new CustomEvent('tasty:add-from',{detail:{button}})));});
   ul.append(alias);
  }
  list.append(cat);
 };
 mountNewBites();
 const cards=[...ring.querySelectorAll('.category-card')];const featured=cards.find(c=>c.dataset.category==='10');if(featured){cards.splice(cards.indexOf(featured),1);cards.unshift(featured)}const N=cards.length;

 let shown=null,trigger=null,placeholder=null,returnY=0,closing=false,opening=false,suppressClickUntil=0,drag=null,spin=0,lastActive=-1,lastAuto=0,hovering=false,keyboardFocus=false,ringVisible=false,pauseUntil=performance.now()+1800;
 const pauseAuto=(ms=4500)=>{pauseUntil=performance.now()+ms;lastAuto=0};
 history.scrollRestoration='manual';
 const session=window.TastySession;
 const savedView=session.getView();
 let restoring=true,saveTimer;
 function snapshot(){
  if(restoring)return;
  session.saveView({scrollY:Math.max(0,window.scrollY),category:shown?trigger?.dataset.category||null:null,categoryY:shown?body.scrollTop:0,spin:active()});
 }
 function queueSnapshot(){clearTimeout(saveTimer);saveTimer=setTimeout(snapshot,120)}
 window.addEventListener('scroll',queueSnapshot,{passive:true});
 body.addEventListener('scroll',queueSnapshot,{passive:true});
 document.addEventListener('click',e=>{if(e.target.closest?.('a[href]'))snapshot()},{capture:true});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)snapshot()});
 window.addEventListener('pagehide',snapshot);
 
 const mod=(n,m)=>((n%m)+m)%m,active=()=>mod(Math.round(spin),N);
 function layout(){
  const w=cards[0].offsetWidth;
  ring.style.setProperty('--radius',Math.round(w*1.98)+'px');
  cards.forEach((c,i)=>c.style.setProperty('--angle',(i*360/N)+'deg'));
 }
 function position(value,animate=true){
  spin=value;ring.classList.toggle('dragging',!animate);
  ring.style.setProperty('--spin',(-spin*360/N)+'deg');
  const a=active();
  if(a===lastActive)return;lastActive=a;
  cards.forEach((card,i)=>{let d=mod(i-a+N/2,N)-N/2;
   card.dataset.distance=Math.abs(d);card.classList.toggle('active-card',d===0);
   card.tabIndex=d===0?0:-1;card.setAttribute('aria-hidden',String(Math.abs(d)>2));
  });
 }
 window.addEventListener('resize',layout);
 function transformFrom(from,to){
  const dx=from.left+from.width/2-(to.left+to.width/2),dy=from.top+from.height/2-(to.top+to.height/2);
  return 'translate('+dx+'px,'+dy+'px) scale('+Math.max(.04,from.width/to.width)+','+Math.max(.04,from.height/to.height)+')';
 }
 // Freeze the carousel card's exact approved appearance as a visual-only layer.
 // Its children never receive the expanded-header owner overrides during motion.
 const snapshotProps='display position inset top right bottom left width height min-width min-height max-width max-height box-sizing margin padding border border-radius box-shadow background background-color background-image background-size background-position background-repeat color opacity overflow overflow-x overflow-y clip-path mask-image mask-size mask-position mask-repeat -webkit-mask-image -webkit-mask-size -webkit-mask-position font font-family font-size font-style font-weight font-stretch letter-spacing line-height text-align text-shadow text-transform text-decoration white-space direction writing-mode vertical-align flex flex-direction flex-wrap align-items justify-content justify-items align-content align-self gap row-gap column-gap order grid-template-columns grid-template-rows transform transform-origin transform-box translate rotate scale object-fit object-position filter mix-blend-mode z-index isolation fill fill-opacity stroke stroke-width stroke-opacity shape-rendering paint-order'.split(' ');
 function copyAppearance(target,computed){
  for(const key of snapshotProps){const val=computed.getPropertyValue(key);if(val)target.style.setProperty(key,val,'important');}
 }
 function captureCard(card){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return null;
  const w=card.offsetWidth,h=card.offsetHeight;if(!w||!h)return null;
  const clone=card.cloneNode(true),sources=[card,...card.querySelectorAll('*')],copies=[clone,...clone.querySelectorAll('*')];
  copies.forEach((el,i)=>{
   const original=sources[i],computed=getComputedStyle(original);
   // Strip selectors/identities so neither settled layout nor editor can mutate it.
   for(const attr of [...el.attributes])if(attr.name==='id'||attr.name==='class'||attr.name.startsWith('data-studio')||attr.name.startsWith('aria-')||attr.name==='tabindex')el.removeAttribute(attr.name);
   el.removeAttribute('style');copyAppearance(el,computed);
   el.style.setProperty('animation','none','important');el.style.setProperty('transition','none','important');
  });
  // Materialize the card's decorative pseudo layers using their actual computed styling.
  for(const pseudo of ['::before','::after']){
   const computed=getComputedStyle(card,pseudo);
   if(computed.content==='none'||computed.content==='normal')continue;
   const layer=document.createElement('span');copyAppearance(layer,computed);
   layer.style.setProperty('pointer-events','none','important');
   if(pseudo==='::before')clone.prepend(layer);else clone.append(layer);
  }
  const overlay=document.createElement('div');overlay.dataset.uiControl='category-motion';overlay.dataset.categoryMotion='1';
  overlay.setAttribute('aria-hidden','true');overlay.inert=true;
  overlay.style.cssText='position:absolute;inset:0;z-index:100;overflow:hidden;pointer-events:none;isolation:isolate;contain:paint;';
  clone.setAttribute('aria-hidden','true');clone.tabIndex=-1;
  const rootStyle={position:'absolute',inset:'auto',left:'0',top:'0',right:'auto',bottom:'auto',width:w+'px',height:h+'px','min-width':'0','min-height':'0','max-width':'none','max-height':'none',margin:'0',translate:'none',rotate:'none',scale:'none','transform-origin':'0 0','pointer-events':'none'};
  for(const [k,v] of Object.entries(rootStyle))clone.style.setProperty(k,v,'important');
  overlay.append(clone);return {overlay,clone,w,h};
 }
 async function animation(from,to,duration,visual=null,entering=true){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let fade=null;
  if(visual){
   visual.overlay.style.opacity=entering?'1':'0';
   dlg.append(visual.overlay);
   visual.clone.style.setProperty('transform','scale('+visual.overlay.clientWidth/visual.w+','+visual.overlay.clientHeight/visual.h+')','important');
   fade=visual.overlay.animate(entering?[{opacity:1,offset:0},{opacity:1,offset:.28},{opacity:0,offset:1}]:[{opacity:0,offset:0},{opacity:1,offset:.72},{opacity:1,offset:1}],{duration,easing:'linear',fill:'forwards'});
  }
  const movement=dlg.animate([{transform:from},{transform:to}],{duration,easing:'cubic-bezier(.2,.78,.25,1)',fill:'none'});
  try{await Promise.all([movement.finished.catch(()=>{}),fade?.finished.catch(()=>{})]);}
  finally{if(visual)visual.overlay.remove();}
 }
 async function show(card,restoreView=false){
  if(shown||closing||opening)return;
  opening=true;pauseAuto();
  if(search.value){search.value='';search.dispatchEvent(new Event('input'))}
  const cat=document.getElementById('menu-'+card.dataset.category);if(!cat){opening=false;return}
  trigger=card;returnY=window.scrollY;const sourceRect=card.getBoundingClientRect();const visual=restoreView?null:captureCard(card);
  placeholder=document.createComment('category-position');cat.before(placeholder);
  shown=cat;
  const name=cat.querySelector('h3').textContent;
  $('category-title').textContent=name;
  const cover=$('expanded-card-cover');cover.replaceChildren();cover.dataset.studioId='expanded-panel-'+card.dataset.category;
  const copy=card.querySelector('.card-title').cloneNode(true);
  const art=card.querySelector('.card-food').cloneNode(true);
  // Copy artwork content only, never the outside editor's temporary selection or inline sizing.
  for(const el of [copy,art,...copy.querySelectorAll('*'),...art.querySelectorAll('*')]){el.removeAttribute('data-studio-selected');el.removeAttribute('style');}
  art.setAttribute('aria-label','صورة داخل قسم '+name);
  for(const label of copy.querySelectorAll('strong,small')){const text=label.textContent;const word=document.createElement('span');word.dataset.studioWord='1';word.dataset.studioInline='1';word.textContent=text;label.replaceChildren(word);}
  const titleLength=copy.querySelector('strong').textContent.length,englishLength=copy.querySelector('small').textContent.length;
  cover.style.setProperty('--ar-ratio',Math.min(1,9/Math.max(1,titleLength)));
  cover.style.setProperty('--en-ratio',Math.min(1,12/Math.max(1,englishLength)));
  cover.append(copy,art);
  [...cover.querySelectorAll('*')].forEach((el,i)=>{
   if(card.dataset.category==='10'&&el===art){el.dataset.studioId='new-bites-expanded-img-'+i;el.setAttribute('preserveAspectRatio','xMidYMid meet');el.dataset.newBites='expanded-art';return}
   if(card.dataset.category==='10'&&art.contains(el)){
    if(el.hasAttribute('data-studio-id')){el.dataset.studioId=el.dataset.studioId.replace('new-bites-','new-bites-expanded-');el.setAttribute('aria-label','داخل '+el.getAttribute('aria-label'));}
    return;
   }
   el.dataset.studioId=(card.dataset.category==='10'?'new-bites-expanded-':'expanded-'+card.dataset.category+'-')+el.tagName.toLowerCase()+'-'+i;
  });
  cover.dataset.variant='photo';cover.dataset.index=card.dataset.category;
  body.append(cat);dlg.showModal();body.scrollTop=0;
  document.body.classList.add('category-expanded');
  if(!restoreView||!history.state?.tastyCategory)history.pushState({tastyCategory:card.dataset.category},'',location.pathname+location.search+'#category-'+card.dataset.category);
  document.dispatchEvent(new CustomEvent('tasty:category-layout-settled'));
  const target=dlg.getBoundingClientRect();
  if(!restoreView)await animation(transformFrom(sourceRect,target),'none',430,visual,true);
  opening=false;document.dispatchEvent(new CustomEvent('tasty:category-layout-settled'));$('close-category').focus({preventScroll:true});snapshot();
 }
 function restore(){
  if(!shown)return;
  if(dlg.open)dlg.close();
  placeholder.replaceWith(shown);shown=null;document.body.classList.remove('category-expanded');window.scrollTo({top:returnY,behavior:'instant'});
  trigger?.focus({preventScroll:true});trigger=null;pauseAuto();document.dispatchEvent(new CustomEvent('tasty:category-layout-settled'));snapshot();
 }
 async function close(back=true){
  if(!shown||closing)return;closing=true;
  const shouldBack=back&&!!history.state?.tastyCategory;
  const start=dlg.getBoundingClientRect(),dest=trigger.getBoundingClientRect(),visual=captureCard(trigger);
  await animation('none',transformFrom(dest,start),330,visual,false);
  restore();opening=false;
  if(shouldBack){history.back();}else closing=false;
 }
 window.addEventListener('popstate',()=>{if(!shown){closing=false;return}if(!history.state?.tastyCategory)void close(false)});
 // The transformed 3-D ring can report a visible face as a hit on its parent
 // instead of its button. Preserve native button clicks and resolve only these
 // missed pointer taps, within an actually visible front/adjacent face.
 cards.forEach(card=>card.onclick=()=>{if(performance.now()<suppressClickUntil)return;void show(card)});
 function hitFace(e){
  const direct=e.target.closest?.('.category-card');
  const x=e.clientX,y=e.clientY,v=viewport.getBoundingClientRect();
  if(x<v.left||x>v.right||y<v.top||y>v.bottom)return null;
  const hits=cards.map(card=>({card,r:card.getBoundingClientRect(),distance:Number(card.dataset.distance)}))
   .filter(({card,r,distance})=>distance<=2&&getComputedStyle(card).visibility!=='hidden'&&r.width>28&&r.height>60&&x>=r.left&&x<=r.right&&y>=r.top&&y<=r.bottom)
   .sort((a,b)=>a.distance-b.distance||Math.abs(x-(a.r.left+a.r.right)/2)-Math.abs(x-(b.r.left+b.r.right)/2));
  // The active face is geometrically in front. A directly hit side can win
  // only when its point does not also fall inside the active face.
  return hits.find(h=>h.distance===0)?.card||hits.find(h=>h.card===direct)?.card||hits[0]?.card||null;
 }
 viewport.addEventListener('click',e=>{
   if(e.defaultPrevented||e.target.closest('.category-card')||shown||opening||closing||performance.now()<suppressClickUntil||!e.detail)return;
   const card=hitFace(e);if(card){e.preventDefault();void show(card)}
 });

 $('close-category').onclick=()=>void close();
 dlg.addEventListener('cancel',e=>{e.preventDefault();void close()});
 dlg.addEventListener('click',e=>{if(e.target===dlg)void close()});
 let y0=null;
 $('category-grab').addEventListener('pointerdown',e=>{y0=e.clientY;e.currentTarget.setPointerCapture(e.pointerId)});
 $('category-grab').addEventListener('pointerup',e=>{if(y0!==null&&y0-e.clientY>=35)void close();y0=null});
 $('category-grab').addEventListener('pointercancel',()=>{y0=null});
 $('category-cart').onclick=()=>{$('open-cart').click()};
 // Real rotating ring: drag directly around its Y-axis, then snap to the nearest card.
 viewport.addEventListener('pointerdown',e=>{if(e.button!==0||shown)return;keyboardFocus=false;pauseAuto();drag={id:e.pointerId,x:e.clientX,y:e.clientY,base:spin,moved:false,candidate:hitFace(e)}});
 viewport.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
  if(!drag.moved&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(dy)*1.1){drag.moved=true;viewport.setPointerCapture(e.pointerId)}
  if(drag.moved){e.preventDefault();position(drag.base-dx/125,false)}
 });
 function endDrag(e){
  if(!drag||e.pointerId!==drag.id)return;
  const d=drag;drag=null;pauseAuto();
  if(!d.moved&&e.type==='pointerup'&&d.candidate&&Math.abs(e.clientX-d.x)<15&&Math.abs(e.clientY-d.y)<15){
    // A touch tap on a 3-D transformed face may not synthesize a click.
    // Use the actual pointer pair, never a vertical scroll or a drag.
    if(hitFace(e)===d.candidate){void show(d.candidate);return}
  }
  if(d.moved){suppressClickUntil=performance.now()+350;let step=Math.round(spin);
    if(step===Math.round(d.base)&&Math.abs(e.clientX-d.x)>25)step=Math.round(d.base)+(e.clientX<d.x?1:-1);
    position(step,true);
  }
 }
 viewport.addEventListener('pointerup',endDrag);viewport.addEventListener('pointercancel',endDrag);
 viewport.addEventListener('dragstart',e=>e.preventDefault());
 viewport.addEventListener('keydown',e=>{keyboardFocus=true;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();pauseAuto();position(Math.round(spin)+(e.key==='ArrowLeft'?1:-1));cards[active()].focus({preventScroll:true})}});
 let wheelLock=0;
 viewport.addEventListener('wheel',e=>{if(Math.abs(e.deltaX)>Math.abs(e.deltaY)&&Math.abs(e.deltaX)>10){e.preventDefault();if(performance.now()-wheelLock>250){wheelLock=performance.now();pauseAuto();position(Math.round(spin)+(e.deltaX>0?1:-1))}}},{passive:false});

 // Very slow display rotation: one full card roughly every 15.65 seconds (+15% speed), stopped for interaction.
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 if('IntersectionObserver' in window)new IntersectionObserver(entries=>{ringVisible=entries.some(e=>e.isIntersecting&&e.intersectionRatio>=.30);lastAuto=0},{threshold:[0,.30,1]}).observe(viewport);else ringVisible=true;
 viewport.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){hovering=true;lastAuto=0}});
 viewport.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'){hovering=false;pauseAuto(900)}});
 viewport.addEventListener('focusin',()=>{lastAuto=0});
 viewport.addEventListener('focusout',()=>pauseAuto(1300));
 document.addEventListener('visibilitychange',()=>{lastAuto=0;pauseAuto(1500)});
 function autoplay(t){
   requestAnimationFrame(autoplay);
   if(!ringVisible||document.hidden||reduced.matches||hovering||drag||shown||opening||closing||document.querySelector('dialog[open]')||(keyboardFocus&&viewport.contains(document.activeElement))||document.documentElement.dataset.studioEditing==='1'||t<pauseUntil){lastAuto=0;return}
   if(!lastAuto){lastAuto=t;return}
   if(t-lastAuto<32)return;
   const dt=Math.min(100,t-lastAuto);lastAuto=t;
   position(spin+dt*(1.15/18000),false);
 }
 layout();position(0);requestAnimationFrame(autoplay);
 async function restoreView(){
  const view=savedView;
  if(view){
   if(Number.isInteger(view.spin))position(mod(view.spin,N),false);
   window.scrollTo({top:Math.max(0,Number(view.scrollY)||0),behavior:'instant'});
   if(typeof view.category==='string'){
    const card=cards.find(c=>c.dataset.category===view.category);
    if(card){await show(card,true);body.scrollTop=Math.max(0,Number(view.categoryY)||0);}
   }
   pauseAuto();
  }
  restoring=false;snapshot();
 }
 if(document.documentElement.dataset.layoutReady)void restoreView();
 else {
  const observer=new MutationObserver(()=>{if(document.documentElement.dataset.layoutReady){observer.disconnect();void restoreView();}});
  observer.observe(document.documentElement,{attributes:true,attributeFilter:['data-layout-ready']});
 }
})();
