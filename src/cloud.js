/* Host-only Firebase sync; offline local saves remain authoritative until the host chooses a cloud copy. */
window.Cloud=(()=>{
 let api,client,connected=false,host=false,active=false,remote=null,revision=0,dirty=false,writing=false,epoch=0,timer,unwatch,watchRoom,status='Local only',detail='',initializing=false,signingIn=false,rotations={},lastSaved='',scope=null,lastSongAccess=false;
 const legacyMarkerKey='christmas26-cloud-active';
 const markerKey=()=>legacyMarkerKey+(scope?':'+scope.kind:'');
 function marker(value){try{if(value==null)localStorage.removeItem(markerKey());else localStorage.setItem(markerKey(),JSON.stringify({revision:value}))}catch{}}
 function readMarker(){try{return JSON.parse(localStorage.getItem(markerKey()))}catch{return null}}
 const rootRef=()=>client.ref(client.db,scope.base);
 const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
 const words={ 'Local only':'حفظ محلي','Connecting':'جارٍ الاتصال','Cloud saved':'حفظ سحابي','Choose save':'اختر الحفظ','Cloud ready':'السحابة جاهزة','Saving…':'جارٍ الحفظ','Offline / pending':'غير متصل / حفظ معلّق','Sync paused':'المزامنة متوقفة','Rules or network error':'خطأ في الاتصال أو الصلاحيات'};
 function canAccessSongs(){return !demo&&!guestOnly&&active&&host&&!!scope&&api?.hostScope(client?.auth.currentUser?.uid)?.kind===scope.kind}
 function setStatus(v,d=''){status=v;detail=d;const badge=$('cloud-status');if(badge){badge.innerHTML=(scope?.kind==='test'?'TEST · ':'')+bi(v,words[v]||'السحابة');badge.title=d;}refreshPanel();phoneStatus();const allowed=canAccessSongs();if(allowed!==lastSongAccess){lastSongAccess=allowed;if(!allowed)window.Music?.afterReset?.('all');if(page==='song'&&!busy)render()}}
 function refreshPanel(){if($('cloud-panel'))$('cloud-panel').innerHTML=panelContent()}
 function localProgress(){return s.draw.length>0||s.events.some(e=>e.action!=='reset-all')||Object.keys(s.results).length>0}
 function candidateFrom(data){if(!data?.snapshot)return null;const candidate=JSON.parse(data.snapshot);if(!valid(candidate))throw Error('Cloud snapshot is invalid or incompatible');return updateRuleDefaults(candidate)}
 function adopt(candidate,base){active=false;activeModule?.leave?.();window.Music?.afterReset?.('all');s=updateRuleDefaults(candidate);window.Precision?.afterLoad?.();save();page='teams';sub='game';activate(base);render()}
 function switchScope(next){
  // Never reuse another user's local state or pending revision.
  if(scope?.kind===next?.kind && activeStorageKey===(next?storageKey+':'+next.kind:storageKey))return;
  active=false;watchRoom?.();watchRoom=null;clearTimeout(timer);epoch++;dirty=false;rotations={};remote=null;revision=0;lastSaved='';
  activeModule?.leave?.();window.Music?.afterReset?.('all');window.Finale?.afterReset?.('all');
  scope=next;activeStorageKey=next?storageKey+':'+next.kind:storageKey;
  let candidate=null;
  try{
   let raw=localStorage.getItem(activeStorageKey);
   if(!raw&&next?.kind==='championship'){
    const legacy=localStorage.getItem(legacyMarkerKey);
    if(legacy){raw=localStorage.getItem(storageKey);if(raw){const old=JSON.parse(raw);if(valid(old)){localStorage.setItem(activeStorageKey,raw);localStorage.setItem(markerKey(),legacy)}}}
   }
   if(raw){const loaded=JSON.parse(raw);if(valid(loaded))candidate=loaded}
  }catch{}
  s=candidate?updateRuleDefaults(candidate):fresh();window.Precision?.afterLoad?.();page='teams';sub='game';save();render();
 }
 function modeLabel(){return scope?.kind==='test'?bi('TEST • random draw','تجربة • قرعة عشوائية'):scope?bi('CHAMPIONSHIP','البطولة'):bi('LOCAL','محلي')}
 function inviteURL(key){const url=new URL('player.html',location.href);url.hash=api.inviteCode(scope.kind,key);return url}
 function selectAfterRead(){
  if(!host||active)return;
  if(!remote?.snapshot){activate(remote?.revision||0);return}
  let candidate;try{candidate=candidateFrom(remote)}catch(e){setStatus('Sync paused',e.message);return}
  const saved=readMarker();
  if((saved?.revision===remote.revision&&localStorage.getItem(activeStorageKey))||JSON.stringify(candidate)===JSON.stringify(s)){activate(remote.revision);return}
  if(!localProgress()){adopt(candidate,remote.revision);return}
  setStatus('Choose save','A cloud tournament already exists. Restore it or explicitly upload this device.');
 }
 function needsChoice(){return host&&!active}
 function blocked(){return initializing||signingIn||needsChoice()}
 function refreshTeams(){if(page==='teams'&&!busy)render()}
 function panelContent(){
  if(guestOnly)return '<p>'+bi('Guest-only mode. No host session or song library is loaded.','وضع الضيف فقط، لا يتم تحميل مكتبة الأغاني.')+'</p><p><a href="./">'+bi('Open host page','صفحة المضيف')+'</a></p>';
  if(demo)return '<p>' +bi('Cloud is disabled in demo mode.','الحفظ السحابي معطل في وضع التجربة.')+'</p>';
  const badge='<p class="cloud-note">'+modeLabel()+' · '+bi(status,words[status]||'السحابة')+(detail?' · '+esc(detail):'')+'</p>';
  if(initializing||signingIn)return badge;
  if(!host)return badge+`<form id="cloud-login" onsubmit="Cloud.login(event)"><label>${bi('Host email','بريد المضيف')}<input id="cloud-email" type="email" autocomplete="username" required></label><label>${bi('Password','كلمة المرور')}<input id="cloud-pass" type="password" autocomplete="current-password" required></label><button class="gold" type="submit">${bi('Sign in','تسجيل الدخول')}</button></form><p>${bi('Local play is always available.','اللعب المحلي متاح دائماً.')}</p>`;
  if(!active)return badge+`<p>${bi('Choose the tournament before drawing or playing. Existing cloud data will not be overwritten without confirmation.','اختر النسخة التي تريد استخدامها. لا تُستبدل البيانات السحابية تلقائياً.')}</p><div class="opt-actions"><button onclick="Cloud.resume()" ${remote?.snapshot?'':'disabled'}>${bi('Restore cloud save','استعادة الحفظ السحابي')}</button><button class="gold" onclick="Cloud.useLocal()">${bi(remote?.snapshot?'Upload this device (replace cloud)':'Start cloud save','حفظ هذا الجهاز في السحابة')}</button><button class="quiet" onclick="Cloud.reload()">${bi('Refresh','تحديث')}</button><button class="quiet" onclick="Cloud.logout()">${bi('Sign out','تسجيل الخروج')}</button></div>`;
  const links=Object.entries(remote?.links||{});
  const savedState=(()=>{try{return JSON.parse(remote?.snapshot||'null')}catch{return null}})();
  const diagnostic='<p class="cloud-note">'+bi('Confirmed cloud revision','نسخة الحفظ السحابي')+': '+esc(remote?.revision||0)+' · '+bi('Saved picks','الأسماء المحفوظة')+': '+(savedState?.draw?.length||0)+'/'+s.players.length+(lastSaved?' · '+esc(lastSaved):'')+'</p>';
  return badge+diagnostic+`<p><b>${bi('HOST / TV','المضيف / التلفزيون')}</b> · <a href="player.html" target="_blank" rel="noopener">${bi('Open team phone page','صفحة هاتف الفريق')}</a></p><p>${bi('Scores and settings sync automatically from this host. Share one private QR/link with each team.','تتم مزامنة النقاط والإعدادات تلقائياً. شارك رمزاً خاصاً مع كل فريق.')}</p>
  ${links.length?'<div class="cloud-links">'+links.map(([i,key])=>{const url=inviteURL(key);return '<article class="panel"><h3>'+team(Number(i))+'</h3><div class="cloud-qr">'+(window.ChristmasQR?.(url.href)||'')+'</div><p>'+bi(remote.invites?.[key]?.claim?'Phone joined':'Waiting for phone',remote.invites?.[key]?.claim?'الهاتف متصل':'بانتظار الهاتف')+'</p><p class="cloud-code">'+esc(api.inviteCode(scope.kind,key))+'</p><input readonly aria-label="Team link" value="'+esc(url.href)+'" onclick="this.select()"><button class="quiet" onclick="Cloud.copy('+i+')">'+bi('Copy link','نسخ الرابط')+'</button><button class="quiet" onclick="Cloud.replace('+i+')">'+bi('Replace phone','تبديل الهاتف')+'</button></article>'}).join('')+'</div>':'<p>'+bi('Finish the team draw and wait for Cloud saved. QR codes appear here automatically.','أكمل القرعة لإنشاء روابط الهواتف.')+'</p>'}
  <div class="opt-actions"><button onclick="Cloud.reload()">${bi('Refresh status','تحديث الحالة')}</button><button class="quiet" onclick="Cloud.resume()" ${writing||dirty?'disabled':''}>${bi('Restore saved cloud copy','استعادة الحفظ السحابي')}</button><button class="quiet" onclick="Cloud.logout()">${bi('Sign out','تسجيل الخروج')}</button></div>`;
 }
 async function init(){
  if(demo||guestOnly||initializing)return;
  if(client){if(await reload())selectAfterRead();return}
  initializing=true;setStatus('Connecting');
  try{api??=await import('./firebase-client.mjs?v=3.3.2');client=await api.connect('host');const next=api.hostScope(client.auth.currentUser?.uid);host=!!next;if(next)switchScope(next);
   unwatch=client.onValue(client.ref(client.db,'.info/connected'),snap=>{connected=snap.val()===true;if(active){setStatus(connected?(dirty||writing||!revision?'Saving…':'Cloud saved'):'Offline / pending');if(connected)flush()}});
   if(host){if(await reload())selectAfterRead()}else setStatus('Local only');
  }catch(e){setStatus('Rules or network error',String(e.code||e.message))}finally{initializing=false;refreshPanel();refreshTeams()}
 }
 function open(){if(busy||s.timing?.phase==='running')return;modal('<div class="options"><h2>'+bi('Cloud & phones','السحابة والهواتف')+'</h2><div id="cloud-panel">'+panelContent()+'</div><div class="opt-actions"><button class="quiet" onclick="settings(\'files\')">'+bi('Back to saves','عودة إلى الحفظ')+'</button></div></div>');if(!client)init();else if(host&&!active)reload()}
 async function login(e){e?.preventDefault();if(guestOnly)return;if(!client){await init();return}const email=$('cloud-email')?.value,password=$('cloud-pass')?.value;if(!email||!password)return;signingIn=true;setStatus('Connecting');try{const result=await client.signInWithEmailAndPassword(client.auth,email,password);const next=api.hostScope(result.user.uid);if(!next){await client.signOut(client.auth);throw Error('Not an authorized host')}host=true;switchScope(next);if(await reload())selectAfterRead()}catch(e){host=false;setStatus('Rules or network error',String(e.code||e.message))}finally{signingIn=false;refreshPanel();refreshTeams()}}
 async function reload(){if(!host||!client)return false;try{const snap=await client.get(rootRef());remote=snap.val();if(!active)setStatus('Cloud ready');else{refreshPanel();phoneStatus()}return true}catch(e){setStatus('Rules or network error',String(e.code||e.message));return false}}
 function listenRoom(){watchRoom?.();watchRoom=client.onValue(rootRef(),snap=>{
  const data=snap.val();if(!active)return;
  if(!writing&&(data?.revision||0)!==revision){if(!data && revision>0)return;active=false;marker(null);remote=data;setStatus('Sync paused','Cloud changed on another host. Choose which copy to keep.');refreshTeams();return}
  if(!writing){remote=data;refreshPanel();phoneStatus()}
 },e=>{if(active)setStatus('Rules or network error',String(e.code||e.message))})}
 function phoneStatus(){const invites=Object.values(remote?.invites||{});const count=active?invites.length:0;const joined=active?invites.filter(x=>x.claim).length:0;const el=$('mu-phone-count');if(el)el.textContent=count?joined+'/'+count+' phones joined · هواتف متصلة':'No invitations yet · لا توجد دعوات';const btn=$('phone-invites');if(btn){btn.textContent=count?'📱 '+joined+'/'+count+' Phones / QR':'📱 Team QR codes';btn.title=count?'Open private team invitations':'Sign in and finish the draw to generate QR codes'}const draw=$('draw-cloud-info');if(draw){draw.innerHTML=active?modeLabel()+' · '+bi(status,words[status]||'السحابة')+(remote?.revision?' · #'+remote.revision:''):needsChoice()?bi('Choose cloud save first','اختر الحفظ أولاً'):bi(status,words[status]||'السحابة')}}
 function activate(base){revision=base||0;epoch++;active=true;dirty=true;marker(revision);setStatus(connected?'Saving…':'Offline / pending');listenRoom();flush();if(page==='teams'&&!busy)render()}
 async function resume(){if(!host||busy||writing||dirty&&active||s.timing?.phase==='running')return;if(!await reload()||!remote?.snapshot)return;let candidate;try{candidate=candidateFrom(remote)}catch(e){setStatus('Sync paused',e.message);return}
 const base=remote.revision;const restore=()=>{adopt(candidate,base);open()};if(!localProgress()||JSON.stringify(candidate)===JSON.stringify(s))restore();else confirmAction('<h3>'+bi('Restore cloud tournament?','استعادة البطولة السحابية؟')+'</h3><p>'+bi('This replaces the current local progress.','سيتم استبدال التقدم المحلي.')+'</p>',restore)}
 function useLocal(){if(!host||active||busy||s.timing?.phase==='running')return;const base=remote?.revision||0;const start=()=>activate(base);if(remote?.snapshot)confirmAction('<h3>'+bi('Replace cloud tournament?','استبدال البطولة السحابية؟')+'</h3><p>'+bi('The current device will become the source of truth.','سيصبح هذا الجهاز مصدر البيانات.')+'</p>',start);else start()}
 function changed(){if(demo||!active)return;dirty=true;setStatus(connected?'Saving…':'Offline / pending');clearTimeout(timer);timer=setTimeout(flush,150)}
 async function flush(){
  if(!active||!connected||writing||!dirty)return;
  dirty=false;writing=true;const generation=epoch,expected=revision,state=JSON.parse(JSON.stringify(s)),tokens=state.teams.map(()=>token()),replace={...rotations};rotations={};
  try{const result=await client.runTransaction(rootRef(),current=>{
    if(current===null&&expected>0)return null; // No cached value: server hash comparison forces retry
    if((current?.revision||0)!==expected)return;
    const prev=current||{};
    for(const [i,key] of Object.entries(replace)){const old=prev.links?.[i];if(old&&prev.invites)delete prev.invites[old];(prev.links??={})[i]=key}
    return CloudModel.project(prev,state,tokens);
   },{applyLocally:false});
   if(generation!==epoch)return;
   if(!result.committed||result.snapshot.val()?.revision!==expected+1){active=false;marker(null);remote=result.snapshot.val();setStatus('Sync paused','Cloud changed on another host. Choose which copy to keep.');return}
   remote=result.snapshot.val();revision=remote.revision;lastSaved=new Date().toLocaleTimeString();marker(revision);setStatus(dirty?'Saving…':'Cloud saved');phoneStatus();
  }catch(e){if(generation===epoch){active=false;marker(null);setStatus('Sync paused',String(e.code||e.message));refreshTeams()}}finally{writing=false;if(active&&dirty)flush()}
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
 async function copy(i){const key=remote?.links?.[i];if(!key)return;const url=inviteURL(key);try{await navigator.clipboard.writeText(url.href);toast(bi('Link copied','تم نسخ الرابط'))}catch{toast(bi('Select and copy the link','حدد الرابط وانسخه'))}}
 function replace(i){if(!active||!connected||!remote?.links?.[i]||writing)return;confirmAction('<h3>'+bi('Replace team phone link?','تبديل رابط هاتف الفريق؟')+'</h3><p>'+bi('Old link and uncollected answer will be revoked.','سيُلغى الرابط القديم والإجابة غير المحمّلة.')+'</p>',()=>{rotations[i]=token();changed();open()})}
 async function logout(){if(writing||dirty&&active){toast(bi('Wait for cloud save before signing out','انتظر انتهاء الحفظ السحابي'));return}try{await client.signOut(client.auth)}catch(e){setStatus('Rules or network error',String(e.code||e.message));return}host=false;switchScope(null);setStatus('Local only');refreshTeams()}
 async function boot(){if(guestOnly){setStatus('Local only','Guest-only mode');return}if(!demo)await init()}
 function drawBlocked(){if(!blocked())return false;toast(bi('Connect or choose your cloud save before drawing','اتصل بالسحابة أو اختر الحفظ قبل القرعة'));open();return true}
 function resetSaved(){if(!active)return false;clearTimeout(timer);dirty=true;setStatus(connected?'Saving…':'Offline / pending','Reset queued; local progress cleared.');flush();return true}
 return {boot,open,canAccessSongs,drawBlocked,needsChoice,login,reload,resume,useLocal,changed,collect,copy,replace,logout,resetSaved,phoneStatus,isActive:()=>active,isTest:()=>scope?.kind==='test',presetAllowed:()=>active&&host&&scope?.preset===true&&client?.auth.currentUser?.uid===api?.HOST_UID};
})();
