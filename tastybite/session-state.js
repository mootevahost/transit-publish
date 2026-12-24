/* Anonymous, device-local session state. No account, tracking, or network calls. */
(() => {
 "use strict";
 const HOUR=3600000, DAY=24*HOUR, prefix="tastybite:v1:", memory=new Map(), fallback=new Set();
 function read(key, tab=false){
  const full=prefix+key,slot=(tab?"tab:":"local:")+full;
  if(fallback.has(slot))return memory.get(slot)??null;
  try{const raw=(tab?sessionStorage:localStorage).getItem(full);return raw===null?null:JSON.parse(raw);}catch{}
  return memory.get(slot)??null;
 }
 function write(key,value,tab=false){
  const full=prefix+key,slot=(tab?"tab:":"local:")+full;memory.set(slot,value);
  try{(tab?sessionStorage:localStorage).setItem(full,JSON.stringify(value));fallback.delete(slot)}catch{fallback.add(slot)}
 }
 function remove(key,tab=false){const full=prefix+key,slot=(tab?"tab:":"local:")+full;memory.delete(slot);try{(tab?sessionStorage:localStorage).removeItem(full);fallback.delete(slot)}catch{fallback.add(slot)}}
 function fresh(time,ttl){const now=Date.now();return Number.isFinite(time)&&time<=now&&now-time<ttl;}
 function introRecent(){return fresh(read("intro"),HOUR)}
 function introDone(){write("intro",Date.now());}
 function getView(){const v=read("view",true)||read("view");return v&&fresh(v.at,DAY)?v:null}
 function saveView(patch){const previous=getView()||{};const next={...previous,...patch,at:Date.now()};write("view",next,true);write("view",next)}
 window.TastySession={HOUR,DAY,read,write,remove,fresh,introRecent,introDone,getView,saveView};
})();
