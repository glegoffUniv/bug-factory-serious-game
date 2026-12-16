(function(){
  const KEY='bugFactoryExamV1';
  let mem=null;
  const store={
    load(){try{const v=JSON.parse(localStorage.getItem(KEY));return v&&typeof v==='object'?v:null}catch(_){return mem}},
    save(s){mem=s;try{localStorage.setItem(KEY,JSON.stringify(s))}catch(_){}},
    clear(){mem=null;try{localStorage.removeItem(KEY)}catch(_){}}
  };

  function xmur3(str){let h=1779033703^str.length;for(let i=0;i<str.length;i++){h=Math.imul(h^str.charCodeAt(i),3432918353);h=h<<13|h>>>19}h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);return (h^h>>>16)>>>0}
  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
  function rng(seed){
    const next=mulberry32(xmur3(String(seed)));
    return {next,int(a,b){return a+Math.floor(next()*(b-a+1))},pick(arr){return arr[Math.floor(next()*arr.length)]},
      shuffle(arr){const a=arr.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(next()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}};
  }

  const norm=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
  const round2=n=>Math.round(n*100)/100;
  const registry=()=>window.EXAMS||{};
  const bankOf=()=>window.EXAM_BANK||[];

  function effectiveSeed(exam,baseSeed,student){
    return exam.perStudentSeed?`${baseSeed}|${norm(student?.lastName)}|${norm(student?.firstName)}`:String(baseSeed);
  }

  function build(exam,seed,bank=bankOf()){
    const out=[];
    for(const sec of exam.sections){
      const pool=bank.filter(t=>t.section===sec.id);
      const picked=rng(`${seed}|section|${sec.id}`).shuffle(pool).slice(0,sec.count);
      for(const t of picked){
        const q=t.build(rng(`${seed}|question|${t.id}`));
        out.push({...q,id:t.id,section:sec.id,sectionTitle:sec.title});
      }
    }
    return exam.shuffleQuestions===false?out:rng(`${seed}|order`).shuffle(out);
  }

  function scoreQuestion(q,answer,cfg){
    const pen=cfg?.wrongPenalty??0.25,sel=new Set(answer||[]),chosen=q.choices.filter(c=>sel.has(c.id));
    if(!chosen.length)return 0;
    let raw=0;
    if(q.kind==='multi'){
      const good=chosen.filter(c=>c.ok).length,bad=chosen.length-good,total=q.choices.filter(c=>c.ok).length;
      raw=(good-pen*bad)/total;
    }else if(q.kind==='groups'){
      const groups=new Set(q.choices.filter(c=>c.group).map(c=>c.group));
      const covered=new Set(chosen.filter(c=>c.group).map(c=>c.group)).size;
      raw=(covered-pen*(chosen.length-covered))/groups.size;
    }else raw=chosen.length===1&&chosen[0].ok?1:0;
    return round2(q.points*Math.max(0,Math.min(1,raw)));
  }
  const maxScore=questions=>round2(questions.reduce((n,q)=>n+q.points,0));
  const totalScore=(questions,answers,cfg)=>round2(questions.reduce((n,q)=>n+scoreQuestion(q,answers[q.id],cfg),0));

  function start(exam,student,baseSeed,now=Date.now()){
    return {examId:exam.id,baseSeed:String(baseSeed),seed:effectiveSeed(exam,baseSeed,student),student,startedAt:now,answers:{},locked:{},current:0,finished:false,submittedAt:null,autoSubmitted:false};
  }
  const deadline=(exam,s)=>s.startedAt+exam.durationMinutes*60000;
  const remainingMs=(exam,s,now=Date.now())=>Math.max(0,deadline(exam,s)-now);

  function finish(exam,s,now=Date.now(),auto=false){
    if(s.finished)return s;
    s.finished=true;s.autoSubmitted=!!auto;s.submittedAt=auto?Math.min(now,deadline(exam,s)):now;
    return s;
  }
  function tick(exam,s,now=Date.now()){
    if(!s.finished&&remainingMs(exam,s,now)<=0){finish(exam,s,now,true);return true}
    return false;
  }
  function answer(exam,s,qid,ids,now=Date.now()){
    tick(exam,s,now);
    if(s.finished||s.locked[qid])return false;
    s.answers[qid]=[...ids];return true;
  }
  function lock(s,qid){s.locked[qid]=true}
  const answeredCount=s=>Object.values(s.answers).filter(a=>a&&a.length).length;

  function result(exam,s,bank=bankOf()){
    const questions=build(exam,s.seed,bank),cfg=exam.scoring;
    const score=totalScore(questions,s.answers,cfg),max=maxScore(questions);
    const data={
      examId:exam.id,title:exam.title,seed:s.baseSeed,effectiveSeed:s.seed,student:s.student,
      startedAt:new Date(s.startedAt).toISOString(),submittedAt:s.submittedAt?new Date(s.submittedAt).toISOString():null,
      durationSeconds:s.submittedAt?Math.round((s.submittedAt-s.startedAt)/1000):null,autoSubmitted:s.autoSubmitted,
      answered:answeredCount(s),questionCount:questions.length,score,maxScore:max,
      answers:questions.map(q=>{const ids=s.answers[q.id]||[];return {questionId:q.id,variant:q.variant,section:q.section,answer:ids,answerLabels:q.choices.filter(c=>ids.includes(c.id)).map(c=>c.label),score:scoreQuestion(q,ids,cfg),maxScore:q.points}})
    };
    data.code=resultCode(data);
    if(window.Export?.sha256)data.integrity=window.Export.sha256('bug-factory-exam-v1:'+JSON.stringify(data));
    return data;
  }
  const resultCode=d=>`BF-${d.seed}-${d.score}-${d.maxScore}`;
  const get=id=>registry()[id]||null;
  const list=()=>Object.values(registry());

  window.Exam={KEY,store,rng,build,scoreQuestion,maxScore,totalScore,effectiveSeed,start,answer,lock,remainingMs,tick,finish,answeredCount,result,resultCode,get,list};
})();
