"use strict";
const input = document.querySelector('#menu-search');
const status = document.querySelector('#menu-results');
const cats = [...document.querySelectorAll('.cat')];
const normalize = s => s.toLowerCase().replace(/[\u064B-\u065Fـ]/g,'').replace(/[أإآ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').trim();
input.hidden = false;
input.addEventListener('input',()=>{
 const words=normalize(input.value).split(/\s+/).filter(Boolean);
 let count=0;
 for(const cat of cats){
  let groupCount=0;
  for(const sub of cat.querySelectorAll('.menu-sub')){
   let subCount=0;
   for(const dish of sub.querySelectorAll('.dish')){
    const name=normalize(cat.querySelector('h3').textContent+' '+(sub.querySelector('h4')?.textContent??'')+' '+dish.textContent);
    dish.hidden=!words.every(w=>name.includes(w));
    if(!dish.hidden)++subCount;
   }
   sub.hidden=!subCount;groupCount+=subCount;
  }
  count+=groupCount;cat.hidden=!groupCount;
 }
 status.hidden=!words.length;status.textContent=count?count+' نتيجة':'مفيش صنف بالاسم ده.';
});
document.querySelector('.menu-controls nav').addEventListener('click',e=>{
 if(e.target.closest('a')&&input.value){input.value='';input.dispatchEvent(new Event('input'));}
});
input.addEventListener('input',()=>document.querySelector('#menu').classList.toggle('searching',!!input.value.trim()));
