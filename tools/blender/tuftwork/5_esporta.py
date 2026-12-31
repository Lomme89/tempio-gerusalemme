# Strisce ricampionate e foglio capelli.png
import bpy, numpy as np, math, os, time
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
t0=time.time(); sc=bpy.context.scene; o=bpy.data.objects['testa_uomo_a']; ob=bpy.data.objects['pettinati_uomo_a']
D=r'X:\tempio_gerusalemme\asset\capelli'; os.makedirs(D,exist_ok=True)
bv=BVHTree.FromPolygons([v.co[:] for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
F=lambda x,z:(lambda h:h[0].y if h[0] else None)(bv.ray_cast(V((x,-1,z)),V((0,1,0))))
def pettina(cs):
    r=[]
    for q in cs:
        h,n,_,d=bv.find_nearest(q)
        if d>.002 and (q-h).dot(n)>0: fr=max(0,min(1,(-.05-q.y)/.07)); lim=.042-.018*fr; q=h+(q-h)*(lim*(1-math.exp(-d/lim))/d)
        r.append(q)
    return r
# riquadri: capelli 0-1 (512x1024), barba 2-13 (256x256)
BAR=['Moustache Facial Base','Moustache Facial Body','Tidy Beard Base 02','Tidy Beard Base 03','Tidy Beard Base 04','Tidy Beard Body 07','Tidy Beard Body 05','Tidy Beard Body 01','Tidy Beard Body 03','Tidy Beard Curl 01','Tidy Beard Curl 05','Tidy Beard Stray 04']
ALT={'Moustache Facial Curl':'Moustache Facial Body','Moustache Facial Stray':'Tidy Beard Stray 04','Tidy Beard Base 01':'Tidy Beard Base 02','Tidy Beard Body 08':'Tidy Beard Body 07','Tidy Beard Body 04':'Tidy Beard Body 01','Tidy Beard Body 02':'Tidy Beard Body 01','Tidy Beard Body 06':'Tidy Beard Body 05','Tidy Beard Curl 04':'Tidy Beard Curl 01','Tidy Beard Curl 06':'Tidy Beard Curl 05','Tidy Beard Curl 03':'Tidy Beard Curl 05','Tidy Beard Curl 02':'Tidy Beard Curl 01','Tidy Beard Stray 01':'Tidy Beard Stray 04','Tidy Beard Stray 02':'Tidy Beard Stray 04','Tidy Beard Stray 03':'Tidy Beard Stray 04'}
def riq(n): return 0 if 'loose curls' in n else 1 if 'close cov' in n else 2+BAR.index(ALT.get(n,n))
S=[] # (griglia righe x col x 3, riquadro, barba)
info={'radice_v1':0,'radice_v0':0,'irregolari':0}
def righe(n,bar,r): return (3 if 'Base' in n or 'close' in n else 5) if bar else (3 if 'close' in n else 7 if r>=20 else 5)
for x in sc.objects:
    if x.type!='MESH' or x in (o,ob) or 'stubble' in x.name or 'Temple' in x.name or x.name.startswith('leggeri'): continue
    me=x.data; n=me.materials[0].name[3:-7]; bar=bool(x.get('hair_studio_preset_facial_kind')); cs=[x.matrix_world@v.co for v in me.vertices]; uv={}
    for l,k in zip(me.loops,me.uv_layers.active.data): uv[l.vertex_index]=k.uv[:]
    pa=list(range(len(cs)))
    def r_(a):
        while pa[a]!=a: pa[a]=pa[pa[a]]; a=pa[a]
        return a
    for p in me.polygons:
        for a in p.vertices[1:]: pa[r_(a)]=r_(p.vertices[0])
    c=sum(cs,V())/len(cs); versioni=[(cs,False)]
    if bar and c.z>1.574 and abs(c.x)<.036 and c.y<-.12:
        if c.x<=0: continue
        r=[V((-q.x,q.y,q.z)) for q in cs]; k=float(np.median([(F(a.x,a.z) or a.y)-(F(b.x,b.z) or b.y) for a,b in zip(r,cs)])); versioni.append(([V((a.x,a.y+k,a.z)) for a in r],True))
    elif not bar:
        rad=min(cs,key=lambda q:bv.find_nearest(q)[3]); versioni=[(pettina(cs),False)]
        if .012<rad.x<.075 and rad.y<-.085 and rad.z>1.69: versioni.append((pettina([V((-q.x,q.y,q.z)) for q in cs]),True))
    isole={}
    for a in uv: isole.setdefault(r_(a),[]).append(a)
    for I in isole.values():
        R={}
        for a in I: R.setdefault(round(uv[a][1],3),[]).append(a)
        ks=sorted(R,reverse=True); w=len(R[ks[0]])
        if any(len(R[k])!=w for k in ks): info['irregolari']+=1; continue
        G=[sorted(R[k],key=lambda a:uv[a][0]) for k in ks]
        for P,sp in versioni:
            A=np.array([[P[a][:] for a in g] for g in G]); m=min(righe(n,bar,len(G)),len(G)); A=A[np.round(np.linspace(0,len(G)-1,m)).astype(int)]
            d0=bv.find_nearest(V(A[0].mean(0)))[3]; d1=bv.find_nearest(V(A[-1].mean(0)))[3]; info['radice_v1' if d0<=d1 else 'radice_v0']+=1
            S.append((A,riq(n),bar,uv[G[0][0]][0],uv[G[0][-1]][0]))
print(info,'strisce',len(S),'triangoli',sum((a.shape[0]-1)*(a.shape[1]-1)*2 for a,*_ in S))
print('u estremi',{(round(s[3],2),round(s[4],2)) for s in S})
np.savez_compressed(D+r'\uomo_a.npz', forma=np.array([s[0].shape[:2] for s in S]), punti=np.concatenate([s[0].reshape(-1,3) for s in S]).astype(np.float32), riquadro=np.array([s[1] for s in S]), barba=np.array([s[2] for s in S]))
# atlanti: chiarezza da occlusione e profondità dei fili, trasparenza dalla maschera
def leggi(n):
    m=bpy.data.materials['HS '+n+' Preset']; r={}
    for q in m.node_tree.nodes:
        if q.type=='TEX_IMAGE' and q.image:
            k=q.image.name.split('Preset')[-1].strip().split('.')[0] or 'a'; a=np.empty(1024*1024*4,np.float32); q.image.pixels.foreach_get(a); r[k]=a.reshape(1024,1024,4)
    al=r['a'][...,3]; de=r['depth'][...,0]; ao=r['ao'][...,0]; w=al>.5; lo,hi=np.percentile(de[w],[3,97]); L=(.35+.65*np.clip((de-lo)/(hi-lo+1e-6),0,1))*(.4+.6*ao); print(n,'alfa',al.mean().round(3),'prof',lo.round(3),hi.round(3),'ao',ao[w].mean().round(3)); return L,al
def ridotto(L,al,W,H,forza):
    fx,fy=1024//W,1024//H; b=lambda a:a.reshape(H,fy,W,fx).mean((1,3)); A=b(al); return b(L*al)/np.maximum(A,1e-4),np.clip(A*forza,0,1)
def salva(L,A,p):
    im=bpy.data.images.new('tuft',L.shape[1],L.shape[0],alpha=True,is_data=True); im.alpha_mode='CHANNEL_PACKED'; px=np.dstack([L**(1/2.2)]*3+[A]).astype(np.float32); im.pixels.foreach_set(px.ravel()); im.filepath_raw=p; im.file_format='PNG'; im.save(); bpy.data.images.remove(im)
L=np.zeros((1024,1024)); A=np.zeros((1024,1024))
for i,n in enumerate(('Espresso loose curls','Espresso close coverage')): l,a=ridotto(*leggi(n),512,1024,1.); a[:,:3]=a[:,-3:]=0; L[:,i*512:i*512+512]=l; A[:,i*512:i*512+512]=a
salva(L,A,D+r'\capelli.png')
L=np.zeros((768,1024)); A=np.zeros((768,1024))
for i,n in enumerate(BAR): l,a=ridotto(*leggi(n),256,256,1.45); a[:3]=a[-3:]=0; a[:,:3]=a[:,-3:]=0; y=i//4*256; x=i%4*256; L[y:y+256,x:x+256]=l; A[y:y+256,x:x+256]=a
salva(L,A,D+r'\barba.png'); print(round(time.time()-t0,1),'s')
