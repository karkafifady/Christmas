import {connect,parseInvite} from './firebase-client.mjs?v=3.3.0';
const $=id=>document.getElementById(id);
let api,invite,uid,key,promptId,chosen='',pending=false,entry,unsubscribe,online=false;

function status(en,ar){$('phone-status').textContent=en+' · '+ar}
function unavailable(){entry=null;$('phone-answer').hidden=true;$('phone-join').hidden=false;status('Invitation unavailable. Ask the host for a new link.','الرابط غير متاح. اطلب رابطاً جديداً من المضيف.')}
function render(data){
 entry=data;
 if(!data||data.claim!==uid){unavailable();return}
 $('phone-team').textContent='Team '+data.number+' · '+data.team;
 const p=data.prompt,a=data.answer;
 if(!p||!p.open||a?.id===p.id){$('phone-answer').hidden=true;status(a&&p&&a.id===p.id?'Answer submitted. Wait for the host.':'Waiting for the next clip…',a&&p&&a.id===p.id?'تم إرسال الإجابة. انتظر المضيف.':'بانتظار المقطع التالي…');return}
 if(promptId!==p.id){promptId=p.id;chosen='';$('phone-options').replaceChildren(new Option('Choose one · اختر أغنية',''));for(const [k,v] of Object.entries(p.options||{}))$('phone-options').add(new Option(String(v),k))}
 $('phone-question').textContent='Song '+p.question+' · Clip '+p.clip+' / اختر أغنية';
 $('phone-answer').hidden=false;$('phone-submit').disabled=pending||!online;status(online?'Choose your answer':'Offline. Reconnect before submitting.',online?'اختاروا الإجابة':'غير متصل. أعد الاتصال.');
}
async function join(input){
 const parsed=parseInvite(input);if(!parsed){status('Enter the invitation code or full link','أدخل رمز الدعوة');$('phone-join').hidden=false;return}
 const k=parsed.key;
 $('phone-join').hidden=true;status('Connecting…','جارٍ الاتصال');key=k;unsubscribe?.();unsubscribe=null;promptId=null;entry=null;
 try{
  api??=await connect('player');
  if(api.auth.currentUser&&!api.auth.currentUser.isAnonymous)await api.signOut(api.auth);
  uid=(api.auth.currentUser|| (await api.signInAnonymously(api.auth)).user).uid;
  invite=api.ref(api.db,parsed.base+'/invites/'+key);
  const snap=await api.get(invite),data=snap.val();
  if(!data){unavailable();return}
  if(!data.claim)await api.set(api.child(invite,'claim'),uid);
  else if(data.claim!==uid){unavailable();return}
  unsubscribe?.();unsubscribe=api.onValue(invite,s=>render(s.val()),unavailable);
  api.onValue(api.ref(api.db,'.info/connected'),s=>{online=s.val()===true;if(entry)render(entry)});
 }catch(e){unavailable();console.warn('Join failed',e.code||e.message)}
}
$('phone-join').addEventListener('submit',e=>{e.preventDefault();const input=$('phone-code').value.trim();const parsed=parseInvite(input);if(parsed){location.hash=parsed.code;join(parsed.code)}else status('Invalid invitation code','رمز غير صالح')});
$('phone-options').addEventListener('change',e=>{chosen=e.target.value});
$('phone-answer').addEventListener('submit',async e=>{
 e.preventDefault();if(!chosen||pending||!online||!entry?.prompt?.open||entry.prompt.id!==promptId)return;
 pending=true;$('phone-submit').disabled=true;status('Sending…','جارٍ الإرسال');
 try{await api.set(api.child(invite,'answer'),{id:promptId,option:chosen,at:api.serverTimestamp()});status('Answer submitted. Wait for the host.','تم إرسال الإجابة. انتظر المضيف.');$('phone-answer').hidden=true}
 catch(e){status('Not sent. Wait for the current clip or contact the host.','لم تُرسل الإجابة. انتظر المقطع أو تواصل مع المضيف.')}
 finally{pending=false;$('phone-submit').disabled=!online}
});
const start=(location.hash.slice(1)||new URLSearchParams(location.search).get('team')||'').toLowerCase();if(parseInvite(start))join(start);else{$('phone-join').hidden=false;status('Scan your team QR or enter the invite code','امسح رمز الفريق أو أدخل رمز الدعوة')}
