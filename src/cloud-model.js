/* Only the host sees the snapshot. Invitations contain no correct answer or other teams' answers. */
(function(root){
 const copy=x=>JSON.parse(JSON.stringify(x));
 const clipId=m=>m?.cloudClip||('clip-'+m?.started+'-'+m?.rounds?.length+'-'+m?.intervals?.length);
 const signature=s=>s.draw.length===s.players.length?JSON.stringify([s.tournamentId||'legacy',s.teams]):'';
 function project(previous,state,tokens){
  const next=copy(previous||{}),sig=signature(state),same=sig&&next.teamSignature===sig;
  const links=same?next.links||{}:{},invites=same?next.invites||{}:{};
  const kept={},mapping={};
  if(sig)state.teams.forEach((names,i)=>{
   const key=links[i]||tokens[i],old=invites[key]||{},m=state.song;
   const waiting=m?.phase==='guess'&&!state.results.song&&m.active.includes(i);
   const id=waiting?clipId(m):null;
   const open=waiting&&!Object.prototype.hasOwnProperty.call(m.answers,i);
   const prompt=waiting?{id,open,question:m.rounds.length+1,clip:m.intervals.length,options:Object.fromEntries(m.library.map((name,j)=>['o'+j,m.titles?.[name]||name.replace(/\.[^.]+$/,'')]))}:null;
   const entry={team:names.join(' & '),number:i+1};
   if(old.claim)entry.claim=old.claim;
   if(prompt){entry.prompt=prompt;if(old.answer?.id===id)entry.answer=old.answer}
   kept[key]=entry;mapping[i]=key;
  });
  return {revision:(previous?.revision||0)+1,snapshot:JSON.stringify(state),teamSignature:sig,links:mapping,invites:kept};
 }
 function collect(data,state){
  const m=state.song;if(!m||m.phase!=='guess')return [];
  const id=clipId(m);
  return m.active.flatMap(i=>{
   if(Object.prototype.hasOwnProperty.call(m.answers,i))return [];
   const a=data?.invites?.[data?.links?.[i]]?.answer;
   const index=a&&/^o[0-9]{1,3}$/.test(a.option)?Number(a.option.slice(1)):-1;
   return a?.id===id&&m.library[index]?[{i,index,ms:Math.max(0,Number(a.at)-m.started)||0}]:[];
  });
 }
 const api={project,collect,clipId,signature};
 if(typeof module!=='undefined')module.exports=api;else root.CloudModel=api;
})(typeof window==='undefined'?globalThis:window);
