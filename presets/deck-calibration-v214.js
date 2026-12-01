/* Calibration lab: deterministic search, disjoint seed ranges, locked validation candidate.
   Optimizes distance from 50% rather than maximizing win rate. No official deck is mutated. */
window.POKER_BLITZ_CALIBRATION=function({engine,cards}){
 const lookup=new Map(cards.map(c=>[c.id,c])),clone=x=>JSON.parse(JSON.stringify(x)),mean=a=>a.length?a.reduce((s,x)=>s+x,0)/a.length:null;
 const rng=seed=>{let x=(seed>>>0)||0x9e3779b9;return n=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)%Math.max(1,n);}};
 const signature=d=>JSON.stringify([[...d.cardIds].sort(),[...d.hyperCardIds].sort()]);
 function validate(d){
  if(!Array.isArray(d?.cardIds)||!Array.isArray(d?.hyperCardIds))throw Error('Deck inválido.');
  const h=d.hyperCardIds.length,n=d.cardIds.length,counts={};
  if(h>3||n<20+2*h||n>30+2*h||new Set(d.hyperCardIds).size!==h||d.hyperCardIds.some(id=>lookup.get(id)?.type!=='HYPER'))throw Error('HyperZone o tamaño ilegal.');
  for(const id of d.cardIds){const t=lookup.get(id)?.type;if(!['SUPER','COUNTER'].includes(t)||(counts[id]=(counts[id]||0)+1)>3)throw Error('Power Deck ilegal: '+id);}
  return true;
 }
 function variants(deck,{count=8,maxChanges=2,seed=17,lockedIds=[],allowHyper=false}={}){
  validate(deck);if(!Number.isInteger(count)||count<1||count>100||!Number.isInteger(maxChanges)||maxChanges<1||maxChanges>5)throw Error('Límites de búsqueda inválidos.');
  const random=rng(seed),locked=new Set(lockedIds),seen=new Set([signature(deck)]),out=[];
  const slots=[...deck.cardIds.map((id,i)=>({id,i,group:'cardIds'})),...(allowHyper?deck.hyperCardIds.map((id,i)=>({id,i,group:'hyperCardIds'})):[])].filter(s=>!locked.has(s.id));
  for(let attempt=0;attempt<count*80&&out.length<count&&slots.length;attempt++){
   const d=clone(deck),available=slots.slice(),changes=[],target=1+random(Math.min(maxChanges,slots.length));
   while(changes.length<target&&available.length){
    const s=available.splice(random(available.length),1)[0],pool=cards.filter(c=>c.type===lookup.get(s.id).type&&c.id!==s.id&&!locked.has(c.id)&&(s.group==='hyperCardIds'?!d.hyperCardIds.includes(c.id):d.cardIds.filter(id=>id===c.id).length<3));
    if(!pool.length)continue;const to=pool[random(pool.length)].id;d[s.group][s.i]=to;changes.push({group:s.group,index:s.i,from:s.id,to});
   }
   const key=signature(d);if(!changes.length||seen.has(key))continue;validate(d);seen.add(key);out.push({id:'V'+(out.length+1),deck:d,changes});
  }
  return out;
 }
 function evaluate(rows,ids){
  const by=ids.map(id=>{const q=rows.filter(r=>r.rivalId===id);return {id,n:q.length,win:mean(q.map(r=>r.win)),margin:mean(q.map(r=>r.margin))};});
  if(by.some(x=>x.win==null))return null;
  const win=mean(by.map(x=>x.win)),deviation=Math.abs(win-.5),matchupDeviation=mean(by.map(x=>Math.abs(x.win-.5)));
  return {n:rows.length,win,margin:mean(by.map(x=>x.margin)),deviation,matchupDeviation,loss:deviation+.25*matchupDeviation,byRival:by};
 }
 function paired(a,b,ids){
  const key=r=>r.rivalId+'|'+r.seed+'|'+r.seat,ok=r=>r.finished&&r.incidents===0,am=new Map(a.filter(ok).map(r=>[key(r),r])),bm=new Map(b.filter(ok).map(r=>[key(r),r])),seeds=[...new Set(a.map(r=>r.seed))].filter(seed=>ids.every(id=>[1,2].every(seat=>am.has(id+'|'+seed+'|'+seat)&&bm.has(id+'|'+seed+'|'+seat))));
  const ar=[],br=[];for(const seed of seeds)for(const id of ids)for(const seat of [1,2]){const k=id+'|'+seed+'|'+seat;ar.push(am.get(k));br.push(bm.get(k));}
  const base=evaluate(ar,ids),candidate=evaluate(br,ids);
  return {seeds,ar,br,base,candidate,improvement:base&&candidate?base.loss-candidate.loss:null};
 }
 function interval(p,ids,seed){
  if(p.seeds.length<2)return null;const random=rng(seed),groups=p.seeds.map(s=>[p.ar.filter(r=>r.seed===s),p.br.filter(r=>r.seed===s)]),values=[];
  for(let j=0;j<500;j++){let a=[],b=[];for(let k=0;k<groups.length;k++){const g=groups[random(groups.length)];a.push(...g[0]);b.push(...g[1]);}values.push(evaluate(a,ids).loss-evaluate(b,ids).loss);}
  values.sort((a,b)=>a-b);return [values[Math.floor(.025*(values.length-1))],values[Math.floor(.975*(values.length-1))]];
 }
 async function run({deck,rivals,count=8,maxChanges=2,seed=17000,trainSeeds=3,holdoutSeeds=10,lockedIds=[],allowHyper=false,difficulty='expert',cancel={cancelled:false},onProgress}){
  validate(deck);if(!Array.isArray(rivals)||rivals.length<1||rivals.length>11||new Set(rivals.map(r=>r.id)).size!==rivals.length)throw Error('Selecciona rivales distintos.');
  for(const r of rivals)validate(r);
  if(!Number.isSafeInteger(seed)||seed<1||seed>0x7fffffff-2000000||!Number.isInteger(trainSeeds)||trainSeeds<1||trainSeeds>100||!Number.isInteger(holdoutSeeds)||holdoutSeeds<1||holdoutSeeds>200)throw Error('Semillas o repeticiones fuera de rango.');
  if(!['beginner','intermediate','expert'].includes(difficulty))throw Error('Dificultad inválida.');
  if(!Array.isArray(lockedIds)||lockedIds.some(id=>!lookup.has(id)))throw Error('Bloqueos inválidos.');
  const candidates=variants(deck,{count,maxChanges,seed,lockedIds,allowHyper}),ids=rivals.map(r=>r.id),rows=[],ranking=[],base={id:'BASE',deck:clone(deck),changes:[]},total=((candidates.length+1)*trainSeeds+2*holdoutSeeds)*rivals.length*2;
  let done=0;
  async function games(v,phase,n,start){
   const batch=[];
   for(let k=0;k<n&&!cancel.cancelled;k++)for(const rival of rivals)for(let seat=1;seat<=2&&!cancel.cancelled;seat++){
    const sd=start+k,me={...v.deck,participantId:'study',difficulty,aiPolicy:null},op={...rival,participantId:'rival',difficulty,aiPolicy:null};let row={phase,variant:v.id,rivalId:rival.id,rivalName:rival.name,seed:sd,seat,finished:0,incidents:0,win:0,margin:0,rounds:0};
    try{const r=await engine.play({players:seat===1?[me,op]:[op,me],battleMode:'BLITZ',pokerDeckCount:1,seed:sd,maxRounds:60,summaryOnly:true,cancel});
     if(r.cancelled||cancel.cancelled)break;const p=r.players.find(x=>x.participantId==='study'),q=r.players.find(x=>x.participantId==='rival');row={...row,finished:+r.finished,incidents:r.incidents.length,win:r.finished&&r.winnerIds.includes(p.id)?1/r.winnerIds.length:0,margin:p.netChips-q.netChips,rounds:r.rounds};
    }catch(err){row.incidents=1;row.error=String(err.message||err);}
    rows.push(row);batch.push(row);done++;onProgress?.({done,total,phase,variant:v.id});
   }return batch;
  }
  const baseline=await games(base,'train',trainSeeds,seed);
  for(const v of candidates){if(cancel.cancelled)break;const trial=await games(v,'train',trainSeeds,seed),p=paired(baseline,trial,ids);ranking.push({id:v.id,changes:v.changes,validSeeds:p.seeds.length,baseline:p.base,candidate:p.candidate,improvement:p.improvement});}
  ranking.sort((a,b)=>(b.improvement??-Infinity)-(a.improvement??-Infinity)||a.id.localeCompare(b.id));
  // Lock the best training candidate BEFORE looking at the holdout. Never select another using holdout outcomes.
  const best=ranking.find(r=>r.validSeeds===trainSeeds&&r.improvement>1e-9),chosen=candidates.find(v=>v.id===best?.id);
  let validation=null,status=cancel.cancelled?'cancelled':'no-candidate';
  if(chosen&&!cancel.cancelled){const a=await games(base,'holdout',holdoutSeeds,seed+1000000),b=await games(chosen,'holdout',holdoutSeeds,seed+1000000),p=paired(a,b,ids),ci=interval(p,ids,seed+2000000),reasons=[];
   if(p.seeds.length!==holdoutSeeds)reasons.push('Bloques incompletos o con incidencias');
   if(holdoutSeeds<10||rivals.length<5)reasons.push('Muestra mínima: 10 semillas y 5 rivales');
   if(p.improvement==null||p.improvement<=1e-9)reasons.push('No mejora la distancia al equilibrio');
   if(!ci||ci[0]<=0)reasons.push('Intervalo exploratorio incluye cero');
   if(p.candidate&&(p.candidate.win<.35||p.candidate.win>.65))reasons.push('Tasa global fuera de 35–65%');
   if(p.base&&p.candidate&&p.candidate.byRival.some((v,i)=>Math.abs(v.win-.5)>Math.max(.35,Math.abs(p.base.byRival[i].win-.5)+.10)))reasons.push('Un emparejamiento se desequilibra');
   validation={baseline:p.base,candidate:p.candidate,improvement:p.improvement,ci,validSeeds:p.seeds.length,reasons};status=cancel.cancelled?'cancelled':reasons.length?'not-validated':'recommended';
  }
  return {version:'2.1.4',status,settings:{seed,trainSeeds,holdoutSeeds,difficulty,count,maxChanges,lockedIds,allowHyper,rivals:ids},deckId:deck.id,deckName:deck.name,ranking,chosen:chosen?{id:chosen.id,changes:chosen.changes,deck:chosen.deck}:null,validation,rows,done,total,cancelled:cancel.cancelled};
 }
 return {validate,variants,evaluate,paired,run};
};