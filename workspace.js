'use strict';
(() => {
 const input=document.getElementById('tool-search');
 const cards=[...document.querySelectorAll('.tool-link')];
 const buttons=[...document.querySelectorAll('[data-filter]')];
 const count=document.getElementById('tool-count');
 const empty=document.getElementById('no-result-msg');
 if(!input || !count || !empty)return;
 let category='all';
 const normalize=value=>value.normalize('NFKC').toLowerCase();
 const compact=value=>value.replace(/[^\p{L}\p{N}]/gu,'');
 const index=cards.map(card=>{
  const text=normalize(card.textContent+' '+(card.dataset.keywords||''));
  return {card,text,compactText:compact(text)};
 });
 function filter(){
  const terms=normalize(input.value).trim().split(/\s+/).filter(Boolean);
  let n=0;
  for(const {card,text,compactText} of index){
   const visible=(category==='all'||card.dataset.category===category)&&terms.every(term=>{
    const folded=compact(term);
    return text.includes(term)||(folded.length>1&&compactText.includes(folded));
   });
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