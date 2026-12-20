import {connect,hostScope} from './firebase-client.mjs?v=3.3.2';
import {startSongAdmin,stopSongAdmin} from './song-admin.mjs?v=3.3.2';
const $=id=>document.getElementById(id);
let api,opened=false;
const allowed=()=>!!hostScope(api?.auth.currentUser?.uid);
function show(){
 const permitted=allowed();
 $('songs-auth-status').textContent=permitted?'Authorized host · مضيف معتمد':'Sign in as a championship or test host. · سجّل دخول المضيف.';
 $('songs-login').hidden=permitted;
 $('songs-private').hidden=!permitted;
 if(permitted&&!opened){opened=true;startSongAdmin(allowed)}
 if(!permitted&&opened){opened=false;stopSongAdmin()}
}
$('songs-login').addEventListener('submit',async e=>{
 e.preventDefault();if(!api)return;
 const email=$('songs-email').value,password=$('songs-password').value;$('songs-password').value='';
 try{await api.signInWithEmailAndPassword(api.auth,email,password);if(!allowed()){await api.signOut(api.auth);throw Error('Not an authorized host')}show()}
 catch(e){$('songs-auth-status').textContent='Sign-in failed: '+(e.code||e.message)}
});
try{api=await connect('host');show();api.onAuthStateChanged(api.auth,show)}
catch(e){$('songs-auth-status').textContent='Host authentication unavailable. Reload to try again. · تعذّر تسجيل الدخول'}
