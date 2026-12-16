(function(){
  if(window.ExamUI?.enabled){window.ExamUI.run();return}
  let state=StorageGame.load();
  if(state){const current=Game.selectSession(state.sessionId);if(!current){state=null}else{state.index=Math.min(Math.max(0,Number(state.index)||0),current.missions.length-1);state.budget=Number.isFinite(state.budget)?state.budget:current.qaBudget;state.results=state.results||{};state.answers=state.answers||{};state.attempts=state.attempts||{};state.avatarProgress=Number.isFinite(state.avatarProgress)?state.avatarProgress:state.index;state.avatarFromIndex=Number.isFinite(state.avatarFromIndex)?state.avatarFromIndex:state.avatarProgress;state.screen=state.screen||'play';state.mode=state.mode||'learn';Game.currentMode=state.mode;state.recovered=state.recovered||0;state.recoveredCredits=state.recoveredCredits||0}}
  const persist=()=>{if(state)StorageGame.save(state);UI.render(state)};
  function selectedValues(m){if(m.type==='matching'||m.type==='pipeline')return [...document.querySelectorAll('[data-map-key]')].filter(x=>x.value).map(x=>`${x.dataset.mapKey}=${x.value}`);if(m.type==='code')return [`code=${document.getElementById('code-answer')?.value||''}`];return [...document.querySelectorAll('input[name="answer"]:checked')].map(x=>x.value)}
  function validSelection(m,selected){if(!selected.length)return false;if(m.type==='code'&&!selected[0].replace(/^code=/,'').trim())return false;if(selected.length>(m.maxChoices??(m.items?.length||m.stages?.length||1)))return false;if((m.type==='matching'||m.type==='pipeline')&&selected.length!==(m.items?.length||m.stages?.length))return false;return Game.cost(m,selected)<=Math.min(m.budget??Infinity,state.budget)}
  document.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(!b)return;const a=b.dataset.action;
    if(a==='start'){const name=document.getElementById('team-name')?.value.trim()||state?.team;if(!name){document.getElementById('team-name')?.focus();return}const mode=document.querySelector('input[name="mode"]:checked')?.value||Game.currentMode;Game.currentMode=mode;if(!state||state.team!==name)state=StorageGame.loadSession(name,1)||Game.fresh(name,1);state.team=name;state.mode=mode;state.screen='play';persist()}
    else if(a==='sessions'){state.screen='sessions';persist()}
    else if(a==='home'){state.screen='home';persist()}
    else if(a==='session'){const id=Number(b.dataset.session);if(Game.lockSessions&&id>1&&!Game.isTeacher){return}state=StorageGame.loadSession(state.team,id)||Game.fresh(state.team,id);state.screen='play';persist()}
    else if(a==='submit'){const m=Game.mission(state),selected=selectedValues(m);if(!validSelection(m,selected)){const msg=Game.cost(m,selected)>Math.min(m.budget??Infinity,state.budget)?'La sélection dépasse le budget QA disponible.':'Complétez une sélection valide avant de continuer.';document.getElementById('submit-error')?.remove();b.insertAdjacentHTML('beforebegin',`<span id="submit-error" class="inline-note" role="alert">${msg}</span>`);return}Game.submit(state,m,selected);persist()}
    else if(a==='next'){const mission=Game.mission(state);if(!state.results[mission.id]?.correct&&!state.results[mission.id]?.locked)return;if(Game.next(state))state.screen='complete';persist()}
    else if(a==='retry'){const mission=Game.mission(state);Game.retry(state,mission);persist()}
    else if(a==='next-session'){const id=Math.min(state.sessionId+1,window.SESSIONS.length);state=StorageGame.loadSession(state.team,id)||Game.fresh(state.team,id);state.screen='play';persist()}
    else if(a==='skip'&&Game.isTeacher){if(Game.next(state))state.screen='complete';persist()}
    else if(a==='zero'&&Game.isTeacher){const fresh=Game.fresh(state.team,state.sessionId,state.best||0,state.bonusSeen||[]);state={...fresh,screen:'play'};persist()}
    else if(a==='reset'){if(confirm('Effacer toute la progression sauvegardée sur ce navigateur ?')){StorageGame.clear();state=null;UI.render(null)}}
    else if(a==='replay'){if(state.budget>0&&!confirm('Recommencer cette session ? Votre meilleur score terminé est conservé.'))return;state=Game.fresh(state.team,state.sessionId,state.best||0,state.bonusSeen||[]);persist()}
    else if(a==='bonus'){state.screen='bonus';persist()}
    else if(a==='bonus-answer'){const c=document.querySelector('input[name="bonus"]:checked');if(!c)return;Game.answerBonus(state,Number(c.value));persist()}
    else if(a==='bonus-next'){state.bonusCurrent=null;state.bonusAnswer=null;persist()}
    else if(a==='bonus-back'){state.bonusCurrent=null;state.bonusAnswer=null;state.screen='play';persist()}
    else if(a==='export'){StorageGame.save(state);const file=Export.build(state.team,window.SESSIONS,StorageGame.loadSession);const url=URL.createObjectURL(new Blob([JSON.stringify(file,null,2)],{type:'application/json'}));const link=document.createElement('a');link.href=url;link.download=`bugfactory-${state.team.replace(/[^\w-]+/g,'_')}.json`;document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url)}
    else if(a==='grading'&&Game.isTeacher){window.GradingRows=window.GradingRows||[];state.screen='grading';persist()}
    else if(a==='grading-csv'){const url=URL.createObjectURL(new Blob([Export.csv(window.GradingRows||[])],{type:'text/csv;charset=utf-8'}));const link=document.createElement('a');link.href=url;link.download='bugfactory-notes.csv';document.body.appendChild(link);link.click();link.remove();URL.revokeObjectURL(url)}
    else if(a==='grading-clear'){window.GradingRows=[];persist()}
    else if(a==='revision'){Revision.active=true;Revision.reset();persist()}
    else if(a==='rev-start'){const v=document.getElementById('rev-scope')?.value||'all';Revision.start(v==='all'?'all':Number(v));persist()}
    else if(a==='rev-answer'){const c=document.querySelector('input[name="rev"]:checked');if(!c)return;Revision.answer(Number(c.value));persist()}
    else if(a==='rev-next'){Revision.next();persist()}
    else if(a==='rev-retry'){Revision.retryWrong();persist()}
    else if(a==='rev-new'){Revision.reset();persist()}
    else if(a==='rev-exit'){Revision.exit();persist()}
    else if(a==='logout'){StorageGame.logout();state=null;Revision.exit();UI.render(null)}
    else if(a==='copy'){navigator.clipboard?.writeText(document.querySelector('.code-block')?.textContent||'')}
  });
  document.addEventListener('change',async e=>{
    if(!e.target.matches('#import-file'))return;
    const input=e.target,file=input.files[0];input.value='';if(!file)return;
    let list=null;try{list=Export.states(JSON.parse(await file.text()),window.SESSIONS)}catch(_){}
    if(!list){alert('Fichier invalide ou modifié : import impossible.');return}
    const team=list[0].team;
    if(window.SESSIONS.some(s=>StorageGame.loadSession(team,s.id))&&!confirm(`Une progression existe déjà pour « ${team} » sur ce navigateur. La remplacer par le fichier importé ?`))return;
    for(const st of list){const current=Game.selectSession(st.sessionId);st.index=Math.min(Math.max(0,Number(st.index)||0),current.missions.length-1);st.results=st.results||{};st.answers=st.answers||{};st.attempts=st.attempts||{};st.screen=st.screen==='complete'?'complete':'play';StorageGame.save(st)}
    state={...(list.find(st=>st.screen!=='complete')||list[0]),screen:'sessions'};persist();
  });
  document.addEventListener('change',async e=>{
    if(!e.target.matches('#grading-files'))return;
    const rows=window.GradingRows||[];
    for(const f of e.target.files){try{rows.push(...Export.rows(JSON.parse(await f.text())).map(r=>({...r,file:f.name})))}catch(_){rows.push({team:f.name,session:'',completed:'',score:'',best:'',passed:'',total:'',attempts:'',budgetSpent:'',bonusPlayed:'',exportedAt:'',integrity:'ILLISIBLE'})}}
    window.GradingRows=rows;UI.render(state);
  });
  document.addEventListener('change',e=>{
    if(!state||state.screen!=='play')return;const m=Game.mission(state);if(!m)return;
    if(e.target.matches('input[name="answer"]')){const selected=selectedValues(m);if(selected.length>(m.maxChoices??1)){e.target.checked=false;return}const possible=selectedValues(m);if(Game.cost(m,possible)>Math.min(m.budget??Infinity,state.budget)){e.target.checked=false;return}document.querySelectorAll('.choice').forEach(c=>c.classList.toggle('selected',c.querySelector('input').checked))}
    const selected=selectedValues(m);state.answers[m.id]=selected;StorageGame.save(state);const count=document.getElementById('choice-count');const cost=document.getElementById('choice-cost');if(count)count.textContent=selected.length;if(cost)cost.textContent=Game.cost(m,selected);document.getElementById('submit-error')?.remove();
  });
  UI.render(state);
})();
