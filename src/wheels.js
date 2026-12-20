/* Team draw and game rewards. Angles start at twelve o'clock and increase clockwise. */
(() => {
  'use strict';
  const pool = new Set(['fadi','charbel','rodin','ricardo']);
  const priority = name => pool.has(name.trim().toLowerCase());
  const remaining = () => s.players.filter(name => !s.draw.includes(name));
  const series = (length, fn) => Array.from({length}, (_,i) => fn(i)).join('');
  const tau = 2 * Math.PI;
  const spinMs = 2850;
  const landing = (index,n) => -360 * (index + .5) / n;

  // Gold rim and polished enamel, all in a single responsive coordinate system.
  const nameColors = [
    ['#ac2535','#6a0815','#450409'], ['#fff0ab','#f4be5c','#b36a12'], ['#128557','#085438','#012e23']
  ];
  const rewardColors = [
    ['#299ad8','#1457a6','#073365'], ['#24a36b','#04723f','#003d24'],
    ['#d53e48','#a31022','#690411'], ['#5b6264','#333e42','#1b2227']
  ];

  const extraColors = [
    ['#bf83e2','#753c9b','#431e65'], ['#f5a751','#b96619','#763500'],
    ['#59cfc7','#16877e','#064d49'], ['#ed88b1','#b83e77','#6b1f49']
  ];
  const paletteFor = n => [...rewardColors.slice(0,3),...extraColors].slice(0,n-1).concat([rewardColors[3]]);
  const iconFor = (i,n) => symbols[i===n-1?3:Math.min(i,2)];

  function nameSegments(n,offset) {
    // All neighbors including the seam must differ, even on odd-sized wheels.
    const order = Array.from({length:n}, (_,i) => [0,1,2,1][i%4]);
    if (n>1 && order[n-1] === order[0]) {
      order[n-1] = [2,0,1].find(c => c!==order[n-2] && c!==order[0]);
    }
    return order.map((_,i) => order[(i+offset)%n]);
  }

  // Original vector symbols stay sharp and inside their sectors on TVs and phones.
  const symbols = [
    `<g transform="rotate(29 50 50)">
      <rect x="22" y="6" width="56" height="88" rx="6" fill="#492012" stroke="#35170a" stroke-width="2"/>
      ${series(6,i=>`<g transform="translate(${25+(i%2)*26} ${9+Math.floor(i/2)*21})">
        <rect width="24" height="19" rx="3" fill="#803e23"/>
        <path d="M1 17V2H23L19 6H5Z" fill="#efb17f"/>
        <path d="M1 17L5 13H19V6L23 2V17Z" fill="#582616"/>
        <rect x="5" y="5" width="14" height="8" fill="#ad6136"/>
      </g>`)}
      <path d="M20 46L80 57V91Q80 96 75 96H25Q20 96 20 91Z" fill="#dc192d" stroke="#730916" stroke-width="2"/>
      <path d="M23 51L31 52V95H23Z" fill="#ff6470"/>
      <path d="M19 42L49 50L61 46L82 54L78 62L42 57L29 61L18 53Z" fill="#fff3db" stroke="#bdbfbe" stroke-width="2"/>
      <path d="M50 63L54 72L64 73L56 80L59 89L50 84L41 89L44 80L36 73L46 72Z" fill="#ffdf72"/>
    </g>`,
    `<g transform="rotate(-32 50 50)">
      <path d="M28 46L7 29L3 43L9 50L3 58L6 71L31 54H69L94 71L97 58L91 50L97 43L93 29L72 46Z"
        fill="#ffd861" stroke="#97510b" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M4 41L32 50L6 61L9 50M96 41L68 50L94 61L91 50" fill="#ec8a21"/>
      <circle cx="50" cy="50" r="29" fill="#fff6e2" stroke="#ad1723" stroke-width="3"/>
      ${series(6,i=>`<path transform="rotate(${i*60} 50 50)" d="M50 50Q28 39 47 23Q55 22 61 25Q37 30 50 50" fill="#e92939"/>`)}
      <ellipse cx="46" cy="34" rx="12" ry="5" fill="#fff" opacity=".58"/>
    </g>`,
    `<g>
      <rect x="15" y="34" width="70" height="58" rx="5" fill="#ffbf27" stroke="#a66006" stroke-width="3"/>
      <path d="M17 47H84V55H17Z" fill="#dd8511"/>
      <path d="M19 53V88H24V53Z" fill="#ffe793"/>
      <rect x="10" y="30" width="80" height="20" rx="4" fill="#ffdf62" stroke="#af6406" stroke-width="2"/>
      <path d="M41 92V32H59V92Z" fill="#c61c27"/>
      <path d="M44 88V32H49V88Z" fill="#ff4f55"/>
      <path d="M50 30C2 30 20 -10 42 17L50 30L58 17C80 -10 98 30 50 30Z"
        stroke="#ffe8a6" stroke-width="9" stroke-linejoin="round" fill="none"/>
      <path d="M50 30C2 30 20 -10 42 17L50 30L58 17C80 -10 98 30 50 30Z"
        stroke="#ff4148" stroke-width="6" fill="none"/>
      <circle cx="50" cy="29" r="8" fill="#be121d"/>
    </g>`,
    `<g stroke="#cdd4db" stroke-width="10" stroke-linecap="round"><path d="M29 29L71 71M29 71L71 29"/></g>`
  ];

  function label(text,n) {
    // Start 90 units out from the hub, end before radius 258. Leave room
    // perpendicular to the baseline for the narrowest end of the wedge.
    const size = n < 3 ? 41 : Math.min(41, 118 * Math.tan(Math.PI/n));
    return `<text class="wh-name" text-anchor="middle" y="${size*.32}" font-size="${size}">${esc(text)}</text>`;
  }

  function wheel(id,layout,labels,stoppedIndex) {
    const n = layout.length;
    const people = id === 'draw';
    const prefix = 'wh-' + id;
    const prizeCount = people ? 0 : rewardConfig(page).labels.length;
    const palette = people ? nameColors : paletteFor(prizeCount);
    const at = rotation => `${270*Math.sin(rotation)} ${-270*Math.cos(rotation)}`;
    const angle = stoppedIndex == null ? 0 : landing(stoppedIndex,n);
    return `<svg class="wh-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 600 620">
      <defs>
        <linearGradient id="${prefix}-gold" x2=".28" y2="1">
          <stop stop-color="#fff5c3"/><stop offset=".18" stop-color="#d88718"/>
          <stop offset=".39" stop-color="#ffe692"/><stop offset=".53" stop-color="#fbb83a"/>
          <stop offset=".79" stop-color="#a44b06"/><stop offset="1" stop-color="#ffdf7b"/>
        </linearGradient>
        <radialGradient id="${prefix}-bulb">
          <stop stop-color="white"/><stop offset=".28" stop-color="#fff7ac"/>
          <stop offset=".58" stop-color="#ffca4b" stop-opacity=".85"/><stop offset="1" stop-color="#ffab18" stop-opacity="0"/>
        </radialGradient>
        ${palette.map(([inner,mid,outer],i)=>`<radialGradient id="${prefix}-c${i}" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="274">
          <stop stop-color="${outer}"/><stop offset=".31" stop-color="${mid}"/>
          <stop offset=".7" stop-color="${inner}"/><stop offset=".92" stop-color="${mid}"/><stop offset="1" stop-color="${outer}"/>
        </radialGradient>`).join('')}
      </defs>
      <g transform="translate(300 320)">
        <circle r="292" fill="url(#${prefix}-gold)" stroke="#ffde7f" stroke-width="3"/>
        <circle r="281" fill="none" stroke="#8b4a0c" stroke-width="12" stroke-opacity=".7"/>
        <g id="${prefix}-rotor" style="transform:rotate(${angle}deg)">
          ${layout.map((color,i)=>{
            const rotation = (i+.5)*360/n;
            const symbolAngle = people ? (rotation>=180 ? 90 : -90) : -rotation;
            return `<g data-sector="${color}">
              <path d="M0 0L${at(tau*i/n)}A270 270 0 0 1 ${at(tau*(i+1)/n)}Z"
                fill="url(#${prefix}-c${color})" stroke="#f9d078" stroke-width="2.1"/>
              <g transform="rotate(${rotation}) translate(0 ${people ? -174 : -181}) rotate(${symbolAngle})"
                fill="${people && color===1 ? '#321008' : '#fff8db'}">
                ${people ? label(labels[i],n) : `<g transform="translate(-59 -59) scale(1.18)" class="wh-icon">${iconFor(color,prizeCount)}</g>`}
              </g>
            </g>`;
          }).join('')}
        </g>
        <circle r="270" fill="none" stroke="#ffe99d" stroke-width="3"/>
        ${series(36,i=>`<g transform="rotate(${10*i}) translate(0 -281)"><circle r="11" fill="url(#${prefix}-bulb)"/><circle r="3" fill="#ffface"/></g>`)}
        <circle r="71" fill="url(#${prefix}-gold)" stroke="#ffea9d" stroke-width="2"/>
        <circle r="62" fill="url(#${prefix}-c${people ? 0 : 2})" stroke="#732a0d" stroke-width="3"/>
        <g stroke="#ffefb0" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none">
          ${series(6,i=>`<path transform="rotate(${60*i})" d="M0 0V-45M-12 -37L0 -26L12 -37M-8 -22L0 -14L8 -22"/>`)}
        </g>
      </g>
      <g class="wh-arrow">
        <path d="M269 13Q300 2 331 13L300 98Z" fill="url(#${prefix}-gold)" stroke="#733b08" stroke-width="4" stroke-linejoin="round"/>
        <path d="M277 16L300 86L299 17Z" fill="#fff0b0" opacity=".6"/>
        <circle cx="300" cy="25" r="7" fill="#7e1016"/>
      </g>
    </svg>`;
  }

  function animate(id,k,n,onLanding) {
    const rotor = $('wh-'+id+'-rotor');
    if (!reduced() && rotor) {
      rotor.style.transition = 'transform '+spinMs+'ms cubic-bezier(.15,.55,.13,1)';
      rotor.style.transform = 'rotate('+(5*360 + landing(k,n))+'deg)';
      const ticks = [0,.064,.13,.20,.27,.35,.44,.55,.68,.85];
      ticks.forEach(t=>setTimeout(()=>{if(rotor.isConnected)sound('tick')},spinMs*t));
    }
    freeze(spinMs + 480, onLanding);
  }

  function assign(name) {
    const i = s.draw.length % s.teams.length;
    s.draw.push(name);
    s.teams[i].push(name);
    return {i,n:name};
  }

  const pairings={Fadi:'Dany',Rodin:'Katia',Ricardo:'Rita',Charbel:'Roger'};
  function presetEligible(){return s.teams.length===4&&s.players.length===8&&Object.entries(pairings).flat().every(n=>s.players.includes(n))}
  function presetActive(){return !demo&&window.Cloud?.presetAllowed?.()&&presetEligible()}
  function presetConflict(){return presetActive()&&s.teams.some(t=>t.length&&!pairings[t[0]]||t.length>1&&pairings[t[0]]!==t[1])}
  function drawMode(){if(window.Cloud?.isTest?.())return 'random';if(presetActive())return 'preset';return s.drawMode||'random'}
  function restartPreset(){if(!presetActive())return;resetAll()}

  function draw() {
    if (busy || page!=='teams'||window.Cloud?.drawBlocked?.()) return;
    if(presetConflict()){restartPreset();return}
    const names = remaining();
    if (!names.length) return;
    const seeded = names.filter(priority);
    const eligible = seeded.length ? seeded : names;
    s.drawMode=drawMode();
    const partner=s.drawMode==='preset'&&presetEligible()&&s.draw.length>=4?pairings[s.teams[s.draw.length%4][0]]:null;
    const selected = names.includes(partner)?partner:eligible[rand(eligible.length)];
    const picked = [assign(selected)];
    if (names.length===2) picked.push(assign(names.find(n=>n!==selected)));
    record('teams','draw',{picked});
    animate('draw',names.indexOf(selected),names.length,()=>{
      render();
      if (s.draw.length===s.players.length) confetti();
      sound('win');
      toast(picked.map(({n,i})=>`<b>${esc(n)}</b> &nbsp; ${bi('Team '+(i+1),'الفريق '+(i+1))}`).join('<br>'));
    });
  }

  function drawView() {
    const names = remaining();
    const done = names.length === 0;
    const roster = done ? s.draw : names;
    const count = s.teams.length;
    const maxRows = Math.ceil(s.players.length/count);
    const next = s.draw.length%count;
    const label = done ? bi('Teams ready','الفرق جاهزة') : bi('Pick '+(s.draw.length+1)+' of '+s.players.length,'الاختيار '+(s.draw.length+1)+' من '+s.players.length);
    return `<div class="wh-draw">
      <button class="bare wh-dial" aria-label="${done ? 'Teams ready • الفرق جاهزة':'Spin the wheel • دوّر العجلة'}"
        onclick="Draw.spin()" ${done?'disabled':''}>
        ${wheel('draw',nameSegments(roster.length,s.draw.length),roster)}
      </button>
      <div class="wh-board">
        <h2>${bi('Team Draw','قرعة الفرق')}</h2>
        <section class="panel wh-teams">
          <h3>${label}</h3>${drawMode()==='preset'?'<div class="wh-preset">'+bi('Preset partners · randomized team order','شركاء محددون وترتيب عشوائي')+'</div>':''}
          <div class="wh-grid ${count>4?'wh-many':''}" style="--wh-cols:${count<=4 ? count : Math.ceil(count/2)}">
            ${s.teams.map((names,i)=>`<article class="wh-team ${i===next && !done ? 'wh-active':''}">
              <b>${bi('Team '+(i+1),'الفريق '+(i+1))}</b>
              ${series(maxRows,j=>i+j*count >= s.players.length ? '' :
                `<div class="wh-seat ${names[j] ? 'wh-filled' : ''}"><span>${names[j] ? esc(names[j]) : (i+j*count===s.draw.length ? '✦':'')}</span></div>`)}
            </article>`).join('')}
          </div>
          <div class="wh-prompt">${done ? bi('Choose a game above','اختاروا لعبة من فوق')
            : names.length===2 ? bi('Last player joins automatically','آخر لاعب بينضم تلقائياً')
            : s.draw.length<count ? bi('First player for each team','أول لاعب لكل فريق')
            : bi('Drawing partners','قرعة الشركاء')}</div>
        </section>
        <div id="draw-cloud-info" class="wh-preset" aria-live="polite"></div>
        ${presetConflict()? '<p class="wh-preset">'+bi('Previous draw does not match the preset partners. Restart to use the configured pairing.','القرعة السابقة لا تطابق الشركاء المحددين. أعد القرعة.')+'</p><button class="gold" onclick="Draw.restartPreset()">'+bi('Restart preset draw','إعادة القرعة المحددة')+'</button>':done?'':`<button id="draw-spin" class="gold" onclick="Draw.spin()">${bi('Spin the wheel','دوّر العجلة')}</button>`}
        ${done?'<button class="quiet" onclick="Cloud.open()">'+bi('Show team QR codes','عرض رموز الفرق')+'</button>':''}
      </div>
    </div>`;
  }

  function mountDraw() {
    window.Cloud?.phoneStatus?.();
    const stage = $('stage');
    // Fit by actual glyph advance, in SVG units. The same geometry scales on resize.
    stage.querySelectorAll('.wh-name').forEach(el=>{
      const w = el.getComputedTextLength();
      if (w>164) {
        el.setAttribute('lengthAdjust','spacingAndGlyphs');
        el.setAttribute('textLength',164);
      }
    });
    stage.querySelectorAll('.wh-seat span').forEach(el=>{
      if(el.scrollWidth>el.clientWidth) el.style.fontSize=Math.max(.56,el.clientWidth/el.scrollWidth)+'em';
    });
  }

  // Find a cyclic arrangement with as little clustering as possible. The
  // frequencies are exact even when the host assigns ten slots to one prize.
  const segmentCache = new Map();
  function rewardSegments(counts) {
    const key=counts.join();if(segmentCache.has(key))return segmentCache.get(key);
    const arrangement = [];
    const free = counts.slice();
    let best, lowest = Infinity;
    function place(score) {
      if (score>=lowest) return;
      if (arrangement.length===10) {
        lowest=score;
        best=arrangement.slice();
        return;
      }
      for(let kind=0;kind<counts.length;kind++) {
        if(!free[kind]) continue;
        let delta=0;
        for(let j=0;j<arrangement.length;j++) if(arrangement[j]===kind) {
          const gap=arrangement.length-j;
          const d=Math.min(gap,10-gap);
          delta+=[0,10000,100,10,1,0][d]*(kind===counts.length-1?2:1);
        }
        free[kind]--;
        arrangement.push(kind);
        place(score+delta);
        arrangement.pop();
        free[kind]++;
        if (!arrangement.length) break; // fix one slot to remove rotations
      }
    }
    place(0);
    segmentCache.set(key,best);return best;
  }

  function rewardRows() {
    const saved=s.prizes[page] || {},config=rewardConfig(page);
    const rows=[];
    for (const group of s.results[page] || []) {
      const rank=rows.length+1;
      const bucket=Math.round(3*(rank-1)/(s.teams.length-1));
      const pattern=rewardSegments(config.counts[bucket]);
      for (const id of group) {
        const result=saved[id];
        rows.push({id,rank,result,layout:result?.layout || pattern});
      }
    }
    return rows;
  }

  function spin(id) {
    if (busy || sub!=='rewards' || !s.results[page]) return;
    const turn=rewardRows().find(r=>!r.result);
    if (!turn || turn.id!==id) return;
    const {layout,rank}=turn;
    const k=rand(layout.length);
    const prize=layout[k];
    s.prizes[page] ??= {};
    const config=rewardConfig(page),lost=prize===config.labels.length-1;
    s.prizes[page][id]={k,prize,rank,layout,...(!Object.keys(s.prizes[page]).length?{rewardConfig:JSON.parse(JSON.stringify({labels:config.labels,counts:config.counts}))}:{})};
    record(page,'spin',{i:id,k,prize,rank});
    animate('reward'+id,k,layout.length,()=>{
      render();
      if(!lost) confetti();
      sound(lost?'miss':'win');
      toast(`<b>${team(id)}</b> &nbsp; ${bi(...config.labels[prize])}`);
    });
  }

  function rewardsView() {
    const rows=rewardRows(),config=rewardConfig(page),n=config.labels.length,palette=paletteFor(n);
    const next=rows.find(r=>!r.result);
    const columns=rows.length<=4 ? rows.length : Math.ceil(rows.length/2);
    return `<div class="wh-rewards">
      <h2>${bi('Reward Wheels','عجلات الحظ')}</h2>
      <div class="wh-cards ${rows.length>4 ? 'wh-many' : ''}" style="--wh-cols:${columns}">
        ${rows.map(({id,rank,result,layout})=>{
          const active=next?.id===id;
          const prob=layout.filter(x=>x!==n-1).length*10;
          const enabled=active?'':'disabled';
          const title=result ? bi(...config.labels[result.prize]) : bi('Spin','دوّر العجلة');
          return `<article class="wh-card panel ${active?'wh-active':''}">
            <div class="wh-info"><h3>#${rank}&ensp;${team(id)}</h3>
              <span>${prob}% &nbsp;${bi('Win chance','فرصة الربح')}</span></div>
            <button class="bare wh-dial" aria-label="Spin • دوّر العجلة" onclick="Rewards.spin(${id})" ${enabled}>
              ${wheel('reward'+id,layout,null,result?.k)}
            </button>
            ${result ? `<strong class="wh-result">${title}</strong>`
              : `<button id="reward-spin-${id}" class="${active?'gold':'quiet'}" onclick="Rewards.spin(${id})" ${enabled}>${title}</button>`}
          </article>`;
        }).join('')}
      </div>
      <div class="wh-key">${config.labels.map(([en,ar],i)=>`<span>
        <svg viewBox="0 0 100 100" aria-hidden="true" style="background:${palette[i][1]}">${iconFor(i,n)}</svg>
        <span>${bi(en,ar)}</span></span>`).join('')}</div>
    </div>`;
  }

  window.Draw={view:drawView,mount:mountDraw,spin:draw,restartPreset};
  window.Rewards={view:rewardsView,spin};
})();
