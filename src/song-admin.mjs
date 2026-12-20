import {validateCatalog, publishedSongs, displayTitle} from './song-catalog.mjs?v=3.3.2';
const $=id=>document.getElementById(id);
const base='https://api.github.com/repos/karkafifady/Christmas';
const audioExt=/\.(mp3|wav|m4a|aac|ogg|flac|webm)$/i;
let busy=false,items=[],sessionToken='',allowed=()=>false,started=false;
export async function startSongAdmin(check){allowed=check;if(!allowed())return;started=true;sessionStatus();await refresh()}
export function stopSongAdmin(){allowed=()=>false;started=false;items=[];sessionToken='';$('github-token').value='';$('song-list').replaceChildren();sessionStatus()}
function status(message){$('song-status').textContent=message;$('list-status').textContent=message}
function lock(value){busy=value;for(const id of ['upload','refresh','unlock-token','forget-token'])$(id).disabled=value;document.querySelectorAll('.song-row button').forEach(x=>x.disabled=value)}
function render(){const root=$('song-list');root.replaceChildren();if(!items.length){root.textContent='No published songs yet · لا توجد أغانٍ بعد';return}
 for(const x of items){const row=document.createElement('article');row.className='song-row';const info=document.createElement('div'),name=document.createElement('b'),ar=document.createElement('p');name.textContent=x.en;ar.textContent=x.ar;ar.dir='rtl';ar.className='song-title-ar';const identifier=document.createElement('small');identifier.className='song-title-ar';identifier.textContent='ID: '+x.id.slice(-6);info.append(name,ar,identifier);
 const audio=document.createElement('a');audio.href=x.path;audio.textContent='Audio';audio.target='_blank';audio.rel='noopener noreferrer';
 const edit=document.createElement('button');edit.className='quiet';edit.type='button';edit.textContent='Edit title';edit.onclick=()=>editTitle(x);
 const del=document.createElement('button');del.className='red';del.type='button';del.textContent='Remove';del.onclick=()=>removeSong(x);row.append(info,audio,edit,del);root.append(row)}
}
function sessionStatus(){$('token-status').textContent=sessionToken?'Token available in this tab only • رمز متاح في هذه الصفحة':'Enter token once to edit, upload or remove • أدخل الرمز للتعديل'}
function captureToken(){const el=$('github-token'),token=el.value.trim();el.value='';if(token)sessionToken=token;sessionStatus();return sessionToken}
function consumeToken(){const token=captureToken();if(!token)throw Error('Enter your GitHub token above before editing, uploading or removing.');return token}
async function api(token,path,method='GET',body){const options={method,headers:{'Accept':'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'},cache:'no-store'};if(token)options.headers.Authorization='Bearer '+token;if(body!==undefined){options.headers['Content-Type']='application/json';options.body=JSON.stringify(body)}const res=await fetch(base+path,options);if(!res.ok){let reason='';try{reason=String((await res.json()).message||'').slice(0,300)}catch{}if(token)reason=reason.split(token).join('[redacted]');throw Error('GitHub '+method+' '+path.split('?')[0]+' ('+res.status+'): '+(reason||'Check permissions, connection or retry.'))}return res.json()}
async function refresh(){if(busy||!started||!allowed())return;lock(true);status('Reading latest catalog from GitHub…');try{const data=await api(sessionToken,'/contents/songs/catalog.json?ref=main');if(!allowed())return;items=validateCatalog(JSON.parse(decode(data.content)));render();status(items.length+' songs • current GitHub catalog')}catch(e){try{if(!allowed())return;const fallback=await publishedSongs();if(!allowed())return;items=fallback;render();status('Showing deployed copy (may be stale). '+e.message)}catch{status(e.message)}}finally{lock(false)}}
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
 if(!allowed())return;items=next;render();status('Saved to GitHub: '+items.length+' songs. Game audio/catalog update after Pages redeploys. Commit '+result.sha.slice(0,7)+'.');
}
async function execute(work){if(busy||!started||!allowed())return;let token;try{token=consumeToken();lock(true);status('Publishing to GitHub…');await work(token)}catch(e){status(e.message)}finally{token=null;lock(false)}}
$('song-form').addEventListener('submit',async e=>{e.preventDefault();if(!started||!allowed())return;const en=$('english').value.trim(),ar=$('arabic').value.trim(),file=$('audio').files[0],ext=file?.name.match(audioExt)?.[1]?.toLowerCase();if(!en||!file||!ext||file.size<1||file.size>15*1024*1024){status('Choose a supported audio file under 15 MiB and enter an English title.');return}
 if(!confirm('Publish this audio and its titles in the public Christmas GitHub repository?'))return;
 const id=Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join(''),path='songs/audio/'+id+'.'+ext;
 await execute(token=>commit(token,async old=>{const blob=await api(token,'/git/blobs','POST',{content:await b64(file),encoding:'base64'});const x={id,en,ar,path};return {next:[...old,x],entries:[{path,mode:'100644',type:'blob',sha:blob.sha}]}},'Add song: '+en));
 $('english').value=en;$('arabic').value=ar;
});
async function editTitle(song){if(!started||!allowed())return;if(!captureToken()){status('Enter your token above and try Edit title again.');$('github-token').focus();return}const en=prompt('English title',song.en);if(en===null||!en.trim()||en.length>120)return;const ar=prompt('Arabic title (optional)',song.ar);if(ar===null||ar.length>120)return;await execute(token=>commit(token,async old=>{if(!old.some(x=>x.id===song.id))throw Error('Song no longer exists');return {next:old.map(x=>x.id===song.id?{...x,en:en.trim(),ar:ar.trim()}:x),entries:[]}},'Update song titles'))}
async function removeSong(song){if(!started||!allowed())return;if(!captureToken()){status('Enter your token above and try Remove again.');$('github-token').focus();return}if(!confirm('Remove '+displayTitle(song)+' from the current catalog and branch? Earlier Git history may still contain the audio.'))return;await execute(token=>commit(token,async old=>{const x=old.find(x=>x.id===song.id);if(!x)throw Error('Song no longer exists');return {next:old.filter(x=>x.id!==song.id),entries:[{path:x.path,mode:'100644',type:'blob',sha:null}]}},'Remove song from library'))}
$('refresh').onclick=refresh;$('unlock-token').onclick=()=>{if(!started||!allowed())return;if(!captureToken()){status('Enter the token first.');return}refresh()};$('forget-token').onclick=()=>{sessionToken='';$('github-token').value='';sessionStatus();status('Token cleared from this tab.')};sessionStatus();
