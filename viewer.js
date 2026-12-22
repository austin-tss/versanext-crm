// View-only lock for role "viewer": browse like admin, never write.
(function(){
 const viewer=()=>typeof ME!='undefined'&&ME&&ME.role==='viewer';
 const keepField=el=>{
  if(!el||!el.id&&!el.closest)return false;
  if(el.id==='pq'||el.id==='cq'||el.id==='tfr')return true;
  if(el.closest&&(el.closest('.calc')||el.closest('#mccalc')))return true;
  return false;
 };
 const browseClick=el=>{
  if(!el)return false;
  if(el.closest&&el.closest('nav'))return true;
  if(el.closest&&el.closest('header'))return true;
  if(el.id==='tgtmaptoggle'||el.id==='tgtexport'||el.id==='tgtcols')return true;
  if(el.dataset&&(el.dataset.copy||el.dataset.share||el.dataset.restore))return true;
  if(el.classList&&(el.classList.contains('qnshare')||el.classList.contains('qnopen')||el.classList.contains('o')))return true;
  const t=(el.textContent||'').replace(/\s+/g,' ').trim();
  if(/^(Day|Week|Month|Today|‹|›|Map|Export|Copy|Share|Open|Download|Sign out|Columns)$/i.test(t))return true;
  if(/export|copy/i.test(t))return true;
  if(el.classList&&el.classList.contains('seg'))return true;
  if(el.closest&&el.closest('.seg'))return true;
  if(el.matches&&el.matches('a.bk,a.o,[href]'))return true;
  return false;
 };
 const writeClick=el=>{
  if(!el)return false;
  if(browseClick(el))return false;
  if(el.id==='mic'||el.id==='pr'||el.id==='sv'||el.id==='es'||el.id==='ed'||el.id==='na'||el.id==='cs'||el.id==='ac'||el.id==='sc'||el.id==='la'||el.id==='nd'||el.id==='tmA'||el.id==='x_save'||el.id==='ev_s'||el.id==='nc_s'||el.id==='nc_se'||el.id==='n_save'||el.id==='qnadd'||el.id==='spadd'||el.id==='tgtcoladd'||el.id==='tgtrowadd'||el.id==='tgtmove'||el.id==='sd_save'||el.id==='lo_ok'||el.id==='tgtpromote'||el.id==='tgtfollow'||el.id==='tgtfsave')return true;
  if(el.dataset&&(el.dataset.r||el.dataset.del||el.dataset.ins||el.dataset.move||el.dataset.colx||el.dataset.tovisits||el.dataset.resetsizes))return true;
  if(el.classList&&(el.classList.contains('colplus')||el.classList.contains('ndbtn')||el.classList.contains('xsnap')||el.classList.contains('pvb')||el.classList.contains('spx')||el.classList.contains('tgtx')||el.classList.contains('tgtgrab')||el.classList.contains('schedemo')))return true;
  const t=(el.textContent||'').replace(/\s+/g,' ').trim();
  if(/save|add|delete|reset|create|log it|scan|import|move|revive|mark dead|new deal|new event|set pin|undo/i.test(t))return true;
  if(el.tagName==='BUTTON'|| (el.classList&&el.classList.contains('btn')))return true;
  return false;
 };
 let locking=false;
 function lock(){
  if(locking)return;
  locking=true;
  try{lockNow()}finally{locking=false}
 }
 function lockNow(){
  if(!viewer()){document.body.classList.remove('viewer');return}
  document.body.classList.add('viewer');
  document.querySelectorAll('#app input, #app select, #app textarea, #vmodal input, #vmodal select, #vmodal textarea').forEach(el=>{
   if(keepField(el)){el.disabled=false;el.readOnly=false;return}
   if(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='file'||el.type==='date'||el.type==='time'||el.type==='datetime-local'||el.type==='number')el.disabled=true;
   else{el.readOnly=true;el.setAttribute('readonly','')}
  });
  document.querySelectorAll('.deal[draggable], .tgtgrab, [data-colrz], [data-rowrz]').forEach(el=>{el.removeAttribute('draggable');if(el.classList.contains('tgtgrab')||el.hasAttribute('data-colrz')||el.hasAttribute('data-rowrz'))el.style.display='none'});
  document.querySelectorAll('#mic, #pr, #tx, #mctl, .pvwrap, .xsnap, #xfile, #tmA, #tmN, #tmU, [data-r], .colplus, .ndbtn, #tgtcoladd, #tgtrowadd, #tgtmove, #qnadd, #spadd, .spx, [data-del], [data-ins], [data-move], [data-colx], [data-tovisits]').forEach(el=>{el.style.display='none'});
  const badge=document.getElementById('vobadge');
  if(!badge){const hu=document.getElementById('hu');if(hu&&!hu.querySelector('#vobadge'))hu.insertAdjacentHTML('afterbegin','<span id=vobadge class=vobadge>View only</span> ')}
 }
 document.addEventListener('click',e=>{
  if(!viewer())return;
  const el=e.target.closest&&e.target.closest('button, .btn, .colplus, .xsnap, #mic, .pvb, .deal, .slot, .wd, .md, [onclick], label.xsnap');
  if(!el)return;
  if(el.classList&&el.classList.contains('deal')&&!e.target.closest('button,.btn'))return;
  if(el.classList&&(el.classList.contains('slot')||el.classList.contains('wd'))){e.preventDefault();e.stopPropagation();toast('View only');return}
  if(writeClick(el)){e.preventDefault();e.stopPropagation();if(typeof toast==='function')toast('View only')}
 },true);
 document.addEventListener('dragstart',e=>{if(viewer()){e.preventDefault();e.stopPropagation()}},true);
 document.addEventListener('drop',e=>{if(viewer()){e.preventDefault();e.stopPropagation()}},true);
 document.addEventListener('submit',e=>{if(viewer()){e.preventDefault();e.stopPropagation();if(typeof toast==='function')toast('View only')}},true);
 const _view=view;view=function(v){_view(v);lock()};
 const _start=start;start=function(){_start();lock()};
 const _openDeal=openDeal;openDeal=function(id){_openDeal(id);lock()};
 const _openCust=openCust;openCust=function(id){_openCust(id);lock()};
 if(typeof teamView==='function'){const _tv=teamView;teamView=function(note){const r=_tv(note);Promise.resolve(r).then(lock);return r}}
 new MutationObserver(()=>{if(viewer())lock()}).observe(document.documentElement,{childList:true,subtree:true});
})();
