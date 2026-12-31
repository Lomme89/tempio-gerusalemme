# Pettina, specchia i baffi, unisce in una maglia (anteprima)
import bpy, bmesh, numpy as np, math
from mathutils import Vector as V
from mathutils.bvhtree import BVHTree
sc=bpy.context.scene; o=bpy.data.objects['testa_uomo_a']; ob=bpy.data.objects['pettinati_uomo_a']
bv=BVHTree.FromPolygons([v.co[:] for v in o.data.vertices],[tuple(p.vertices) for p in o.data.polygons])
F=lambda x,z:(lambda h:h[0].y if h[0] else None)(bv.ray_cast(V((x,-1,z)),V((0,1,0))))
mats=list(ob.data.materials); bm=bmesh.new(); uvl=bm.loops.layers.uv.new('Hair UV'); nt=0
def metti(cs,me,mi,flip=False):
    vs=[bm.verts.new(c) for c in cs]; u=me.uv_layers.active
    for p in me.polygons:
        ids=list(p.vertices); li=list(p.loop_indices)
        if flip: ids.reverse(); li.reverse()
        f=bm.faces.new([vs[i] for i in ids]); f.material_index=mi; f.smooth=True
        for l,k in zip(f.loops,li): l[uvl].uv=u.data[k].uv
def pettina(cs):
    r=[]
    for q in cs:
        h,n,_,d=bv.find_nearest(q)
        if d>.002 and (q-h).dot(n)>0:
            fr=max(0,min(1,(-.05-q.y)/.07)); lim=.042-.018*fr; q=h+(q-h)*(lim*(1-math.exp(-d/lim))/d)
        r.append(q)
    return r
for x in [x for x in sc.objects if x.type=='MESH' and x not in (o,ob)]:
    me=x.data; mi=mats.index(me.materials[0]); cs=[x.matrix_world@v.co for v in me.vertices]; c=sum(cs,V())/len(cs)
    if x.get('hair_studio_preset_facial_kind'):
        if c.z>1.574 and abs(c.x)<.036 and c.y<-.12:
            if c.x<=0: continue
            r=[V((-q.x,q.y,q.z)) for q in cs]; k=float(np.median([(F(a.x,a.z) or a.y)-(F(b.x,b.z) or b.y) for a,b in zip(r,cs)])); metti([V((a.x,a.y+k,a.z)) for a in r],me,mi,True)
        metti(cs,me,mi); continue
    metti(pettina(cs),me,mi)
    if 'stubble' in x.name: continue
    rad=min(cs,key=lambda q:bv.find_nearest(q)[3])
    if .012<rad.x<.075 and rad.y<-.085 and rad.z>1.69:
        nt+=1; metti(pettina([V((-q.x,q.y,q.z)) for q in cs]),me,mi,True)
me=ob.data; bm.to_mesh(me); bm.free(); me.update(); print('specchiate',nt,'triangoli',sum(len(p.vertices)-2 for p in me.polygons))
f=r'X:\tempio_gerusalemme\asset\prove\tuftwork_uomo_a.blend'; print(bpy.ops.wm.save_as_mainfile(filepath=f,copy=True,compress=True))
