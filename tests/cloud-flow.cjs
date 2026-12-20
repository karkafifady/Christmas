const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const host='trY5BmnWMdXnvjDpGM2NMjxNGjw2';
let remote=null, listeners=[];
const snapshot=data=>({val:()=>data===null?null:JSON.parse(JSON.stringify(data))});
function device(authenticated=true){
 const saved=new Map(),elements={},auth={currentUser:authenticated?{uid:host}:null};
 const api={auth,db:{},BASE:'christmas2026',HOST_UID:host,connect:async()=>api,ref:(_,p)=>p,
 onValue:(p,f)=>{if(p==='.info/connected')f(snapshot(true));else{listeners.push(f);f(snapshot(remote))}return()=>{listeners=listeners.filter(x=>x!==f)}},
 get:async()=>snapshot(remote),signInWithEmailAndPassword:async()=>({user:auth.currentUser={uid:host}}),
 runTransaction:async(_,f)=>{f(null);const value=f(remote===null?null:JSON.parse(JSON.stringify(remote)));if(value===undefined)return {committed:false,snapshot:snapshot(remote)};remote=value;for(const listener of listeners)listener(snapshot(remote));return {committed:true,snapshot:snapshot(remote)}}};
 const ctx={console,URL,URLSearchParams,location:{search:'',href:'https://example.com/index.html'},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},document:{getElementById:id=>elements[id]??={style:{},classList:{toggle(){},add(){},remove(){}},innerHTML:'',textContent:'',querySelectorAll:()=>[]}},crypto:require('node:crypto').webcrypto,window:null,setTimeout:()=>0,clearTimeout(){},cancelAnimationFrame(){},matchMedia:()=>({matches:true}),fakeApi:api};
 ctx.window=ctx;vm.createContext(ctx);
 const run=x=>vm.runInContext(x,ctx);
 for(const f of ['app','settings','wheels','pong','precision','music','finale','cloud-model','cloud']){let code=fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8');if(f==='cloud')code=code.replace(/import\('\.\/firebase-client\.mjs[^']*'\)/,'Promise.resolve(fakeApi)');run(code)}
 run("render=()=>{}; sound=()=>{}; toast=()=>{}; confetti=()=>{}; freeze=(ms,fn)=>fn(); modal=()=>{}; closeModal=()=>{}; confirmAction=(html,fn)=>fn()");
 return {run,saved};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 const a=device(false);await a.run('Cloud.boot()');assert.equal(a.run('Cloud.isActive()'),false);
 a.run("$('cloud-email').value='host@example.com';$('cloud-pass').value='test'");await a.run('Cloud.login()');await tick();
 assert.equal(a.run('Cloud.isActive()'),true);assert.equal(JSON.parse(remote.snapshot).draw.length,0);
 a.run('for(let i=0;i<7;i++)Draw.spin();Cloud.resetSaved()');await tick();
 assert.equal(JSON.parse(remote.snapshot).draw.length,8);assert.equal(Object.keys(remote.links).length,4);
 assert.equal(JSON.parse(remote.snapshot).teams.map(t=>t.slice().sort().join('/')).sort().join('|'),'Charbel/Roger|Dany/Fadi|Katia/Rodin|Ricardo/Rita');
 const previous=JSON.stringify(JSON.parse(remote.snapshot).teams);
 listeners=[];const b=device();await b.run('Cloud.boot()');await tick();
 assert.equal(b.run('Cloud.isActive()'),true);assert.equal(b.run('JSON.stringify(s.teams)'),previous);
 b.run('resetAll()');await tick();assert.equal(JSON.parse(remote.snapshot).draw.length,0);assert.equal(Object.keys(remote.links).length,0);
 console.log('Mock authenticated startup, confirmed cloud draw, four invitations, second-device restore and cloud reset passed');
})().catch(e=>{console.error(e);process.exitCode=1});
