# Перевірка перед публікацією: пошук усіх будинків, повороти, форма, позначка з коментарем, 3D.
import json,subprocess,sys,time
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
    d=b.new_page();d.on('pageerror',lambda e:err.append('3D: '+str(e)));three(d);d.goto(U+'3d.html')
    try: d.wait_for_function('window.T3',timeout=90000);ok(True,'3D запускається')
    except Exception: ok(False,'3D запускається')
    ok(not err,'без помилок JavaScript '+'; '.join(err[:3]))
finally: mock.terminate()
sys.exit(bool(bad))
