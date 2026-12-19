/* Ceremony and read-only statistics. All awards are derived from recorded attempts. */
window.Finale = (() => {
  const games = ['pong','split','timing','song'];
  const labels = [['Fear Pong','تحدّي الكاسات'],['Perfect Split','النص بالنص'],['Second Matching','تحدّي الثواني'],['Reversed Song','الأغنية بالمقلوب']];
  const both = ([en, ar]) => bi(en,ar);
  const stack = ([en, ar]) => `<span>${esc(en)}</span><span lang="ar" dir="rtl">${esc(ar)}</span>`;
  const num = (x, p=2) => Number.isFinite(x) ? String(+x.toFixed(p)) : '·';
  const allDone = () => games.every(g=>s.results[g]);
  const same = (a,b) => Math.abs(a-b)<1e-8;
  const mean = (a,fn) => a.length ? a.reduce((r,x)=>r+fn(x),0)/a.length : null;
  let section = 'players', sortKey = -1;
  const empty = '<span class="fc-empty" aria-label="No entries / لا بيانات">···</span>';
  const metal = [
    ['#6b3004','#d07d0c','#ffc332','#fff09b','#fffde3'],
    ['#3b434e','#677785','#bcc7d0','#eef7ff','#ffffff'],
    ['#632508','#ae5416','#e99a53','#ffd6a9','#fff1d2'],
    ['#5b070d','#a61a1d','#db433c','#ffaaa2','#ffe4c8']
  ];
  const leaves = Array.from({length:11},(_,i) => {
    const a = i*7.7*Math.PI/180;
    return `<g transform="translate(${-58*Math.sin(a)} ${-59*(1-Math.cos(a))}) rotate(${8.1*i}) scale(${1-i*.035})">
      <path d="M0 0 Q-10 4 -14 -5 Q-5 -7 0 0" fill="#ffda59"/>
      <path d="M0 0 Q-10 4 -14 -5 Q-7 0 0 0" fill="#b46d0b"/>
      <path d="M0 0 Q-7 -4 -7 -12 Q1 -9 0 0" fill="#e69f17"/>
      <path d="M0 0 Q-3 -8 -7 -12 Q1 -9 0 0" fill="#fff49a"/>
    </g>`;
  }).join('');
  const wreath = (mirror) => `<g transform="translate(144 129) scale(${mirror} 1)"><path d="M4 0 C-38 0 -60 -27 -59 -62" stroke="#f7af24" fill="none" stroke-width="1.8"/>${leaves}</g>`;
  const winnerCup = `<svg viewBox="0 0 288 148" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <defs>
      <linearGradient id="fcMetal">
        <stop stop-color="#6e3302"/><stop offset=".08" stop-color="#f8a111"/><stop offset=".18" stop-color="#ffce45"/>
        <stop offset=".28" stop-color="#ffffce"/><stop offset=".38" stop-color="#ffc42c"/><stop offset=".56" stop-color="#bb6000"/>
        <stop offset=".72" stop-color="#ffca37"/><stop offset=".84" stop-color="#fff28b"/><stop offset=".94" stop-color="#c46802"/><stop offset="1" stop-color="#753400"/>
      </linearGradient>
      <linearGradient id="fcTrophy" x2="0" y2="1">
        <stop stop-color="#fff9ac" stop-opacity=".85"/><stop offset=".12" stop-color="#a3510b" stop-opacity=".4"/>
        <stop offset=".55" stop-color="#ffda32" stop-opacity=".03"/><stop offset=".8" stop-color="#ffea71" stop-opacity=".6"/>
        <stop offset="1" stop-color="#703302" stop-opacity=".65"/>
      </linearGradient>
      <linearGradient id="fcBase"><stop stop-color="#200e06"/><stop offset=".27" stop-color="#7e3320"/><stop offset=".5" stop-color="#571e11"/><stop offset="1" stop-color="#160501"/></linearGradient>
      <radialGradient id="fcGlare"><stop stop-color="#fff"/><stop offset=".13" stop-color="#fff8b6"/><stop offset=".4" stop-color="#ffd700" stop-opacity=".45"/><stop offset="1" stop-color="#fad041" stop-opacity="0"/></radialGradient>
    </defs>
    ${wreath(1)}${wreath(-1)}
    <g transform="translate(144 0)">
      <ellipse cx="0" cy="135" rx="45" ry="3" fill="#381b01" opacity=".8"/>
      <path d="M-23 110 H23 L26 128 H-26 Z" fill="url(#fcBase)" stroke="#ffce54"/>
      <rect x="-13" y="114" width="26" height="9" rx="1" fill="url(#fcMetal)" stroke="#e5aa3e"/>
      <rect x="-30" y="127" width="60" height="5" rx="2" fill="url(#fcMetal)" stroke="#793b04"/>
      <rect x="-33" y="132" width="66" height="3" rx="1" fill="url(#fcBase)" stroke="#e5aa3e"/>
      <path d="M-13 78 H13 C3 83 3 98 18 105 L22 109 H-22 L-18 105 C-3 98 -3 83 -13 78" fill="url(#fcMetal)" stroke="#813d0b"/>
      <rect x="-22" y="106" width="44" height="5" rx="2" fill="url(#fcMetal)" stroke="#f7b622"/>
      <ellipse cy="88" rx="9" ry="5" fill="url(#fcMetal)" stroke="#d87c02"/>
      ${[-1,1].map(m=>`<g transform="scale(${m} 1)">
      <path d="M30 30 C40 20 57 23 54 36 Q49 54 26 61 Q20 63 26 67" stroke="#733400" stroke-width="8" fill="none"/>
      <path d="M30 30 C40 20 57 23 54 36 Q49 54 26 61 Q20 63 26 67" stroke="url(#fcMetal)" stroke-width="7" fill="none"/>
      <path d="M30 27 C40 17 58 21 55 35 Q51 52 27 60" stroke="#fff998" stroke-width="1.7" fill="none"/>
      </g>`).join('')}
      <path d="M-38 17 Q-34 74 -8 81 L8 81 Q34 74 38 17 Z" fill="url(#fcMetal)" stroke="#ffd865" stroke-width="1.5"/>
      <path d="M-38 17 Q-34 74 -8 81 L8 81 Q34 74 38 17 Z" fill="url(#fcTrophy)"/>
      <path d="M-30 24 Q-28 55 -17 65 Q-25 46 -23 24" fill="#fff6a4" opacity=".72"/>
      <path d="M-39 14 L-39 20 Q0 25 39 20 V14 Z" fill="url(#fcMetal)" stroke="#f5c536"/>
      <ellipse cy="14" rx="39" ry="4" fill="#964804" stroke="#fff0a0" stroke-width="2.2"/>
      <ellipse cy="15" rx="31" ry="2" fill="#632803"/>
      <circle cy="47" r="15" fill="#ce7709" stroke="#fff18c" stroke-width="1.4"/>
      <path d="M0 35 L3 43 L12 44 L5 50 L7 58 L0 53 L-7 58 L-5 50 L-12 44 L-3 43 Z" fill="#fff6b8" stroke="#eda321"/>
      <g class="fc-flash" transform="translate(-28 17)">
        <circle r="24" fill="url(#fcGlare)"/>
        <path d="M-24 0 L-2 -2 L0 -18 L2 -2 L26 0 L2 2 L0 18 L-2 2 Z" fill="white"/>
      </g>
    </g></svg>`;
  function smallCup(rank) {
    const colors = metal[Math.min(rank-1,3)];
    const id = 'fcCup'+rank;
    return `<svg viewBox="0 0 118 92" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
      <defs>
        <radialGradient id="${id}" cx=".34" cy=".25" r=".75">
          ${[4,3,2,1,0,2].map((n,i)=>`<stop offset="${[0,.13,.43,.75,.9,1][i]}" stop-color="${colors[n]}"/>`).join('')}
        </radialGradient>
        <linearGradient id="${id}r">
          ${[1,3,1,4,0,3,1].map((n,i)=>`<stop offset="${i/6}" stop-color="${colors[n]}"/>`).join('')}
        </linearGradient>
      </defs>
      <g stroke="url(#${id}r)" stroke-width="5" fill="none">
        <path d="M35 32 C0 12 16 70 42 65 M83 32 C118 12 102 70 76 65"/>
      </g>
      <path d="M48 69 H70 L80 85 H38 Z" fill="url(#${id}r)" stroke="${colors[0]}"/>
      <rect x="34" y="83" width="50" height="4" rx="1" fill="url(#${id}r)"/>
      <circle cx="59" cy="47" r="32" fill="url(#${id})" stroke="${colors[3]}" stroke-width="1.2"/>
      <path d="M31 39 Q38 16 63 19 Q42 23 31 39" fill="#fff" opacity=".85"/>
      <text x="59" y="58" fill="${colors[0]}" stroke="${colors[3]}" stroke-width=".6" text-anchor="middle" font-size="32" font-weight="900">${rank}</text>
      <path d="M45 18 L42 5 L51 12 L59 1 L67 12 L76 5 L73 18 Q59 16 45 18" fill="#e8a21d" stroke="#fff4a8"/>
    </svg>`;
  }

  function order() {
    const groups = [];
    for (const i of Standings()) {
      const group = groups[groups.length-1];
      if (group && same(totals(group[0]),totals(i))) group.push(i);
      else groups.push([i]);
    }
    for (const pick of s.finale?.decisions || []) {
      const k = groups.findIndex(g=>g.length>1);
      if (k<0 || groups[k].join()!==pick.group.join() || !groups[k].includes(pick.winner)) break;
      groups.splice(k,1,[pick.winner],groups[k].filter(id=>id!==pick.winner));
    }
    return groups;
  }

  function valid(value,state) {
    return Array.isArray(value.decisions) && value.decisions.length < state.teams.length &&
      value.decisions.every(d=> Array.isArray(d.group) && d.group.length>1 &&
        new Set(d.group).size===d.group.length && d.group.every(i=>Number.isInteger(i)&&i>=0&&i<state.teams.length)
        && d.group.includes(d.winner) && typeof d.challenge==='string' && d.challenge.length<=80);
  }
  function breakTie(winner) {
    if (!allDone() || busy) return;
    const group = order().find(g=>g.length>1);
    if (!group || !group.includes(winner)) return;
    const challenge = $('fcChallenge').value.trim().slice(0,80) || 'Sudden death / جولة حاسمة';
    confirmAction(`<h3>${bi('Confirm challenge winner','تأكيد فائز الجولة الحاسمة')}</h3><p>${esc(challenge)}</p><strong>${team(winner)}</strong>`,()=>{
      if (!allDone() || order().find(g=>g.length>1)?.join()!==group.join()) return;
      const decision = {group,winner,challenge};
      if (!s.finale) s.finale = {decisions:[]};
      s.finale.decisions.push(decision);
      record('finale','suddenDeath',decision);
      render();
    });
  }
  function tiebreaker(groups) {
    const group = groups.find(g=>g.length>1);
    const rank = groups.indexOf(group)+1;
    return `<div class="fc-wrap fc-pending">
      <div class="panel fc-pick">
        <h2>${bi('Sudden death','جولة حاسمة')} · #${rank}</h2>
        <h3>${num(totals(group[0]))} ${bi('points each','نقطة لكل فريق')}</h3>
        <p>${bi('Play a challenge and select its winner. Scores stay the same.','العبوا تحدياً واختاروا الفائز. تبقى النقاط كما هي.')}</p>
        <label>${bi('Challenge','التحدّي')} <input id="fcChallenge" maxlength="80" placeholder="Sudden death / جولة حاسمة" dir="auto"></label>
        <div class="fc-actions">${group.map(i=>`<button onclick="Finale.breakTie(${i})">${team(i)}</button>`).join('')}</div>
      </div>
    </div>`;
  }
  function pending() {
    return `<div class="fc-wrap fc-pending">
      <div class="fc-hero">${winnerCup}</div>
      <h2>${bi('Road to the podium','الطريق إلى التتويج')}</h2>
      <p>${games.filter(g=>s.results[g]).length} / 4 · ${bi('Complete all four games to crown the champions.','أكملوا الألعاب الأربع لتتويج الأبطال.')}</p>
      <div class="fc-actions">${games.map((g,i)=>`<button class="${s.results[g]?'gold':''}" onclick="go('${g}')">${s.results[g]?'✓ ':''}${both(labels[i])}</button>`).join('')}</div>
    </div>`;
  }
  function podium(ids) {
    const display = ids.map((_,i)=>i);
    if (display.length>=3) [display[0],display[1]] = [1,0];
    const blocks = display.map(n=>{
      const rank=n+1, id = ids[n], colors=metal[Math.min(n,3)];
      const h = Math.max(19,40-6*n);
      const style=colors.map((c,i)=>`--fc${i}:${c}`).join(';');
      return `<div class="fc-place ${n===0?'fc-winner':''}" style="${style};--step:${h}%;--delay:${(ids.length-rank)*.22}s">
        <div class="fc-cup">${n===0?winnerCup:smallCup(rank)}</div>
        <div class="fc-block">
          <div class="fc-face">
            <div class="fc-rank">${rank}</div>
            <strong>${team(id)}</strong>
            <div class="fc-total">${num(totals(id))} <small>${bi('PTS','نقطة')}</small></div>
          </div>
        </div>
      </div>`;
    }).join('');
    return `<div class="fc-wrap fc-show" id="fcShow">
      <h2>${bi('Finale','الختام')}</h2>
      <h3>${bi('Tournament results','نتائج البطولة')}</h3>
      <div class="fc-deck ${ids.length>4?'fc-many':''}" style="--places:${ids.length}">
        ${blocks}
      </div>
    </div>`;
  }

  function playerScore(n) {
    const [p,w,t,m] = games.map(g=>s.stats[g].filter(x=>x.n===n));
    let longest=0,streak=0;
    for(const shot of p) {
      streak = shot.hit ? streak+1 : 0;
      longest = Math.max(longest,streak);
    }
    const scores=[mean(p,x=>Number(x.hit)*100),mean(w,x=>x.error),mean(t,x=>x.error),mean(m,x=>Number(x.correct)*100)];
    return {n,scores,rows:[p,w,t,m],longest};
  }
  const metrics = [['Accuracy ↑','الدقّة'],['Mean error ↓','متوسط الخطأ'],['Mean error ↓','متوسط الخطأ'],['Correct ↑','الإجابات الصحيحة']];
  const unit = ['%','%',' s','%'];
  function playerCharts() {
    const data=s.players.map(playerScore);
    const high = [true,false,false,true];
    const max = games.map((g,j)=>high[j]?100:Math.max(...data.map(x=>x.scores[j]??0),0));
    const leader = games.map((g,j)=>{
      const values = data.map(x=>x.scores[j]).filter(v=>v!==null);
      return values.length ? (high[j]?Math.max(...values):Math.min(...values)) : null;
    });
    if(sortKey>=0) data.sort((a,b)=>{
      const x=a.scores[sortKey], y=b.scores[sortKey];
      if(x==null || y==null) return Number(x==null)-Number(y==null);
      return high[sortKey] ? y-x : x-y;
    });
    const entries = data.map(d=>`<tr>
      <th scope="row"><button class="bare fc-name" onclick="Finale.detail(${s.players.indexOf(d.n)})"><bdi>${esc(d.n)}</bdi> <span>›</span></button></th>
      ${d.scores.map((value,j)=>{
        if(value===null)return `<td>${empty}</td>`;
        const best=same(leader[j],value);
        const length=max[j]?Math.min(100,100*value/max[j]):0;
        return `<td class="${best?'fc-best':''}">
          <div class="fc-metric"><span class="fc-track"><i style="width:${length}%"></i></span>
          <span class="fc-val">${best?'★ ':''}${num(value,j===2?3:2)}${unit[j]}</span></div>
        </td>`;
      }).join('')}
    </tr>`).join('');
    return `<table class="fc-chart">
      <thead><tr>
        <th scope="col"><button class="bare" onclick="Finale.sort(-1)">${stack(['Players','اللاعبون'])}</button></th>
        ${labels.map((l,i)=>`<th scope="col"><button class="bare ${sortKey===i?'fc-active':''}" onclick="Finale.sort(${i})">${both(l)}<small>${both(metrics[i])}</small></button></th>`).join('')}
      </tr></thead>
      <tbody>${entries}</tbody>
    </table>`;
  }
  function teamTable() {
    return `<table class="fc-chart fc-table"><thead><tr>
      <th>${stack(['Teams','الفرق'])}</th>
      ${labels.map(l=>`<th>${stack(l)}</th>`).join('')}
      <th>${stack(['Total','المجموع'])}</th>
    </tr></thead><tbody>
    ${order().flat().map(i=>`<tr>
      <th>${team(i)||'#'+(i+1)}</th>
      ${games.map(g=>{
        if(!s.results[g])return `<td>${empty}</td>`;
        const prize=s.prizes[g]?.[i]?.prize;
        return `<td>${num(pointsFor(g,i))}<small>${prize!=null?both(rewardConfig(g).labels[prize]):bi('Spin pending','بانتظار الدوران')}</small></td>`;
      }).join('')}
      <td class="fc-best">${num(totals(i))}</td>
    </tr>`).join('')}
    </tbody></table>
    ${(s.finale?.decisions||[]).map(d=>`<p>${bi('Tiebreak winner','الفائز بالجولة الحاسمة')} · ${esc(d.challenge)} · ${team(d.winner)}</p>`).join('')}`;
  }
  function detail(index) {
    if (!s.players[index]) return;
    const d = playerScore(s.players[index]);
    const [p,w,t,m]=d.rows;
    const hits=p.filter(x=>x.hit).length;
    const summary=[
      [
        [bi('Hits','إصابات'),hits],
        [bi('Misses','أخطاء'),p.length-hits],
        [bi('Longest streak','أطول سلسلة'),d.longest],
        [bi('Winning shots','رميات حاسمة'),p.filter(x=>x.winning).length],
        [bi('Rebuttals','فرص أخيرة'),p.filter(x=>x.rebuttal).length]
      ],
      [[bi('Best split','أفضل قسمة'),num(Math.min(...w.map(x=>x.error)),3)+'%']],
      [[bi('Best error','أقل خطأ'),num(Math.min(...t.map(x=>x.error)),3)+' s']],
      [[bi('Team answers credited to this player','إجابات الفريق المسجّلة لهذا اللاعب'),m.filter(x=>x.correct).length+'/'+m.length]]
    ];
    const headers=[
      [['Cup','كأس'],['Result','النتيجة']],
      [['Half 1','النصف الأول'],['Half 2','النصف الثاني'],['Error','الخطأ']],
      [['Target','الهدف'],['Stopped','التوقف'],['Difference','الفرق'],['Error','الخطأ']],
      [['Result','النتيجة'],['Time','الوقت']]
    ];
    const fields=[
      x=>[x.cup==null?'·':esc(x.cup),x.hit?bi('Hit','إصابة'):bi('Miss','أخطأ')],
      x=>[num(x.a,4)+' g',num(x.b,4)+' g',num(x.error,4)+'%'],
      x=>[num(x.target)+' s',num(x.actual,3)+' s',(x.signed>0?'+':'')+num(x.signed,3)+' s',num(x.relative,2)+'%'],
      x=>[x.correct?bi('Correct','صحيحة'):bi('Incorrect','خاطئة'),Number.isFinite(x.ms)?num(x.ms/1000,3)+' s':'·']
    ];
    modal(`<div class="fc-details"><h2>${esc(d.n)}</h2>
      ${d.rows.map((rows,i)=>`
        <section><h3>${both(labels[i])} ${rows.length? ' · '+num(d.scores[i],3)+unit[i]:''}</h3>
        ${rows.length?`<p>${summary[i].map(([label,v])=>`${label} <strong>${v}</strong>`).join(' &nbsp; ')}</p>
        <table><thead><tr><th>#</th>${headers[i].map(l=>`<th>${stack(l)}</th>`).join('')}</tr></thead>
        <tbody>${rows.map((x,j)=>`<tr><td>${j+1}</td>${fields[i](x).map(v=>`<td>${v}</td>`).join('')}</tr>`).join('')}</tbody></table>`:bi('No attempts yet','لا محاولات بعد')}
        </section>`).join('')}
      </div>`);
  }
  function stats() {
    const players = section==='players';
    return `<div class="fc-wrap fc-stats">
      <div class="fc-tabbar">
        <h2>${bi('Statistics','الإحصائيات')}</h2>
        <button class="${players?'gold':'quiet'}" onclick="Finale.choose('players')">${bi('Players','اللاعبون')}</button>
        <button class="${!players?'gold':'quiet'}" onclick="Finale.choose('teams')">${bi('Points & rewards','النقاط والجوائز')}</button>
      </div>
      <div class="panel fc-list">${players?playerCharts():teamTable()}</div>
      <div class="fc-footnote">${players?bi('Select a name for all attempts. ★ Best recorded value in each column.','اختر اسماً للتفاصيل. النجمة لأفضل نتيجة مسجّلة في كل عمود.'):bi('Rewards do not affect points.','الجوائز لا تغيّر النقاط.')}</div>
    </div>`;
  }
  function view() {
    if (sub==='stats') return stats();
    if (!allDone()) return pending();
    const groups=order();
    return groups.some(g=>g.length>1)?tiebreaker(groups):podium(groups.flat());
  }
  function mount() {
    if ($('fcShow')) {
      if(!reduced()) confetti();
      sound('win');
    }
  }
  return {view,mount,valid,detail,breakTie,sort(j){sortKey=j;render()},choose(value){section=value;render()},afterReset(){section='players';sortKey=-1}};
})();
