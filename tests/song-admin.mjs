import assert from 'node:assert/strict';
const ids=new Map();
class Node {
 constructor(){this.children=[];this.value='';this.textContent='';this.disabled=false;this.events={}}
 append(...args){this.children.push(...args)}
 replaceChildren(){this.children=[]}
 addEventListener(name,fn){this.events[name]=fn}
 focus(){}
}
globalThis.document={getElementById(id){if(!ids.has(id))ids.set(id,new Node());return ids.get(id)},createElement(){return new Node()},querySelectorAll(){return []}};
const $=id=>document.getElementById(id),id='a'.repeat(24),other='b'.repeat(24);
let catalog=[{id,en:'Song',ar:'',path:'songs/audio/'+id+'.mp3'},{id:other,en:'Duplicate',ar:'',path:'songs/audio/'+other+'.mp3'}],staged,writeCount=0,requestCount=0,auths=[];
globalThis.fetch=async (url,options={})=>{
 requestCount++;
 const pathname=new URL(url).pathname,method=options.method||'GET';let value;
 if(pathname.endsWith('/contents/songs/catalog.json'))value={content:Buffer.from(JSON.stringify(catalog)).toString('base64')};
 else if(pathname.endsWith('/git/ref/heads/main'))value={object:{sha:'head'}};
 else if(pathname.endsWith('/git/commits/head'))value={tree:{sha:'tree'}};
 else if(pathname.endsWith('/git/trees')){const body=JSON.parse(options.body);staged=JSON.parse(body.tree.find(e=>e.path==='songs/catalog.json').content);value={sha:'staged'};}
 else if(pathname.endsWith('/git/commits'))value={sha:'commit1234'};
 else if(pathname.endsWith('/git/refs/heads/main')){catalog=staged;writeCount++;value={};}
 else throw Error('Unexpected request '+url);
 if(method!=='GET')auths.push(options.headers.Authorization);
 return {ok:true,json:async()=>value}
};
globalThis.confirm=()=>true;
let prompts=['Singer - Song','أغنية'];globalThis.prompt=()=>prompts.shift();
const admin=await import('../src/song-admin.mjs');
assert.equal($('song-list').children.length,0);$('refresh').onclick();await new Promise(r=>setImmediate(r));assert.equal($('song-list').children.length,0);assert.equal(requestCount,0);
await admin.startSongAdmin(()=>true);
assert.equal($('song-list').children.length,2);
$('github-token').value='example-test-token';$('unlock-token').onclick();await new Promise(r=>setImmediate(r));
assert.equal($('github-token').value,'');
await $('song-list').children[0].children[2].onclick();assert.equal(catalog[0].en,'Singer - Song');
await $('song-list').children[1].children[3].onclick();assert.equal(catalog.length,1);assert.equal(writeCount,2);assert(auths.every(a=>a==='Bearer example-test-token'));
assert.equal($('song-list').children.length,1);assert.match($('list-status').textContent,/Saved to GitHub: 1 songs/);
$('refresh').onclick();await new Promise(r=>setImmediate(r));assert.equal($('song-list').children.length,1);
$('forget-token').onclick();await $('song-list').children[0].children[3].onclick();assert.equal(writeCount,2);assert.match($('list-status').textContent,/Enter your token/);
admin.stopSongAdmin();$('refresh').onclick();await new Promise(r=>setImmediate(r));assert.equal($('song-list').children.length,0);
console.log('Guest catalog blocked; authorized song manager refresh, edit, removal and token clearing passed');
