(function(){
  const params=new URLSearchParams(location.search);
  const enabled=params.get('exam')==='1',teacher=params.get('teacher')==='1';
  const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const mmss=ms=>{const s=Math.ceil(ms/1000),m=Math.floor(s/60);return `${String(m).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`};
  const slug=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w-]+/g,'_');
  let app,exam,session,questions,timer,view={};

  const field=(id,label,value='',extra='')=>`<label class="field-label" for="${id}">${label}</label><input id="${id}" class="text-input" value="${esc(value)}" ${extra}>`;
  const btn=(label,action,cls='secondary',extra='')=>`<button class="button ${cls}" data-exam="${action}" ${extra}>${label}</button>`;
  const currentExam=()=>Exam.get(params.get('id'))||Exam.list()[0];

  function load(){
    session=Exam.store.load();exam=session&&Exam.get(session.examId);
    if(session&&!exam){Exam.store.clear();session=null}
    if(session){questions=Exam.build(exam,session.seed);if(Exam.tick(exam,session))Exam.store.save(session)}
  }
  const save=()=>Exam.store.save(session);

  function startScreen(){
    const e=currentExam(),seed=params.get('seed')||e.defaultSeed||'';
    app.innerHTML=`<section class="hero exam-start"><div class="eyebrow">BUG FACTORY</div><h1>MODE EXAMEN</h1><p>${esc(e.title)} · ${e.durationMinutes} minutes</p><div class="intro-panel">${field('exam-last','Nom')}${field('exam-first','Prénom')}${field('exam-group','Groupe')}${field('exam-seed','Code examen (seed)',seed,params.get('seed')?'readonly':'')}<p class="subtle" id="exam-error"></p>${btn('Commencer l’examen','begin','primary wide')}<a class="link-button" href="./">Retour au jeu</a></div><div class="mono">AUCUN FEEDBACK AVANT LA FIN · RÉPONSES ENREGISTRÉES LOCALEMENT</div></section>`;
  }

  function gridHtml(){
    return `<div class="exam-grid">${questions.map((q,i)=>{const a=(session.answers[q.id]||[]).length>0;const dis=!exam.allowBackNavigation&&i!==session.current;return `<button class="exam-cell ${a?'done':''} ${i===session.current?'current':''}" data-exam="goto" data-i="${i}" ${dis?'disabled':''}>${i+1} ${a?'✓':'—'}</button>`}).join('')}</div>`;
  }

  function questionScreen(){
    const q=questions[session.current],n=questions.length,last=session.current===n-1,locked=!!session.locked[q.id],sel=session.answers[q.id]||[];
    const type=q.kind==='single'?'radio':'checkbox';
    const hint=q.kind==='single'?'Une seule réponse.':q.kind==='groups'?'Un représentant par classe : plusieurs réponses.':'Plusieurs réponses possibles.';
    const nav=exam.allowBackNavigation
      ?`${session.current>0?btn('Précédent','prev'):''}${!last?btn('Suivant','next','primary'):''}${btn('Terminer l’examen','finish',last?'primary':'secondary')}`
      :btn(last?'Valider et terminer':'Valider et continuer','confirm','primary');
    app.innerHTML=`<div class="exam-bar"><div class="mono">${esc(exam.title)} · ${esc(session.student.lastName)} ${esc(session.student.firstName)}</div><div id="exam-timer" class="exam-timer"></div></div>${gridHtml()}<article class="mission-card"><div class="mono">QUESTION ${session.current+1} / ${n}</div><h2>${esc(q.prompt)}</h2>${q.code?`<pre class="code-block"><code>${esc(q.code)}</code></pre>`:''}<p class="subtle">${hint}</p><div class="choice-list">${q.choices.map(c=>`<label class="choice ${sel.includes(c.id)?'selected':''}"><input type="${type}" name="exam-choice" value="${c.id}" ${sel.includes(c.id)?'checked':''} ${locked?'disabled':''}><span class="choice-text">${esc(c.label)}</span></label>`).join('')}</div><div class="session-actions">${nav}</div></article>`;
    updateTimer();
  }

  function endScreen(){
    const r=Exam.result(exam,session),s=session.student;
    const score=exam.showScoreAtEnd?`<div class="stat"><label>Note</label><strong>${r.score} / ${r.maxScore}</strong></div>`:'';
    app.innerHTML=`<section class="screen-center"><div class="eyebrow">BUG FACTORY</div><h1>EXAMEN TERMINÉ</h1>${session.autoSubmitted?'<p class="subtle">Le temps imparti est écoulé : vos réponses ont été soumises automatiquement.</p>':''}<div class="summary-grid"><div class="stat"><label>Nom</label><strong>${esc(s.lastName)}</strong></div><div class="stat"><label>Prénom</label><strong>${esc(s.firstName)}</strong></div><div class="stat"><label>Groupe</label><strong>${esc(s.group)}</strong></div><div class="stat"><label>Identifiant examen</label><strong>${esc(exam.id)}</strong></div><div class="stat"><label>Seed</label><strong>${esc(session.baseSeed)}</strong></div><div class="stat"><label>Durée utilisée</label><strong>${mmss(r.durationSeconds*1000)}</strong></div><div class="stat"><label>Questions répondues</label><strong>${r.answered} / ${r.questionCount}</strong></div>${score}</div><p class="subtle">Téléchargez votre fichier de résultat et remettez-le à l’enseignant.</p><div class="session-actions" style="justify-content:center">${btn('Télécharger le résultat','download','primary')}${btn('Copier le code résultat','copy')}</div></section>`;
  }

  function teacherScreen(){
    const e=Exam.get(view.examId)||currentExam(),seed=view.seed??e.defaultSeed;
    let preview='';
    if(view.show){
      const qs=Exam.build(e,Exam.effectiveSeed(e,seed,{lastName:'<nom>',firstName:'<prénom>'}));const cfg=e.scoring;
      const all=Object.fromEntries(qs.map(q=>[q.id,q.choices.filter(c=>c.ok).map(c=>c.id)]));
      const every=Object.fromEntries(qs.map(q=>[q.id,q.choices.map(c=>c.id)]));
      const oneWrong=Object.fromEntries(qs.map(q=>[q.id,[...all[q.id],...q.choices.filter(c=>!c.ok).slice(0,1).map(c=>c.id)]]));
      const t=a=>Exam.totalScore(qs,a,cfg);
      preview=`<div class="panel" style="padding:20px"><p><strong>${qs.length} questions</strong> · ${e.durationMinutes} min · maximum ${Exam.maxScore(qs)} points · seed effective : <code>${esc(Exam.effectiveSeed(e,seed,{lastName:'<nom>',firstName:'<prénom>'}))}</code></p><p class="subtle">Test du barème : tout juste = ${t(all)} · tout coché = ${t(every)} · tout juste + 1 erreur = ${t(oneWrong)} · rien = 0 (pénalité par mauvaise sélection : ${cfg?.wrongPenalty??0.25}).</p></div>${qs.map((q,i)=>`<article class="mission-card"><div class="mono">Q${i+1} · ${esc(q.sectionTitle)} · ${esc(q.id)} · ${esc(q.variant)} · ${q.kind} · ${q.points} pt</div><h3>${esc(q.prompt)}</h3>${q.code?`<pre class="code-block"><code>${esc(q.code)}</code></pre>`:''}<ul>${q.choices.map(c=>`<li class="${c.ok?'teacher-answer':''}">${c.ok?'✓':'○'} ${esc(c.label)}${c.group?` <em>(classe : ${esc(c.group)})</em>`:''}</li>`).join('')}</ul></article>`).join('')}`;
    }
    app.innerHTML=`<div class="page-heading"><div><div class="eyebrow">MODE ENSEIGNANT</div><h1>Préparer un examen</h1></div><a class="button secondary" href="./">Retour au jeu</a></div><div class="panel" style="padding:20px"><label class="field-label" for="t-exam">Examen</label><select id="t-exam" class="text-input">${Exam.list().map(x=>`<option value="${esc(x.id)}" ${x.id===e.id?'selected':''}>${esc(x.title)} (${esc(x.id)})</option>`).join('')}</select>${field('t-seed','Seed',seed)}<div class="session-actions">${btn('Prévisualiser','preview','primary')}${btn('Réinitialiser les données locales d’examen','reset','danger')}</div><p class="subtle">Lien élève : <code>?exam=1&amp;seed=${esc(seed)}</code></p></div>${preview}`;
  }

  function render(){
    clearInterval(timer);
    document.getElementById('header-team').textContent=teacher?'MODE ENSEIGNANT · EXAMEN':'MODE EXAMEN';
    if(teacher){teacherScreen();return}
    if(!session){startScreen();return}
    if(session.finished){endScreen();return}
    questionScreen();
    timer=setInterval(()=>{if(Exam.tick(exam,session)){save();render();return}updateTimer()},1000);
  }

  function updateTimer(){
    const el=document.getElementById('exam-timer');if(!el)return;
    const ms=Exam.remainingMs(exam,session);el.textContent=`Temps restant : ${mmss(ms)}`;
    el.classList.toggle('warn',ms<=(exam.warnMinutes??5)*60000);
  }

  function download(name,text){const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();URL.revokeObjectURL(url)}

  function finish(){Exam.finish(exam,session);save();render()}

  function onClick(e){
    const b=e.target.closest('[data-exam]');if(!b)return;const a=b.dataset.exam;
    if(a==='begin'){
      const v=id=>document.getElementById(id).value.trim(),student={lastName:v('exam-last'),firstName:v('exam-first'),group:v('exam-group')},seed=v('exam-seed');
      if(!student.lastName||!student.firstName||!student.group||!seed){document.getElementById('exam-error').textContent='Nom, prénom, groupe et code examen sont obligatoires.';return}
      if(!confirm('Une fois l’examen commencé, vos réponses seront enregistrées et vous ne recevrez aucun feedback avant la fin.'))return;
      exam=currentExam();session=Exam.start(exam,student,seed);questions=Exam.build(exam,session.seed);save();render();
    }
    else if(a==='goto'){session.current=Number(b.dataset.i);save();render()}
    else if(a==='prev'){session.current=Math.max(0,session.current-1);save();render()}
    else if(a==='next'){session.current=Math.min(questions.length-1,session.current+1);save();render()}
    else if(a==='confirm'){const q=questions[session.current];Exam.lock(session,q.id);if(session.current===questions.length-1)finish();else{session.current++;save();render()}}
    else if(a==='finish'){const left=questions.length-questions.filter(q=>(session.answers[q.id]||[]).length).length;if(confirm(left?`${left} question(s) sans réponse. Terminer l’examen ?`:'Terminer l’examen ? Les réponses seront définitives.'))finish()}
    else if(a==='download'){const r=Exam.result(exam,session);download(`bugfactory-exam-${slug(session.student.lastName)}-${slug(session.student.firstName)}.json`,JSON.stringify(r,null,2))}
    else if(a==='copy'){navigator.clipboard?.writeText(Exam.result(exam,session).code);b.textContent='Code copié'}
    else if(a==='preview'){view={examId:document.getElementById('t-exam').value,seed:document.getElementById('t-seed').value.trim(),show:true};render()}
    else if(a==='reset'){if(confirm('Effacer les données d’examen de ce navigateur ?')){Exam.store.clear();session=null;view.show=false;render();alert('Données d’examen effacées.')}}
  }

  function onChange(e){
    if(!session||session.finished||!e.target.matches('input[name="exam-choice"]'))return;
    const q=questions[session.current];
    Exam.answer(exam,session,q.id,[...document.querySelectorAll('input[name="exam-choice"]:checked')].map(x=>x.value));
    save();
    if(session.finished){render();return}
    document.querySelectorAll('.choice').forEach(c=>c.classList.toggle('selected',c.querySelector('input').checked));
    const cell=document.querySelectorAll('.exam-cell')[session.current];
    if(cell){const a=(session.answers[q.id]||[]).length>0;cell.classList.toggle('done',a);cell.textContent=`${session.current+1} ${a?'✓':'—'}`}
  }

  function run(){
    app=document.getElementById('app');
    if(!teacher)load();
    document.addEventListener('click',onClick);document.addEventListener('change',onChange);
    render();
  }

  window.ExamUI={enabled,run,teacher,render:()=>render()};
})();
