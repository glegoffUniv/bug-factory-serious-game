(function(){
  const KEY='bugFactorySaveV2',PREFIX='bugFactorySessionV2:';let volatile={};
  const teamKey=(team,id)=>PREFIX+encodeURIComponent(team)+':'+Number(id);
  function read(key){try{return localStorage.getItem(key)}catch(_){return volatile[key]??null}}
  function write(key,value){try{localStorage.setItem(key,value)}catch(_){volatile[key]=value}}
  function remove(key){try{localStorage.removeItem(key)}catch(_){}delete volatile[key]}
  window.StorageGame={logout(){remove(KEY)},load(){try{const value=JSON.parse(read(KEY));return value&&typeof value==='object'?value:null}catch(_){return null}},save(state){write(KEY,JSON.stringify(state));write(teamKey(state.team,state.sessionId),JSON.stringify(state))},loadSession(team,id){try{return JSON.parse(read(teamKey(team,id)))}catch(_){return null}},clear(){try{for(let i=localStorage.length-1;i>=0;i--){const k=localStorage.key(i);if(k===KEY||k?.startsWith(PREFIX)||k==='bugFactorySaveV1')localStorage.removeItem(k)}}catch(_){}volatile={}}};
})();
