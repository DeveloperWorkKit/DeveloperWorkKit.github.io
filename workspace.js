'use strict';
(() => {
 const input=document.getElementById('tool-search');
 const cards=[...document.querySelectorAll('.tool-link')];
 const buttons=[...document.querySelectorAll('[data-filter]')];
 const count=document.getElementById('tool-count');
 const empty=document.getElementById('no-result-msg');
 if(!input || !count || !empty)return;
 let category='all';
 function filter(){
  const terms=input.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let n=0;
  for(const card of cards){
   const hay=(card.textContent+' '+(card.dataset.keywords||'')).toLowerCase();
   const visible=(category==='all'||card.dataset.category===category)&&terms.every(t=>hay.includes(t));
   card.hidden=!visible;
   if(visible)n++;
  }
  count.textContent=n+'개 도구';
  empty.hidden=n!==0;
 }
 input.addEventListener('input',filter);
 for(const b of buttons)b.addEventListener('click',()=>{category=b.dataset.filter;for(const other of buttons)other.setAttribute('aria-pressed',String(other===b));filter();});
 filter();
})();