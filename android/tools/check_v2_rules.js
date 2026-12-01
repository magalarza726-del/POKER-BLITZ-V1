'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('app-v2.2.0.html'),cards=JSON.parse(html.match(/window\.STARTER_CARDS\s*=\s*(\[[\s\S]*?\]);/)[1]);
global.window={};for(const p of ['assisted-effects-v220-agency','assisted-links-v214','manual-game-rules-v212','simulation-engine-v220-agency','default-decks-v220'])require(path.join(root,'presets',p+'.js'));
const getCard=id=>cards.find(c=>c.id===id),cardType=c=>c?.type;
assert.equal(cards.length,62);assert.equal(new Set(cards.map(c=>c.id)).size,62);
const party=cards.filter(c=>c.cardClass==='PARTY'),battle=cards.filter(c=>c.cardClass==='BATTLE');
assert.equal(party.length,28);assert.equal(battle.length,34);assert.equal(party.filter(c=>c.type==='SUPER').length,23);assert.equal(party.filter(c=>c.type==='COUNTER').length,5);assert.equal(party.filter(c=>c.type==='HYPER').length,0);
assert.equal(cards.filter(c=>c.type==='SUPER').length,39);assert.equal(cards.filter(c=>c.type==='HYPER').length,14);assert.equal(cards.filter(c=>c.type==='COUNTER').length,9);
for(const c of cards)assert.equal(c.accentColor,c.cardClass==='PARTY'?'#18E0E5':'#76FF03');
const deck=party.flatMap(c=>[c.id,c.id,c.id]),players=n=>Array.from({length:n},(_,i)=>({id:'party'+i,name:'J'+i,cardIds:deck,hyperCardIds:[]}));
const fx=window.POKER_BLITZ_ASSISTED_EFFECTS({});for(const c of cards)assert(fx.supported(c.id),'Unsupported '+c.name);
const engine=window.POKER_BLITZ_AUTOMATION({getCard,cardType,version:'2.2.0'});

// Regressions: distinct cards in atomic swap; selected royal card survives payment.
function fixture(){const state=()=>({hand:[],handOwners:[],drawPile:[],drawOwners:[],pokerHand:[],activeHyper:[],currentPhase:'MAIN',turnsTaken:0,chips:0});const g={mode:'ASSISTED',decks:[{id:'a',playerNumber:1},{id:'b',playerNumber:2}],states:{a:state(),b:state()},round:1,pokerDrawPile:[],activeIndex:0};let modal=null;const ctx={sim:()=>g,card:getCard,type:cardType,random:()=>0,shuffle:a=>a,log(){},toast(){},render(){},setModal:v=>modal=v,modal:()=>modal,esc:String,drawPoker:(pid,st)=>{const c=g.pokerDrawPile.shift();if(c)st.pokerHand.push(c);return c},manual:()=>({own(){},take(pid,i){const st=g.states[pid],cid=st.hand.splice(i,1)[0];return {cardId:cid,ownerId:st.handOwners.splice(i,1)[0]||pid}},giveBack(){}}),links:()=>({protectedCard:(pid,c)=>!!c.protected,onPokerOut:(pid,out)=>g.pokerDrawPile.push(...out),cleanup(){}})};return {g,fx:window.POKER_BLITZ_ASSISTED_EFFECTS(ctx)}}
const pk=(id,rank)=>({id,rank,suit:'S'});
{let q=fixture();q.g.states.a.pokerHand=[pk('a1','2'),pk('a2','3')];q.g.states.b.pokerHand=[pk('b1','4'),pk('b2','5')];q.fx.enqueue({cardId:'catalog_v3_010',playerId:'a',triggerPlayerId:'b'});q.fx.finishChain();assert.deepEqual(q.g.states.a.pokerHand.map(c=>c.id),['b1','b2']);}
{let q=fixture();q.g.states.a.pokerHand=[pk('target','2'),pk('cost1','3'),pk('cost2','4')];q.fx.enqueue({cardId:'catalog_v3_023',playerId:'a'});q.fx.finishChain();q.fx.chooseOption('royal:target');q.fx.chooseOption('Q');assert.deepEqual(q.g.states.a.pokerHand.map(c=>[c.id,c.rank]),[['target','Q']]);}
{let q=fixture();q.g.states.a.pokerHand=[pk('ace','A'),pk('cost','2')];q.g.states.a.hand=['catalog_v3_053'];q.g.states.a.handOwners=['a'];q.fx.enqueue({cardId:'catalog_v3_045',playerId:'a'});q.fx.finishChain();q.fx.chooseOption('family:ace');assert.equal(q.g.states.a.chips,2);}

function ancientRulesRegression(){
 const mk=(id,rank='2')=>({id,rank,suit:'S'}),id='catalog_v3_001',state={hand:[id,'catalog_v3_053'],handOwners:['a','a'],pokerHand:[mk('old1'),mk('old2','3')],activeHyper:[],currentPhase:'MAIN',turnsTaken:0,usedHyperThisTurn:[]},game={decks:[{id:'a'}],states:{a:state},activeIndex:0,pokerDrawPile:[],mode:'ASSISTED'};let modal=null;
 const ctx={sim:()=>game,card:getCard,log(){},toast(){},render(){},recalc(){},pushUndo(){},shuffle:a=>a,random:()=>0,esc:String,setModal:m=>modal=m,manual:()=>({take(pid,i){const x={cardId:state.hand.splice(i,1)[0],ownerId:state.handOwners.splice(i,1)[0]};state.activeHyper=state.activeHyper.filter(x=>x!==i).map(x=>x>i?x-1:x);return x;},giveBack(){}}),drawPoker(pid,s){const c=game.pokerDrawPile.shift();if(c)s.pokerHand.push(c);return c;}};
 const link=window.POKER_BLITZ_ASSISTED_LINKS(ctx);assert.equal(link.eligible('a',0),false);
 game.pokerDrawPile=[mk('new1','4')];assert.equal(link.eligible('a',0),true);link.open(0);assert.equal(modal.type,'linked-picker');assert(!link.modalMarkup().includes('data-id="__ALL__"'));link.option('old1');assert.deepEqual(state.pokerHand.map(c=>c.id),['old2','new1']);assert.deepEqual(game.pokerDrawPile.map(c=>c.id),['old1']);
}
ancientRulesRegression();
{let q=fixture();q.g.states.a.pokerHand=[pk('keep','2'),pk('give','3')];q.g.states.b.pokerHand=[pk('incoming','4')];q.fx.enqueue({cardId:'catalog_v3_021',playerId:'a'});q.fx.finishChain();q.fx.chooseOption('give:give');assert.deepEqual(q.g.states.a.pokerHand.map(c=>c.id),['keep','incoming']);assert.deepEqual(q.g.states.b.pokerHand.map(c=>c.id),['give']);}
async function run(){
 let games=0,events=0;
 for(const n of [2,4,7,10])for(const seed of [17,31,51]){
  const r=await engine.play({players:players(n),battleMode:'PARTY',goal:20,pokerDeckCount:n>=7?2:1,seed,maxRounds:12,summaryOnly:seed===51});
  assert.equal(r.battleMode,'PARTY');assert.equal(r.goal,20);assert(r.cardTelemetry);assert(r.comboStats);assert(!r.incidents.some(x=>/Integridad/.test(x)),JSON.stringify(r.incidents));assert(r.players.every(p=>p.activeHyper===0));games++;events+=r.eventsCount;
 }
 const valid=window.POKER_BLITZ_DEFAULT_DECKS.filter(d=>d.cardIds.length>=20+2*d.hyperCardIds.length&&d.cardIds.length<=30+2*d.hyperCardIds.length);
 assert.equal(valid.length,11);
 for(const seed of [41,62,90]){const r=await engine.play({players:valid.slice(0,2),battleMode:'BLITZ',pokerDeckCount:1,seed,maxRounds:12});assert.equal(r.battleMode,'BLITZ');assert(!r.incidents.some(x=>/Integridad/.test(x)),JSON.stringify(r.incidents));games++;events+=r.eventsCount;}
 const c={players:players(4),battleMode:'PARTY',pokerDeckCount:1,seed:81,maxRounds:8};const a=await engine.play(c),b=await engine.play(c);assert.deepEqual(a.players.map(p=>[p.id,p.chips]),b.players.map(p=>[p.id,p.chips]));
 require(path.join(root,'presets','balance-experiments-v212.js'));const xp=window.POKER_BLITZ_EXPERIMENTS({engine,cards});const exp=await xp.compare({deck:valid[0],opponent:valid[1],changesA:{slot:'P:0',id:'catalog_v3_041'},changesB:{slot:'P:1',id:'catalog_v3_070'},seed:18000,repeats:1});assert.equal(exp.rows.length,8);assert.equal(exp.matchedBlocks,2);assert.equal(exp.discardedBlocks,0);
 require(path.join(root,'presets','deck-calibration-v220.js'));const cal=window.POKER_BLITZ_CALIBRATION({engine,cards}),before=JSON.stringify(valid[10]),variants=cal.variants(valid[10],{count:5,maxChanges:3,seed:42,lockedIds:['catalog_v3_072'],allowHyper:true});assert.equal(variants.length,5);assert.deepEqual(variants,cal.variants(valid[10],{count:5,maxChanges:3,seed:42,lockedIds:['catalog_v3_072'],allowHyper:true}));for(const v of variants){assert(cal.validate(v.deck));assert(v.deck.hyperCardIds.includes('catalog_v3_072'));assert.equal(v.deck.cardIds.length,valid[10].cardIds.length);}
 const calibration=await cal.run({deck:valid[10],rivals:[valid[0],valid[2],valid[4]],count:3,maxChanges:3,seed:23000,trainSeeds:2,holdoutSeeds:3});assert.equal(calibration.done,calibration.rows.length);assert(calibration.done>=48&&calibration.done<=84);assert.notEqual(calibration.status,'recommended');assert.equal(JSON.stringify(valid[10]),before);assert(calibration.rows.every(r=>r.finished&&!r.incidents));assert(calibration.rows.filter(r=>r.phase==='holdout').every(r=>r.seed>=1023000));assert(calibration.rows.filter(r=>r.phase==='train').every(r=>r.seed<1023000));
 const underusedPolicy={cards:{'001':2,'025':2,'017':2.8,'055':2.2,'020':1.5,'021':2.2,'066':1.2}};
 for(const [i,j,seed] of [[8,2,202810],[4,9,203013],[5,9,203114],[9,6,203215]]){const r=await engine.play({players:[valid[i],valid[j]].map(d=>({...d,difficulty:'expert',aiPolicy:underusedPolicy})),battleMode:'BLITZ',pokerDeckCount:1,seed,maxRounds:60,summaryOnly:true});assert(r.finished);assert.equal(r.incidents.length,0);}
 console.log('PASS V2.2.0: '+games+' partidas, '+events+' eventos, 62 efectos registrados y semilla repetible.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
