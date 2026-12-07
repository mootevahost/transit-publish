export const LIMIT=3;
export const SECTORS=9;
// Angles measured on the supplied PSD from north, clockwise. The gold pin points one degree right.
export const DIAL_EDGES=Object.freeze([22,60,101,142,186,227,264,304,343]);
const PIN_ANGLE=1;
export const wrapTurn=x=>((x%360)+360)%360;
export const DIAL_TICKS=Object.freeze(DIAL_EDGES.map(e=>wrapTurn(PIN_ANGLE-e)).sort((a,b)=>a-b));
export function stopForSector(slot,jitter=0){
 const i=slot-1;
 if(!Number.isInteger(i)||i<0||i>=SECTORS||Math.abs(jitter)>6)throw new RangeError('Invalid wheel slot');
 const lower=i===0?DIAL_EDGES.at(-1)-360:DIAL_EDGES[i-1];
 return wrapTurn(PIN_ANGLE-(lower+DIAL_EDGES[i])/2+jitter);
}
export function sectorAtTurn(turn){
 const angle=wrapTurn(PIN_ANGLE-turn);
 const i=DIAL_EDGES.findIndex(edge=>angle<edge);
 return i<0?1:i+1;
}
export const CAIRO='Africa/Cairo';
const ordinary=[
 ['قهوة صغيرة','مثال: كوب قهوة من ركن مشروبات مشارك.'],
 ['مفاجأة من البازار','مثال: هدية بسيطة من واحد من العارضين.'],
 ['قسيمة خصم','مثال: خصم على منتج من ستاند مشارك.'],
 ['زينة كريسماس','مثال: قطعة زينة صغيرة من البازار.'],
 ['حلوى الكريسماس','مثال: قطعة حلوى من ستاند مشارك.'],
 ['إكسسوار بسيط','مثال: قطعة إكسسوار صغيرة من ستاند مشارك.'],
 ['جايزة نجمة البازار','مثال: مفاجأة مميزة من عارض مشارك.'],
 ['هدية صغيرة','مثال: هدية ملفوفة من عارض مشارك.'],
 ['بوكس مفاجأة','مثال: بوكس صغير من عارض مشارك.']
];
const premium=new Set([0,1,2,4,6]);
export const TABLE=Array.from({length:SECTORS},(_,w)=>Array.from({length:50},(_,i)=>{
 const template=i%5===0?ordinary[0]:ordinary[w];
 const grand=i===49&&premium.has(w);
 return {slot:w+1,index:i+1,rarity:grand?'grand':'regular',weight:grand?1:40,
    id:'W'+(w+1)+'-'+String(i+1).padStart(2,'0'),
    title:grand?'هدية كبيرة • '+([0,1,2,4,6].indexOf(w)+1):template[0],
    hint:grand?'مكان مخصص لهدية كبيرة؛ الاسم والعارض لسه بيتحددوا.':template[1]};
}));
export function pick(select,obtain,exclude=[]){
 const slots=new Set(exclude.map(x=>x.slot)), titles=new Set(exclude.map(x=>x.title).filter(Boolean));
 const sectors=TABLE.filter(group=>!slots.has(group[0].slot)).map(group=>group.filter(e=>!titles.has(e.title)&&(e.rarity!=='grand'||!select.includes(e.id)))).filter(group=>group.length);
 if(!sectors.length)throw Error('No eligible prize');
 const pool=sectors[obtain(sectors.length)];
 let offset=obtain(pool.reduce((n,e)=>n+e.weight,0));
 for(const result of pool){if(offset<result.weight)return result;offset-=result.weight;}
 throw Error('Invalid draw');
}
export function secure(n){const limit=4294967296-4294967296%n;const one=new Uint32Array(1);do{crypto.getRandomValues(one)}while(one[0]>=limit);return one[0]%n;}
export function dateKey(date=new Date()){const f=new Intl.DateTimeFormat('en-CA',{timeZone:CAIRO,year:'numeric',month:'2-digit',day:'2-digit'});const o=Object.fromEntries(f.formatToParts(date).map(e=>[e.type,e.value]));return o.year+'-'+o.month+'-'+o.day}
export function draw(state,key,obtain){
 const spent=state.days[key]||0;
 if(spent>=LIMIT)return null;
 state.history ||= {};
 const history=state.history[key] || (spent&&state.last?[state.last]:[]);
 const result=pick(state.grands,obtain,history);
 state.history[key]=[...history,{slot:result.slot,title:result.title}];
 state.days[key]=spent+1;
 if(result.rarity==='grand')state.grands.push(result.id);
 return {result,remaining:LIMIT-1-spent};
}

// Unlimited on the private design preview only. Retain the same clear
// three-step message cycle without enforcing its cap on development.
export function previewRemaining(count){
 return count===0?LIMIT:LIMIT-(((count-1)%LIMIT)+1);
}
export function drawPreview(state,key,obtain){
 const count=state.days[key]||0;
 state.history ||= {};
 const prior=state.history[key]||(count&&state.last?[state.last]:[]);
 const result=pick(state.grands,obtain,prior.slice(-2));
 state.history[key]=[...prior.slice(-1),{slot:result.slot,title:result.title}];
 state.days[key]=count+1;
 if(result.rarity==='grand')state.grands.push(result.id);
 return {result,remaining:previewRemaining(count+1)};
}
