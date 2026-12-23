# Перевірка перед публікацією: пошук усіх будинків, повороти, форма, позначки, обрив зв'язку, 3D.
import json,subprocess,sys,time,urllib.request
from playwright.sync_api import sync_playwright
from _page import *
H=json.loads((ROOT/'houses.json').read_text());bad=[]
def ok(c,t): print('  ok ' if c else 'FAIL ',t); c or bad.append(t)
mock=subprocess.Popen(['node',str(ROOT/'tools/server-mock.cjs'),'8099']);time.sleep(1)
try:
  with sync_playwright() as p:
    b=p.chromium.launch(executable_path=CHROME,args=ARGS);U=site();err=[]
    def new(w=1100,h=800):
        g=b.new_context(viewport=dict(width=w,height=h)).new_page();g.on('pageerror',lambda e:err.append(str(e)));three(g)
        g.add_init_script("localStorage.setItem('zb-tour','1')");g.goto(U+'index.html');g.wait_for_timeout(5500);return g
    g=new();miss=[]
    for k,h in H.items():
        ph={'a':'','b':'5-та','c':'6-та'}[k[0]];g.fill('#f input',h.get('no') or k[1:]);hit=False
        # адреса має знайтися за 5 натискань (стільки вулиць), ділянка без адреси — за повне коло збігів
        for _ in range(5 if h.get('no') else 20):
            g.click('#f button');g.wait_for_timeout(120);t=g.inner_text('#t')
            if k[1:] in t.replace(',','').split() and (ph in t if ph else 'черга' not in t): hit=True;break
        if not hit or (h.get('no') and h['no'] not in g.inner_text('#d')): miss.append(k)
    ok(not miss,f'пошук: {len(H)} будинків'+(f', не знайдено {miss}' if miss else ''))
    # адреса з вулицею має відкривати будинок з першого натискання
    ST=['Зелений бульвар','Приозерна','пров. Приозерний','Подільська'];far=[]
    def first(q): g.click('#x') if g.is_visible('#x') else None;g.fill('#f input',q);g.click('#f button');g.wait_for_timeout(120);return g.inner_text('#t')
    for k,h in H.items():
        if h.get('no') and h.get('st',0)<4 and k[1:] not in first(f"{ST[h.get('st',0)]} {h['no']}").replace(',','').split(): far.append(k)
    ok(not far,'пошук з вулицею'+(f', не з першого разу {far}' if far else ''))
    q8=[q for q in ('приозерна 8','8 Приозерна','Приозёрная, 8','вул. Приозерна 8','приозерн 8') if '114' not in first(q)]
    ok(not q8 and 'не знайдено' in first('Подільська 8'),'різне написання вулиці '+', '.join(q8))
    for _ in range(4): g.click('button[aria-label="Повернути карту"]');g.wait_for_timeout(700)
    g.click('#modes [data-m=plan]');g.wait_for_timeout(500);ok(g.locator('.lot').count()>250,'план малюється')
    m=new(390,800);m.fill('#f input','183');m.click('#f button');m.wait_for_timeout(400)
    m.locator('#acts button').first.click();m.fill('#no','52');m.click('#copy');m.wait_for_timeout(900)
    ok('Надіслано' in m.inner_text('#copy'),'форма будинку надсилає дані')
    m.click('#x')
    if not m.is_visible('#strip'): m.click('#pin')
    m.click('#strip [data-k=lamp]');m.mouse.click(190,330);m.wait_for_timeout(800);m.fill('#nt','перевірка');m.click('#nb');m.wait_for_timeout(900)
    v=new();ok(any(x.get('c')=='перевірка' for x in v.evaluate("JSON.parse(localStorage.getItem('zb-marks')).p")),'коментар бачить інший відвідувач')
    # ---- зв'язок із сервером: повільний, зниклий, з відмовою
    server=lambda:json.load(urllib.request.urlopen(API))
    NET='''{const f=window.fetch;window.net={slow:0,off:0,no:''};window.fetch=async(u,o)=>{const q=o&&o.body||'';if(q){if(net.off)throw Error('offline');if(net.no&&q.includes(net.no))return new Response('{"ok":0}');if(q.includes('"solve"')&&net.slow)await new Promise(r=>setTimeout(r,net.slow))}return f(u,o)}}'''
    def lone():
        g=b.new_context(viewport=dict(width=1100,height=800)).new_page();g.on('pageerror',lambda e:err.append(str(e)));three(g);g.add_init_script("localStorage.setItem('zb-tour','1')");g.add_init_script(NET);g.goto(U+'index.html');g.wait_for_timeout(5500);return g
    count=lambda k:sum(m['k']==k for m in server()['p'])
    def put(g,k,x,y):
        if not g.is_visible('#strip'): g.click('#pin')
        g.click(f'#strip [data-k={k}]');g.mouse.click(x,y);g.wait_for_timeout(700)
    def drag(g,dx,dy):
        r=g.evaluate("(()=>{const r=[...document.querySelectorAll('#mk [data-m]')].at(-1).getBoundingClientRect();return[r.x+r.width/2,r.y+r.height/2]})()")
        g.mouse.move(*r);g.mouse.down();g.mouse.move(r[0]+dx/2,r[1]+dy/2);g.mouse.move(r[0]+dx,r[1]+dy);g.mouse.up()
    w=lone();put(w,'dog',500,330);p0=[m for m in server()['p'] if m['k']=='dog'];w.evaluate('net.slow=700');drag(w,9,0);w.wait_for_timeout(1800);p1=[m for m in server()['p'] if m['k']=='dog']
    ok(len(p0)==len(p1)==1 and (p0[0]['u'],p0[0]['v'])!=(p1[0]['u'],p1[0]['v']),'трохи посунута позначка не зникає')
    drag(w,60,0);w.wait_for_timeout(150);drag(w,60,0);w.wait_for_timeout(2500);ok(count('dog')==1,'два перенесення поспіль лишають одну позначку')
    w.evaluate('net.slow=0;net.off=1');u0=server()['p'][-1];drag(w,40,0);w.wait_for_timeout(500);ok('Не вдалося перенести' in w.inner_text('#d') and server()['p'][-1]==u0,'без зв’язку позначка лишається на місці')
    solve=w.locator('#acts button',has_text='Вже вирішено');solve.click();w.wait_for_timeout(500);ok('Не вдалося зняти' in w.inner_text('#d') and count('dog')==1,'без зв’язку «вирішено» не обіцяє зайвого')
    w.evaluate('net.off=0');solve.click();w.wait_for_timeout(700);ok('для всіх' in w.inner_text('#d') and count('dog')==0,'«вирішено» знімає позначку для всіх')
    # будинок, який сервер відхиляє, не тримає решту черги
    w.evaluate("net.no='\"home\",\"key\":\"a90\"'")
    def home(n,no): w.fill('#f input',n);w.click('#f button');w.wait_for_timeout(300);w.locator('#acts button').first.click();w.fill('#no',no);w.click('#copy');w.wait_for_timeout(500)
    home('90','151');w.evaluate('net.off=1');home('91','152');put(w,'trash',500,330)
    w.evaluate("net.off=0;for(let i=0;i<3;i++)document.dispatchEvent(new Event('visibilitychange'))");w.wait_for_timeout(1500);q=w.evaluate("Object.keys(JSON.parse(localStorage.getItem('zb-out')))")
    ok(q==['a90'] and count('trash')==1,'відхилений запис не зупиняє чергу')
    # святкова позначка без зв'язку
    w.click('#lay');w.locator('#es button',has_text='Різдво').click();w.evaluate('net.off=1');w.fill('#f input','60');w.click('#f button');w.wait_for_timeout(300);w.locator('#acts button',has_text='віночок').click();w.wait_for_timeout(500);said='сама надішле' in w.inner_text('#own')
    w.evaluate("net.off=0;document.dispatchEvent(new Event('visibilitychange'))");w.wait_for_timeout(1500);ok(said and server()['h'].get('rizdvo')==['a60'],'віночок без зв’язку надсилається пізніше')
    w.goto(U+'index.html#l-b3');w.reload();w.wait_for_timeout(3500);ok('3 · 5-та' in w.inner_text('#t'),'посилання на ділянку відкриває її картку')
    d=b.new_page();d.on('pageerror',lambda e:err.append('3D: '+str(e)));three(d);d.goto(U+'3d.html')
    try: d.wait_for_function('window.T3',timeout=90000);ok(True,'3D запускається')
    except Exception: ok(False,'3D запускається')
    d.wait_for_timeout(1500);d.fill('#q','бульвар 75А');d.click('#find');d.wait_for_timeout(1500);found='3 · 5-та' in d.inner_text('#t');d.click('#add');d.wait_for_url('**/#l-b3',timeout=15000);d.wait_for_timeout(3000)
    ok(found and '3 · 5-та' in d.inner_text('#t'),'3D: пошук за адресою і перехід до карти')
    ok(not err,'без помилок JavaScript '+'; '.join(err[:3]))
finally: mock.terminate()
sys.exit(bool(bad))
