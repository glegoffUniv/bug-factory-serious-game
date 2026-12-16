(function(){
  const POINTS={minor:100,major:300,critical:800};
  function pythonAssertionMatches(mission,selected){
    const code=String(selected[0]||'').replace(/^code=/,'').split('\n').map(line=>line.split('#',1)[0]).join('\n');
    if(mission.codeOracle==='pandas-notna'){
      return /\bassert\s+[\w.]+\s*\[\s*['"]price['"]\s*\]\s*\.\s*notna\s*\(\s*\)\s*\.\s*all\s*\(\s*\)/.test(code);
    }
    if(!/\bdef\s+test_[A-Za-z0-9_]*\s*\(/.test(code))return false;
    const variables=new Map();
    for(const line of code.split('\n')){const assignment=line.match(/^\s*([A-Za-z_]\w*)\s*=\s*(-?\d+(?:\.\d+)?)\s*$/);if(assignment)variables.set(assignment[1],Number(assignment[2]))}
    const token='([A-Za-z_]\\w*|-?\\d+(?:\\.\\d+)?)';
    const patterns=[
      {regex:new RegExp('assert\\s+shipping\\s*\\(\\s*'+token+'\\s*\\)\\s*==\\s*'+token),input:1,expected:2},
      {regex:new RegExp('assert\\s*'+token+'\\s*==\\s*shipping\\s*\\(\\s*'+token+'\\s*\\)'),input:2,expected:1},
      {regex:new RegExp('assertEqual\\s*\\(\\s*shipping\\s*\\(\\s*'+token+'\\s*\\)\\s*,\\s*'+token),input:1,expected:2}
    ];
    const value=token=>/^-?\d/.test(token)?Number(token):variables.get(token);
    return patterns.some(pattern=>{const match=code.match(pattern.regex);return match&&value(match[pattern.input])===mission.expectedInput&&value(match[pattern.expected])===mission.expectedOutput});
  }
  function sqlQueryMatches(mission,selected){
    const query=String(selected[0]||'').replace(/^code=/,'').replace(/\s+/g,' ').trim().toLowerCase();
    if(mission.codeOracle==='sql-null-count'){
      return /^select\b/.test(query)&&/\bcategory\b/.test(query)&&/\bcount\s*\(\s*\*\s*\)/.test(query)&&/\bfrom\s+products\b/.test(query)&&/\bwhere\s+price\s+is\s+null\b/.test(query)&&/\bgroup\s+by\s+category\b/.test(query);
    }
    return false;
  }
  function evaluate(mission,selected){
    if(mission.type==='code'){
      const correct=Boolean(selected[0])&&(mission.codeLanguage==='sql'?sqlQueryMatches(mission,selected):pythonAssertionMatches(mission,selected));
      return {correct,points:correct?POINTS[mission.severity]||100:0,bugs:correct?1:0,critical:correct&&mission.severity==='critical'?1:0};
    }
    if(mission.type==='strategy'){
      const covered=new Set();
      for(const choice of mission.choices){if(selected.includes(choice[0]))for(const id of choice[3]||[])covered.add(id)}
      const detected=(mission.incidents||[]).filter(x=>covered.has(x.id));
      const critical=detected.filter(x=>x.severity==='critical').length;
      const escaped=(mission.incidents||[]).filter(x=>!covered.has(x.id));
      const points=detected.reduce((n,x)=>n+(POINTS[x.severity]||0),0);
      return {correct:escaped.length===0,points,bugs:detected.length,critical,detected:detected.map(x=>x.id),escaped:escaped.map(x=>x.id),coverage:`${detected.length}/${mission.incidents.length}`};
    }
    const expected=mission.expected||[];const got=[...selected].sort();const target=[...expected].sort();const exact=mission.requiredPlans?mission.requiredPlans.every(alts=>alts.some(pair=>pair.every(v=>got.includes(v)))):mission.requiredOnly?target.every(v=>got.includes(v)):got.length===target.length&&got.every((v,i)=>v===target[i]);
    return {correct:exact,points:exact?POINTS[mission.severity]||100:0,bugs:exact?1:0,critical:exact&&mission.severity==='critical'?1:0};
  }
  window.Scoring={pointsFor(severity){return POINTS[severity]||0},evaluate};
})();
