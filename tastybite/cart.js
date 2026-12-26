"use strict";
(() => {
const $=id=>document.getElementById(id);
const cart=new Map(),catalog=new Map();
const session=window.TastySession;
let createdAt=0,lastReminder=0,reminderTimer=0,reminder=null;
const signature=it=>JSON.stringify([it.name,it.category,it.sub,it.variant,it.price]);
function writeCart(){
 if(!cart.size){createdAt=0;lastReminder=0;session.remove("cart");hideReminder();return}
 if(!session.fresh(createdAt,session.DAY)){createdAt=Date.now();lastReminder=createdAt}
 session.write("cart",{createdAt,lastReminder,items:[...cart].map(([id,qty])=>({id,qty,signature:signature(catalog.get(id))})),method:method()});
}
function readCart(){
 const stored=session.read("cart");cart.clear();createdAt=0;lastReminder=0;
 if(!stored||!session.fresh(stored.createdAt,session.DAY)||!Array.isArray(stored.items)){if(stored)session.remove("cart");return}
 for(const row of stored.items){
  if(!row||!Number.isInteger(row.qty)||row.qty<=0||row.qty>20)continue;
  // Do not restore a stale ID to a different product or price.
  let item=catalog.get(String(row.id));
  if(!item||signature(item)!==row.signature)item=[...catalog.values()].find(it=>signature(it)===row.signature);
  if(item)cart.set(item.key,Math.min(20,(cart.get(item.key)||0)+row.qty));
 }
 if(!cart.size){session.remove("cart");return}
 createdAt=stored.createdAt;lastReminder=Number.isFinite(stored.lastReminder)&&stored.lastReminder>=createdAt&&stored.lastReminder<=Date.now()?stored.lastReminder:createdAt;
 if(stored.method==="pickup"||stored.method==="delivery"){const radio=document.querySelector('input[name="method"][value="'+stored.method+'"]');if(radio)radio.checked=true;}
}
function hideReminder(){if(reminder)reminder.hidden=true;clearTimeout(reminderTimer)}
function checkCart(){
 const before=JSON.stringify([...cart]),had=cart.size,oldMethod=method();
 readCart();
 const changed=before!==JSON.stringify([...cart])||oldMethod!==method();
 if(changed){if($("cart-dialog").open&&!$("review-stage").hidden)toggleReview(false);render()}

 if(!cart.size){hideReminder();if(had&&$("cart-dialog").open)close();return}
 if(document.hidden||!document.documentElement.dataset.layoutReady||document.querySelector('dialog[open]')||(window.parent!==window&&window.parent.document.documentElement.dataset.introPhase!=='done'))return;
 if(Date.now()-lastReminder<session.HOUR)return;
 lastReminder=Date.now();writeCart();
 if(!reminder){
  reminder=node("aside",undefined,"cart-return-note");reminder.dataset.uiControl="";reminder.setAttribute("role","status");
  const caption=node("span","طلبك لسه محفوظ، كمّل الأوردر!");
  const action=node("button","كمّل الأوردر"),dismiss=node("button","×");
  action.type=dismiss.type="button";dismiss.setAttribute("aria-label","إغلاق التذكير");
  reminder.append(caption,action,dismiss);
  reminder.style.cssText="position:fixed;bottom:calc(80px + env(safe-area-inset-bottom));left:12px;right:12px;max-width:430px;margin:auto;z-index:1000;display:flex;align-items:center;gap:9px;background:#fff3db;color:#b40d16;border:2px solid #b40d16;border-radius:18px;padding:12px;box-shadow:0 5px 16px #3005;font:700 15px Cairo,Arial";
  action.style.cssText="border:0;border-radius:14px;background:#b40d16;color:#fff;padding:8px;white-space:nowrap";
  dismiss.style.cssText="border:0;background:transparent;color:#b40d16;font-size:24px";
  action.onclick=()=>{hideReminder();open(true)};dismiss.onclick=hideReminder;
  document.body.append(reminder);
 }
 reminder.hidden=false;reminderTimer=setTimeout(hideReminder,12000);
}
window.addEventListener("storage",e=>{if(e.key==="tastybite:v1:cart"||e.key===null)checkCart()});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)checkCart()});
window.addEventListener("pageshow",checkCart);
window.addEventListener("focus",checkCart);
setInterval(checkCart,30000);
let receiptFile=null,receiptText="",receiptUrl=null,receiptGeneration=0;
const bagSvg='<svg class="bag-symbol" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10h20l3 18H3L6 10Z"/><path d="M11 12V8a5 5 0 0 1 10 0v4"/></svg>';
const phoneSvg='<svg class="phone-symbol" viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 2.5c.7-.5 1.7-.3 2.1.5l2.2 4.2c.3.7.1 1.5-.4 2l-1.6 1.4c1.2 2.2 3 4 5.2 5.2l1.4-1.6c.5-.6 1.3-.7 2-.4l4.2 2.2c.8.4 1 1.4.5 2.1l-1.7 2.4c-.6.9-1.7 1.3-2.7 1.1C9.9 20 4 14.1 2.4 6.2c-.2-1 .2-2.1 1.1-2.7Z"/></svg>';
const buttonPrices=[...document.querySelectorAll(".dish .add-price")];
const format=n=>new Intl.NumberFormat("ar-EG").format(n)+" جنيه";
let count=0;
let accountMode=true;
for(const [index,button] of buttonPrices.entries()){
 const dish=button.closest(".dish"),cat=dish.closest(".cat"),sub=dish.closest(".menu-sub");
 const item={key:String(index),name:dish.querySelector("h5").textContent.trim(),category:cat.querySelector("h3").textContent.trim(),sub:sub.querySelector("h4")?.textContent.trim()||"",variant:button.querySelector("small")?.textContent.trim()||"",price:Number(button.querySelector("bdi").textContent.trim())};
 if(!Number.isInteger(item.price)||item.price<=0){button.disabled=true;continue}
 catalog.set(item.key,item);button.dataset.key=item.key;
 button.setAttribute("aria-label","أضف "+item.name+(item.variant?" "+item.variant:"")+"، "+format(item.price));
 const add=(source)=>{
  const result=change(item.key,1);if(!result)return;
  if(!result.changed){$("cart-announcement").textContent="وصلت للحد الأقصى من "+itemName(item);return}
  source.classList.add("added");setTimeout(()=>source.classList.remove("added"),150);
  $("cart-announcement").textContent="تمت إضافة "+itemName(item)+"، عدد "+result.quantity;
  flyQuantity(source,result.quantity);
 };
 button.addEventListener("click",()=>add(button));
 // The featured card aliases real menu items; animate from the visible alias.
 button.addEventListener("tasty:add-from",e=>add(e.detail?.button||button));
}
function totals(){let quantity=0,total=0;for(const [id,n] of cart){quantity+=n;total+=catalog.get(id).price*n}return{quantity,total}}
function node(tag,text,className){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(className)e.className=className;return e}
function change(id,delta){
 if(!catalog.has(id))return;readCart();const old=cart.get(id)||0,newQty=Math.max(0,Math.min(20,old+delta));
 if(newQty===old){render();return{changed:false,quantity:old}}
 if(newQty)cart.set(id,newQty);else cart.delete(id);writeCart();render();
 return{changed:true,quantity:newQty};
}
// Transform-only feedback: quantities remain the actual per-item/size cart values.
const activeFlights=new Set();
const pulseByBag=new WeakMap();
const feedbackCSS=document.createElement("style");feedbackCSS.id="cart-motion-feedback";
feedbackCSS.textContent=".tasty-quantity-fly{position:fixed;display:grid;place-items:center;min-width:34px;height:34px;padding:0 7px;border-radius:50%;background:#FFD206;color:#B40D16;border:2px solid #FFF3DB;text-shadow:1px 1px 0 #FFF3DB;box-shadow:3px 5px 0 #B40D16;font:900 23px/1 Cairo,Arial,sans-serif;z-index:2147483640;pointer-events:none;transform:translate(-50%,-50%);will-change:transform,opacity;direction:ltr}.tasty-quantity-fly[hidden]{display:none!important}";
document.head.append(feedbackCSS);
function visibleRect(el){
 if(!el||!el.isConnected)return null;const r=el.getBoundingClientRect();
 return r.width>0&&r.height>0&&r.bottom>0&&r.right>0&&r.top<innerHeight&&r.left<innerWidth?r:null;
}
function pulseBag(bag,reduced){
 if(!bag||!bag.isConnected)return;
 if(reduced||typeof bag.animate!=="function")return;
 const before=pulseByBag.get(bag);before?.cancel();
 const anim=bag.animate([{transform:"scale(1)"},{transform:"scale(1.19)",offset:.42},{transform:"scale(1)"}],{duration:250,easing:"ease-out"});
 pulseByBag.set(bag,anim);
}
function flyQuantity(source,quantity){
 const dialog=source.closest("dialog[open]");
 const target=dialog?.id==="category-dialog"
  ? $("category-cart")?.querySelector(".bag-symbol")||$("category-cart")
  : $("open-cart")?.querySelector(".bag-symbol")||$("open-cart");
 const reduced=matchMedia("(prefers-reduced-motion: reduce)").matches;
 const from=visibleRect(source),to=visibleRect(target);if(!from){pulseBag(target,reduced);return}
 const badge=node("span",String(quantity),"tasty-quantity-fly");badge.dataset.uiControl="";badge.dataset.itemQuantity=String(quantity);badge.setAttribute("aria-hidden","true");
 badge.style.left=(from.left+from.width/2)+"px";badge.style.top=(from.top+from.height/2)+"px";
 (dialog||document.body).append(badge);activeFlights.add(badge);
 const cleanup=()=>{activeFlights.delete(badge);badge.remove()};
 // Cap ephemeral particles, never cap/order transactions via animation.
 if(activeFlights.size>12){const oldest=activeFlights.values().next().value;activeFlights.delete(oldest);oldest.remove()}
 if(reduced||!to||typeof badge.animate!=="function"){setTimeout(cleanup,700);return}
 const dx=(to.left+to.width/2)-(from.left+from.width/2),dy=(to.top+to.height/2)-(from.top+from.height/2);
 const base="translate(-50%,-50%)";
 const animation=badge.animate([
  {transform:base+" scale(.70)",opacity:0},
  {transform:base+" translate(0px,-12px) scale(1.34)",opacity:1,offset:.22},
  {transform:base+" translate("+dx*.62+"px,"+(dy*.62-24)+"px) scale(.96)",opacity:1,offset:.74},
  {transform:base+" translate("+dx+"px,"+dy+"px) scale(.34)",opacity:.2}
 ],{duration:610,easing:"cubic-bezier(.22,.68,.30,1)",fill:"forwards"});
 animation.finished.then(()=>{cleanup();pulseBag(target,false)},cleanup);
 setTimeout(cleanup,750);
}
function render(){
 const {quantity,total}=totals();
 $("cart-count").textContent=quantity?new Intl.NumberFormat("ar-EG").format(quantity)+" صنف": "لسه فاضية";
 $("cart-total").textContent=new Intl.NumberFormat("en-US").format(total)+" جنيه";$("summary-total").textContent=format(total);
 $("review-cart").disabled=!quantity;
 document.querySelectorAll(".bag-badge").forEach(e=>e.textContent=String(quantity));
 $("category-cart").setAttribute("aria-label","شنطة الطلب، "+quantity+" صنف");
 deliveryMessage();
 const inlineList=$("order-inline-items"),inlineNext=$("order-to-account");
 if(inlineList){
  inlineList.replaceChildren();
  if(!quantity)inlineList.append(node("p","اختار الأصناف من المنيو","order-empty"));
  for(const [id,n] of cart){
   const it=catalog.get(id),row=node("div",undefined,"order-inline-row");
   row.append(node("bdi",String(n),"order-qty"),node("span",itemName(it)),node("small",it.category));
   inlineList.append(row);
  }
  inlineNext.disabled=!quantity;
 }
 const list=$("cart-items");list.replaceChildren();
 if(!quantity){list.append(node("p","لسه ما اخترتش حاجة. ارجع للمنيو واضغط على سعر الأكلة اللي تعجبك.","empty"));return}
 for(const [id,n] of cart){
  const item=catalog.get(id),row=node("article",undefined,"cart-item"),info=node("div");
  info.append(node("h4",item.name+(item.variant?" · "+item.variant:"")),node("p",[item.category,item.sub].filter(Boolean).join(" / ")),node("strong",format(item.price*n),"account-price"));
  const step=node("div",undefined,"quantity"),minus=node("button","−"),plus=node("button","+"),qty=node("b",new Intl.NumberFormat("ar-EG").format(n));
  minus.type=plus.type="button";minus.setAttribute("aria-label","قلّل "+item.name+" "+item.variant);plus.setAttribute("aria-label","زوّد "+item.name+" "+item.variant);
  minus.onclick=()=>change(id,-1);plus.onclick=()=>change(id,1);plus.disabled=n>=20;step.append(minus,qty,plus);row.append(info,step);list.append(row);
 }
}
let previousFocus=null;
function toggleReview(on){if(!on){receiptGeneration++;receiptFile=null;if(receiptUrl)URL.revokeObjectURL(receiptUrl);receiptUrl=null;}$("review-stage").hidden=!on;$("cart-dialog").querySelector(".cart-panel").classList.toggle("reviewing",on)}
function setAccountMode(on){accountMode=on;const panel=$("cart-dialog").querySelector(".cart-panel");panel.classList.toggle("items-only",!on);
 $("cart-title").textContent=on?"الحساب":"الأوردر";$("review-cart").textContent=on?"تأكيد الأوردر":"الحساب";$("review-cart").disabled=!cart.size;render();
}
function open(on=true){previousFocus=document.activeElement;toggleReview(false);setAccountMode(on);if(!$("cart-dialog").open)$("cart-dialog").showModal();$("close-cart").focus()}
function close(){if($("cart-dialog").open)$("cart-dialog").close();toggleReview(false);previousFocus?.focus()}
$("open-cart").onclick=()=>open(true);$("open-cart-inline").onclick=()=>open(false);$("close-cart").onclick=$("return-menu").onclick=close;
$("cart-dialog").addEventListener("cancel",e=>{e.preventDefault();close()});
$("cart-dialog").addEventListener("click",e=>{if(e.target===$("cart-dialog"))close()});
$("review-cart").onclick=()=>{
 if(!cart.size)return;if(!accountMode){setAccountMode(true);$("review-cart").focus();return}const list=$("review-list");list.replaceChildren();
 for(const [id,n] of cart){const it=catalog.get(id),row=node("div",undefined,"review-line");row.append(node("span",it.name+(it.variant?" · "+it.variant:"")+" × "+n),node("strong",format(it.price*n)));list.append(row)}
 $("review-method").textContent=method()==="delivery"?"نوع الاستلام: توصيل":"نوع الاستلام: استلام من الفرع";
 if($("receipt-delivery"))$("receipt-delivery").textContent=deliveryText(totals().total);
 $("review-total").textContent=format(totals().total);toggleReview(true);$("review-title").focus();if($("receipt-confirm"))prepareReceipt();
};
$("review-back").onclick=()=>{toggleReview(false);$("review-cart").focus()};
function method(){return document.querySelector('input[name="method"]:checked')?.value||"pickup"}
function deliveryText(total){return method()==="pickup"?"استلام من الفرع — بدون رسوم توصيل":total>400?"التوصيل مجاني — الطلب فوق ٤٠٠ جنيه":"رسوم التوصيل يحددها الكاشير عند التأكيد"}
function deliveryMessage(){const m=$("delivery-message");if(m)m.textContent=totals().total>400?"التوصيل مجاني للطلبات فوق ٤٠٠ جنيه!":"التوصيل مجاني للطلبات فوق ٤٠٠ جنيه. "+(method()==="delivery"?"الرسوم تحت الحد يحددها الكاشير.":"")}
function itemName(it){return it.name+(it.variant?" · "+it.variant:"")}
function buildText(){const rows=[...cart].map(([id,n],i)=>{const it=catalog.get(id);return (i+1)+". "+itemName(it)+" × "+n+" = "+format(it.price*n)});return ["TASTY BITE | معاينة طلب (ليس طلباً حقيقياً)",...rows,"إجمالي الأصناف: "+format(totals().total),deliveryText(totals().total),"في التشغيل الفعلي يرجى انتظار تأكيد الكاشير خلال ٥ دقائق."].join("\n")}
function linesFor(ctx,text,width){let out=[],line="";for(const word of text.split(/\s+/)){let t=(line?line+" ":"")+word;if(ctx.measureText(t).width>width&&line){out.push(line);line=word}else line=t;}if(line)out.push(line);return out}
async function prepareReceipt(){
 const generation=++receiptGeneration,confirm=$("receipt-confirm"),image=$("receipt-image"),status=$("receipt-share-status"),dl=$("receipt-download");
 receiptFile=null;receiptText=buildText();if($("receipt-whatsapp")){$("receipt-whatsapp").hidden=true;$("receipt-whatsapp").removeAttribute("href");}confirm.disabled=true;$("receipt-share").hidden=true;dl.classList.remove("ready");image.hidden=true;status.textContent="بيتم تجهيز صورة الريسيت…";
 await document.fonts.ready;
 if(generation!==receiptGeneration)return;
 const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d");const w=900;
 ctx.font="700 30px Cairo, Arial";const rows=[...cart].map(([id,n],i)=>{const it=catalog.get(id);return{lines:linesFor(ctx,(i+1)+". "+itemName(it)+" × "+n,540),price:format(it.price*n)}});const h=470+rows.reduce((a,r)=>a+Math.max(70,r.lines.length*47+25),0);
 canvas.width=w;canvas.height=h;ctx.fillStyle="#fff9e9";ctx.fillRect(0,0,w,h);
 ctx.fillStyle="#b40d16";ctx.fillRect(0,0,w,126);ctx.textAlign="center";ctx.fillStyle="#ffd206";ctx.font="bold 55px Oswald, Arial";ctx.fillText("TASTY BITE",450,78);
 ctx.direction="rtl";ctx.fillStyle="#b40d16";ctx.font="bold 35px Cairo, Arial";ctx.fillText("ريسيت الطلب · معاينة فقط",450,180);ctx.font="500 24px Cairo, Arial";ctx.fillText("ليس طلباً حقيقياً",450,220);
 let y=280;ctx.font="700 30px Cairo, Arial";
 for(const row of rows){ctx.fillStyle="#382018";ctx.textAlign="right";row.lines.forEach((l,i)=>ctx.fillText(l,850,y+i*47));ctx.textAlign="left";ctx.fillStyle="#b40d16";ctx.fillText(row.price,50,y);y+=Math.max(70,row.lines.length*47+25);ctx.fillStyle="#e1cfb6";ctx.fillRect(50,y-17,800,2)}
 ctx.fillStyle="#b40d16";ctx.fillRect(0,y+8,w,90);ctx.fillStyle="#fff9e9";ctx.textAlign="right";ctx.font="bold 32px Cairo, Arial";ctx.fillText("إجمالي الأصناف",850,y+64);ctx.textAlign="left";ctx.fillText(format(totals().total),50,y+64);
 ctx.textAlign="center";ctx.fillStyle="#382018";ctx.font="700 27px Cairo, Arial";ctx.fillText(deliveryText(totals().total),450,y+147);ctx.font="500 23px Cairo, Arial";ctx.fillText("انتظر تأكيد الكاشير خلال ٥ دقائق بعد الإرسال",450,y+184);
 canvas.toBlob(blob=>{if(generation!==receiptGeneration)return;if(!blob){status.textContent="تعذر تجهيز الصورة. يمكنك نسخ نص الطلب.";confirm.disabled=false;return}receiptFile=new File([blob],"Tasty-Bite-order-preview.png",{type:"image/png"});if(receiptUrl)URL.revokeObjectURL(receiptUrl);receiptUrl=URL.createObjectURL(blob);image.src=receiptUrl;image.hidden=false;dl.href=receiptUrl;dl.download=receiptFile.name;dl.classList.add("ready");confirm.disabled=false;$("receipt-share").hidden=!(navigator.share&&navigator.canShare&&navigator.canShare({files:[receiptFile]}));status.textContent="الصورة جاهزة. تأكيد هنا للتجربة، بدون إرسال للمطعم.";}, "image/png");
}
function setupCheckout(){
 for(const img of document.querySelectorAll(".category-card .card-food")){const title=img.closest(".category-card")?.querySelector(".card-title strong")?.textContent.trim();if(title)img.setAttribute("aria-label","صورة كارت "+title)}
 const cat=$("category-cart");cat.innerHTML=bagSvg+'<span class="bag-badge" aria-hidden="true">0</span>';
 const inline=$("open-cart-inline");
 const shell=node("section",undefined,"order-inline-panel");shell.id="order-inline-panel";shell.dataset.studioId="id-order-inline-panel";shell.setAttribute("aria-label","الأوردر");
 inline.before(shell);shell.append(inline);
 inline.setAttribute("aria-expanded","false");inline.setAttribute("aria-controls","order-inline-items");
 const inlineList=node("div",undefined,"order-inline-items");inlineList.id="order-inline-items";inlineList.dataset.studioId="id-order-inline-items";
 const next=node("button","الحساب","order-to-account");next.id="order-to-account";next.dataset.studioId="id-order-to-account";next.type="button";
 inlineList.hidden=true;next.hidden=true;shell.append(inlineList,next);
 // Keep the previous owner layout's dock position, but place it after the block.
 shell.after(document.querySelector(".cart-dock"));
 inline.onclick=()=>{const showing=inline.getAttribute("aria-expanded")==="true";inline.setAttribute("aria-expanded",String(!showing));inlineList.hidden=showing;next.hidden=showing};
 next.onclick=()=>open(true);
 cat.onclick=()=>open(false);

 $("open-cart").insertAdjacentHTML("beforeend",'<span class="dock-bag">'+bagSvg+'<span class="bag-badge" aria-hidden="true">0</span></span>');
 for(const a of document.querySelectorAll(".phones a")){const span=a.querySelector("span");span.innerHTML=phoneSvg;span.setAttribute("aria-hidden","true")}
 $("review-cart").textContent="تأكيد الأوردر";
 const d=document.createElement("p");d.id="delivery-message";$("cart-dialog").querySelector(".cart-small").after(d);
 document.querySelectorAll('input[name="method"]').forEach(e=>e.addEventListener("change",()=>{deliveryMessage();if(cart.size)writeCart()}));
 const stage=$("review-stage"),title=$("review-title");title.textContent="ريسيت الطلب";
 const panel=document.createElement("div");panel.id="receipt-preview";const brand=node("div","TASTY BITE","receipt-brand");panel.append(brand);
 stage.prepend(panel);for(const el of [title,$("review-list"),$("review-method"),stage.querySelector(".summary")])panel.append(el);
 const delivery=node("p");delivery.id="receipt-delivery";panel.append(delivery);
 stage.querySelector(".demo-note").textContent="معاينة عندك فقط: مفيش أي طلب هيوصل للمطعم.";
 const actions=document.createElement("div");actions.className="receipt-controls";actions.innerHTML='<button id="receipt-confirm" class="primary" type="button" disabled>تأكيد · واتساب (معاينة)</button><img id="receipt-image" alt="صورة ريسيت الطلب" hidden><a id="receipt-download" class="outline">حفظ صورة الريسيت</a><button id="receipt-share" type="button" class="outline" hidden>مشاركة صورة المعاينة</button><button id="receipt-copy" class="outline" type="button">نسخ نص الطلب</button><p id="receipt-share-status" role="status"></p><div id="receipt-fallback" hidden><p>بعد إرسال الطلب في النسخة الفعلية، الكاشير يؤكد خلال ٥ دقائق. لو مفيش رد، اتصل بأحد الرقمين:</p><a id="receipt-whatsapp" target="_blank" rel="noopener noreferrer" hidden>فتح واتساب الطلبات · 01299913116</a><div class="checkout-calls"></div></div>';
 $("review-back").before(actions);
 const calls=actions.querySelector(".checkout-calls");for(const a of document.querySelectorAll(".phones a")){const c=document.createElement("a");c.className="checkout-call";c.href=a.getAttribute("href");c.innerHTML=phoneSvg+"<bdi>"+a.querySelector("bdi").textContent+"</bdi>";calls.append(c)}
 $("receipt-confirm").onclick=()=>{if(!cart.size)return;$("receipt-fallback").hidden=false;const wa=$("receipt-whatsapp");wa.href="https://wa.me/201299913116?text="+encodeURIComponent(buildText());wa.hidden=false;$("receipt-share-status").textContent="تجهيز فقط. احفظ صورة الريسيت وافتح واتساب لإرفاقها بنفسك. لم يتم إرسال أي رسالة للمطعم.";};
 $("receipt-share").onclick=async()=>{if(!receiptFile||!navigator.canShare?.({files:[receiptFile]}))return;try{await navigator.share({files:[receiptFile],text:receiptText,title:"Tasty Bite | معاينة"});$("receipt-share-status").textContent="تم فتح المشاركة؛ لا يعني ذلك تأكيد الطلب أو إرساله للمطعم."}catch(e){if(e.name!=="AbortError")$("receipt-share-status").textContent="المشاركة مش متاحة هنا. احفظ الصورة وشاركها يدويًا."}};
 $("receipt-copy").onclick=async()=>{try{await navigator.clipboard.writeText(receiptText);$("receipt-share-status").textContent="تم نسخ نص المعاينة."}catch{$("receipt-share-status").textContent=receiptText}};
 render();
 document.documentElement.dataset.checkoutReady="1";document.dispatchEvent(new Event("tasty:checkout-ready"));
}
readCart();render();if(document.readyState==='complete')setupCheckout();else document.addEventListener('DOMContentLoaded',setupCheckout,{once:true});
})();
