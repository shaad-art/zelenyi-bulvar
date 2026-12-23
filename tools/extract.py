# Крок 1 із 2 для 3D: відкриває src/map3d.html у браузері й записує всі грані в .cache/raw.json
import json,os,shutil,subprocess
from pathlib import Path
from playwright.sync_api import sync_playwright
R=Path(__file__).resolve().parent.parent;C=R/'.cache';C.mkdir(exist_ok=True)
subprocess.run(['node',R/'tools/build.mjs','--map3d'],check=True);h=(C/'map3d.html').read_text()
def r(a,b,n=1):
    global h
    assert h.count(a)>=1,(a[:70],h.count(a)); h=h.replace(a,b,n)
# J і Q у режимі захоплення пишуть справжні координати
r("  J=(c,z=0)=>{const[x,y]=P(c);return[M[0]*x+M[2]*y,M[1]*x+M[3]*y-z]};","  J=(c,z=0)=>{const[x,y]=P(c),o=[M[0]*x+M[2]*y,M[1]*x+M[3]*y-z];if(window.CAP)o.toString=()=>c[0].toFixed(2)+'@'+c[1].toFixed(2)+'@'+(+z).toFixed(2);return o};")
r("  const Q=(x,y,z)=>`","  const Q=(x,y,z)=>window.CAP?(x*Math.cos(rot)+y*Math.sin(rot)).toFixed(2)+'@'+(y*Math.cos(rot)-x*Math.sin(rot)).toFixed(2)+'@'+(+z).toFixed(2):`")
r("  if(!tiny())for(const f of FENCE)if","  if(!window.CAP&&!tiny())for(const f of FENCE)if")
r("  if(!tiny())for(const f of GATES)","  if(!window.CAP&&!tiny())for(const f of GATES)")
r("  ob.sort((a,b)=>a[0]-b[0]);","  if(window.CAP)window.OB.push({rot,M:[...M],ob:ob.map(o=>o[1])});ob.sort((a,b)=>a[0]-b[0]);")
r("function mark(){","window.__cap=()=>{window.OB=[];window.CAP=1;const r0=rot;for(let i=0;i<4;i++){rot=i*Math.PI/2;draw()}window.CAP=0;rot=0;base=0;draw();const g=svg.querySelector('g[transform^=\"matrix\"]');rot=r0;return{OB:window.OB}};window.__d=()=>({lots:lots.map((l,i)=>({i,n:l.n||'',ph:l.ph,t:l.t,g:l.g,c:l.c,p:l.p,mid:mid(l.p),h:l.h,b:l.b})),FENCE:FENCE.map(f=>[f.a,f.b,f.st?1:0]),GATES:GATES.map(g=>[g.g,g.s||SATW(g.g)?1:0]),trees,shrubs,lamps,streets,zones,roads,hedges,addr:lots.map(l=>addr(l)),txt:lots.map((l,i)=>{show(i);return[$('t').textContent,$('d').textContent]})});function mark(){")
open(C/'cap.html','w').write(h)
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium'),args=['--no-sandbox']);g=b.new_page(viewport=dict(width=1600,height=900));g.on('pageerror',lambda e:print('ERR',e));g.goto((C/'cap.html').as_uri(),wait_until='domcontentloaded');g.wait_for_timeout(700)
    d=g.evaluate('__d()')
    flat=g.evaluate('''()=>{__cap();const root=document.querySelector('#map g[transform^="matrix"]'),out=[];const walk=(e,op)=>{if(e.tagName=='g'&&e.getAttribute('fill')=='#17402a')return;const s=getComputedStyle(e);op*=+s.opacity;if(['g','svg'].includes(e.tagName)){for(const c of e.children)walk(c,op);return}
      const T=e.tagName;let P=null,cl=1;if(T=='polygon'||T=='polyline'){P=[[...e.points].map(p=>[p.x,p.y])];cl=T=='polygon'}
      else if(['path','circle','ellipse','rect'].includes(T)){const L=e.getTotalLength(),dd=e.getAttribute('d')||'';const n=Math.max(8,Math.min(160,Math.ceil(L/1.2)));P=[Array.from({length:n+1},(_,i)=>{const q=e.getPointAtLength(L*i/n);return[q.x,q.y]})];cl=T!='path'||/z\\s*$/i.test(dd)}
      if(!P)return;out.push({T,P,cl,f:s.fill,s:s.stroke,w:parseFloat(s.strokeWidth)||0,da:s.strokeDasharray,op,lot:e.classList.contains('lot')?+e.dataset.i:-1,fo:+s.fillOpacity})};walk(root,1);return out}''')
    ob=g.evaluate('''()=>{const res=[];for(const{rot,M,ob}of __cap().OB){const A=[];ob.forEach((s,oi)=>{const d=new DOMParser().parseFromString('<svg xmlns="http://www.w3.org/2000/svg">'+s+'</svg>','text/html');const gi=d.querySelector('[data-i]');const li=gi?+gi.dataset.i:-1;for(const e of d.querySelectorAll('polygon,path')){const at=k=>{let q=e;while(q&&q.getAttribute){if(q.getAttribute(k))return q.getAttribute(k);q=q.parentNode}return null};const src=e.tagName=='polygon'?'M'+e.getAttribute('points').split(' ').join('L')+'Z':e.getAttribute('d');if(!src.includes('@'))continue;const subs=src.split('M').filter(Boolean).map(x=>({z:/Z/i.test(x),p:x.replace(/Z/gi,'').split(/[LQ ]/).filter(Boolean).map(t=>t.split('@').map(Number)).filter(t=>t.length==3)}));A.push({o:oi,l:li,f:at('fill'),s:at('stroke'),w:+at('stroke-width')||0,op:+at('opacity')||1,q:/Q/.test(src),subs})}});res.push({rot,M,A})}return res}''')
    json.dump(dict(d=d,flat=flat,ob=ob),open(C/'raw.json','w'))
    print(len(flat),[len(o['A']) for o in ob],len(d['trees']),len(d['shrubs']),len(d['FENCE']),d['roads'][0][1][:2],ob[0]['A'][0])
