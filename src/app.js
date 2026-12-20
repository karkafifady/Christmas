"use strict";
const $=id=>document.getElementById(id), esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), bi=(en,ar)=>esc(en)+' · <span lang="ar" dir="rtl">'+esc(ar)+'</span>';
const games=['pong','split','timing','song'], pages=['teams',...games,'finale'], labels=[['Teams','قرعة الفرق'],['Fear Pong','تحدّي الكاسات'],['Perfect Split','النص بالنص'],['Second Matching','تحدّي الثواني'],['Reversed Song','الأغنية بالمقلوب'],['Finale','الختام']];
const names=['Fadi','Charbel','Rodin','Ricardo','Katia','Dany','Rita','Roger'];
const defaultConfig=()=>({counts:[[4,3,1,2],[4,2,1,3],[3,2,1,4],[3,1,1,5]],labels:[['Chocolate','شوكولا'],['Candy','حلوى'],['Mystery gift','هدية مفاجأة'],['Try next time','حظ أوفر']],rounds:1,questions:5,defaultsVersion:2,tie:'ask',muted:false,volume:.65,motion:true});
const fresh=(players=names,count=4,config=defaultConfig())=>({version:3,tournamentId:Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join(''),players:[...players],teams:Array.from({length:count},()=>[]),draw:[],results:{},stats:Object.fromEntries(games.map(g=>[g,[]])),prizes:{},events:[],config:JSON.parse(JSON.stringify(config)),pong:null,split:null,timing:null,song:null,finale:null});
const storageKey='christmas26-v3';const guestOnly=new URLSearchParams(location.search).get('guest')==='1';let activeStorageKey=guestOnly?storageKey+':guest':storageKey;const oldKeys=['christmas26','christmas26-v2'], demo=new URLSearchParams(location.search).has('demo');
let s=fresh(),page='teams',sub='game',busy=false,activeModule=null,toastTimer,confirmCallback=null,saveFailed=false;
function rand(n){if(!Number.isInteger(n)||n<1)throw Error('Invalid random range');const a=new Uint32Array(1),lim=2**32-2**32%n;do{crypto.getRandomValues(a)}while(a[0]>=lim);return a[0]%n}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function team(i){return s.teams[i]?.map(esc).join(' &amp; ')||esc('Team '+(i+1))}
function reduced(){return s.config.motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches}
function save(){try{if(!demo)localStorage.setItem(activeStorageKey,JSON.stringify(s));saveFailed=false}catch(e){saveFailed=true}if($('save-alert'))$('save-alert').innerHTML=saveFailed?bi('Save failed','تعذر الحفظ'):'';window.Cloud?.changed?.();return !saveFailed}
function record(game,action,data={}){s.events.push({game,action,data:JSON.parse(JSON.stringify(data)),time:new Date().toISOString()});save()}
function ranksValid(groups,n){return Array.isArray(groups)&&groups.length>0&&groups.every(g=>Array.isArray(g)&&g.length&&g.every(i=>Number.isInteger(i)&&i>=0&&i<n))&&groups.flat().length===n&&new Set(groups.flat()).size===n}
function rankPoints(rank,n){return 100-60*rank/(n-1)}
function pointsFor(g,i){let at=0,n=s.teams.length;for(const group of s.results[g]||[]){if(group.includes(i))return rankPoints(at+(group.length-1)/2,n);at+=group.length}return 0}
function totals(i){return games.reduce((sum,g)=>sum+pointsFor(g,i),0)}
function Standings(){return s.teams.map((_,i)=>i).sort((a,b)=>totals(b)-totals(a)||a-b)}
function finish(g,groups){if(s.results[g]||!games.includes(g)||!ranksValid(groups,s.teams.length))return;s.results[g]=groups.map(x=>[...x]);s.finale=null;record(g,'ranking',{groups});sound('win');go(g,'rewards');confetti()}
function freeze(ms,fn){busy=true;setTimeout(()=>{busy=false;fn()},reduced()?50:ms)}
let ac;
function sound(type){if(s.config.muted)return;try{ac??=new (window.AudioContext||window.webkitAudioContext)();ac.resume().catch(()=>{});let freq={win:[523,659,784],tick:[820],miss:[180],tap:[480],flip:[620,710]}[type]||[500];freq.forEach((f,i)=>{const a=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime+i*.095;a.type='sine';a.frequency.value=f;gain.gain.setValueAtTime(.055*s.config.volume,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.14);a.connect(gain);gain.connect(ac.destination);a.start(t);a.stop(t+.15)})}catch{}}
function confetti(){if(reduced())return;const layer=document.createElement('div');layer.className='celebration';for(let i=0;i<36;i++){const p=document.createElement('i');p.style.cssText='--x:'+rand(100)+'vw;--delay:'+rand(650)+'ms;--h:'+(['#ffd474','#d13a26','#6abd80'][i%3])+';--r:'+rand(360)+'deg';layer.append(p)}document.body.append(layer);setTimeout(()=>layer.remove(),2400)}
function toast(html){const t=$('toast');clearTimeout(toastTimer);t.innerHTML=html;t.hidden=false;toastTimer=setTimeout(()=>{t.hidden=true},3800)}
function modal(html){$('dialog-body').innerHTML=html;const d=$('dialog');if(!d.open){if(d.showModal)d.showModal();else d.setAttribute('open','')}}
function closeModal(){const d=$('dialog');if(d.close)d.close();else d.removeAttribute('open');confirmCallback=null}
function confirmAction(html,fn){confirmCallback=fn;modal(`<div class="qbox">${html}<div class="q-actions"><button class="red" onclick="confirmYes()">${bi('Confirm','تأكيد')}</button><button class="quiet" onclick="closeModal()">${bi('Cancel','إلغاء')}</button></div></div>`)}
function confirmYes(){const fn=confirmCallback;closeModal();fn?.()}
function fullScreen(){if(document.fullscreenElement)document.exitFullscreen?.();else document.documentElement.requestFullscreen?.().catch(()=>toast(bi('Fullscreen unavailable','ملء الشاشة غير متاح')))}
function toggleSound(){s.config.muted=!s.config.muted;save();updateTools()}
function updateTools(){if(!$('mute'))return;$('mute').innerHTML=`<svg viewBox="0 0 24 24"><path d="M3 9h4l5-4v14l-5-4H3z"/>${s.config.muted?'<path d="m16 9 6 6m0-6-6 6"/>':'<path d="M16 8q5 4 0 8m3-11q8 7 0 14"/>'}</svg>`;document.documentElement.classList.toggle('reduce',reduced())}
const segs=['012345','12','01643','01623','5612','05623','056423','012','0123456','015623'];
function digits(v){let str=String(Math.round(v)).padStart(3,'0');return `<span class="score-board" aria-label="${v.toFixed(2).replace(/\.?0+$/,'')} points" title="${v} points">${str.split('').map(d=>'<svg aria-hidden="true" viewBox="0 0 30 51">'+[[5,1,20,5],[25,7,5,16],[25,28,5,16],[5,45,20,5],[0,28,5,16],[0,7,5,16],[5,23,20,5]].map((r,i)=>`<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="1" fill="${segs[+d].includes(i)?'#ff4a40':'#401212'}"/>`).join('')+'</svg>').join('')}</span>`}
function scorebar(){const f=$('scores');f.classList.toggle('many',s.teams.length>4);f.innerHTML=Standings().map(i=>`<div class="score-box" data-team="${i}"><div class="score-names ${s.teams[i].length>2?'three':''} ${s.teams[i].length?'':'empty'}">${s.teams[i].length?s.teams[i].map(n=>'<span title="'+esc(n)+'">'+esc(n)+'</span>').join(''):bi('Team '+(i+1),'الفريق '+(i+1))}</div>${digits(totals(i))}</div>`).join('')}
function gameLabel(g){return labels[pages.indexOf(g)]||['Game','اللعبة']}
function completed(g){let at=0;return `<div class="state-empty"><h2>${bi(...gameLabel(g))}</h2><h3>${bi('Game complete','انتهت اللعبة')}</h3><div class="rank-cards">${s.results[g].map(group=>{let r=at+1;at+=group.length;return group.map(i=>`<section class="panel"><strong>#${r}</strong>${team(i)}<strong>${Number(pointsFor(g,i).toFixed(2))} pts</strong></section>`).join('')}).join('')}</div><button class="gold" onclick="go(page,'rewards')">${bi('Reward wheels','عجلات الحظ')}</button></div>`}
function go(p,t='game'){if(busy||!pages.includes(p))return;if(s.timing?.phase==='running'){toast(bi('Stop the timer first','أوقف المؤقّت أولاً'));return}page=p;sub=t;render()}
function render(){
  activeModule?.leave?.();activeModule=null;
  $('tabs').innerHTML=pages.map((g,i)=>`<button data-page="${g}" onclick="go('${g}')" class="${page===g?'active ':''}${s.results[g]?'done':''}">${esc(labels[i][0])}<span lang="ar" dir="rtl">${esc(labels[i][1])}</span></button>`).join('');
  const g=games.includes(page);
  $('rail').innerHTML=g||page==='finale'?`<button class="${sub==='game'?'chosen':''}" onclick="go(page,'game')">${page==='finale'?bi('Podium','التتويج'):bi('Game','اللعبة')}</button><button class="${sub!=='game'?'chosen':''}" ${g&&!s.results[page]?'disabled':''} onclick="go(page,'${g?'rewards':'stats'}')">${g?bi('Reward Wheels','عجلات الحظ'):bi('Statistics','الإحصائيات')}</button>${g?'<button class="reset-current" onclick="resetGame(page)">'+bi('Reset game','إعادة اللعبة')+'</button>':''}`:'';
  let html;
  if(page==='song'&&!window.Cloud?.canAccessSongs?.()){html=window.Music.lockedView()}
  else if(g&&s.draw.length!==s.players.length){html=`<div class="state-empty"><h2>${bi('Complete the team draw','أكملوا قرعة الفرق')}</h2><button class="gold" onclick="go('teams')">${bi('Team draw','قرعة الفرق')}</button></div>`}
  else if(g&&sub==='rewards'&&s.results[page])activeModule=window.Rewards;
  else if(g&&s.results[page])html=completed(page);
  else activeModule=({teams:window.Draw,pong:window.Pong,split:window.Precision,timing:window.Precision,song:window.Music,finale:window.Finale})[page];
  $('stage').innerHTML=html??activeModule.view();scorebar();updateTools();activeModule?.mount?.();
}
function validRewards(c){return !!c&&Array.isArray(c.labels)&&c.labels.length>=2&&c.labels.length<=8&&c.labels.every(x=>Array.isArray(x)&&x.length===2&&x.every(y=>typeof y==='string'&&y.trim().length&&y.length<=50))&&Array.isArray(c.counts)&&c.counts.length===4&&c.counts.every(a=>Array.isArray(a)&&a.length===c.labels.length&&a.every(x=>Number.isInteger(x)&&x>=0)&&a.reduce((b,x)=>b+x,0)===10)}
function rewardConfig(g,state=s){return Object.values(state.prizes[g]||{}).find(x=>x.rewardConfig)?.rewardConfig||state.config}
function valid(value){
 try{let v=value,n=v.teams.length,c=v.config;if(v.version!==3||!Array.isArray(v.players)||n<2||n>8||v.players.length<n||v.players.length>n*3||v.players.some(x=>typeof x!=='string'||!x.trim()||x.length>40)||new Set(v.players).size!==v.players.length||!Array.isArray(v.draw)||new Set(v.draw).size!==v.draw.length||!v.draw.every(x=>v.players.includes(x)))return false;
 if(!v.teams.every((t,i)=>Array.isArray(t)&&JSON.stringify(t)===JSON.stringify(v.draw.filter((_,j)=>j%n===i))))return false;
 if(!validRewards(c)||!Number.isInteger(c.rounds)||c.rounds<1||c.rounds>20||!Number.isInteger(c.questions)||c.questions<1||c.questions>100||!Number.isFinite(c.volume)||c.volume<0||c.volume>1)return false;
 if(!v.results||!Object.entries(v.results).every(([g,r])=>games.includes(g)&&ranksValid(r,n)))return false;
 if(!v.prizes||!Object.entries(v.prizes).every(([g,pr])=>games.includes(g)&&v.results[g]&&pr&&Object.entries(pr).every(([i,x])=> Number.isInteger(+i)&&+i>=0&&+i<n&&x&&Number.isInteger(x.prize)&&x.prize>=0&&x.prize<rewardConfig(g,v).labels.length&&(!x.rewardConfig||validRewards(x.rewardConfig))&&Number.isInteger(x.k)&&x.k>=0&&x.k<10)))return false;
 if(!Array.isArray(v.events)||!v.stats||!games.every(g=>Array.isArray(v.stats[g])&&v.stats[g].every(x=>x&&Number.isInteger(x.i)&&v.teams[x.i]?.includes(x.n))))return false;
 for(const [g,m] of Object.entries({pong:window.Pong,split:window.Precision,timing:window.Precision,song:window.Music,finale:window.Finale}))if(v[g]!=null&&m?.valid&&!m.valid(v[g],v))return false;
 return true}catch{return false}
}
function updateRuleDefaults(state){
 const c=state.config;if(c.defaultsVersion===2)return state;
 if(c.rounds===2){if(state.split&&!state.stats.split.length&&!state.results.split&&state.split.plan===2)state.split.plan=1;c.rounds=1}
 if(c.questions===10){if(state.song){state.song.plan??=10;if(state.song.phase==='idle'&&state.song.plan===10)state.song.plan=5}c.questions=5}
 c.defaultsVersion=2;return state;
}
function boot(){let stored=null;try{stored=localStorage.getItem(activeStorageKey)}catch{};if(stored&&!demo){try{let v=JSON.parse(stored);if(valid(v))s=updateRuleDefaults(v);else toast(bi('Invalid save. Import a valid backup.','ملف حفظ غير صالح'))}catch{}}
 if(demo){s=fresh();s.draw=[];s.teams=[['Fadi','Roger'],['Rodin','Rita'],['Charbel','Katia'],['Ricardo','Dany']];for(let r=0;r<2;r++)for(let i=0;i<4;i++)s.draw.push(s.teams[i][r]);let p=new URLSearchParams(location.search);page=pages[+p.get('demo')]||'teams';if(p.has('podium')){s.results={pong:[[0],[1],[2],[3]],split:[[0],[1],[3],[2]],timing:[[0],[2],[1],[3]],song:[[1],[0],[2],[3]]};page='finale'}if(p.has('rewards')){page='pong';s.results.pong=[[0],[1],[2],[3]];sub='rewards'}}
 window.Precision?.afterLoad?.();window.Music?.afterLoad?.();const sparks=$('sparks');sparks.innerHTML=Array.from({length:19},(_,i)=>`<i style="left:${i%2?95-rand(6):rand(6)}%;top:${18+rand(61)}%;--r:${1+rand(3)}px;--o:.${2+rand(7)}"></i>`).join('');render();
}

