/* A rack belongs to the team defending it. Scores always count the other rack. */
window.Pong = (() => {
  const title = () => bi("Fear Pong", "تحدّي الكاسات");
  const heading = () => bi("Tournament bracket", "جدول المباريات");
  const face = heads => heads ? bi("Heads", "طرّة") : bi("Tails", "نقشة");
  const inGame = () => page === 'pong' && sub === 'game' && !s.results.pong && !busy;
  let compact = false;

  function newRound(round = 0) {
    return {round, racks:[[], []], index:[0, 0], count:0, turn:0, coin:null, rebut:false, winner:null};
  }

  function start() {
    const ids = shuffle(s.teams.map((_, i) => i));
    if (ids.length < 2 || s.teams.some(t => !t.length)) return;
    const matches = [];
    if (ids.length === 4) {
      matches.push(ids.slice(0, 2), ids.slice(2), [null, null], [null, null]);
    } else {
      ids.forEach((id, i) => ids.slice(i + 1).forEach(op => matches.push([id, op])));
    }
    s.pong = {matches, done:[], current:newRound(), undo:null, groups:null};
    record('pong', 'fixtures', {seeding:ids});
  }

  function matchName(m) {
    if (s.teams.length !== 4) return bi('Match ' + (m+1), 'المباراة ' + (m+1));
    return m < 2 ? bi('Semifinal ' + (m+1), 'نصف النهائي ' + (m+1))
      : m === 2 ? bi('3rd place', 'المركز الثالث') : bi('Final', 'النهائي');
  }

  const sides = p => p.matches[p.done.length];
  const playerName = (p, side) => s.teams[sides(p)[side]][p.current.index[side]];
  const scores = m => [m.racks[1].length, m.racks[0].length];

  function toss() {
    const p = s.pong, m = p?.current;
    if (!inGame() || !m || m.coin !== null || !$('fpHeads')) return;
    const called = Number($('fpHeads').value);
    const heads = rand(2) === 0;
    m.turn = heads ? called : 1 - called;
    m.coin = {heads, called};
    m.index = sides(p).map(id => rand(s.teams[id].length));
    p.undo = null;
    const id = sides(p)[m.turn];
    const name = esc(playerName(p,m.turn));
    record('pong', 'coin', {match:p.done.length, round:m.round, heads, headsTeam:sides(p)[called],
      startingTeam:id, players:sides(p).map((_,i)=>playerName(p,i))});
    $('fpHeads').disabled = true;
    $('fpToss').disabled = true;
    $('fpRotor').style.setProperty('--fp-end', heads?'1080deg':'1260deg');
    $('fpRotor').classList.add('fp-flipping');
    sound('flip');
    freeze(2110, () => {
      if (s.pong !== p || page !== 'pong') return;
      render();
      sound('win');
      modal(`<div class="fp-verdict">${coin(heads, true)}
        <h3>${face(heads)}</h3>
        <div>${bi('Toss winner','الفائز بالقرعة')}</div><h2>${team(id)}</h2>
        <div>${bi('First throw','الرمية الأولى')}</div><strong>${name}</strong>
        <button class="gold" onclick="closeModal()">${bi('Start playing','ابدأ اللعب')}</button></div>`);
    });
  }

  function shoot(cup, defender) {
    const p = s.pong, m = p?.current;
    if (!inGame() || !m?.coin || m.winner !== null) return;
    const t = m.turn, opp = 1 - t, ids = sides(p), id = ids[t];
    const hit = cup !== null;
    if (hit && (defender !== opp || !Number.isInteger(cup) || cup < 1 || cup > 10 || m.racks[opp].includes(cup))) return;
    p.undo = JSON.parse(JSON.stringify(m));
    const shot = {i:id, n:playerName(p,t), round:m.round, match:p.done.length, hit, cup, rebuttal:m.rebut, winning:false};
    const log = s.stats.pong;
    log.push(shot);
    if (hit) m.racks[opp].push(cup);
    m.count++;
    m.index[t] = (m.index[t] + 1) % s.teams[id].length;
    m.turn = opp;
    if (m.rebut) {
      if (hit) p.current = newRound(m.round+1);
      else {
        m.winner = ids[opp];
        log[log.length-2].winning = true;
      }
    } else if (m.racks[opp].length === 10) {
      if (m.racks[t].length === 9) m.rebut = true;
      else {
        m.winner = id;
        shot.winning = true;
      }
    }
    record('pong', 'throw', {...shot});
    if (hit) $('fpCup'+opp+'_'+cup)?.classList.add('fp-sunk');
    sound(hit ? 'tap' : 'miss');
    freeze(300, () => {
      if (p !== s.pong || page !== 'pong') return;
      render();
      if (m.winner !== null) { sound('win'); confetti(); }
      else if (p.current !== m) toast(bi('Rebuttal made! Replay with ten cups.', 'نجحت الرمية الأخيرة! نعيد اللعب بعشر كاسات.'));
      else if (m.rebut) toast(bi('One last throw to equalize!', 'رمية أخيرة للتعادل!'));
    });
  }

  function undo() {
    const p = s.pong;
    if (!inGame() || !p?.undo || !s.stats.pong.length) return;
    const shot = s.stats.pong.pop();
    if (shot.rebuttal && !shot.hit) s.stats.pong[s.stats.pong.length-1].winning = false;
    p.current = p.undo;
    p.undo = null;
    record('pong','undo', {shot});
    render();
  }

  function next() {
    const p = s.pong, m = p?.current;
    if (!inGame() || !m || m.winner === null) return;
    const id = p.done.length;
    const loser = sides(p).find(x => x !== m.winner);
    const result = {winner:m.winner, loser, scores:scores(m), rounds:m.round+1};
    p.done.push(result);
    p.undo = null;
    if (s.teams.length === 4 && id < 2) {
      p.matches[2][id] = loser;
      p.matches[3][id] = m.winner;
    }
    if (p.done.length < p.matches.length) p.current = newRound();
    else {
      p.current = null;
      if (s.teams.length === 4) {
        const [,, bronze, gold] = p.done;
        p.groups = [gold.winner, gold.loser, bronze.winner, bronze.loser].map(x => [x]);
      } else {
        const wins = s.teams.map((_,i) => p.done.filter(d => d.winner === i).length);
        p.groups = [...new Set(wins)].sort((a,b) => b-a).map(n => wins.flatMap((w,i) => w===n ? [i] : []));
      }
    }
    record('pong','match complete', {match:id,...result});
    resolve(p);
  }

  function resolve(p) {
    if (p.groups && p.groups.every(g => g.length === 1)) finish('pong',p.groups);
    else render();
  }

  function breakTie(id) {
    const p = s.pong, g = p?.groups?.find(group => group.length > 1);
    if (!inGame() || !g?.includes(id)) return;
    confirmAction(`<h3>${team(id)}</h3>${bi('Confirm playoff winner?', 'تأكيد الفائز بالمباراة الفاصلة؟')}`, () => {
      if (p !== s.pong || !p.groups.includes(g) || s.results.pong) return;
      p.groups.splice(p.groups.indexOf(g), 1, [id], g.filter(i => i !== id));
      record('pong', 'playoff', {teams:g, winner:id});
      resolve(p);
    });
  }

  function bracket(p, expanded = false) {
    const four = s.teams.length === 4;
    const fixtures = p.matches.map((pair,j) => {
      const current = j === p.done.length, m = current ? p.current : p.done[j];
      const tally = current ? scores(m) : m?.scores;
      const body = pair.map((id,k) => {
        const won = id !== null && m?.winner === id;
        const placeholder = j === 3 ? bi('Winner '+(k+1),'فائز '+(k+1)) : bi('Loser '+(k+1),'خاسر '+(k+1));
        return `<div class="fp-row ${won ? 'fp-won':''} ${current && m.coin && m.winner===null && m.turn===k?'fp-up':''}">
          <span>${id === null ? placeholder : team(id)}</span><b>${won?'✓ ':''}${tally?.[k]??''}</b></div>`;
      }).join('');
      return `<div ${current&&!expanded?'id="fpCurrent"':''} class="fp-fixture ${current?'fp-live':''}"><div>${matchName(j)}</div>${body}</div>`;
    }).join('');
    return `<section class="fp-bracket ${expanded?'fp-large':'panel'}">
      <div class="fp-cap"><h3>${four? heading(): bi('Round robin','دوري من مرحلة واحدة')}</h3>
      ${expanded?'':`<button class="bare" onclick="Pong.expand()" aria-label="Expand · تكبير">⤢</button>
        <button class="bare" onclick="Pong.toggle()" aria-label="Collapse · تصغير">‹</button>`}</div>
      <div class="fp-fixtures ${four?'fp-four':''}">
      ${four?`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M47 25 H53 M47 75 H53 M50 25 V75" fill="none" stroke="#f4d493" stroke-width=".34"/>
        <circle cx="50" cy="25" r=".75" fill="#ffe1a0"/><circle cx="50" cy="75" r=".75" fill="#ffe1a0"/></svg>`:''}
      ${fixtures}</div></section>`;
  }

  function rack(p, side) {
    const teamId = sides(p)[side], m = p.current;
    const active = m.coin && m.turn !== side && m.winner === null;
    let card = '';
    for (let row=1, k=1; row<=4; row++) {
      let line = '';
      for(let j=0; j<row; j++,k++) {
        const sunk = m.racks[side].includes(k);
        const label = `Cup ${k} · الكاسة ${k}`;
        line += `<button id="fpCup${side}_${k}" aria-label="${label}" ${!active || sunk?'disabled':''}
          class="bare fp-cup ${sunk?'fp-empty':''}" onclick="Pong.shoot(${k},${side})"><i></i></button>`;
      }
      card += `<div>${line}</div>`;
    }
    return `<section class="fp-team ${active?'fp-target':''}"><div class="fp-teamname">${team(teamId)}</div>
      <div class="fp-rack">${card}</div>
      <div class="fp-left"><b>${10-m.racks[side].length}</b> ${bi('cups left','كاسات باقية')}</div></section>`;
  }

  function coin(heads = true, settled = false) {
    return `<div class="fp-coin"><div class="fp-rotor" ${settled?'':'id="fpRotor"'} style="transform:rotateY(${heads?0:180}deg)">
      <div class="fp-face"><b>Heads</b><span lang="ar">طرّة</span></div>
      <div class="fp-face fp-back"><b>Tails</b><span lang="ar">نقشة</span></div></div></div>`;
  }

  function controls(p) {
    const m = p.current;
    const back = `<button class="quiet fp-undo" onclick="Pong.undo()" ${p.undo?'':'disabled'}>↶ ${bi('Undo','تراجع')}</button>`;
    if (m.winner !== null) {
      return `<h3>${bi('Match winner','الفائز بالمباراة')}</h3><div class="fp-name">${team(m.winner)}</div>
        <div class="fp-match-score">${scores(m).join(' : ')}</div>
        <button class="gold" onclick="Pong.next()">${p.done.length+1===p.matches.length ? bi('Confirm results','تأكيد النتائج'): bi('Next match','المباراة التالية')}</button>${back}`;
    }
    if (m.coin === null) {
      return `${coin()}
        <select id="fpHeads" aria-label="Choose who calls heads · اختر فريق الطرّة">
        ${sides(p).map((i,k)=>`<option value="${k}">${team(i)} (Heads · طرّة)</option>`).join('')}</select>
        <button class="gold" id="fpToss" onclick="Pong.toss()">${bi('Flip coin','ارمِ العملة')}</button>${p.undo?back:''}`;
    }
    return `<div class="fp-turn-label ${m.rebut?'fp-rebut':''}">${m.rebut ? bi('Rebuttal!','فرصة أخيرة!') : bi('Current player','دور اللاعب')}</div>
      <div class="fp-name">${esc(playerName(p,m.turn))}</div>
      <strong>${bi('Throw #'+(m.count+1),'الرمية '+(m.count+1))}</strong>
      <div class="fp-instruction">${m.turn===0?'':'◀ '}${bi('Select a cup','اختر الكاسة')}${m.turn===0?' ▶':''}</div>
      <button class="red fp-miss" onclick="Pong.shoot(null)">✕ ${bi('Miss','أخطأ')}</button>${back}`;
  }

  function view() {
    if (!s.pong) start();
    const p = s.pong;
    if (!p) return '<div>'+bi('Complete the team draw','أكمل القرعة')+'</div>';
    const m = p.current;
    const match = matchName(p.done.length);
    const tie = p.groups?.find(g => g.length>1);
    const play = m ? `<div class="fp-match">${match} ${m.round?' · '+bi('Replay '+m.round,'إعادة '+m.round):''}</div>
      <div class="fp-table">${rack(p,0)}<section class="fp-center">${controls(p)}</section>${rack(p,1)}</div>`
      : `<div class="fp-playoff"><h3>${bi('Playoff','مباراة فاصلة')}</h3>
        <p>${bi('Play a physical tiebreaker and select the winner.', 'العبوا جولة فاصلة واختاروا الفائز.')}</p>
        ${(tie||[]).map(id=>`<button onclick="Pong.breakTie(${id})">${team(id)}</button>`).join('')}</div>`;
    return `<div class="fp-root ${compact?'fp-compact':''}">
      ${compact?`<button class="quiet fp-restore" onclick="Pong.toggle()">${heading()} ›</button>`:bracket(p)}
      <div class="fp-game"><h2>${title()}</h2>${play}</div></div>`;
  }

  function mount() {
    const current = $('fpCurrent');
    if (current && s.teams.length!==4) {
      const grid=current.parentElement;
      grid.scrollTop=current.getBoundingClientRect().top-grid.getBoundingClientRect().top+grid.scrollTop;
    }
  }

  function valid(p, state) {
    const n = state.teams.length;
    const id = x => Number.isInteger(x) && x >= 0 && x < n;
    if (!Array.isArray(p.matches) || !Array.isArray(p.done) || p.matches.length !== (n===4?4:n*(n-1)/2) ||
        p.done.length>p.matches.length || p.matches.some((pair,i)=>!Array.isArray(pair) || pair.length!==2 ||
        pair.some((x,k)=>!id(x) && !(x===null && n===4 && i>=2 && k>=p.done.length)))) return false;
    const count = x => Number.isInteger(x) && x >= 0;
    if (p.done.some((d,i)=>!p.matches[i].includes(d.winner) || !p.matches[i].includes(d.loser) ||
        d.winner===d.loser || !Array.isArray(d.scores) || d.scores.length!==2 || !d.scores.every(x=>count(x)&&x<=10))) return false;
    if (p.done.length===p.matches.length) {
      if (!Array.isArray(p.groups) || p.groups.some(g=>!Array.isArray(g)||!g.length)) return false;
      const teams = p.groups.flat();
      return teams.length===n && teams.every(id) && new Set(teams).size===n;
    }
    const ok = m => m && (m.turn===0||m.turn===1) && count(m.round) && count(m.count) &&
      Array.isArray(m.racks) && m.racks.length===2 && m.racks.every(r=>Array.isArray(r) && new Set(r).size===r.length && r.every(x=>count(x)&&x>0&&x<=10)) &&
      Array.isArray(m.index) && m.index.length===2 && m.index.every((x,j)=>count(x)&&x<state.teams[sides(p)[j]].length) &&
      (m.winner===null || sides(p).includes(m.winner)) && (m.coin===null || typeof m.coin?.heads==='boolean') &&
      (!m.rebut || state.stats.pong.length>0);
    return ok(p.current) && (!p.undo || ok(p.undo));
  }

  return {view, mount, toss, shoot, undo, next, breakTie, valid,
    toggle(){ if(inGame()){ compact=!compact; render(); } },
    expand(){ if(inGame()) modal(bracket(s.pong,true)); }
  };
})();
