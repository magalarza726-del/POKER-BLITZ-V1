/* Poker Blitz: assisted effects with real state changes and explicit supported-card registry. */
window.POKER_BLITZ_ASSISTED_EFFECTS = function createAssistedEffects(ctx){
  const sim=()=>ctx.sim(), card=id=>ctx.card(id), links=()=>ctx.links?.(), draw=(pid,n=1)=>{const st=sim().states[pid];let moved=0;for(let i=0;i<n;i++){if(!sim().pokerDrawPile.length)break;const c=ctx.drawPoker(pid,st,'Efecto asistido: robar Poker Card');if(c)moved++}return moved};
  const pile=(pid)=>sim().states[pid], opponents=pid=>sim().decks.filter(p=>p.id!==pid&&(!sim().eligiblePlayers||sim().eligiblePlayers.includes(p.id)));
  const random=n=>n<=1?0:ctx.random(n), popPoker=(pid,n=1,attacker=null,exclude=[])=>{const st=pile(pid),out=[];for(let i=0;i<n&&st.pokerHand.length;i++){const permitted=st.pokerHand.map((c,j)=>({c,j})).filter(x=>!exclude.includes(x.c.id)&&!links()?.protectedCard(pid,x.c));if(!permitted.length)break;const choice=(attacker==null||attacker===pid)&&ctx.choosePokerPayment?[...permitted].sort((a,b)=>ctx.choosePokerPayment(pid,a.c)-ctx.choosePokerPayment(pid,b.c))[0]:permitted[random(permitted.length)];out.push(st.pokerHand.splice(choice.j,1)[0]);}if(links())links().onPokerOut(pid,out);else sim().pokerDrawPile=ctx.shuffle([...sim().pokerDrawPile,...out]);return out};
  const pushPower=(pid,n=1,ignoreLimit=false)=>{const s=pile(pid);ctx.manual().own(pid);let count=0;for(let k=0;k<n;k++){ctx.preparePowerDraw?.();if(!s.drawPile.length)break;const index=random(s.drawPile.length),cid=s.drawPile.splice(index,1)[0],owner=s.drawOwners.splice(index,1)[0]||pid;s.hand.push(cid);s.handOwners.push(owner);ctx.metric?.(cid,'seen');count++}return count};
  const popPower=(pid,n=1)=>{const s=pile(pid),moved=[];for(let k=0;k<n;k++){const allowed=s.hand.map((c,i)=>({c,i})).filter(x=>!s.activeHyper.includes(x.i));if(!allowed.length)break;const pick=ctx.choosePowerPayment?[...allowed].sort((a,b)=>ctx.choosePowerPayment(pid,a.c)-ctx.choosePowerPayment(pid,b.c))[0]:allowed[random(allowed.length)],it=ctx.manual().take(pid,pick.i);ctx.manual().giveBack(it.cardId,it.ownerId);moved.push(it.cardId);ctx.metric?.(it.cardId,'discarded')}return moved};
  const movePoker=(from,to,n=1)=>{const st=pile(from),dst=pile(to),out=[];for(let k=0;k<n&&st.pokerHand.length;k++){const allowed=st.pokerHand.map((c,i)=>({c,i})).filter(x=>!links()?.protectedCard(from,x.c));if(!allowed.length)break;const x=st.pokerHand.splice(allowed[random(allowed.length)].i,1)[0];dst.pokerHand.push(x);out.push(x)}links()?.cleanup();return out};
  const swapPoker=(a,b,n=1,onPair=null)=>{const x=pile(a),y=pile(b),eligible=(pid,st)=>st.pokerHand.map((c,i)=>({c,i})).filter(v=>!links()?.protectedCard(pid,v.c)),ax=eligible(a,x),by=eligible(b,y),count=Math.min(n,ax.length,by.length),pairs=[];for(let k=0;k<count;k++)pairs.push([ax.splice(random(ax.length),1)[0],by.splice(random(by.length),1)[0]]);for(const [u,v] of pairs){onPair?.(u.c,v.c);x.pokerHand[u.i]=v.c;y.pokerHand[v.i]=u.c;}links()?.cleanup();return count};
  const addChips=(pid,n,bonusAllowed=true)=>{const st=pile(pid),before=st.chips||0;
     const reward=bonusAllowed&&n>0&&st.currentPhase==='MAIN'&&(st.investorBonus||0)<2&&st.activeHyper.some(i=>st.hand[i]==='catalog_v3_049')?1:0;if(reward)st.investorBonus=(st.investorBonus||0)+1;
     st.chips=Math.max(0,before+n+reward);
     if(reward)log(pid,'049','Gran Inversor: +1 ficha adicional por efecto de Power Card en Main Phase.');
     return st.chips-before;};
  const log=(pid,id,description)=>ctx.log(pid,'Efecto asistido',description,card(id)||card('catalog_v3_'+id)||null);
  const ids=(s)=>new Set(s);
  const usable=ids(['004','006','007','009','010','011','012','013','014','015','016','017','018','019','020','021','022','023','026','031','032','033','034','036','037','039','040','041','045','047','052','053','054','055','056','057','061','063','065','066','067','068','069','070','073','074','075','076']);
  const hypers=ids(['001','003','025','029','030','035','042','043','044','046','049','062','071','072']);
  let queue=[],pending=null,pendingShield=null,deferred=[],rollingEffect=null,currentItem=null;
  function supported(id){const match=String(id||'').match(/catalog_v3_(\d{3})/);const code=match?.[1];return !!code&&(usable.has(code)||hypers.has(code));}
  const val=c=>({J:11,Q:12,K:13,A:14}[c.rank]||Number(c.rank));
  const family={ '040':'046','045':'046','047':'046','023':'062','057':'062','061':'062','063':'062' };
  const exempt=(pid,id)=>!!family[id]&&active(pid,family[id])&&!pile(pid).familySpent?.[family[id]];
  function useExempt(pid,id){if(!exempt(pid,id))return false;const st=pile(pid);(st.familySpent??={})[family[id]]=true;return true;}
  function copyCandidates(pid){const s=pile(pid);if(!s)return [];return (s.assistedPlayedSupers||[]).filter(x=>x.turn===s.turnsTaken&&x.round===sim().round&&x.cardId!=='catalog_v3_017'&&supported(x.cardId)&&canPlay(x.cardId,pid)).map(x=>x.cardId);}
  function canPlay(id,pid){if(!supported(id))return false;const s=pile(pid);if(!s)return false;const num=String(id).slice(-3),freePoker=s.pokerHand.filter(c=>!links()?.protectedCard(pid,c)).length;const freePower=s.hand.filter(x=>x===id).length?Math.max(0,s.hand.length-s.activeHyper.length-1):s.hand.length-s.activeHyper.length;
    const costPoker={ '007':1,'076':2 }; const costPower={'032':1,'066':1,'073':2};
    if((costPoker[num]||0)>freePoker)return false;
    if((costPower[num]||0)>freePower)return false;
    // Sobrecarga de mejoras no busca HyperCards en el Power Deck.
    if(num==='031'&&(s.chips||0)<1)return false;
    if(num==='007'&&!(s.usedHyperThisTurn||[]).length)return false;
    if(num==='069'&&new Set(s.pokerHand.filter(c=>!links()?.protectedCard(pid,c)).map(c=>c.rank)).size<2)return false;
    if(['021','026'].includes(num)&&(!freePoker||!opponents(pid).length))return false;
    if(num==='070'&&!freePoker)return false;
    if(num==='074'&&s.chips<2)return false;
    if(num==='071'&&s.loanDue!=null)return false;
    if(num==='066'&&!opponents(pid).some(p=>pile(p.id).pokerHand.some(c=>!links()?.protectedCard(p.id,c))))return false;
    if(num==='076'&&!opponents(pid).some(p=>pile(p.id).chips>=s.chips+5))return false;
    if(num==='068'&&!sim().chain?.chargeEvent)return false;
    if(num==='075'&&!sim().pendingHyper&&!sim().pendingHyperActivationCardId)return false;
    if(num==='067'&&!sim().pendingShield)return false;
    // Manipulador se valida en el momento de tirar el dado; en Prueba Asistida puede preparar la próxima tirada.
    if(['006','009','010','012','013','026','038','048','052','055','056','064'].includes(num)&&!opponents(pid).length)return false;
    if(num==='008'&&!s.activeHyper.length)return false;
    if(num==='009'&&!opponents(pid).some(p=>pile(p.id).chips>=5))return false;
    if(num==='010'&&(!s.pokerHand.length||!opponents(pid).some(p=>pile(p.id).pokerHand.length)))return false;
    if(num==='012'&&(!s.pokerHand.length&&!s.hand.length||!opponents(pid).some(p=>pile(p.id).pokerHand.length||pile(p.id).hand.length)))return false;
    if(num==='013'&&(!s.pokerHand.some(c=>!links()?.protectedCard(pid,c))||!opponents(pid).some(p=>pile(p.id).pokerHand.some(c=>!links()?.protectedCard(p.id,c)))))return false;
    if(num==='023'&&!exempt(pid,num)&&freePoker<3)return false;
     if(num==='023'&&!s.pokerHand.some(c=>!links()?.protectedCard(pid,c)&&/^([2-9]|10)$/.test(c.rank)))return false;
    if(num==='026'&&(!opponents(pid).length||!s.pokerHand.some(c=>!links()?.protectedCard(pid,c))))return false;
    if(num==='055'&&!opponents(pid).some(p=>pile(p.id).chips>=5&&pile(p.id).hand.length>pile(p.id).activeHyper.length))return false;
    if(num==='056'&&!opponents(pid).some(p=>pile(p.id).pokerHand.filter(c=>!links()?.protectedCard(p.id,c)).length>=2))return false;
    if(num==='047'&&!exempt(pid,num)&&freePoker<4)return false;
    if(num==='047'&&!opponents(pid).some(p=>pile(p.id).pokerHand.filter(c=>!links()?.protectedCard(p.id,c)).length>=2))return false;
    if(num==='051'&&!sim().decks.some(p=>pile(p.id).activeHyper.length))return false;
    // Agujero Negro también puede reaccionar a un efecto de dados todavía sin resolver.
    if((num==='057'||num==='063')&&!exempt(pid,num)&&freePoker<2)return false;
    if(num==='017'&&!copyCandidates(pid).length)return false;

    if(num==='040'&&freePoker<(!exempt(pid,num)?5:1))return false;
    if(num==='005'&&new Set(s.activeHyper.map(i=>String(s.hand[i]).slice(-3)).filter(x=>links()?.artifacts.has(x))).size<3)return false;
    if(num==='004'&&!sim().chain?.stack?.[0])return false;
     if(['010','033','034'].includes(num)&&ctx.type?.(card(sim().chain?.stack?.[0]?.cardId))!=='SUPER')return false;
     if(num==='052'&&ctx.type?.(card(sim().pendingHyperActivationCardId||sim().pendingHyper?.cardId||sim().chain?.stack?.[0]?.cardId))!=='HYPER')return false;
    if(num==='041'&&!s.pokerHand.some((c,i)=>s.pokerHand.slice(i+1).some(b=>val(c)+val(b)===21)))return false;

    if(['045','061'].includes(num)){const wanted=num==='045'?['A']:['J','Q','K'],matches=s.pokerHand.filter(c=>wanted.includes(c.rank)),reserve=matches.some(c=>links()?.protectedCard(pid,c))?0:1,cost=num==='045'?1:2;if(!matches.length||!exempt(pid,num)&&(freePoker-reserve<cost||num==='045'&&freePower<1))return false;}

    const description=String(card(id)?.description||'');let cap=Infinity,period='TURN';
    let m=description.match(/hasta\s+(\d+)\s+veces\s+por\s+turno/i);
    if(m)cap=Number(m[1]);else if(/una\s+vez\s+por\s+turno/i.test(description))cap=1;
    m=description.match(/m[aá]ximo\s+(\d+)\s+activaci[oó]n(?:es)?\s+por\s+jugador\s+por\s+ronda/i);
    if(m){cap=Number(m[1]);period='ROUND'}
    const counter=period==='ROUND'?String(sim().round):String(s.turnsTaken||0),key=period+':'+counter+':'+id;
    return (s.assistedUses?.[key]||0)<cap;
  }
  function markUsed(id,pid){const s=pile(pid);const desc=String(card(id)?.description||'');const type=/por\s+jugador\s+por\s+ronda/i.test(desc)?'ROUND':'TURN',ref=type==='ROUND'?String(sim().round):String(s.turnsTaken||0),key=type+':'+ref+':'+id;s.assistedUses??={};s.assistedUses[key]=(s.assistedUses[key]||0)+1;}
  function target(pid,title,callback,eligible=null){
    const options=title==='El gran tifón'?sim().decks.filter(p=>!sim().eligiblePlayers||sim().eligiblePlayers.includes(p.id)):opponents(pid);
    const players=eligible?options.filter(p=>eligible(p.id,pile(p.id))):options;
    if(!players.length){log(pid,'','Este efecto necesita otro jugador. No hay objetivo válido.');return true}
    pending={kind:'target',players,title,callback,sourcePid:pid,hadCounter:!!currentItem?.hadCounter||!!sim().chain?.stack?.[1]};
    ctx.setModal({type:'assisted-target'});ctx.render();return false;
  }
  function openChoice(p){pending=p;ctx.setModal({type:'assisted-choice'});ctx.render();return false;}
  function finishChoice(){
    pending=null;ctx.setModal(null);links()?.cleanup();drain();
  }
  const pokerValue=c=>({A:14,K:13,Q:12,J:11})[c?.rank]||Number(c?.rank)||0;
  function choiceOptions(){
    if(!pending||pending.kind==='target')return [];
    const p=pending,actor=pile(p.pid);
    if(p.kind==='deal'){
      if(p.phase==='offer')return actor.hand.map((cid,i)=>({value:'offer:'+i,label:card(cid).name,score:0})).filter((x,i)=>!actor.activeHyper.includes(i));
      const offered=actor.hand[p.offer],valuation=ctx.cardScore?.(p.enemy,offered);return [{value:'reject',label:'Rechazar el trato',score:0},...pile(p.enemy).pokerHand.filter(c=>!links()?.protectedCard(p.enemy,c)).map(c=>({value:'accept:'+c.id,label:'Aceptar entregando '+c.rank+' '+c.suit,score:valuation==null?1:valuation-3-(ctx.pokerCardValue?.(p.enemy,c)||0)}))];
    }
    if(p.kind==='cut')return pile(p.enemy).activeHyper.map(i=>({value:'cut:'+i,label:card(pile(p.enemy).hand[i]).name,score:1}));
    if(p.kind==='reroll')return [{value:'keep',label:'Conservar '+p.base,score:p.favorable?5:0},{value:'reroll',label:'Repetir dado (resultado obligatorio)',score:p.favorable?0:5}];
    if(p.kind==='storm-direction')return [{value:'right',label:'Hacia la derecha',score:1},{value:'left',label:'Hacia la izquierda',score:1}];
    if(p.kind==='storm-select')return [{value:'finish',label:'Entregar '+p.selected.length+' carta(s)',score:p.selected.length>=2?10:0},...actor.pokerHand.filter(c=>!links()?.protectedCard(p.pid,c)&&!p.selected.includes(c.id)&&p.selected.length<2).map(c=>({value:'storm:'+c.id,label:c.rank+' '+c.suit,score:Math.max(.1,4-(ctx.pokerCardValue?.(p.pid,c)||0))}))];
    if(p.kind==='family-payout')return [{value:'finish',label:'Cobrar '+p.selected.length+' carta(s)',score:p.selected.length?1:0},...actor.pokerHand.filter(c=>p.wanted.includes(c.rank)&&!p.selected.includes(c.id)&&p.selected.length<p.max).map(c=>({value:'family:'+c.id,label:c.rank+' '+c.suit,score:5}))];
    if(p.kind==='share-choice'||p.kind==='whirl-choice')return actor.pokerHand.filter(c=>!links()?.protectedCard(p.pid,c)).map(c=>({value:'give:'+c.id,label:c.rank+' '+c.suit,score:10-(ctx.pokerCardValue?.(p.pid,c)||0)}));
    if(p.kind==='royal-target')return actor.pokerHand.filter(c=>!links()?.protectedCard(p.pid,c)&&/^([2-9]|10)$/.test(c.rank)).map(c=>({value:'royal:'+c.id,label:c.rank+' '+c.suit,score:10-(ctx.pokerCardValue?.(p.pid,c)||0)}));
    if(p.kind==='royal-rank')return ['J','Q','K'].map(rank=>({value:rank,label:rank,score:actor.pokerHand.filter(c=>c.rank===rank).length}));
    if(p.kind==='blackjack')return actor.pokerHand.flatMap((c,i)=>actor.pokerHand.slice(i+1).filter(b=>val(c)+val(b)===21).map(b=>({value:'bj:'+c.id+'|'+b.id,label:c.rank+' '+c.suit+' + '+b.rank+' '+b.suit,score:10-(ctx.pokerCardValue?.(p.pid,c)||0)-(ctx.pokerCardValue?.(p.pid,b)||0)})));
    if(p.kind==='color-miss')return [{value:'bottom',label:'Devolver al fondo',score:0},...actor.pokerHand.filter(c=>!links()?.protectedCard(p.pid,c)).map(c=>({value:'swap:'+c.id,label:'Intercambiar '+c.rank+' '+c.suit+' por '+p.revealed.rank+' '+p.revealed.suit,score:(ctx.pokerCardValue?.(p.pid,p.revealed)||0)-(ctx.pokerCardValue?.(p.pid,c)||0)}))];
    if(p.kind==='pay-poker'){
      const chosen=actor.pokerHand.filter(c=>p.selected.includes(c.id));
      const options=actor.pokerHand.filter(c=>!links()?.protectedCard(p.pid,c)&&!p.selected.includes(c.id)&&(p.cardId!=='069'||!chosen.some(x=>x.rank===c.rank))).map(c=>({value:'pay:'+c.id,label:c.rank+' '+c.suit,score:Math.max(.1,5-(ctx.pokerCardValue?.(p.pid,c)||0))}));
      if(['070','065'].includes(p.cardId))options.push({value:'finish',label:'Terminar selección',score:p.selected.length>=(p.cardId==='065'?1:2)?5:0});return options;
    }
    if(p.kind==='hyper-search')return actor.drawPile.map((id,i)=>({value:'hyper:'+i,label:card(id)?.name||id,score:ctx.cardScore?.(p.pid,id)||1}))
      .filter(x=>ctx.type?.(card(actor.drawPile[Number(x.value.slice(6))]))==='HYPER');
    if(p.kind==='secuaz'){
      const victim=pile(p.enemy),options=[];
      const chips=Math.floor(Math.max(0,victim.chips||0)/10);
      if(chips>=1)options.push({value:'chips',label:'Robarle '+chips+' ficha(s), una por cada 10',score:chips*1.8});
      if(victim.hand.some((_,i)=>!victim.activeHyper.includes(i)))options.push({value:'power',label:'Activar una de sus Power Cards al azar como propia',score:1.6});
      return options;
    }
    if(p.kind==='maestro'){
      const victim=pile(p.enemy),slots=victim.hand.filter((_,i)=>!victim.activeHyper.includes(i));
      const options=[];
      if(victim.chips>=5)options.push({value:'chips',label:'Robarle 1 ficha',score:1.8});
      // Ya no existe opción de robar dos Poker Cards.
      if(slots.length)options.push({value:'power',label:'Activar una Power Card aleatoria del rival; devolverla si no es aplicable',score:1.6});
      return options;
    }
    if(p.kind==='color')return ['S','H','D','C'].map(suit=>({value:'suit:'+suit,label:({S:'Picas',H:'Corazones',D:'Diamantes',C:'Tréboles'})[suit],score:0}));
    if(p.kind==='peek')return p.cards.map((c,i)=>({value:'peek:'+i,label:c.rank+' de '+c.suit,score:p.phase==='take'?pokerValue(c):0}));
    if(p.kind==='spy'){
      const target=p.phase==='attack'?p.enemy:p.owner,st=pile(target);
      return st.pokerHand.filter(c=>!links()?.protectedCard(target,c)).map(c=>({value:'poker:'+c.id,label:'Poker Card: '+c.rank+' de '+c.suit,score:pokerValue(c)}))
        .concat(st.hand.map((cid,i)=>({cid,i})).filter(x=>!st.activeHyper.includes(x.i)).map(x=>({value:'power:'+x.i,label:'Power Card: '+(card(x.cid)?.name||x.cid),score:ctx.cardScore?.(target,x.cid)||3})));
    }
    if(p.kind==='forced-swap'){
      const src=p.phase==='own'?p.pid:p.enemy,hand=pile(src).pokerHand,used=p.phase==='own'?p.usedOwn:p.usedEnemy;
      const options=hand.map(c=>({value:p.phase+':'+c.id,label:c.rank+' '+(c.symbol||c.suit)+(links()?.protectedCard(src,c)?' (protegida)':''),score:p.phase==='own'?15-pokerValue(c):pokerValue(c),disabled:!!links()?.protectedCard(src,c)||used.includes(c.id)}));
      const remainingEnemy=pile(p.enemy).pokerHand.some(c=>!links()?.protectedCard(p.enemy,c)&&!p.usedEnemy.includes(c.id));
      if(p.phase==='own'&&!remainingEnemy){for(const option of options)option.disabled=true;}
      if(p.phase==='own'&&p.done>0&&!actor.hand.some((_,i)=>!actor.activeHyper.includes(i)))for(const option of options)option.disabled=true;
      if(p.phase==='own'&&p.done>0)options.push({value:'finish',label:'Terminar intercambio ('+p.done+' de 2 pares)',score:remainingEnemy?-10:100});
      return options;
    }
    return [];
  }
  function choiceMarkup(){
    const p=pending,options=choiceOptions(),who=sim().decks.find(x=>x.id===p.enemy);
    const title=({
      reroll:'Manipulador del Destino · decide si repites',
      'storm-direction':'Tormenta de Cartas · elige sentido',
      'storm-select':'Tormenta de Cartas · '+(sim().decks.find(x=>x.id===p.pid)?.name||p.pid)+' elige hasta 2 cartas',
      'share-choice':'Compartir es Ganar · elige la carta que entregas',
      'whirl-choice':'Pequeño Torbellino · elige la carta que entregas',
      'royal-target':'Números Reales · elige carta numérica',
      'royal-rank':'Números Reales · elige J, Q o K',
      blackjack:'Neo - Blackjack · selecciona la pareja',
      'color-miss':'Mi Color Favorito · decide si intercambias',
      deal:p.phase==='offer'?'Negocios Turbios · selecciona tu oferta':'Negocios Turbios · J'+(who?.playerNumber||'?')+' decide si acepta '+(card(pile(p.pid).hand[p.offer])?.name||''),
      cut:'Cortocircuito · elige HyperCard activa',
      'pay-poker':'Selecciona las Poker Cards del efecto',
      spy:'Espía vs Espía: '+(p.phase==='attack'?'elige carta rival':'el rival elige una carta tuya'),
      peek:'Ojo del Más Allá: '+(p.phase==='take'?'elige carta para robar':'elige la siguiente carta que irá arriba del mazo'),
      color:'Mi Color Favorito: declara un símbolo',
      maestro:'Maestro de Fichas: elige un efecto',
      'forced-swap':'Intercambio Forzado: selección de cartas',
      'hyper-search':'Búsqueda de HyperCard'
    })[p.kind]||'Elegir efecto';
    const hint=p.kind==='spy'?'Puedes elegir entre las Poker Cards y las Power Cards de esa mano completa.':
      p.kind==='peek'?'Toma una Poker Card y ordena las restantes encima del mazo.':
      p.kind==='color'?'Declara un palo antes de robar.':
      p.kind==='forced-swap'?'Selecciona hasta dos pares de Poker Cards.':
      'Elige una de las opciones legales disponibles.';
    let preview='';
    if(p.kind==='forced-swap'){
      const enemy=pile(p.enemy);preview='<p class="small muted">Mano completa de J'+(who?.playerNumber||'?')+': '+
        (enemy.pokerHand.length?enemy.pokerHand.map(c=>ctx.esc(c.rank+' '+(c.symbol||c.suit))+(links()?.protectedCard(p.enemy,c)?' (protegida)':'')).join(' · '):'sin Poker Cards')+'</p>';
    }
    return '<div class="modal-backdrop"><div class="modal" style="max-width:720px;max-height:92vh;overflow-y:auto"><div class="modal-head"><h2>'+ctx.esc(title)+'</h2></div><div class="modal-content"><p>'+ctx.esc(hint)+'</p>'+preview+
      '<div style="display:flex;flex-wrap:wrap;gap:8px">'+options.map(o=>'<button type="button" class="btn '+(o.value==='finish'?'soft':'primary')+'" data-action="assist-option" data-value="'+ctx.esc(o.value)+'" data-ai-score="'+Number(o.score||0)+'" '+(o.disabled?'disabled':'')+'>'+ctx.esc(o.label)+'</button>').join('')+'</div></div></div></div>';
  }
  function openHyperSearch(pid){
    if(!pile(pid).drawPile.some(cid=>ctx.type?.(card(cid))==='HYPER')){log(pid,'007','No quedó ninguna HyperCard elegible en el Deck.');return true}
    return openChoice({kind:'hyper-search',pid});
  }
  function openMaestroChoice(pid,enemy){return openChoice({kind:'maestro',pid,enemy});}
  function openSecuazChoice(pid,enemy){return openChoice({kind:'secuaz',pid,enemy});}
  function openForcedSwap(pid,enemy){const valid=id=>pile(id).pokerHand.some(c=>!links()?.protectedCard(id,c));if(!valid(pid)||!valid(enemy)){log(pid,'013','Intercambio Forzado omitido: uno de los jugadores se quedó sin Poker Cards intercambiables antes de resolver el efecto.');return true;}return openChoice({kind:'forced-swap',pid,enemy,phase:'own',done:0,usedOwn:[],usedEnemy:[],ownId:null});}
  function resolveBorrowedPower(pid,enemy,origin='009'){
    const actor=pile(pid),victim=pile(enemy),slots=victim.hand.map((cid,i)=>({cid,i})).filter(x=>!victim.activeHyper.includes(x.i));
    if(!slots.length){log(pid,origin,'El rival no tenía Power Cards disponibles.');return}
    const picked=slots[random(slots.length)],taken=ctx.manual().take(enemy,picked.i);
    if(!taken){log(pid,origin,'No pudo extraerse la Power Card rival.');return}
    const type=ctx.type?.(card(taken.cardId)),num=taken.cardId.slice(-3);
    const returnToOwner=()=>ctx.manual().giveBack(taken.cardId,taken.ownerId);
    if(type==='SUPER'&&num!=='040'&&supported(taken.cardId)&&canPlay(taken.cardId,pid)){
      markUsed(taken.cardId,pid);returnToOwner();queue.unshift({cardId:taken.cardId,playerId:pid,copied:true});
      log(pid,origin,'Activó como propia la SuperCard '+(card(taken.cardId)?.name||taken.cardId)+' de J'+sim().decks.find(p=>p.id===enemy).playerNumber+'. La carta vuelve al Deck propietario.');return;
    }
    if(type==='HYPER'&&actor.currentPhase==='MAIN'&&actor.activeHyper.length<3){
      const count=actor.activeHyper.filter(i=>actor.hand[i]===taken.cardId).length;
      const maxCopies=num==='027'?2:1;
      if(count<maxCopies){
        const i=actor.hand.length;actor.hand.push(taken.cardId);actor.handOwners.push(taken.ownerId);
        const linked=!!links()?.supported.has(num);
        const costs=({'001':[1,1],'002':[1,2],'025':[0,2],'027':[1,1],'028':[0,2],'049':[1,2],'050':[1,1]})[num]||[0,0];
        const eligible=linked?links().eligible(pid,i):
          actor.hand.filter((_,j)=>j!==i&&!actor.activeHyper.includes(j)).length>=costs[0]&&actor.pokerHand.length>=costs[1];
        if(eligible){
          const previous=sim().activeIndex;sim().activeIndex=sim().decks.findIndex(x=>x.id===pid);
          try{if(linked)links().open(i);else activate(i);}
          finally{sim().activeIndex=previous;}
          log(pid,origin,'Intentó activar como propia HyperCard '+(card(taken.cardId)?.name||taken.cardId)+' de J'+sim().decks.find(p=>p.id===enemy).playerNumber+'. Se conserva su dueño original.');
          return;
        }
        actor.hand.pop();actor.handOwners.pop();
      }
    }
    returnToOwner();
    log(pid,origin,'Power Card aleatoria '+(card(taken.cardId)?.name||taken.cardId)+' no aplicable. Devuelta al Deck de J'+sim().decks.find(p=>p.id===enemy).playerNumber+'.');
  }
  function chooseOption(value){
    if(!pending||pending.kind==='target')return;
    const p=pending,options=choiceOptions(),choice=options.find(o=>o.value===value&&!o.disabled);
    if(!choice)return;
    if(p.kind==='reroll'){const st=pile(p.pid),n=value==='reroll'?1+random(6):p.base;st.dieBase=p.base;st.dieModifier=n-p.base;pending=null;ctx.setModal(null);log(p.pid,'003','Dado '+p.base+' → '+n+'.');p.callback(n);drain();return;}
    if(p.kind==='storm-direction'){pending=null;ctx.setModal(null);roll(p.pid,'020',n=>{if(n%2===0){for(const q of p.list)draw(q,1);return true;}return openChoice({kind:'storm-select',pid:p.list[0],list:p.list,dir:value==='right'?-1:1,at:0,selected:[],transfers:[]});});if(!pending)drain();return;}
    if(p.kind==='storm-select'){if(value!=='finish'){p.selected.push(value.slice(6));if(p.selected.length<2){ctx.render();return;}}p.transfers.push([...p.selected]);p.at++;if(p.at<p.list.length){p.pid=p.list[p.at];p.selected=[];ctx.render();return;}const moved=p.list.map((id,i)=>{const st=pile(id),out=st.pokerHand.filter(c=>p.transfers[i].includes(c.id));st.pokerHand=st.pokerHand.filter(c=>!out.includes(c));return out;});moved.forEach((out,i)=>pile(p.list[(i+p.dir+p.list.length)%p.list.length]).pokerHand.push(...out));links()?.cleanup();finishChoice();return;}
    if(p.kind==='family-payout'){if(value!=='finish'){p.selected.push(value.slice(7));if(p.selected.length<p.max&&choiceOptions().some(x=>x.value.startsWith('family:'))){ctx.render();return;}}const st=pile(p.pid),out=st.pokerHand.filter(c=>p.selected.includes(c.id));st.pokerHand=st.pokerHand.filter(c=>!out.includes(c));links()?.onPokerOut(p.pid,out);if(out.length)(st.familyCobbed??={})[p.cardId==='045'?'046':'062']=true;addChips(p.pid,out.length*(p.cardId==='045'?2:1));log(p.pid,p.cardId,'Cobró '+out.length*(p.cardId==='045'?2:1)+' fichas.');finishChoice();return;}
    if(p.kind==='share-choice'){const st=pile(p.pid),i=st.pokerHand.findIndex(c=>c.id===value.slice(5));if(i>=0){pile(p.enemy).pokerHand.push(st.pokerHand.splice(i,1)[0]);links()?.cleanup();draw(p.pid,3);log(p.pid,'026','Entregó una Poker Card elegida y robó hasta 3.');}finishChoice();return;}
    if(p.kind==='whirl-choice'){whirl(p.pid,value.slice(5));finishChoice();return;}
    if(p.kind==='royal-target'){p.target=value.slice(6);p.kind='royal-rank';ctx.render();return;}
    if(p.kind==='royal-rank'){const st=pile(p.pid),c=st.pokerHand.find(c=>c.id===p.target);if(c&&!links()?.protectedCard(p.pid,c)){const free=useExempt(p.pid,'023');if(free||popPoker(p.pid,2,null,[c.id]).length===2){c.numberCharmOriginal??=c.rank;c.rank=value;log(p.pid,'023','Convirtió '+c.numberCharmOriginal+' en '+value+' del mismo símbolo.');}}finishChoice();return;}
    if(p.kind==='blackjack'){const ids=value.slice(3).split('|'),st=pile(p.pid),out=st.pokerHand.filter(c=>ids.includes(c.id));if(out.length===2){st.pokerHand=st.pokerHand.filter(c=>!ids.includes(c.id));links()?.onPokerOut(p.pid,out);addChips(p.pid,2);log(p.pid,'041','Cobró 2 fichas por Blackjack.');}finishChoice();return;}
    if(p.kind==='color-miss'){if(value==='bottom')sim().pokerDrawPile.push(p.revealed);else{const st=pile(p.pid),i=st.pokerHand.findIndex(c=>c.id===value.slice(5));if(i>=0){const out=st.pokerHand.splice(i,1,p.revealed);links()?.onPokerOut(p.pid,out);}else sim().pokerDrawPile.push(p.revealed);}finishChoice();return;}
    if(p.kind==='deal'){
      if(p.phase==='offer'){p.offer=Number(value.slice(6));p.phase='reply';ctx.render();return;}
      if(value!=='reject'){const v=pile(p.enemy),j=v.pokerHand.findIndex(c=>c.id===value.slice(7)),it=ctx.manual().take(p.pid,p.offer);if(it&&j>=0){v.hand.push(it.cardId);v.handOwners.push(it.ownerId);pile(p.pid).pokerHand.push(v.pokerHand.splice(j,1)[0]);draw(p.pid,1);log(p.pid,'066','Trato aceptado; robó una Poker Card adicional.');}}else log(p.pid,'066','Trato rechazado.');finishChoice();return;
    }
    if(p.kind==='cut'){const it=ctx.manual().take(p.enemy,Number(value.slice(4)));if(it)ctx.manual().giveBack(it.cardId,it.ownerId);finishChoice();return;}
    if(p.kind==='pay-poker'){
      if(value!=='finish')p.selected.push(value.slice(4));const n=p.cardId==='065'?1:2;if(value!=='finish'&&p.selected.length<n&&choiceOptions().some(x=>x.value.startsWith('pay:'))){ctx.render();return;}
      const st=pile(p.pid),out=st.pokerHand.filter(c=>p.selected.includes(c.id));if(!['070','065'].includes(p.cardId)&&out.length!==n){finishChoice();return;}
      st.pokerHand=st.pokerHand.filter(c=>!p.selected.includes(c.id));if(p.cardId==='076'){pile(p.enemy).pokerHand.push(...out);addChips(p.enemy,-2,false);addChips(p.pid,2,false);}else{links()?.onPokerOut(p.pid,out);if(p.cardId==='069')addChips(p.pid,1);else if(p.cardId==='056')st.nextDrawBonus=(st.nextDrawBonus||0)+1;else draw(p.pid,out.length);}log(p.pid,p.cardId,'Selección resuelta: '+out.length+' Poker Cards.');finishChoice();return;
    }
    if(p.kind==='hyper-search'){
      const s=pile(p.pid),index=Number(value.slice(6)),id=s.drawPile[index];
      if(!Number.isInteger(index)||!id||ctx.type?.(card(id))!=='HYPER')return;
      
      const owner=s.drawOwners[index]||p.pid;
      s.drawPile.splice(index,1);s.drawOwners.splice(index,1);
      s.hand.push(id);s.handOwners.push(owner);
      log(p.pid,'007','Buscó y eligió HyperCard '+(card(id)?.name||id)+' de su Deck. Coste completo registrado.');
      finishChoice();return;
    }
    if(p.kind==='maestro'||p.kind==='secuaz'){
      const victim=pile(p.enemy),secuaz=p.kind==='secuaz',origin=secuaz?'055':'009';
      pending=null;ctx.setModal(null);
      if(value==='chips'){
        const taken=Math.min(victim.chips||0,secuaz?Math.floor((victim.chips||0)/10):1);
        addChips(p.enemy,-taken,false);addChips(p.pid,taken,false);
        log(p.pid,origin,(secuaz?'Secuaz de Fichas':'Maestro de Fichas')+': robó '+taken+' ficha(s) de J'+sim().decks.find(q=>q.id===p.enemy).playerNumber+'.');
      }
      else if(value==='power')resolveBorrowedPower(p.pid,p.enemy,origin);
      links()?.cleanup();drain();return;
    }
    if(p.kind==='color'){
      const suit=value.slice(5),n=draw(p.pid,1),c=n?pile(p.pid).pokerHand.at(-1):null;
      if(c&&c.suit===suit){draw(p.pid,1);log(p.pid,'022','Acertó el símbolo '+suit+' y robó una Poker Card adicional.');}
      else if(c){pile(p.pid).pokerHand.pop();return openChoice({kind:'color-miss',pid:p.pid,revealed:c});}
      finishChoice();return;
    }
    if(p.kind==='peek'){
      const i=Number(value.slice(5)),c=p.cards.splice(i,1)[0];if(!c)return;
      if(p.phase==='take'){
        pile(p.pid).pokerHand.push(c);p.phase='order';p.ordered=[];log(p.pid,'016','Ojo del Más Allá: eligió '+c.rank+' de '+c.suit+'.');
        if(!p.cards.length){finishChoice();return;}ctx.render();return;
      }
      p.ordered.push(c);
      if(p.cards.length){ctx.render();return;}
      sim().pokerDrawPile.unshift(...p.ordered);log(p.pid,'016','Devolvió '+p.ordered.length+' Poker Cards en el orden elegido.');
      finishChoice();return;
    }
    if(p.kind==='spy'){
      const victim=p.phase==='attack'?p.enemy:p.owner,st=pile(victim);
      if(value.startsWith('poker:')){
        const i=st.pokerHand.findIndex(c=>c.id===value.slice(6));
        if(i>=0){const c=st.pokerHand.splice(i,1)[0];links()?.onPokerOut(victim,[c]);log(p.owner,'012','Espía vs Espía: descartó '+c.rank+'/'+c.suit+' de '+victim+'.');}
      }else{
        const i=Number(value.slice(6)),it=ctx.manual().take(victim,i);
        if(it){ctx.manual().giveBack(it.cardId,it.ownerId);log(p.owner,'012','Espía vs Espía: descartó '+(card(it.cardId)?.name||it.cardId)+' de '+victim+'.');}
      }
      if(p.phase==='attack'){
        p.phase='retaliation';p.pid=p.enemy;p.enemy=p.owner;
        if(choiceOptions().length){ctx.render();return;}
      }
      finishChoice();return;
    }
    if(p.kind==='forced-swap'){
      if(value==='finish'){log(p.pid,'013','Intercambio Forzado terminó con '+p.done+' pares de Poker Cards seleccionadas.');finishChoice();return;}
      const id=value.slice(value.indexOf(':')+1);
      if(p.phase==='own'){p.ownId=id;p.phase='rival';ctx.render();return;}
      const own=pile(p.pid),rival=pile(p.enemy),i=own.pokerHand.findIndex(c=>c.id===p.ownId),j=rival.pokerHand.findIndex(c=>c.id===id);
      if(i<0||j<0||links()?.protectedCard(p.pid,own.pokerHand[i])||links()?.protectedCard(p.enemy,rival.pokerHand[j]))return;
      if(p.done>0&&!popPower(p.pid,1).length){finishChoice();return;}const gave=own.pokerHand[i],got=rival.pokerHand[j];
      [own.pokerHand[i],rival.pokerHand[j]]=[got,gave];p.done++;p.usedOwn.push(gave.id,got.id);p.usedEnemy.push(got.id,gave.id);p.ownId=null;p.phase='own';
      log(p.pid,'013','Intercambio Forzado: entregó '+gave.rank+'/'+gave.suit+' y eligió '+got.rank+'/'+got.suit+' viendo toda la mano de J'+sim().decks.find(q=>q.id===p.enemy).playerNumber+'. Par '+p.done+'/2.');
      if(p.done>=2||!choiceOptions().some(o=>o.value.startsWith('own:')&&!o.disabled)){finishChoice();return;}
      links()?.cleanup();ctx.render();
    }
  }
  function modalMarkup(){
    if(!pending)return '';
    if(pending.kind!=='target')return choiceMarkup();
    return '<div class="modal-backdrop"><div class="modal"><div class="modal-head"><h2>'+ctx.esc(pending.title)+'</h2></div><div class="modal-content"><p>Elige el objetivo del efecto. El programa actualizará las cartas y fichas automáticamente.</p><div style="display:flex;gap:10px;flex-wrap:wrap">'+pending.players.map(p=>'<button class="btn primary" data-action="assist-target" data-player="'+p.id+'">J'+p.playerNumber+' · '+ctx.esc(p.name)+'</button>').join('')+'</div></div></div></div>';
  }
  function choose(id){
    if(!pending||pending.kind!=='target'||!pending.players.some(p=>p.id===id))return;
    const origin=pending.sourcePid,st=pile(id),negative=!['negocios turbios','compartir es ganar','dados bondadosos'].includes(pending.title.toLowerCase()),shieldIndex=st.hand.findIndex((cid,i)=>(negative&&['catalog_v3_004','catalog_v3_067'].includes(cid))&&!st.activeHyper.includes(i));
    if(!sim().autoMode&&!pending.shieldOffered&&id!==origin&&shieldIndex>=0&&!pending.hadCounter){
      pending.shieldOffered=true;
      pendingShield={id,sourcePid:origin};
      sim().pendingShield={defenderId:id,sourcePid:origin,allowedIds:negative?['004','067']:['004']};
      ctx.setModal(null);ctx.render();return;
    }
    const legalTargets=pending.players.map(p=>p.id),f=pending.callback,sourcePid=pending.sourcePid,hadCounter=pending.hadCounter,wasSpy=pending.title.toLowerCase()==='espía vs espía';pending=null;ctx.setModal(null);
    if(sim().autoMode&&negative&&sourcePid!==id&&!hadCounter){const i=st.hand.findIndex((cid,j)=>cid==='catalog_v3_067'&&!st.activeHyper.includes(j));if(i>=0){const it=ctx.manual().take(id,i);ctx.manual().giveBack(it.cardId,it.ownerId);markUsed(it.cardId,id);ctx.metric?.(it.cardId,'announced');log(id,'067','Evitó efecto dirigido.');if(active(sourcePid,'025')&&!pile(sourcePid).shieldCardsTriggered){pile(sourcePid).shieldCardsTriggered=true;draw(sourcePid,1);}if(wasSpy){openChoice({kind:'spy',pid:id,enemy:sourcePid,owner:sourcePid,phase:'retaliation'});return;}drain();return;}}
    // Escudo de Cartas triggers when a CounterCard is played, not on target selection.
    if(active(id,'050')){
      const st=pile(id);st.assistedDefenses??={};const stamp=String(sim().round);
      if(!st.assistedDefenses[stamp]){st.assistedDefenses[stamp]=true;log(id,'050','Casco anti-efectos: negó la primera selección recibida en esta ronda.');drain();return;}
    }
    // Reglamento oficial: Escudo Resplandeciente se juega SOLO cuando el defensor
    // ha sido seleccionado para un efecto. En simulación, el objetivo ya se conoce.
    if(sim().autoMode&&negative&&sourcePid&&sourcePid!==id&&!hadCounter){
      const st=pile(id),i=st.hand.findIndex((cid,j)=>cid==='catalog_v3_004'&&!st.activeHyper.includes(j));
      if(i>=0){
        const shield=ctx.manual().take(id,i);
        if(shield){
          ctx.manual().giveBack(shield.cardId,shield.ownerId);markUsed(shield.cardId,id);ctx.metric?.(shield.cardId,'announced');
          log(id,'004','Escudo Resplandeciente jugado como respuesta a la selección real del jugador.');
          const attacker=pile(sourcePid);
          if(attacker&&!attacker.shieldCardsTriggered&&active(sourcePid,'025')){
            attacker.shieldCardsTriggered=true;draw(sourcePid,1);
            log(sourcePid,'025','Escudo de Cartas: +1 Poker Card por CounterCard rival.');
          }
          const remaining=sim().decks.filter(p=>legalTargets.includes(p.id)&&p.id!==sourcePid&&p.id!==id&&
            (!sim().eligiblePlayers||sim().eligiblePlayers.includes(p.id)));
          if(remaining.length){
            remaining.sort((a,b)=>pile(b.id).chips-pile(a.id).chips);
            log(id,'004','Redirigió el efecto a J'+remaining[0].playerNumber+'.');
            f(remaining[0].id);links()?.cleanup();drain();return;
          }
          const n=draw(id,1);f(id);
          log(id,'004','Sin otro objetivo elegible, robó '+n+' Poker Card del mazo.');
          links()?.cleanup();drain();return;
        }
      }
    }
    const redirect=sim().redirectNextTarget;sim().redirectNextTarget=null;
    if(redirect&&redirect.defender===id&&redirect.attacker===sourcePid){
      const others=sim().decks.filter(p=>legalTargets.includes(p.id)&&p.id!==redirect.attacker&&p.id!==redirect.defender);
      if(others.length){
        log(id,'004','Escudo Resplandeciente: elige un nuevo objetivo distinto del atacante y del defensor.');
        target(redirect.defender,'Escudo Resplandeciente · Elegir nuevo objetivo',chosen=>{
          const who=sim().decks.find(p=>p.id===chosen);
          log(id,'004','Efecto redirigido a J'+(who?.playerNumber||'?')+'.');f(chosen);links()?.cleanup();drain();
        },targetId=>legalTargets.includes(targetId)&&targetId!==redirect.attacker&&targetId!==redirect.defender);
        return;
      }
      const stolen=Array(draw(id,1));f(id);
      log(id,'004','Sin objetivo alternativo: robó '+stolen.length+' Poker Card del atacante.');
    }else f(id);
    links()?.cleanup();drain();
  }
  function shieldRespond(use,selected){
    const choice=pendingShield;pendingShield=null;if(sim())sim().pendingShield=null;
    if(!choice||!pending||pending.kind!=='target')return;
    if(use){
      const st=pile(choice.id),i=st.hand.findIndex((cid,j)=>(selected?cid===selected:['catalog_v3_004','catalog_v3_067'].includes(cid))&&!st.activeHyper.includes(j));
      if(i>=0){
        const played=ctx.manual().take(choice.id,i);
        if(played){
          ctx.manual().giveBack(played.cardId,played.ownerId);
          markUsed(played.cardId,choice.id);
          if(played.cardId==='catalog_v3_067'){const spy=pending.title.toLowerCase()==='espía vs espía';pending=null;log(choice.id,'067','Evitó efecto dirigido.');ctx.setModal(null);if(active(choice.sourcePid,'025')&&!pile(choice.sourcePid).shieldCardsTriggered){pile(choice.sourcePid).shieldCardsTriggered=true;draw(choice.sourcePid,1);}if(spy){openChoice({kind:'spy',pid:choice.id,enemy:choice.sourcePid,owner:choice.sourcePid,phase:'retaliation'});return;}drain();return;}
          log(choice.id,'004','Escudo Resplandeciente: defensa activada al ser seleccionado.');
          sim().redirectNextTarget={defender:choice.id,attacker:choice.sourcePid};
          if(active(choice.sourcePid,'025')&&!pile(choice.sourcePid).shieldCardsTriggered){
            pile(choice.sourcePid).shieldCardsTriggered=true;draw(choice.sourcePid,1);
            log(choice.sourcePid,'025','Escudo de Cartas: robó una Poker Card por CounterCard rival.');
          }
        }
      }
    }
    choose(choice.id);
  }
  function enqueue(item){queue.push(item);const c=card(item.cardId),st=pile(item.playerId);if(c&&ctx.type?.(c)==='SUPER'&&c.id!=='catalog_v3_017'&&!item.copied){st.assistedLastSuper=c.id;st.assistedLastSuperTurn=st.turnsTaken;st.assistedPlayedSupers??=[];st.assistedPlayedSupers.push({cardId:c.id,turn:st.turnsTaken,round:sim().round});}}
  function finishChain(){drain()}
  function afterSelection(){drain()}
  function afterReaction(){drain()}
  function drain(){
    if(pending)return;
    while(queue.length||deferred.length){
      if(!queue.length&&deferred.length)queue.push(...deferred.splice(0));
      const item=queue.shift();currentItem=item;const result=apply(item);
      if(result===false)return;
      links()?.cleanup();
    }
    if(!ctx.modal())ctx.render();
  }
  function beginTurn(pid){const st=pile(pid);if(!st)return;st.assistedPlayedSupers=[];st.assistedLastSuper=null;st.assistedLastSuperTurn=null;st.pendingDieCounter=null;st.pendingDieShift=0;st.destinyDieUsed=false;st.familySpent={};st.familyCobbed={};st.investorBonus=0;st.lastBigCharge=-1;}
  function active(pid,id){return pile(pid).activeHyper.some(i=>pile(pid).hand[i]==='catalog_v3_'+id);}
  function dieShift(value,source,benefit){
    const preferEven=['018','020'].includes(source),preferOdd=['008','019'].includes(source);
    const wantEven=benefit?preferEven:preferOdd,wantOdd=benefit?preferOdd:preferEven;
    if(wantEven)return value%2===0?0:(value<6?1:-1);
    if(wantOdd)return value%2?0:-1;
    if(['014','015'].includes(source))return benefit?(value<6?1:0):(value>1?-1:0);
    if(source==='036')return benefit?(value===2?-1:value===5?1:0):(value===1?1:value===6?-1:0);
    return 0;
  }
  function die(pid){const st=pile(pid),base=1+random(6);let final=base;
    // Agujero Negro solo bloquea HyperCards: nunca altera resultados de dados.
    st.pendingDieCounter=null;
    if(st.pendingDieShift){final=Math.max(1,Math.min(6,final+st.pendingDieShift));st.pendingDieShift=0;}
    if(active(pid,'003')&&!st.destinyDieUsed){
       const before=final,favorable=rollingEffect==='036'?[1,6].includes(final):rollingEffect==='019'?final%2===1:rollingEffect==='018'||rollingEffect==='020'?final%2===0:final>=4;
       if(!favorable)final=1+random(6);
       st.destinyDieUsed=true;log(pid,'003','Manipulador del Destino evaluó la primera tirada: '+before+' a '+final+'.');
     }
     st.dieBase=base;st.dieModifier=final-base;log(pid,'','Dado físico simulado: '+base+(final!==base?' → '+final:'')+'.');return final;
  }
  function roll(pid,source,callback){const st=pile(pid),base=1+random(6);const favorable=source==='036'?[1,6].includes(base):source==='019'?base%2===1:source==='018'||source==='020'?base%2===0:base>=4;st.dieBase=base;st.dieModifier=0;log(pid,'','Dado: '+base);if(active(pid,'003')&&!st.destinyDieUsed){st.destinyDieUsed=true;return openChoice({kind:'reroll',pid,base,favorable,callback});}return callback(base);}
  function whirl(pid,chosenId){const list=sim().decks.filter(p=>!sim().eligiblePlayers||sim().eligiblePlayers.includes(p.id));const transfers=list.map(p=>{const st=pile(p.id),allowed=st.pokerHand.map((c,i)=>i).filter(i=>!links()?.protectedCard(p.id,st.pokerHand[i]));if(!allowed.length)return null;const at=p.id===pid?allowed.find(i=>st.pokerHand[i].id===chosenId):allowed[random(allowed.length)];return at===undefined?null:st.pokerHand.splice(at,1)[0];});list.forEach((p,i)=>{if(transfers[i])pile(list[(i-1+list.length)%list.length].id).pokerHand.push(transfers[i]);});links()?.cleanup();log(pid,'021','Transferencia circular: el activador elige su carta; las demás son aleatorias.');}
  function apply(item){
    const id=String(item.cardId||'').replace('catalog_v3_',''),pid=item.playerId;
    const s=pile(pid);rollingEffect=id;
    const doTarget=(title,fn,eligible=null)=>{const forced=item.triggerPlayerId;if(forced&&['006','010','048','052','064','075'].includes(id)){if(!pile(forced)||!(eligible?eligible(forced,pile(forced)):true)){log(pid,id,'Counter sin objetivo elegible: efecto no aplicado.');return true;}fn(forced,pile(forced));return true;}return target(pid,title,(enemy)=>{const st=pile(enemy);fn(enemy,st);},eligible);};
    switch(id){
      case '065':{const low=Math.max(0,...opponents(pid).map(p=>pile(p.id).chips))-s.chips>=3;if(low){draw(pid,2);break;}return openChoice({kind:'pay-poker',pid,cardId:'065',selected:[]});}
      case '066':return doTarget('Negocios Turbios',enemy=>openChoice({kind:'deal',pid,enemy,phase:'offer'}),enemy=>pile(enemy).pokerHand.some(c=>!links()?.protectedCard(enemy,c)));
      case '069':return openChoice({kind:'pay-poker',pid,cardId:id,selected:[]});
      case '070':return openChoice({kind:'pay-poker',pid,cardId:id,selected:[]});
      case '073':if(popPower(pid,2).length===2)log(pid,id,'Robó '+draw(pid,4)+' Poker Cards.');break;
      case '074':{if(s.chips<2)break;addChips(pid,-2,false);return roll(pid,id,n=>{if(n>=4)addChips(pid,4);log(pid,id,'Dado '+n+'; '+(n>=4?'ganó':'perdió'));return true;});}
      case '075':{const enemy=item.triggerPlayerId;if(enemy&&pile(enemy).activeHyper.length)return openChoice({kind:'cut',pid,enemy});break;}
      case '076':return doTarget('La Ley del Equilibrio',enemy=>openChoice({kind:'pay-poker',pid,enemy,cardId:id,selected:[]}),enemy=>pile(enemy).chips>=s.chips+5);
      case '068':draw(pid,1);break;
      case '067':break;
      case '004':{
         const source=item.copyOrigin;
         if(source?.playerId&&source.playerId!==pid){
           sim().redirectNextTarget={defender:pid,attacker:source.playerId};
           log(pid,id,'Escudo Resplandeciente: redirección disponible cuando se seleccione al defensor.');
         }else log(pid,id,'No existe un efecto dirigido para redirigir.');
         break;
       }
       case '040':{
        // Copied Sabueso works as a temporary enchantment; it must not duplicate a physical Power Card.
        const free=useExempt(pid,id);if(!free)popPoker(pid,3);links()?.sabueso({...item,free});return false;
      }
      case '003':{log(pid,id,'Manipulador del Destino solo se activa desde HyperZone.');break}
      case '005':{const artifacts=s.activeHyper.filter(i=>['042','043','044','058','059','060'].includes(String(s.hand[i]).slice(-3)));const different=[...new Set(artifacts.map(i=>String(s.hand[i]).slice(-3)))];if(different.length>=3){addChips(pid,5);const taken=ctx.manual().take(pid,artifacts[0]);ctx.manual().giveBack(taken.cardId,taken.ownerId);recalc(pid);log(pid,id,'Tres artilugios diferentes: +5 fichas, devolvió un artilugio.')}else log(pid,id,'Se requieren tres artilugios distintos activos para cobrar.');break}
      case '007':{if((s.usedHyperThisTurn||[]).length&&popPoker(pid,1).length)pushPower(pid,2);log(pid,id,'Sobrecarga de mejoras: hasta 2 Power Cards.');break;}
      case '011':for(const player of sim().decks.filter(p=>!sim().eligiblePlayers||sim().eligiblePlayers.includes(p.id))){if(pile(player.id).hand.length-pile(player.id).activeHyper.length<4)pushPower(player.id,1);draw(player.id,player.id===pid?2:1)}log(pid,id,'Reabastecimiento asimétrico.');break;
      case '053':log(pid,id,'Robó '+draw(pid,1)+' Poker Card.');break;
      case '032':{const x=popPower(pid,1).length;if(!x){log(pid,id,'Coste no pagado: requiere descartar 1 Power Card.');break;}log(pid,id,'Descartó 1 Power Card y robó '+draw(pid,2)+' Poker Cards.');break}
      case '031':if(s.chips>=1){addChips(pid,-1);draw(pid,1);pushPower(pid,2);log(pid,id,'Pagó 1 ficha: robó hasta 1 PKC y 2 PWC.');}break;
      case '054':{const n=pushPower(pid,1);log(pid,id,'Ciclo Rápido: robó '+n+' Power Card.');break;}
      case '057':{if(!useExempt(pid,id))popPoker(pid,2);pushPower(pid,2);draw(pid,1);log(pid,id,'Caballería: hasta 2 PWC y 1 PKC.');break;}
      case '063':{if(!useExempt(pid,id))popPoker(pid,2);draw(pid,3);log(pid,id,'Reino amable: hasta 3 PKC.');break;}
      case '036':return roll(pid,id,n=>{draw(pid,[1,6].includes(n)?3:0);return true;});
      case '016':{
         const cards=sim().pokerDrawPile.splice(0,Math.min(4,sim().pokerDrawPile.length));
         if(cards.length)return openChoice({kind:'peek',pid,cards,phase:'take'});
         log(pid,id,'Ojo del Más Allá: Poker Deck vacío.');break;
       }
       case '017':{const candidates=copyCandidates(pid),last=ctx.chooseCopiedSuper?.(pid,candidates)||candidates.at(-1);if(last){markUsed(last,pid);log(pid,id,'Copió SuperCard legal de este turno: '+(card(last)?.name||last)+'.');queue.unshift({cardId:last,playerId:pid,copied:true});}else log(pid,id,'No había SuperCard de este turno con activaciones y costes disponibles.');break}
      case '018':return roll(pid,id,n=>{if(n%2===0){draw(pid,2);return true;}draw(pid,1);return opponents(pid).length?doTarget('Dados bondadosos',enemy=>draw(enemy,1)):true;});
      case '019':return roll(pid,id,n=>{if(n%2===0){popPoker(pid,1);return true;}return opponents(pid).length?doTarget('Dados maliciosos',enemy=>popPoker(enemy,2,pid)):true;});
      case '014':return roll(pid,id,n=>{if(n<=2)popPoker(pid,n===1?2:1);else if(n===3)draw(pid,popPoker(pid,1).length);else draw(pid,n-3);return true;});
      case '015':return roll(pid,id,n=>{draw(pid,popPoker(pid,n).length);return true;});
      case '020':return openChoice({kind:'storm-direction',pid,list:sim().decks.filter(p=>!sim().eligiblePlayers||sim().eligiblePlayers.includes(p.id)).map(p=>p.id)});
      case '021':return openChoice({kind:'whirl-choice',pid});
      case '022':return openChoice({kind:'color',pid});
      case '023':return openChoice({kind:'royal-target',pid});
      case '024':break; // Physical reaction window is provided by the shared rules engine.
      case '026':return doTarget('Compartir es ganar',enemy=>openChoice({kind:'share-choice',pid,enemy}));
      case '008':{const r=die(pid);if(r%2===0){const i=s.activeHyper.at(-1);if(i!==undefined){const removed=ctx.manual().take(pid,i);ctx.manual().giveBack(removed.cardId,removed.ownerId);log(pid,id,'Dado par: devolvió una HyperCard propia.')}else log(pid,id,'No había HyperCard propia para devolver.')}else return doTarget('Destello relámpago',enemy=>{const st=pile(enemy);let n=0;for(let k=0;k<2&&st.activeHyper.length;k++){const i=st.activeHyper.at(-1),removed=ctx.manual().take(enemy,i);ctx.manual().giveBack(removed.cardId,removed.ownerId);n++}log(pid,id,'Dado impar: devolvió '+n+' HyperCards del rival.')});break}
      case '009':return doTarget('Maestro de fichas',enemy=>{const n=1;addChips(enemy,-n,false);addChips(pid,n,false);log(pid,id,'Robó '+n+' fichas.');},enemy=>pile(enemy).chips>=5);
      case '010':return doTarget('Operación táctica',enemy=>{const n=swapPoker(pid,enemy,Math.min(2,s.pokerHand.length,pile(enemy).pokerHand.length));log(pid,id,'Intercambió '+n+' Poker Cards al azar con el jugador seleccionado.');},enemy=>pile(enemy).pokerHand.length>0);
      case '012':return doTarget('Espía vs Espía',enemy=>openChoice({kind:'spy',pid,enemy,owner:pid,phase:'attack'}));
      case '013':return doTarget('Intercambio forzado',enemy=>openForcedSwap(pid,enemy),enemy=>pile(enemy).pokerHand.some(c=>!links()?.protectedCard(enemy,c)));
      case '055':return doTarget('Secuaz de fichas',enemy=>{const v=pile(enemy),eligible=v.hand.map((cid,i)=>({cid,i})).filter(x=>!v.activeHyper.includes(x.i)&&ctx.type(card(x.cid))==='SUPER'&&!['catalog_v3_055','catalog_v3_017'].includes(x.cid)&&canPlay(x.cid,pid));if(!eligible.length){log(pid,id,'El rival elegido no tenía una SuperCard copiable.');return;}const x=eligible[random(eligible.length)];markUsed(x.cid,pid);queue.unshift({cardId:x.cid,ownerId:pid,playerId:pid,copied:true});log(pid,id,'Copió '+card(x.cid).name+' sin retirarla de la mano rival.');} ,enemy=>pile(enemy).chips>=5&&pile(enemy).hand.length>pile(enemy).activeHyper.length);
      case '056':return doTarget('Falso limitador',enemy=>openChoice({kind:'pay-poker',pid:enemy,cardId:'056',selected:[]}),enemy=>pile(enemy).pokerHand.filter(c=>!links()?.protectedCard(enemy,c)).length>=2);
      case '047':{const free=useExempt(pid,id),paid=free?0:popPoker(pid,4).length;const received=draw(pid,free?3:5);log(pid,id,'Coste pagado: '+paid+' Poker Cards (0 si tenía Maldición activa); robó '+received+'.');return doTarget('El hueso',enemy=>{let hasAce=false;const count=swapPoker(pid,enemy,2,own=>{if(own.rank==='A')hasAce=true;});const discarded=hasAce?popPoker(enemy,2,pid).length:0;log(pid,id,'Intercambió '+count+' Poker Cards; '+(hasAce?'entregó un As y obligó a descartar '+discarded+' Poker Cards.':'sin As entregado.'));},enemy=>pile(enemy).pokerHand.filter(c=>!links()?.protectedCard(enemy,c)).length>=2)}
      case '051':return doTarget('El gran tifón',enemy=>{const st=pile(enemy);if(!st.activeHyper.length){log(pid,id,'El rival no tiene HyperCards activas.');return}const i=st.activeHyper.at(-1),item=ctx.manual().take(enemy,i);ctx.manual().giveBack(item.cardId,item.ownerId);recalc(enemy);log(pid,id,'Devolvió una HyperCard rival a su propietario.')},enemy=>pile(enemy).activeHyper.length>0);
      case '038':return doTarget('Espía principiante',enemy=>{const target=pile(enemy),available=target.pokerHand.filter(c=>!links()?.protectedCard(enemy,c)),seen=[];for(let i=0;i<2&&available.length;i++)seen.push(available.splice(random(available.length),1)[0]);const yours=s.pokerHand.map((c,i)=>i).filter(i=>!links()?.protectedCard(pid,s.pokerHand[i]));if(seen.length&&yours.length){const chosen=seen[random(seen.length)],a=target.pokerHand.findIndex(c=>c.id===chosen.id),b=yours[random(yours.length)];if(a>=0){[target.pokerHand[a],s.pokerHand[b]]=[s.pokerHand[b],target.pokerHand[a]];links()?.cleanup();log(pid,id,'Observó '+seen.length+' Poker Cards rivales y eligió intercambiar '+chosen.rank+'/'+chosen.suit+' entre las observadas.');return;}}log(pid,id,'No se completó intercambio de Poker Cards observadas.');});
      case '006':return doTarget('Tiro por la culata',enemy=>log(pid,id,'J'+sim().decks.find(p=>p.id===enemy).playerNumber+' descartó '+popPoker(enemy,1,pid).length+' Poker Card.'));
      case '034':log(pid,id,'Robó '+draw(pid,1)+' Poker Card como respuesta al uso de Power Card.');break;
      case '048':return doTarget('Me llaman Robin Hood',enemy=>{const n=Math.min(1,pile(enemy).chips||0);addChips(enemy,-n);addChips(pid,n);log(pid,id,'Robó '+n+' ficha a J'+sim().decks.find(p=>p.id===enemy).playerNumber+'.')},enemy=>pile(enemy).chips>=1);
      case '052':{log(pid,id,'Agujero Negro bloquea una activación de HyperCard y no modifica dados.');break}
       case '064':{const r=die(pid);return doTarget('¿Tú también juegas dados?',enemy=>log(pid,id,r%2===0?'Rival robó '+draw(enemy,1)+' Poker Card.' :'Rival descartó '+popPoker(enemy,2,pid).length+' Poker Cards.'))}
      case '037':return doTarget('Carta Fantasma',enemy=>{sim().assistedPending??=[];sim().assistedPending.push({type:'GHOST',actor:pid,target:enemy,due:pile(enemy).turnsTaken});log(pid,id,'Carta Fantasma preparada.');});
      case '039':{log(pid,id,'Robó '+draw(pid,3)+' Poker Cards.');sim().assistedPending??=[];sim().assistedPending.push({round:sim().round,type:'END_DISCARD',actor:pid,n:2});break}
      case '041':return openChoice({kind:'blackjack',pid});
      case '045':
      case '061':{const wanted=id==='045'?['A']:['J','Q','K'],free=useExempt(pid,id);if(!free){const cost=id==='045'?1:2,keep=s.pokerHand.find(c=>wanted.includes(c.rank)&&links()?.protectedCard(pid,c))||s.pokerHand.find(c=>wanted.includes(c.rank));if(!keep||popPoker(pid,cost,null,[keep.id]).length!==cost)break;if(id==='045'&&!popPower(pid,1).length)break;}return openChoice({kind:'family-payout',pid,cardId:id,wanted,max:id==='045'?4:5,selected:[]});}
      default:log(pid,id,'El efecto requiere un módulo adicional; no se ha aplicado ningún cambio.');
    }
    return true;
  }
  function recalc(pid){
    const st=pile(pid),count=id=>st.activeHyper.filter(i=>st.hand[i]==='catalog_v3_'+id).length;
    st.powerHandLimit=Infinity;
    st.pokerLimit=7;
    st.powerDrawBonus=0;
  }
  function activate(index){
    const simState=sim(),player=simState.decks[simState.activeIndex],pid=player.id,s=pile(pid),id=s.hand[index],key=String(id||'').replace('catalog_v3_','');
    if(links()?.supported.has(key)&&key!=='040'){links().open(index);return;}
    if(key==='071'&&s.loanDue!=null){ctx.toast('Debes pagar la deuda pendiente antes de activar El Prestamista.');return;}
    if(!hypers.has(key)){ctx.toast('Este efecto Hyper todavía no dispone de resolución asistida; no se consumió la carta.');return}
    if(s.currentPhase!=='MAIN'||s.activeHyper.length>=3||s.activeHyper.includes(index)||(s.usedHyperThisTurn||[]).includes(id))return;
    const allowedCopies={};const copies=s.activeHyper.filter(i=>s.hand[i]===id).length;
    if(copies>=(allowedCopies[key]||1)){ctx.toast('Se alcanzó el máximo de copias activas de esa HyperCard.');return;}
    const requirements={'003':[0,1],'049':[0,1]};
    const [power,poker]=requirements[key]||[0,0];
    const powerReady=s.hand.filter((c,i)=>i!==index&&!s.activeHyper.includes(i)).length;
    if(powerReady<power||s.pokerHand.filter(c=>!links()?.protectedCard(pid,c)).length<poker){ctx.toast('No hay suficientes cartas para pagar el coste de esta HyperCard.');return}
    ctx.pushUndo(pid,'HyperCard asistida');
    const entry=ctx.manual().take(pid,index);
    const removed=popPower(pid,power),discarded=popPoker(pid,poker);
    s.hand.push(entry.cardId);s.handOwners.push(entry.ownerId);s.activeHyper.push(s.hand.length-1);
    recalc(pid);
    if(!(s.usedHyperThisTurn??=[]).includes(id))s.usedHyperThisTurn.push(id);
    log(pid,id,'HyperCard activada realmente. Coste: '+removed.length+' Power Cards y '+discarded.length+' Poker Cards. Se actualizan efectos persistentes.');
    if(key==='003')s.destinyDieUsed=false;
    if(key==='071'){s.loanDue=s.turnsTaken+1;s.loanBalance=3;addChips(pid,2,false);}
    if(key==='072')s.collectorTypes=[];
    if(['046','062'].includes(key)){
      simState.assistedPending??=[];
      simState.assistedPending.push({type:'HYPER_END_CHIP',actor:pid,round:simState.round,turn:s.turnsTaken,cardId:key,n:1});
      log(pid,id,'Bonificación de +1 ficha programada para la End Phase de esta activación.');
    }
    ctx.render();
  }
  function phase(phase,pid){
    const all=sim().assistedPending||[];
    if(phase==='END_COMPLETE'){
      const ghosts=all.filter(e=>e.type==='GHOST'&&e.target===pid&&e.due<=pile(pid).turnsTaken);
      for(const e of ghosts){
        const discarded=pile(pid).lastBigCharge===pile(pid).turnsTaken?popPoker(pid,2,e.actor).length:0;
        log(e.actor,'037','Carta Fantasma: J'+sim().decks.find(p=>p.id===pid).playerNumber+' descartó '+discarded+' Poker Cards después de completar su End Phase.');
        all.splice(all.indexOf(e),1);
      }
      return;
    }
    links()?.phase(phase,pid);
    if(phase!=='END')return;
    const debtor=pile(pid);if(debtor.loanDue!=null&&debtor.turnsTaken>=debtor.loanDue){const paid=Math.min(debtor.loanBalance??3,debtor.chips);addChips(pid,-paid,false);debtor.loanBalance=(debtor.loanBalance??3)-paid;if(!debtor.loanBalance)delete debtor.loanDue;else debtor.loanDue=debtor.turnsTaken+1;log(pid,'071','Pagó '+paid+' fichas de deuda; si no completó el pago, se mantiene deuda pendiente.');}
    const bonuses=all.filter(e=>e.type==='HYPER_END_CHIP'&&e.actor===pid&&e.turn===pile(pid).turnsTaken);
    for(const e of bonuses){
      const gained=pile(pid).familyCobbed?.[e.cardId]?addChips(pid,e.n||1,false):0;
      log(pid,e.cardId,'Bonificación de End Phase: +'+gained+' ficha(s) por HyperCard activada.');
      all.splice(all.indexOf(e),1);
    }
    for(const c of pile(pid).pokerHand){
      if(c.numberCharmOriginal!==undefined){c.rank=c.numberCharmOriginal;delete c.numberCharmOriginal;}
    }
    const draws=all.filter(e=>e.actor===pid&&e.type==='END_DRAW'&&e.round===sim().round);
    for(const e of draws){const drawn=draw(pid,e.n);log(pid,'045','Artimaña del As: robó '+drawn+' de '+e.n+' Poker Cards pendientes en End Phase.');all.splice(all.indexOf(e),1);}
    const hits=all.filter(e=>e.actor===pid&&e.type==='END_DISCARD'&&e.round===sim().round);
    for(const h of hits){
      log(pid,'039','End Phase: descartó '+popPoker(pid,h.n).length+' Poker Cards.');
      all.splice(all.indexOf(h),1);
    }
  }
  function round(){
    const all=sim().assistedPending||[];
    for(const e of [...all]){
      if(e.type==='GHOST')continue; // GHOST resolves per target after their own End Phase, not at round boundary.
      // Gran Inversor is a per-gain Main Phase bonus, not a round-end payment.
    }
  }
  function choiceState(){if(!pending)return null;return {kind:pending.kind,pid:pending.kind==='target'?pending.sourcePid:pending.kind==='deal'&&pending.phase==='reply'?pending.enemy:pending.pid,enemy:pending.enemy,phase:pending.phase,ownId:pending.ownId,done:pending.done,usedOwn:[...(pending.usedOwn||[])],usedEnemy:[...(pending.usedEnemy||[])]};}
  function cancelChoice(){if(!pending)return;const p=pending;log(p.pid||sim().decks[0]?.id,'','La elección del efecto se canceló por falta de opciones legales: '+p.kind+'.');if(p.kind==='peek')sim().pokerDrawPile.unshift(...(p.ordered||[]),...p.cards);if(p.kind==='color-miss')sim().pokerDrawPile.push(p.revealed);pending=null;ctx.setModal(null);drain();}
  function resetTransient(){queue=[];pending=null;pendingShield=null;deferred=[];rollingEffect=null;currentItem=null;}
  return {resetTransient,supported,canPlay,markUsed,usable,hypers,enqueue,finishChain,afterSelection,afterReaction,modalMarkup,choose,shieldRespond,chooseOption,choiceOptions,choiceState,cancelChoice,activate,phase,round,recalc,beginTurn};
};
