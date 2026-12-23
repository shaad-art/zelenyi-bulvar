# Крок 2 із 2 для 3D: грані з .cache/raw.json → model.json
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
import json,re,math,base64
import numpy as np, mapbox_earcut as ec
from shapely.geometry import Polygon,LineString,MultiLineString
from shapely.ops import substring
R=json.load(open(ROOT/'.cache/raw.json'));D=R['d']
def col(c):
    if not c or c=='none': return None
    if 'url' in c: return 0xd9cfba
    m=re.match(r'rgba?\((\d+), (\d+), (\d+)',c)
    if m: return int(m[1])<<16|int(m[2])<<8|int(m[3])
    c=c.lstrip('#'); 
    if len(c)==3:c=''.join(x*2 for x in c)
    return int(c,16)
Hx=lambda s:int(s,16)
REM={Hx('d9ecb4'):Hx('9fcb68'),Hx('cfdcb4'):Hx('b0cc7e'),Hx('c3dff1'):Hx('9ac884'),Hx('f6d5a8'):Hx('d9c98a'),Hx('ecd8a6'):Hx('d9c98a'),Hx('8d8e8a'):Hx('767d88'),Hx('d5c8b0'):Hx('d6c9b2'),Hx('a3c078'):Hx('86c255'),Hx('a9c57c'):Hx('8fcb5c'),Hx('e9f2cf'):Hx('bcdc8e'),Hx('fbfcf4'):Hx('e9deb0'),Hx('d8d3c6'):Hx('d6c9b2'),Hx('d6127e'):Hx('bcdc8e'),Hx('d2ccbf'):Hx('dccfb8'),Hx('9dbb72'):Hx('7fbd50'),Hx('9cba74'):Hx('93b56c'),Hx('eadfc4'):Hx('f1ead8'),Hx('e0d5bf'):Hx('d8d2c5')}
# ---- земля
T=[];TC=[]
def tri(poly,c):
    if poly.is_empty: return
    for g in (poly.geoms if hasattr(poly,'geoms') else [poly]):
        if g.geom_type!='Polygon' or g.area<.004: continue
        rings=[np.array(g.exterior.coords)[:-1,:2]]+[np.array(i.coords)[:-1,:2] for i in g.interiors]
        v=np.vstack(rings);e=np.cumsum([len(r) for r in rings]).astype(np.uint32)
        for k in ec.triangulate_float64(v,e): T.append(v[k]);
        n=len(ec.triangulate_float64(v,e))//3; TC.extend([c]*n)
lotmid={}
for x in D and R['flat']:
    f,s=col(x['f']),col(x['s'])
    if f==Hx('17402a') or f==Hx('17302a'): continue
    if x['lot']>=0 and D['lots'][x['lot']].get('t'): 
        t=D['lots'][x['lot']]['t']; f={'О':Hx('cfc6b4'),'П':Hx('d6c9b2'),'Ц':Hx('d6c9b2')}.get(t[0],f)
    f=REM.get(f,f);s=REM.get(s,s)
    P=x['P'][0]
    if f is not None and x['fo']>0 and len(P)>2 and not(x['T']=='polyline' ):
        p=Polygon(P); p=p if p.is_valid else p.buffer(0); tri(p,f)
    if s is not None and x['w']>0 and len(P)>1:
        L=LineString(P+[P[0]] if x['cl'] else P)
        if x['da'] not in('none',None):
            a,b=[float(q.replace('px','')) for q in x['da'].split(',')][:2]; L=MultiLineString([substring(L,k,min(k+a,L.length)) for k in np.arange(0,L.length-.1,a+b)])
        w=x['w']
        if w>=5: # узбіччя
            tri(L.buffer(w/2+.35,cap_style='flat',join_style='round',quad_segs=6),Hx('cfc7b6'));ROADS=True
        tri(L.buffer(w/2,cap_style='round' if w>=5 else 'flat',join_style='round',quad_segs=6 if w>=5 else 2),s)
print('ground tris',len(TC))
# ---- будівлі
GL={Hx(k) for k in '628b9b 4d7384 5f8696 6f98a8 6b97a8 557f90 86a9b6'.split()}
RF={Hx(k) for k in '5d7079 465863 6b7d84 526269 536068 3e4a52 7a868a 5f6b70 c9705a a9543f 66737c 4a555d 5d6972 434e56 5b656d 444d54 5e6870 454e55 59636b 434c53 6d7a84 5b6771 4d5861 8b969c 6f7a81 5f6c75 535f67 56616a 465058 4b555d a97242 8a5a33'.split()}
lum=lambda c:(c>>16)*.3+(c>>8&255)*.59+(c&255)*.11
polys={};lines={}
for rr in R['ob']:
    rot,M=rr['rot'],rr['M'];co,si=math.cos(rot),math.sin(rot)
    # напрям на глядача у світі
    dx,dy=M[1],M[3]; view=np.array([dx*co+dy*si,-dx*si+dy*co]);view/=np.linalg.norm(view)
    planes={}
    for e in rr['A']:
        if e['q']: continue
        f,s=col(e['f']),col(e['s'])
        for sb in e['subs']:
            P=[tuple(q) for q in sb['p']]
            if f is not None and len(P)>=3 and (sb['z'] or f is not None):
                Q=[P[0]]
                for q in P[1:]:
                    if max(abs(a-b) for a,b in zip(q,Q[-1]))>.015:Q.append(q)
                if len(Q)>2 and max(abs(a-b) for a,b in zip(Q[0],Q[-1]))<.015:Q.pop()
                if len(Q)<3: continue
                A=np.array(Q);n=np.zeros(3)
                for i in range(len(A)): n+=np.cross(A[i]-A[0],A[(i+1)%len(A)]-A[0])
                ar=np.linalg.norm(n)/2
                if ar<.01: continue
                n/=2*ar
                if abs(n[2])>.12: n*=np.sign(n[2])
                elif n[:2]@view<0:n=-n
                lst=planes.setdefault(e['o'],[]);lv=0
                # площини порівнюємо поруч із гранню, а не від початку координат: у будинків під кутом похибка нормалі інакше ховає вікна в стіну
                for(n0,A0,l0) in lst:
                    if n0@n<.999 or abs(n0@(A.mean(0)-A0.mean(0)))>.03: continue
                    t1=np.cross(n0,[0,0,1]) if abs(n0[2])<.9 else np.array([1.,0,0]);t1/=np.linalg.norm(t1);t2=np.cross(n0,t1)
                    if all(((A0-A0[0])@q).min()<((A-A0[0])@q).max()-.02 and ((A-A0[0])@q).min()<((A0-A0[0])@q).max()-.02 for q in (t1,t2)): lv=max(lv,l0+1)
                lst.append((n,A,lv))
                k=tuple(sorted(tuple(round(c*10) for c in q) for q in Q))
                o=polys.get(k)
                if o is None or lum(f)>lum(o['c']) : polys[k]=dict(c=f,A=A,n=n,lv=max(lv,o['lv'] if o else 0),l=e['l'],op=e['op'],ar=ar)
                else: o['lv']=max(o['lv'],lv)
            if s is not None and e['w']>0:
                S=P+([P[0]] if sb['z'] else [])
                for a,b in zip(S,S[1:]):
                    if math.dist(a,b)<.05: continue
                    k=tuple(sorted([tuple(round(c*10) for c in a),tuple(round(c*10) for c in b)]))
                    if k not in lines or lines[k][2]<e['w']: lines[k]=(a,b,e['w'],s)
print('polys',len(polys),'lines',len(lines))
B=[];BC=[];W=[];WL=[]
BL=[];cur=-1
def quadfan(A,c,to=None):
    for i in range(1,len(A)-1): B.append([A[0],A[i],A[i+1]]);BC.append(c);BL.append(cur)
CM={Hx('d0a672'):Hx('d39a5a'),Hx('b1875a'):Hx('d39a5a')}
for o in polys.values():
    cur=o['l']
    A=o['A']+o['n']*.035*o['lv'];c=CM.get(o['c'],o['c'])
    if o['op']<.5: continue
    # сортуємо обхід за нормаллю
    n=np.zeros(3)
    for i in range(len(A)): n+=np.cross(A[i]-A[0],A[(i+1)%len(A)]-A[0])
    if n@o['n']<0:A=A[::-1]
    if o['c'] in GL and abs(o['n'][2])<.2:
        for i in range(1,len(A)-1):W.append([A[0],A[i],A[i+1]])
        WL+= [o['l']]*(len(A)-2);continue
    quadfan(A,c)
    if .2<o['n'][2]<.99 and o['c'] in RF and o['ar']>1.5:
        U=A-np.array([0,0,.2]);quadfan(U[::-1],Hx('e9e4d8'))
        for i in range(len(A)):
            j=(i+1)%len(A);quadfan(np.array([A[i],U[i],U[j],A[j]]),Hx('565f68') if lum(c)<150 else c)
cur=-1
for a,b,w,c in lines.values():
    a,b=np.array(a,float),np.array(b,float);d=b-a;L=np.linalg.norm(d);d/=L;w=max(.05,min(w*.55 if w>.5 else w*.7,.6))/2
    u=np.cross(d,[0,0,1]) if abs(d[2])<.95 else np.array([1.,0,0]);u/=np.linalg.norm(u);v=np.cross(d,u)
    q=[u*w+v*w,-u*w+v*w,-u*w-v*w,u*w-v*w]
    for i in range(4):
        j=(i+1)%4;quadfan(np.array([a+q[i],a+q[j],b+q[j],b+q[i]]),c)
print('build tris',len(B),'win',len(W))
def pack(V):
    V=np.asarray(V,float).reshape(-1,3);O=np.array([-60,-70,-2.])
    q=np.round((V-O)/np.array([.02,.02,.002]));assert q.min()>=0 and q.max()<65536,(q.min(0),q.max(0));return base64.b64encode(q.astype('<u2').tobytes()).decode()
pc=lambda C:base64.b64encode(b''.join(int(c).to_bytes(3,'big') for c in C)).decode()
G=np.array(T).reshape(-1,2);G3=np.c_[G,np.zeros(len(G))]
r2=lambda x:json.loads(json.dumps(x),parse_float=lambda s:round(float(s),2))
lots=[]
for l in D['lots']:
    i=l['i'];z=0
    c=l['mid']
    if l.get('h') and not l.get('b') and not l.get('t'):
        q=l['h'][0];q=q if isinstance(q[0],list) else q;c=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2]
        zs=[o['A'][:,2].max() for o in polys.values() if o['l']==i];z=max(zs) if zs else 0
    if l['n']=='3' and l['ph']=='a': c=[245,408]
    lots.append(r2(dict(n=l['n'],ph=l['ph'],p=l['p'],c=c,z=float(z),a=D['addr'][i],t=D['txt'][i][0],d=re.sub(r' ?Є ще збіги.*','',D['txt'][i][1]),s=(l.get('g') or (l['t'].split()[0] if l.get('t') else '')),k=l.get('c') or '')))
out=dict(ground=[pack(G3),pc(TC)],build=[pack(B),pc(BC)],win=[pack(W),WL],lots=lots,fence=r2(D['FENCE']),gates=r2(D['GATES']),trees=r2([[*t['p'],t['s'],t['f']] for t in D['trees']]),shrubs=r2(D['shrubs']),lamps=r2(D['lamps']),streets=r2(D['streets']),roads=D['roads'])
s=json.dumps(out,ensure_ascii=False,separators=(',',':'));open(ROOT/'model.json','w').write(s)
print('model.json',len(s),'дерев',len(out['trees']),'ділянок',len(out['lots']))
