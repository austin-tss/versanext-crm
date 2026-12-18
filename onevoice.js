// ===== Close %, Next-step dropdown (custom options), Dead targets, page voice commands, ONE voice button per page
// ---- Close %
function probFor(d){return d.prob!=null&&d.prob!==''?+d.prob:(PROB[d.stage]??0)}
const pct=d=>Math.round(probFor(d)*100)+'%';
// ---- Next step dropdown with custom options
const allNexts=()=>[...new Set([...NEXTS,...(D.customNexts||[])])];
function nextSelect(id,val){const o=allNexts();if(val&&!o.includes(val))o.push(val);return`<select id=${id} class=nxs>${o.map(x=>`<option ${x==val?'selected':''}>${esc(x)}</option>`).join('')}<option value="__custom">＋ Custom next step…</option></select>`}
document.addEventListener('change',e=>{const s=e.target;if(!s.classList||!s.classList.contains('nxs')||s.value!='__custom')return;const v=(prompt('New next step option:')||'').trim();if(!v){s.selectedIndex=0;return}addNext(v);const o=document.createElement('option');o.textContent=v;s.insertBefore(o,s.lastElementChild);s.value=v;toast('✔ Added “'+v+'” to next steps')});
function addNext(v){D.customNexts=D.customNexts||[];if(!allNexts().includes(v))D.customNexts.push(v);save()}
// ---- Dead targets
const DEAD_R=['Not interested','Went with competitor','Went in-house','No budget','Bad timing','No response','Out of business','Bad fit','Other'];
function markDead(id,reason,note){const c=custById(id);if(!c)return;c.status='dead';c.dead={reason:reason||'Other',note:note||'',t:Date.now(),from:c.status};c.log.push({id:uid(),type:'note',t:Date.now(),x:'Marked dead: '+(reason||'Other')+(note?' — '+note:'')});save();closeModal();toast('☠ '+c.name+' marked dead ('+(reason||'Other')+')');openCust(id)}
function revive(id){const c=custById(id);if(!c)return;c.status='target';c.log.push({id:uid(),type:'note',t:Date.now(),x:'Revived from dead'+(c.dead?' (was: '+c.dead.reason+')':'')+'.'});delete c.dead;save();toast('↺ '+c.name+' revived as a target');openCust(id)}
function deadModal(id){const c=custById(id);document.body.insertAdjacentHTML('beforeend',`<div id=vmodal class=vmodal><div class=vm><div class=vmi>☠</div><h2>Mark ${esc(c.name)} dead?</h2><label style="color:#cfd8e3;text-align:left">Reason</label><select id=dd_r>${DEAD_R.map(r=>`<option>${r}</option>`).join('')}</select><label style="color:#cfd8e3;text-align:left">Note (optional)</label><input id=dd_n placeholder="e.g. Check back in Q2"><br><br><button class=btn onclick="markDead(${id},$('#dd_r').value,$('#dd_n').value)">Mark dead</button> <button class="btn g" onclick=closeModal()>Cancel</button></div></div>`)}
function deadBackfill(){if(D.demo&&!D.seed4){D.seed4=1;const h=cust('Harbor Cafe');if(h&&acctSt(h)=='target'){h.status='dead';h.dead={reason:'Went in-house',note:'Check back next quarter',t:Date.now()-16*DAY}}save()}}
const tf={st:'active',reason:''};
function targetRows(q){q=(q||'').toLowerCase();const want=tf.st=='active'?['target']:tf.st=='dead'?['dead']:['target','dead'];
 const cs=D.customers.filter(c=>mine(c)&&want.includes(acctSt(c))&&(!tf.reason||c.dead?.reason==tf.reason)&&(!q||(c.name+' '+c.contacts.map(p=>p.name).join(' ')+' '+(c.dead?.reason||'')+' '+D.deals.filter(d=>d.customerId==c.id).map(d=>dealNo(d)+' '+d.no).join(' ')).toLowerCase().includes(q))).sort((a,b)=>lastContact(b)-lastContact(a));
 return cs.map(c=>{const lc=lastContact(c),dead=acctSt(c)=='dead',ds=D.deals.filter(d=>d.customerId==c.id);return`<div class="cust ${dead?'deadrow':''}" onclick="openCust(${c.id})"><div><b>${esc(c.name)}</b><small>${esc(c.contacts.map(p=>p.name).join(', ')||'No contacts yet')}</small>${dead?`<span class=deadb>☠ ${esc(c.dead?.reason||'Dead')}</span>`:''}</div><div class=cr>${dead?`<button class="btn g sm" onclick="event.stopPropagation();revive(${c.id})">↺ Revive</button>`:`<span class="lc ${stale(lc)}">Last contact: ${ago(lc)}</span>`}<small>${ds.length} deal${ds.length==1?'':'s'}</small><button type="button" class="btn g sm" onclick="event.stopPropagation();moveTargetToVisits(${c.id})">Move to Visits</button></div></div>`}).join('')||'<p class=hint>No targets match.</p>'}
let strattonTgtMode='split',strattonMap=null,strattonMapToken=0,strattonGeoQueue=[],strattonGeoRunning=false,strattonGeoWait={},strattonLeafletPromise=null;
function strattonRows(){if(sheetListKind==='visits')return (D.visits||[]).filter(Boolean);return VNXTF.targetTableRows(D.customers,typeof ME!='undefined'?ME:null)}
function sheetKind(){return sheetListKind==='visits'?'visits':'targets'}
function sheetView(){return sheetKind()==='visits'?'visits':'targets'}
function sheetStore(){if(sheetKind()==='visits'){if(!Array.isArray(D.visits))D.visits=[];return D.visits}return D.customers}
function sheetFind(id){return sheetFindKind(id,sheetKind())}
function sheetFindKind(id,kind){if(id==null||id==='')return null;if(kind==='visits')return (D.visits||[]).find(r=>r&&r.id==id)||null;return typeof custById==='function'?custById(id):null}
function sheetDeals(){return sheetKind()==='visits'?[]:D.deals}
function sheetEvents(){return sheetKind()==='visits'?[]:D.events}
function sheetOwner(me){if(sheetKind()==='visits')return (me&&me.u)||(typeof ME!='undefined'&&ME&&ME.u)||'';return (me&&me.u)||'stratton'}
function sheetRenderBook(mapOn){if(sheetKind()==='visits')return {sheetList:'visits',mapOn:!!mapOn,visitColumns:D.visitColumns,visitHiddenCols:D.visitHiddenCols,visitColWidths:D.visitColWidths,visitRowHeights:D.visitRowHeights};return {mapOn:!!mapOn,targetColumns:D.targetColumns,targetHiddenCols:D.targetHiddenCols,targetColWidths:D.targetColWidths,targetRowHeights:D.targetRowHeights}}
function currentMapOn(v){if(sheetKind()==='visits'){if(arguments.length)visitMapOn=!!v;return visitMapOn}if(arguments.length)strattonMapOn=!!v;return strattonMapOn}
function moveTargetToVisits(id){const c=typeof custById==='function'?custById(id):null;if(!c){toast('That row is empty.');return}const r=VNXTF.copyTargetToVisits(D,c,uid());if(!r||!r.ok){toast(r&&r.error==='empty'?'That row is empty.':'Could not copy that row.');return}save();if(r.undo)r.undo.view='targets';sheetToast('Moved to Visits',r.undo)}
function loadStrattonLeaflet(){
 if(window.L&&window.L.map)return Promise.resolve(window.L);
 if(strattonLeafletPromise)return strattonLeafletPromise;
 strattonLeafletPromise=new Promise((resolve,reject)=>{
  if(!document.querySelector('link[data-vnxt-leaflet]')){
   const link=document.createElement('link');
   link.rel='stylesheet';link.href=VNXTF.LEAFLET_CSS;link.integrity=VNXTF.LEAFLET_CSS_SRI;link.crossOrigin='anonymous';link.setAttribute('data-vnxt-leaflet','');
   document.head.appendChild(link);
  }
  const s=document.createElement('script');
  s.src=VNXTF.LEAFLET_JS;s.integrity=VNXTF.LEAFLET_JS_SRI;s.crossOrigin='anonymous';
  s.onload=()=>window.L&&window.L.map?resolve(window.L):(strattonLeafletPromise=null,reject(new Error('map')));
  s.onerror=()=>{strattonLeafletPromise=null;reject(new Error('map'))};
  document.head.appendChild(s);
 });
 return strattonLeafletPromise;
}
async function drawStrattonMap(rows){
 const token=++strattonMapToken;
 const card=document.querySelector('.tgtcard');
 const note=document.getElementById('tgtmapnote');
 if(note)note.textContent=VNXTF.targetMapNote(rows);
 if(!card||card.getAttribute('data-map')!=='on'){if(strattonMap){strattonMap.remove();strattonMap=null}return}
 let L;
 try{L=await loadStrattonLeaflet()}catch(e){
  if(token!==strattonMapToken)return;
  const n=document.getElementById('tgtmapnote');
  if(n)n.textContent='Map could not load. The table and CSV export still work.';
  return;
 }
 if(token!==strattonMapToken||!document.getElementById('tgtmap'))return;
 if(strattonMap){strattonMap.remove();strattonMap=null}
 const host=document.getElementById('tgtmap');
 strattonMap=L.map(host,{scrollWheelZoom:true});
 L.tileLayer(VNXTF.MAP_TILES,{attribution:VNXTF.MAP_TILE_ATTR,subdomains:'abcd',maxZoom:20}).addTo(strattonMap);
 const pins=VNXTF.targetMapPins(rows);
 pins.forEach(p=>{const mapEl=document.getElementById('tgtmap');const maxHeight=Math.max(120,(mapEl?mapEl.clientHeight:200)-56);L.circleMarker([p.lat,p.lng],{radius:9,color:'#1e88ff',weight:2,fillColor:p.color,fillOpacity:.95}).bindPopup(VNXTF.renderPinPopup(p),{maxWidth:280,maxHeight:maxHeight}).addTo(strattonMap)});
 const b=VNXTF.mapBounds(pins);
 if(pins.length===1)strattonMap.setView([pins[0].lat,pins[0].lng],13);
 else if(b)strattonMap.fitBounds([[b.south,b.west],[b.north,b.east]],{padding:[28,28],maxZoom:13});
 else strattonMap.setView([39.5,-98.35],4);
 setTimeout(()=>{if(strattonMap&&token===strattonMapToken)strattonMap.invalidateSize()},60);
}
function scheduleStrattonGeo(id){
 clearTimeout(strattonGeoWait[id]);
 const kind=sheetKind();
 strattonGeoWait[id]=setTimeout(()=>{
  const c=sheetFindKind(id,kind);
  if(!c||!VNXTF.targetNeedsGeocode(c)){if(kind===sheetKind())drawStrattonMap(strattonRows());return}
  const q=VNXTF.targetGeoQuery(c);
  const hit=VNXTF.readGeoCache(localStorage,q);
  if(hit){
   const r=VNXTF.applyTargetGeocode(c,{lat:hit.lat,lng:hit.lng,address:q});
   if(r.ok)save();
   if(kind===sheetKind())drawStrattonMap(strattonRows());
   return;
  }
  strattonGeoQueue=strattonGeoQueue.filter(j=>j.id!=id);
  strattonGeoQueue.push({id:id,q:q,kind:kind});
  pumpStrattonGeo();
 },VNXTF.GEOCODE_DEBOUNCE_MS);
}
async function pumpStrattonGeo(){
 if(strattonGeoRunning)return;
 strattonGeoRunning=true;
 try{
  while(strattonGeoQueue.length){
   const job=strattonGeoQueue.shift();
   const kind=job.kind||'targets';
   const c=sheetFindKind(job.id,kind);
   if(!c||VNXTF.targetGeoQuery(c)!==job.q||!VNXTF.targetNeedsGeocode(c))continue;
   try{
    const res=await fetch(VNXTF.NOMINATIM_SEARCH+'?format=jsonv2&limit=1&q='+encodeURIComponent(job.q),{headers:{Accept:'application/json'}});
    const cur=sheetFindKind(job.id,kind);
    if(!cur||VNXTF.targetGeoQuery(cur)!==job.q){}
    else if(res.ok){
     const data=await res.json();
     const hit=data&&data[0];
     if(hit&&VNXTF.validLatLng(hit.lat,hit.lon)){
      const r=VNXTF.applyTargetGeocode(cur,{lat:hit.lat,lng:hit.lon,address:job.q});
      if(r.ok){VNXTF.writeGeoCache(localStorage,job.q,cur.lat,cur.lng);save()}
     }else{VNXTF.markTargetGeocodeMiss(cur,job.q);save()}
    }
   }catch(e){}
   if(kind===sheetKind())drawStrattonMap(strattonRows());
   if(strattonGeoQueue.length)await new Promise(r=>setTimeout(r,VNXTF.GEOCODE_MIN_INTERVAL_MS));
  }
 }finally{strattonGeoRunning=false;if(strattonGeoQueue.length)pumpStrattonGeo()}
}
let strattonMapOn=false,visitMapOn=false,sheetListKind='targets',sheetTimer=null,sheetPending=null,sheetUndo=null,sheetPick=null,sheetCut=null,sheetDrag=null,sheetMoveOn=false,sheetMe=null;
function armSheetInput(el){sheetPending=el;if(sheetTimer)clearTimeout(sheetTimer);sheetTimer=setTimeout(()=>{sheetTimer=null;if(sheetPending===el)sheetPending=null;if(el&&el._vnxtCommit)el._vnxtCommit({type:'input'})},(typeof VNXTF!='undefined'&&VNXTF.SHEET_INPUT_DEBOUNCE_MS)||400)}
function flushStrattonSheet(){if(sheetTimer){clearTimeout(sheetTimer);sheetTimer=null}const active=document.activeElement;const focused=active&&active.closest&&active.dataset&&active.dataset.f&&active.closest('#tgtb')?active:null;const el=(sheetPending&&sheetPending.isConnected)?sheetPending:focused;sheetPending=null;if(el&&el._vnxtCommit)el._vnxtCommit({type:'input'})}
window.addEventListener('pagehide',flushStrattonSheet);
function openAnsweredPrompt(c){if(!c)return;const old=document.getElementById('vmodal');if(old)old.remove();
 document.body.insertAdjacentHTML('beforeend',VNXTF.renderAnsweredPrompt(c,typeof ME!='undefined'?ME:null));
 const close=()=>{const m=document.getElementById('vmodal');if(m)m.remove()};
 $('#tgtskip').onclick=close;
 $('#tgtpromote').onclick=()=>{if(sheetKind()==='visits'){const moved=VNXTF.promoteVisit(D,c,uid());if(!moved.ok){toast('Could not move that visit.');return}save();close();toast('Moved '+((c.name)||'visit')+' to '+VNXTF.accountsLabel(typeof ME!='undefined'?ME:null));view('visits');return}VNXTF.promoteTarget(c);save();close();toast('Moved '+((c.name)||'target')+' to '+VNXTF.accountsLabel(typeof ME!='undefined'?ME:null));view('targets')};
 const form=$('#tgtfollowform'),grid=document.querySelector('.tgtactgrid');
 $('#tgtfollow').onclick=()=>{if(grid)grid.classList.add('hide');if(form)form.classList.remove('hide');const d=$('#tgtf_date');if(d)d.focus()};
 $('#tgtfback').onclick=()=>{if(form)form.classList.add('hide');if(grid)grid.classList.remove('hide')};
 if(form)form.onsubmit=e=>{e.preventDefault();const r=VNXTF.commitFollowUp(D,c.id,{date:$('#tgtf_date').value,time:$('#tgtf_time').value,notes:$('#tgtf_note').value},uid());if(!r.ok){toast(r.error==='time'?'Use a real time.':'Use a real date.');return}save();close();toast('Follow-up added to the calendar')}}
function sheetToast(msg,undo){sheetUndo=undo||null;const t=$('#toast');if(!t)return;t.textContent='';t.appendChild(document.createTextNode(msg+(undo?' ':'') ));if(undo){const b=document.createElement('button');b.type='button';b.className='tgtundo';b.textContent='Undo';b.onclick=()=>runSheetUndo();t.appendChild(b)}t.style.display='block';clearTimeout(t._);t._=setTimeout(()=>{t.style.display='none'},5000)}
function runSheetUndo(){const u=sheetUndo;sheetUndo=null;if(!u)return;if(u.type==='visit'){const r=VNXTF.undoVisitCopy(D.visits,u);if(!r||!r.ok){toast('Nothing to undo');return}save();view(u.view||'targets');toast('Undone');return}const kind=sheetKind();const r=VNXTF.undoSheetAction(D,kind==='visits'?sheetStore():D.customers,u,kind);if(!r||!r.ok){toast('Nothing to undo');return}save();view(kind==='visits'?'visits':'targets');toast('Undone')}
function sheetFieldEditing(el){if(!el||el.tagName!=='INPUT'&&el.tagName!=='TEXTAREA')return false;if(typeof el.selectionStart!=='number')return false;return el.selectionStart!==el.selectionEnd}
function commitSheetMove(src,destTd){if(!src||!destTd)return;const destEl=destTd.querySelector('[data-f]');const destTr=destTd.closest('tr');if(!destEl||!destTr)return;const destField=destEl.dataset.f;const srcRow=src.id?sheetFind(src.id):null;if(!srcRow){toast('That cell is empty.');return}if(String(src.id||'')===String(destTr.dataset.id||'')&&src.field===destField){sheetMoveOn=false;sheetCut=null;return}const dest=destTr.dataset.id?sheetFind(destTr.dataset.id):null;const real=VNXTF.orderedTargetRows(strattonRows()).filter(Boolean);const visual=[...document.getElementById('tgtb').children].indexOf(destTr);const rowOrder=dest?undefined:VNXTF.orderForNewRow(real,visual<0?real.length:visual);const me=sheetMe;const r=VNXTF.moveSheetCell(sheetStore(),srcRow,src.field,dest,destField,{owner:sheetOwner(me),deals:sheetDeals(),events:sheetEvents(),destId:uid(),rowOrder:rowOrder,kind:sheetKind()});sheetMoveOn=false;sheetCut=null;sheetDrag=null;if(!r.ok){toast(r.error==='outcome'?'Call Outcome stays in the Call Outcome column.':r.error==='date'?'Use a real date.':'That move was skipped.');return}if(r.skipped){toast('That cell is empty.');return}const heights=sheetKind()==='visits'?D.visitRowHeights:D.targetRowHeights;if(r.removed&&srcRow&&heights&&heights[String(srcRow.id)]!=null&&r.undo){r.undo.rowHeight=heights[String(srcRow.id)];delete heights[String(srcRow.id)]}save();sheetToast('Moved',r.undo);view(sheetView())}
function bindStrattonSheet(me){const mark=t=>{const s=$('#tgtsaved');if(s)s.textContent=t||''};sheetMe=me;const columns=VNXTF.sheetColumns(D,sheetKind());
 const stamp=(tr,c)=>{if(!tr||!c)return;tr.dataset.id=c.id;tr.classList.remove('tgtblank');tr.classList.add('tgtfilled');tr.querySelectorAll('[data-f]').forEach(n=>{n.dataset.id=c.id});const g=tr.querySelector('.tgtgutter');if(g&&!g.querySelector('[data-del]'))g.insertAdjacentHTML('beforeend','<button type="button" class="tgtx" data-del="'+c.id+'" aria-label="Delete row">×</button>')};
 const ensureTail=()=>{const body=document.getElementById('tgtb');if(!body)return;const trs=[...body.children];let last=-1;trs.forEach((tr,i)=>{if(tr.dataset.id)last=i});const need=VNXTF.strattonSheetSize(last+1);for(let i=trs.length;i<need;i++)body.insertAdjacentHTML('beforeend',VNXTF.renderStrattonSheetRow(null,i+1,columns,sheetRenderBook(false)));bindNew()};
 const bindNew=()=>{
  document.querySelectorAll('#tgtb [data-f]').forEach(el=>{if(el.dataset.bound)return;el.dataset.bound='1';const commit=ev=>{const id=el.dataset.id;const existing=id?sheetFind(id):null;const tr=el.closest('tr');let rowOrder;if(!existing&&tr){const real=VNXTF.orderedTargetRows(strattonRows()).filter(Boolean);const visual=[...document.getElementById('tgtb').children].indexOf(tr);rowOrder=VNXTF.orderForNewRow(real,visual<0?real.length:visual)}const r=VNXTF.applySheetEdit(sheetStore(),existing,el.dataset.f,el.value,id||uid(),sheetOwner(me),sheetDeals(),sheetEvents(),rowOrder,sheetKind());if(!r.ok){toast(r.error==='date'?'Use a real date.':r.error==='time'?'Use a real time.':'Pick a call outcome from the list.');return}if(r.skipped)return;if(r.removed){if(tr){delete tr.dataset.id;tr.classList.remove('tgtfilled');tr.classList.remove('tgtresized');tr.style.height='';tr.classList.add('tgtblank');tr.querySelectorAll('[data-f]').forEach(n=>{delete n.dataset.id});const x=tr.querySelector('[data-del]');if(x)x.remove();[...tr.children].forEach(td=>{td.style.height=''})}VNXTF.pruneSheetSizes(D,sheetKind()==='visits'?sheetStore():D.customers,sheetKind());save();mark('Saved');drawStrattonMap(strattonRows());return}if(r.created){const tr=el.closest('tr');stamp(tr,r.customer);const px=tr?parseInt(tr.style.height,10):0;if(px)VNXTF.setSheetRowHeight(D,tr.dataset.id||r.customer.id,px)}save();mark('Saved');if(r.created){ensureTail();bindNew()}if(ev&&ev.type==='input')return;if(el.dataset.f==='address'){VNXTF.retryTargetGeocode(r.customer);scheduleStrattonGeo(r.customer.id)}if(el.dataset.f==='callOutcome'&&VNXTF.isAnsweredOutcome(r.customer.callOutcome))openAnsweredPrompt(r.customer);drawStrattonMap(strattonRows())};el._vnxtCommit=commit;el.addEventListener('change',commit);if(el.dataset.f==='notes')el.addEventListener('input',commit);el.addEventListener('input',()=>armSheetInput(el));if(el.classList.contains('tgttext'))el.addEventListener('keydown',ev=>{if(ev.key==='Enter'&&!ev.shiftKey)ev.preventDefault()})});
  document.querySelectorAll('#tgtb [data-del]').forEach(b=>{if(b.dataset.bound)return;b.dataset.bound='1';b.onclick=()=>{const row=b.closest('tr');if(sheetPending&&row&&sheetPending.closest('tr')===row){sheetPending=null;if(sheetTimer){clearTimeout(sheetTimer);sheetTimer=null}}const r=VNXTF.deleteSheetRow(sheetStore(),+b.dataset.del||b.dataset.del,D,sheetKind());if(!r.ok)return;save();sheetToast('Row deleted',r.undo);view(sheetView())}});
  document.querySelectorAll('#tgtb [data-ins]').forEach(b=>{if(b.dataset.bound)return;b.dataset.bound='1';b.onclick=()=>{const tr=b.closest('tr');const real=VNXTF.orderedTargetRows(strattonRows()).filter(Boolean);const visual=tr?[...document.getElementById('tgtb').children].indexOf(tr):real.length;const at=visual>=real.length?real.length:visual;const where=visual>=real.length?'above':(b.dataset.ins==='below'?'below':'above');const r=VNXTF.insertSheetRow(sheetStore(),real,at,where,uid(),sheetOwner(me),sheetKind());if(!r.ok)return;save();view(sheetView())}})};
 document.querySelectorAll('#tgtb tr[data-id]').forEach(tr=>{if(sheetKind()!=='targets')return;const g=tr.querySelector('.tgtacts');if(!g||g.querySelector('[data-tovisits]'))return;const id=tr.dataset.id;if(!id)return;const b=document.createElement('button');b.type='button';b.className='tgtx tgtvisit';b.dataset.tovisits=id;b.setAttribute('aria-label','Move to Visits');b.title='Move to Visits';b.textContent='\u2197';b.onclick=ev=>{ev.stopPropagation();moveTargetToVisits(id)};g.appendChild(b)});
 const body=document.getElementById('tgtb');
 if(body&&!body.dataset.sheet){body.dataset.sheet='1';body.addEventListener('click',e=>{if(e.target.closest('[data-del],[data-ins],[data-colx],[data-tovisits],.tgtgrab,[data-rowrz],[data-colrz]'))return;const td=e.target.closest('td[data-l]');if(!td||td.getAttribute('data-l')==='#')return;if(sheetMoveOn&&sheetPick){commitSheetMove(sheetPick,td);return}document.querySelectorAll('#tgtb .tgtpicked').forEach(el=>{el.classList.remove('tgtpicked');const g=el.querySelector('.tgtgrab');if(g)g.remove()});td.classList.add('tgtpicked');const field=td.querySelector('[data-f]');const tr=td.closest('tr');sheetPick={id:tr&&tr.dataset.id||'',field:field&&field.dataset.f,td:td};const h=document.createElement('button');h.type='button';h.className='tgtgrab';h.draggable=true;h.setAttribute('aria-label','Drag to move');h.textContent='⠿';h.addEventListener('dragstart',ev=>{const cell=ev.target.closest('td');const input=cell&&cell.querySelector('[data-f]');const row=cell&&cell.closest('tr');if(!input||!row||!row.dataset.id){ev.preventDefault();return}sheetDrag={id:row.dataset.id,field:input.dataset.f};ev.dataTransfer.effectAllowed='move';try{ev.dataTransfer.setData('text/plain',input.dataset.f)}catch(err){}});td.appendChild(h)});body.addEventListener('dragover',e=>{if(!sheetDrag)return;const td=e.target.closest&&e.target.closest('td[data-l]');if(!td||td.getAttribute('data-l')==='#')return;e.preventDefault();td.classList.add('tgtdrop')});body.addEventListener('dragleave',e=>{const td=e.target.closest&&e.target.closest('td');if(td)td.classList.remove('tgtdrop')});body.addEventListener('drop',e=>{const td=e.target.closest&&e.target.closest('td[data-l]');document.querySelectorAll('.tgtdrop').forEach(el=>el.classList.remove('tgtdrop'));if(!td||!sheetDrag||td.getAttribute('data-l')==='#')return;e.preventDefault();commitSheetMove(sheetDrag,td)})}
 bindNew();bindSheetResize()}
function bindSheetResize(){const table=document.querySelector('.tgtable');if(!table||table.dataset.resize)return;table.dataset.resize='1';
 let drag=null,guide=null,tap=null;
 if(!window._vnxtResizeBlock){window._vnxtResizeBlock=1;document.addEventListener('touchmove',ev=>{if(document.body.classList.contains('tgrzdrag'))ev.preventDefault()},{passive:false})}
 const minC=VNXTF.SHEET_COL_MIN||48,minR=VNXTF.SHEET_ROW_MIN||28,rowH=VNXTF.SHEET_ROW_HEIGHT||32;
 function measure(text,ref){const s=document.createElement('span');s.textContent=text==null?'':String(text);const cs=ref?getComputedStyle(ref):null;s.style.cssText='position:absolute;left:-9999px;top:0;white-space:nowrap;visibility:hidden;font:'+(cs?cs.font:'13px Inter,Segoe UI,Arial,sans-serif')+';letter-spacing:'+(cs?cs.letterSpacing:'normal')+';text-transform:'+(cs?cs.textTransform:'none');document.body.appendChild(s);const w=s.getBoundingClientRect().width;s.remove();return w}
 function fitCol(id){const th=[...table.querySelectorAll('th')].find(el=>el.dataset.col===id);let max=minC;if(th){const label=[...th.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();max=Math.max(max,Math.ceil(measure(label,th)+(th.querySelector('[data-colx]')?36:18)))}table.querySelectorAll('td').forEach(td=>{if(td.dataset.col!==id)return;const field=td.querySelector('[data-f]');if(!field)return;let text=field.value||'';if(field.tagName==='SELECT'&&field.selectedIndex>=0)text=field.options[field.selectedIndex].textContent||text;String(text).split('\n').forEach(line=>{if(!String(line).trim()||line==='—')return;max=Math.max(max,Math.ceil(measure(line,field)+22))})});return Math.max(minC,Math.min(960,max))}
 function paintCol(id,px){table.querySelectorAll('[data-col]').forEach(el=>{if(el.dataset.col!==id)return;el.style.width=px+'px';if(el.tagName!=='COL'){el.style.minWidth=px+'px';el.style.maxWidth=px+'px'}})}
 function paintRow(tr,px){if(!tr)return;if(!px||px===rowH){tr.classList.remove('tgtresized');tr.style.height='';[...tr.children].forEach(td=>{td.style.height=''});return}tr.classList.add('tgtresized');tr.style.height=px+'px';[...tr.children].forEach(td=>{td.style.height=px+'px'})}
 function showLine(kind,x,y,w,h){if(!guide){guide=document.createElement('div');guide.className='tgrzline';document.body.appendChild(guide)}guide.style.width=(kind==='col'?2:Math.max(0,w))+'px';guide.style.height=(kind==='row'?2:Math.max(0,h))+'px';guide.style.left=x+'px';guide.style.top=y+'px'}
 function clearDrag(){if(drag&&drag.handle)drag.handle.classList.remove('on');document.body.classList.remove('tgrzdrag','tgrzcolcur','tgrzrowcur');if(guide){guide.remove();guide=null}drag=null}
 function commit(info){if(info.kind==='col'){const r=VNXTF.setSheetColWidth(D,info.colId,info.next,sheetKind());paintCol(info.colId,VNXTF.sheetColWidth(D,info.colId,sheetKind()));if(r&&r.undo){save();sheetToast('Column resized',r.undo)}return}if(!info.rowId)return;const r=VNXTF.setSheetRowHeight(D,info.rowId,info.next,sheetKind());paintRow(info.tr,(r&&r.height)||info.next);if(r&&r.undo){save();sheetToast('Row resized',r.undo)}}
 function resetSize(info){if(resetSize.lock&&Date.now()-resetSize.lock<400)return;resetSize.lock=Date.now();if(info.kind==='row'){if(!info.rowId){paintRow(info.tr,rowH);return}const r=VNXTF.setSheetRowHeight(D,info.rowId,rowH,sheetKind());paintRow(info.tr,rowH);if(r&&r.undo){save();sheetToast('Row reset',r.undo)}return}let target=VNXTF.defaultColWidth(info.colId);if(info.colId!=='#'){const fit=fitCol(info.colId);const current=info.th?Math.round(info.th.getBoundingClientRect().width):target;target=Math.abs(fit-current)<=2?VNXTF.defaultColWidth(info.colId):fit}const r=VNXTF.setSheetColWidth(D,info.colId,target,sheetKind());paintCol(info.colId,VNXTF.sheetColWidth(D,info.colId,sheetKind()));if(r&&r.undo){save();sheetToast(target===VNXTF.defaultColWidth(info.colId)?'Column reset':'Column resized',r.undo)}}
 table.addEventListener('pointerdown',e=>{if(e.button!=null&&e.button!==0)return;const colH=e.target.closest&&e.target.closest('[data-colrz]');const rowH=e.target.closest&&e.target.closest('[data-rowrz]');if(!colH&&!rowH)return;if(e.target.closest('button,a,input,textarea,select'))return;e.preventDefault();e.stopPropagation();const handle=colH||rowH;const kind=colH?'col':'row';const th=colH?colH.closest('th'):null;const tr=rowH?rowH.closest('tr'):null;const host=kind==='col'?th:tr;if(!host)return;const rect=host.getBoundingClientRect();const wrap=(table.closest('.tgtwrap')||table).getBoundingClientRect();drag={kind:kind,pointerId:e.pointerId,start:kind==='col'?e.clientX:e.clientY,size:kind==='col'?rect.width:rect.height,colId:th&&th.dataset.col,rowId:tr&&tr.dataset.id||'',th:th,tr:tr,handle:handle,rect:rect,wrap:wrap,moved:false,next:Math.round(kind==='col'?rect.width:rect.height),key:(kind==='col'?'c:':'r:')+(kind==='col'?(th&&th.dataset.col):(tr&&(tr.dataset.id||tr.dataset.row)))};handle.classList.add('on');document.body.classList.add('tgrzdrag',kind==='col'?'tgrzcolcur':'tgrzrowcur');try{handle.setPointerCapture(e.pointerId)}catch(err){}},{passive:false});
 table.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.pointerId)return;e.preventDefault();const delta=(drag.kind==='col'?e.clientX:e.clientY)-drag.start;if(Math.abs(delta)>=3)drag.moved=true;const next=Math.max(drag.kind==='col'?minC:minR,Math.round(drag.size+delta));drag.next=next;if(drag.kind==='col'){paintCol(drag.colId,next);showLine('col',drag.rect.left+next-1,drag.wrap.top,0,drag.wrap.height)}else{paintRow(drag.tr,next);showLine('row',drag.wrap.left,drag.rect.top+next-1,drag.wrap.width,0)}},{passive:false});
 function finish(e){if(!drag||e.pointerId!==drag.pointerId)return;const info=drag;clearDrag();if(!info.moved){const now=Date.now();if(tap&&tap.key===info.key&&now-tap.t<450){tap=null;resetSize(info)}else tap={key:info.key,t:now};return}tap=null;commit(info)}
 table.addEventListener('pointerup',finish);
 table.addEventListener('pointercancel',e=>{if(!drag||e.pointerId!==drag.pointerId)return;const info=drag;clearDrag();if(info.kind==='col')paintCol(info.colId,Math.round(info.size));else paintRow(info.tr,Math.round(info.size))});
 table.addEventListener('dblclick',e=>{const handle=e.target.closest&&e.target.closest('[data-colrz],[data-rowrz]');if(!handle||e.target.closest('button,a,input,textarea,select'))return;e.preventDefault();e.stopPropagation();const colH=handle.closest('[data-colrz]');const rowHnd=handle.closest('[data-rowrz]');const th=colH&&colH.closest('th');const tr=rowHnd&&rowHnd.closest('tr');resetSize({kind:colH?'col':'row',colId:th&&th.dataset.col,rowId:tr&&tr.dataset.id||'',th:th,tr:tr})})}
function strattonTargetsView(){const me=typeof ME!='undefined'?ME:null;const visits=sheetKind()==='visits';const pruned=VNXTF.pruneSheetSizes(D,visits?sheetStore():D.customers,sheetKind());if(pruned&&pruned.changed)save();const rows=VNXTF.orderedTargetRows(visits?strattonRows():VNXTF.targetTableRows(D.customers,me));sheetMoveOn=false;sheetPick=null;sheetDrag=null;
 document.body.classList.add('tgtfull');
 const hydrated=VNXTF.hydrateTargetGeos(rows,window.localStorage);if(hydrated.length)save();
 if(strattonMap){strattonMap.remove();strattonMap=null}
 const head=visits?VNXTF.renderVisitsHeader(rows,{now:new Date(),name:(typeof ME!='undefined'&&ME&&ME.name)||''}):'';
 app.innerHTML=(D.demo?'<span class=demo>DEMO DATA: sample deals only.</span>':'')+head+VNXTF.renderStrattonTable(rows,sheetRenderBook(currentMapOn()));
 bindStrattonSheet(me);
 const exp=$('#tgtexport');if(exp)exp.onclick=()=>VNXTF.downloadMyMapsCsv(strattonRows(),sheetRenderBook(false));
 const mapBtn=$('#tgtmaptoggle');if(mapBtn)mapBtn.onclick=()=>{const on=!currentMapOn();currentMapOn(on);const card=document.querySelector('.tgtcard');if(card)card.setAttribute('data-map',on?'on':'off');mapBtn.setAttribute('aria-pressed',on?'true':'false');mapBtn.classList.toggle('on',on);if(on)drawStrattonMap(strattonRows());else if(strattonMap){strattonMap.remove();strattonMap=null}};
 const addCol=$('#tgtcoladd');if(addCol)addCol.onclick=()=>{const name=(prompt('Column name')||'').trim();if(!name)return;const r=VNXTF.addTargetColumn(D,name,'x'+uid().toString(36),sheetKind());if(!r.ok){toast('Name that column to add it.');return}save();view(sheetView())};
 const addRow=$('#tgtrowadd');if(addRow)addRow.onclick=()=>{const real=VNXTF.orderedTargetRows(strattonRows()).filter(Boolean);const r=VNXTF.appendSheetRow(sheetStore(),real,uid(),sheetOwner(me),sheetKind());if(!r.ok)return;save();view(sheetView())};
 const moveBtn=$('#tgtmove');if(moveBtn)moveBtn.onclick=()=>{if(!sheetPick||!sheetPick.field){toast('Tap a cell first.');return}sheetMoveOn=!sheetMoveOn;moveBtn.setAttribute('aria-pressed',sheetMoveOn?'true':'false');moveBtn.classList.toggle('on',sheetMoveOn);if(sheetMoveOn)toast('Tap the cell to move it to.')};
 const colsBtn=$('#tgtcols');const colPop=$('#tgtcolpop');if(colsBtn&&colPop){colsBtn.onclick=e=>{e.stopPropagation();const open=colPop.hasAttribute('hidden');if(open)colPop.removeAttribute('hidden');else colPop.setAttribute('hidden','');colsBtn.setAttribute('aria-expanded',open?'true':'false')};colPop.querySelectorAll('[data-restore]').forEach(b=>{b.onclick=()=>{const r=VNXTF.restoreSheetColumn(D,b.dataset.restore,sheetKind());if(!r.ok)return;save();view(sheetView())}});colPop.querySelectorAll('[data-resetsizes]').forEach(b=>{b.onclick=()=>{const r=VNXTF.resetSheetSizes(D,sheetKind());if(!r.ok||r.skipped){toast('Sizes are already default.');return}save();sheetToast('Sizes reset',r.undo);view(sheetView())}})}
 document.querySelectorAll('[data-colx]').forEach(b=>{b.onclick=e=>{e.stopPropagation();const r=VNXTF.deleteSheetColumn(D,b.dataset.colx,sheetKind());if(!r.ok){if(r.error==='locked')toast('That column stays.');return}save();sheetToast(r.hidden?'Column hidden':'Column deleted',r.undo);view(sheetView())}});
 rows.forEach(c=>{if(VNXTF.targetNeedsGeocode(c))scheduleStrattonGeo(c.id)});
 drawStrattonMap(rows)}
document.addEventListener('click',e=>{const pop=document.getElementById('tgtcolpop');if(!pop||pop.hasAttribute('hidden'))return;if(e.target.closest&&e.target.closest('.tgtcolmenu'))return;pop.setAttribute('hidden','');const b=document.getElementById('tgtcols');if(b)b.setAttribute('aria-expanded','false')});
document.addEventListener('keydown',e=>{if(!document.body.classList.contains('tgtfull'))return;const meta=e.ctrlKey||e.metaKey;if(!meta)return;const key=String(e.key||'').toLowerCase();if(key==='z'&&!e.shiftKey&&sheetUndo&&(sheetUndo.type==='move'||!sheetFieldEditing(e.target))){e.preventDefault();runSheetUndo();return}if(key==='x'&&sheetPick&&sheetPick.field&&!sheetFieldEditing(e.target)){e.preventDefault();sheetCut={id:sheetPick.id,field:sheetPick.field};toast('Cell cut. Select a cell and paste.');return}if(key==='v'&&sheetCut&&!sheetFieldEditing(e.target)){const td=(sheetPick&&sheetPick.td&&sheetPick.td.isConnected&&sheetPick.td)||(e.target.closest&&e.target.closest('#tgtb td[data-l]'));if(!td||td.getAttribute('data-l')==='#')return;e.preventDefault();commitSheetMove(sheetCut,td)}});
function visitsView(){sheetListKind='visits';if(typeof VNXTF!='undefined'&&VNXTF.ensureVisits)VNXTF.ensureVisits(D);document.body.classList.remove('dark');strattonTargetsView()}
function targetsView(){if(typeof VNXTF!='undefined'&&VNXTF.targetsMode(typeof ME!='undefined'?ME:null)==='table'){sheetListKind='targets';strattonTargetsView();return}const n=s=>D.customers.filter(c=>mine(c)&&acctSt(c)==s).length;app.innerHTML=(D.demo?'<span class=demo>DEMO DATA: sample deals only.</span>':'')+`<div class=card><div class=calbar><h2 style="margin:0">🎯 Targets</h2><button class=btn onclick="newCust('target')">＋ Add target</button></div>
<div class=seg style="margin:12px 0;width:max-content">${[['active','Active ('+n('target')+')'],['dead','Dead ('+n('dead')+')'],['all','All']].map(([k,l])=>`<a class="${tf.st==k?'on':''}" onclick="tf.st='${k}';view('targets')">${l}</a>`).join('')}</div>
${tf.st!='active'?`<select id=tfr style="margin-bottom:10px"><option value="">All reasons</option>${DEAD_R.map(r=>`<option ${tf.reason==r?'selected':''}>${r}</option>`).join('')}</select>`:''}
<p class=hint>🎙 Try “add target Metro Gym”, “mark Harbor dead, went with competitor”, “revive Harbor”, “show dead targets”, “move Metro to my customers”.</p><input id=cq placeholder="Search targets, contacts, reasons…" style="margin:4px 0 12px"><div id=cl>${targetRows('')}</div></div>`;
 $('#cq').oninput=e=>$('#cl').innerHTML=targetRows(e.target.value);if($('#tfr'))$('#tfr').onchange=e=>{tf.reason=e.target.value;view('targets')}}
// ---- render hooks
const _view6=view;view=function(v){flushStrattonSheet();const strattonSheet=v=='targets'&&typeof VNXTF!='undefined'&&VNXTF.targetsMode(typeof ME!='undefined'?ME:null)==='table';if(!strattonSheet&&v!='visits')document.body.classList.remove('tgtfull');if(v=='targets'){_view6('targets');targetsView();return}if(v=='visits'){_view6('visits');visitsView();return}_view6(v);
 if(v=='pipe')document.querySelectorAll('.board .deal').forEach(el=>{const d=D.deals.find(d=>d.id==+(el.getAttribute('onclick').match(/\d+/)||[])[0]);if(d&&!['Won','Lost'].includes(d.stage))el.querySelector('.dno').insertAdjacentHTML('afterend',` <span class="pb ${d.prob!=null?'set':''}" title="Close probability">${pct(d)}</span>`)})};
const _od6=openDeal;openDeal=function(id){_od6(id);const d=D.deals.find(d=>d.id==id);if(!d)return;const ns=$('#e_nextStep');if(ns){ns.outerHTML=nextSelect('e_nextStep',d.nextStep)}
 const st=$('#e_stage');if(st){st.parentElement.insertAdjacentHTML('afterend',`<div><label>Close % <span class="pb ${d.prob!=null?'set':''}">${pct(d)}</span></label><input id=e_prob type=number min=0 max=100 inputmode=numeric value="${d.prob!=null?Math.round(d.prob*100):''}" placeholder="${Math.round((PROB[d.stage]??0)*100)} (stage default)"></div>`);
  const pr=$('#e_prob');$('#es').addEventListener('click',()=>{d.prob=pr.value===''?null:Math.max(0,Math.min(100,+pr.value))/100;save();openDeal(id)})}
 const c=custById(d.customerId);if(c){const t=$('#app .tag');if(t)t.insertAdjacentHTML('beforeend',` · <span class="pb ${d.prob!=null?'set':''}">${pct(d)} to close</span>`)}};
const _oc6=openCust;openCust=function(id){_oc6(id);const c=custById(id);if(!c)return;const st=acctSt(c),btns=document.querySelector('#app .card .calbar>div:last-child');
 if(st=='dead'){const b=$('#app .acb');if(b){b.className='acb d';b.textContent='☠ Dead · '+(c.dead?.reason||'')}if(btns)btns.innerHTML=`<button class=btn onclick="revive(${c.id})">↺ Revive as target</button>`;const bk=$('#app .bk');if(bk){bk.textContent='← Targets';bk.setAttribute('onclick',"tf.st='dead';view('targets')")}document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.dataset.v=='targets'))}
 else if(st=='target'&&btns)btns.insertAdjacentHTML('beforeend',` <button class="btn g" onclick="deadModal(${c.id})">☠ Mark dead</button>`)};
const _sr6=showReview;showReview=function(x){_sr6(x);const ns=$('#r_nextStep');if(ns)ns.outerHTML=nextSelect('r_nextStep',x.nextStep)};
deadBackfill();
// ---- Page voice commands (Pipeline, Customers, Targets, close %)
const _command6=command;
command=function(t){const n=wordsToNum(t),l=n.toLowerCase().trim().replace(/[.!?]+$/,'');let m;
 const stg=w=>/target|prospect/.test(w)?'Target':/lost/.test(w)?'Lost':/won/.test(w)?'Won':w[0].toUpperCase()+w.slice(1);
 const dealRef=s=>{const k=s.match(/(?:deal\s+(?:number\s+|#\s*)?)?(?:vnxt-?\s*)?(\d{3,6})/);if(k&&findByNo(+k[1]))return findByNo(+k[1]);const d=findCompany(s);return d};
 if(m=l.match(/^(?:set|change|make|update)\s+(?:the\s+)?(?:close|closing|win)\s*(?:%|percent|percentage|probability|odds|chance)?\s+(?:for|on)\s+(.+?)\s+(?:to|at)\s+(\d{1,3})\s*(?:%|percent)?$/)||l.match(/^(?:set|put|make)\s+(.+?)\s+(?:to|at)\s+(\d{1,3})\s*(?:%|percent)(?:\s+(?:to close|close|chance))?$/)){const d=dealRef(m[1]);if(!d){toast('No deal found for '+m[1]);return true}d.prob=Math.min(100,+m[2])/100;d.log.unshift({t:Date.now(),x:'Close % set to '+m[2]+'% by voice.'});save();speak(`${d.company} set to ${m[2]} percent`);toast(`✔ ${dealNo(d)} ${d.company}: ${m[2]}% to close`);view('pipe');return true}
 if(m=l.match(/^(?:reset|clear)\s+(?:the\s+)?close\s*(?:%|percent)?\s+(?:for|on)\s+(.+)$/)){const d=dealRef(m[1]);if(d){d.prob=null;save();toast(`✔ ${dealNo(d)} back to stage default ${pct(d)}`);view('pipe')}return true}
 if(/^(?:show|open|go to)\s+(?:the\s+|my\s+)?pipeline$/.test(l)){view('pipe');speak('Pipeline');return true}
 if(m=l.match(/^(?:search|filter|find)\s+(?:the\s+)?(?:pipeline|deals)\s+(?:for|to|by)\s+(.+)$/)){view('pipe');$('#pq').value=m[1];$('#pq').dispatchEvent(new Event('input'));speak('Showing '+m[1]);return true}
 if(m=l.match(/^(?:show|filter)\s+(?:the\s+)?(?:pipeline\s+)?(?:to\s+)?(target|prospect|lead|demo|proposal|won|lost)s?\s*(?:deals|stage|column)?$/)){view('pipe');const s=stg(m[1]);const col=document.querySelector(`.col[data-s=${s}]`);if(col)col.scrollIntoView({behavior:'smooth',inline:'start',block:'nearest'});speak('Showing '+s);return true}
 if(m=l.match(/^(?:new|add|create|start)\s+(?:a\s+)?(?:new\s+)?(target|prospect|lead|demo|proposal)?\s*deal(?:\s+(?:for|with)\s+(.+))?$/)){view('pipe');newDealForm(m[1]?stg(m[1]):'Lead');if(m[2]){const c=findCust(m[2]);$('#n_acct').value=c?c.name:m[2].replace(/\b\w/g,x=>x.toUpperCase());$('#n_acct').dispatchEvent(new Event('input'))}speak('New deal');return true}
 if(/^(?:show|open|go to)\s+(?:my\s+)?(?:customers|accounts)$/.test(l)){view('customers');speak(typeof VNXTF!='undefined'&&VNXTF.isStrattonUser(typeof ME!='undefined'?ME:null)?'Your accounts':'Your customers');return true}
 if(/^(?:show|open|go to)\s+(?:my\s+)?(?:active\s+)?targets$/.test(l)){tf.st='active';tf.reason='';view('targets');speak('Targets');return true}
 if(/^(?:show|open|list)\s+(?:the\s+|my\s+)?dead\s+(?:targets|accounts|leads)$/.test(l)){tf.st='dead';tf.reason='';view('targets');speak('Dead targets');return true}
 if(m=l.match(/^(?:add|create|new)\s+(?:a\s+)?(?:new\s+)?(target|prospect|customer)\s+(?:called\s+|named\s+)?(.+)$/)){const st=/cust/.test(m[1])?'customer':'target',nm=t.trim().replace(/[.!?]+$/,'').split(/\s+/).slice(-m[2].split(/\s+/).length).join(' ').replace(/\b\w/g,x=>x.toUpperCase());let c=cust(nm);if(!c){c=custFor(nm);c.status=st;c.owner=REP.id;save()}speak(`Added ${nm}`);toast(`✔ ${st=='customer'?(typeof VNXTF!='undefined'&&VNXTF.accountsLabel?VNXTF.accountsLabel(typeof ME!='undefined'?ME:null).replace(/s$/,''):'My Customer'):'Target'} added: ${nm}`);openCust(c.id);return true}
 if(m=l.match(/^(?:open|show|pull up|go to)\s+(?:the\s+)?(?:customer|target|account)\s+(.+)$/)){const c=findCust(m[1]);if(!c){toast('No account found for '+m[1]);return true}openCust(c.id);speak(c.name);return true}
 if(m=l.match(/^(?:mark|move|set)\s+(.+?)\s+(?:as\s+|to\s+)?dead(?:\s*[,:-]?\s*(?:because|reason|they)?\s*(.*))?$/)){const c=findCust(m[1]);if(!c){toast('No account found for '+m[1]);return true}const rs=m[2]||'',r=DEAD_R.find(x=>rs.includes(x.toLowerCase()))||(/competitor|someone else|another (company|vendor)/.test(rs)?'Went with competitor':/in[- ]house/.test(rs)?'Went in-house':/budget|money|afford|price/.test(rs)?'No budget':/respon|ghost|answer/.test(rs)?'No response':/timing|later|next (year|quarter)/.test(rs)?'Bad timing':/not interested|no interest/.test(rs)?'Not interested':'Other');markDead(c.id,r,rs&&r=='Other'?rs:'');speak(`${c.name} marked dead. ${r}`);return true}
 if(m=l.match(/^(?:revive|reactivate|bring back|restore)\s+(.+?)(?:\s+(?:as a target|to targets))?$/)){const c=findCust(m[1]);if(!c){toast('No account found for '+m[1]);return true}revive(c.id);speak(`${c.name} revived`);return true}
 return _command6(t)};
// ---- ONE voice button per page ("Speak with Gemini"): by the page title; fills every field on the page AND runs voice commands.
// Gemini hook: window.VNXT_GEMINI_ENDPOINT / localStorage.vnxt_gemini_endpoint (Cloudflare Worker holding the Gemini key server-side).
// Contract: POST {transcript, page, fields:[{id,label,type,options,current}], commands:[...examples], today, tz}
//   -> {command:true} to run it as a voice command, or {values:{fieldId:value,...}}. No key ever ships to the browser.
const PageVoice=(()=>{const EP=()=>{const v=window.VNXT_GEMINI_ENDPOINT||localStorage.vnxt_gemini_endpoint||'https://vnxt-gemini.tss-receivables.workers.dev';return v=='off'?'':v};
 const ICON='<svg viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round"><rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4"/></svg>';
 const vis=el=>el.offsetParent!==null||el.type=='hidden';
 function fields(){return[...document.querySelectorAll('#app input,#app select,#app textarea,#vmodal input,#vmodal select')].filter(el=>el.id&&vis(el)&&!['file','checkbox','radio','hidden','password'].includes(el.type)&&!['pq','cq','tx'].includes(el.id)).map(el=>{const w=el.parentElement;const lab=(w&&[...w.children].find(x=>x.tagName=='LABEL'))?.textContent||el.getAttribute('aria-label')||el.placeholder||el.id;const f={id:el.id,label:lab.replace(/\s+/g,' ').trim(),type:el.tagName=='SELECT'?'select':el.tagName=='TEXTAREA'?'textarea':el.type||'text',current:el.value};if(f.type=='select')f.options=[...el.options].filter(o=>o.value!='__custom').map(o=>({value:o.value,text:o.text}));return f})}
 const kw=(f,re)=>re.test(f.label+' '+f.id);
 function localFill(t,fs){const out={},l=t.toLowerCase(),tw=wordsToNum(t);
  const mo=parseMoney(t,'mo'),dep=parseMoney(t,'dep'),fee=(tw.match(/\$?(\d[\d,]*)\s*(k)?\s*(?:dollars?\s*)?(?:in\s+)?(?:build|add-?on|setup)\s*fees?/i)||tw.match(/(?:build|add-?on)\s*fees?\s*(?:of|is|are|:)?\s*\$?(\d[\d,]*)(k)?/i));
  const date=parseDate(t),time=(()=>{const m=tw.toLowerCase().match(/\bat (\d{1,2})(?::(\d\d))?\s*(a\.?m\.?|p\.?m\.?)?/);if(!m)return'';let h=+m[1];if(/p/.test(m[3]||'')&&h<12)h+=12;else if(!m[3]&&h<8)h+=12;return String(h).padStart(2,'0')+':'+(m[2]||'00')})();
  const email=(l.replace(/\s+at\s+(?=[a-z0-9-]+\s+dot\s+)/g,'@').replace(/\s+dot\s+/g,'.').match(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/)||[])[0];
  const digits=l.replace(/\b(zero|oh)\b/g,'0').replace(/\bone\b/g,'1').replace(/\btwo\b/g,'2').replace(/\bthree\b/g,'3').replace(/\bfour\b/g,'4').replace(/\bfive\b/g,'5').replace(/\bsix\b/g,'6').replace(/\bseven\b/g,'7').replace(/\beight\b/g,'8').replace(/\bnine\b/g,'9').match(/(?:\d[\s().-]*){10}/);
  const pctM=tw.match(/(\d{1,3})\s*(?:%|percent)/i),acct=findCust(t),contact=parseContact(t);
  for(const f of fs){let v=null;
   if(f.type=='date')v=date||null;else if(f.type=='time')v=time||null;else if(f.type=='datetime-local')v=date||time?(date||iso(new Date()))+'T'+(time||'09:00'):null;
   else if(f.type=='email'||kw(f,/email/i))v=email||null;else if(f.type=='tel'||kw(f,/phone/i))v=digits?(d=>`(${d.slice(0,3)}) ${d.slice(3,6)}-${d.slice(6,10)}`)(digits[0].replace(/\D/g,'')):null;
   else if(f.type=='number'){if(kw(f,/dep/i))v=dep||null;else if(kw(f,/_mo|monthly|value/i))v=mo||null;else if(kw(f,/fee/i))v=fee?(+fee[1].replace(/,/g,''))*(fee[2]?1000:1):null;else if(kw(f,/prob|close/i))v=pctM?pctM[1]:null;else if(kw(f,/amount|total/i)){const m=tw.match(/\$?(\d+(?:\.\d\d)?)/);v=m?m[1]:null}}
   else if(f.type=='select'){const o=f.options||[];if(kw(f,/stage/i)&&/\b(target|prospect|lead|demo|proposal|won|lost|signed|closed)\b/.test(l))v=parseStage(t);else if(kw(f,/next/i)){const hit=o.find(x=>l.includes(x.text.toLowerCase()));v=hit?hit.value:null}else{const hit=o.map(x=>[x,(x.text.toLowerCase().split(/\W+/).filter(w=>w.length>3&&l.includes(w)).length)+(l.includes(x.text.toLowerCase())?5:0)]).sort((a,b)=>b[1]-a[1])[0];v=hit&&hit[1]>0?hit[0].value:null;if(!v&&kw(f,/type/i)&&o.some(x=>x.value==guessType(t)))v=guessType(t);if(!v&&kw(f,/categ/i)&&typeof expGuessCat=='function')v=expGuessCat(t);if(!v&&kw(f,/cust|acct|deal/i)&&acct){const h=o.find(x=>x.text.includes(acct.name));v=h?h.value:null}}}
   else if(f.type=='textarea'||kw(f,/note|what happened|x_x|l_x/i))v=t.trim();
   else if(kw(f,/contact|name/i)&&!kw(f,/company|c_name/i))v=contact||null;else if(kw(f,/acct|company|customer|merchant|c_name/i))v=acct?acct.name:(parseCompany(t)||null);
   else if(kw(f,/next/i))v=parseNext(t);else if(kw(f,/title/i))v=t.trim();
   if(v!=null&&v!=='')out[f.id]=String(v)}return out}
 async function interpret(t){const fs=fields();if(EP()){try{const ac=new AbortController(),to=setTimeout(()=>ac.abort(),15000);const r=await fetch(EP(),{signal:ac.signal,method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({transcript:t,page:document.querySelector('nav a.on')?.dataset.v||'detail',fields:fs,today:iso(new Date()),tz:Intl.DateTimeFormat().resolvedOptions().timeZone})});clearTimeout(to);if(r.ok){const j=await r.json();if(j.command)return{cmd:true,src:'gemini'};if(j.values)return{values:j.values,src:'gemini'}}}catch(e){}}return{values:localFill(t,fs),src:'local'}}
 function apply(vals){let n=0;for(const[id,v]of Object.entries(vals||{})){const el=document.getElementById(id);if(!el)continue;if(el.tagName=='SELECT'&&![...el.options].some(o=>o.value==v))continue;el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));el.classList.add('pvfill');setTimeout(()=>el.classList.remove('pvfill'),1600);n++}return n}
 async function handle(t){if(command(t))return'command';const r=await interpret(t);if(r.cmd){command(t);return'command'}const n=apply(r.values);if(n){toast(`✨ Filled ${n} field${n>1?'s':''}${r.src=='gemini'?' with VNXT':''}. Check, then save.`);return n}const fs=fields();if(!fs.length){toast('Heard: “'+t+'”. Try a voice command like “show my '+(typeof VNXTF!='undefined'&&VNXTF.isStrattonUser(typeof ME!='undefined'?ME:null)?'accounts':'customers')+'”.');return 0}toast('Heard: “'+t+'”, but nothing matched these fields.');return 0}
 let S=null;
 let CUR={};function ctl(){const tip=CUR.tip,btn=CUR.btn;if(!tip||!btn)return;btn.classList.toggle('on',!!S&&!S.muted);btn.classList.toggle('muted',!!S&&S.muted);if(!S){tip.style.display='none';return}tip.style.display='block';
  tip.innerHTML=`<div class=pvtx>${esc(S.tx+(S.interim?' '+S.interim:''))||(S.muted?'Muted':'Listening…')}</div><div class=pvctl><button type=button class="btn g sm" id=pvmute>${S.muted?'🎙 Unmute':'🔇 Mute'}</button> <button type=button class="btn sm" id=pvdone>✔ Done</button></div>`;
  $('#pvmute').onclick=e=>{e.stopPropagation();S.muted?unmute():mute()};$('#pvdone').onclick=e=>{e.stopPropagation();done()}}
 function startRec(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;const r=new SR();r.lang='en-US';r.interimResults=true;r.continuous=true;S.r=r;
  r.onresult=e=>{let it='';for(let i=e.resultIndex;i<e.results.length;i++){const s=e.results[i][0].transcript;if(e.results[i].isFinal)S.tx=(S.tx+' '+s).trim();else it+=s}S.interim=it;ctl()};
  r.onerror=e=>{if(e.error=='not-allowed'){toast('Microphone blocked. Allow mic access.');S=null;ctl()}};
  r.onend=()=>{if(S&&!S.muted&&!S.finishing){try{r.start()}catch(e){}}};try{r.start()}catch(e){}}
 function mute(){if(!S||S.muted)return;S.muted=true;if(S.interim){S.tx=(S.tx+' '+S.interim).trim();S.interim=''}try{S.r.stop()}catch(e){}ctl()}
 function unmute(){if(!S||!S.muted)return;S.muted=false;startRec();ctl()}
 async function done(){if(!S)return;const s=S;s.finishing=true;try{s.r.stop()}catch(e){}const tx=(s.tx+' '+(s.interim||'')).trim();S=null;const btn=CUR.btn,tip=CUR.tip,fn=CUR.fn||handle;ctl();if(!tx)return;btn&&btn.classList.add('busy');if(tip){tip.style.display='block';tip.textContent='VNXT is filling it in…'}await fn(tx);btn&&btn.classList.remove('busy');if(tip)tip.style.display='none'}
 function listen(btn,fn){CUR={btn,tip:btn.parentElement.querySelector('.pvtip'),fn};const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(S){done();return}if(!SR){const t=prompt('VNXT needs Chrome, Edge or Safari. Type what you would say:');if(t)(fn||handle)(t);return}if(typeof recOn!='undefined'&&recOn)toggleMic();
  S={tx:'',interim:'',muted:false};startRec();ctl()}
 function place(){if(!app||app.classList.contains('hide')||app.querySelector('.voice')){$('#pvbtn')?.remove();return}if(document.body.classList.contains('tgtfull')){$('#pvbtn')?.remove();app.querySelectorAll('h2.pvhead').forEach(n=>n.remove());return}let h=app.querySelector('h1,h2');if(!h){const nm=document.querySelector('nav a.on')?.textContent.replace(/[^\w\s]/g,'').trim()||'';app.insertAdjacentHTML('afterbegin',`<h2 class=pvhead>${esc(nm)}</h2>`);h=app.querySelector('h2.pvhead')}if(h.querySelector('#pvbtn'))return;$('#pvbtn')?.remove();
  h.insertAdjacentHTML('beforeend',`<span id=pvbtn class=pvwrap><button type=button class=pvb title="VNXT" aria-label="VNXT: fill this page or give a command">${ICON}<span>VNXT</span></button><span id=pvtip class=pvtip></span></span>`);$('#pvbtn .pvb').onclick=e=>{e.stopPropagation();listen(e.currentTarget)}}
 new MutationObserver(place).observe(app,{childList:true,subtree:false});place();
 function button(fn){const w=document.createElement('span');w.className='pvwrap';w.innerHTML=`<button type=button class=pvb title="VNXT" aria-label="VNXT">${ICON}<span>VNXT</span></button><span class=pvtip></span>`;w.firstChild.onclick=e=>{e.stopPropagation();listen(e.currentTarget,fn)};return w}
 return{interpret,localFill,handle,fields,mute,unmute,done,state:()=>S,button}})();

// ---- Big mic: Mute / Unmute + Done while talking (keeps transcript; unmute appends)
let micMuted=false;const _ui7=ui;
ui=function(){_ui7();const w=$('#mw');if(!w)return;w.classList.toggle('muted',micMuted);const b=$('#mic');if(b&&micMuted)b.setAttribute('aria-label','Muted. Tap to unmute');
 let c=$('#mctl');if(!c){w.insertAdjacentHTML('afterend','<div id=mctl class=mctl></div>');c=$('#mctl')}
 c.innerHTML=recOn||micMuted?`<button type=button class="btn g" id=mmute>${micMuted?'🎙 Unmute':'🔇 Mute'}</button> <button type=button class=btn id=mdone>✔ Done</button>`:'';
 if(recOn||micMuted){$('#mmute').onclick=()=>micMuted?micUnmute():micMute();$('#mdone').onclick=micDone}
 if(micMuted)$('#ms').textContent='Muted. Your words so far are kept. Unmute to keep talking, or Done.'};
function micMute(){if(!recOn)return;micMuted=true;recOn=false;try{rec.stop()}catch(e){}ui()}
function micUnmute(){micMuted=false;finalTx=$('#tx').value?$('#tx').value.trim()+' ':'';recOn=true;try{rec.start()}catch(e){}ui()}
function micDone(){if(micMuted){micMuted=false;ui();process();return}if(recOn)toggleMic()}
const _tm7=toggleMic;toggleMic=function(){if(micMuted){micUnmute();return}_tm7()};
const _view7=view;view=function(v){if(v!='voice'&&(recOn||micMuted)){micMuted=false;if(recOn){recOn=false;try{rec.stop()}catch(e){}}}_view7(v)};

// ---- Commission Calculator lives inside My Commission (old 'calc' view and #calculator route redirect there)
const _view8=view;view=function(v){if(v=='calc'){view('mycomm');const k=$('#mccalc');if(k)setTimeout(()=>k.scrollIntoView({behavior:'smooth',block:'start'}),50);return}_view8(v);
 if(v=='mycomm'){const first=app.querySelector('.card');if(first&&!$('#mccalc')){first.insertAdjacentHTML('afterend',`<div class="card dk" id=mccalc><h2>🧮 Commission Calculator</h2><p class=hint>Try any deal. Updates as you type, or say “calculate 2000 deposit 300 a month”.</p>${calcBox('k',{deposit:2000,value:300},true)}</div>`);wireCalc('k')}}};
function calcFill(t){const tw=wordsToNum(t),dep=parseMoney(t,'dep'),mo=parseMoney(t,'mo'),fee=tw.match(/\$?(\d[\d,]*)\s*(k)?\s*(?:dollars?\s*)?(?:in\s+)?(?:build|add-?on|setup)\s*fees?/i)||tw.match(/(?:build|add-?on)\s*fees?\s*(?:of|is|are|:)?\s*\$?(\d[\d,]*)(k)?/i);
 const set=(id,v)=>{const e=$('#'+id);if(e&&v!=null){e.value=v;e.dispatchEvent(new Event('input'))}};set('k_dep',dep||0);set('k_mo',mo||0);set('k_fee',fee?(+fee[1].replace(/,/g,''))*(fee[2]?1000:1):0);
 const m=$('#k_mult');if(m){m.checked=/with (the )?multiplier/i.test(t)&&!/without/i.test(t);m.dispatchEvent(new Event('change'))}const tot=calc({deposit:+$('#k_dep').value,monthly:+$('#k_mo').value,fees:+$('#k_fee').value,mult:m&&m.checked});speak('That deal pays you '+money(tot.total));$('#mccalc').scrollIntoView({behavior:'smooth',block:'start'})}
const _command8=command;command=function(t){if(/^(calc|calculate|figure|what (would|does)|run the numbers)\b/i.test(t.trim())&&/\d|hundred|thousand/i.test(t)){view('calc');setTimeout(()=>calcFill(t),80);return true}if(/^(open|show)\s+(the\s+)?(commission\s+)?calculator$/i.test(t.trim())){view('calc');return true}return _command8(t)};
window.addEventListener('hashchange',()=>{if(/^#calc/.test(location.hash)&&sessionStorage.vnxt_crm)view('calc')});
const _start8=start;start=function(){_start8();if(/^#calc/.test(location.hash))view('calc')};

// ---- Lost reason popup (own voice button: picks the reason + fills the explanation from one sentence)
const LOST_R=['Price too high','Went with competitor','Went in-house','No budget','Bad timing','No decision / went dark','Not a fit','Other'];
function reasonFrom(t,list){const l=t.toLowerCase();const hit=list.find(x=>l.includes(x.toLowerCase()));if(hit)return hit;const R=[[/competitor|someone else|(another|other|different|cheaper) (company|vendor|agency|provider|option|guy|developer|shop)|went with (an?|the) /,'Went with competitor'],[/in[- ]house|themselves|own team|nephew|their it guy/,'Went in-house'],[/too (expensive|high|pricey)|price|cost/,'Price too high'],[/budget|money|afford|cash/,'No budget'],[/timing|later|next (year|quarter|month)|not now|busy/,'Bad timing'],[/ghost|dark|no (response|answer|reply)|stopped (responding|answering)|never heard/,'No decision / went dark'],[/not interested|no interest/,'Not interested'],[/fit|need|small|too big/,'Not a fit']];for(const[re,r]of R)if(re.test(l)&&list.includes(r))return r;return list.includes('Other')?'Other':list[0]}
function voiceInModal(selId,noteId,list){const h=document.querySelector('#vmodal h2');if(!h)return;const w=PageVoice.button(async t=>{const r=reasonFrom(t,list),s=$('#'+selId),n=$('#'+noteId);if(s){s.value=r;s.classList.add('pvfill')}if(n){n.value=t.trim().replace(/^\w/,x=>x.toUpperCase());n.classList.add('pvfill')}setTimeout(()=>{s&&s.classList.remove('pvfill');n&&n.classList.remove('pvfill')},1600);toast('✨ Reason: '+r+'. Edit if needed, then confirm.')});w.classList.add('pvmodal');h.insertAdjacentElement('afterend',w)}
function lostModal(d){if($('#vmodal'))return;d.askedL=1;save();document.body.insertAdjacentHTML('beforeend',`<div id=vmodal class=vmodal><div class=vm><div class=vmi>📉</div><h2>Why was ${esc(d.company)} lost?</h2><p class=hint style="color:#8fa3bd">${dealNo(d)} · tap Speak and say why, or pick below.</p><label style="color:#cfd8e3;text-align:left">Reason</label><select id=lo_r>${LOST_R.map(r=>`<option>${r}</option>`).join('')}</select><label style="color:#cfd8e3;text-align:left">Explanation</label><textarea id=lo_n rows=3 placeholder="e.g. They went with a cheaper agency, check back in Q2"></textarea><br><br><button class=btn id=lo_ok>✔ Confirm</button> <button class="btn g" onclick="closeModal()">Skip</button></div></div>`);
 voiceInModal('lo_r','lo_n',LOST_R);$('#lo_ok').onclick=()=>{d.lost={reason:$('#lo_r').value,note:$('#lo_n').value.trim(),t:Date.now()};d.log.unshift({t:Date.now(),x:'Lost: '+d.lost.reason+(d.lost.note?' — '+d.lost.note:'')});const c=custById(d.customerId);if(c)c.log.push({id:uid(),type:'note',t:Date.now(),x:`${dealNo(d)} lost: ${d.lost.reason}${d.lost.note?' — '+d.lost.note:''}`});save();closeModal();toast('✔ Lost reason saved: '+d.lost.reason)}}
setInterval(()=>{if(!D.deals||$('#vmodal'))return;const d=D.deals.find(d=>d.stage=='Lost'&&!d.lost&&!d.askedL&&!d.lostSeed);if(d)lostModal(d)},900);
if(D.deals)D.deals.forEach(d=>{if(d.stage=='Lost'&&!d.lost&&!d.askedL)d.lostSeed=1});
const _dm9=deadModal;deadModal=function(id){_dm9(id);voiceInModal('dd_r','dd_n',DEAD_R)};
const _od9=openDeal;openDeal=function(id){_od9(id);const d=D.deals.find(d=>d.id==id);if(d&&d.stage=='Lost'){const t=$('#app .tag');if(t)t.insertAdjacentHTML('afterend',`<p class=lostr>📉 Lost: <b>${esc(d.lost?.reason||'No reason yet')}</b>${d.lost?.note?' — '+esc(d.lost.note):''} <a class=bk onclick="lostModal(D.deals.find(x=>x.id==${id}))">${d.lost?'Edit':'Add reason'}</a></p>`)}};
function questionnairesView(){D.questionnaires=D.questionnaires||[];if(!Array.isArray(D.questionnaires))D.questionnaires=[];
 document.body.classList.remove('dark');
 app.innerHTML=(D.demo?'<span class=demo>DEMO DATA: sample deals only.</span>':'')+VNXTF.renderQuestionnaires(D.questionnaires);
 const mark=t=>{const s=$('#qnsaved');if(s)s.textContent=t||''};
 const add=()=>{const r=VNXTF.addQuestionnaire(D.questionnaires,{id:uid(),title:$('#qn_title').value,link:$('#qn_link').value});if(!r.ok){toast(r.error==='title'?'Add a title.':'Use an http or https link.');return}save();questionnairesView();mark('Saved')};
 $('#qnadd').onclick=add;
 ['#qn_title','#qn_link'].forEach(sel=>{const el=$(sel);if(el)el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();add()}})});
 document.querySelectorAll('#qnb [data-f]').forEach(el=>{el.addEventListener('change',()=>{const r=VNXTF.updateQuestionnaire(D.questionnaires,el.dataset.id,el.dataset.f,el.value);if(!r.ok){toast(r.error==='title'?'Add a title.':'Use an http or https link.');questionnairesView();return}save();if(el.dataset.f==='link'){questionnairesView();mark('Saved')}else mark('Saved')})});
 document.querySelectorAll('#qnb [data-share]').forEach(b=>{b.onclick=async()=>{const q=D.questionnaires.find(item=>item&&item.id==b.dataset.share);try{const r=await VNXTF.shareQuestionnaire(q);if(r&&r.toast)toast(r.toast)}catch(e){if(!(e&&e.name==='AbortError'))toast('Could not share the link')}}});
 document.querySelectorAll('#qnb [data-copy]').forEach(b=>{b.onclick=async()=>{const q=D.questionnaires.find(item=>item&&item.id==b.dataset.copy);const text=VNXTF.questionnaireCopyValue(q);if(!text){toast('No link to copy');return}try{if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(text);else{const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove()}toast('Link copied')}catch(e){toast('Could not copy the link')}}});
 document.querySelectorAll('#qnb [data-del]').forEach(b=>{b.onclick=()=>{const q=D.questionnaires.find(item=>item&&item.id==b.dataset.del);if(!confirm('Delete '+(q&&q.title?q.title:'this questionnaire')+'?'))return;VNXTF.deleteQuestionnaire(D.questionnaires,b.dataset.del);save();questionnairesView()}});
 scrollTo(0,0)}
const _viewQn=view;view=function(v){if(v=='questionnaires'){_viewQn('questionnaires');questionnairesView();return}_viewQn(v)};
let speechUndo=null;
function speechToast(msg,undo){speechUndo=undo||null;const t=$('#toast');if(!t)return;t.textContent='';t.appendChild(document.createTextNode(msg+(undo?' ':'')));if(undo){const b=document.createElement('button');b.type='button';b.className='tgtundo';b.textContent='Undo';b.onclick=()=>runSpeechUndo();t.appendChild(b)}t.style.display='block';clearTimeout(t._);t._=setTimeout(()=>{t.style.display='none';speechUndo=null},5000)}
function runSpeechUndo(){const u=speechUndo;speechUndo=null;if(!u)return;D.speeches=Array.isArray(D.speeches)?D.speeches:[];const r=VNXTF.undoSpeech(D.speeches,u);if(!r||!r.ok){toast('Nothing to undo');return}save();view('speech');toast('Undone')}
function growSpeech(el){if(!el)return;el.style.height='auto';el.style.height=Math.max(140,el.scrollHeight)+'px'}
function speechesView(opts){opts=opts||{};const y=opts.keepScroll?window.scrollY:0;
 const seeded=VNXTF.ensureSpeeches(D,[uid(),uid(),uid()],Date.now());
 if(!seeded.ok)return;
 if(seeded.seeded)save();
 document.body.classList.remove('dark');
 app.innerHTML=(D.demo?'<span class=demo>DEMO DATA: sample deals only.</span>':'')+VNXTF.renderSpeeches(D.speeches);
 const mark=t=>{const s=$('#spsaved');if(s)s.textContent=t||''};
 document.querySelectorAll('#splist textarea.sptext').forEach(growSpeech);
 const commit=el=>{const r=VNXTF.updateSpeech(D.speeches,el.dataset.id,el.dataset.f,el.value);if(!r||!r.ok||r.skipped)return;save();mark('Saved')};
 document.querySelectorAll('#splist [data-f]').forEach(el=>{el.addEventListener('input',()=>{if(el.tagName==='TEXTAREA')growSpeech(el);commit(el)});el.addEventListener('change',()=>commit(el))});
 const add=()=>{const r=VNXTF.addSpeech(D.speeches,{id:uid(),title:'',text:'',updatedAt:Date.now()});if(!r.ok)return;save();speechesView({keepScroll:true,focusId:r.speech.id});mark('Saved')};
 const addBtn=$('#spadd');if(addBtn)addBtn.onclick=add;
 document.querySelectorAll('#splist [data-del]').forEach(b=>{b.onclick=()=>{const r=VNXTF.deleteSpeech(D.speeches,b.dataset.del);if(!r.ok)return;save();const title=(r.removed&&String(r.removed.title||'').trim())||'Speech';speechesView({keepScroll:true});speechToast(title+' deleted',r.undo)}});
 document.querySelectorAll('#splist [data-copy]').forEach(b=>{b.onclick=async()=>{const s=D.speeches.find(item=>item&&item.id==b.dataset.copy);const text=VNXTF.speechCopyValue(s);if(!text){toast('Nothing to copy');return}try{if(navigator.clipboard&&navigator.clipboard.writeText)await navigator.clipboard.writeText(text);else{const ta=document.createElement('textarea');ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove()}toast('Text copied')}catch(e){toast('Could not copy the text')}}});
 document.querySelectorAll('#splist [data-move]').forEach(b=>{b.onclick=()=>{const r=VNXTF.moveSpeech(D.speeches,b.dataset.id,b.dataset.move);if(!r.ok)return;save();speechesView({keepScroll:true});mark('Saved')}});
 if(opts.keepScroll)scrollTo(0,y);else scrollTo(0,0);
 if(opts.focusId!=null){const box=document.querySelector('#splist .spbox[data-id="'+String(opts.focusId).replace(/"/g,'')+'"] [data-f="title"]');if(box){box.focus();box.scrollIntoView({block:'nearest'})}}}
const _viewSp=view;view=function(v){if(v=='speech'){_viewSp('speech');speechesView();return}_viewSp(v)};
