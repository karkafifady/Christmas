import {validateCatalog, publishedSongs, displayTitle} from './song-catalog.mjs?v=3.2.1';
const $=id=>document.getElementById(id);
const base='https://api.github.com/repos/karkafifady/Christmas';
const audioExt=/\.(mp3|wav|m4a|aac|ogg|flac|webm)$/i;
let busy=false,items=[];
function status(message){$('song-status').textContent=message}
function lock(value){busy=value;$('upload').disabled=value;$('refresh').disabled=value;document.querySelectorAll('.song-row button').forEach(x=>x.disabled=value)}
function render(){const root=$('song-list');root.replaceChildren();if(!items.length){root.textContent='No published songs yet · لا توجد أغانٍ بعد';return}
 for(const x of items){const row=document.createElement('article');row.className='song-row';const info=document.createElement('div'),name=document.createElement('b'),ar=document.createElement('p');name.textContent=x.en;ar.textContent=x.ar;ar.dir='rtl';ar.className='song-title-ar';info.append(name,ar);
 const audio=document.createElement('a');audio.href=x.path;audio.textContent='Audio';audio.target='_blank';audio.rel='noopener noreferrer';
 const edit=document.createElement('button');edit.className='quiet';edit.type='button';edit.textContent='Edit title';edit.onclick=()=>editTitle(x);
 const del=document.createElement('button');del.className='red';del.type='button';del.textContent='Remove';del.onclick=()=>removeSong(x);row.append(info,audio,edit,del);root.append(row)}
}
async function refresh(){try{items=await publishedSongs();render();status(items.length+' published song(s)')}catch(e){status(e.message)}}
function consumeToken(){const el=$('github-token'),token=el.value.trim();el.value='';if(!token)throw Error('Enter your fine-grained GitHub repository token first.');return token}
async function api(token,path,method='GET',body){const options={method,headers:{'Accept':'application/vnd.github+json','Authorization':'Bearer '+token,'X-GitHub-Api-Version':'2022-11-28'},cache:'no-store'};if(body!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(body)}const res=await fetch(base+path,options);if(!res.ok)throw Error('GitHub request failed ('+res.status+'). Check repository permissions or refresh and retry.');return res.json()}
function decode(content){return new TextDecoder().decode(Uint8Array.from(atob(content.replace(/\s/g,'')),c=>c.charCodeAt(0)))}
function b64(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('Could not read audio'));reader.onload=()=>resolve(String(reader.result).split(',')[1]);reader.readAsDataURL(file)})}
async function commit(token,modify,message){
 const head=await api(token,'/git/ref/heads/main'),parent=head.object.sha,prior=await api(token,'/git/commits/'+parent);
 const catalog=await api(token,'/contents/songs/catalog.json?ref='+encodeURIComponent(parent));
 const old=validateCatalog(JSON.parse(decode(catalog.content)));
 const {next,entries}=await modify(old);validateCatalog(next);
 const tree=await api(token,'/git/trees','POST',{base_tree:prior.tree.sha,tree:[...entries,{path:'songs/catalog.json',mode:'100644',type:'blob',content:JSON.stringify(next,null,2)+'\n'}]});
 const result=await api(token,'/git/commits','POST',{message,tree:tree.sha,parents:[parent]});
 await api(token,'/git/refs/heads/main','PATCH',{sha:result.sha,force:false});
 items=next;render();status('Committed successfully. Wait for GitHub Pages to redeploy before playing the new songs.');
}
async function execute(work){if(busy)return;let token;try{token=consumeToken();lock(true);status('Publishing to GitHub…');await work(token)}catch(e){status(e.message)}finally{token=null;lock(false)}}
$('song-form').addEventListener('submit',async e=>{e.preventDefault();const en=$('english').value.trim(),ar=$('arabic').value.trim(),file=$('audio').files[0],ext=file?.name.match(audioExt)?.[1]?.toLowerCase();if(!en||!file||!ext||file.size<1||file.size>15*1024*1024){status('Choose a supported audio file under 15 MiB and enter an English title.');return}
 if(!confirm('Publish this audio and its titles in the public Christmas GitHub repository?'))return;
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join(''),path='songs/audio/'+id+'.'+ext;
 await execute(token=>commit(token,async old=>{const blob=await api(token,'/git/blobs','POST',{content:await b64(file),encoding:'base64'});const x={id,en,ar,path};return {next:[...old,x],entries:[{path,mode:'100644',type:'blob',sha:blob.sha}]}},'Add song: '+en));
 $('english').value=en;$('arabic').value=ar;
});
async function editTitle(song){const en=prompt('English title',song.en);if(en===null||!en.trim()||en.length>120)return;const ar=prompt('Arabic title (optional)',song.ar);if(ar===null||ar.length>120)return;await execute(token=>commit(token,async old=>{if(!old.some(x=>x.id===song.id))throw Error('Song no longer exists');return {next:old.map(x=>x.id===song.id?{...x,en:en.trim(),ar:ar.trim()}:x),entries:[]}},'Update song titles'))}
async function removeSong(song){if(!confirm('Remove '+displayTitle(song)+' from the current catalog and branch? Earlier Git history may still contain the audio.'))return;await execute(token=>commit(token,async old=>{const x=old.find(x=>x.id===song.id);if(!x)throw Error('Song no longer exists');return {next:old.filter(x=>x.id!==song.id),entries:[{path:x.path,mode:'100644',type:'blob',sha:null}]}},'Remove song from library'))}
$('refresh').onclick=refresh;refresh();
