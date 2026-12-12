"use strict";
const $=id=>document.getElementById(id), rail=$("rail"), controls=["x","y","w","o"];
const specs={
 floor:["الكفر والأرضية",0,0,100,0],
 logo:["لوجو سميحة",651/10.24,97/15.36,166/10.24,1],
 event:["عنوان البازار",592/10.24,185/15.36,300/10.24,1],
 greeting:["Merry Christmas",518/10.24,235/15.36,452/10.24,1],
 halo:["وميض Merry Christmas",50,42,46,1],
 hashtag:["الهاشتاج",50,313/15.36,456/10.24,1],
 "map-launch":["زر البحث عن بائع",50,71.77,9.5,4],
 details:["التاريخ والمكان",538/10.24,350/15.36,404/10.24,1],
 character:["شخصية سميحة",5.7,70-41*650/351*2/3,41,3],
 heading:["عنوان Sellers",29,53.8,70,2],
 rail:["بكرة اللوجوهات",29,59.9,70,2],
};
const order=["logo","event","greeting","halo","hashtag","character","heading","rail","map-launch","details","floor"];
const limits={x:[-45,100,.1,"يمين وشمال"],y:[-45,100,.1,"فوق وتحت"],w:[4,180,.1,"الحجم"],o:[0,100,1,"الشفافية"],tileSize:[8,28,.1,"مقاس كروت اللوجوهات"],tileGap:[0,9,.1,"المسافة بينهم"],haloSoft:[1,10,.1,"نعومة الوميض"],haloTime:[2,12,.1,"مدة النبضة"]};
const visitorConfig=$("sameha-preview-config");
const params=new URLSearchParams(visitorConfig?.content??(location.hash.length>1?location.hash.slice(1):$("editor-layout-default")?.content??""));
const bound=(n,l,h)=>Math.max(l,Math.min(h,n)), round=n=>+n.toFixed(1);
function clampField(k,n){const [lo,hi]=limits[k];return bound(n,lo,hi);}
function defaults(id){const [,x,y,w]=specs[id];return {x:round(x),y:round(y),w:round(w),o:100,v:true};}
let layers=Object.fromEntries(order.map(id=>[id,defaults(id)]));
let tile=15,gap=1.8,soft=3.2,time=4.8;
let shine=params.get("shine")!=="0", autoplay=params.get("auto")!=="0", gifts=params.get("gift")==="1";
let loopMeasureDirty=true, loopPending=true;
for(const id of order){
 const raw=params.get(id);
 if(raw){
  const [x,y,w,o,v]=raw.split(",").map(Number);
  const values={x,y,w,o};
  for(const k of controls)if(Number.isFinite(values[k]))layers[id][k]=id==="map-launch"&&k==="w"?bound(values[k],6,18):clampField(k,values[k]);
  layers[id].v=v!==0;
 }
}
if(!params.has("map-launch"))layers["map-launch"].y=round(layers.heading.y-.03);
let searchFont=params.has("searchFont")&&Number.isFinite(+params.get("searchFont"))?bound(+params.get("searchFont"),1.5,7):3;
let pinRotation=bound(Number(params.get("pinRotation"))||0,-180,180);
let pinSide=params.get("pinSide")==="right"?"right":"left";
let searchText=(params.get("searchText")??"").slice(0,40);
let searchHint=(params.get("searchHint")??"").slice(0,60);
const defaultSearchHint="مثلاً: MOOteva أو B07";
if(!params.has("halo"))layers.halo={...layers.greeting,v:currentArt==="gold"&&layers.greeting.v};
if(params.has("haloSoft")&&Number.isFinite(+params.get("haloSoft")))soft=clampField("haloSoft",+params.get("haloSoft"));
if(params.has("haloTime")&&Number.isFinite(+params.get("haloTime")))time=clampField("haloTime",+params.get("haloTime"));
if(!params.has("rail")){
 const legacy={x:"x",y:"y",w:"w"};
 for(const [key,param] of Object.entries(legacy))if(params.has(param)&&Number.isFinite(+params.get(param))){
  const n=+params.get(param);
  layers.rail[key]=clampField(key,n-(key==="y"?.1:0));
  layers.heading[key]=clampField(key,n-(key==="y"?6.2:0));
 }
}
if(params.get("title")==="0"&&!params.has("heading"))layers.heading.v=false;
if(params.has("tile")&&Number.isFinite(+params.get("tile")))tile=clampField("tileSize",+params.get("tile"));
if(params.has("gap")&&Number.isFinite(+params.get("gap")))gap=clampField("tileGap",+params.get("gap"));

const map=$("bazaar-map"), layout=$("map-layout"), pitchSvg=$("pitch-svg"), sellerSearch=$("seller-search"), results=$("seller-results");
const pitchTypes={
 light:{name:"الملعب الفاتح",cols:2,depth:202,fill:"#d8e9bd",zone:"#f2f7e3",booth:"#a0b881",border:"#577746"},
 dark:{name:"الملعب الغامق",cols:3,depth:113,fill:"#c4d1bd",zone:"#e4ebda",booth:"#809981",border:"#405c4c"}
};
let currentPitch=params.get("pitch")==="dark"?"dark":"light";
const boothNumber=(z,n)=>"ABCDEF"[z]+String(n+1).padStart(2,"0");
const sellers=Array.from({length:120},(_,i)=>{
 const zone=Math.floor(i/20),slot=i%20;
 return {id:i+1,zone,slot,code:boothNumber(zone,slot),name:i===26?"MOOteva Studio":"بائع "+(i+1)};
});
const sampleBrandLogos=Object.freeze({1:'8 Street',2:'Black Fox Coffee',3:'Al Shaheen Electric',4:'Hamzawy Holding',5:'Avena Group',6:'Grand Shawerma',7:'UNO',9:'Torinno',10:'Lotfy',11:'Portobello Lounge',12:'Wonka'});
const logoSampleFit=Object.freeze({"3":[3.077,"dark"],"1":[1.197,"light"],"9":[1.0,"dark"],"6":[0.59,"dark"],"7":[1.905,"light"],"12":[1.538,"light"],"4":[1.614,"dark"],"5":[1.147,"dark"],"11":[1.123,"dark"],"2":[3.158,"dark"],"10":[1.782,"dark"]});
const sampleLogos={1:"slot-01-square.svg",2:"slot-02-tall.svg",27:"mooteva-wide.svg"};
const demoSeller=sellers[26];let currentSeller=demoSeller;
const sampleStands=Object.entries(sampleBrandLogos).map(([id,name],i)=>({...sellers[i*9],name:name+" (عيّنة)",sampleId:Number(id),logoSrc:"logo-samples/"+id+".webp"}));
const sampleStandById=new Map(sampleStands.map(s=>[s.id,s]));
function mapEl(tag,attrs,label){
 const e=document.createElementNS("http://www.w3.org/2000/svg",tag);
 for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);
 if(label!==undefined)e.textContent=label;
 return e;
}
function paintSeller(s){
 const model=pitchTypes[currentPitch], {cols,depth}=model;
 const frame={x:16,y:12,w:328,h:depth};
 const rows=6/cols, zoneW=(frame.w-36-(cols-1)*15)/cols, zoneH=(depth-24-(rows-1)*7)/rows;
 const entryX=180, entryY=frame.y+depth, bottomWalk=entryY-6;
 const zones=Array.from({length:6},(_,i)=>{
  const x=frame.x+18+i%cols*(zoneW+15), y=frame.y+8+Math.floor(i/cols)*(zoneH+7);
  return {x,y,w:zoneW,h:zoneH,mid:y+zoneH*.55};
 });
 const standW=(zoneW-19)/10, standH=Math.min(10,zoneH*.22);
 function stand(item){
  const z=zones[item.zone], n=item.slot, x=z.x+8+(n%10)*standW;
  return {x,y:n<10?z.mid-standH-4:z.mid+4,z,above:n<10};
 }
 const t=stand(s), endY=t.above?t.y+standH:t.y;
 const outline=$("map-outline").checked;
 pitchSvg.setAttribute("viewBox","0 0 360 "+(entryY+33));
 $("map-svg-title").textContent=model.name+(outline?"، حدود تقريبية":"، مسار افتراضي لستاند "+s.code);
 $("map-seller").textContent=s.name;
 $("map-location").textContent="المنطقة "+"ABCDEF"[s.zone]+" · ستاند "+s.code+" · "+s.name;
 $("map-directions").textContent=approvedLayout.mapDirections.replaceAll("{zone}","ABCDEF"[s.zone]).replaceAll("{stand}",s.code);
 layout.replaceChildren(mapEl("rect",{...frame,width:frame.w,height:frame.h,rx:8,fill:model.fill,stroke:model.border,"stroke-width":2}));
 if(!outline){
  for(const [i,z] of zones.entries()){
   const active=i===s.zone;
   layout.append(mapEl("rect",{x:z.x,y:z.y,width:z.w,height:z.h,rx:5,fill:active?"#fff4db":model.zone,stroke:active?"#a34147":model.border,"stroke-opacity":active?1:.32,"stroke-width":active?1.7:.7}));
   layout.append(mapEl("text",{x:z.x+4,y:z.y+9,class:"map-zone-label","text-anchor":"start",style:"text-anchor:start"},"ABCDEF"[i]));
  }
  for(const item of sellers){
   const b=stand(item),active=item.id===s.id;
   layout.append(mapEl("rect",{x:b.x,y:b.y,width:standW-1,height:standH,rx:1.1,fill:active?"#882339":model.booth,opacity:active?1:item.zone===s.zone?.95:.7}));
  }
  layout.append(mapEl("path",{d:`M${entryX} ${entryY+3} V${bottomWalk} H${t.z.x-6} V${t.z.mid} H${t.x+(standW-1)/2} V${endY}`,class:"map-path"}));
  layout.append(mapEl("circle",{cx:t.x+(standW-1)/2,cy:t.y+standH/2,r:Math.max(2.3,(standW-1)/2),fill:"#882339",stroke:"#fff6e4","stroke-width":1.1}));
  layout.append(mapEl("path",{d:`M${entryX} ${entryY+12}v-10m-4 4 4-4 4 4`,fill:"none",stroke:"#463527","stroke-width":1.7,"stroke-linecap":"round"}));
  layout.append(mapEl("text",{x:entryX,y:entryY+25,"text-anchor":"middle",class:"map-small-label"},approvedLayout.mapEntrance));
 }
 for(const el of document.querySelectorAll("[data-pitch]"))el.setAttribute("aria-pressed",String(el.dataset.pitch===currentPitch));
}
function openSellerMap(s){
 currentSeller=s;sellerSearch.value="";results.hidden=true;$("map-outline").checked=false;paintSeller(s);
 if(visitorConfig){openCinematicSellerMap(s);return;}
 if(!map.open)map.showModal();
}
$("map-launch")?.addEventListener("click",()=>{openSellerMap(currentSeller);sellerSearch.focus();});
for(const el of document.querySelectorAll("[data-pitch]"))el.addEventListener("click",()=>{currentPitch=el.dataset.pitch;paintSeller(currentSeller);});
$("map-outline").addEventListener("change",()=>paintSeller(currentSeller));
function normalizeName(value){return value.toLowerCase().trim().replace(/[٠-٩]/g,c=>"٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/[أإآ]/g,"ا");}
sellerSearch.addEventListener("input",()=>{
 const q=normalizeName(sellerSearch.value);results.replaceChildren();results.hidden=!q;if(!q)return;
 const matches=sellers.map(s=>sampleStandById.get(s.id)??s).filter(s=>normalizeName(s.name).includes(q)||s.code.toLowerCase().includes(q)||String(s.id)===q||(s===demoSeller&&"موتيفا".includes(q)));
 for(const s of matches.slice(0,8)){
  const button=document.createElement("button");button.type="button";button.textContent=s.name+" · "+s.code;
  button.onclick=()=>{openSellerMap(s);$("map-location").setAttribute("tabindex","-1");$("map-location").focus();};results.append(button);
 }
 if(!matches.length){const p=document.createElement("p");p.textContent=approvedLayout.mapEmpty;results.append(p);}
});
sellerSearch.addEventListener("keydown",e=>{if(e.key==="Enter"&&!results.hidden){e.preventDefault();results.querySelector("button")?.click();}});
const orderInRail=sampleStands;
function addTile(s,copy){
 const el=document.createElement("button");el.type="button";el.className=s===demoSeller?"tile mooteva":"tile";
 const label=s.name, content=document.createElement("span");
 content.className="tile-content";
 function showLabel(){const fallback=document.createElement("span");fallback.className="tile-label";fallback.textContent=label;content.replaceChildren(fallback);}
 const source=s.logoSrc??(sampleLogos[s.id]&&"seller-demo/"+sampleLogos[s.id]);
 if(source){
  const img=document.createElement("img");img.className="tile-logo";img.alt="";img.draggable=false;
  img.decoding="async";img.addEventListener("error",showLabel,{once:true});img.src=new URL(source, import.meta.url).href;content.append(img);
 }else showLabel();
 el.dir=s===demoSeller?"ltr":"rtl";el.append(content);
 const [ratio]=logoSampleFit[s.sampleId]??[1,"dark"];
 const shape=bound(Math.log2(ratio),-1,1);
 el.style.setProperty("--gift-width",(shape<0?.9+shape*.16:.9+shape*.1).toFixed(3));
 el.style.setProperty("--gift-height",(shape<0?.91-shape*.07:.91-shape*.155).toFixed(3));
 el.setAttribute("aria-label",`افتح مكان ${s.name} التجريبي على خريطة البازار`);
 el.setAttribute("aria-haspopup","dialog");el.dataset.seller=String(s.id);el.dataset.copy=copy;
 if(copy!=="main"){el.tabIndex=-1;el.setAttribute("aria-hidden","true");}
 el.addEventListener("click",()=>openCinematicSellerMap(s));$("tiles").append(el);
}
const reserve=24;
orderInRail.slice(-reserve).forEach(s=>addTile(s,"before"));
orderInRail.forEach(s=>addTile(s,"main"));
orderInRail.slice(0,reserve).forEach(s=>addTile(s,"after"));
const firstMain=$("tiles").querySelector('[data-copy="main"]'),firstAfter=$("tiles").querySelector('[data-copy="after"]');
function draw(id){
 const el=$(id),s=layers[id];if(!el)return;
 Object.assign(el.style,{left:s.x+"%",top:s.y+"%",width:s.w+"%",opacity:s.o/100,zIndex:specs[id][4]});
 el.hidden=!s.v;
 if(id==="logo")el.dataset.shine=shine?"1":"0";
 if(id==="halo"){$("halo-blur").setAttribute("stdDeviation",String(soft));document.documentElement.style.setProperty("--halo-duration",time+"s");}
 if(id==="heading"){el.style.fontSize="clamp(12px,"+(s.w*8.25/70)+"cqw,68px)";}
 if(id==="map-launch"){
  const label=$("map-launch-label"),cleanLabel=searchText.trim();
  label.dir="auto";label.textContent=cleanLabel;label.hidden=!cleanLabel;el.dataset.caption=cleanLabel?"on":"off";
  el.style.setProperty("--pin-size",s.w+"cqw");
  el.style.setProperty("--search-font",searchFont+"cqw");
  el.style.setProperty("--pin-angle",pinRotation+"deg");el.dataset.pinSide=pinSide;
  el.style.width="";el.title=cleanLabel||"دوّر على بائع";
  el.setAttribute("aria-label",cleanLabel||"دوّر على بائع في خريطة البازار");
  sellerSearch.placeholder=searchHint.trim()||defaultSearchHint;
 }
 if(id==="details"){
  // Preserve the current visual size near 13.7%, but map the lower range to genuinely smaller type.
  const w=s.w;
  const size=w<13.7?.73+(w-4)*(1.74-.73)/9.7:w<30.4?1.74+(w-13.7)*(2.18-1.74)/16.7:w*.0717;
  el.style.setProperty("--details-font",size+"cqw");
 }
 if(id==="rail"){el.style.setProperty("--tile",tile+"cqw");el.style.setProperty("--gap",gap+"cqw");el.dataset.gifts=gifts?"1":"0";loopMeasureDirty=true;}
}
const reduceRollMotion=matchMedia("(prefers-reduced-motion: reduce)");
const contacts=new Set();
const resumeDelay=1800;
let drag=null,suppressClick=false,until=performance.now()+850,lastFrame=null,offset=null,lastWritten=null,cycle=null,nativeSettle=0;
function rollMode(mode){if(rail.dataset.rollMode!==mode)rail.dataset.rollMode=mode;}
function holdRail(){
 until=performance.now()+resumeDelay;offset=null;lastWritten=null;
 rollMode(autoplay?"manual":"off");
}
function getCycle(){
 if(!loopMeasureDirty&&cycle)return cycle;
 if(!rail.clientWidth)return null;
 const b=rail.getBoundingClientRect(),a=firstMain.getBoundingClientRect(),z=firstAfter.getBoundingClientRect();
 // The cover and rail are scaled for the design; scrollLeft uses unscaled CSS pixels.
 const cs=getComputedStyle(rail);
 const side=name=>parseFloat(cs[name])||0;
 const cssWidth=side("width")+(cs.boxSizing==="border-box"?0:side("paddingLeft")+side("paddingRight")+side("borderLeftWidth")+side("borderRightWidth"));
 const scale=b.width/(cssWidth||rail.offsetWidth);
 if(!(scale>0))return null;
 const start=(a.left-b.left)/scale-rail.clientLeft+rail.scrollLeft, width=(z.left-a.left)/scale;
 if(!(width>0))return null;
 loopMeasureDirty=false;cycle={start,width};
 return cycle;
}
if(typeof ResizeObserver==="function"){
 const obs=new ResizeObserver(()=>{loopMeasureDirty=true;offset=null;});
 obs.observe(rail);obs.observe($("tiles"));
}
function wrapAt(value,c){
 if(!c)return value;
 return value-Math.floor((value-c.start)/c.width)*c.width;
}
function writeRail(value){rail.scrollLeft=value;lastWritten=rail.scrollLeft;}
function settleNativeRail(){
 clearTimeout(nativeSettle);
 // Let touch/trackpad momentum finish before moving to the equivalent middle copy.
 nativeSettle=setTimeout(()=>{
  if(contacts.size||drag||rail.querySelector(":focus-visible"))return;
  const current=rail.scrollLeft, wrapped=wrapAt(current,getCycle());
  if(Math.abs(wrapped-current)>1){writeRail(wrapped);offset=null;}
 },150);
}
rail.addEventListener("pointerdown",e=>{
 suppressClick=false;contacts.add(e.pointerId);holdRail();
 if(e.pointerType!=="mouse"||e.button!==0||!e.isPrimary)return;
 const rendered=rail.getBoundingClientRect().width;
 const scale=rail.offsetWidth&&rendered?rendered/rail.offsetWidth:1;
 drag={id:e.pointerId,x:e.clientX,start:rail.scrollLeft,scale,moved:false};
},{passive:true});
rail.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved&&Math.abs(e.clientX-drag.x)<6)return;
 if(!drag.moved){drag.moved=true;suppressClick=true;rail.setPointerCapture(e.pointerId);rail.classList.add("drag");}
 const wanted=drag.start+(drag.x-e.clientX)/drag.scale, shifted=wrapAt(wanted,getCycle());
 if(shifted!==wanted)drag.start+=shifted-wanted;
 holdRail();writeRail(shifted);
});
for(const type of ["pointerup","pointercancel","lostpointercapture"])window.addEventListener(type,e=>{
 if(contacts.delete(e.pointerId)){holdRail();settleNativeRail();}
 if(drag?.id===e.pointerId){drag=null;rail.classList.remove("drag");}
});
window.addEventListener("blur",()=>{contacts.clear();drag=null;rail.classList.remove("drag");holdRail();});
rail.addEventListener("scroll",()=>{
 if(lastWritten===null||Math.abs(rail.scrollLeft-lastWritten)>1){holdRail();settleNativeRail();}
},{passive:true});
rail.addEventListener("wheel",holdRail,{passive:true});
map.addEventListener("close",holdRail);
rail.addEventListener("click",e=>{if(suppressClick&&e.detail>0){e.preventDefault();e.stopImmediatePropagation();}},true);
rail.addEventListener("keydown",e=>{if(!["ArrowLeft","ArrowRight"].includes(e.key))return;e.preventDefault();holdRail();rail.scrollBy({left:(e.key==="ArrowRight"?1:-1)*rail.clientWidth*.55});});
let railVisible=!visitorConfig;
if(visitorConfig){
 if(typeof IntersectionObserver==="function")new IntersectionObserver(([entry])=>{railVisible=entry.isIntersecting;},{threshold:.06}).observe(rail);
 else railVisible=true;
}
function animateRail(now){
 const dt=lastFrame===null?0:Math.min(.06,(now-lastFrame)/1000);
 lastFrame=now;
 const c=getCycle();
 if(loopPending&&c){writeRail(c.start);loopPending=false;}
 const idle=!!c&&railVisible&&(!visitorConfig||!!$("main")?.dataset.revealed&&!document.querySelector("dialog[open]"))&&!contacts.size&&!map.open&&!document.hidden&&!rail.hidden&&now>=until&&!rail.matches(":focus-visible")&&!rail.querySelector(":focus-visible");
 if(!idle){
  rollMode(!autoplay||reduceRollMotion.matches?"off":"manual");offset=null;
 }else if(!autoplay||reduceRollMotion.matches){
  const next=wrapAt(rail.scrollLeft,c);if(Math.abs(next-rail.scrollLeft)>2)writeRail(next);
  rollMode("off");offset=null;
 }else{
  offset=wrapAt((offset??rail.scrollLeft)+bound(rail.clientWidth*.077,15,28)*dt,c);
  if(Math.abs(Math.round(offset)-rail.scrollLeft)>.49)writeRail(offset);
  rollMode("auto");
 }
 requestAnimationFrame(animateRail);
}
requestAnimationFrame(animateRail);
order.forEach(draw);

// Approved visitor layout, exported from the Sameha editor on 10 December.
const approvedLayout={
 "pressButtonScale": 162,
 "pressSize": 14.5,
 "hintFont": 14.5,
 "hintShiftX": 88,
 "hintShiftY": -50,
 "wheelShiftX": 0,
 "wheelShiftY": 58,
 "social-captionShiftX": 3,
 "social-captionShiftY": 9,
 "social-iconsShiftX": 1,
 "social-iconsShiftY": 25,
 "heading.x": 27.1,
 "heading.y": 64.7,
 "rail.x": 17,
 "rail.y": 70.9,
 "map-launch.x": 20.6,
 "map-launch.y": 96.9,
 "searchText": "أو  دوس هنا و إوصل للبائع أسرع",
 "searchFont": 3.7,
 "pinRotation": -42,
 "winter-audio-toggle.x": 6.1,
 "winter-audio-toggle.y": 12.2,
 "social-igShiftX": -27,
 "social-igShiftY": -28,
 "social-ttShiftX": -3,
 "social-ttShiftY": 11,
 "social-fbShiftX": -1,
 "social-fbShiftY": -15,
 "socialFont": 19,
 "wheelH": 54,
 "wheelSize": 34,
 "wheelMeta": "",
 "wheelLabel": "Gift Wheel",
 "wheel-iconShiftX": -176,
 "wheel-iconShiftY": -2,
 "wheel-iconScale": 180,
 "wheel-captionShiftX": 29,
 "wheel-captionShiftY": -1,
 "wheelWidth": 68,
 "social-captionScale": 90,
 "socialShiftX": 0,
 "socialShiftY": 88,
 "socialScale": 95,
 "socialGap": 3,
 "contentSpace": 60,
 "heading.w": 98.1,
 "sellerHeading": "Sellers",
 "hintText": "إضغط على لوجو البراند و إوصلّه أسرع",
 "mapClose": "Close × ",
 "mapEmpty": "مفيش نتيجة  -  جرّب الاسم أو رقم زي B07.",
 "mapDirections": "في النموذج ده ... الخط المنقّط بيوضّح المسار لحد منطقة {zone}، وبعدين للستاند {stand}.",
 "mapEntrance": "مدخل البازار ( تجريبي ) ",
 "mapPitchDark": "أرض 2",
 "mapPitchLight": "أرض ملعب هلنان ",
 "mapSearchPlaceholder": "إبحث عن البراند اللى بتدور عليه  و إوصل ليه أسرع",
 "play-stickerScale": 155,
 "play-stickerShiftY": -45,
 "play-stickerShiftX": 0,
 "footerSize": 8,
 "footerStudioFont": 11.5,
 "footerHeight": 154,
 "footerTextBottom": 25,
 "footerTextGap": 9,
 "footerShiftX": 1,
 "footerShiftY": 20,
 "footerScale": 128,
 "footerWidth": 100,
 "map-launch.w": 9.9,
 "logo.w": 51.5,
 "logo.x": 28.4,
 "logo.y": 2.5,
 "event.x": 24.2,
 "event.y": 18.9,
 "hashtag.x": 48.8,
 "hashtag.y": 57.3,
 "hashtag.w": 45.6,
 "details.x": 30.2,
 "details.y": 22.8,
 "details.w": 38.5,
 "greeting.x": 39,
 "greeting.y": 28,
 "footer-captionShiftX": 0,
 "footer-captionShiftY": -7,
 "footer-studioShiftX": 0,
 "footer-studioShiftY": -17,
 "stickerAnchorY": 85,
 "footerStudioText": "MOOteva Transit",
 "footer-studioScale": 97,
 "footerLabel": "Powered By",
 "footer-captionScale": 62,
 "socialTitle": "Follow Sameha’s Mart",
 "bannerWidth": 274,
 "bannerHeight": 74,
 "wheel-captionScale": 97,
 "hashtagArtFont": 4.9,
 "wheelScale": 139
};
function installApprovedLayout(a){
 const q=s=>document.querySelector(s);
 const css=document.createElement('style');
 css.id='sameha-approved-layout';
 css.textContent=`
 #intro .scene #press{width:calc(11.4% * ${a.pressButtonScale/100});height:calc(12% * ${a.pressButtonScale/100});min-width:calc(64px * ${a.pressButtonScale/100});min-height:calc(48px * ${a.pressButtonScale/100})}
 #intro #press span{font-size:clamp(23px,4.8vmin,30px);font-weight:400;letter-spacing:.01em;color:#f9ebdf}
 #main.winter-main #greeting[data-art="gold"]{filter:brightness(1.10) saturate(.71) sepia(.15) hue-rotate(-11deg) drop-shadow(0 1px 1px #451217)}
 #sameha-gate-pill{transform-box:view-box;transform-origin:50% 50%;transform:scale(${a.pressButtonScale/100})}
 #main .visitor-cover{container-type:inline-size;overflow:visible}
 #main #map-launch{display:none!important}
 #main #seller-map-hint{position:relative;z-index:4;width:min(63%,225px);max-width:100%;font:750 clamp(9px,3.15vw,${a.hintFont}px)/1.3 SamehaCairo,Cairo,sans-serif;text-align:right;white-space:nowrap;translate:calc(clamp(4px,calc(100vw - 304px),${a.hintShiftX}px) + clamp(6px,calc((min(100vw,430px) - 384px)*.5),14px)) ${a.hintShiftY}px}
 #main.winter-main #winter-audio-toggle{position:absolute;z-index:25;display:grid;place-items:center;border:0;background:none;color:#ffe5b6;padding:0;width:44px;height:44px;border-radius:0;box-shadow:none}
 #winter-audio-toggle svg{width:26px;height:26px;overflow:visible;filter:drop-shadow(0 1px 2px #261015b0)}
 #winter-audio-toggle .audio-slash,#winter-audio-toggle[aria-pressed=true] .audio-waves{display:none}
 #winter-audio-toggle[aria-pressed=true] .audio-slash{display:initial}
 #main.winter-main .es-stack{position:relative;width:${a.wheelWidth}%;margin-top:${a.contentSpace}px}
 #main.winter-main .es-stack .gg-portal{height:${a.wheelH}px;translate:${a.wheelShiftX}px ${a.wheelShiftY}px;scale:${a.wheelScale/100};
   position:relative;isolation:isolate;border-color:#efca858f;
   background:radial-gradient(ellipse at 50% 110%,#315e4a61,transparent 75%),linear-gradient(90deg,#122d2866,#233a2c36 48%,#122d2866);
   box-shadow:inset 0 1px 0 #ffe0a127,0 7px 18px #16060f47}
 #main.winter-main .es-stack .gg-portal::before{content:"";position:absolute;inset:3px;border-radius:6px;border-block:1px solid #efca8540;pointer-events:none;z-index:-1}
 #main.winter-main .es-stack .gg-portal::after{content:"";position:absolute;inset-inline-end:11px;top:50%;width:6px;height:6px;translate:0 -50%;rotate:45deg;border:1px solid #eccc83a8;pointer-events:none;z-index:-1}
 #main.winter-main .gg-portal .es-row-label{font-size:clamp(23px,8vw,${a.wheelSize}px);translate:${a['wheel-captionShiftX']}px ${a['wheel-captionShiftY']}px;scale:${a['wheel-captionScale']/100};white-space:nowrap}
 #main.winter-main .gg-portal-medallion{translate:clamp(${a['wheel-iconShiftX']}px,calc(-65.3vw + 59px),-120px) ${a['wheel-iconShiftY']}px;scale:${a['wheel-iconScale']/100};pointer-events:none}
 #main.winter-main .main-wrap{position:relative;overflow-x:clip}
 #main.winter-main #play-win-sticker{position:absolute;top:${a.stickerAnchorY}px;translate:${a['play-stickerShiftX']}px ${a['play-stickerShiftY']}px;scale:${a['play-stickerScale']/100};inset-inline:0;margin-inline:auto;z-index:8;width:min(${a.bannerWidth}px,calc((100vw - 18px) / ${a['play-stickerScale']/100}));display:block;height:${a.bannerHeight}px;object-fit:fill;pointer-events:none;transform:translateY(-100%)}
 #main.winter-main .es-social{translate:${a.socialShiftX}px ${a.socialShiftY}px;scale:${a.socialScale/100}}
 #main.winter-main .es-social h2{font-size:${a.socialFont}px;translate:${a['social-captionShiftX']}px ${a['social-captionShiftY']}px;scale:${a['social-captionScale']/100}}
 #main.winter-main .es-social #es-social-links{gap:${a.socialGap}px;translate:${a['social-iconsShiftX']}px ${a['social-iconsShiftY']}px}
 #es-social-links a[href*="instagram"]{translate:${a['social-igShiftX']}px ${a['social-igShiftY']}px}
 #es-social-links a[href*="tiktok"]{translate:${a['social-ttShiftX']}px ${a['social-ttShiftY']}px}
 #main.winter-main nav.es-social #es-social-links{gap:${a.socialGap+12}px!important;translate:${a['social-iconsShiftX']}px ${a['social-iconsShiftY']}px!important}
 #main.winter-main nav.es-social #es-social-links a.es-social-badge[href*="instagram"]{translate:${a['social-igShiftX']}px ${a['social-igShiftY']}px!important}
 #main.winter-main nav.es-social #es-social-links a.es-social-badge[href*="tiktok"]{translate:${a['social-ttShiftX']}px ${a['social-ttShiftY']}px!important}
 #main.winter-main nav.es-social #es-social-links a.es-social-badge[href*="facebook"]{translate:${a['social-fbShiftX']}px ${a['social-fbShiftY']}px!important}
 #main.winter-main .es-footer-surface{
   width:auto;margin-inline:calc(-1 * clamp(15px,4vw,60px) + (100% - ${a.footerWidth}%) / 2);
   min-height:${a.footerHeight}px;translate:${a.footerShiftX}px ${a.footerShiftY}px;scale:1 ${a.footerScale/100}
 }
 @media(min-width:431px){#main.winter-main .es-footer-surface{margin-inline:-17px}}
 #main.winter-main .es-footer-surface .site-footer{padding-bottom:${a.footerTextBottom}px;gap:${a.footerTextGap}px;scale:${a.footerScale/100} 1}
 #main.winter-main .es-footer-surface .footer-powered{font-size:${a.footerSize}px;translate:${a['footer-captionShiftX']}px ${a['footer-captionShiftY']}px;scale:${a['footer-captionScale']/100}}
 #main.winter-main .es-footer-surface .mooteva-link{font-size:${a.footerStudioFont}px;translate:${a['footer-studioShiftX']}px ${a['footer-studioShiftY']}px;scale:${a['footer-studioScale']/100}}
 #main.winter-main .es-footer-surface .mooteva-link span{font-size:inherit}
 `;
 document.head.append(css);
 const gate=q('#gate-visual');
 const pill=document.createElementNS('http://www.w3.org/2000/svg','g');pill.id='sameha-gate-pill';pill.append(...Array.from(gate.children).slice(1));gate.append(pill);
 for(const id of ['heading','rail','winter-audio-toggle','logo','event','hashtag','details','greeting']){
  const el=$(id);
  if(Number.isFinite(a[id+'.x']))el.style.left=a[id+'.x']+'%';
  if(Number.isFinite(a[id+'.y']))el.style.top=a[id+'.y']+'%';
  if(Number.isFinite(a[id+'.w'])&&!['map-launch','details'].includes(id))el.style.width=a[id+'.w']+'%';
 }
 if(Number.isFinite(a.hashtagArtFont))$('hashtag').style.setProperty('--artist-font',a.hashtagArtFont+'cqw');
 if(Number.isFinite(a['details.w']))$('details').style.setProperty('--details-font',a['details.w']*.0717+'cqw');
 const title=$('heading');title.style.width=a['heading.w']+'%';title.style.fontSize='clamp(12px,'+(a['heading.w']*8.25/70)+'cqw,68px)';const lettering=Array.from(title.childNodes).find(n=>n.nodeType===Node.TEXT_NODE&&n.textContent.trim());if(lettering)lettering.textContent=a.sellerHeading;
 const cover=q('.visitor-cover');
 $('map-launch')?.remove();
 const hint=q('.box-sample-note');hint.id='seller-map-hint';hint.textContent=a.hintText;hint.dir='rtl';$('rail').setAttribute('aria-describedby',hint.id);
 const sound=$('winter-audio-toggle'), oldButton=sound.onclick, oldControls=sound.parentElement;
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [key,value] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.9','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',focusable:'false'}))svg.setAttribute(key,value);
 for(const [cls,shape] of [['audio-speaker','M3 9v6h4l5 4V5L7 9H3Z'],['audio-waves','M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13'],['audio-slash','M3 21 21 3']]){
  const path=document.createElementNS(svg.namespaceURI,'path');path.setAttribute('class',cls);path.setAttribute('d',shape);svg.append(path);
 }
 function displaySound(){
  sound.replaceChildren(svg);sound.setAttribute('aria-label',sound.getAttribute('aria-pressed')==='true'?'شغّل المزيكا':'اكتم المزيكا');
 }
 cover.append(sound);if(!oldControls.childElementCount)oldControls.hidden=true;
 displaySound();sound.onclick=function(e){oldButton?.call(sound,e);displaySound();};
 const wheel=q('.gg-portal'), wheelLabel=q('.gg-portal .es-row-label');
 wheelLabel.textContent=a.wheelLabel;wheelLabel.lang='en';wheel.setAttribute('aria-label',a.wheelLabel);
 q('.gg-portal .es-row-meta').textContent=a.wheelMeta;
 const art=document.createElement('img');art.id='play-win-sticker';art.src=new URL('sameha-play-win-sticker.webp',import.meta.url).href;art.alt='';art.width=900;art.height=300;art.decoding='async';
 q('.es-stack').prepend(art);
 const social=q('.es-social h2');social.textContent=a.socialTitle;social.lang='en';social.dir='ltr';
 q('.footer-powered').textContent=a.footerLabel;
 q('.mooteva-link').textContent=a.footerStudioText;
 q('.gg-source-note').hidden=true;
 q('#bazaar-map form button').textContent=a.mapClose;
 q('[data-pitch="light"]').textContent=a.mapPitchLight;q('[data-pitch="dark"]').textContent=a.mapPitchDark;
 sellerSearch.placeholder=a.mapSearchPlaceholder;
}
if(visitorConfig)installApprovedLayout(approvedLayout);

/* The production page exposes only the cinematic map. */
if(visitorConfig){map.remove();}else{
const cinematicMapLink=document.createElement("a");
cinematicMapLink.textContent="جرّب خريطة ليلة كسارة البندق";
Object.assign(cinematicMapLink.style,{display:"inline-block",marginBlock:"0 12px",padding:"10px 14px",borderRadius:"10px",background:"#ffe6b1",color:"#421a2b",fontWeight:"800",textDecoration:"underline"});
const currentCinematicMap=()=>{
 const url=new URL("../bazaar-map.html",import.meta.url);
 url.searchParams.set("stand",currentSeller.code);
 if(currentSeller.sampleId)url.searchParams.set("sample",String(currentSeller.sampleId));
 url.searchParams.set("v","nutcracker-map-dec11");
 cinematicMapLink.href=url.href;
};
currentCinematicMap();
cinematicMapLink.addEventListener("focus",currentCinematicMap);
cinematicMapLink.addEventListener("pointerdown",currentCinematicMap);
map.querySelector(".map-top").after(cinematicMapLink);
}

/* Seller logos go straight to the cinematic map and the selected booth. */
const sellerMapPreview=document.createElement("dialog");
sellerMapPreview.className="seller-map-preview";
const sellerMapGlass=document.createElement("style");
sellerMapGlass.textContent=".seller-map-preview::backdrop{background:rgba(13,9,17,.73);backdrop-filter:blur(8px) brightness(.72)}";
document.head.append(sellerMapGlass);
sellerMapPreview.setAttribute("aria-labelledby","seller-map-preview-title");
Object.assign(sellerMapPreview.style,{width:"min(calc(100% - 24px), 830px)",maxHeight:"90dvh",padding:"0",margin:"auto",background:"rgba(20,14,23,.84)",backdropFilter:"blur(12px)",color:"#fff2db",border:"1px solid #c8916b",borderRadius:"16px",overflow:"hidden"});
const sellerMapHeading=document.createElement("h2");
sellerMapHeading.id="seller-map-preview-title";
sellerMapHeading.textContent="Mini Map Sameha’s Mart";
sellerMapHeading.lang="en";sellerMapHeading.dir="ltr";
Object.assign(sellerMapHeading.style,{margin:"0",fontSize:"1.05rem"});
const closeSellerMap=document.createElement("button");
closeSellerMap.type="button";closeSellerMap.autofocus=true;
closeSellerMap.textContent="Close ×";closeSellerMap.dir="ltr";
Object.assign(closeSellerMap.style,{minHeight:"40px",padding:"5px 12px",border:"1px solid #d5a16d",borderRadius:"10px",color:"#fff2db",background:"#442636",cursor:"pointer",font:"inherit"});
closeSellerMap.addEventListener("click",()=>sellerMapPreview.close());
const sellerMapBar=document.createElement("div");
Object.assign(sellerMapBar.style,{display:"flex",alignItems:"center",justifyContent:"space-between",gap:"12px",padding:"8px 12px"});
sellerMapBar.append(sellerMapHeading,closeSellerMap);
const sellerMapFrame=document.createElement("iframe");
sellerMapFrame.title="خريطة داخل البازار";
Object.assign(sellerMapFrame.style,{width:"100%",height:"min(76dvh, 740px)",display:"block",border:"0"});
sellerMapPreview.append(sellerMapBar,sellerMapFrame);
sellerMapPreview.addEventListener("close",()=>sellerMapFrame.removeAttribute("src"));
document.body.append(sellerMapPreview);
function openCinematicSellerMap(s){
 const url=new URL("../bazaar-map.html",import.meta.url);
 url.searchParams.set("stand",s.code);
 if(s.sampleId)url.searchParams.set("sample",String(s.sampleId));
 url.searchParams.set("embedded","1");
 url.searchParams.set("v","nutcracker-map-2");
 sellerMapFrame.src=url.href;
 if(!sellerMapPreview.open)sellerMapPreview.showModal();
}

/* Intro entry label shares the typography of the visible social heading. */
const introEntryButton=document.getElementById("press");
const introEntryLabel=introEntryButton?.querySelector("span");
const introSocialHeading=document.querySelector("#main .es-social h2");
if(introEntryLabel && introSocialHeading){
 const followType=getComputedStyle(introSocialHeading);
 introEntryLabel.textContent="Enter";
 introEntryLabel.lang="en";
 Object.assign(introEntryLabel.style,{
  fontFamily:followType.fontFamily,
  fontStyle:followType.fontStyle,
  fontWeight:followType.fontWeight,
  letterSpacing:followType.letterSpacing,
  textTransform:"none"
 });
 introEntryButton.setAttribute("aria-label","دخول | Enter");
}

// Approved 11 December owner layout; scope this release to the visitor page.
if (visitorConfig && document.querySelector('#main #sellers-stage')) (()=>{
 const main=document.getElementById('main');
 const st=document.createElement('style');st.id='sameha-approved-dec11';st.textContent="\n:root{--sameha-layout-vw:min(100vw,430px)}\n#main.winter-main{overflow-x:clip;overflow-y:visible;padding-bottom:0}\n#main.winter-main :is(#sellers-stage,.visitor-cover,.main-wrap){overflow:visible!important;z-index:auto!important;isolation:auto!important}\n#main.winter-main #sellers-stage{background:transparent!important}\n#main.winter-main #sellers-stage #floor{mask-image:linear-gradient(#000 52%,#0000 69%)}\n#main.winter-main .visitor-cover::before{\n content:\"\";position:absolute;z-index:0;pointer-events:none;top:53.5%;left:0;right:0;bottom:calc(-1 * clamp(70px,calc(var(--sameha-layout-vw)*.21),120px));\n background:url(\"./sellers-polish/floor.webp\") center 85% / 100% 270% no-repeat;\n mask-image:linear-gradient(#0000 0%,#000 12%),radial-gradient(ellipse 83% 100% at 50% -4%,#000 67%,#0000 100%);mask-composite:intersect\n}\n#main.winter-main #play-win-sticker{width:clamp(132px,calc(var(--sameha-layout-vw)*.37),166px)!important}\n#main.winter-main [data-sameha-dec11-depth=\"front\"]{z-index:90!important}\n#main.winter-main [data-sameha-dec11-depth=\"back\"]{z-index:-1!important}\n\n/* Visitor footer: keep the game reserve in flow and end the page on snow. */\n#main.winter-main{padding-bottom:0!important}\n#main.winter-main .main-wrap{padding-block-end:0!important;margin-block-end:0!important}\n#main.winter-main nav.es-social{margin-block-start:464px;translate:none;scale:none;gap:6px;padding-block:24px 0}\n#main.winter-main nav.es-social h2{margin-inline:auto;translate:none;scale:.92}\n#main.winter-main nav.es-social #es-social-links{\n  justify-content:center;align-items:center;gap:12px!important;translate:none!important\n}\n#main.winter-main nav.es-social #es-social-links a.es-social-badge[href]{\n  translate:none!important;scale:none;width:46px;height:46px;flex:0 0 46px;\n  border-radius:50%;border:1px solid #e5ba72b8!important;background:rgba(34,16,25,.58)!important\n}\n#main.winter-main nav.es-social #es-social-links a.es-social-badge[href]:is(:hover,:focus-visible){background:rgba(58,29,34,.72)!important}\n#main.winter-main nav.es-social #es-social-links a.es-social-badge svg{width:25px;height:25px}\n#main.winter-main .es-footer-surface{\n  width:var(--sameha-layout-vw);max-width:none;\n  margin:36px calc((100% - var(--sameha-layout-vw)) / 2) 0;margin-block-end:0!important;\n  min-height:clamp(176px,45vw,198px);translate:none;scale:none\n}\n#main.winter-main .es-footer-surface .site-footer{\n  translate:none;scale:none;gap:4px;padding-bottom:clamp(28px,8vw,38px)\n}\n#main.winter-main .es-footer-surface :is(.footer-powered,.mooteva-link){translate:none;scale:none}\n#main.winter-main .es-footer-surface .mooteva-link{font-size:14px}\n";document.head.append(st);
 const intro={"#gate-visual > rect:nth-of-type(1)":{"style":{"scale":"0.971 0.971","transform-box":"fill-box","transform-origin":"center"}},"#press > svg:nth-of-type(1) > path:nth-of-type(1)":{"style":{"scale":"0.763 0.763","transform-box":"fill-box","transform-origin":"center"}},"#press > i:nth-of-type(1)":{"style":{"scale":"0.904 0.904"}},"#press":{"style":{"scale":"0.846 0.846"},"x":-10,"y":-25}};
 const page={"#play-win-sticker":{"style":{"scale":"1.306 1.306"},"x":-1,"y":154},"#seller-map-hint":{"style":{"scale":"1.122 1.122"},"x":-17,"y":37},"#rail":{"style":{"scale":"1.529 1.529"},"x":139,"y":35},"#floor":{"style":{"scale":"1.751 1.751"},"x":70,"y":-177,"depth":"back"},"#sellers-stage":{"style":{"scale":"0.591 0.591"},"x":-37,"y":-87,"depth":"back"},".visitor-cover":{"style":{},"x":-1,"y":190},"#greeting":{"style":{"scale":"1.78 1.78"},"x":98,"y":-158},"#winter-audio-toggle":{"style":{},"x":-13,"y":-108},"#logo":{"style":{"scale":"1.884 1.884"},"x":38,"y":-312},"#event":{"style":{"scale":"1.646 1.646"},"x":34,"y":-258},"#details":{"style":{"scale":"1.723 1.723"},"x":30,"y":-237},"#hashtag":{"style":{"scale":"1.654 1.654"},"x":108,"y":-61},"#character":{"style":{"scale":"1.62 1.62"},"x":-13,"y":-31,"depth":"front"},"#heading":{"style":{"scale":"1.77 1.77","opacity":"100","z-index":"1"},"x":127,"y":-26,"depth":"front"},".es-row-label":{"style":{"scale":"0.867 0.867"},"x":4,"y":1},".gg-portal":{"style":{},"x":0,"y":160}};
 const mount=(values)=>{for(const [sel,v] of Object.entries(values)){
   const e=document.querySelector(sel);if(!e)continue;
   const cs=getComputedStyle(e), t=cs.translate;
   if(v.depth){e.dataset.samehaDec11Depth=v.depth;if(cs.position==='static')e.style.position='relative';}
   for(const [name,value] of Object.entries(v.style))e.style.setProperty(name,value,'important');
   if(v.x!==undefined||v.y!==undefined){const [x='0px',y='0px']=(t==='none'?'0px 0px':t).split(/\s+(?![^(]*\))/);e.style.setProperty('translate',`calc(${x} + ${v.x||0}px) calc(${y} + ${v.y||0}px)`,'important');}
 }};
 mount(intro);
 let mounted=false;
 const ready=()=>{if(!mounted&&main.classList.contains('winter-main')){mounted=true;mount(page);}};
 new MutationObserver(ready).observe(main,{attributes:true,attributeFilter:['class']});
 ready();
})();
