"use strict";
(()=>{const pairs=[["arrow", "burst"], ["rocket", "speed"], ["rocket", "flame"], ["speed", "spark"], ["smoke", "arrow"], ["burst", "rocket"], ["flame", "smoke"], ["flame", "burst"], ["loop", "spark"], ["arrow", "speed"]];
window.tastyAddCardGraphics=(doc=document)=>{
const add=(card,n,expanded=false)=>{if(!card||card.querySelector('.poster-accent'))return;
  const color=n%3===0?'yellow':'red';
  for(let i=0;i<2;i++){const img=doc.createElement('img');img.alt='';img.setAttribute('aria-hidden','true');img.className='poster-accent accent-'+i+' accent-'+pairs[n][i];img.setAttribute('data-studio-id',(expanded?'expanded-accent-':'poster-accent-')+n+'-'+i);img.src='./assets/card-graphics/'+pairs[n][i]+'-'+color+'.svg';card.append(img);}
};
doc.querySelectorAll('.category-card').forEach((card)=>add(card,Number(card.dataset.category)));
const cover=doc.querySelector('#expanded-card-cover');
const sync=()=>{if(cover?.dataset.index!=null&&cover.querySelector('.card-food'))add(cover,Number(cover.dataset.index),true)};
if(cover){new MutationObserver(sync).observe(cover,{childList:true,attributes:true,attributeFilter:['data-index']});sync();}
};
})();