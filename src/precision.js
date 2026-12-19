/* One queue per regular or tied round, using stable team ids throughout. */
window.Precision = (() => {
  const title = () => page === 'split' ? bi('Perfect Split','النص بالنص') : bi('Second Matching','تحدّي الثواني');
  const unit = () => page === 'split' ? '%' : ' s';
  const label = (en,ar) => '<span>'+esc(en)+'</span><span lang="ar" dir="rtl">'+esc(ar)+'</span>';
  const allTeams = () => s.teams.map((_,i)=>i);
  const roster = ids => shuffle(ids.flatMap(i=>s.teams[i].map(n=>({n,i}))));
  let animation, started, timerFrame;
  const last = () => s.stats[page][s.stats[page].length-1];
  function init() {
    if (!s[page]) {
      s[page] = {order:roster(allTeams()),index:0,regular:1,round:0,groups:[allTeams()],phase:'play',
        target:null, plan:page==='split'?s.config.rounds:1};
      record(page,'order',{order:s[page].order});
    }
    return s[page];
  }
  function mean(i,round) {
    const rows=s.stats[page].filter(x=>x.i===i && x.round===round);
    return rows.length ? rows.reduce((a,b)=>a+b.error,0)/rows.length : null;
  }
  // Score within each previous tie only. Preserve every already resolved rank.
  function ranked() {
    const p=s[page];
    return p.groups.flatMap(group=>{
      if(group.length===1)return [group];
      const byScore=i=>mean(i,p.round);
      const buckets=[];
      for(const i of group.slice().sort((a,b)=>byScore(a)-byScore(b))){
        const previous=buckets[buckets.length-1];
        const diff=previous ? Math.abs(byScore(i)-byScore(previous[0])) : Infinity;
        const epsilon=Number.EPSILON*32*Math.max(1,byScore(i));
        if(diff>epsilon)buckets.push([i]);
        else previous.push(i);
      }
      return buckets;
    });
  }
  function proceed(mode) {
    const p=s[page];
    if(busy||p.phase!=='review'||s.results[page])return;
    const groups=ranked();
    if(mode==='end') {
      finish(page,groups);return;
    }
    if(mode==='extra'){
      if(!groups.some(g=>g.length>1))return;
      p.groups=groups;
      p.round++;
    } else if(mode==='regular'&&!p.round) p.regular++;
    else return;
    p.order=roster(p.groups.filter(g=>g.length>1).flat());
    p.phase='play';p.index=0;p.target=null;
    record(page,'new-round',{round:p.round,regular:p.regular,order:p.order,groups:p.groups});
    render();
  }
  function plan(value) {
    const p=s[page];
    if(p.round||!Number.isInteger(+value)||value<1||value>99)return;
    p.plan=+value;
    record(page,'planned-rounds',{value:p.plan}); 
  }
  function add(data) {
    const p=s[page];
    const row={...p.order[p.index],round:p.round,regular:p.regular,...data};
    s.stats[page].push(row);
    p.phase=page==='timing'?'result':'play';
    if(page==='split')advance();
    record(page,'attempt',row);
    sound('tap');
    render();
  }
  function advance() {
    const p=s[page];
    p.target=null;
    p.phase=++p.index===p.order.length?'review':'play';
  }
  function accept() {
    if(busy||s.timing.phase!=='result')return;
    advance();save();render();
  }
  function undo() {
    const p=s[page];
    if(!p.index||!['review','play'].includes(p.phase)||s.results[page])return;
    const previous=s.stats[page].pop();
    p.index--;p.phase='play';
    record(page,'undo',previous);
    render();
    if(page==='split'){
      $('pr-a').value=previous.a;$('pr-b').value=previous.b;
      preview();
    }
  }
  function correct(index) {
    const row=s.stats.split[index],p=s.split;
    if(s.results.split||!row||p.round!==row.round||p.phase!=='review')return;
    modal('<h2>'+esc(row.n)+'</h2>'+weightFields(row,true,index));
    preview();
  }
  function weights() {
    const x=$('pr-a'),y=$('pr-b');
    if(!x||!y||!x.value.trim()||!y.value.trim())return null;
    const a=+x.value,b=+y.value;
    if(!Number.isFinite(a+b)||a<0||b<0||a+b<=0)return null;
    return {a,b,error:(Math.abs(a-b)/(a+b))*100};
  }
  const short = x => x>=1e5?x.toExponential(2):String(+x.toFixed(3));
  function preview() {
    const result=weights();
    const a=+$('pr-a').value,b=+$('pr-b').value;
    if($('pr-beam')){
      const angle=Math.max(-9,Math.min(9,65*(b-a)/(a+b||1)));
      $('pr-beam').style.transform='rotate('+angle+'deg)';
      $('pr-left').textContent=($('pr-a').value&&a>=0?short(a):'0')+' g';
      $('pr-right').textContent=($('pr-b').value&&b>=0?short(b):'0')+' g';
      $('pr-diff').textContent=result?short(Math.abs(a-b))+' g':'...';
      $('pr-err').textContent=result?result.error.toFixed(3)+'%':'...';
    }
    $('pr-save').disabled=!result;
  }
  function submit(e,index) {
    e.preventDefault();
    const data=weights();
    if(!data||busy||s.results.split)return;
    if(index!==undefined) {
      const row=s.stats.split[index];
      if(!row||row.round!==s.split.round||s.split.phase!=='review')return;
      const changed={...row,...data};
      s.stats.split[index]=changed;
      record('split','correction',{previous:row,changed});
      closeModal();render();
    } else if(s.split.phase==='play')add(data);
  }
  function draw(){
    const p=s.timing;
    if(busy||p.phase!=='play')return;
    p.target=1+rand(100);
    p.phase='ready';
    record('timing','ball',{n:p.order[p.index].n,target:p.target});
    sound('flip');
    $('pr-selected').textContent=p.target;
    $('pr-selected').classList.add('drawn');
    $('pr-ball').disabled=true;
    freeze(1350,render);
  }
  // The host can keep the mouse in any position while the player faces away.
  function counter(p) {
    const overlay=document.createElement('div');
    overlay.id='pr-timer-screen';
    overlay.tabIndex=0;
    overlay.setAttribute('role','button');
    overlay.innerHTML='<div class="pr-target">'+esc(p.order[p.index].n)+' &nbsp; / &nbsp; '+
      bi('Target','الهدف')+' <b>'+p.target+' s</b></div><div id="pr-clock">0.00</div>'+
      '<div class="pr-track"><div id="pr-fill"></div></div><h2 id="pr-caption">'+
      bi('Click anywhere to start','اضغط في أي مكان للبدء')+'</h2><small>'+
      bi('Esc to pause','للإيقاف المؤقت Esc')+'</small>';
    document.body.appendChild(overlay);
    overlay.focus({preventScroll:true});
    overlay.onclick=e=>{
      if(e.button===0)toggle();
    };
    overlay.onkeydown=e=>{
      if(e.repeat)return;
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();interrupt();}
      if(e.key===' '||e.key==='Enter'){e.preventDefault();toggle();}
    };
    window.addEventListener('blur',interrupt);
    document.addEventListener('visibilitychange',hidden);
  }
  function elapsed(){
    if(started==null)return;
    const seconds=(performance.now()-started)/1000;
    $('pr-clock').textContent=seconds.toFixed(2);
    $('pr-fill').style.transform='scaleX('+Math.min(1,seconds/s.timing.target)+')';
    $('pr-clock').classList.toggle('pr-overtime',seconds>=s.timing.target);
    timerFrame=requestAnimationFrame(elapsed);
  }
  function toggle() {
    const p=s.timing;
    const now=performance.now();
    if(busy||page!=='timing')return;
    if(p.phase==='ready'){
      p.phase='running';
      started=now;
      $('pr-caption').innerHTML=bi('Click anywhere to stop','اضغط في أي مكان للتوقف');
      record('timing','start',{target:p.target});
      elapsed();
    } else if(p.phase==='running'&&started!=null&&now-started>=160) {
      const actual=Math.round(now-started)/1000;
      const signed=Math.round((actual-p.target)*1000)/1000;
      const error=Math.abs(signed);
      started=null;
      add({target:p.target,actual,signed,error,relative:100*error/p.target});
    }
  }
  function hidden(){if(document.hidden)interrupt();}
  function interrupt() {
    const p=s.timing;
    if(page!=='timing'||!p||!['ready','running'].includes(p.phase))return;
    started=null;
    p.phase='interrupted';
    record('timing','interrupt',{target:p.target});
    render();
  }
  function retry(){
    const p=s.timing;
    if(p.phase!=='interrupted'&&p.phase!=='result')return;
    if(p.phase==='result')record('timing','discard',s.stats.timing.pop());
    p.phase='ready';
    record('timing','retry',{target:p.target});
    render();
  }
  function afterLoad() {
    if(s.timing && s.timing.phase==='running') {
      s.timing.phase='interrupted';
      record('timing','interrupted-reload',{target:s.timing.target});
    }
  }
  function leave() {
    cancelAnimationFrame(animation);
    cancelAnimationFrame(timerFrame);
    started=null;
    window.removeEventListener('blur',interrupt);
    document.removeEventListener('visibilitychange',hidden);
    $('pr-timer-screen')?.remove();
  }
  function scale() {
    return `<svg class="pr-scale" viewBox="0 0 640 320" aria-hidden="true">
    <defs>
      <linearGradient id="pr-silver"><stop stop-color="#604f40"/><stop offset=".09" stop-color="#fffae5"/><stop offset=".28" stop-color="#776755"/><stop offset=".48" stop-color="#e7ebe3"/><stop offset=".69" stop-color="#7c837d"/><stop offset=".84" stop-color="#fcfaf1"/><stop offset="1" stop-color="#77766b"/></linearGradient>
      <linearGradient id="pr-gold"><stop stop-color="#a26418"/><stop offset=".28" stop-color="#fff2b0"/><stop offset=".56" stop-color="#f8c243"/><stop offset=".8" stop-color="#fffaac"/><stop offset="1" stop-color="#854516"/></linearGradient>
      <linearGradient id="pr-pan" x2="0" y2="1"><stop stop-color="#fff3cd"/><stop offset=".34" stop-color="#887a63"/><stop offset=".6" stop-color="#262621"/><stop offset="1" stop-color="#e0cfb7"/></linearGradient>
      <radialGradient id="pr-flesh" cx=".35" cy=".2" r=".75"><stop stop-color="#fffbd0"/><stop offset=".67" stop-color="#ffe89c"/><stop offset=".92" stop-color="#f8bb62"/><stop offset="1" stop-color="#f89a33"/></radialGradient>
      <radialGradient id="pr-skin" cx=".25" cy=".5" r=".7"><stop stop-color="#fca043"/><stop offset=".5" stop-color="#d71c15"/><stop offset=".85" stop-color="#8f0511"/><stop offset="1" stop-color="#32030c"/></radialGradient>
      <g id="pr-apple">
        <path d="M-78 -33C-80 -63 -69 -116 -44 -121Q-19 -128 0 -115Q22 -125 37 -118Q79 -101 76 -63Q71 -16 29 1L-14 3Q-63 2 -78 -33Z" fill="url(#pr-skin)"/>
        <path d="M-73 -55C-75 -99 -60 -135 -17 -119Q-3 -111 12 -116C67 -128 83 -73 55 -41C24 -7 -65 0 -73 -55Z" fill="url(#pr-flesh)" stroke="#ffb96a" stroke-width="2"/>
        <path d="M-69 -66Q-62 -126 -19 -113" fill="none" stroke="#fff9cd" stroke-width="5" stroke-linecap="round"/>
        <path d="M-7 -103Q-10 -89 -28 -77Q-35 -64 -10 -47L-5 -30Q1 -53 14 -56Q26 -77 0 -88Z" fill="#c87928" fill-opacity=".26"/>
        <path d="M-10 -76Q-26 -61 -16 -58Q-7 -58 -10 -76M1 -76Q0 -53 8 -61Q12 -67 1 -76" fill="#552012"/>
        <path d="M-14 -61L-12 -67M6 -66L5 -70" stroke="#da9840" stroke-width="1.6"/>
        <path d="M-2 -99Q-2 -116 -22 -139" stroke="#89531c" stroke-width="5" fill="none"/>
      </g>
      <g id="pr-dish">
        <rect x="-32" y="185" width="64" height="23" fill="url(#pr-silver)"/>
        <path d="M-114 157Q-90 189 0 193Q90 189 114 157" fill="url(#pr-pan)" stroke="#ffe0a6" stroke-width="2"/>
        <ellipse rx="115" ry="15" cy="157" fill="url(#pr-silver)" stroke="#fff5c3" stroke-width="2"/>
        <ellipse rx="99" ry="10" cy="158" fill="#28190c" opacity=".8"/>
        <use href="#pr-apple" transform="translate(0 154) rotate(10) scale(1 .91)"/>
      </g>
    </defs>
    <ellipse cx="320" cy="297" rx="283" ry="20" fill="#02130d" opacity=".85"/>
    <path d="M281 294L307 194H333L359 294Z" fill="url(#pr-silver)" stroke="#b09b71" stroke-width="2"/>
    <rect x="255" y="284" width="130" height="12" rx="3" fill="url(#pr-pan)"/>
    <rect x="232" y="295" width="176" height="7" rx="3" fill="url(#pr-gold)"/>
    <g id="pr-beam">
      <use href="#pr-dish" transform="translate(156 0)"/>
      <use href="#pr-dish" transform="translate(484 0) scale(-1 1)"/>
      <rect x="28" y="199" width="584" height="25" rx="5" fill="url(#pr-silver)" stroke="#fff3c8"/>
      <rect x="30" y="219" width="580" height="4" fill="url(#pr-pan)"/>
      <circle cx="320" cy="210" r="13" fill="url(#pr-gold)" stroke="#704026" stroke-width="3"/>
      <circle cx="320" cy="210" r="5" fill="#4a3114"/>
    </g>
    ${[156,484].map((x,i)=>`<rect x="${x-95}" y="243" width="190" height="57" rx="9" stroke="#f9da8d" fill="#031410" stroke-opacity=".68" stroke-width="2"/>
      <text x="${x}" y="281" font-family="monospace" font-size="29" font-weight="bold" text-anchor="middle" fill="${i?'#fbdf7d':'#74fff0'}" id="${i?'pr-right':'pr-left'}">0 g</text>`).join('')}
    </svg>`;
  }
  function globe() {
    return `<div class="pr-machine" aria-hidden="true">
      <div class="pr-stand"></div>
      <div class="pr-sphere">
        <canvas id="pr-mix" width="720" height="720"></canvas>
      </div>
      <div id="pr-selected"></div>
    </div>`;
  }
  function mix() {
    const canvas=$('pr-mix');
    if(!canvas)return;
    const c=canvas.getContext('2d');
    const colors=['#db242a','#028c96','#3475d9','#f6ac0a','#328239','#b84282','#ec7721'];
    const balls=[];
    const still=reduced();
    for(let i=0;i<100;i++){
      const theta=i*2.399963, r=Math.sqrt((i+.5)/100)*315;
      balls.push({x:Math.cos(theta)*r,y:Math.sin(theta)*r,vx:Math.sin(i*17)*3,vy:0});
    }
    function step(time){
      balls.forEach((b,i)=>{
        const lift=Math.sin(i*87+time*.0035);
        b.vx+=Math.cos(i+time*.003)*.15;
        b.vy+=.48;
        b.y+=b.vy;b.x+=b.vx;
        for(let j=0;j<i;j++){
          const a=balls[j];
          const dx=a.x-b.x,dy=a.y-b.y;
          const d2=dx*dx+dy*dy;
          if(d2>2900)continue;
          const d=Math.sqrt(d2)||1, ux=dx/d,uy=dy/d, gap=(54-d)*.5;
          a.x+=ux*gap;a.y+=uy*gap;b.x-=ux*gap;b.y-=uy*gap;
          const speed=Math.min(0,(a.vx-b.vx)*ux+(a.vy-b.vy)*uy)*.78;
          a.vx-=speed*ux;a.vy-=speed*uy;b.vx+=speed*ux;b.vy+=speed*uy;
        }
        const dist=Math.sqrt(b.x*b.x+b.y*b.y);
        if(dist>321){
          const u=b.x/dist,v=b.y/dist;
          b.x=u*321;b.y=v*321;
          const speed=Math.max(0,b.vx*u+b.vy*v)*1.7;
          b.vx-=speed*u;b.vy-=speed*v;
          if(b.y>260&&lift>.91)b.vy-=2.7;
        }
      });
    }
    for(let i=0;i<85;i++)step(i*20);
    const art=balls.map((_,i)=>{
      const sprite=document.createElement('canvas');
      sprite.width=sprite.height=58;
      const ctx=sprite.getContext('2d'),g=ctx.createRadialGradient(17,12,1,29,25,32);
      g.addColorStop(0,'#fffae7');g.addColorStop(.35,colors[i%colors.length]);g.addColorStop(.68,colors[i%colors.length]);g.addColorStop(1,'#0d0714');
      const disk=(r,fill)=>{ctx.beginPath();ctx.arc(29,29,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill()};
      disk(27,g);disk(16,'#fff0c8');
      ctx.font='bold '+(i===99?'16':'21')+'px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle='#130b00';ctx.fillText(String(i+1),29,30);
      return sprite;
    });
    let previous=-Infinity;
    function frame(time){
      if(time-previous>32){
        step(time);
        c.clearRect(0,0,720,720);
        balls.forEach((b,i)=>c.drawImage(art[i],b.x+331,b.y+331));
        previous=time;
      }
      if(!still)animation=requestAnimationFrame(frame);
    }
    frame(0);
  }
  function weightFields(row={},editing=false,index) {
    return `<form class="pr-weights ${editing?'pr-edit':''}" onsubmit="Precision.submit(event${editing?','+index:''})">
      ${['a','b'].map((key,i)=>`<label class="panel"><div>${label('Weight '+(i+1)+' (g)','الوزن '+(i+1)+' (غ)')}</div>
        <input required id="pr-${key}" value="${row[key]===undefined?'':esc(row[key])}" oninput="Precision.preview()" type="number" step="any" min="0" inputmode="decimal" placeholder="0.0">
      </label>`).join('')}
      <button id="pr-save" type="submit" disabled>${label('Save result','احفظ النتيجة')}</button>
    </form>`;
  }
  function queue(p) {
    return `<aside class="pr-order panel">
      <h3>${bi('Player order','ترتيب اللاعبين')}</h3>
      <ol>${p.order.map((x,j)=>`<li class="${j===p.index?'chosen':j<p.index?'done':''}"><span>${j+1}.</span><b>${esc(x.n)}</b><strong>${j===p.index?'▶':j<p.index?'✓':''}</strong></li>`).join('')}</ol>
      ${p.index>0&&p.phase==='play'?'<button class="quiet" onclick="Precision.undo()">'+bi('Undo','تراجع')+'</button>':''}
    </aside>`;
  }
  function round(p){
    return p.round ?
      '<div class="pr-round panel">'+label('Tiebreak '+p.round,'جولة فاصلة '+p.round)+'</div>':
      `<label class="pr-round panel">
        <span>${label('Round '+p.regular,'الجولة '+p.regular)}</span>
        ${p.regular<=p.plan?'/':''}
        <select onchange="Precision.plan(this.value)" aria-label="Planned rounds · عدد الجولات">
        ${Array.from({length:Math.max(p.regular,10,p.plan)},(_,i)=>`<option value="${i+1}" ${i+1===p.plan?'selected':''}>${i+1}</option>`).join('')}
        </select>
      </label>`;
  }
  function player(p) {
    return `<div class="pr-turn">${round(p)}
      <div class="pr-name panel">
        <small>${bi('Player','اللاعب')}</small>
        <b>${esc(p.order[p.index].n)}</b>
      </div>
    </div>`;
  }
  function splitBoard(p) {
    return `<div class="pr-split">
      ${player(p)}
      ${scale()}
      <div class="pr-result panel">
        <h3>${bi('Result','النتيجة')}</h3>
        <div>${label('Difference','فرق الوزن')}<b id="pr-diff">...</b></div>
        <div>${label('Relative error','الخطأ النسبي')}<b id="pr-err">...</b></div>
      </div>
      ${weightFields()}
    </div>`;
  }
  function timingBoard(p) {
    const row=p.phase==='result'?last():null;
    const halted=p.phase==='interrupted';
    const target=p.target;
    return `<div class="pr-timing">
      ${globe()}
      ${player(p)}
      <div class="pr-readouts">
        <div>
          <div>${label('Target time','الوقت المطلوب')}</div>
          <b class="pr-time">${target||'?'}<small> s</small></b>
        </div>
        <div class="panel">
          <div>${label(row?'Your time':'Current time','الوقت الحالي')}</div>
          <b class="pr-time">${row?row.actual.toFixed(2):'0.00'}<small> s</small></b>
        </div>
      </div>
      <div class="pr-action">
        ${halted?`<p>${bi('Timer interrupted','توقّف المؤقّت')}</p>
          <button onclick="Precision.retry()">${bi('Retry same ball','أعد المحاولة بالكرة نفسها')}</button>`:
        row?`<div class="pr-delta">${bi('Absolute error','الفرق المطلق')} <b>${row.error.toFixed(3)} s</b></div>
          <button id="pr-accept" onclick="Precision.accept()">${bi('Save & continue','احفظ وتابع')}</button>
          <button class="quiet" onclick="Precision.requestRetry()">${bi('Retry','إعادة')}</button>`:
        `<button id="pr-ball" ${p.phase==='play'?'':'disabled'} onclick="Precision.draw()">${bi('Draw a ball','اسحب كرة')}</button>
          <small>${bi('Then click anywhere to start and stop','ثم اضغط في أي مكان للبدء والتوقف')}</small>`}
      </div>
    </div>`;
  }
  function requestRetry(){
    confirmAction(bi('Discard this time and retry with the same target?','هل تريد إلغاء هذه النتيجة والمحاولة مجدداً مع نفس الهدف؟'),retry);
  }
  function review(p) {
    const groups=ranked();
    const tied=groups.some(g=>g.length>1);
    const recommended=s.config.tie==='extra'&&tied?'extra':(!p.round&&p.regular<p.plan?'regular':'end');
    const btn=(id,mode,en,ar)=>`<button id="${id}" class="${mode===recommended?'gold':''}" onclick="Precision.proceed('${mode}')">${bi(en,ar)}</button>`;
    let rank=1;
    return `<div class="pr-review">
      <div class="panel pr-table">
        <h3>${bi('Team averages','معدّلات الفرق')}</h3>
        <small>${bi('Lowest error wins','يفوز الفريق صاحب أقل فرق')}</small>
        ${groups.map(group=>{
          const place=rank;
          rank+=group.length;
          return group.map(i=>{
            const rows=s.stats[page].filter(x=>x.i===i);
            const latest=rows[rows.length-1].round;
            return `<div class="pr-rank ${group.length>1?'pr-tied':''}"><span>${place}</span><b>${team(i)}</b>
              <div>${latest>0?'<small>'+bi('Tiebreak','فاصلة')+' '+latest+'</small>':''}
              ${mean(i,latest).toFixed(4)}${unit()}</div></div>`;
          }).join('');
        }).join('')}
      </div>
      <div class="pr-options">
        <h3>${p.round?bi('Tiebreak','الجولة الفاصلة')+' '+p.round:
          bi('Round complete','انتهت الجولة')+' '+p.regular}</h3>
        ${tied?'<p>'+bi('Tied teams can share the points for their places or play again.','يمكن للفرق المتعادلة تقاسم نقاط المراكز أو اللعب من جديد.')+'</p>':''}
        ${!p.round?btn('pr-continue','regular','Another full round','جولة أخرى للجميع'):''}
        ${tied?btn('pr-extra','extra','Tied teams only','جولة للفرق المتعادلة فقط'):''}
        ${btn('pr-finish','end',tied?'Share points & finish':'Finish game',tied?'تقاسم النقاط وإنهاء اللعبة':'إنهاء اللعبة')}
      </div>
      <div class="panel pr-table">
        <h3>${bi('Attempts','المحاولات')}</h3>
        ${s.stats[page].map((row,i)=>row.round===p.round?`
          <div class="pr-attempt">
            <span>${row.regular}</span>
            <b>${esc(row.n)}</b>
            <span>${page==='split'?short(row.a)+' / '+short(row.b)+' g':row.actual.toFixed(3)+' / '+row.target+' s'}</span>
            ${page==='split'?'<button class="quiet" onclick="Precision.correct('+i+')">'+bi('Edit','عدّل')+'</button>':''}
          </div>`:'').join('')}
      </div>
    </div>`;
  }
  function view(){
    const p=init();
    const done=p.phase==='review';
    const active=page==='timing'&&p.phase==='running'&&started==null;
    if(active)afterLoad();
    return `<div class="pr-game ${done?'pr-done':''}">
      ${done?'':queue(p)}
      <section>
        <h2>${title()}</h2>
        ${done?review(p):page==='split'?splitBoard(p):timingBoard(p)}
      </section>
    </div>`;
  }
  function mount(){
    if(page==='timing'&&s.timing.phase==='ready')counter(s.timing);
    else mix();
    const current=document.querySelector('.pr-order .chosen');
    if(current)current.parentElement.scrollTop=Math.max(0,current.offsetTop-current.parentElement.clientHeight*.65);
  }
  function valid(p,state) {
    const positive=n=>Number.isSafeInteger(n)&&n>=1;
    const active=p.groups.flat().filter(i=>Number.isInteger(i)&&i>=0&&i<state.teams.length);
    const timing=p===state.timing;
    if(!Array.isArray(p.groups)||!p.groups.every(g=>Array.isArray(g)&&g.length>0)||
       active.length!==state.teams.length||new Set(active).size!==active.length||
       !positive(p.regular)||!positive(p.plan)||!Number.isSafeInteger(p.round)||p.round<0||
       !Array.isArray(p.order)||!p.order.length||!p.order.every(x=>Number.isInteger(x.i)&&state.teams[x.i]?.includes(x.n))||
       !Number.isInteger(p.index)||p.index<0||p.index>p.order.length||
       (p.index===p.order.length)!==(p.phase==='review'))return false;
    if(p.phase==='play'||p.phase==='review')return p.target===null;
    if(!timing||!['ready','running','interrupted','result'].includes(p.phase))return false;
    return positive(p.target)&&p.target<=100;
  }
  return {view,mount,leave,valid,afterLoad,draw,submit,preview,correct,proceed,undo,accept,retry,requestRetry,plan};
})();
