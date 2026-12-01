#!/usr/bin/env python3
"""Smoke test V2 in the packaged Android web assets."""
import functools, html, json, re, shutil, subprocess, threading
from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
root=Path(__file__).resolve().parents[2]/'android/app/build/generated/offlineWeb'
browser=shutil.which('google-chrome') or shutil.which('chromium') or shutil.which('chromium-browser')
assert browser and (root/'index.html').exists()
page=root/'check-v2-ui.html'
page.write_text(r'''<!doctype html><meta charset="utf-8"><iframe id="game" src="/index.html" style="width:100%;height:90vh"></iframe><pre id="out">WAIT</pre>
<script>
let started=false;
const report={ok:false,checks:[]};function check(ok,x){if(!ok)throw Error(x);report.checks.push(x)}
const delay=()=>new Promise(r=>setTimeout(r,60));
async function run(){let doc=game.contentDocument;const q=s=>doc.querySelector(s),action=(name)=>{const el=q('[data-action="'+name+'"]');check(!!el&&!el.disabled,'action '+name);el.click()};
for(let i=0;i<80&&!q('[data-action="play-direct"]');i++)await delay();
action('play-direct');check(doc.body.textContent.includes('84 Power Cards'),'Party shared deck');check(!q('[data-test-player-deck]'),'Party no deck selector');action('start-sim');check(!!q('.blitz-table'),'Party table');check(!!q('.blitz-zone[hidden]'),'Party Hyper Zone hidden');
game.src='/index.html?battle=1';await new Promise(r=>game.addEventListener('load',r,{once:true}));doc=game.contentDocument;
for(let i=0;i<80&&!q('[data-action="play-battle"]');i++)await delay();
action('play-battle');check(!!q('[data-test-player-deck]'),'Battle individual decks');action('start-sim');check(!!q('.blitz-table'),'Battle table');check(!q('.blitz-zone[hidden]'),'Battle Hyper Zone visible');
game.src='/balance-experiments-v213.html';await new Promise(r=>game.addEventListener('load',r,{once:true}));doc=game.contentDocument;check(!!q('#run')&&!!q('#matrixCards'),'Balance experiments UI');q('#mode').value='pair';q('#mode').dispatchEvent(new Event('change'));q('#reps').value=1;q('#cardA').value='catalog_v3_041';q('#cardB').value='catalog_v3_070';q('#seed').value=18000;q('#run').click();for(let i=0;i<150&&q('#run').disabled;i++)await delay();check(q('#status').textContent.includes('8 partidas registradas'),'Factorial experiment 8 games');game.src='/balance-calibration-v213.html';await new Promise(r=>game.addEventListener('load',r,{once:true}));doc=game.contentDocument;check(!!q('#deck')&&!!q('#rivals')&&!!q('#locks'),'Calibration UI');q('#count').value=1;q('#train').value=1;q('#hold').value=1;for(const o of q('#rivals').options)o.selected=false;q('#rivals').options[0].selected=true;q('#run').click();for(let i=0;i<150&&q('#run').disabled;i++)await delay();check(q('#status').textContent.includes('Finalizado'),'Calibration pilot UI');check(!q('#json').disabled,'Calibration report enabled');report.ok=true;}
game.addEventListener('load',()=>{if(started)return;started=true;run().catch(e=>report.error=String(e.stack||e)).finally(()=>out.textContent=JSON.stringify(report))});
</script>''',encoding='utf-8')
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(SimpleHTTPRequestHandler,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
try:
 p=subprocess.run([browser,'--headless=new','--no-sandbox','--disable-gpu','--disable-dev-shm-usage','--window-size=1300,760','--virtual-time-budget=18000','--dump-dom',f'http://127.0.0.1:{server.server_address[1]}/{page.name}'],capture_output=True,text=True,timeout=70)
 match=re.search(r'<pre id="out">([\s\S]*?)</pre>',p.stdout)
 assert match,p.stderr[-1000:]
 result=json.loads(html.unescape(match.group(1)))
 assert result['ok'],result
 print('PASS V2 UI:',result['checks'])
finally:
 server.shutdown()
 page.unlink(missing_ok=True)
