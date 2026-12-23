# Знімки ділянок, щоб подивитися на намальоване:
#   python3 tools/shot.py 36 b3          «Об'єм» із 4 боків (a — черги 1–4, можна без літери; b — 5-та; c — 6-та)
#   python3 tools/shot.py --3d 36        3D з двох боків
#   python3 tools/shot.py --sat 36       супутник із сіткою координат u/v (потрібен materialy/suputnyk.jpg)
import json,sys
from playwright.sync_api import sync_playwright
from PIL import Image,ImageDraw,ImageOps
from _page import *
A=sys.argv[1:];mode=A.pop(0) if A and A[0].startswith('--') else '';OUT=ROOT/'.cache';OUT.mkdir(exist_ok=True)
L=json.loads((ROOT/'model.json').read_text())['lots']
def lot(k): ph={'b':'5','c':'6'}.get(k[0],'a');n=k.lstrip('abc');return next(l for l in L if l['ph']==ph and n in l['n'].split('·')),n
if mode=='--sat':
    im=Image.open(ROOT/'materialy/suputnyk.jpg').convert('RGB')
    for k in A:
        l,n=lot(k);us=[p[0] for p in l['p']];vs=[p[1] for p in l['p']];u0,u1,v0,v1=min(us)-9,max(us)+9,min(vs)-9,max(vs)+9;z=22
        c=ImageOps.autocontrast(im.crop(tuple(int(q*4) for q in(u0,v0,u1,v1))),cutoff=1).resize((int((u1-u0)*z),int((v1-v0)*z)),3);d=ImageDraw.Draw(c)
        d.line([((p[0]-u0)*z,(p[1]-v0)*z) for p in l['p']+[l['p'][0]]],fill=(255,0,200),width=2)
        for u in range(int(u0)+1,int(u1),2): d.text(((u-u0)*z,2),str(u),fill=(255,255,0))
        for v in range(int(v0)+1,int(v1),2): d.text((2,(v-v0)*z),str(v),fill=(255,255,0))
        c.save(OUT/f'sat-{k}.png');print(OUT/f'sat-{k}.png')
    sys.exit()
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=ARGS);U=site();T=OUT/'t.png'
    for k in A:
        l,n=lot(k);g=b.new_page(viewport=dict(width=900,height=800),device_scale_factor=2);g.on('pageerror',lambda e:print('ERR',e));three(g);g.add_init_script("localStorage.setItem('zb-tour','1')")
        if mode=='--3d':
            g.goto(U+'3d.html');g.wait_for_function('window.T3',timeout=90000);g.wait_for_timeout(2500);x,y=l['c'];o=Image.new('RGB',(1800,800))
            for i,(a,c) in enumerate(((-28,24),(28,-24))):
                g.evaluate("([x,y,a,c])=>{const{cam,ctl}=T3;ctl.target.set(x,3,y);cam.position.set(x+a,24,y+c);cam.lookAt(x,3,y);ctl.update()}",[x,y,a,c]);g.wait_for_timeout(2500);g.screenshot(path=T);o.paste(Image.open(T).convert('RGB').resize((900,800)),(i*900,0))
        else:
            g.goto(U+'index.html');g.wait_for_timeout(5500);g.evaluate("[...document.querySelectorAll('#ss button')].find(b=>/Літо/.test(b.textContent)).click();[...document.querySelectorAll('#ts button')].find(b=>/День/.test(b.textContent)).click()");g.fill('#f input',n)
            for _ in range(20):
                g.click('#f button');g.wait_for_timeout(300);t=g.inner_text('#t')
                if n in t.replace(',','').split() and {'a':'','5':'5-та','6':'6-та'}[l['ph']] in t and (l['ph']!='a' or 'черга' not in t): break
            g.wait_for_timeout(500)
            for _ in range(3): g.click('button[aria-label="Наблизити"]');g.wait_for_timeout(300)
            g.evaluate("document.getElementById('card').hidden=true;document.getElementById('strip').style.display='none'");o=Image.new('RGB',(1600,1200))
            for i in range(4):
                g.wait_for_timeout(500);g.screenshot(path=T);o.paste(Image.open(T).convert('RGB').crop((300,300,1500,1200)).resize((800,600)),(i%2*800,i//2*600));g.click('button[aria-label="Повернути карту"]');g.wait_for_timeout(800)
        f=OUT/f"{'3d' if mode else 'iso'}-{k}.png";o.save(f);print(f);g.close()
