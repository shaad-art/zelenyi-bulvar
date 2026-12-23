# Картинки моделей із каталогу src/shared/proekty.js, кожна з 4 боків, по 6 на аркуш, у .cache/katalog-N.png:
#   python3 tools/katalog.py                 усі, по варіантах
#   python3 tools/katalog.py praha varshava  лише ці
import sys
from playwright.sync_api import sync_playwright
from _page import *
OUT=ROOT/'.cache';OUT.mkdir(exist_ok=True)
JS='''list=>{document.getElementById('kz')?.remove();const box=document.createElement('div');box.id='kz';box.style='position:fixed;inset:0;z-index:99999;background:#cfe0b0;display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:300px';
 const NM={n:'без гаража',g:'гараж',c:'навіс для авто',t:'тераса',m:'мансарда над гаражем'};
 for(const[k,v]of list)for(let r=0;r<4;r++){const s=kEval('kZnimok')(k,v,r),d=document.createElement('div');d.style='position:relative;height:300px';d.innerHTML='<svg style="position:absolute;inset:0;width:100%;height:100%">'+s+'</svg>'+(r?'':`<b style="position:absolute;left:8px;top:6px;font:600 17px Arial;color:#14281e">${kEval('PROJS[KAT["'+k+'"].P]')} · ${NM[v]}</b>`);box.append(d)}
 document.body.append(box);const m=25;for(const s of box.querySelectorAll('svg')){const q=s.getBBox();s.setAttribute('viewBox',`${q.x+q.width/2-m/2} ${q.y+q.height/2-m*.375} ${m} ${m*.75}`)}}'''
# у сторінці ділянки замінюються однією порожньою, на якій стоїть модель
HOOK='''kZnimok=(k,v,r)=>{const l={n:'',ph:'5',t:'',g:'',c:[600,200],p:[[585,185],[615,185],[615,215],[585,215]],kat:[k,600,200,0,v],r:roofs[0],w:walls[0]};lots.splice(0,lots.length,l);for(const a of[trees,shrubs,FENCE,GATES])a.splice(0);
 l.h=kParts(l).filter(o=>o.q&&!o.open).map(o=>kPos(l).q(o.q));iso=true;rot=r*Math.PI/2+.0001;draw();return[...document.querySelectorAll('#map g[data-i="0"]')].filter(e=>!e.classList.contains('tag')).map(e=>e.outerHTML).join('')}'''
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=ARGS);g=b.new_page(viewport=dict(width=1640,height=1800));bad=[];g.on('pageerror',lambda e:bad.append(str(e)))
    U=site();h=(ROOT/'index.html').read_text(encoding='utf8');assert h.count('const KAT=')==1
    g.route(U+'index.html',lambda r:r.fulfill(content_type='text/html; charset=utf-8',body=h.replace('const KAT=','window.kEval=c=>eval(c);const KAT=').replace('https://script.google.com/',API+'x/')))
    g.add_init_script("localStorage.setItem('zb-tour','1')");g.goto(U+'index.html');g.wait_for_timeout(2500);g.evaluate("[...document.querySelectorAll('#ss button')].find(b=>/Літо/.test(b.textContent)).click();[...document.querySelectorAll('#ts button')].find(b=>/День/.test(b.textContent)).click()");g.wait_for_timeout(400);g.evaluate('c=>{kEval("var kZnimok;"+c);window.kZ=1}',HOOK.replace('kZnimok=','window.kZnimok=',1))
    L=[[k,v] for k,vs in g.evaluate("kEval('Object.entries(KAT).map(([k,m])=>[k,Object.keys(m.v)])')") if not sys.argv[1:] or k in sys.argv[1:] for v in vs]
    for i in range(0,len(L),6): g.evaluate(JS,L[i:i+6]);f=OUT/f'katalog-{i//6}.png';g.screenshot(path=f);print(f)
    print(len(L),'варіантів, помилки:',bad)
