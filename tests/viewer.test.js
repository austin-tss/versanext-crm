const fs=require('fs'),a=require('assert'),path=require('path'),os=require('os');
const {pathToFileURL}=require('url');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

const html=read('index.html'),team=read('team.js'),viewer=read('viewer.js'),workerSrc=read('worker/vnxt-crm-api.js'),ownerSrc=read('owner.js');
a.ok(html.includes("ME.role=='viewer'"));
a.ok(html.includes('View only'));
a.ok(html.includes('vobadge'));
a.ok(html.includes("if(ME&&ME.role=='viewer')return"));
a.ok(html.includes("throw new Error('View only')"));
a.ok(html.includes("if(ME.role=='viewer'){D=j.data"));
a.ok(html.includes('viewer.js?v=33'));
a.ok(html.includes('body.viewer'));
a.ok(team.includes("ME.role!='viewer'"));
a.ok(team.includes("ro||u.role=='admin'"));
a.ok(viewer.includes("ME.role==='viewer'"));
a.ok(viewer.includes('View only'));
a.ok(workerSrc.includes("role: 'viewer'"));
a.ok(workerSrc.includes("u: 'austin-view'"));
a.ok(workerSrc.includes("title: 'View Only'"));
a.ok(workerSrc.includes("error: 'view only'"));
a.ok(workerSrc.includes("me.role === 'viewer'"));
a.ok(!workerSrc.match(/austin-view[\s\S]{0,200}pin/i));
a.ok(ownerSrc.includes("role==='viewer'"));
a.ok(read('vnxt-features.js').includes("function isStrattonUser(me){return !!(me&&String(me.u||'').toLowerCase()==='stratton')}"));
a.ok(read('vnxt-features.js').includes("function targetsMode(me){return isStrattonUser(me)?'table':'classic'}"));

const enc=new TextEncoder();
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
async function pinHash(pin,salt){
 const h1=hex(await crypto.subtle.digest('SHA-256',enc.encode(pin)));
 const k=await crypto.subtle.importKey('raw',enc.encode(h1),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations:100000},k,256));
}

function memKV(seed){
 const m=new Map(Object.entries(seed||{}).map(([k,v])=>[k,typeof v==='string'?v:JSON.stringify(v)]));
 return {
  store:m,
  async get(k,type){const v=m.get(k);if(v==null)return null;return type==='json'?JSON.parse(v):v},
  async put(k,v){m.set(k,typeof v==='string'?v:JSON.stringify(v))},
  async delete(k){m.delete(k)}
 };
}

async function loadWorker(){
 const owner=read('owner.js').replace("if(typeof module!=='undefined')module.exports=VO;",'');
 const tmp=path.join(os.tmpdir(),'vnxt-crm-api-viewer-test.mjs');
 fs.writeFileSync(tmp,owner+'\n'+read('worker/vnxt-crm-api.js'));
 return (await import(pathToFileURL(tmp).href+'?t='+Date.now())).default;
}

function req(pathName,opts){
 opts=opts||{};
 const headers={Origin:'https://crm.vnxt.app','Content-Type':'application/json'};
 if(opts.token)headers.Authorization='Bearer '+opts.token;
 return new Request('https://vnxt-crm-api.example'+pathName,{method:opts.method||'GET',headers,body:opts.body?JSON.stringify(opts.body):undefined});
}

async function jsonOf(res){return {status:res.status,body:await res.json()}}

(async()=>{
 const worker=await loadWorker();
 const adminSalt='adminsaltadminsalt';
 const stratSalt='stratsaltstratsalt';
 const adminPin='2468',stratPin='1357';
 const KV=memKV({
  users:['austin','stratton'],
  'user:austin':{u:'austin',name:'Austin Stinson',role:'admin',title:'Admin',salt:adminSalt,hash:await pinHash(adminPin,adminSalt),active:true},
  'user:stratton':{u:'stratton',name:'Stratton Ponder',role:'rep',title:'Account Manager',salt:stratSalt,hash:await pinHash(stratPin,stratSalt),active:true},
  'data:austin':{deals:[{id:1,company:'Austin Co',owner:'austin'}],customers:[{id:10,name:'Austin Cust',owner:'austin'}],events:[],expenses:[],visits:[{id:3,name:'Austin visit'}],questionnaires:[{id:1,title:'Q'}]},
  'data:stratton':{deals:[{id:2,company:'Stratton Co',owner:'stratton'}],customers:[{id:20,name:'Stratton Cust',owner:'stratton'}],events:[],expenses:[],visits:[{id:9,name:'Stratton visit'}]}
 });
 const env={KV};
 const call=(p,o)=>worker.fetch(req(p,o),env).then(jsonOf);

 let r=await call('/login',{method:'POST',body:{pin:'0000'}});
 a.strictEqual(r.status,401);

 r=await call('/data');
 a.strictEqual(r.status,401);

 const adminLogin=await call('/login',{method:'POST',body:{pin:adminPin}});
 a.strictEqual(adminLogin.status,200);
 a.strictEqual(adminLogin.body.user.role,'admin');
 const adminTok=adminLogin.body.token;

 const team=await call('/team',{token:adminTok});
 a.strictEqual(team.status,200);
 const viewUser=team.body.team.find(u=>u.u==='austin-view');
 a.ok(viewUser);
 a.strictEqual(viewUser.name,'Austin Stinson');
 a.strictEqual(viewUser.title,'View Only');
 a.strictEqual(viewUser.role,'viewer');
 const stored=await KV.get('user:austin-view','json');
 a.strictEqual(stored.u,'austin-view');
 a.strictEqual(stored.role,'viewer');
 a.ok(!stored.hash);
 a.ok(!stored.salt);
 a.ok(!stored.pin);

 r=await call('/login',{method:'POST',body:{pin:adminPin}});
 a.strictEqual(r.body.user.u,'austin');
 r=await call('/login',{method:'POST',body:{pin:stratPin}});
 a.strictEqual(r.status,200);
 a.strictEqual(r.body.user.u,'stratton');
 const stratTok=r.body.token;

 const reset=await call('/team/reset',{method:'POST',token:adminTok,body:{u:'austin-view'}});
 a.strictEqual(reset.status,200);
 a.ok(/^\d{4}$/.test(reset.body.pin));
 a.strictEqual(reset.body.user.u,'austin-view');
 a.strictEqual(reset.body.user.role,'viewer');
 const hashed=await KV.get('user:austin-view','json');
 a.ok(hashed.salt);
 a.ok(hashed.hash);
 a.strictEqual(hashed.hash,await pinHash(reset.body.pin,hashed.salt));
 a.ok(!JSON.stringify(hashed).includes(reset.body.pin));

 const viewerLogin=await call('/login',{method:'POST',body:{pin:reset.body.pin}});
 a.strictEqual(viewerLogin.status,200);
 a.strictEqual(viewerLogin.body.user.u,'austin-view');
 a.strictEqual(viewerLogin.body.user.role,'viewer');
 a.strictEqual(viewerLogin.body.user.title,'View Only');
 const viewTok=viewerLogin.body.token;

 const adminData=await call('/data',{token:adminTok});
 a.strictEqual(adminData.status,200);
 a.strictEqual(adminData.body.fresh,false);
 a.deepStrictEqual(adminData.body.data.deals.map(d=>d.id).sort(),[1,2]);
 a.strictEqual(adminData.body.data.visits[0].name,'Austin visit');
 a.ok(adminData.body.team.some(u=>u.u==='austin-view'));

 const viewerData=await call('/data',{token:viewTok});
 a.strictEqual(viewerData.status,200);
 a.strictEqual(viewerData.body.fresh,false);
 a.deepStrictEqual(viewerData.body.data.deals.map(d=>d.id).sort(),[1,2]);
 a.strictEqual(viewerData.body.data.customers.length,2);
 a.strictEqual(viewerData.body.data.visits[0].name,'Austin visit');
 a.strictEqual(viewerData.body.data.questionnaires[0].title,'Q');
 a.ok(viewerData.body.team.some(u=>u.u==='stratton'));

 const stratData=await call('/data',{token:stratTok});
 a.strictEqual(stratData.status,200);
 a.deepStrictEqual(stratData.body.data.deals.map(d=>d.id),[2]);
 a.strictEqual(stratData.body.team,undefined);

 const beforeAustin=await KV.get('data:austin','json');
 const beforeStrat=await KV.get('data:stratton','json');
 r=await call('/data',{method:'PUT',token:viewTok,body:{data:{deals:[{id:99,company:'Hacked'}],customers:[],events:[],expenses:[]},base:[]}});
 a.strictEqual(r.status,403);
 a.strictEqual(r.body.error,'view only');
 a.deepStrictEqual(await KV.get('data:austin','json'),beforeAustin);
 a.deepStrictEqual(await KV.get('data:stratton','json'),beforeStrat);

 r=await call('/team',{token:viewTok});
 a.strictEqual(r.status,200);
 a.ok(r.body.team.some(u=>u.u==='austin-view'));
 r=await call('/team/reset',{method:'POST',token:viewTok,body:{u:'stratton'}});
 a.strictEqual(r.status,403);
 r=await call('/team',{method:'POST',token:viewTok,body:{name:'Nope',u:'nope'}});
 a.strictEqual(r.status,403);
 a.strictEqual(await KV.get('user:nope','json'),null);

 r=await call('/team',{token:stratTok});
 a.strictEqual(r.status,403);

 r=await call('/data',{method:'PUT',token:adminTok,body:{data:adminData.body.data,base:['deals:1','deals:2']}});
 a.strictEqual(r.status,200);
 r=await call('/data',{method:'PUT',token:stratTok,body:{data:stratData.body.data,base:['deals:2']}});
 a.strictEqual(r.status,200);

 const adminReset=await call('/team/reset',{method:'POST',token:adminTok,body:{u:'austin'}});
 a.strictEqual(adminReset.status,400);

 console.log('viewer tests passed: read-only role, admin-equivalent reads, worker 403 on writes, PIN reset, existing logins unchanged');
})().catch(err=>{console.error(err);process.exit(1)});
