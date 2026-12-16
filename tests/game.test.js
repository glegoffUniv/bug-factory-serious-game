const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function loadGame(){
  const sandbox={window:{},location:{search:''},URLSearchParams,StorageGame:{clear(){}},console};
  vm.createContext(sandbox);
  for(const file of ['data/session1.js','data/session2.js','data/session3.js','data/session4.js','data/session5.js','data/bonus.js','data/course.js','js/modes.js','js/scoring.js','js/game.js']){
    vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'),sandbox,{filename:file});
    if(file==='js/scoring.js')sandbox.Scoring=sandbox.window.Scoring;
  }
  return sandbox.window;
}
const w=loadGame();
function loadExport(){
  const sandbox={window:{},console};vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js/export.js'),'utf8'),sandbox,{filename:'js/export.js'});
  return sandbox.window.Export;
}
function loadRevision(){
  const sandbox={window:{BONUS:w.BONUS},console};vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js/revision.js'),'utf8'),sandbox,{filename:'js/revision.js'});
  return sandbox.window.Revision;
}

test('revision quiz shuffles answers, scores them and replays mistakes',()=>{
  const R=loadRevision();R.start(1);
  assert.equal(R.quiz.items.length,w.BONUS[1].length);
  const original=Object.fromEntries(w.BONUS[1].map(q=>[q.id,q]));
  for(const item of R.quiz.items){const o=original[item.id];assert.equal(item.c[item.a],o.c[o.a])}
  R.answer(R.current().a);R.next();R.answer((R.current().a+1)%R.current().c.length);R.next();
  const sc=R.score();assert.equal(sc.good,1);assert.equal(sc.total,w.BONUS[1].length);assert.equal(R.wrong().length,1);
  while(R.current()){R.answer(R.current().a);R.next()}
  R.retryWrong();assert.equal(R.quiz.items.length,1);
  R.start('all');assert.equal(R.quiz.items.length,Object.values(w.BONUS).flat().length);
});

test('all five sessions are available and have the requested minimum mission count',()=>{
  assert.equal(w.SESSIONS.length,5);
  for(const session of w.SESSIONS){assert.ok(session.missions.length>=4,session.title);assert.ok(session.qaBudget>0)}
});

test('mission data has unique ids, supported types, valid expected answers and severity',()=>{
  const types=new Set(['choice','multi-choice','matching','pipeline','strategy','ship','code']);
  const ids=new Set();
  for(const session of w.SESSIONS)for(const mission of session.missions){
    assert.ok(!ids.has(mission.id),`duplicate mission id ${mission.id}`);ids.add(mission.id);
    assert.ok(types.has(mission.type),`${mission.id} type ${mission.type}`);
    assert.ok(['minor','major','critical'].includes(mission.severity),mission.id);
    if(mission.expected){
      const valid=mission.type==='matching'||mission.type==='pipeline'?mission.expected.map(x=>x.split('=')[0]):mission.choices.map(x=>x[0]);
      for(const value of mission.expected){assert.ok(valid.includes(mission.type==='matching'||mission.type==='pipeline'?value.split('=')[0]:value),`${mission.id} invalid expected ${value}`)}
    }
  }
});

test('session selection, budget and mission navigation follow the active session',()=>{
  const s=w.Game.fresh('Team QA',3);
  assert.equal(w.Game.session(s).id,3);
  assert.equal(w.Game.mission(s).id,'s3_m1');
  assert.equal(s.budget,w.Game.session(s).qaBudget);
  assert.equal(w.Game.next(s),false);assert.equal(w.Game.mission(s).id,'s3_m2');
});

test('exact answer gets severity points and consumes test budget',()=>{
  const s=w.Game.fresh('Team QA',2),m=w.Game.session(s).missions[0];
  const result=w.Game.submit(s,m,['t18']);
  assert.equal(result.correct,true);assert.equal(s.bugs,1);assert.equal(s.score,290);assert.equal(s.budgetSpent,1);
});

test('matching and pipeline test costs are read from selected options',()=>{
  const session=w.Game.selectSession(4),pipeline=session.missions.find(m=>m.type==='pipeline');
  assert.equal(w.Game.cost(pipeline,['ftp=data','clean=unit','dashboard=e2e']),11);
});

test('strategy scoring reports detected and escaped defects within budget',()=>{
  const s=w.Game.fresh('Team QA',4),m=w.Game.session(s).missions.find(x=>x.type==='strategy');
  const selected=['data','integration','api','e2e'];
  assert.equal(w.Game.cost(m,selected),18);
  const result=w.Game.submit(s,m,selected);
  assert.equal(result.bugs,7);assert.equal(result.critical,3);assert.deepEqual(Array.from(result.escaped),['format']);
  assert.equal(s.budgetSpent,18);assert.ok(s.budget>=0);
});

test('ordinary scoring rejects a plausible but wrong answer',()=>{
  const m=w.SESSIONS[1].missions[0];
  const result=w.Scoring.evaluate(m,['t19']);assert.equal(result.correct,false);assert.equal(result.points,0);
});

test('the documented low-cost release plan detects seven defects and all critical ones',()=>{
  const m=w.Game.selectSession(4).missions.find(x=>x.type==='strategy');
  const plan=['data','integration','api','e2e'];
  assert.equal(w.Game.cost(m,plan),18);
  const result=w.Scoring.evaluate(m,plan);
  assert.equal(result.bugs,7);assert.equal(result.critical,3);assert.deepEqual(Array.from(result.escaped),['format']);
});

test('a complete release plan can cover all incidents under the 20-point boss budget',()=>{
  const m=w.Game.selectSession(4).missions.find(x=>x.type==='strategy');
  const plan=['unit','data','integration','api','e2e'];
  assert.equal(w.Game.cost(m,plan),19);
  const result=w.Scoring.evaluate(m,plan);
  assert.equal(result.bugs,8);assert.equal(result.critical,3);assert.deepEqual(Array.from(result.escaped),[]);
});

test('the expected answer set for each non-strategy mission is accepted by the scorer',()=>{
  for(const session of w.SESSIONS)for(const mission of session.missions){
    if(mission.type==='strategy'||mission.type==='code')continue;
    assert.equal(w.Scoring.evaluate(mission,mission.expected).correct,true,mission.id);
  }
});

test('storage saves current and per-session progress and tolerates blocked localStorage',()=>{
  const memory=new Map();
  const sandbox={window:{},localStorage:{getItem:k=>memory.get(k)||null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k),get length(){return memory.size},key:i=>[...memory.keys()][i]}};
  vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js/storage.js'),'utf8'),sandbox);
  const state={team:'Team',sessionId:2,score:42};sandbox.window.StorageGame.save(state);
  assert.equal(JSON.stringify(sandbox.window.StorageGame.load()),JSON.stringify(state));assert.equal(JSON.stringify(sandbox.window.StorageGame.loadSession('Team',2)),JSON.stringify(state));
  sandbox.window.StorageGame.clear();assert.equal(sandbox.window.StorageGame.load(),null);
  const blocked={window:{},localStorage:{getItem(){throw Error('blocked')},setItem(){throw Error('blocked')},removeItem(){throw Error('blocked')}}};vm.createContext(blocked);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js/storage.js'),'utf8'),blocked);
  blocked.window.StorageGame.save(state);assert.equal(JSON.stringify(blocked.window.StorageGame.load()),JSON.stringify(state));assert.equal(JSON.stringify(blocked.window.StorageGame.loadSession('Team',2)),JSON.stringify(state));
});


test('session route contains one spatial stop for each mission',()=>{
  for(const session of w.SESSIONS)assert.equal(session.route.length,session.missions.length,session.title);
});

test('failed tests keep the avatar at the locked zone; a passing retry advances it',()=>{
  const s=w.Game.fresh('Team QA',2),m=w.Game.session(s).missions[0];
  const failed=w.Game.submit(s,m,['t19']);
  assert.equal(failed.correct,false);assert.equal(s.avatarProgress,0);assert.equal(s.index,0);
  w.Game.retry(s,m);
  const passed=w.Game.submit(s,m,['t18']);
  assert.equal(passed.correct,true);assert.equal(s.avatarProgress,1);assert.equal(s.index,0);
  assert.equal(s.attempts[m.id],2);
});

test('pytest code completion checks the written assertion against the boundary oracle',()=>{
  const m=w.Game.selectSession(2).missions.find(x=>x.type==='code');
  assert.equal(w.Scoring.evaluate(m,['code=def test_any_name():\n    total = 50\n    expected = 0\n    assert shipping(total) == expected']).correct,true);
  assert.equal(w.Scoring.evaluate(m,['code=def test_any_name():\n    assert shipping(50) == 5.90']).correct,false);
  assert.equal(w.Scoring.evaluate(m,['code=class TestShip(unittest.TestCase):\n    def test_boundary(self):\n        panier = 50\n        self.assertEqual(shipping(panier), 0)']).correct,true);
});

test('data-module Python and SQL exercises are checked by their constrained local oracles',()=>{
  const python=w.Game.selectSession(5).missions.find(x=>x.codeOracle==='pandas-notna');
  assert.equal(w.Scoring.evaluate(python,["code=import pandas as pd\n\ndef test_price_not_null():\n    assert df['price'].notna().all()"]).correct,true);
  assert.equal(w.Scoring.evaluate(python,["code=assert df['price'].isna().all()"]).correct,false);
  const sql=w.Game.selectSession(5).missions.find(x=>x.codeOracle==='sql-null-count');
  assert.equal(w.Scoring.evaluate(sql,['code=SELECT category, COUNT(*) FROM products WHERE price IS NULL GROUP BY category;']).correct,true);
  assert.equal(w.Scoring.evaluate(sql,['code=SELECT category, COUNT(*) FROM products GROUP BY category;']).correct,false);
});

test('emergency funding gives +2 QA per correct answer, never repeats, never penalises and is capped per session',()=>{
  const B=w.BONUS;
  for(const id of [1,2,3,4,5]){assert.ok(B[id].length>=10);for(const q of B[id])assert.ok(q.a>=0&&q.a<q.c.length)}
  const state=w.Game.fresh('T',1);const budget=state.budget;const seen=new Set();
  assert.equal(w.Game.recoveryLeft(state),3);
  const wrongQ=w.Game.bonusQuestion(state);seen.add(wrongQ.id);w.Game.answerBonus(state,(wrongQ.a+1)%wrongQ.c.length);
  assert.equal(state.budget,budget);assert.equal(state.recovered,0);assert.equal(w.Game.recoveryLeft(state),3);
  state.bonusCurrent=null;state.bonusAnswer=null;
  for(let i=0;i<3;i++){const q=w.Game.bonusQuestion(state);assert.ok(!seen.has(q.id));seen.add(q.id);w.Game.answerBonus(state,q.a);state.bonusCurrent=null;state.bonusAnswer=null}
  assert.equal(state.budget,budget+6);assert.equal(state.recovered,3);assert.equal(state.recoveredCredits,6);
  assert.equal(w.Game.recoveryLeft(state),0);assert.equal(w.Game.bonusQuestion(state),null);
  assert.equal(w.Game.fresh('T',1,0,state.bonusSeen).bonusSeen.length,4);assert.equal(w.Game.fresh('T',1).recovered,0);
});

test('challenge mode limits attempts and recoveries; exam mode allows no recovery',()=>{
  w.Game.currentMode='challenge';
  const s=w.Game.fresh('C',1),m=w.Game.mission(s);
  assert.equal(w.Game.recoveryLeft(s),1);
  const r1=w.Game.submit(s,m,['__wrong__']);assert.equal(r1.locked,false);assert.equal(r1.max,2);
  w.Game.retry(s,m);const r2=w.Game.submit(s,m,['__wrong__']);assert.equal(r2.locked,true);
  w.Game.currentMode='learn';
  const l=w.Game.fresh('L',1),lr=w.Game.submit(l,w.Game.mission(l),['__wrong__']);assert.equal(lr.locked,false);
  w.Game.currentMode='exam';assert.equal(w.Game.recoveryLeft(w.Game.fresh('E',1)),0);
  w.Game.currentMode='learn';
});

test('export is signed, tamper-evident and its SHA-256 matches Node crypto',()=>{
  const crypto=require('node:crypto');
  const E=loadExport();
  for(const s of ['','abc','Équipe Ça été ✓'])assert.equal(E.sha256(s),crypto.createHash('sha256').update(s,'utf8').digest('hex'));
  const state={team:'T',sessionId:1,screen:'complete',score:120,best:120,bugs:3,critical:1,budgetSpent:9,bonusSeen:['b1_01'],results:{s1_m1:{correct:true}},attempts:{s1_m1:2}};
  const file=E.build('T',w.SESSIONS,(t,id)=>id===1?state:null);
  assert.equal(E.verify(file),true);
  const edited=JSON.parse(JSON.stringify(file));edited.data.sessions[0].score=999;
  assert.equal(E.verify(edited),false);
  const [row]=E.rows(file);assert.equal(row.passed,1);assert.equal(row.attempts,2);assert.equal(row.integrity,'valide');
  assert.match(E.csv([row]),/"Équipe";"Session"/);
  const restored=E.states(file,w.SESSIONS);assert.equal(restored[0].score,120);
  assert.equal(E.states(edited,w.SESSIONS),null);
  const renamed=JSON.parse(JSON.stringify(file));renamed.data.team='X';assert.equal(E.states(renamed,w.SESSIONS),null);
});

test('every mission has a course sheet',()=>{
  for(const s of w.SESSIONS)for(const m of s.missions){const c=w.COURSE[m.id];assert.ok(c&&c.t&&c.p.length,m.id)}
});

test('UI renders a 2D map, locked failure state, success state and Python editor',()=>{
  const session=w.Game.selectSession(2);
  function render(index,result){
    const app={innerHTML:''},header={textContent:''};
    const sandbox={window:{SESSIONS:w.SESSIONS},document:{getElementById:id=>id==='app'?app:header},Game:{isTeacher:false,session:()=>session,mission:state=>session.missions[state.index],cost:()=>0,bonusLeft:()=>[]}};
    vm.createContext(sandbox);vm.runInContext(fs.readFileSync(path.join(__dirname,'..','js/ui.js'),'utf8'),sandbox);
    const mission=session.missions[index],state={team:'Team QA',sessionId:2,index,score:0,budget:24,bugs:0,critical:0,budgetSpent:0,results:result?{[mission.id]:result}:{},answers:{},avatarProgress:result?.correct?index+1:index,avatarFromIndex:index,screen:'play'};
    sandbox.window.UI.render(state);return app.innerHTML;
  }
  const locked=render(0,{correct:false,bugs:0,critical:0,escaped:[],cost:1});
  assert.match(locked,/Carte de progression/);assert.match(locked,/BUILD FAILED/);assert.match(locked,/Réessayer/);
  const passed=render(0,{correct:true,bugs:1,critical:0,escaped:[],cost:1});
  assert.match(passed,/TEST PASSED/);assert.match(passed,/door-open/);assert.match(passed,/--avatar-to:20%/);
  const editor=render(session.missions.findIndex(m=>m.type==='code'),null);
  assert.match(editor,/textarea id="code-answer"/);assert.match(editor,/assert shipping/);
});

test('emergency funding is offered as soon as the budget cannot cover the cheapest passing plan',()=>{
  const s=w.Game.fresh('F',4);s.index=w.Game.session(s).missions.findIndex(m=>m.id==='s4_boss');
  const boss=w.Game.mission(s),need=w.Game.minCost(boss);
  assert.ok(need>1);
  s.budget=need;assert.equal(w.Game.needsFunding(s),false);
  s.budget=need-1;assert.equal(w.Game.needsFunding(s),true);
  s.budget=0;assert.equal(w.Game.needsFunding(s),true);
});
