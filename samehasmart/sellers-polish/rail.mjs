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
 $("map-directions").textContent="في النموذج ده، الخط المنقّط بيوضّح المسار لحد منطقة "+"ABCDEF"[s.zone]+"، وبعدين للستاند "+s.code+".";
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
  layout.append(mapEl("text",{x:entryX,y:entryY+25,"text-anchor":"middle",class:"map-small-label"},"المدخل التجريبي"));
 }
 for(const el of document.querySelectorAll("[data-pitch]"))el.setAttribute("aria-pressed",String(el.dataset.pitch===currentPitch));
}
function openSellerMap(s){
 currentSeller=s;sellerSearch.value="";results.hidden=true;$("map-outline").checked=false;paintSeller(s);
 if(!map.open)map.showModal();
}
$("map-launch").addEventListener("click",()=>{openSellerMap(currentSeller);sellerSearch.focus();});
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
 if(!matches.length){const p=document.createElement("p");p.textContent="مفيش نتيجة. جرّب الاسم أو رقم زي B07.";results.append(p);}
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
 el.addEventListener("click",()=>openSellerMap(s));$("tiles").append(el);
}
const reserve=24;
orderInRail.slice(-reserve).forEach(s=>addTile(s,"before"));
orderInRail.forEach(s=>addTile(s,"main"));
orderInRail.slice(0,reserve).forEach(s=>addTile(s,"after"));
const firstMain=$("tiles").querySelector('[data-copy="main"]'),firstAfter=$("tiles").querySelector('[data-copy="after"]');
function draw(id){
 const el=$(id),s=layers[id];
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
let drag=null,suppressClick=false,until=performance.now()+850,lastFrame=null,offset=null,lastWritten=null,cycle=null;
function rollMode(mode){if(rail.dataset.rollMode!==mode)rail.dataset.rollMode=mode;}
function holdRail(){
 until=performance.now()+resumeDelay;offset=null;lastWritten=null;
 rollMode(autoplay?"manual":"off");
}
function getCycle(){
 if(!loopMeasureDirty&&cycle)return cycle;
 if(!rail.clientWidth)return null;
 const b=rail.getBoundingClientRect(),a=firstMain.getBoundingClientRect(),z=firstAfter.getBoundingClientRect();
 const start=a.left-b.left-rail.clientLeft+rail.scrollLeft, width=z.left-a.left;
 if(width<=0)return null;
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
function writeRail(value){rail.scrollLeft=Math.round(value);lastWritten=rail.scrollLeft;}
rail.addEventListener("pointerdown",e=>{
 suppressClick=false;contacts.add(e.pointerId);holdRail();
 if(e.pointerType!=="mouse"||e.button!==0||!e.isPrimary)return;
 drag={id:e.pointerId,x:e.clientX,start:rail.scrollLeft,moved:false};
},{passive:true});
rail.addEventListener("pointermove",e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.moved&&Math.abs(e.clientX-drag.x)<6)return;
 if(!drag.moved){drag.moved=true;suppressClick=true;rail.setPointerCapture(e.pointerId);rail.classList.add("drag");}
 const wanted=drag.start+drag.x-e.clientX, shifted=wrapAt(wanted,getCycle());
 if(shifted!==wanted)drag.start+=shifted-wanted;
 rail.scrollLeft=shifted;holdRail();
});
for(const type of ["pointerup","pointercancel","lostpointercapture"])window.addEventListener(type,e=>{
 if(contacts.delete(e.pointerId))holdRail();
 if(drag?.id===e.pointerId){drag=null;rail.classList.remove("drag");}
});
window.addEventListener("blur",()=>{contacts.clear();drag=null;rail.classList.remove("drag");holdRail();});
rail.addEventListener("scroll",()=>{if(lastWritten===null||Math.abs(rail.scrollLeft-lastWritten)>1)holdRail();},{passive:true});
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
  offset=wrapAt((offset??rail.scrollLeft)+bound(rail.clientWidth*.067,13,24)*dt,c);
  if(Math.abs(Math.round(offset)-rail.scrollLeft)>.49)writeRail(offset);
  rollMode("auto");
 }
 requestAnimationFrame(animateRail);
}
requestAnimationFrame(animateRail);
order.forEach(draw);
