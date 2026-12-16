(function(){
  const MODES={
    learn:{id:'learn',label:'Learn',help:'Feedback complet, tentatives illimitées, jusqu’à 3 récupérations de crédits QA.',recoveryMax:3,maxAttempts:Infinity,fullFeedback:true,courseOpen:true},
    challenge:{id:'challenge',label:'Challenge',help:'Feedback court, 2 tentatives par mission, 1 récupération de crédits QA.',recoveryMax:1,maxAttempts:2,fullFeedback:false,courseOpen:false},
    exam:{id:'exam',label:'Exam',help:'Contrôle noté : ?exam=1',recoveryMax:0,maxAttempts:1,fullFeedback:false,courseOpen:false}
  };
  const urlMode=()=>{try{const m=new URLSearchParams(location.search).get('mode');return MODES[m]&&m!=='exam'?m:'learn'}catch(_){return 'learn'}};
  window.Modes={all:MODES,get(id){return MODES[id]||MODES.learn},fromUrl:urlMode};
})();
