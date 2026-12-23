# Спільне для test.py і shot.py: локальний сайт і браузер
import http.server,os,shutil,threading
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
CHROME=os.environ.get('CHROME') or shutil.which('google-chrome') or shutil.which('chromium')
API='http://127.0.0.1:8099/'
def site():
    '''Сайт на вільному порту; адреса сервера в коді підмінена на локальний макет, щоб не писати в живу таблицю.'''
    import re
    class H(http.server.SimpleHTTPRequestHandler):
        def __init__(s,*a,**k): super().__init__(*a,directory=str(ROOT),**k)
        def log_message(s,*a): pass
        def do_GET(s):
            if s.path.split('?')[0] in('/','/index.html'):
                b=re.sub(r"https://script\.google\.com/macros/s/[^'\"`]*",API,(ROOT/'index.html').read_text()).encode()
                s.send_response(200);s.send_header('Content-Type','text/html; charset=utf-8');s.send_header('Content-Length',str(len(b)));s.end_headers();s.wfile.write(b)
            else: super().do_GET()
    S=http.server.ThreadingHTTPServer(('127.0.0.1',0),H);threading.Thread(target=S.serve_forever,daemon=True).start()
    return f'http://127.0.0.1:{S.server_port}/'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
def three(g):
    '''three.js із node_modules, щоб 3D працювало й без інтернету'''
    g.route('**/cdn.jsdelivr.net/npm/three@0.180.0/**',lambda r:r.fulfill(path=str(ROOT/'node_modules/three'/r.request.url.split('three@0.180.0/')[1]),content_type='text/javascript'))
