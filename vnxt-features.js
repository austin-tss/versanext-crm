// Shared CRM behavior for the Targets table, Add Customer, and Schedule Demo.
// Loaded in the browser and required by tests. Persistence stays on the customer
// and event records that save() already syncs.
(function(g){
 const CALL_OUTCOMES=[
  'Answered - Interested',
  'Answered - Interested, call back another time',
  'Answered - Uninterested',
  'Voicemail',
  "Didn't answer",
  'Owner was not there'
 ];
 const DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
 const TIME_RE=/^\d{2}:\d{2}$/;
 const ACCOUNT_SAVE_DEBOUNCE_MS=400;
 const SHEET_INPUT_DEBOUNCE_MS=400;
 function validDate(s){if(!DATE_RE.test(s))return false;const p=s.split('-').map(Number),dt=new Date(Date.UTC(p[0],p[1]-1,p[2]));return dt.getUTCFullYear()===p[0]&&dt.getUTCMonth()===p[1]-1&&dt.getUTCDate()===p[2]}
 function esc(s){return String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]))}
 function isStrattonUser(me){return !!(me&&String(me.u||'').toLowerCase()==='stratton')}
 function targetsMode(me){return isStrattonUser(me)?'table':'classic'}
 function accountsLabel(me){return isStrattonUser(me)?'My Accounts':'My Customers'}
 function acctStatus(c){return (c&&c.status)||'target'}
 function targetPhone(c){if(!c)return'';if(c.phone)return c.phone;const p=c.contacts&&c.contacts[0];return (p&&p.phone)||''}
 function targetEmail(c){if(!c)return'';if(c.email)return c.email;const p=c.contacts&&c.contacts[0];return (p&&p.email)||''}
 function targetAddress(c){return (c&&typeof c.address==='string')?c.address:(c&&c.address!=null?String(c.address):'')}
 function targetManager(c){return (c&&typeof c.manager==='string')?c.manager:(c&&c.manager!=null?String(c.manager):'')}
 function targetManagerPhone(c){return (c&&typeof c.managerPhone==='string')?c.managerPhone:(c&&c.managerPhone!=null?String(c.managerPhone):'')}
 function targetNotes(c){if(!c)return'';if(typeof c.notes==='string')return c.notes;if(c.notes==null&&typeof c.note==='string')return c.note;return''}
 function accountPeopleLabel(c){
  const names=(c&&Array.isArray(c.contacts)?c.contacts:[]).map(p=>String(p&&p.name||'').trim()).filter(Boolean);
  if(names.length)return names.join(', ');
  return String(targetManager(c)||'').trim();
 }
 function accountContactFallback(c){
  const name=String(targetManager(c)||'').trim();
  const phone=String(targetManagerPhone(c)||'').trim();
  if(!name&&!phone)return '';
  let html='';
  if(name)html+='<p class=hint>Manager: '+esc(name)+'</p>';
  if(phone)html+='<p class=hint>Manager phone: '+esc(phone)+'</p>';
  return html;
 }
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
 function newTargetRecord(id,owner){return {id:id,name:'',manager:'',managerPhone:'',phone:'',email:'',address:'',contacts:[],log:[],status:'target',owner:owner||'stratton',dateTalked:'',dateTalked2:'',dateTalked3:'',callOutcome:'',callOutcome2:'',callOutcome3:'',notes:''}}
 function newVisitRecord(id,owner){const r=newTargetRecord(id,owner||'');r.visitDate='';r.status='visit';return r}
 function newCustomerRecord(id,owner){return {id:id,name:'',manager:'',managerPhone:'',phone:'',email:'',address:'',contacts:[],log:[],status:'customer',owner:owner||''}}
 function addCustomerFlow(st){st=st||'customer';return st==='customer'?{kind:'form',prompt:false}:{kind:'prompt',prompt:true,label:'Target (company) name?'}}
 function beginAddCustomer(D,st,id,owner){
  const flow=addCustomerFlow(st);
  if(flow.kind==='form'){const c=newCustomerRecord(id,owner);c.draft=true;D.customers=D.customers||[];D.customers.push(c);return {prompted:false,customer:c,openId:c.id}}
  return {prompted:true,label:flow.label};
 }
 function customersForSave(customers){return (customers||[]).filter(c=>c&&!c.draft)}
 function accountText(v){return String(v==null?'':v).trim()}
 function accountIsBlank(c,deals,events){
  if(!c)return true;
  if(accountText(c.name)||accountText(c.phone)||accountText(c.email)||accountText(c.address)||accountText(c.manager)||accountText(c.managerPhone))return false;
  if((c.contacts||[]).length)return false;
  if((c.log||[]).length)return false;
  if((deals||[]).some(d=>d&&d.customerId==c.id))return false;
  if((events||[]).some(e=>e&&e.customerId==c.id))return false;
  return true;
 }
 function flushAccountForm(c,input,deals,events){
  if(!c)return {ok:false,saved:false,discard:false};
  input=input||{};
  c.name=accountText(input.name);
  c.phone=accountText(input.phone);
  c.email=accountText(input.email);
  c.address=accountText(input.address);
  (deals||[]).forEach(d=>{if(d&&d.customerId==c.id)d.company=c.name});
  if(accountIsBlank(c,deals,events)){c.draft=true;return {ok:true,saved:false,discard:true,customer:c}}
  delete c.draft;
  return {ok:true,saved:true,discard:false,customer:c};
 }
 function applyTargetField(c,field,value,deals){
  if(!c)return {ok:false,error:'missing'};
  const v=value==null?'':String(value);
  if(field==='name'){c.name=v.trim();(deals||[]).forEach(d=>{if(d&&d.customerId==c.id)d.company=c.name})}
  else if(field==='manager'){c.manager=v.trim()}
  else if(field==='managerPhone'){c.managerPhone=v.trim()}
  else if(field==='address'){c.address=v.trim()}
  else if(field==='phone'){c.phone=v.trim();if(c.contacts&&c.contacts[0])c.contacts[0].phone=c.phone}
  else if(field==='email'){c.email=v.trim();if(c.contacts&&c.contacts[0])c.contacts[0].email=c.email}
  else if(field==='dateTalked'||field==='dateTalked2'||field==='dateTalked3'||field==='visitDate'){const d=v.trim();if(d&&!validDate(d))return {ok:false,error:'date'};c[field]=d}
  else if(field==='callOutcome'||field==='callOutcome2'||field==='callOutcome3'){const o=v.trim();if(o&&CALL_OUTCOMES.indexOf(o)<0&&o!==(c[field]||''))return {ok:false,error:'outcome'};c[field]=o}
  else if(field==='notes'){c.notes=v.replace(/\r\n/g,'\n')}
  else if(isExtraField(field)){if(!c.extra||typeof c.extra!=='object'||Array.isArray(c.extra))c.extra={};c.extra[field]=v.trim()}
  else return {ok:false,error:'field'};
  return {ok:true,customer:c};
 }
 function deleteTarget(customers,id){const i=(customers||[]).findIndex(c=>c&&c.id==id);if(i<0)return {ok:false};const removed=customers.splice(i,1)[0];return {ok:true,removed:removed}}
 function targetRowIsEmpty(c,events){
  if(!c)return true;
  const blank=!String(c.name||'').trim()&&!String(targetManager(c)||'').trim()&&!String(targetManagerPhone(c)||'').trim()&&!targetGeoQuery(c)&&!String(targetPhone(c)||'').trim()&&!String(targetEmail(c)||'').trim()&&!String(c.visitDate||'').trim()&&!String(c.dateTalked||'').trim()&&!String(c.dateTalked2||'').trim()&&!String(c.dateTalked3||'').trim()&&!String(c.callOutcome||'').trim()&&!String(c.callOutcome2||'').trim()&&!String(c.callOutcome3||'').trim()&&!String(targetNotes(c)||'').trim()&&extraIsBlank(c);
  if(!blank)return false;
  if(c.anchor)return false;
  return !(events||[]).some(e=>e&&e.customerId==c.id);
 }
 const SHEET_MIN_ROWS=30;
 const SHEET_TAIL_BLANKS=8;
 function strattonSheetSize(count){count=count|0;if(count<0)count=0;return Math.max(SHEET_MIN_ROWS,count+SHEET_TAIL_BLANKS)}
 function padStrattonSheet(rows){const list=(rows||[]).slice();const n=strattonSheetSize(list.length);while(list.length<n)list.push(null);return list}
 function applySheetEdit(customers,existing,field,value,id,owner,deals,events,rowOrder,kind){
  if(!Array.isArray(customers))return {ok:false,error:'missing'};
  const visit=kind==='visits';
  if(!existing){
   const probe=visit?newVisitRecord(id,owner):newTargetRecord(id,owner);
   const trial=applyTargetField(probe,field,value,deals);
   if(!trial.ok)return trial;
   if(targetRowIsEmpty(probe,events))return {ok:true,skipped:true};
   if(typeof rowOrder==='number'&&Number.isFinite(rowOrder))probe.rowOrder=rowOrder;
   customers.push(probe);
   return {ok:true,customer:probe,created:true};
  }
  const r=applyTargetField(existing,field,value,deals);
  if(!r.ok)return r;
  if(targetRowIsEmpty(existing,events)){deleteTarget(customers,existing.id);return {ok:true,removed:true}}
  return {ok:true,customer:existing,created:false};
 }
 function isAnsweredOutcome(outcome){return /^Answered\b/.test(String(outcome||'').trim())}
 function isOutcomeField(field){return field==='callOutcome'||field==='callOutcome2'||field==='callOutcome3'}
 function latestCallOutcome(c){if(!c)return '';const o3=String(c.callOutcome3||'').trim();if(o3)return o3;const o2=String(c.callOutcome2||'').trim();if(o2)return o2;return String(c.callOutcome||'').trim()}
 function sheetTsvEscape(value){const s=value==null?'':String(value);return /[\t\n\r"]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
 function sheetRowsToTsv(rows){return (rows||[]).map(row=>(row||[]).map(sheetTsvEscape).join('\t')).join('\n')}
 function sheetSelCountLabel(n){n=n|0;return n===1?'1 cell':n+' cells'}
 function promoteTarget(c){if(!c)return {ok:false,error:'missing'};c.status='customer';return {ok:true,customer:c}}
 function buildFollowUpEvent(customer,input,id){
  input=input||{};
  const date=String(input.date||'').trim();
  const time=String(input.time||'').trim();
  const notes=String(input.notes||'').trim();
  const title=String(input.title||'').trim()||('Follow-up'+(customer&&customer.name?' with '+customer.name:''));
  const ev={id:id,type:'followup',title:title,date:date,time:time,customerId:customer&&customer.id,notes:notes};
  const deal=(input.deals||[]).find(d=>d&&customer&&d.customerId==customer.id&&d.stage!=='Won'&&d.stage!=='Lost');
  if(deal)ev.dealId=deal.id;
  return ev;
 }
 function commitFollowUp(D,customerId,input,id){
  const c=(D.customers||[]).find(x=>x&&x.id==customerId)||(D.visits||[]).find(x=>x&&x.id==customerId);
  if(!c)return {ok:false,error:'missing'};
  const date=String((input&&input.date)||'').trim();
  if(!validDate(date))return {ok:false,error:'date'};
  const time=String((input&&input.time)||'').trim();
  if(time&&!TIME_RE.test(time))return {ok:false,error:'time'};
  const ev=buildFollowUpEvent(c,input,id);
  D.events=D.events||[];
  D.events.push(ev);
  return {ok:true,event:ev};
 }
 function renderAnsweredPrompt(c,me){
  const name=esc((c&&c.name)||'this target');
  const label=accountsLabel(me);
  return `<div id="vmodal" class="vmodal" role="dialog" aria-modal="true" aria-label="Answered call"><div class="vm tgtact"><h2>Answered · ${name}</h2><p>Schedule a follow-up, move them to ${label}, or just keep the outcome.</p><div class="tgtactgrid"><button type="button" class="btn" id="tgtfollow">Schedule Follow-Up</button><button type="button" class="btn" id="tgtpromote">Move to ${label}</button><button type="button" class="btn g" id="tgtskip">Skip / Just Save</button></div><form id="tgtfollowform" class="tgtfollow hide"><label for="tgtf_date">Date</label><input id="tgtf_date" type="date"><label for="tgtf_time">Time <span>optional</span></label><input id="tgtf_time" type="time"><label for="tgtf_note">Note <span>optional</span></label><textarea id="tgtf_note" rows="2"></textarea><button type="submit" class="btn" id="tgtfsave">Save follow-up</button> <button type="button" class="btn g" id="tgtfback">Back</button></form></div></div>`;
 }
 function outcomeOptions(current){const o=[''].concat(CALL_OUTCOMES);if(current&&o.indexOf(current)<0)o.push(current);return o}
 const SHEET_BUILTIN=[
  {id:'name',label:'Company Name',kind:'text',locked:true},
  {id:'manager',label:'Manager',kind:'text'},
  {id:'address',label:'Address',kind:'text',cls:'tgtaddr'},
  {id:'phone',label:'Phone',kind:'tel'},
  {id:'managerPhone',label:'Manager Phone',kind:'text'},
  {id:'email',label:'Email',kind:'email'},
  {id:'dateTalked',label:'Date Talked',kind:'date',cls:'tgtdate'},
  {id:'callOutcome',label:'Call Outcome',kind:'outcome'},
  {id:'dateTalked2',label:'Date Talked 2',kind:'date',cls:'tgtdate'},
  {id:'callOutcome2',label:'Call Outcome 2',kind:'outcome'},
  {id:'dateTalked3',label:'Date Talked 3',kind:'date',cls:'tgtdate'},
  {id:'callOutcome3',label:'Call Outcome 3',kind:'outcome'},
  {id:'notes',label:'Notes',kind:'notes',cls:'tgtnotes'}
 ];
 const SHEET_BUILTIN_VISITS=[
  {id:'name',label:'Company Name',kind:'text',locked:true},
  {id:'manager',label:'Manager',kind:'text'},
  {id:'address',label:'Address',kind:'text',cls:'tgtaddr'},
  {id:'phone',label:'Phone',kind:'tel'},
  {id:'managerPhone',label:'Manager Phone',kind:'text'},
  {id:'email',label:'Email',kind:'email'},
  {id:'dateTalked',label:'Date Talked',kind:'date',cls:'tgtdate'},
  {id:'dateTalked2',label:'Date Talked 2',kind:'date',cls:'tgtdate'},
  {id:'dateTalked3',label:'Date Talked 3',kind:'date',cls:'tgtdate'},
  {id:'callOutcome',label:'Call Outcome',kind:'outcome'},
  {id:'notes',label:'Notes',kind:'notes',cls:'tgtnotes'}
 ];
 const VISIT_DATE_COL={id:'visitDate',label:'Visit Date',kind:'date',cls:'tgtdate'};
 function isExtraField(field){return /^x[a-z0-9]+$/i.test(String(field||''))}
 function extraIsBlank(c){const x=c&&c.extra;if(!x||typeof x!=='object'||Array.isArray(x))return true;return !Object.keys(x).some(k=>String(x[k]||'').trim())}
 function hasRowOrder(c){return !!(c&&typeof c.rowOrder==='number'&&Number.isFinite(c.rowOrder))}
 function resolveSheetKind(book,kind){if(kind==='visits'||kind==='targets')return kind;if(book&&book.sheetList==='visits')return 'visits';return 'targets'}
 function sheetKeys(kind){if(kind==='visits')return {id:'visits',columns:'visitColumns',hidden:'visitHiddenCols',widths:'visitColWidths',heights:'visitRowHeights'};return {id:'targets',columns:'targetColumns',hidden:'targetHiddenCols',widths:'targetColWidths',heights:'targetRowHeights'}}
 function builtinFor(kind){if(kind!=='visits')return SHEET_BUILTIN;const out=SHEET_BUILTIN_VISITS.map(c=>Object.assign({},c));const i=out.findIndex(c=>c.id==='name');out.splice(i<0?1:i+1,0,Object.assign({},VISIT_DATE_COL));return out}
 function sheetHiddenSet(book,kind){const keys=sheetKeys(resolveSheetKind(book,kind));const raw=book&&book[keys.hidden];const ids=Array.isArray(raw)?raw:[];const set={};ids.forEach(id=>{if(id&&id!=='name'&&id!=='#')set[String(id)]=1});return set}
 function sheetCustomColumns(book,kind){const keys=sheetKeys(resolveSheetKind(book,kind));const list=book&&Array.isArray(book[keys.columns])?book[keys.columns]:[];const out=[],seen={};list.forEach(col=>{if(!col||col.id==null||seen[col.id])return;const label=String(col.label==null?'':col.label).trim();if(!label||!isExtraField(col.id))return;seen[col.id]=1;out.push({id:String(col.id),label:label,kind:'text',custom:true})});return out}
 function sheetColumns(book,kind){const k=resolveSheetKind(book,kind);const hidden=sheetHiddenSet(book,k);return builtinFor(k).filter(c=>c.locked||!hidden[c.id]).map(c=>Object.assign({},c)).concat(sheetCustomColumns(book,k))}
 function readSheetField(c,field){if(!c||!field)return '';if(isExtraField(field))return c.extra&&c.extra[field]!=null?String(c.extra[field]):'';if(field==='name')return c.name||'';if(field==='manager')return targetManager(c);if(field==='managerPhone')return targetManagerPhone(c);if(field==='address')return targetAddress(c);if(field==='phone')return targetPhone(c);if(field==='email')return targetEmail(c);if(field==='notes')return targetNotes(c);return c[field]!=null?String(c[field]):''}
 function orderedTargetRows(rows){const indexed=(rows||[]).map((c,i)=>({c:c,i:i})).filter(x=>x.c);if(!indexed.some(x=>hasRowOrder(x.c)))return (rows||[]).slice();return indexed.sort((a,b)=>{const ao=hasRowOrder(a.c)?a.c.rowOrder:(a.i+1)*1024;const bo=hasRowOrder(b.c)?b.c.rowOrder:(b.i+1)*1024;return ao-bo||a.i-b.i}).map(x=>x.c)}
 function stampRowOrders(rows){const ordered=orderedTargetRows(rows).filter(Boolean);ordered.forEach((c,i)=>{if(!hasRowOrder(c))c.rowOrder=(i+1)*1024});return ordered}
 function orderBetween(prev,next){if(prev==null&&next==null)return 1024;if(prev==null)return next-1024;if(next==null)return prev+1024;return (prev+next)/2}
 function orderForNewRow(rows,visualIndex){const ordered=stampRowOrders(rows);let at=visualIndex|0;if(at<0)at=0;if(at>ordered.length)at=ordered.length;const prev=at>0?ordered[at-1].rowOrder:null;const next=at<ordered.length?ordered[at].rowOrder:null;return orderBetween(prev,next)}
 function insertSheetRow(customers,rows,index,where,id,owner,kind){if(!Array.isArray(customers))return {ok:false,error:'missing'};const ordered=stampRowOrders(rows);let at=index|0;if(at<0)at=0;if(where==='below')at+=1;if(at>ordered.length)at=ordered.length;const prev=at>0?ordered[at-1].rowOrder:null;const next=at<ordered.length?ordered[at].rowOrder:null;const rec=kind==='visits'?newVisitRecord(id,owner||''):newTargetRecord(id,owner||'stratton');rec.rowOrder=orderBetween(prev,next);rec.anchor=true;customers.push(rec);return {ok:true,customer:rec,created:true}}
 function appendSheetRow(customers,rows,id,owner,kind){const ordered=orderedTargetRows(rows).filter(Boolean);return insertSheetRow(customers,ordered,ordered.length,'above',id,owner,kind)}
 const SHEET_COL_MIN=48;
 const SHEET_ROW_MIN=28;
 const SHEET_ROW_HEIGHT=32;
 function defaultColWidth(id){id=String(id==null?'':id);if(id==='#')return 92;if(id==='address'||id==='visitDate'||id==='dateTalked'||id==='dateTalked2'||id==='dateTalked3')return 160;if(id==='notes')return 180;if(id==='callOutcome'||id==='callOutcome2'||id==='callOutcome3')return 168;return 148}
 function copySizeMap(raw){const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;Object.keys(raw).forEach(k=>{const n=Number(raw[k]);if(!k||!Number.isFinite(n))return;out[String(k)]=Math.round(n)});return out}
 function sheetColWidth(book,id,kind){const key=String(id==null?'':id);const map=book&&book[sheetKeys(resolveSheetKind(book,kind)).widths];const n=map&&typeof map==='object'&&!Array.isArray(map)?Number(map[key]):NaN;if(Number.isFinite(n))return Math.max(SHEET_COL_MIN,Math.round(n));return defaultColWidth(key)}
 function sheetRowHeight(book,id,kind){if(id==null||id==='')return null;const map=book&&book[sheetKeys(resolveSheetKind(book,kind)).heights];if(!map||typeof map!=='object'||Array.isArray(map))return null;const n=Number(map[String(id)]);if(!Number.isFinite(n))return null;const h=Math.max(SHEET_ROW_MIN,Math.round(n));return h===SHEET_ROW_HEIGHT?null:h}
 function sizeSnapshot(book,kind){const keys=sheetKeys(resolveSheetKind(book,kind));return {cols:copySizeMap(book&&book[keys.widths]),rows:copySizeMap(book&&book[keys.heights])}}
 function widthProbe(cols,kind){const keys=sheetKeys(resolveSheetKind(null,kind));const book={};book[keys.widths]=cols;if(keys.id==='visits')book.sheetList='visits';return book}
 function setSheetColWidth(book,colId,px,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const keys=sheetKeys(k);const id=String(colId==null?'':colId);if(!id)return {ok:false,error:'column'};const width=Math.round(Number(px));if(!Number.isFinite(width))return {ok:false,error:'width'};const next=Math.max(SHEET_COL_MIN,width);const before=sizeSnapshot(book,k);const cols=copySizeMap(book[keys.widths]);if(next===defaultColWidth(id))delete cols[id];else cols[id]=next;if(JSON.stringify(cols)===JSON.stringify(before.cols))return {ok:true,skipped:true,width:sheetColWidth(widthProbe(cols,k),id,k)};book[keys.widths]=cols;return {ok:true,width:cols[id]||defaultColWidth(id),undo:{type:'sizes',cols:before.cols,rows:before.rows}}}
 function setSheetRowHeight(book,rowId,px,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const keys=sheetKeys(k);if(rowId==null||rowId==='')return {ok:false,error:'row'};const id=String(rowId);const height=Math.round(Number(px));if(!Number.isFinite(height))return {ok:false,error:'height'};const next=Math.max(SHEET_ROW_MIN,height);const before=sizeSnapshot(book,k);const rows=copySizeMap(book[keys.heights]);if(next===SHEET_ROW_HEIGHT)delete rows[id];else rows[id]=next;const probe={};probe[keys.heights]=rows;if(k==='visits')probe.sheetList='visits';if(JSON.stringify(rows)===JSON.stringify(before.rows))return {ok:true,skipped:true,height:sheetRowHeight(probe,id,k)||SHEET_ROW_HEIGHT};book[keys.heights]=rows;return {ok:true,height:rows[id]||SHEET_ROW_HEIGHT,undo:{type:'sizes',cols:before.cols,rows:before.rows}}}
 function resetSheetSizes(book,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const keys=sheetKeys(k);const before=sizeSnapshot(book,k);if(!Object.keys(before.cols).length&&!Object.keys(before.rows).length)return {ok:true,skipped:true};book[keys.widths]={};book[keys.heights]={};return {ok:true,undo:{type:'sizes',cols:before.cols,rows:before.rows}}}
 function pruneSheetSizes(book,customers,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const keys=sheetKeys(k);const known={'#':1};builtinFor(k).forEach(c=>{known[c.id]=1});(Array.isArray(book[keys.columns])?book[keys.columns]:[]).forEach(col=>{if(col&&isExtraField(col.id))known[String(col.id)]=1});const alive={};(customers||[]).forEach(c=>{if(c&&c.id!=null&&String(c.id)!=='')alive[String(c.id)]=1});const prevCols=copySizeMap(book[keys.widths]),prevRows=copySizeMap(book[keys.heights]);const cols={},rows={};Object.keys(prevCols).forEach(key=>{if(!known[key])return;const n=Math.max(SHEET_COL_MIN,prevCols[key]);if(n!==defaultColWidth(key))cols[key]=n});Object.keys(prevRows).forEach(key=>{if(!alive[key])return;const n=Math.max(SHEET_ROW_MIN,prevRows[key]);if(n!==SHEET_ROW_HEIGHT)rows[key]=n});const changed=JSON.stringify(cols)!==JSON.stringify(prevCols)||JSON.stringify(rows)!==JSON.stringify(prevRows);if(!changed)return {ok:true,changed:false,cols:prevCols,rows:prevRows};book[keys.widths]=cols;book[keys.heights]=rows;return {ok:true,changed:true,cols:cols,rows:rows}}
 function rememberColWidth(book,id,kind){const map=book&&book[sheetKeys(resolveSheetKind(book,kind)).widths];if(!map||typeof map!=='object'||Array.isArray(map))return undefined;const key=String(id);if(!Object.prototype.hasOwnProperty.call(map,key))return undefined;const w=map[key];delete map[key];return w}
 function rememberRowHeight(book,id,kind){const map=book&&book[sheetKeys(resolveSheetKind(book,kind)).heights];if(!map||typeof map!=='object'||Array.isArray(map))return undefined;const key=String(id);if(!Object.prototype.hasOwnProperty.call(map,key))return undefined;const h=map[key];delete map[key];return h}
 function deleteSheetRow(customers,id,book,kind){const i=(customers||[]).findIndex(c=>c&&c.id==id);if(i<0)return {ok:false,error:'missing'};const removed=customers.splice(i,1)[0];const undo={type:'row',index:i,customer:removed};const height=rememberRowHeight(book,removed&&removed.id,kind);if(height!=null)undo.height=height;return {ok:true,removed:removed,undo:undo}}
 function addTargetColumn(book,label,id,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const key=sheetKeys(k).columns;const name=String(label==null?'':label).trim();if(!name)return {ok:false,error:'name'};let colId=String(id==null?'':id).trim();if(!colId)colId='x'+Date.now().toString(36)+Math.floor(Math.random()*1e6).toString(36);if(!isExtraField(colId))return {ok:false,error:'id'};if(!Array.isArray(book[key]))book[key]=[];if(book[key].some(c=>c&&String(c.id)===colId))return {ok:false,error:'id'};const column={id:colId,label:name};book[key].push(column);return {ok:true,column:column}}
 function deleteSheetColumn(book,colId,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const keys=sheetKeys(k);const id=String(colId||'');if(!id||id==='name'||id==='#')return {ok:false,error:'locked'};const builtin=builtinFor(k).find(c=>c.id===id);if(builtin){if(builtin.locked)return {ok:false,error:'locked'};if(!Array.isArray(book[keys.hidden]))book[keys.hidden]=[];if(book[keys.hidden].indexOf(id)<0)book[keys.hidden].push(id);return {ok:true,hidden:true,undo:{type:'unhide',id:id}}}const cols=Array.isArray(book[keys.columns])?book[keys.columns]:[];const i=cols.findIndex(c=>c&&String(c.id)===id);if(i<0)return {ok:false,error:'missing'};const column=cols.splice(i,1)[0];const undo={type:'column',index:i,column:column};const width=rememberColWidth(book,id,k);if(width!=null)undo.width=width;return {ok:true,removed:column,undo:undo}}
 function restoreSheetColumn(book,colId,kind){if(!book||typeof book!=='object')return {ok:false,error:'missing'};const key=sheetKeys(resolveSheetKind(book,kind)).hidden;const id=String(colId||'');const cols=Array.isArray(book[key])?book[key]:[];const i=cols.indexOf(id);if(i<0)return {ok:false,error:'missing'};cols.splice(i,1);book[key]=cols;return {ok:true}}
 function undoMove(customers,undo){const dest=undo.dest,src=undo.src;if(dest&&dest.created)deleteTarget(customers,dest.id);else if(dest){const row=(customers||[]).find(c=>c&&c.id==dest.id);if(row)applyTargetField(row,dest.field,dest.value,[])}if(src&&src.removed&&src.customer)customers.push(src.customer);else if(src&&!src.removed){const row=(customers||[]).find(c=>c&&c.id==src.id);if(row)applyTargetField(row,src.field,src.value,[])}return {ok:true}}
 function undoSheetAction(book,customers,undo,kind){if(!undo)return {ok:false,error:'missing'};const k=resolveSheetKind(book,kind);const keys=sheetKeys(k);if(undo.type==='unhide')return restoreSheetColumn(book,undo.id,k);if(undo.type==='sizes'){if(!book||typeof book!=='object')return {ok:false,error:'missing'};book[keys.widths]=Object.assign({},undo.cols||{});book[keys.heights]=Object.assign({},undo.rows||{});return {ok:true}}if(undo.type==='column'){if(!book||typeof book!=='object')return {ok:false,error:'missing'};if(!Array.isArray(book[keys.columns]))book[keys.columns]=[];const at=Math.max(0,Math.min(undo.index|0,book[keys.columns].length));book[keys.columns].splice(at,0,undo.column);if(undo.width!=null&&undo.column&&undo.column.id!=null){if(!book[keys.widths]||typeof book[keys.widths]!=='object'||Array.isArray(book[keys.widths]))book[keys.widths]={};book[keys.widths][String(undo.column.id)]=undo.width}return {ok:true,column:undo.column}}if(undo.type==='row'){if(!Array.isArray(customers))return {ok:false,error:'missing'};const at=Math.max(0,Math.min(undo.index|0,customers.length));customers.splice(at,0,undo.customer);if(book&&undo.height!=null&&undo.customer&&undo.customer.id!=null){if(!book[keys.heights]||typeof book[keys.heights]!=='object'||Array.isArray(book[keys.heights]))book[keys.heights]={};book[keys.heights][String(undo.customer.id)]=undo.height}return {ok:true,customer:undo.customer}}if(undo.type==='move'){const moved=undoMove(customers,undo);if(book&&undo.rowHeight!=null&&undo.src&&undo.src.id!=null){if(!book[keys.heights]||typeof book[keys.heights]!=='object'||Array.isArray(book[keys.heights]))book[keys.heights]={};book[keys.heights][String(undo.src.id)]=undo.rowHeight}return moved}return {ok:false,error:'undo'}}
 function moveSheetCell(customers,src,srcField,dest,destField,spec){spec=spec||{};if(!Array.isArray(customers))return {ok:false,error:'missing'};if(!srcField||!destField)return {ok:false,error:'field'};if((isOutcomeField(srcField)||isOutcomeField(destField))&&srcField!==destField&&!(isOutcomeField(srcField)&&isOutcomeField(destField)))return {ok:false,error:'outcome'};if(src&&dest&&src.id!=null&&dest.id!=null&&src.id==dest.id&&srcField===destField)return {ok:true,skipped:true};const srcVal=readSheetField(src,srcField);if(!String(srcVal).trim())return {ok:true,skipped:true};const destVal=readSheetField(dest,destField);const srcSnap=src?JSON.parse(JSON.stringify(src)):null;const owner=spec.owner||'stratton';const deals=spec.deals||[];const events=spec.events||[];let destRow=dest,created=false;if(!destRow){const made=applySheetEdit(customers,null,destField,srcVal,spec.destId,owner,deals,events,spec.rowOrder,spec.kind);if(!made.ok)return made;if(made.skipped)return {ok:true,skipped:true};destRow=made.customer;created=true}else{const set=applyTargetField(destRow,destField,srcVal,deals);if(!set.ok)return set}let removed=false;if(src&&src!==destRow){const clr=applySheetEdit(customers,src,srcField,'',src.id,owner,deals,events,undefined,spec.kind);if(!clr.ok){if(created)deleteTarget(customers,destRow.id);else applyTargetField(dest,destField,destVal,deals);return clr}removed=!!clr.removed}else if(src&&src===destRow&&srcField!==destField){applyTargetField(src,srcField,'',deals);if(targetRowIsEmpty(src,events)){deleteTarget(customers,src.id);removed=true}}return {ok:true,customer:destRow,created:created,removed:removed,undo:{type:'move',src:srcSnap?{id:srcSnap.id,field:srcField,value:srcVal,removed:removed,customer:removed?srcSnap:null}:null,dest:{id:destRow.id,field:destField,value:destVal,created:created}}}}
 function colResizeHandle(id){return `<span class="tgrzcol" data-colrz="${esc(id)}" role="separator" aria-orientation="vertical" aria-label="Resize column"></span>`}
 function rowResizeHandle(id){return `<span class="tgrzrow" data-rowrz="${id==null||id===''?'':esc(id)}" role="separator" aria-orientation="horizontal" aria-label="Resize row"></span>`}
 function boxStyle(width,height){const bits=['width:'+width+'px','min-width:'+width+'px','max-width:'+width+'px'];if(height)bits.push('height:'+height+'px');return ` style="${bits.join(';')}"`}
 function renderSheetCell(c,col,idAttr,blank,book,rowPx){const label=col.label;const val=blank?'':readSheetField(c,col.custom?col.id:col.id);const cls=col.cls?` class="${col.cls}"`:'';const box=boxStyle(sheetColWidth(book,col.id),rowPx);let inner;if(col.kind==='outcome'){const oc=blank?'':String(c[col.id]||'');const sel=outcomeOptions(oc).map(o=>`<option value="${esc(o)}"${o===oc?' selected':''}>${o?esc(o):'—'}</option>`).join('');inner=`<select${idAttr} data-f="${esc(col.id)}" aria-label="${esc(label)}">${sel}</select>`}else if(col.kind==='notes'){inner=`<textarea${idAttr} data-f="notes" class="tgtnote" rows="1" aria-label="Notes" autocomplete="off">${esc(blank?'':targetNotes(c))}</textarea>`}else if(col.kind==='date'){inner=`<input${idAttr} data-f="${col.id}" type="date" value="${esc(val)}" aria-label="${esc(label)}">`}else if(col.kind==='tel'){const shown=esc(val);inner=`<textarea${idAttr} data-f="phone" class="tgttext" rows="1" inputmode="tel" aria-label="Phone" autocomplete="off" value="${shown}">${shown}</textarea>`}else if(col.kind==='email'){const shown=esc(val);inner=`<textarea${idAttr} data-f="email" class="tgttext" rows="1" inputmode="email" aria-label="Email" autocomplete="off" value="${shown}">${shown}</textarea>`}else{const shown=esc(val);inner=`<textarea${idAttr} data-f="${esc(col.id)}" class="tgttext" rows="1" aria-label="${esc(label)}" autocomplete="off" value="${shown}">${shown}</textarea>`}return `<td${cls} data-l="${esc(label)}" data-col="${esc(col.id)}"${box}>${inner}</td>`}
 function renderSheetHeader(col,book){const cls=col.cls?` class="${col.cls}"`:'';const box=boxStyle(sheetColWidth(book,col.id));const x=col.locked?'':`<button type="button" class="tgtx" data-colx="${esc(col.id)}" aria-label="Delete ${esc(col.label)} column">×</button>`;return `<th${cls}${box} data-col="${esc(col.id)}">${esc(col.label)}${x}${colResizeHandle(col.id)}</th>`}
 function renderColumnMenu(book){const hidden=builtinFor(resolveSheetKind(book)).filter(c=>!c.locked&&sheetHiddenSet(book)[c.id]);const items=hidden.length?hidden.map(c=>`<button type="button" data-restore="${esc(c.id)}">Show ${esc(c.label)}</button>`).join(''):'<p>No hidden columns.</p>';return `<span class="tgtcolmenu"><button type="button" class="btn g sm" id="tgtcols" aria-expanded="false" aria-haspopup="true">Columns</button><span id="tgtcolpop" class="tgtcolpop" hidden>${items}<button type="button" data-resetsizes>Reset sizes</button></span></span>`}
 function renderStrattonSheetRow(c,n,columns,book){
  const blank=!c;
  const id=blank?'':c.id;
  const idAttr=blank?'':` data-id="${esc(id)}"`;
  const cols=columns||sheetColumns(book);
  const rowPx=sheetRowHeight(book,id);
  const ins=`<button type="button" class="tgtx tgtins" data-ins="above" aria-label="Insert row above ${n}">↑</button><button type="button" class="tgtx tgtins" data-ins="below" aria-label="Insert row below ${n}">↓</button>`;
  const del=blank?'':`<button type="button" class="tgtx" data-del="${esc(id)}" aria-label="Delete row ${n}">×</button>`;
  const cells=cols.map(col=>renderSheetCell(c,col,idAttr,blank,book,rowPx)).join('');
  const sized=rowPx?' tgtresized':'';
  const rowStyle=rowPx?` style="height:${rowPx}px"`:'';
  return `<tr data-row="${n}" class="${blank?'tgtblank':'tgtfilled'}${sized}"${idAttr}${rowStyle}><td class="tgtgutter" data-l="#" data-col="#"${boxStyle(sheetColWidth(book,'#'),rowPx)}><span class="tgtnum">${n}</span><span class="tgtacts">${ins}${del}</span>${rowResizeHandle(id)}</td>${cells}</tr>`;
 }
 function renderColgroup(columns,book){return '<colgroup>'+[{id:'#'}].concat(columns||[]).map(c=>`<col data-col="${esc(c.id)}" style="width:${sheetColWidth(book,c.id)}px">`).join('')+'</colgroup>'}
 function renderStrattonTable(rows,opts){
  opts=opts||{};
  const on=!!opts.mapOn;
  const columns=sheetColumns(opts);
  const body=padStrattonSheet(orderedTargetRows(rows).filter(Boolean)).map((c,i)=>renderStrattonSheetRow(c,i+1,columns,opts)).join('');
  const head=columns.map(col=>renderSheetHeader(col,opts)).join('');
  const mapLabel=resolveSheetKind(opts)==='visits'?'Visit map':'Target map';
  return `<div class="tgtcard" data-map="${on?'on':'off'}"><div class="tgttools"><button type="button" class="btn g sm${on?' on':''}" id="tgtmaptoggle" aria-pressed="${on?'true':'false'}">Map</button><button type="button" class="btn sm" id="tgtcoladd">+ Column</button><button type="button" class="btn sm" id="tgtrowadd">+ Row</button><button type="button" class="btn g sm" id="tgtmove" aria-pressed="false">Move</button>${renderColumnMenu(opts)}<span id="tgtsaved"></span><button type="button" class="btn sm" id="tgtexport">Export for Google My Maps (CSV)</button></div><div id="tgtmapwrap" class="tgtmapwrap"><div id="tgtmap" class="tgtmap" role="region" aria-label="${mapLabel}"></div>${renderMapLegend()}<p id="tgtmapnote" class="hint"></p></div><div class="tgtwrap"><table class="tgtable" tabindex="0">${renderColgroup(columns,opts)}<thead><tr><th class="tgtgutter"${boxStyle(sheetColWidth(opts,'#'))} data-col="#">#${colResizeHandle('#')}</th>${head}</tr></thead><tbody id="tgtb">${body}</tbody></table></div></div>`;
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
 const MYMAPS_CSV_NAME='stratton-targets-mymaps.csv';
 const VISITS_CSV_NAME='visits-mymaps.csv';
 const GEOCODE_MIN_INTERVAL_MS=1100;
 const GEOCODE_DEBOUNCE_MS=600;
 const GEO_CACHE_KEY='vnxt_stratton_geo';
 const NOMINATIM_SEARCH='https://nominatim.openstreetmap.org/search';
 const LEAFLET_CSS='https://unpkg.com/leaflet@1.9.4/dist/leaflet.css';
 const LEAFLET_JS='https://unpkg.com/leaflet@1.9.4/dist/leaflet.js';
 const LEAFLET_CSS_SRI='sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY=';
 const LEAFLET_JS_SRI='sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo=';
 const MAP_TILES='https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png';
 const MAP_TILE_ATTR='&copy; OpenStreetMap &copy; CARTO';
 const OUTCOME_COLORS={
  'Answered - Interested':'#1b7f3b',
  'Answered - Interested, call back another time':'#f5a623',
  'Answered - Uninterested':'#c62828',
  'Voicemail':'#1e88ff',
  "Didn't answer":'#5c6770',
  'Owner was not there':'#7b1fa2'
 };
 function csvCell(value){const s=value==null?'':String(value);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s}
 function targetsToMyMapsCsv(rows,book){
  const custom=sheetCustomColumns(book);
  const visit=resolveSheetKind(book)==='visits';
  const headers=['Company Name'].concat(visit?['Visit Date']:[]).concat(visit?['Manager','Address','Phone','Manager Phone','Email','Date Talked','Date Talked 2','Date Talked 3','Call Outcome','Notes']:['Manager','Address','Phone','Manager Phone','Email','Date Talked','Call Outcome','Date Talked 2','Call Outcome 2','Date Talked 3','Call Outcome 3','Notes']).concat(custom.map(c=>c.label));
  const lines=[headers.join(',')];
  (rows||[]).forEach(c=>{
   if(!c)return;
   const cells=[c.name||''].concat(visit?[c.visitDate||'']:[]).concat(visit?[targetManager(c),targetAddress(c),targetPhone(c),targetManagerPhone(c),targetEmail(c),c.dateTalked||'',c.dateTalked2||'',c.dateTalked3||'',c.callOutcome||'',targetNotes(c)]:[targetManager(c),targetAddress(c),targetPhone(c),targetManagerPhone(c),targetEmail(c),c.dateTalked||'',c.callOutcome||'',c.dateTalked2||'',c.callOutcome2||'',c.dateTalked3||'',c.callOutcome3||'',targetNotes(c)]).concat(custom.map(col=>readSheetField(c,col.id)));
   lines.push(cells.map(csvCell).join(','));
  });
  return lines.join('\r\n')+'\r\n';
 }
 function downloadMyMapsCsv(rows,book){
  const csv=targetsToMyMapsCsv(rows,book);
  const blob=new Blob([csv],{type:'text/csv;charset=utf-8'});
  const a=document.createElement('a');
  const url=URL.createObjectURL(blob);
  a.href=url;a.download=resolveSheetKind(book)==='visits'?VISITS_CSV_NAME:MYMAPS_CSV_NAME;
  document.body.appendChild(a);a.click();
  setTimeout(()=>{URL.revokeObjectURL(url);a.remove()},0);
 }
 function pinColor(outcome){return OUTCOME_COLORS[outcome]||'#1e88ff'}
 function validLatLng(lat,lng){if(lat==null||lng==null||lat===''||lng==='')return false;lat=Number(lat);lng=Number(lng);return Number.isFinite(lat)&&Number.isFinite(lng)&&lat>=-90&&lat<=90&&lng>=-180&&lng<=180}
 function targetGeoQuery(c){return String(targetAddress(c)||'').trim()}
 function targetHasFreshGeo(c){
  if(!c||c.geoMiss)return false;
  const q=targetGeoQuery(c);
  if(!q||!validLatLng(c.lat,c.lng))return false;
  return String(c.geoAddress||'')===q;
 }
 function targetNeedsGeocode(c){
  if(!c)return false;
  const q=targetGeoQuery(c);
  if(!q||targetHasFreshGeo(c))return false;
  if(c.geoMiss&&String(c.geoAddress||'')===q)return false;
  return true;
 }
 function applyTargetGeocode(c,result){
  if(!c)return {ok:false,error:'missing'};
  result=result||{};
  const q=targetGeoQuery(c);
  const address=String(result.address==null?'':result.address).trim();
  if(!q||address!==q)return {ok:false,error:'stale'};
  const lat=Number(result.lat),lng=Number(result.lng);
  if(!validLatLng(lat,lng))return {ok:false,error:'coords'};
  c.lat=lat;c.lng=lng;c.geoAddress=q;c.geoMiss=false;
  return {ok:true,customer:c};
 }
 function markTargetGeocodeMiss(c,address){
  if(!c)return {ok:false,error:'missing'};
  const q=targetGeoQuery(c);
  if(!q||String(address==null?'':address).trim()!==q)return {ok:false,error:'stale'};
  c.geoAddress=q;c.geoMiss=true;c.lat=null;c.lng=null;
  return {ok:true,customer:c};
 }
 function retryTargetGeocode(c){if(c&&c.geoMiss&&String(c.geoAddress||'')===targetGeoQuery(c))c.geoMiss=false}
 function geoCacheKey(address){return String(address||'').trim().toLowerCase().replace(/\s+/g,' ')}
 function readGeoCache(store,address){
  if(!store||!geoCacheKey(address))return null;
  try{
   const all=JSON.parse(store.getItem(GEO_CACHE_KEY)||'{}')||{};
   const hit=all[geoCacheKey(address)];
   if(!hit||!validLatLng(hit.lat,hit.lng))return null;
   return {lat:Number(hit.lat),lng:Number(hit.lng)};
  }catch(e){return null}
 }
 function writeGeoCache(store,address,lat,lng){
  if(!store||!geoCacheKey(address)||!validLatLng(lat,lng))return false;
  try{
   const all=JSON.parse(store.getItem(GEO_CACHE_KEY)||'{}')||{};
   all[geoCacheKey(address)]={lat:Number(lat),lng:Number(lng)};
   store.setItem(GEO_CACHE_KEY,JSON.stringify(all));
   return true;
  }catch(e){return false}
 }
 function hydrateTargetGeos(rows,store){
  const ids=[];
  (rows||[]).forEach(c=>{
   if(!targetNeedsGeocode(c))return;
   const q=targetGeoQuery(c);
   const hit=readGeoCache(store,q);
   if(!hit)return;
   if(applyTargetGeocode(c,{lat:hit.lat,lng:hit.lng,address:q}).ok)ids.push(c.id);
  });
  return ids;
 }
 function googleMapsUrl(pin){
  if(pin&&validLatLng(pin.lat,pin.lng))return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(Number(pin.lat)+','+Number(pin.lng));
  const q=String(pin&&pin.address||'').trim();
  return q?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(q):'';
 }
 function classifyTargetsForMap(rows){
  const ready=[],pending=[],missed=[],blank=[];
  (rows||[]).forEach(c=>{
   if(!c)return;
   const q=targetGeoQuery(c);
   if(!q){blank.push(c);return}
   if(c.geoMiss&&String(c.geoAddress||'')===q){missed.push(c);return}
   if(targetHasFreshGeo(c)){ready.push(c);return}
   pending.push(c);
  });
  return {ready,pending,missed,blank};
 }
 function targetMapPins(rows){
  return classifyTargetsForMap(rows).ready.map(c=>{
   const outcome=latestCallOutcome(c);const pin={id:c.id,lat:Number(c.lat),lng:Number(c.lng),color:pinColor(outcome),name:c.name||'',manager:targetManager(c),managerPhone:targetManagerPhone(c),address:targetGeoQuery(c),phone:targetPhone(c),outcome:outcome,notes:targetNotes(c),dateTalked2:c.dateTalked2||'',dateTalked3:c.dateTalked3||''};
   pin.mapsUrl=googleMapsUrl(pin);
   return pin;
  });
 }
 function mapBounds(pins){
  if(!pins||!pins.length)return null;
  let south=90,north=-90,west=180,east=-180,n=0;
  pins.forEach(p=>{
   if(!p||!validLatLng(p.lat,p.lng))return;
   const lat=Number(p.lat),lng=Number(p.lng);
   if(lat<south)south=lat;if(lat>north)north=lat;if(lng<west)west=lng;if(lng>east)east=lng;n++;
  });
  return n?{south,north,west,east}:null;
 }
 function targetMapNote(rows){
  const g=classifyTargetsForMap(rows);
  if(!(rows||[]).length)return 'No targets yet. Add a row, then enter an address to plot a pin.';
  if(g.pending.length)return 'Locating '+g.pending.length+' address'+(g.pending.length===1?'':'es')+'…';
  if(!g.ready.length&&g.missed.length)return 'No addresses could be located on the map. Edit an address to try again.';
  if(g.missed.length)return g.missed.length+' address'+(g.missed.length===1?'':'es')+' could not be located. Pins show the ones that matched.';
  if(!g.ready.length)return 'Add an address to plot a pin.';
  return g.ready.length+' pin'+(g.ready.length===1?'':'s')+' on the map.';
 }
 function renderPinPopup(pin){
  if(!pin)return '';
  const line=(label,val)=>{const s=val==null?'':String(val);return '<p><span>'+esc(label)+'</span>'+(s?esc(s).replace(/\n/g,'<br>'):'—')+'</p>'};
  const href=pin.mapsUrl||googleMapsUrl(pin);
  const mgr=String(pin.manager==null?'':pin.manager).trim();
  const mgrPhone=String(pin.managerPhone==null?'':pin.managerPhone).trim();
  const talked=(key,label)=>{const s=String(pin[key]==null?'':pin[key]).trim();return s?line(label,s):''};
  return '<div class="tgtpop"><p class="tgtpopname">'+esc(pin.name||'Untitled target')+'</p>'+(mgr?line('Manager',mgr):'')+line('Address',pin.address)+line('Phone',pin.phone)+(mgrPhone?line('Manager Phone',mgrPhone):'')+talked('dateTalked2','Date Talked 2')+talked('dateTalked3','Date Talked 3')+line('Call Outcome',pin.outcome)+line('Notes',pin.notes)+(href?'<a href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Open in Google Maps</a>':'')+'</div>';
 }
 function renderMapLegend(){
  const items=CALL_OUTCOMES.map(o=>'<span><i style="background:'+pinColor(o)+'"></i>'+esc(o)+'</span>').join('');
  return '<div class="tgtlegend">'+items+'<span><i style="background:'+pinColor('')+'"></i>No outcome yet</span></div>';
 }
 function questionnaireHref(link){
  const raw=String(link==null?'':link).trim();
  if(!raw)return '';
  let candidate=raw;
  if(/^[a-z][a-z0-9+.-]*:/i.test(raw))candidate=raw;
  else if(/^\/\//.test(raw))candidate='https:'+raw;
  else candidate='https://'+raw;
  let u;
  try{u=new URL(candidate)}catch(e){return ''}
  if(u.protocol!=='http:'&&u.protocol!=='https:')return '';
  if(!u.hostname)return '';
  return u.href;
 }
 function questionnaireCopyValue(q){
  if(!q)return '';
  const href=questionnaireHref(q.link);
  return href||String(q.link==null?'':q.link).trim();
 }
 function questionnaireShareSource(q){
  if(!q)return '';
  if(q.link!=null&&String(q.link).trim()!=='')return q.link;
  return q.url!=null?q.url:'';
 }
 function isShareAbort(e){return !!(e&&e.name==='AbortError')}
 async function copyQuestionnaireUrl(url,nav,doc){
  if(nav&&nav.clipboard&&typeof nav.clipboard.writeText==='function'){
   try{await nav.clipboard.writeText(url);return true}catch(e){}
  }
  if(!doc||typeof doc.createElement!=='function'||!doc.body||typeof doc.body.appendChild!=='function'||typeof doc.execCommand!=='function')return false;
  const ta=doc.createElement('textarea');
  ta.value=url;
  if(typeof ta.setAttribute==='function')ta.setAttribute('readonly','');
  if(ta.style){ta.style.position='fixed';ta.style.top='0';ta.style.left='-9999px'}
  doc.body.appendChild(ta);
  if(typeof ta.focus==='function')ta.focus();
  if(typeof ta.select==='function')ta.select();
  if(typeof ta.setSelectionRange==='function'){try{ta.setSelectionRange(0,String(url).length)}catch(e){}}
  let ok=false;
  try{ok=!!doc.execCommand('copy')}catch(e){ok=false}
  if(typeof ta.remove==='function')ta.remove();
  else if(ta.parentNode&&typeof ta.parentNode.removeChild==='function')ta.parentNode.removeChild(ta);
  return ok;
 }
 async function shareQuestionnaire(q,env){
  env=env||{};
  const nav=Object.prototype.hasOwnProperty.call(env,'navigator')?env.navigator:(typeof navigator!=='undefined'?navigator:null);
  const doc=Object.prototype.hasOwnProperty.call(env,'document')?env.document:(typeof document!=='undefined'?document:null);
  const raw=String(questionnaireShareSource(q)??'').trim();
  if(!raw)return {ok:false,error:'missing',toast:'No link to share'};
  const url=questionnaireHref(raw);
  if(!url||(url.indexOf('http://')!==0&&url.indexOf('https://')!==0))return {ok:false,error:'link',toast:'Use an http or https link.'};
  const title=String(q&&q.title!=null?q.title:'').trim()||'Questionnaire';
  if(nav&&typeof nav.share==='function'){
   try{
    await nav.share({title:title,url:url});
    return {ok:true,method:'share'};
   }catch(e){
    if(isShareAbort(e))return {ok:true,method:'cancel'};
   }
  }
  if(await copyQuestionnaireUrl(url,nav,doc))return {ok:true,method:'copy',toast:'Link copied to share'};
  return {ok:false,error:'copy',toast:'Could not share the link'};
 }
 function addQuestionnaire(list,input){
  if(!Array.isArray(list))return {ok:false,error:'missing'};
  input=input||{};
  const title=String(input.title==null?'':input.title).trim();
  if(!title)return {ok:false,error:'title'};
  const raw=String(input.link==null?'':input.link).trim();
  let link='';
  if(raw){link=questionnaireHref(raw);if(!link)return {ok:false,error:'link'}}
  const item={id:input.id,title:title,link:link};
  list.push(item);
  return {ok:true,questionnaire:item};
 }
 function updateQuestionnaire(list,id,field,value){
  const q=(list||[]).find(item=>item&&item.id==id);
  if(!q)return {ok:false,error:'missing'};
  const v=String(value==null?'':value).trim();
  if(field==='title'){if(!v)return {ok:false,error:'title'};q.title=v}
  else if(field==='link'){
   if(!v)q.link='';
   else{const href=questionnaireHref(v);if(!href)return {ok:false,error:'link'};q.link=href}
  }else return {ok:false,error:'field'};
  return {ok:true,questionnaire:q};
 }
 function deleteQuestionnaire(list,id){
  if(!Array.isArray(list))return {ok:false};
  const i=list.findIndex(q=>q&&q.id==id);
  if(i<0)return {ok:false};
  return {ok:true,removed:list.splice(i,1)[0]};
 }
 const QUESTIONNAIRE_SHARE_ICON='<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true" focusable="false"><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" d="M12 15V3M8 7l4-4 4 4M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/></svg>';
 function renderQuestionnaires(list){
  const rows=(list||[]).map(q=>{
   const href=questionnaireHref(q&&q.link);
   const id=esc(q&&q.id);
   const share='<button type="button" class="btn sm qnshare" data-share="'+id+'" aria-label="Share link" title="Share link">'+QUESTIONNAIRE_SHARE_ICON+'Share</button>';
   const open=href?'<a class="btn sm qnopen" href="'+esc(href)+'" target="_blank" rel="noopener noreferrer">Open link</a>':'<button type="button" class="btn g sm" disabled>Open link</button>';
   return '<tr data-id="'+id+'"><td data-l="Title"><input data-id="'+id+'" data-f="title" value="'+esc(q&&q.title||'')+'" aria-label="Title" autocomplete="off"></td><td data-l="Link"><input data-id="'+id+'" data-f="link" value="'+esc(q&&q.link||'')+'" aria-label="Link" inputmode="url" autocomplete="off"></td><td data-l="" class="qnacts"><span class="qnopenrow">'+share+open+'</span><button type="button" class="btn g sm" data-copy="'+id+'">Copy link</button><button type="button" class="btn g sm" data-del="'+id+'">Delete</button></td></tr>';
  }).join('');
  return '<div class="card qncard"><div class="calbar"><h2 style="margin:0">Questionnaires</h2><span id="qnsaved"></span></div><p class="hint">Save a title and a link. Open sends http and https links to a new tab.</p><div class="qnadd"><div><label for="qn_title">Title</label><input id="qn_title" aria-label="New questionnaire title" autocomplete="off" placeholder="Discovery questionnaire"></div><div><label for="qn_link">Link</label><input id="qn_link" aria-label="New questionnaire link" inputmode="url" autocomplete="off" placeholder="https://"></div><button type="button" class="btn" id="qnadd">Add questionnaire</button></div><div class="qnwrap"><table class="qntable"><thead><tr><th>Title</th><th>Link</th><th></th></tr></thead><tbody id="qnb">'+(rows||'<tr class="qnempty"><td colspan="3">No questionnaires yet. Add a title and link to get started.</td></tr>')+'</tbody></table></div></div>';
 }
 function defaultSpeeches(ids, now){
  const t=now==null?0:now;
  const use=Array.isArray(ids)?ids:[];
  return [1,2,3].map(function(n,i){
   const id=use[i]!=null&&use[i]!==''?use[i]:'speech-'+n;
   return {id:id,title:'Speech '+n,text:'',updatedAt:t};
  });
 }
 function ensureSpeeches(data, ids, now){
  if(!data||typeof data!=='object'||Array.isArray(data))return {ok:false,error:'missing'};
  if(Array.isArray(data.speeches))return {ok:true,seeded:false,speeches:data.speeches};
  data.speeches=defaultSpeeches(ids, now);
  return {ok:true,seeded:true,speeches:data.speeches};
 }
 function addSpeech(list, input){
  if(!Array.isArray(list))return {ok:false,error:'missing'};
  input=input||{};
  if(input.id==null||input.id==='')return {ok:false,error:'id'};
  const item={id:input.id,title:input.title==null?'':String(input.title),text:input.text==null?'':String(input.text),updatedAt:input.updatedAt==null?Date.now():input.updatedAt};
  list.push(item);
  return {ok:true,speech:item};
 }
 function updateSpeech(list, id, field, value, now){
  if(!Array.isArray(list))return {ok:false,error:'missing'};
  const s=list.find(item=>item&&item.id==id);
  if(!s)return {ok:false,error:'missing'};
  if(field!=='title'&&field!=='text')return {ok:false,error:'field'};
  const v=value==null?'':String(value);
  if(s[field]===v)return {ok:true,skipped:true,speech:s};
  s[field]=v;
  s.updatedAt=now==null?Date.now():now;
  return {ok:true,speech:s};
 }
 function deleteSpeech(list, id){
  if(!Array.isArray(list))return {ok:false,error:'missing'};
  const i=list.findIndex(s=>s&&s.id==id);
  if(i<0)return {ok:false,error:'missing'};
  const removed=list.splice(i,1)[0];
  return {ok:true,removed:removed,undo:{type:'speech',index:i,speech:removed}};
 }
 function undoSpeech(list, undo){
  if(!Array.isArray(list)||!undo||undo.type!=='speech'||!undo.speech)return {ok:false,error:'missing'};
  if(list.some(s=>s&&s.id==undo.speech.id))return {ok:false,error:'exists'};
  const at=Math.max(0,Math.min(undo.index|0,list.length));
  list.splice(at,0,undo.speech);
  return {ok:true,speech:undo.speech};
 }
 function moveSpeech(list, id, dir){
  if(!Array.isArray(list))return {ok:false,error:'missing'};
  const i=list.findIndex(s=>s&&s.id==id);
  if(i<0)return {ok:false,error:'missing'};
  const j=dir==='up'?i-1:dir==='down'?i+1:-1;
  if(j<0||j>=list.length)return {ok:false,error:'edge'};
  const item=list[i];
  list.splice(i,1);
  list.splice(j,0,item);
  return {ok:true,index:j,speech:item};
 }
 function speechCopyValue(s){
  if(!s)return '';
  return s.text==null?'':String(s.text);
 }
 function renderSpeeches(list){
  const items=Array.isArray(list)?list:[];
  const cards=items.map(function(s,i){
   const id=esc(s&&s.id);
   const up=i===0?' disabled':'';
   const down=i===items.length-1?' disabled':'';
   return '<article class="spbox" data-id="'+id+'"><div class="sphead"><input class="sptitle" data-id="'+id+'" data-f="title" value="'+esc(s&&s.title!=null?s.title:'')+'" placeholder="Untitled" aria-label="Speech title" autocomplete="off"><div class="spacts"><button type="button" class="btn g sm" data-move="up" data-id="'+id+'" aria-label="Move up"'+up+'>↑</button><button type="button" class="btn g sm" data-move="down" data-id="'+id+'" aria-label="Move down"'+down+'>↓</button><button type="button" class="btn g sm" data-copy="'+id+'" aria-label="Copy text">Copy</button><button type="button" class="spx" data-del="'+id+'" aria-label="Delete speech">×</button></div></div><textarea class="sptext" data-id="'+id+'" data-f="text" placeholder="Talking points…" aria-label="Speech text" rows="6">'+esc(s&&s.text!=null?s.text:'')+'</textarea></article>';
  }).join('');
  const body=cards||'<p class="spempty">No speeches yet. Add a box to write a script.</p>';
  return '<div class="card spcard"><div class="calbar"><h2 style="margin:0">Speech</h2><span id="spsaved"></span><button type="button" class="btn spadd" id="spadd">+ Add box</button></div><p class="hint">Call scripts and talking points. Saved as you type.</p><div class="splist" id="splist">'+body+'</div></div>';
 }
 const VISIT_PERSIST_KEYS=['visits','visitColumns','visitHiddenCols','visitColWidths','visitRowHeights'];
 function localISODate(d){const dt=d instanceof Date&&!isNaN(d.getTime())?d:new Date();return dt.getFullYear()+'-'+String(dt.getMonth()+1).padStart(2,'0')+'-'+String(dt.getDate()).padStart(2,'0')}
 function shiftLocalDate(iso,days){if(!validDate(iso))return '';const p=iso.split('-').map(Number);const dt=new Date(p[0],p[1]-1,p[2]);dt.setDate(dt.getDate()+days);return localISODate(dt)}
 function weekBounds(today){if(!validDate(today))return null;const p=today.split('-').map(Number);const dt=new Date(p[0],p[1]-1,p[2]);const start=shiftLocalDate(today,-((dt.getDay()+6)%7));return {start:start,end:shiftLocalDate(start,6)}}
 function visitsTodayCount(rows,today){const day=String(today==null||today===''?localISODate(new Date()):today).trim();if(!validDate(day))return 0;return (rows||[]).filter(r=>r&&String(r.visitDate||'').trim()===day).length}
 function visitsWeekCount(rows,today){const range=weekBounds(String(today||'').trim());if(!range)return 0;return (rows||[]).filter(r=>{const d=String(r&&r.visitDate||'').trim();return validDate(d)&&d>=range.start&&d<=range.end}).length}
 function visitsTotalCount(rows){return (rows||[]).filter(r=>{if(!r)return false;const blank=!String(r.name||'').trim()&&!String(r.visitDate||'').trim()&&!String(targetManager(r)||'').trim()&&!String(targetManagerPhone(r)||'').trim()&&!String(targetAddress(r)||'').trim()&&!String(targetPhone(r)||'').trim()&&!String(targetEmail(r)||'').trim()&&!String(r.dateTalked||'').trim()&&!String(r.dateTalked2||'').trim()&&!String(r.dateTalked3||'').trim()&&!String(r.callOutcome||'').trim()&&!String(r.callOutcome2||'').trim()&&!String(r.callOutcome3||'').trim()&&!String(targetNotes(r)||'').trim()&&extraIsBlank(r);return !blank}).length}
 function ensureVisits(data){if(!data||typeof data!=='object'||Array.isArray(data))return {ok:false,error:'missing'};if(!Array.isArray(data.visits))data.visits=[];if(!Array.isArray(data.visitColumns))data.visitColumns=[];if(!Array.isArray(data.visitHiddenCols))data.visitHiddenCols=[];if(!data.visitColWidths||typeof data.visitColWidths!=='object'||Array.isArray(data.visitColWidths))data.visitColWidths={};if(!data.visitRowHeights||typeof data.visitRowHeights!=='object'||Array.isArray(data.visitRowHeights))data.visitRowHeights={};return {ok:true,keys:VISIT_PERSIST_KEYS.slice()}}
 function copyTargetToVisits(D,customer,id){if(!D||typeof D!=='object'||!customer)return {ok:false,error:'missing'};if(targetRowIsEmpty(customer))return {ok:false,error:'empty'};if(!Array.isArray(D.visits))D.visits=[];const row=newVisitRecord(id,customer.owner||'');row.name=String(customer.name||'');row.manager=targetManager(customer);row.managerPhone=targetManagerPhone(customer);row.phone=targetPhone(customer);row.email=targetEmail(customer);row.address=targetAddress(customer);row.dateTalked=customer.dateTalked||'';row.dateTalked2=customer.dateTalked2||'';row.dateTalked3=customer.dateTalked3||'';row.callOutcome=customer.callOutcome||'';row.callOutcome2=customer.callOutcome2||'';row.callOutcome3=customer.callOutcome3||'';row.notes=targetNotes(customer);row.visitDate='';if(customer.extra&&typeof customer.extra==='object'&&!Array.isArray(customer.extra))row.extra=JSON.parse(JSON.stringify(customer.extra));if(validLatLng(customer.lat,customer.lng)){row.lat=Number(customer.lat);row.lng=Number(customer.lng);row.geoAddress=customer.geoAddress||'';row.geoMiss=!!customer.geoMiss}row.sourceId=customer.id;const ordered=orderedTargetRows(D.visits).filter(Boolean);const prev=ordered.length&&typeof ordered[ordered.length-1].rowOrder==='number'?ordered[ordered.length-1].rowOrder:null;row.rowOrder=prev==null?1024:prev+1024;D.visits.push(row);return {ok:true,visit:row,undo:{type:'visit',id:row.id}}}
 function undoVisitCopy(list,undo){if(!Array.isArray(list)||!undo||undo.type!=='visit')return {ok:false,error:'missing'};const i=list.findIndex(r=>r&&r.id==undo.id);if(i<0)return {ok:false,error:'missing'};list.splice(i,1);return {ok:true}}
 function promoteVisit(D,visit,id){if(!D||typeof D!=='object'||!visit)return {ok:false,error:'missing'};D.customers=D.customers||[];const name=String(visit.name||'').trim();let c=visit.customerId!=null?(D.customers.find(x=>x&&x.id==visit.customerId)||null):null;if(!c&&name)c=D.customers.find(x=>x&&!x.draft&&String(x.name||'').trim().toLowerCase()===name.toLowerCase())||null;let created=false;if(!c){c=newCustomerRecord(id,visit.owner||'');D.customers.push(c);created=true}if(name)c.name=name;const fill={manager:targetManager(visit),managerPhone:targetManagerPhone(visit),phone:targetPhone(visit),email:targetEmail(visit),address:targetAddress(visit),notes:targetNotes(visit)};Object.keys(fill).forEach(k=>{const v=String(fill[k]||'').trim();if(v)c[k]=v});c.status='customer';delete c.draft;c.log=c.log||[];c.contacts=c.contacts||[];visit.customerId=c.id;return {ok:true,customer:c,created:created}}
 function renderVisitsHeader(rows,opts){opts=opts||{};const now=opts.now instanceof Date&&!isNaN(opts.now.getTime())?opts.now:new Date();const today=opts.today||localISODate(now);const name=String(opts.name||'').trim();const hour=now.getHours();const hello=hour<12?'Good morning':hour<17?'Good afternoon':'Good evening';let dateLabel=today;try{dateLabel=now.toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'})}catch(e){}const greet=hello+(name?', '+name:'');return '<div class="visithead"><div class="visithero"><div><h1>Visits</h1><p class="tag">'+esc(greet)+' · '+esc(dateLabel)+'</p></div></div><div class="kpi visitk"><div>Visits today<b>'+visitsTodayCount(rows,today)+'</b></div><div>This week<b>'+visitsWeekCount(rows,today)+'</b></div><div>Total visits<b>'+visitsTotalCount(rows)+'</b></div></div></div>'}
 const api={CALL_OUTCOMES,esc,isStrattonUser,targetsMode,accountsLabel,ACCOUNT_SAVE_DEBOUNCE_MS,SHEET_INPUT_DEBOUNCE_MS,acctStatus,targetPhone,targetEmail,targetAddress,targetManager,targetManagerPhone,targetNotes,accountPeopleLabel,accountContactFallback,targetTableRows,newTargetRecord,newCustomerRecord,addCustomerFlow,beginAddCustomer,customersForSave,accountIsBlank,flushAccountForm,applyTargetField,deleteTarget,renderStrattonTable,buildDemoEvent,commitDemo,demosFor,nextDemo,calendarOn,renderDemoSummary,scheduleDemoButton,MYMAPS_CSV_NAME,GEOCODE_MIN_INTERVAL_MS,GEOCODE_DEBOUNCE_MS,GEO_CACHE_KEY,NOMINATIM_SEARCH,LEAFLET_CSS,LEAFLET_JS,LEAFLET_CSS_SRI,LEAFLET_JS_SRI,MAP_TILES,MAP_TILE_ATTR,csvCell,targetsToMyMapsCsv,downloadMyMapsCsv,pinColor,validLatLng,targetGeoQuery,targetHasFreshGeo,targetNeedsGeocode,applyTargetGeocode,markTargetGeocodeMiss,retryTargetGeocode,geoCacheKey,readGeoCache,writeGeoCache,hydrateTargetGeos,googleMapsUrl,classifyTargetsForMap,targetMapPins,mapBounds,targetMapNote,renderPinPopup,renderMapLegend,questionnaireHref,questionnaireCopyValue,shareQuestionnaire,addQuestionnaire,updateQuestionnaire,deleteQuestionnaire,renderQuestionnaires,defaultSpeeches,ensureSpeeches,addSpeech,updateSpeech,deleteSpeech,undoSpeech,moveSpeech,speechCopyValue,renderSpeeches,SHEET_MIN_ROWS,SHEET_TAIL_BLANKS,targetRowIsEmpty,strattonSheetSize,padStrattonSheet,applySheetEdit,isAnsweredOutcome,isOutcomeField,latestCallOutcome,sheetTsvEscape,sheetRowsToTsv,sheetSelCountLabel,promoteTarget,buildFollowUpEvent,commitFollowUp,renderAnsweredPrompt,renderStrattonSheetRow,SHEET_BUILTIN,isExtraField,sheetColumns,sheetCustomColumns,orderedTargetRows,stampRowOrders,orderForNewRow,insertSheetRow,appendSheetRow,deleteSheetRow,addTargetColumn,deleteSheetColumn,restoreSheetColumn,undoSheetAction,moveSheetCell,readSheetField,SHEET_COL_MIN,SHEET_ROW_MIN,SHEET_ROW_HEIGHT,defaultColWidth,sheetColWidth,sheetRowHeight,setSheetColWidth,setSheetRowHeight,resetSheetSizes,pruneSheetSizes,VISIT_PERSIST_KEYS,VISITS_CSV_NAME,localISODate,visitsTodayCount,visitsWeekCount,visitsTotalCount,ensureVisits,newVisitRecord,copyTargetToVisits,undoVisitCopy,promoteVisit,renderVisitsHeader};
 g.VNXTF=api;
 if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
