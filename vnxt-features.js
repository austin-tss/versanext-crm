// Shared CRM behavior for the Targets table, Add Customer, and Schedule Demo.
// Loaded in the browser and required by tests. Persistence stays on the customer
// and event records that save() already syncs.
(function(g){
 const CALL_OUTCOMES=[
  'Answered - Interested',
  'Answered - Interested, call back another time',
  'Answered - Uninterested',
  'Voicemail',
  "Didn't answer"
 ];
 const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
 const TIME_RE=/^\d{2}:\d{2}$/;
 function validDate(s){if(!DATE_RE.test(s))return false;const p=s.split('-').map(Number),dt=new Date(Date.UTC(p[0],p[1]-1,p[2]));return dt.getUTCFullYear()===p[0]&&dt.getUTCMonth()===p[1]-1&&dt.getUTCDate()===p[2]}
 function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
 function isStrattonUser(me){return !!(me&&String(me.u||'').toLowerCase()==='stratton')}
 function targetsMode(me){return isStrattonUser(me)?'table':'classic'}
 function acctStatus(c){return (c&&c.status)||'target'}
 function targetPhone(c){if(!c)return'';if(c.phone)return c.phone;const p=c.contacts&&c.contacts[0];return (p&&p.phone)||''}
 function targetEmail(c){if(!c)return'';if(c.email)return c.email;const p=c.contacts&&c.contacts[0];return (p&&p.email)||''}
 function targetNotes(c){if(!c)return'';if(typeof c.notes==='string')return c.notes;if(c.notes==null&&typeof c.note==='string')return c.note;return''}
 function targetTableRows(customers,me){
  if(!isStrattonUser(me))return [];
  const rep=me.role!=='admin';
  return (customers||[]).filter(c=>{
   if(!c||acctStatus(c)!=='target')return false;
   const o=String(c.owner||'').toLowerCase();
   if(!o||o==='stratton')return true;
   // ownCheck stamps a missing owner with the legacy rep id before a save.
   if(rep&&o==='austin')return true;
   return false;
  });
 }
 function newTargetRecord(id,owner){return {id:id,name:'',phone:'',email:'',address:'',contacts:[],log:[],status:'target',owner:owner||'stratton',dateTalked:'',callOutcome:'',notes:''}}
 function newCustomerRecord(id,owner){return {id:id,name:'',phone:'',email:'',address:'',contacts:[],log:[],status:'customer',owner:owner||''}}
 function addCustomerFlow(st){st=st||'customer';return st==='customer'?{kind:'form',prompt:false}:{kind:'prompt',prompt:true,label:'Target (company) name?'}}
 function beginAddCustomer(D,st,id,owner){
  const flow=addCustomerFlow(st);
  if(flow.kind==='form'){const c=newCustomerRecord(id,owner);c.draft=true;D.customers=D.customers||[];D.customers.push(c);return {prompted:false,customer:c,openId:c.id}}
  return {prompted:true,label:flow.label};
 }
 function customersForSave(customers){return (customers||[]).filter(c=>c&&!c.draft)}
 function applyTargetField(c,field,value,deals){
  if(!c)return {ok:false,error:'missing'};
  const v=value==null?'':String(value);
  if(field==='name'){c.name=v.trim();(deals||[]).forEach(d=>{if(d&&d.customerId==c.id)d.company=c.name})}
  else if(field==='phone'){c.phone=v.trim();if(c.contacts&&c.contacts[0])c.contacts[0].phone=c.phone}
  else if(field==='email'){c.email=v.trim();if(c.contacts&&c.contacts[0])c.contacts[0].email=c.email}
  else if(field==='dateTalked'){const d=v.trim();if(d&&!validDate(d))return {ok:false,error:'date'};c.dateTalked=d}
  else if(field==='callOutcome'){const o=v.trim();if(o&&CALL_OUTCOMES.indexOf(o)<0&&o!==(c.callOutcome||''))return {ok:false,error:'outcome'};c.callOutcome=o}
  else if(field==='notes'){c.notes=v.replace(/\r\n/g,'\n')}
  else return {ok:false,error:'field'};
  return {ok:true,customer:c};
 }
 function deleteTarget(customers,id){const i=(customers||[]).findIndex(c=>c&&c.id==id);if(i<0)return {ok:false};const removed=customers.splice(i,1)[0];return {ok:true,removed:removed}}
 function outcomeOptions(current){const o=[''].concat(CALL_OUTCOMES);if(current&&o.indexOf(current)<0)o.push(current);return o}
 function renderStrattonTable(rows){
  const body=(rows||[]).map(c=>{
   const id=c.id,oc=c.callOutcome||'';
   const sel=outcomeOptions(oc).map(o=>`<option value="${esc(o)}"${o===oc?' selected':''}>${o?esc(o):'—'}</option>`).join('');
   return `<tr data-id="${id}"><td data-l="Company Name"><input data-id="${id}" data-f="name" value="${esc(c.name||'')}" aria-label="Company Name" autocomplete="off"></td><td data-l="Phone Number"><input data-id="${id}" data-f="phone" type="tel" value="${esc(targetPhone(c))}" aria-label="Phone Number" autocomplete="off"></td><td data-l="Email"><input data-id="${id}" data-f="email" type="email" value="${esc(targetEmail(c))}" aria-label="Email" autocomplete="off"></td><td data-l="Date Talked"><input data-id="${id}" data-f="dateTalked" type="date" value="${esc(c.dateTalked||'')}" aria-label="Date Talked"></td><td data-l="Call Outcome"><select data-id="${id}" data-f="callOutcome" aria-label="Call Outcome">${sel}</select></td><td class="tgtnotes" data-l="Notes"><textarea data-id="${id}" data-f="notes" class="tgtnote" rows="2" aria-label="Notes" placeholder="Add a note" autocomplete="off">${esc(targetNotes(c))}</textarea></td><td data-l=""><button type="button" class="btn g sm" data-del="${id}">Delete</button></td></tr>`;
  }).join('');
  return `<div class="card tgtcard"><div class="calbar"><h2 style="margin:0">🎯 Targets</h2><span id="tgtsaved"></span><button type="button" class="btn" id="tgtadd">＋ Add row</button></div><p class="hint">Every row is one target. Edits, including notes, save to your CRM automatically.</p><div class="tgtwrap"><table class="tgtable"><thead><tr><th>Company Name</th><th>Phone Number</th><th>Email</th><th>Date Talked</th><th>Call Outcome</th><th class="tgtnotes">Notes</th><th></th></tr></thead><tbody id="tgtb">${body||'<tr class="tgtempty"><td colspan="7">No targets yet. Add a row to start your call list.</td></tr>'}</tbody></table></div></div>`;
 }
 function buildDemoEvent(customer,input,id){
  input=input||{};
  const date=String(input.date||'').trim();
  const time=String(input.time||'').trim()||'09:00';
  const title=String(input.title||'').trim()||('Product demo'+(customer&&customer.name?' with '+customer.name:''));
  const location=String(input.location||'').trim();
  const notes=String(input.notes||'').trim();
  const deals=input.deals||[];
  const deal=deals.find(d=>d&&d.customerId==customer.id&&d.stage!=='Won'&&d.stage!=='Lost');
  const ev={id:id,type:'demo',title:title,date:date,time:time,customerId:customer.id,location:location,notes:notes};
  if(deal)ev.dealId=deal.id;else if(input.dealId)ev.dealId=input.dealId;
  return ev;
 }
 function commitDemo(D,customerId,input,id){
  const c=(D.customers||[]).find(x=>x&&x.id==customerId);
  if(!c)return {ok:false,error:'missing'};
  const date=String((input&&input.date)||'').trim();
  if(!validDate(date))return {ok:false,error:'date'};
  const time=String((input&&input.time)||'').trim();
  if(time&&!TIME_RE.test(time))return {ok:false,error:'time'};
  const ev=buildDemoEvent(c,input,id);
  D.events=D.events||[];
  D.events.push(ev);
  return {ok:true,event:ev};
 }
 function demosFor(events,customerId){return (events||[]).filter(e=>e&&e.type==='demo'&&e.customerId==customerId).slice().sort((a,b)=>((a.date||'')+' '+(a.time||'')).localeCompare((b.date||'')+' '+(b.time||'')))}
 function nextDemo(events,customerId,today){const all=demosFor(events,customerId);if(!all.length)return null;if(!today)return all[0];return all.find(e=>e.date>=today)||null}
 function calendarOn(events,date){return (events||[]).filter(e=>e&&e.date===date).slice().sort((a,b)=>(a.time||'').localeCompare(b.time||''))}
 function renderDemoSummary(ev){if(!ev)return '';let s='<span class="demowhen">Demo '+esc(ev.date||'');if(ev.time)s+=' · '+esc(ev.time);if(ev.location)s+=' · '+esc(ev.location);return s+'</span>'}
 function scheduleDemoButton(id){return `<button type="button" class="btn sm schedemo" onclick="event.stopPropagation();scheduleDemo(${Number(id)})">Schedule Demo</button>`}
 const api={CALL_OUTCOMES,esc,isStrattonUser,targetsMode,acctStatus,targetPhone,targetEmail,targetNotes,targetTableRows,newTargetRecord,newCustomerRecord,addCustomerFlow,beginAddCustomer,customersForSave,applyTargetField,deleteTarget,renderStrattonTable,buildDemoEvent,commitDemo,demosFor,nextDemo,calendarOn,renderDemoSummary,scheduleDemoButton};
 g.VNXTF=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
