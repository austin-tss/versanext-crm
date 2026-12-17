const fs=require('fs'),a=require('assert'),path=require('path');
const F=require('../vnxt-features.js');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

// ---- Stratton-only Targets table
a.strictEqual(F.isStrattonUser({u:'stratton',name:'Stratton Ponder',role:'rep'}),true);
a.strictEqual(F.isStrattonUser({u:'Stratton',role:'rep'}),true);
a.strictEqual(F.isStrattonUser({u:'gus',name:'Gus',role:'rep'}),false);
a.strictEqual(F.isStrattonUser({u:'austin',name:'Austin Stinson',role:'admin'}),false);
a.strictEqual(F.isStrattonUser({name:'Stratton Ponder'}),false);
a.strictEqual(F.isStrattonUser(null),false);
a.strictEqual(F.targetsMode({u:'stratton',role:'rep'}),'table');
a.strictEqual(F.targetsMode({u:'gus',role:'rep'}),'classic');
a.strictEqual(F.targetsMode({u:'austin',role:'admin'}),'classic');

const people=[
 {id:1,name:'Metro',status:'target',owner:'stratton',phone:'',email:'',contacts:[{name:'Sam',phone:'(404) 555-0100',email:'a@metro.test'}],log:[]},
 {id:2,name:'Old Co',status:'target',owner:'stratton',phone:'',email:'',contacts:[],log:[]},
 {id:3,name:'Won Co',status:'customer',owner:'stratton',phone:'',email:'',contacts:[],log:[]},
 {id:4,name:'Dead Co',status:'dead',owner:'stratton',phone:'',email:'',contacts:[],log:[]},
 {id:5,name:'Gus Co',status:'target',owner:'gus',phone:'555',email:'g@x.com',contacts:[],log:[]},
 {id:6,name:'Legacy',status:'target',owner:'austin',phone:'111',email:'l@x.com',contacts:[],log:[]},
 {id:7,name:'Blank Owner',status:'target',contacts:[],log:[]}
];
const stratton=F.targetTableRows(people,{u:'stratton',role:'rep'}).map(c=>c.id).sort((x,y)=>x-y);
a.deepStrictEqual(stratton,[1,2,6,7]);
a.deepStrictEqual(F.targetTableRows(people,{u:'gus',role:'rep'}),[]);
a.deepStrictEqual(F.targetTableRows(people,{u:'austin',role:'admin'}),[]);
const asAdminStratton=F.targetTableRows(people,{u:'stratton',role:'admin'}).map(c=>c.id).sort((x,y)=>x-y);
a.deepStrictEqual(asAdminStratton,[1,2,7]);

const html=F.renderStrattonTable(F.targetTableRows(people,{u:'stratton',role:'rep'}));
['Company Name','Phone Number','Email','Date Talked','Call Outcome','Answered - Interested','Answered - Interested, call back another time','Answered - Uninterested','Voicemail',"Didn't answer",'(404) 555-0100','a@metro.test','Old Co','Legacy','Blank Owner','type="date"','id="tgtadd"'].forEach(s=>a.ok(html.includes(s),s));
['Gus Co','Dead Co','Won Co'].forEach(s=>a.ok(!html.includes(s),s));
a.strictEqual(F.CALL_OUTCOMES.length,5);
a.strictEqual(F.targetPhone(people[0]),'(404) 555-0100');
a.strictEqual(F.targetEmail(people[0]),'a@metro.test');
a.strictEqual(F.targetPhone(people[1]),'');
a.strictEqual(people[1].dateTalked||'','');
a.strictEqual(people[1].callOutcome||'','');

const rows=F.targetTableRows(people,{u:'stratton',role:'rep'}).map(c=>JSON.parse(JSON.stringify(c)));
const metro=rows.find(c=>c.id===1);
const deals=[{id:9,customerId:1,company:'Metro',stage:'Target'}];
a.strictEqual(F.applyTargetField(metro,'name','Metro Gym',deals).ok,true);
a.strictEqual(deals[0].company,'Metro Gym');
a.strictEqual(F.applyTargetField(metro,'phone','(404) 555-0199',deals).ok,true);
a.strictEqual(metro.phone,'(404) 555-0199');
a.strictEqual(metro.contacts[0].phone,'(404) 555-0199');
a.strictEqual(F.applyTargetField(metro,'email','sam@metro.test',deals).ok,true);
a.strictEqual(metro.contacts[0].email,'sam@metro.test');
a.strictEqual(F.applyTargetField(metro,'dateTalked','2026-12-01',deals).ok,true);
a.strictEqual(F.applyTargetField(metro,'callOutcome','Voicemail',deals).ok,true);
a.strictEqual(F.applyTargetField(metro,'callOutcome','Nope',deals).ok,false);
a.strictEqual(metro.callOutcome,'Voicemail');
a.strictEqual(F.applyTargetField(metro,'dateTalked','12/01/2026',deals).ok,false);
a.strictEqual(metro.dateTalked,'2026-12-01');
const fresh=F.newTargetRecord(50,'stratton');
a.strictEqual(fresh.status,'target');
a.strictEqual(fresh.owner,'stratton');
a.strictEqual(fresh.dateTalked,'');
a.strictEqual(fresh.callOutcome,'');
rows.push(fresh);
a.strictEqual(F.applyTargetField(fresh,'name','New Co').ok,true);
a.strictEqual(F.applyTargetField(fresh,'callOutcome',"Didn't answer").ok,true);
const saved=JSON.parse(JSON.stringify({customers:rows,deals}));
a.strictEqual(saved.customers.find(c=>c.id===50).name,'New Co');
a.strictEqual(saved.customers.find(c=>c.id===50).callOutcome,"Didn't answer");
a.strictEqual(saved.customers.find(c=>c.id===1).dateTalked,'2026-12-01');
a.strictEqual(saved.customers.find(c=>c.id===1).callOutcome,'Voicemail');
a.strictEqual(F.deleteTarget(saved.customers,50).ok,true);
a.strictEqual(saved.customers.find(c=>c.id===50),undefined);
a.strictEqual(F.deleteTarget(saved.customers,50).ok,false);
const again=F.renderStrattonTable(saved.customers.filter(c=>c.id===1));
a.ok(again.includes('Metro Gym'));
a.ok(again.includes('2026-12-01'));
a.ok(again.includes('selected'));
a.ok(again.includes('Voicemail'));

// ---- Add Customer skips the company-name prompt
a.deepStrictEqual(F.addCustomerFlow('customer'),{kind:'form',prompt:false});
a.deepStrictEqual(F.addCustomerFlow(),{kind:'form',prompt:false});
a.strictEqual(F.addCustomerFlow('target').kind,'prompt');
a.strictEqual(F.addCustomerFlow('target').prompt,true);
const book={customers:[{id:1,name:'Kept',status:'customer',owner:'austin'}],deals:[],events:[]};
const added=F.beginAddCustomer(book,'customer',42,'austin');
a.strictEqual(added.prompted,false);
a.strictEqual(added.openId,42);
a.strictEqual(added.customer.name,'');
a.strictEqual(added.customer.status,'customer');
a.strictEqual(added.customer.owner,'austin');
a.strictEqual(added.customer.draft,true);
a.strictEqual(book.customers.length,2);
a.strictEqual(F.customersForSave(book.customers).some(c=>c.id===42),false);
a.strictEqual(F.customersForSave(book.customers).some(c=>c.id===1),true);
const targetAsk=F.beginAddCustomer(book,'target',43,'austin');
a.strictEqual(targetAsk.prompted,true);
a.ok(targetAsk.label.includes('Target'));
a.ok(targetAsk.label.includes('company'));
a.strictEqual(book.customers.length,2);
delete added.customer.draft;
a.strictEqual(F.customersForSave(book.customers).some(c=>c.id===42),true);
const round=JSON.parse(JSON.stringify({customers:F.customersForSave(book.customers)}));
a.strictEqual(round.customers.find(c=>c.id===42).name,'');
a.strictEqual(round.customers.find(c=>c.id===42).status,'customer');

// ---- Schedule Demo lands on the calendar and the customer
const crm={customers:[{id:7,name:'Acme',status:'customer',owner:'gus',phone:'',email:'',contacts:[],log:[]}],deals:[{id:3,customerId:7,company:'Acme',stage:'Demo'},{id:4,customerId:7,company:'Acme',stage:'Won'}],events:[]};
const demo=F.commitDemo(crm,7,{date:'2026-12-20',time:'14:30',title:'Product demo',location:'Zoom',notes:'Bring pricing',deals:crm.deals},99);
a.strictEqual(demo.ok,true);
a.strictEqual(demo.event.type,'demo');
a.strictEqual(demo.event.customerId,7);
a.strictEqual(demo.event.dealId,3);
a.strictEqual(demo.event.date,'2026-12-20');
a.strictEqual(demo.event.time,'14:30');
a.strictEqual(demo.event.location,'Zoom');
a.strictEqual(demo.event.notes,'Bring pricing');
const stored=JSON.parse(JSON.stringify(crm));
const onCal=F.calendarOn(stored.events,'2026-12-20');
a.strictEqual(onCal.length,1);
a.strictEqual(onCal[0].id,99);
a.strictEqual(onCal[0].customerId,7);
a.strictEqual(onCal[0].type,'demo');
const nxt=F.nextDemo(stored.events,7,'2026-12-17');
a.strictEqual(nxt&&nxt.id,99);
const sum=F.renderDemoSummary(nxt);
a.ok(sum.includes('2026-12-20')&&sum.includes('14:30')&&sum.includes('Zoom'));
a.strictEqual(F.demosFor(stored.events,7).length,1);
a.strictEqual(F.demosFor(stored.events,8).length,0);
a.strictEqual(F.calendarOn(stored.events,'2026-12-21').length,0);
a.strictEqual(F.nextDemo(stored.events,7,'2026-12-21'),null);
const before=crm.events.length;
a.strictEqual(F.commitDemo(crm,7,{date:'',time:'09:00',deals:crm.deals},100).ok,false);
a.strictEqual(F.commitDemo(crm,7,{date:'2026-13-01',time:'09:00',deals:crm.deals},101).ok,false);
a.strictEqual(F.commitDemo(crm,7,{date:'2026-12-22',time:'2pm',deals:crm.deals},102).ok,false);
a.strictEqual(crm.events.length,before);
const btn=F.scheduleDemoButton(7);
a.ok(btn.includes('Schedule Demo'));
a.ok(btn.includes('scheduleDemo(7)'));
a.ok(btn.includes('stopPropagation'));
const later=F.commitDemo(crm,7,{date:'2026-12-28',time:'09:00',title:'',location:'Office',deals:crm.deals},110);
a.strictEqual(later.ok,true);
a.strictEqual(later.event.title,'Product demo with Acme');
a.strictEqual(F.nextDemo(crm.events,7,'2026-12-17').id,99);
a.strictEqual(F.demosFor(crm.events,7).map(e=>e.id).join(','),'99,110');
const wonOnly={customers:[{id:8,name:'Past',status:'customer'}],deals:[{id:5,customerId:8,stage:'Won'}],events:[]};
const noOpen=F.commitDemo(wonOnly,8,{date:'2026-12-20',time:'10:00',deals:wonOnly.deals},7);
a.strictEqual(noOpen.ok,true);
a.strictEqual(noOpen.event.dealId,undefined);

// ---- Page wiring and cache bust
const crmSrc=read('crm.js'),ov=read('onevoice.js'),htmlSrc=read('index.html'),wf=read('.github/workflows/test.yml');
a.ok(crmSrc.includes('VNXTF.beginAddCustomer'));
a.ok(crmSrc.includes('prompt(flow.label)'));
a.ok(!/prompt\(\(st=='target'\?'Target':'Customer'\)/.test(crmSrc));
a.ok(crmSrc.includes('VNXTF.commitDemo'));
a.ok(crmSrc.includes('VNXTF.scheduleDemoButton'));
a.ok(crmSrc.includes('VNXTF.demosFor'));
a.ok(crmSrc.includes('e.location'));
a.ok(crmSrc.includes('Schedule Demo')||crmSrc.includes('scheduleDemoButton'));
a.ok(crmSrc.includes('placeholder="Company name"'));
a.ok(ov.includes('strattonTargetsView'));
a.ok(ov.includes("VNXTF.targetsMode"));
a.ok(ov.includes("newCust('target')"));
a.ok(ov.includes('Dead ('));
a.ok(htmlSrc.includes('vnxt-features.js?v=21'));
a.ok(htmlSrc.includes('crm.js?v=21'));
a.ok(htmlSrc.includes('onevoice.js?v=21'));
a.ok(!htmlSrc.includes('?v=20'));
a.ok(htmlSrc.includes('tgtable'));
a.ok(htmlSrc.includes('#1e88ff'));
a.ok(wf.includes('tests/features.test.js'));
console.log('feature tests passed: stratton targets table, add customer, schedule demo');
