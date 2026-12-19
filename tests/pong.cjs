const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../src/pong.js'),'utf8');
function game(n=4) {
  const s = {
    teams:Array.from({length:n}, (_,i) => ['First'+i, 'Second'+i]),
    pong:null, results:{}, stats:{pong:[]}, events:[]
  };
  const dom = {value:'0', classList:{add(){}},style:{setProperty(){}}};
  const globals = {
    window:{}, s, page:'pong', sub:'game', busy:false, $:()=>dom,
    bi:(en,ar)=>en+' · '+ar, team:id=>s.teams[id].join(' & '), esc:String, shuffle:a=>a, rand:()=>0,
    sound(){}, toast(){}, confetti(){}, render(){}, freeze:(ms,fn)=>fn(), confirmAction:(html,fn)=>fn(),
    modal:html=>globals.prompt=html,
    record(game,action,data){
      assert.ok(globals.window.Pong.valid(JSON.parse(JSON.stringify(s.pong)),s),'valid checkpoint on '+action);
      s.events.push({game,action,data});
    },
    finish(k,groups){
      assert.equal(k,'pong');
      assert.ok(!s.results.pong);
      s.results.pong = JSON.parse(JSON.stringify(groups));
    }
  };
  vm.runInNewContext(source,globals);
  const api=globals.window.Pong;
  const html=api.view();
  assert.match(html,/Heads/);
  assert.match(html,/Tails/);
  const p=s.pong;
  const point=()=>api.shoot(p.current.racks[1-p.current.turn].length+1, 1-p.current.turn);
  function shutout(side) {
    dom.value=String(side);
    api.toss();
    for(let i=0;i<10;i++) {
      point();
      if(i<9) api.shoot(null);
    }
    assert.equal(p.current.winner,p.matches[p.done.length][side]);
    api.next();
    assert.ok(api.valid(p,s));
  }
  return {api,p,s,point,shutout,globals,dom};
}

{
  const {p,api,s,globals,dom}=game();
  dom.value='1';
  api.toss();
  assert.equal(p.current.turn,1);
  assert.match(globals.prompt,/First1/);
  assert.equal(p.current.coin.heads,true);
  globals.rand=()=>1;
  api.toss();
  assert.equal(p.current.coin.heads,true);
  api.shoot(1,1);
  api.shoot(0,0);
  assert.equal(s.stats.pong.length,0);
  api.shoot(1,0);
  assert.equal(p.current.racks[0].length,1);
  api.shoot(null);
  api.shoot(1,0);
  assert.equal(s.stats.pong.length,2);
  api.shoot(2,0);
  assert.equal(s.stats.pong[2].n,'Second1');
  api.undo();
  assert.equal(p.current.racks[0].length,1);
  assert.equal(s.stats.pong.length,2);
  api.undo();
  assert.equal(s.stats.pong.length,2);
}
{
  const {p,api,s,point,globals,shutout}=game();
  api.toss();
  for(let i=0;i<19;i++) point();
  assert.equal(p.current.rebut,true);
  assert.equal(p.current.winner,null);
  api.shoot(null);
  assert.equal(p.current.winner,0);
  assert.equal(s.stats.pong[18].winning,true);
  assert.equal(s.stats.pong[19].rebuttal,true);
  api.undo();
  assert.equal(s.stats.pong[18].winning,false);
  point();
  assert.equal(p.current.round,1);
  assert.equal(p.current.coin,null);
  assert.equal(s.stats.pong.length,20);
  assert.equal(p.current.racks.flat().length,0);
  api.undo();
  assert.equal(s.stats.pong.length,19);
  assert.equal(p.current.rebut,true);
  point();
  globals.rand=()=>1;
  api.toss();
  assert.match(globals.prompt,/Tails/);
  assert.match(globals.prompt,/Second1/);
  for(let i=0;i<19;i++) point();
  api.shoot(null);
  assert.equal(p.current.winner,1);
  api.next();
  assert.equal(p.done[0].rounds,2);
  globals.rand=()=>0;
  shutout(0);
  assert.equal(p.matches[2].join(','),'0,3');
  assert.equal(p.matches[3].join(','),'1,2');
  shutout(0);
  shutout(1);
  assert.deepEqual(s.results.pong,[[2],[1],[0],[3]]);
  assert.equal(s.stats.pong.filter(x=>x.winning).length,4);
  const before=JSON.stringify(s);
  api.undo();
  api.next();
  api.shoot(null);
  api.toss();
  assert.equal(before,JSON.stringify(s));
}
{
  const {p,api,s,shutout}=game(3);
  shutout(0);
  shutout(1);
  shutout(0);
  assert.equal(p.groups[0].length,3);
  assert.match(api.view(),/Playoff/);
  api.breakTie(0);
  api.breakTie(2);
  assert.deepEqual(s.results.pong,[[0],[2],[1]]);
}
console.log('Pong checks passed');
