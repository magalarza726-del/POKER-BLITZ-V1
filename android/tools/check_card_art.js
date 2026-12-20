'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'../..');
const index=fs.readFileSync(path.join(root,'index.html'),'utf8');
const entry=index.match(/app-v(\d+\.\d+\.\d+)\.html/);
assert(entry,'index.html must reference a versioned game page');
const html=fs.readFileSync(path.join(root,entry[0]),'utf8');
const catalog=html.match(/window\.STARTER_CARDS\s*=\s*(\[[\s\S]*?\n\]);/);
assert(catalog,'Official card catalog missing from published HTML');
const cards=JSON.parse(catalog[1]);
const ids=cards.map(c=>c.id);const originalIds=ids.filter(id=>Number(id.slice(-3))<=64);
// Keep strong regression coverage for the official 62-card core plus the
// experimental Battle expansion; only the original 50 have individual artwork.
const baselineHTML=fs.readFileSync(path.join(root,'app-v2.2.0.html'),'utf8');
const baseline=JSON.parse(baselineHTML.match(/window\.STARTER_CARDS\s*=\s*(\[[\s\S]*?\n\]);/)[1]);
assert.equal(baseline.length,62,'The V2.2.0 core must contain 62 cards');
assert.equal(cards.length,102,'The V2.3.1 catalog must contain exactly 102 cards');
assert.equal(new Set(ids).size,102,'Duplicate catalog card id');
assert.deepEqual(cards.slice(0,62),baseline,'The original 62 cards must remain unchanged');
const expansionSource=fs.readFileSync(path.join(root,'presets','expansion-v230.js'),'utf8');
const expansion=JSON.parse(expansionSource.match(/window\.POKER_BLITZ_EXPANSION_V230\s*=\s*(\[[\s\S]*?\n\]);/)[1]);
assert.equal(expansion.length,40,'Expected 40 experimental Battle cards');
assert.deepEqual(cards.slice(62),expansion,'HTML and expansion source catalogs must match');
assert.deepEqual(expansion.map(c=>c.id),Array.from({length:40},(_,i)=>'catalog_v3_'+String(i+77).padStart(3,'0')));
assert(expansion.every(c=>c.experimental===true&&c.manualOnly===true&&c.cardClass==='BATTLE'),'Experimental cards must remain manual Battle-only');
assert.equal(originalIds.length,50,'Expected 50 original illustrated cards');
assert(html.includes('class="pb-original-card-art"'),'Original individual card image element missing');
assert(html.includes('assets/cards/${card.id}.webp'),'Card image source must be derived from its official ID');
assert(!html.includes('class="pb-art-sheet"'),'The old sprite-sheet renderer must be disabled');
const fingerprints=new Set();
for(const id of originalIds){
 const file=path.join(root,'assets','cards',id+'.webp');
 const data=fs.readFileSync(file);
 assert(data.length>10000,'Missing or empty original art for '+id);
 assert.equal(data.toString('ascii',0,4),'RIFF','Invalid WebP header for '+id);
 assert.equal(data.toString('ascii',8,12),'WEBP','Invalid WebP image for '+id);
 fingerprints.add(require('node:crypto').createHash('sha256').update(data).digest('hex'));
}
assert.equal(fingerprints.size,50,'Each original card must have its own distinct illustration');
const decksSource=fs.readFileSync(path.join(root,'presets','default-decks.js'),'utf8');
const decks=JSON.parse(decksSource.match(/POKER_BLITZ_DEFAULT_DECKS=(\[[\s\S]*?\]);/)[1]);
assert.equal(decks.length,11,'Expected ten character decks and one additional preset');
const portraitNames=['sibaris','midas','vortice','fortuna','astra','nemesis','arkan','aceron','regulus','maverick'];
for(let i=0;i<portraitNames.length;i++){
 const portrait=path.join(root,'assets','poker_character_'+portraitNames[i]+'.webp');
 const data=fs.readFileSync(portrait);assert(data.length>10000,'Missing portrait '+portraitNames[i]);
 assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.toString('ascii',8,12),'WEBP');
 assert(html.includes('poker_character_'),'The interface must use the portrait assets');
}
assert(ids.includes('catalog_v3_055')&&ids.includes('catalog_v3_009'),'Secuaz and Maestro must be separate cards');
console.log('Pixel-art asset regression passed: 50 distinct original individual card images and 10 character portraits.');
