const copySettings=x=>JSON.parse(JSON.stringify(x));
function rosterEditor(players,count){
 return `<div class="roster-head"><h3>${bi('Players','اللاعبون')} (${players.length})</h3><label>${bi('Teams','عدد الفرق')} <input id="opt-count" type="number" min="2" max="8" value="${esc(count)}"></label></div>
 <div class="roster-list">${players.map((name,i)=>`<div class="roster-row"><input id="player${i}" aria-label="Player ${i+1}" maxlength="22" value="${esc(name)}" placeholder="Player name / الاسم"><button class="quiet" aria-label="Remove player ${i+1}" onclick="editRoster(${i})">×</button></div>`).join('')}</div>
 <div class="opt-actions"><button class="quiet" onclick="editRoster(-1)" ${players.length>=24?'disabled':''}>+ ${bi('Add player','إضافة لاعب')}</button><button class="gold" onclick="saveRoster()">${bi('Save roster','حفظ اللاعبين')}</button></div>
 <p>${bi('Fadi, Charbel, Rodin and Ricardo are drawn first when present.','تتم قرعة الأسماء الأربعة أولاً عند وجودها.')}</p>
 ${s.draw.length?'<p>'+bi('Changing players or team count restarts the tournament after confirmation.','تعديل اللاعبين أو الفرق يعيد البطولة بعد التأكيد.')+'</p>':''}`;
}
function readRoster(){return {players:Array.from(document.querySelectorAll('.roster-row input'),x=>x.value.trim()),count:$('opt-count').value}}
function editRoster(i){const {players,count}=readRoster();if(i===-1&&players.length<24)players.push('');else if(i>=0)players.splice(i,1);$('opt-editor').innerHTML=rosterEditor(players,count);if(i===-1)$('player'+(players.length-1))?.focus()}
function rewardEditor(c){
 const n=c.labels.length;
 return `<p>${bi('Edit rewards and their chances. The final row is the no-reward outcome.','عدّل الجوائز ونسبها. الصف الأخير هو عدم الفوز.')}</p>
 <div class="reward-edit-scroll"><table class="reward-edit"><thead><tr><th>English</th><th>العربية</th>${c.counts.map((_,i)=>'<th>#'+(i+1)+'</th>').join('')}<th></th></tr></thead><tbody>
 ${c.labels.map((pair,j)=>`<tr><td><input maxlength="50" id="en${j}" aria-label="Reward ${j+1} English" value="${esc(pair[0])}"></td><td><input maxlength="50" id="ar${j}" aria-label="Reward ${j+1} Arabic" dir="rtl" value="${esc(pair[1])}"></td>${c.counts.map((row,i)=>`<td><input type="number" min="0" max="10" step="1" value="${esc(row[j])}" id="r${i}c${j}" aria-label="Place ${i+1}, segments for reward ${j+1}" oninput="rewardTotals()"></td>`).join('')}<td>${j===n-1?'×':`<button class="quiet" aria-label="Remove reward ${j+1}" onclick="editReward(${j})" ${n<=2?'disabled':''}>×</button>`}</td></tr>`).join('')}
 <tr class="reward-totals"><th colspan="2">${bi('Total segments','مجموع الأجزاء')}</th>${c.counts.map((row,i)=>`<td id="rewardtotal${i}" class="${row.reduce((a,b)=>a+Number(b),0)===10?'ok':'bad'}">${row.reduce((a,b)=>a+Number(b),0)}/10</td>`).join('')}<td></td></tr></tbody></table></div>
 <div class="opt-actions"><button class="quiet" onclick="editReward(-1)" ${n>=8?'disabled':''}>+ ${bi('Add reward','إضافة جائزة')}</button><button class="gold" onclick="saveRewards()">${bi('Save wheels','حفظ العجلات')}</button></div>
 <p>${bi('Each place must total 10 segments (10% each). Removing a reward transfers its slots to no reward. Wheels already spun keep their original settings.','كل مركز يجب أن يساوي 10 أجزاء. حذف جائزة ينقل حصتها إلى عدم الفوز. العجلات التي بدأت تبقي إعداداتها.')}</p>`;
}
function readRewards(){const n=document.querySelectorAll('.reward-edit tbody tr:not(.reward-totals)').length;return {labels:Array.from({length:n},(_,i)=>[$('en'+i).value.trim(),$('ar'+i).value.trim()]),counts:Array.from({length:4},(_,i)=>Array.from({length:n},(_,j)=>$('r'+i+'c'+j).value===''?NaN:Number($('r'+i+'c'+j).value)))}}
function rewardTotals(){const c=readRewards();c.counts.forEach((row,i)=>{const total=row.reduce((a,b)=>a+b,0),el=$('rewardtotal'+i);el.textContent=(Number.isFinite(total)?total:'?')+'/10';el.className=total===10?'ok':'bad'})}
function editReward(i){const c=readRewards(),n=c.labels.length;if(i===-1&&n<8){c.labels.splice(n-1,0,['','']);c.counts.forEach(row=>row.splice(n-1,0,0))}else if(i>=0&&i<n-1&&n>2){c.labels.splice(i,1);c.counts.forEach(row=>{const [v]=row.splice(i,1);row[row.length-1]+=Number.isFinite(v)?v:0})}else return;$('opt-editor').innerHTML=rewardEditor(c);if(i===-1)$('en'+(n-1))?.focus()}
function settings(tab='roster'){
 if(busy||s.timing?.phase==='running')return;
 const c=s.config;
 const tabs=[['roster','Players','اللاعبون'],['rules','Games','الألعاب'],['rewards','Rewards','الجوائز'],['files','Saves','الحفظ']];
 let content='';
 if(tab==='roster')content=`<div id="opt-editor">${rosterEditor(s.players,s.teams.length)}</div>`;
 if(tab==='rules')content=`<div class="opt-grid"><label>${bi('Planned split rounds','جولات النص بالنص')}<input type="number" id="opt-rounds" min="1" max="20" value="${c.rounds}"></label><label>${bi('Regular songs','عدد الأغاني')}<input type="number" id="opt-songs" min="1" max="100" value="${c.questions}"></label><label>${bi('Volume','الصوت')}<input type="range" min="0" max="1" step=".05" id="opt-volume" value="${c.volume}"></label><label class="opt-check"><input type="checkbox" id="opt-motion" ${c.motion?'checked':''}>${bi('Animations','الحركة')}</label></div><p>${bi('New song count applies to the next song game if a question has started. Split rounds can be adjusted during play.','عدد الأغاني الجديد يطبق على اللعبة التالية إذا بدأ سؤال. يمكن تعديل جولات النص بالنص أثناء اللعب.')}</p><div class="opt-actions"><button class="gold" onclick="saveRules()">${bi('Save settings','حفظ الإعدادات')}</button></div>`;
 if(tab==='rewards')content=`<div id="opt-editor">${rewardEditor(c)}</div>`;
 if(tab==='files')content=`<p>${bi('Saved automatically on this device. Export a TXT backup for another device.','حفظ تلقائي على هذا الجهاز. صدّر نسخة احتياطية.')}</p><div class="opt-actions"><button class="gold" onclick="Cloud.open()">${bi('Cloud & phones','السحابة والهواتف')}</button><button onclick="exportSave()">${bi('Export TXT','تصدير TXT')}</button><button onclick="exportCSV()">${bi('Export CSV','تصدير CSV')}</button><button onclick="$('import-file').click()">${bi('Import TXT','استيراد TXT')}</button><input id="import-file" hidden type="file" accept=".txt,.json" onchange="importSave(this.files[0])"></div><p>${bi('Reset all clears the draw, scores, rewards, individual statistics and former automatic saves. Settings stay.','إعادة البطولة تمسح القرعة والنقاط والجوائز والإحصائيات والحفظ السابق وتبقي الإعدادات.')}</p><button class="red" onclick="resetAll()">${bi('Reset all','إعادة البطولة')}</button>`;
 modal(`<div class="options"><h2>${bi('Settings','الإعدادات')}</h2><div class="opt-tabs">${tabs.map(([k,en,ar])=>`<button class="${k===tab?'gold':'quiet'}" onclick="settings('${k}')">${bi(en,ar)}</button>`).join('')}</div>${content}<p id="opt-note"></p></div>`)
}
function note(en,ar){$('opt-note').innerHTML=bi(en,ar)}
function saveRoster(){
 const {players:p,count}=readRoster(),n=Number(count);
 if(!Number.isInteger(n)||n<2||n>8||p.length<n||p.length>n*3||p.some(x=>!x||x.length>22)||new Set(p.map(x=>x.toLowerCase())).size!==p.length)return note('Enter unique, nonempty names (22 characters max), 2 to 8 teams, up to 3 players/team.','أسماء مختلفة وغير فارغة (22 حرفاً)، من فريقين إلى ثمانية، حتى ثلاثة لاعبين في كل فريق.');
 if(n===s.teams.length&&JSON.stringify(p)===JSON.stringify(s.players)){closeModal();return}
 const apply=()=>{activeModule?.leave?.();window.Music?.afterReset?.('all');window.Finale?.afterReset?.('all');s=fresh(p,n,s.config);record('teams','settings');closeModal();go('teams');toast(bi('Roster saved','تم حفظ اللاعبين'))};
 if(s.draw.length)confirmAction('<h3>'+bi('Save new roster and restart?','حفظ اللاعبين وإعادة البطولة؟')+'</h3><p>'+bi('The draw and all existing scores, rewards and statistics will be cleared.','سيتم مسح القرعة والنقاط والجوائز والإحصائيات.')+'</p>',apply);else apply();
}
function saveRules(){
 const rounds=Number($('opt-rounds').value),q=Number($('opt-songs').value);
 if(!Number.isInteger(rounds)||rounds<1||rounds>20||!Number.isInteger(q)||q<1||q>100)return note('Invalid round count','عدد الجولات غير صالح');
 if(s.song&&s.song.phase!=='idle')s.song.plan??=s.config.questions;
 if(s.song?.phase==='idle')s.song.plan=q;
 s.config.rounds=rounds;s.config.questions=q;s.config.volume=Number($('opt-volume').value);s.config.motion=$('opt-motion').checked;
 if(s.split&&!s.results.split)s.split.plan=rounds;
 record('teams','rules-settings');closeModal();render();toast(bi('Settings saved','تم حفظ الإعدادات'));
}
function saveRewards(){
 const c=readRewards();if(!validRewards(c))return note('Each place must total 10, with nonempty reward names.','كل مركز يجب أن يساوي 10 مع إدخال أسماء الجوائز.');
 for(const g of games){const prizes=Object.values(s.prizes[g]||{}),prize=prizes[0];if(prize&&!prizes.some(x=>x.rewardConfig))prize.rewardConfig=copySettings({labels:s.config.labels,counts:s.config.counts})}
 s.config.counts=c.counts;s.config.labels=c.labels;record('teams','reward-settings');closeModal();render();toast(bi('Rewards saved','تم حفظ الجوائز'));
}
function resetGame(g){if(busy||!games.includes(g)||s.timing?.phase==='running')return;confirmAction('<h3>'+bi('Reset this game?','إعادة هذه اللعبة؟')+'</h3><p>'+bi('Game data, points, prizes and statistics will be cleared.','سيتم مسح بيانات اللعبة ونقاطها وجوائزها وإحصائياتها.')+'</p>',()=>{activeModule?.leave?.();s[g]=null;delete s.results[g];delete s.prizes[g];s.stats[g]=[];s.finale=null;s.events=s.events.filter(e=>e.game!==g&&e.game!=='finale');window.Music?.afterReset?.(g);window.Finale?.afterReset?.(g);record(g,'reset');const cloud=window.Cloud?.resetSaved?.();page=g;sub='game';render();toast(cloud?bi('Game reset locally; cloud syncing','تمت الإعادة محلياً والمزامنة جارية'):bi('Game reset saved','تم حفظ إعادة اللعبة'))})}
function resetAll(){if(busy||s.timing?.phase==='running')return;confirmAction('<h3>'+bi('Reset the tournament?','إعادة البطولة؟')+'</h3><p>'+bi('All earlier player results will be removed.','سيتم مسح جميع نتائج اللاعبين السابقة.')+'</p>',()=>{activeModule?.leave?.();window.Music?.afterReset?.('all');window.Finale?.afterReset?.('all');s=fresh(s.players,s.teams.length,s.config);if(!demo&&activeStorageKey===storageKey)try{for(const key of oldKeys)localStorage.removeItem(key)}catch{};record('teams','reset-all');const cloud=window.Cloud?.resetSaved?.();page='teams';sub='game';render();toast(cloud?bi('Tournament reset locally; cloud syncing','تمت إعادة البطولة والمزامنة جارية'):bi('Tournament reset saved','تم حفظ إعادة البطولة'))})}
function download(name,data,mime){const href=URL.createObjectURL(new Blob([data],{type:mime})),a=document.createElement('a');a.href=href;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(href),1000)}
function exportSave(){download('christmas-tournament.txt',JSON.stringify(s,null,2),'text/plain;charset=utf-8')}
function exportCSV(){const rows=[['game','team','player','round','details']];for(const g of games)for(const x of s.stats[g])rows.push([g,x.i+1,x.n,x.round,JSON.stringify(x)]);const csv=rows.map(r=>r.map(v=>'"'+String(v??'').replace(/"/g,'""')+'"').join(',')).join('\r\n');download('christmas-statistics.csv','\ufeff'+csv,'text/csv;charset=utf-8')}
async function importSave(file){if(!file)return;try{const v=JSON.parse(await file.text());if(!valid(v))throw Error('Invalid');confirmAction('<h3>'+bi('Replace current saved tournament?','استبدال البطولة المحفوظة؟')+'</h3>',()=>{activeModule?.leave?.();window.Music?.afterReset?.('all');s=updateRuleDefaults(v);window.Precision?.afterLoad?.();save();go('teams')})}catch{note('Invalid or incompatible save.','ملف حفظ غير صالح أو غير متوافق.')}}

