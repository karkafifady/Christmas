/* Local host mode. Audio bytes only live in this tab, never in tournament backups. */
window.Music = (() => {
  const files = new Map()
  let ctx, decoded, decodedFile, source, animation, generation = 0, pending = false, catalogAttempted = false
  const indices = () => s.teams.map((_, i) => i)
  const title = filename => s.song?.titles?.[filename] || filename.replace(/\.[^.]+$/, '')
  const pathFor = name => {const path=s.song?.sources?.[name];return typeof path==='string' && /^songs\/audio\/[a-f0-9]{24}\.(mp3|wav|m4a|aac|ogg|flac|webm)$/.test(path)?path:null}
  const available = name => files.has(name)||pathFor(name)
  const fresh = () => ({
    library: [], used: [], scores: indices().map(() => 0), groups: [indices()],
    active: indices(), rounds: [], phase: 'idle', answers: {}, intervals: [], current: null, plan: s.config.questions
  })
  const plan = m => m.plan ?? s.config.questions
  const over = m => m.rounds.length >= plan(m)
  const done = m => over(m) && m.groups.every(g => g.length === 1)
  const awaiting = (m, i) => m.active.includes(i) && !Object.prototype.hasOwnProperty.call(m.answers, i)
  const performer = (m, i) => {
    const n = m.rounds.filter(r => r.active.includes(i)).length
    return s.teams[i][n % s.teams[i].length]
  }
  const clock = t => Math.floor(t / 60) + ':' + String(Math.floor(t % 60)).padStart(2, '0')
  const last = m => m.intervals[m.intervals.length - 1]
  function waveform(samples) {
    const bars = 120
    return Array.from({length: bars}, (_, k) => {
      let h = .07 + Math.abs(Math.cos(k * 12.64) * Math.sin(k * 3.6) * Math.sin(k * .43)) * .4
      h += Math.max(0, 1 - Math.abs(50 - k) / 18) * (.5 * Math.abs(Math.sin(k * 4.93)))
      if (samples) {
        h = .025
        const a = Math.floor(samples.length * k / bars)
        const b = Math.floor(samples.length * (k + 1) / bars)
        for (let i = a; i < b; i += 5) h = Math.max(h, Math.abs(samples[i]))
      }
      h = Math.min(1, h) * 92
      return '<rect width="2.7" rx="1.3" x="' + (k * 5 + 1) + '" y="' + (50 - h / 2) + '" height="' + h + '"/>'
    }).join('')
  }
  function headphones() {
    return `<svg class="mu-cans" aria-hidden="true" viewBox="0 0 240 110">
      <defs>
        <linearGradient id="mu-band"><stop stop-color="#22150c"/><stop offset=".17" stop-color="#be7834"/><stop offset=".32" stop-color="#ffe277"/><stop offset=".58" stop-color="#654021"/><stop offset=".9" stop-color="#eeb43d"/><stop offset="1" stop-color="#4f2a0a"/></linearGradient>
        <radialGradient id="mu-ear" cx=".28" cy=".2" r=".74"><stop stop-color="#6c6661"/><stop offset=".43" stop-color="#312d2f"/><stop offset="1" stop-color="#100f14"/></radialGradient>
      </defs>
      ${Array.from({length:11}, (_, k) => {
        const h = [26,35,22,47,38,61,44,34,41,25,15][k]
        return `<rect x="${124 + k * 9}" y="${104 - h}" width="6" height="${h}" rx="1" fill="${k % 3 ? '#cd2e27' : '#f7be43'}"/>`
      }).join('')}
      <g transform="rotate(-13 78 71)">
        <path d="M29 79 C15 -6 141 -10 133 77" stroke="url(#mu-band)" stroke-width="16" stroke-linecap="round" fill="none"/>
        <path d="M30 71 C26 -5 134 -4 131 71" stroke="#262126" stroke-width="12" stroke-linecap="round" fill="none"/>
        ${[1,-1].map(d => `<g transform="translate(${81-d*43} 77) rotate(${-18*d}) scale(${d} 1)">
          <rect x="-16" y="-25" width="32" height="53" rx="14" fill="url(#mu-band)" stroke="#100d0b"/>
          <rect x="4" y="-30" width="24" height="63" rx="12" fill="url(#mu-ear)" stroke="#100d0b"/>
          <ellipse cx="-8" cy="0" rx="12" ry="27" fill="url(#mu-ear)"/><ellipse cx="-13" cy="0" rx="5" ry="12" fill="url(#mu-band)"/>
        </g>`).join('')}
      </g></svg>`
  }

  const authorized=()=>window.Cloud?.canAccessSongs?.()===true;
  function lockedView(){return '<div class="state-empty"><h2>'+bi('Reversed Song','الأغنية بالمقلوب')+'</h2><p>'+bi('The song library is available only to signed-in hosts.','مكتبة الأغاني متاحة للمضيف بعد تسجيل الدخول فقط.')+'</p><button class="gold" onclick="Cloud.open()">'+bi('Host sign-in','تسجيل دخول المضيف')+'</button></div>'}
  function view() {
    if(!authorized())return lockedView();
    const m = s.song || fresh()
    const reveal = m.phase === 'reveal'
    const waiting = m.phase === 'guess'
    const retry = m.phase === 'retry'
    const missing = m.library.length && m.library.some(name => !available(name))
    const noNext = !waiting && !retry && m.used.length === m.library.length
    const action = waiting ? bi('Replay', 'إعادة المقطع') : retry ? bi('New clip','مقطع جديد') :
      reveal ? bi('Next song','الأغنية التالية') : bi('Play reversed','شغّل بالمقلوب')
    const question = m.rounds.length + (reveal ? 0 : 1)
    const length = last(m) ? (last(m)[1] - last(m)[0]) / m.rate : 0
    const status = reveal ? esc(title(m.current)) :
      waiting ? bi('Waiting for answers','بانتظار الإجابات') + ' ' + Object.keys(m.answers).length + ' / ' + m.active.length :
      retry ? bi('No correct guesses. Try another clip.','لم يصب أحد. جرّبوا مقطعًا آخر.') :
      missing ? bi('Reselect your audio files','اختر ملفاتك الصوتية من جديد') :
      !m.library.length ? bi('Add songs from this device','أضف أغانٍ من هذا الجهاز') :
      bi('Ready to play','جاهزون للعب')
    const rows = (reveal ? m.rounds[m.rounds.length - 1].active : m.active).map(i => {
      const guessed = Object.prototype.hasOwnProperty.call(m.answers, i)
      const right = reveal && m.answers[i].name === m.current
      const canGuess = waiting && !guessed
      return `<button class="bare mu-team" ${canGuess ? 'onclick="Music.choose('+i+')"' : 'disabled'}>
        <span><strong>${team(i)}</strong>${reveal ? '<small>' + esc(title(m.answers[i].name)) + '</small>' : ''}</span>
        <b>${m.scores[i]}</b><span class="mu-symbol ${reveal && !right ? 'bad' : guessed ? 'good' : ''}">${reveal && !right ? '×' : guessed ? '✓' : canGuess ? '›' : '○'}</span>
      </button>`
    }).join('')
    const add = bi('Add songs','أضف أغانٍ')
    return `<div class="mu">
      <aside class="mu-library">
        <div class="panel mu-info">
          <h3>${question > plan(m) ? bi('Tie-break','كسر التعادل') : bi('Song','الأغنية')}</h3>
          <strong>${question > plan(m) ? question - plan(m) : question + ' / ' + plan(m)}</strong>
          <hr>
          <h3>${bi('Clip','المقطع')}</h3>
          <strong>${m.intervals.length || 1}</strong>
        </div>
        <input hidden type="file" id="song-files" accept="audio/*" multiple onchange="Music.add(this.files)">
        <button class="quiet mu-load" onclick="$('song-files').click()">${add} (${m.library.length})</button>
        <a class="quiet mu-load" href="songs.html">${bi('Song library','مكتبة الأغاني')}</a>
        <button class="quiet mu-load" onclick="Music.loadPublished()">${bi('Load published songs','تحميل الأغاني المنشورة')}</button>
        ${headphones()}
      </aside>
      <section class="mu-center">
        <h2>${bi('Reversed Song','الأغنية بالمقلوب')}</h2>
        <div class="mu-deck">
          <button class="bare mu-play" id="music-play" aria-label="Play or stop / تشغيل أو إيقاف" onclick="Music.play()" ${done(m) ? 'disabled' : ''}><span></span></button>
          <div class="mu-signal">
            <svg viewBox="0 0 600 100" preserveAspectRatio="none" aria-hidden="true"><path d="M0 50h600" stroke="currentColor" stroke-width="1.5"/><g id="mu-wave">${waveform()}</g></svg>
            <div class="mu-time"><span id="mu-elapsed">0:00</span><meter id="mu-progress" min="0" max="1" value="0"></meter><span id="mu-total">${clock(length)}</span></div>
          </div>
        </div>
        <div class="mu-status" aria-live="polite">${status}</div>
        <div class="mu-actions">
          ${reveal ? `<button class="quiet" onclick="Music.play(true)">${bi('Original','المقطع الأصلي')}</button>` : ''}
          ${done(m) ? `<button class="gold" onclick="Music.complete()">${bi('See results','عرض النتائج')}</button>` :
            `<button id="mu-next" onclick="Music.play(false,true)">${missing ? bi('Reselect songs','أعد اختيار الأغاني') : noNext ? add : action}</button>`}
        </div>
      </section>
      <aside class="panel mu-answers"><h3>${bi('Submissions','الإجابات')}</h3>
        <div class="mu-rows">${rows}</div>
        <small id="mu-phone-count"></small><small>${bi('Manual entry','إدخال يدوي')}</small><div class="mu-phone-actions"><button class="quiet" onclick="Cloud.open()">${bi('Phones / QR','الهواتف')}</button><button onclick="Cloud.collect()" ${waiting?'':'disabled'}>${bi('Load phone answers','تحميل الإجابات')}</button></div>
      </aside>
    </div>`
  }

  function mount(){
    if(!authorized())return;
    window.Cloud?.phoneStatus?.()
    if(!demo&&!catalogAttempted&&!s.song?.library.length){catalogAttempted=true;loadPublished(true)}
  }
  async function loadPublished(automatic=false){
    if(!authorized())return;
    const state=s, before=s.song;
    if(pending||before && before.phase!=='idle'){
      if(!automatic)toast(bi('Reset Reversed Song to refresh its catalog','أعد لعبة الأغنية لتحديث القائمة'));return
    }
    try{
      const api=await import('./song-catalog.mjs?v=3.3.1');
      if(!authorized()||s!==state||s.song!==before)return;
      const entries=await api.publishedSongs();
      if(!authorized()||s!==state||s.song!==before||page!=='song'||sub!=='game'||pending||before && before.phase!=='idle')return;
      if(!entries.length&&!before){if(!automatic)toast(bi('No published songs yet','لا توجد أغانٍ منشورة بعد'));return}
      const m=s.song??=fresh();m.titles??={};m.sources??={};
      if(m.phase==='idle'){const live=new Set(entries.map(api.songKey));m.library=m.library.filter(key=>!Object.hasOwn(m.sources,key)||live.has(key));for(const key of Object.keys(m.sources)){if(!live.has(key)){delete m.sources[key];delete m.titles[key];files.delete(key)}}}
      for(const entry of entries){const key=api.songKey(entry);if(!m.library.includes(key))m.library.push(key);m.titles[key]=api.displayTitle(entry);m.sources[key]=entry.path}
      record('song','library',{count:m.library.length});render()
      if(!automatic)toast(bi(entries.length+' published songs loaded','تم تحميل '+entries.length+' أغنية'));
    }catch(e){if(!automatic)toast(bi('Cannot load song library','تعذر تحميل مكتبة الأغاني'))}
  }
  function add(selection) {
    if(!authorized())return;
    if (!selection?.length || pending) return
    const m = s.song ??= fresh()
    for (const file of selection) {
      if (!file.name) continue
      if (!m.library.includes(file.name)) m.library.push(file.name)
      files.set(file.name, file)
    }
    record('song','library',{count:m.library.length})
    render()
  }
  function stop() {
    if (source) {
      source.onended = null
      source.stop()
      source.disconnect()
      source = null
    }
    cancelAnimationFrame(animation)
    $('music-play')?.classList.remove('playing')
  }
  function leave() {
    generation++
    pending = false
    stop()
  }
  function afterReset(game) {
    if (!game || game === 'song' || game === 'all') {
      leave()
      catalogAttempted=false
      files.clear()
      decoded = decodedFile = null
    }
  }

  // Intervals are disjoint, half-open sample ranges. Pick sufficiently long gaps first.
  function sampleRange(intervals, length, rate) {
    let edge = 0
    const gaps = []
    for (const [a,b] of [...intervals].sort((x,y) => x[0] - y[0])) {
      if (edge < a) gaps.push([edge,a])
      edge = b
    }
    if (edge < length) gaps.push([edge,length])
    const full = gaps.filter(([a,b]) => b - a >= 5*rate)
    const available = full.length ? full : gaps
    const [a,b] = available[rand(available.length)]
    const n = Math.min(b-a, Math.round((5 + rand(5001)/1000) * rate))
    const from = a + rand(b - a - n + 1)
    return [from, from + n]
  }
  async function play(original = false, force = false) {
    if(!authorized())return;
    if (busy || pending || page !== 'song') return
    if (source) {
      stop()
      if (!original && !force) return
    }
    const m = s.song
    if (!m || !m.library.length || m.library.some(name => !available(name))) return $('song-files').click()
    if (original && m.phase !== 'reveal' || !original && done(m)) return
    const freshSong = !original && (m.phase === 'idle' || m.phase === 'reveal')
    const unused = m.library.filter(name => !m.used.includes(name))
    if (freshSong && !unused.length) return $('song-files').click()
    const name = freshSong ? unused[rand(unused.length)] : m.current
    let file = files.get(name)
    pending = true
    const id = generation
    try {
      ctx ??= new AudioContext()
      await ctx.resume()
      if(!authorized()||id!==generation||s.song!==m)return
      if(!file){
        const path=pathFor(name);if(!path)throw Error('Missing audio')
        const response=await fetch(new URL(path,location.href));if(!response.ok)throw Error('Audio unavailable')
        file=await response.blob();if(!authorized()||id!==generation||s.song!==m)return;files.set(name,file)
      }
      if (decodedFile !== file) {
        const audio = await ctx.decodeAudioData(await file.arrayBuffer())
        if (!authorized() || id !== generation || s.song !== m) return
        decoded = audio
        decodedFile = file
      }
      if (!authorized() || id !== generation || s.song !== m) return
      const intervals = freshSong ? [] : m.intervals
      if (!freshSong && (decoded.length !== m.length || decoded.sampleRate !== m.rate)) throw Error('Audio mismatch')
      const next = !original && m.phase !== 'guess'
      const [a,b] = next ? sampleRange(intervals,decoded.length,decoded.sampleRate) : last(m)
      const clip = ctx.createBuffer(decoded.numberOfChannels,b - a,decoded.sampleRate)
      for (let ch = 0; ch < clip.numberOfChannels; ch++) {
        const input = decoded.getChannelData(ch)
        const output = clip.getChannelData(ch)
        for (let k = 0; k < b-a; k++) output[k] = input[original ? a+k : b-1-k]
      }
      if (next) {
        if (freshSong) {
          m.used.push(name)
          m.current = name
          m.intervals = []
          m.length = decoded.length
          m.rate = decoded.sampleRate
        }
        m.intervals.push([a,b])
        m.phase = 'guess'
        m.answers = {}
        m.started = Date.now()
        m.cloudClip = 'c'+Array.from(crypto.getRandomValues(new Uint8Array(12)),v=>v.toString(16).padStart(2,'0')).join('')
        record('song','clip',{clip:m.intervals.length,question:m.rounds.length+1})
        render()
      }
      source = ctx.createBufferSource()
      source.buffer = clip
      const gain = ctx.createGain()
      gain.gain.value = s.config.volume ?? .65
      source.connect(gain).connect(ctx.destination)
      const start = ctx.currentTime
      $('mu-wave').innerHTML = waveform(clip.getChannelData(0))
      $('mu-total').textContent = clock(clip.duration)
      $('music-play').classList.add('playing')
      const update = () => {
        const t = Math.min(ctx.currentTime - start,clip.duration)
        $('mu-progress').value = t / clip.duration
        $('mu-elapsed').textContent = clock(t)
        if (t < clip.duration) animation = requestAnimationFrame(update)
      }
      source.onended = () => { update(); stop() }
      source.start()
      update()
    } catch (e) {
      if (s.song === m && page === 'song') {
        stop()
        toast(bi('Check the audio format and reselect the same files','تحقّق من صيغة الصوت وأعد اختيار الملفات نفسها'))
      }
    } finally {
      if (id === generation) pending = false
    }
  }
  function choose(i) {
    if(!authorized())return;
    const m = s.song
    if (pending || m?.phase !== 'guess' || !awaiting(m,i)) return
    modal(`<div class="mu-pick">
      <h2>${team(i)}</h2>
      <p>${bi('Answering player','المجيب')} • ${esc(performer(m,i))}</p>
      <select aria-label="Song / أغنية" id="guess${i}"><option value="">${bi('Choose a song','اختر أغنية')}</option>
      ${m.library.map((name,j) => `<option value="${j}">${esc(title(name))}</option>`).join('')}</select>
      <button onclick="Music.submit(${i})">${bi('Lock answer','تثبيت الإجابة')}</button>
      </div>`)
  }

  function submit(i) {
    if(!authorized())return;
    const m = s.song
    const index = $('guess'+i)?.value
    if (!index || !m?.library[index] || m.phase !== 'guess' || !awaiting(m,i)) return
    closeModal()
    accept(i,Number(index),Math.max(0,Date.now()-m.started))
  }
  function acceptRemote(i,index,ms,id){
    if(!authorized())return;
    if(!window.CloudModel||CloudModel.clipId(s.song)!==id)return;
    accept(i,index,ms);
  }
  function accept(i,index,ms){
    const m=s.song;if(!m?.library[index]||m.phase!=='guess'||!awaiting(m,i))return;
    m.answers[i] = {name:m.library[index], ms:Math.max(0,Math.min(Number(ms)||0,Date.now()-m.started))}
    if (m.active.some(j => awaiting(m,j))) {
      record('song','locked',{i})
      render()
      return
    }
    const winners = m.active.filter(j => m.answers[j].name === m.current)
    const exhausted = m.intervals.reduce((sum,[a,b]) => sum + b - a,0) === m.length
    const question = m.rounds.length + 1
    for (const j of m.active) {
      s.stats.song.push({
        n:performer(m,j), i:j, round:Math.max(0,question - plan(m)), question,
        clip:m.intervals.length, correct:winners.includes(j), ms:m.answers[j].ms, answer:title(m.answers[j].name)
      })
    }
    if (!winners.length && !exhausted) {
      m.phase = 'retry'
      m.answers = {}
    } else {
      m.phase = 'reveal'
      winners.forEach(j => m.scores[j]++)
      m.rounds.push({active:m.active, song:m.current, winners, clips:m.intervals.length})
      if (over(m)) {
        m.groups = m.groups.flatMap(group => {
          const buckets = []
          for (const j of [...group].sort((a,b) => m.scores[b]-m.scores[a])) {
            const prev = buckets[buckets.length-1]
            if (prev && m.scores[prev[0]] === m.scores[j]) prev.push(j)
            else buckets.push([j])
          }
          return buckets
        })
        m.active = m.groups.filter(group => group.length > 1).flat()
      }
    }
    record('song','answers',{question,winners})
    render()
    if (winners.length) sound('win')
  }
  function complete() {
    if(!authorized())return;
    if (s.song && done(s.song)) finish('song',s.song.groups)
  }

  function valid(m, state) {
    const ids = state.teams.map((_,i) => i)
    const teams = a => Array.isArray(a) && new Set(a).size === a.length && a.every(i => ids.includes(i))
    const listed = f => typeof f === 'string' && m.library.includes(f)
    if (!['idle','guess','retry','reveal'].includes(m.phase) ||
        !Array.isArray(m.library) || !m.library.every(f => typeof f === 'string' && f.length > 0) ||
        !Array.isArray(m.used) || !m.used.every(listed) ||
        !Array.isArray(m.groups) || !m.groups.every(g => teams(g) && g.length) ||
        !teams(m.groups.flat()) || m.groups.flat().length !== ids.length || !teams(m.active) ||
        !m.answers || !Object.values(m.answers).every(x => x && listed(x.name) && Number.isFinite(x.ms)) ||
        !Array.isArray(m.rounds) || !m.rounds.every(r => teams(r.active) && listed(r.song)) ||
        !Array.isArray(m.scores) || m.scores.length !== ids.length || !m.scores.every(Number.isFinite) ||
        !Array.isArray(m.intervals)) return false
    if (m.phase === 'idle') return !m.intervals.length && m.current === null && !m.rounds.length
    if (m.phase === 'reveal') {
      const row = m.rounds[m.rounds.length - 1]
      if (!row || row.song !== m.current || row.active.some(i => !m.answers[i])) return false
    } else if (m.phase === 'guess') {
      if (!Number.isFinite(m.started) || !m.active.some(i => !m.answers[i])) return false
    } else if (m.phase === 'retry') {
      if (m.intervals.reduce((sum,[a,b]) => sum+b-a,0) >= m.length) return false
    }
    if (!listed(m.current) || !Number.isInteger(m.rate) || m.rate <= 0 ||
        !Number.isInteger(m.length) || !m.intervals.length) return false
    let edge = 0
    for (const [a,b] of [...m.intervals].sort((x,y) => x[0] - y[0])) {
      if (!Number.isInteger(a) || !Number.isInteger(b) || a < edge || b <= a || b > m.length) return false
      edge = b
    }
    return true
  }
  return {view, lockedView, mount, loadPublished, leave, afterReset, add, play, choose, submit, acceptRemote, complete, valid}
})()
