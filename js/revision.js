(function(){
  const shuffle=a=>{const r=[...a];for(let i=r.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[r[i],r[j]]=[r[j],r[i]]}return r};
  const prepare=q=>{const order=shuffle(q.c.map((_,i)=>i));return {id:q.id,q:q.q,c:order.map(i=>q.c[i]),a:order.indexOf(q.a),e:q.e}};
  const bank=()=>window.BONUS||{};
  const pool=scope=>scope==='all'?Object.values(bank()).flat():(bank()[scope]||[]);
  window.Revision={
    active:false,quiz:null,
    start(scope){this.quiz={scope,items:shuffle(pool(scope)).map(prepare),i:0,picked:null,answers:[]};this.active=true},
    current(){const q=this.quiz;return q&&q.i<q.items.length?q.items[q.i]:null},
    answer(choice){const q=this.quiz,item=this.current();if(!item||q.picked!==null)return null;q.picked=choice;const correct=choice===item.a;q.answers.push({item,correct});return correct},
    next(){const q=this.quiz;if(q&&q.picked!==null){q.i++;q.picked=null}},
    score(){const a=this.quiz?.answers||[];return {good:a.filter(x=>x.correct).length,total:this.quiz?.items.length||0}},
    wrong(){return (this.quiz?.answers||[]).filter(x=>!x.correct).map(x=>x.item)},
    retryWrong(){const ids=this.wrong().map(x=>x.id),all=Object.values(bank()).flat().filter(q=>ids.includes(q.id));this.quiz={scope:this.quiz.scope,items:shuffle(all).map(prepare),i:0,picked:null,answers:[]}},
    reset(){this.quiz=null},exit(){this.active=false;this.quiz=null}
  };
})();
