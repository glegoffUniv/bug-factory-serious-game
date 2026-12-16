(function(){
  const SALT='bug-factory-v1:';
  function sha256(str){
    const s=unescape(encodeURIComponent(str)),bytes=[];
    for(let i=0;i<s.length;i++)bytes.push(s.charCodeAt(i));
    const primes=[];for(let n=2;primes.length<64;n++){if(primes.every(p=>n%p))primes.push(n)}
    const frac=x=>Math.floor((x-Math.floor(x))*4294967296);
    const K=primes.map(p=>frac(Math.cbrt(p)));let H=primes.slice(0,8).map(p=>frac(Math.sqrt(p)));
    const bits=bytes.length*8;bytes.push(0x80);while(bytes.length%64!==56)bytes.push(0);
    for(const v of [Math.floor(bits/4294967296),bits>>>0])for(let i=24;i>=0;i-=8)bytes.push((v>>>i)&255);
    const rotr=(x,n)=>(x>>>n)|(x<<(32-n));
    for(let off=0;off<bytes.length;off+=64){
      const w=new Array(64);
      for(let i=0;i<16;i++)w[i]=(bytes[off+4*i]<<24)|(bytes[off+4*i+1]<<16)|(bytes[off+4*i+2]<<8)|bytes[off+4*i+3];
      for(let i=16;i<64;i++){const s0=rotr(w[i-15],7)^rotr(w[i-15],18)^(w[i-15]>>>3),s1=rotr(w[i-2],17)^rotr(w[i-2],19)^(w[i-2]>>>10);w[i]=(w[i-16]+s0+w[i-7]+s1)|0}
      let [a,b,c,d,e,f,g,h]=H;
      for(let i=0;i<64;i++){const S1=rotr(e,6)^rotr(e,11)^rotr(e,25),ch=(e&f)^(~e&g),t1=(h+S1+ch+K[i]+w[i])|0,S0=rotr(a,2)^rotr(a,13)^rotr(a,22),maj=(a&b)^(a&c)^(b&c),t2=(S0+maj)|0;h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0}
      const r=[a,b,c,d,e,f,g,h];H=H.map((v,i)=>(v+r[i])|0);
    }
    return H.map(v=>(v>>>0).toString(16).padStart(8,'0')).join('');
  }
  const sign=data=>sha256(SALT+JSON.stringify(data));
  function build(team,sessions,load){
    const out=[];
    for(const s of sessions){
      const st=load(team,s.id);if(!st)continue;
      out.push({sessionId:s.id,completed:st.screen==='complete',score:st.score||0,best:st.best||0,bugs:st.bugs||0,critical:st.critical||0,budgetSpent:st.budgetSpent||0,bonusPlayed:(st.bonusSeen||[]).length,missions:s.missions.map(m=>({id:m.id,passed:Boolean(st.results?.[m.id]?.correct),attempts:st.attempts?.[m.id]||0})),state:st});
    }
    const data={app:'bug-factory',version:1,team,exportedAt:new Date().toISOString(),sessions:out};
    return {data,hash:sign(data)};
  }
  const verify=file=>Boolean(file&&file.data&&typeof file.hash==='string'&&file.hash===sign(file.data));
  function states(file,sessions){
    if(!verify(file)||file.data.app!=='bug-factory')return null;
    const out=(file.data.sessions||[]).map(s=>s.state).filter(st=>st&&typeof st==='object'&&st.team===file.data.team&&sessions.some(x=>x.id===st.sessionId));
    return out.length?out:null;
  }
  function rows(file){
    const valid=verify(file);
    return (file?.data?.sessions||[]).map(s=>({team:file.data.team,session:s.sessionId,completed:s.completed?'oui':'non',score:s.score,best:s.best,passed:s.missions.filter(m=>m.passed).length,total:s.missions.length,attempts:s.missions.reduce((n,m)=>n+m.attempts,0),budgetSpent:s.budgetSpent,bonusPlayed:s.bonusPlayed,exportedAt:file.data.exportedAt,integrity:valid?'valide':'MODIFIÉ'}));
  }
  const HEADER=['Équipe','Session','Terminée','Score','Meilleur score','Missions réussies','Missions totales','Tentatives','Budget dépensé','Bonus joués','Exporté le','Intégrité'];
  const cell=v=>`"${String(v).replace(/"/g,'""')}"`;
  function csv(list){return '\ufeff'+[HEADER,...list.map(r=>[r.team,r.session,r.completed,r.score,r.best,r.passed,r.total,r.attempts,r.budgetSpent,r.bonusPlayed,r.exportedAt,r.integrity])].map(r=>r.map(cell).join(';')).join('\n')}
  window.Export={sha256,build,verify,states,rows,csv};
})();
