const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const host='trY5BmnWMdXnvjDpGM2NMjxNGjw2',test='Wbo2fDI4SsPhnKxcHLxLcfXLGQJ3';
let rooms={christmas2026:null,christmas2026_test:null}, listeners=[];
const snapshot=data=>({val:()=>data===null?null:JSON.parse(JSON.stringify(data))});
function device(authenticated=true,initialUid=host,search=''){
 const saved=new Map(),elements={},auth={currentUser:authenticated?{uid:initialUid}:null};
 const api={auth,db:{},BASE:'christmas2026',HOST_UID:host,hostScope:uid=>uid===host?{kind:'championship',base:'christmas2026',preset:true}:uid===test?{kind:'test',base:'christmas2026_test',preset:false}:null,inviteCode:(kind,key)=>(kind==='test'?'test-':'')+key,connect:async()=>api,ref:(_,p)=>p,
 onValue:(p,f)=>{if(p==='.info/connected')f(snapshot(true));else{listeners.push({p,f});f(snapshot(rooms[p]))}return()=>{listeners=listeners.filter(x=>x.f!==f)}},
 get:async p=>{assert.equal(api.hostScope(auth.currentUser.uid).base,p);return snapshot(rooms[p])},signInWithEmailAndPassword:async(_,email)=>({user:auth.currentUser={uid:email.startsWith('test')?test:host}}),signOut:async()=>{auth.currentUser=null},
 runTransaction:async(p,f)=>{assert.equal(api.hostScope(auth.currentUser.uid).base,p);f(null);const value=f(rooms[p]===null?null:JSON.parse(JSON.stringify(rooms[p])));if(value===undefined)return {committed:false,snapshot:snapshot(rooms[p])};rooms[p]=value;for(const listener of listeners)if(listener.p===p)listener.f(snapshot(rooms[p]));return {committed:true,snapshot:snapshot(rooms[p])}}};
 const ctx={console,URL,URLSearchParams,location:{search,href:'https://example.com/index.html'},localStorage:{getItem:k=>saved.get(k)||null,setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},document:{getElementById:id=>elements[id]??={style:{},classList:{toggle(){},add(){},remove(){}},innerHTML:'',textContent:'',querySelectorAll:()=>[]}},crypto:require('node:crypto').webcrypto,window:null,setTimeout:()=>0,clearTimeout(){},cancelAnimationFrame(){},matchMedia:()=>({matches:true}),fakeApi:api};
 ctx.window=ctx;vm.createContext(ctx);
 const run=x=>vm.runInContext(x,ctx);
 for(const f of ['app','settings','wheels','pong','precision','music','finale','cloud-model','cloud']){let code=fs.readFileSync(path.join(__dirname,'../src/'+f+'.js'),'utf8');if(f==='cloud')code=code.replace(/import\('\.\/firebase-client\.mjs[^']*'\)/,'Promise.resolve(fakeApi)');run(code)}
 run("render=()=>{}; sound=()=>{}; toast=()=>{}; confetti=()=>{}; freeze=(ms,fn)=>fn(); modal=()=>{}; closeModal=()=>{}; confirmAction=(html,fn)=>fn()");
 return {run,saved};
}
const tick=()=>new Promise(resolve=>setImmediate(resolve));
(async()=>{
 const g=device(true,host,'?guest=1');await g.run('Cloud.boot()');assert.equal(g.run('Cloud.canAccessSongs()'),false);assert.equal(g.run('activeStorageKey'),'christmas26-v3:guest');assert.match(g.run('Music.view()'),/signed-in hosts/);
 const a=device(false);await a.run('Cloud.boot()');assert.equal(a.run('Cloud.isActive()'),false);assert.equal(a.run('Cloud.canAccessSongs()'),false);assert.match(a.run('Music.view()'),/signed-in hosts/);
 a.run("$('cloud-email').value='host@example.com';$('cloud-pass').value='test'");await a.run('Cloud.login()');await tick();
 assert.equal(a.run('s.config.questions'),5);assert.equal(a.run('s.config.rounds'),1);assert.equal(a.run('JSON.stringify(updateRuleDefaults(fresh(undefined,4,{rounds:2,questions:10})).config)'),JSON.stringify({rounds:1,questions:5,defaultsVersion:2}));
 assert.equal(a.run('Cloud.isActive()'),true);assert.equal(a.run('Cloud.canAccessSongs()'),true);assert.equal(JSON.parse(rooms.christmas2026.snapshot).draw.length,0);
 a.run('for(let i=0;i<7;i++)Draw.spin();Cloud.resetSaved()');await tick();
 assert.equal(JSON.parse(rooms.christmas2026.snapshot).draw.length,8);assert.equal(Object.keys(rooms.christmas2026.links).length,4);
 assert.equal(JSON.parse(rooms.christmas2026.snapshot).teams.map(t=>t.slice().sort().join('/')).sort().join('|'),'Charbel/Roger|Dany/Fadi|Katia/Rodin|Ricardo/Rita');
 const previous=JSON.stringify(JSON.parse(rooms.christmas2026.snapshot).teams);
 listeners=[];const b=device();await b.run('Cloud.boot()');await tick();
 assert.equal(b.run('Cloud.isActive()'),true);assert.equal(b.run('JSON.stringify(s.teams)'),previous);
 const preserved=JSON.stringify(rooms.christmas2026);
 await b.run('Cloud.logout()');assert.equal(b.run('Cloud.canAccessSongs()'),false);await b.run("$('cloud-email').value='test@example.com';$('cloud-pass').value='test';Cloud.login()");await tick();
 assert.equal(b.run('Cloud.isActive()'),true);assert.equal(b.run('Cloud.canAccessSongs()'),true);assert.equal(b.run('Cloud.presetAllowed()'),false);
 assert.equal(b.run('s.draw.length'),0);assert.equal(b.run('activeStorageKey'),'christmas26-v3:test');
 b.run('for(let i=0;i<7;i++)Draw.spin();Cloud.resetSaved()');await tick();
 assert.equal(JSON.parse(rooms.christmas2026_test.snapshot).drawMode,'random');assert.equal(Object.keys(rooms.christmas2026_test.links).length,4);
 b.run('resetAll()');await tick();assert.equal(JSON.parse(rooms.christmas2026_test.snapshot).draw.length,0);assert.equal(JSON.stringify(rooms.christmas2026),preserved);
 await b.run('Cloud.logout()');assert.equal(b.run('Cloud.canAccessSongs()'),false);await b.run("$('cloud-email').value='host@example.com';$('cloud-pass').value='test';Cloud.login()");await tick();
 assert.equal(b.run('Cloud.presetAllowed()'),true);assert.equal(b.run('JSON.stringify(s.teams)'),previous);
 assert.equal(b.run('activeStorageKey'),'christmas26-v3:championship');
 assert.equal(JSON.parse(rooms.christmas2026_test.snapshot).draw.length,0);
 console.log('Mock authenticated startup, confirmed cloud draw, four invitations, second-device restore, same-browser account switching and isolated test reset passed');
})().catch(e=>{console.error(e);process.exitCode=1});
