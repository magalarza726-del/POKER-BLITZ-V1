/* Controlled matched substitution experiments. All arms keep deck sizes and card types.
   Same seeds are paired across arms, not a guarantee of identical subsequent random draws. */
window.POKER_BLITZ_EXPERIMENTS=function({engine,cards}){
 const card=id=>cards.find(c=>c.id===id), clone=x=>JSON.parse(JSON.stringify(x));
 function slots(deck){return [...deck.cardIds.map((id,i)=>({id,group:'cardIds',i,key:'P:'+i})),...deck.hyperCardIds.map((id,i)=>({id,group:'hyperCardIds',i,key:'H:'+i}))];}
 function variant(deck,changes){const v=clone(deck),sl=slots(deck),used=new Set();for(const change of changes){const slot=sl.find(x=>x.key===change.slot);if(!slot||used.has(slot.key)||!card(change.id)||card(slot.id).type!==card(change.id).type)throw Error('Sustitución incompatible o casilla repetida.');used.add(slot.key);v[slot.group][slot.i]=change.id;}const counts={};for(const id of v.cardIds){if(!card(id)||card(id).type==='HYPER')throw Error('Power Deck inválido');counts[id]=(counts[id]||0)+1;if(counts[id]>3)throw Error('Máximo tres copias: '+card(id).name);}if(new Set(v.hyperCardIds).size!==v.hyperCardIds.length||v.hyperCardIds.some(id=>card(id)?.type!=='HYPER'))throw Error('Las HyperCards deben ser distintas.');return v;}
 async function compare({deck,opponent,changesA,changesB=null,seed=17,repeats=10,difficulty='expert',cancel={cancelled:false},onProgress}){
  if(!Number.isInteger(repeats)||repeats<1||repeats>500)throw Error('Usa de 1 a 500 semillas.');
  if(changesB&&changesA.slot===changesB.slot)throw Error('Selecciona dos casillas distintas.');
  if(!changesA||slots(deck).find(x=>x.key===changesA.slot)?.id===changesA.id||changesB&&slots(deck).find(x=>x.key===changesB.slot)?.id===changesB.id)throw Error('La carta experimental debe diferir de su control.');
  const arms=changesB?[['00',[]],['10',[changesA]],['01',[changesB]],['11',[changesA,changesB]]]:[['0',[]],['1',[changesA]]],variants=arms.map(([name,changes])=>({name,deck:variant(deck,changes)}));
  const rows=[],total=variants.length*repeats*2;
  for(let k=0;k<repeats&&!cancel.cancelled;k++)for(let seat=0;seat<2&&!cancel.cancelled;seat++)for(const arm of variants){
   if(cancel.cancelled)break;
   const p={...arm.deck,id:'experimental',participantId:'experimental',difficulty},q={...opponent,id:'rival',participantId:'rival',difficulty};
   const r=await engine.play({players:seat?[q,p]:[p,q],battleMode:'BLITZ',pokerDeckCount:1,seed:seed+k,maxRounds:60,summaryOnly:true,cancel});
   if(r.cancelled)break;
   const me=r.players.find(x=>x.participantId==='experimental'),other=r.players.find(x=>x.participantId==='rival');
   rows.push({arm:arm.name,seed:seed+k,seat:seat+1,finished:r.finished?1:0,win:r.finished&&r.winnerIds.includes(me.id)?1/r.winnerIds.length:0,netChips:me.netChips,rivalChips:other.netChips,margin:me.netChips-other.netChips,rounds:r.rounds,incidents:r.incidents.length});
   onProgress?.(rows.length,total);
  }
  // A partially executed matched block is not used for inference.
  const complete=new Map();for(const row of rows){const key=row.seed+':'+row.seat;const arr=complete.get(key)||[];arr.push(row);complete.set(key,arr);}
  const eligible=[...complete.values()].filter(a=>a.length===variants.length&&a.every(x=>x.finished&&x.incidents===0));const validSeeds=new Set(eligible.filter(a=>eligible.some(b=>b[0].seed===a[0].seed&&b[0].seat!==a[0].seat)).map(a=>a[0].seed));const blocks=eligible.filter(a=>validSeeds.has(a[0].seed));
  const valid=blocks.flat(),mean=(arm,key)=>{let a=valid.filter(x=>x.arm===arm);return a.length?a.reduce((n,x)=>n+x[key],0)/a.length:null;};
  const results=variants.map(a=>({arm:a.name,n:valid.filter(x=>x.arm===a.name).length,win:mean(a.name,'win'),margin:mean(a.name,'margin'),rounds:mean(a.name,'rounds')}));
  const interaction=key=>{const a=results.map(r=>r[key]);return a.some(v=>v==null)?null:changesB?a[3]-a[1]-a[2]+a[0]:a[1]-a[0];};
  // Pair seats within each seed, then estimate dispersion across independent seeds.
  const bySeed=new Map();for(const b of blocks){let v=b.map(x=>x.margin),delta=changesB?v[3]-v[1]-v[2]+v[0]:v[1]-v[0],key=b[0].seed,list=bySeed.get(key)||[];list.push(delta);bySeed.set(key,list);}
  const diffs=[...bySeed.values()].filter(v=>v.length===2).map(v=>(v[0]+v[1])/2),avg=diffs.reduce((a,b)=>a+b,0)/Math.max(1,diffs.length),se=diffs.length>1?Math.sqrt(diffs.reduce((a,b)=>a+(b-avg)**2,0)/(diffs.length-1)/diffs.length):null;
  return {rows,results,matchedBlocks:blocks.length,discardedBlocks:complete.size-blocks.length,marginDelta:interaction('margin'),winDelta:interaction('win'),seedCount:diffs.length,approxMarginCI:se==null?null:[avg-1.96*se,avg+1.96*se],cancelled:cancel.cancelled};
 }
 return {slots,variant,compare};
};