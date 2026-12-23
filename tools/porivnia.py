# Чи не змінився рисунок: порівнює всю графіку поточної збірки зі збіркою з git (типово HEAD).
#   python3 tools/porivnia.py [коміт]
import subprocess,sys
from playwright.sync_api import sync_playwright
from _page import *
ref=sys.argv[1] if len(sys.argv)>1 else 'HEAD'
old=subprocess.run(['git','show',f'{ref}:index.html'],cwd=ROOT,capture_output=True,text=True,check=True).stdout;new=(ROOT/'index.html').read_text()
def shots(b,U,html,vw,vh):
    c=b.new_context(viewport=dict(width=vw,height=vh),reduced_motion='reduce');g=c.new_page();out={}
    g.on('pageerror',lambda e:out.setdefault('ПОМИЛКА',str(e)))
    g.route('**/index.html',lambda r:r.fulfill(body=html,content_type='text/html; charset=utf-8'));g.route('**/script.google.com/**',lambda r:r.abort())
    g.add_init_script("localStorage.setItem('zb-tour','1')");g.goto(U+'index.html');g.wait_for_timeout(5500);svg="document.getElementById('map').innerHTML+document.getElementById('spr').outerHTML"
    for mode in('План','Об’єм'):
        g.evaluate("t=>[...document.querySelectorAll('#modes button')].find(b=>b.textContent==t).click()",mode)
        for s in('Весна','Літо','Осінь','Зима','Вечір'):
            g.evaluate("t=>[...document.querySelectorAll('#ss button,#ts button')].find(b=>b.textContent==t).click()",s)
            for turn in range(8 if s in('Літо','Зима') else 1):
                g.wait_for_timeout(350);out[mode,s,turn*45]=g.evaluate(svg)
                if s in('Літо','Зима'): g.evaluate("document.getElementById('spin').click()")
        g.evaluate("[...document.querySelectorAll('#ts button')][0].click()")
    c.close();return out
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=ARGS);U=site();bad=0
    for vw,vh in((1100,800),(390,800)):
        a,z=shots(b,U,old,vw,vh),shots(b,U,new,vw,vh);d=[k for k in{*a,*z} if a.get(k)!=z.get(k)];bad+=len(d);print(f'{vw}×{vh}: видів {len(a)}, відмінностей {len(d)}',d[:6])
        for k in d[:1]:
            x,y=str(a.get(k)),str(z.get(k));i=next((i for i in range(min(len(x),len(y))) if x[i]!=y[i]),0);print('  було ',x[max(0,i-80):i+120]);print('  стало',y[max(0,i-80):i+120])
sys.exit(bool(bad))
