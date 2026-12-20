/* Host-only Firebase sync; offline local saves remain authoritative until the host chooses a cloud copy. */
window.Cloud=(()=>{
 let api,client,connected=false,host=false,active=false,remote=null,revision=0,dirty=false,writing=false,epoch=0,timer,unwatch,watchRoom,status='Local only',detail='',initializing=false,rotations={};
 const markerKey='christmas26-cloud-active';
 function marker(value){try{if(value==null)localStorage.removeItem(markerKey);else localStorage.setItem(markerKey,JSON.stringify({revision:value}))}catch{}}
 function readMarker(){try{return JSON.parse(localStorage.getItem(markerKey))}catch{return null}}
 const rootRef=()=>client.ref(client.db,api.BASE);
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const words={ 'Local only':'حفظ محلي','Connecting':'جارٍ الاتصال','Cloud saved':'حفظ سحابي','Cloud ready':'السحابة جاهزة','Saving…':'جارٍ الحفظ','Offline / pending':'غير متصل / حفظ معلّق','Sync paused':'المزامنة متوقفة','Rules or network error':'خطأ في الاتصال أو الصلاحيات'};
 function setStatus(v,d=''){status=v;detail=d;const badge=$('cloud-status');if(badge){badge.innerHTML=bi(v,words[v]||'السحابة');badge.title=d;}refreshPanel()}
 function refreshPanel(){if($('cloud-panel'))$('cloud-panel').innerHTML=panelContent()}
 function panelContent(){
  if(demo)return '<p>'+bi('Cloud is disabled in demo mode.','الحفظ السحابي معطل في وضع التجربة.')+'</p>';
  const badge='<p class="cloud-note">'+bi(status,words[status]||'السحابة')+(detail?' · '+esc(detail):'')+'</p>';
  if(initializing)return badge;
  if(!host)return badge+`<form id="cloud-login" onsubmit="Cloud.login(event)"><label>${bi('Host email','بريد المضيف')}<input id="cloud-email" type="email" autocomplete="username" required></label><label>${bi('Password','كلمة المرور')}<input id="cloud-pass" type="password" autocomplete="current-password" required></label><button class="gold" type="submit">${bi('Sign in','تسجيل الدخول')}</button></form><p>${bi('Local play is always available.','اللعب المحلي متاح دائماً.')}</p>`;
  if(!active)return badge+`<p>${bi('Choose which copy to use. Cloud data is never overwritten automatically after sign-in.','اختر النسخة التي تريد استخدامها. لا تُستبدل البيانات السحابية تلقائياً.')}</p><div class="opt-actions"><button onclick="Cloud.resume()" ${remote?.snapshot?'':'disabled'}>${bi('Restore cloud save','استعادة الحفظ السحابي')}</button><button class="gold" onclick="Cloud.useLocal()">${bi(remote?.snapshot?'Upload this device (replace cloud)':'Start cloud save','حفظ هذا الجهاز في السحابة')}</button><button class="quiet" onclick="Cloud.reload()">${bi('Refresh','تحديث')}</button><button class="quiet" onclick="Cloud.logout()">${bi('Sign out','تسجيل الخروج')}</button></div>`;
  const links=Object.entries(remote?.links||{});
  return badge+`<p><b>${bi('HOST / TV','المضيف / التلفزيون')}</b> · <a href="player.html" target="_blank" rel="noopener">${bi('Open team phone page','صفحة هاتف الفريق')}</a></p><p>${bi('Scores and settings sync automatically from this host. Share one private QR/link with each team.','تتم مزامنة النقاط والإعدادات تلقائياً. شارك رمزاً خاصاً مع كل فريق.')}</p>
  ${links.length?'<div class="cloud-links">'+links.map(([i,key])=>{const url=new URL('player.html',location.href);url.hash=key;return '<article class="panel"><h3>'+team(Number(i))+'</h3><div class="cloud-qr">'+(window.ChristmasQR?.(url.href)||'')+'</div><p>'+bi(remote.invites?.[key]?.claim?'Phone joined':'Waiting for phone',remote.invites?.[key]?.claim?'الهاتف متصل':'بانتظار الهاتف')+'</p><p class="cloud-code">'+esc(key)+'</p><input readonly aria-label="Team link" value="'+esc(url.href)+'" onclick="this.select()"><button class="quiet" onclick="Cloud.copy('+i+')">'+bi('Copy link','نسخ الرابط')+'</button><button class="quiet" onclick="Cloud.replace('+i+')">'+bi('Replace phone','تبديل الهاتف')+'</button></article>'}).join('')+'</div>':'<p>'+bi('Finish the team draw to create phone invitations.','أكمل القرعة لإنشاء روابط الهواتف.')+'</p>'}
  <div class="opt-actions"><button onclick="Cloud.reload()">${bi('Refresh status','تحديث الحالة')}</button><button class="quiet" onclick="Cloud.logout()">${bi('Sign out','تسجيل الخروج')}</button></div>`;
 }
 async function init(){
  if(demo||initializing)return;
  if(client){await reload();return}
  initializing=true;setStatus('Connecting');
  try{api??=await import('./firebase-client.mjs?v=3.2.0');client=await api.connect('host');host=client.auth.currentUser?.uid===api.HOST_UID;
   unwatch=client.onValue(client.ref(client.db,'.info/connected'),snap=>{connected=snap.val()===true;if(active){setStatus(connected?(dirty||writing?'Saving…':'Cloud saved'):'Offline / pending');if(connected)flush()}});
   if(host)await reload();else setStatus('Local only');
  }catch(e){setStatus('Rules or network error',String(e.code||e.message))}finally{initializing=false;refreshPanel()}
 }
 function open(){if(busy||s.timing?.phase==='running')return;modal('<div class="options"><h2>'+bi('Cloud & phones','السحابة والهواتف')+'</h2><div id="cloud-panel">'+panelContent()+'</div><div class="opt-actions"><button class="quiet" onclick="settings(\'files\')">'+bi('Back to saves','عودة إلى الحفظ')+'</button></div></div>');if(!client)init();else if(host)reload()}
 async function login(e){e?.preventDefault();if(!client){await init();return}const email=$('cloud-email')?.value,password=$('cloud-pass')?.value;if(!email||!password)return;setStatus('Connecting');try{const result=await client.signInWithEmailAndPassword(client.auth,email,password);if(result.user.uid!==api.HOST_UID){await client.signOut(client.auth);throw Error('Not the configured host')}host=true;await reload()}catch(e){host=false;setStatus('Rules or network error',String(e.code||e.message))}}
 async function reload(){if(!host||!client)return;try{const snap=await client.get(rootRef());remote=snap.val();if(!active)setStatus('Cloud ready');else refreshPanel()}catch(e){setStatus('Rules or network error',String(e.code||e.message))}}
 function listenRoom(){watchRoom?.();watchRoom=client.onValue(rootRef(),snap=>{
  const data=snap.val();if(!active)return;
  if(!writing&&(data?.revision||0)!==revision){active=false;marker(null);remote=data;setStatus('Sync paused','Cloud changed on another host. Choose which copy to keep.');return}
  if(!writing){remote=data;refreshPanel();phoneStatus()}
 },e=>{if(active)setStatus('Rules or network error',String(e.code||e.message))})}
 function phoneStatus(){const el=$('mu-phone-count');if(el){const invites=Object.values(remote?.invites||{});el.textContent=invites.filter(x=>x.claim).length+'/'+invites.length+' phones joined · هواتف متصلة'}}
 function activate(base){revision=base||0;epoch++;active=true;dirty=true;marker(revision);setStatus(connected?'Saving…':'Offline / pending');listenRoom();flush();if(page==='teams'&&!busy)render()}
 function resume(){if(!remote?.snapshot||!host||busy||s.timing?.phase==='running')return;let candidate;try{candidate=JSON.parse(remote.snapshot);if(!valid(candidate))throw Error('Invalid cloud save')}catch(e){setStatus('Sync paused',e.message);return}
  confirmAction('<h3>'+bi('Restore cloud tournament?','استعادة البطولة السحابية؟')+'</h3><p>'+bi('This replaces the current local progress.','سيتم استبدال التقدم المحلي.')+'</p>',()=>{active=false;activeModule?.leave?.();window.Music?.afterReset?.('all');s=candidate;window.Precision?.afterLoad?.();save();page='teams';sub='game';render();activate(remote.revision)})}
 function useLocal(){if(!host||active||busy||s.timing?.phase==='running')return;const base=remote?.revision||0;const start=()=>activate(base);if(remote?.snapshot)confirmAction('<h3>'+bi('Replace cloud tournament?','استبدال البطولة السحابية؟')+'</h3><p>'+bi('The current device will become the source of truth.','سيصبح هذا الجهاز مصدر البيانات.')+'</p>',start);else start()}
 function changed(){if(demo||!active)return;dirty=true;setStatus(connected?'Saving…':'Offline / pending');clearTimeout(timer);timer=setTimeout(flush,150)}
 async function flush(){
  if(!active||!connected||writing||!dirty)return;
  dirty=false;writing=true;const generation=epoch,expected=revision,state=JSON.parse(JSON.stringify(s)),tokens=state.teams.map(()=>token()),replace={...rotations};rotations={};
  try{const result=await client.runTransaction(rootRef(),current=>{
    if((current?.revision||0)!==expected)return;
    const prev=current||{};
    for(const [i,key] of Object.entries(replace)){const old=prev.links?.[i];if(old&&prev.invites)delete prev.invites[old];(prev.links??={})[i]=key}
    return CloudModel.project(prev,state,tokens);
   },{applyLocally:false});
   if(generation!==epoch)return;
   if(!result.committed){active=false;marker(null);remote=result.snapshot.val();setStatus('Sync paused','Cloud changed on another host. Choose which copy to keep.');return}
   remote=result.snapshot.val();revision=remote.revision;marker(revision);setStatus(dirty?'Saving…':'Cloud saved');phoneStatus();
  }catch(e){if(generation===epoch){active=false;marker(null);setStatus('Sync paused',String(e.code||e.message))}}finally{writing=false;if(active&&dirty)flush()}
 }
 async function collect(){
  if(!active||!connected||!client){toast(bi('Connect the host to cloud first','اتصل بالسحابة أولاً'));return}
  const m=s.song,id=CloudModel.clipId(m);
  try{const snap=await client.get(rootRef());if(!active||page!=='song'||s.song!==m||CloudModel.clipId(s.song)!==id)return;
   const data=snap.val();if(data?.revision!==revision&& !writing){active=false;marker(null);setStatus('Sync paused','Cloud changed on another host');return}
   const answers=CloudModel.collect(data,s);
   for(const a of answers)window.Music?.acceptRemote?.(a.i,a.index,a.ms,id);
   toast(bi(answers.length?answers.length+' phone response(s) loaded':'No new responses',answers.length?'تم تحميل '+answers.length+' إجابة':'لا إجابات جديدة'));
  }catch(e){toast(bi('Cannot load phone responses','تعذر تحميل إجابات الهواتف'))}
 }
 async function copy(i){const key=remote?.links?.[i];if(!key)return;const url=new URL('player.html',location.href);url.hash=key;try{await navigator.clipboard.writeText(url.href);toast(bi('Link copied','تم نسخ الرابط'))}catch{toast(bi('Select and copy the link','حدد الرابط وانسخه'))}}
 function replace(i){if(!active||!connected||!remote?.links?.[i]||writing)return;confirmAction('<h3>'+bi('Replace team phone link?','تبديل رابط هاتف الفريق؟')+'</h3><p>'+bi('Old link and uncollected answer will be revoked.','سيُلغى الرابط القديم والإجابة غير المحمّلة.')+'</p>',()=>{rotations[i]=token();changed();open()})}
 async function logout(){if(writing||dirty&&active){toast(bi('Wait for cloud save before signing out','انتظر انتهاء الحفظ السحابي'));return}active=false;marker(null);watchRoom?.();watchRoom=null;epoch++;try{await client.signOut(client.auth)}catch{}host=false;remote=null;setStatus('Local only')}
 async function boot(){
  if(demo)return;const saved=readMarker();if(!saved)return;
  await init();
  if(!host||!client)return;
  if((remote?.revision||0)===saved.revision){
   // A previous active host may have unsynced local actions; only resume on the same cloud revision.
   try{const local=JSON.parse(localStorage.getItem(storageKey));if(valid(local)){activate(saved.revision);return}}catch{}
  }
  marker(null);setStatus('Sync paused','Open Cloud & phones to choose a save');
 }
 function resetSaved(){if(!active)return false;clearTimeout(timer);dirty=true;setStatus(connected?'Saving…':'Offline / pending','Reset queued; local progress cleared.');flush();return true}
 return {boot,open,login,reload,resume,useLocal,changed,collect,copy,replace,logout,resetSaved,phoneStatus,isActive:()=>active,presetAllowed:()=>active&&host&&client?.auth.currentUser?.uid===api?.HOST_UID};
})();
