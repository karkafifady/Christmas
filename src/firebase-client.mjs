// Public Firebase web configuration. Authorization is enforced by database.rules.json.
const config={
 apiKey:"AIzaSyBSsTl7X_spcRamEBPcjcV08pUmKjLDwBE",
 authDomain:"christmas2026-764e9.firebaseapp.com",
 databaseURL:"https://christmas2026-764e9-default-rtdb.europe-west1.firebasedatabase.app/",
 projectId:"christmas2026-764e9",
 storageBucket:"christmas2026-764e9.firebasestorage.app",
 messagingSenderId:"921178027223",
 appId:"1:921178027223:web:b51f7a06b076e758942c92"
};
export {HOST_UID,TEST_UID,BASE,TEST_BASE,hostScope,inviteCode,parseInvite} from "./account-config.mjs?v=3.3.2";
let promise;
export function connect(role){
 return promise??=Promise.all([
  import('https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js'),
  import('https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js'),
  import('https://www.gstatic.com/firebasejs/11.10.0/firebase-database.js')
 ]).then(async ([a,b,d])=>{
  const app=a.initializeApp(config,'christmas-'+role);
  const auth=b.getAuth(app);
  await auth.authStateReady();
  if(role==='host'){try{await b.setPersistence(auth,b.browserSessionPersistence)}catch{await b.setPersistence(auth,b.inMemoryPersistence)}}
  return {auth,db:d.getDatabase(app),...d,...b};
 }).catch(e=>{promise=null;throw e});
}
