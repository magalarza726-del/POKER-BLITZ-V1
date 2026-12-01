'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'../..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('app-v2.1.1.html'),cards=JSON.parse(html.match(/window\.STARTER_CARDS\s*=\s*(\[[\s\S]*?\]);/)[1]);
global.window={};for(const p of ['assisted-effects-v211','assisted-links-v211','manual-game-rules-v211','simulation-engine-v211','default-decks-v211'])require(path.join(root,'presets',p+'.js'));
const getCard=id=>cards.find(c=>c.id===id),cardType=c=>c?.type;
assert.equal(cards.length,62);assert.equal(new Set(cards.map(c=>c.id)).size,62);
const party=cards.filter(c=>c.cardClass==='PARTY'),battle=cards.filter(c=>c.cardClass==='BATTLE');
assert.equal(party.length,28);assert.equal(battle.length,34);assert.equal(party.filter(c=>c.type==='SUPER').length,23);assert.equal(party.filter(c=>c.type==='COUNTER').length,5);assert.equal(party.filter(c=>c.type==='HYPER').length,0);
assert.equal(cards.filter(c=>c.type==='SUPER').length,39);assert.equal(cards.filter(c=>c.type==='HYPER').length,14);assert.equal(cards.filter(c=>c.type==='COUNTER').length,9);
for(const c of cards)assert.equal(c.accentColor,c.cardClass==='PARTY'?'#18E0E5':'#76FF03');
const deck=party.flatMap(c=>[c.id,c.id,c.id]),players=n=>Array.from({length:n},(_,i)=>({id:'party'+i,name:'J'+i,cardIds:deck,hyperCardIds:[]}));
const fx=window.POKER_BLITZ_ASSISTED_EFFECTS({});for(const c of cards)assert(fx.supported(c.id),'Unsupported '+c.name);
const engine=window.POKER_BLITZ_AUTOMATION({getCard,cardType,version:'2.1.1'});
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
 require(path.join(root,'presets','balance-experiments-v211.js'));const xp=window.POKER_BLITZ_EXPERIMENTS({engine,cards});const exp=await xp.compare({deck:valid[0],opponent:valid[1],changesA:{slot:'P:0',id:'catalog_v3_041'},changesB:{slot:'P:1',id:'catalog_v3_070'},seed:18000,repeats:1});assert.equal(exp.rows.length,8);assert.equal(exp.matchedBlocks,2);assert.equal(exp.discardedBlocks,0);
 console.log('PASS V2.1.1: '+games+' partidas, '+events+' eventos, 62 efectos registrados y semilla repetible.');
}
run().catch(e=>{console.error(e);process.exitCode=1});
