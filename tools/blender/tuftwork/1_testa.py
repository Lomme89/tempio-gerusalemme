# Testa calva di prova da un glb gia' importato
import bpy, bmesh, numpy as np
from mathutils import Vector as V
from mathutils.kdtree import KDTree
w=bpy.context.window
sc=bpy.data.scenes.new('Prova Tuftwork'); src=bpy.data.scenes['Capelli prima e dopo']; sc.world=src.world
s2=bpy.data.objects['sole_capelli']; sc.collection.objects.link(s2); w.scene=sc
o0=bpy.data.objects['uomo_a_dopo_pelle']; p0=bpy.data.objects['uomo_a_dopo_pelo']
me=bpy.data.meshes.new_from_object(o0.evaluated_get(bpy.context.evaluated_depsgraph_get())) if False else o0.data.copy()
o=bpy.data.objects.new('testa_uomo_a',me); o.matrix_world=o0.matrix_world.copy(); o.location.x=0; sc.collection.objects.link(o)
bpy.context.view_layer.update()
print('chiavi', me.shape_keys and [k.name for k in me.shape_keys.key_blocks], 'rot', o.rotation_euler[:], o.scale[:])
if me.shape_keys: o.shape_key_clear()
P=np.array([o.matrix_world@v.co for v in me.vertices]); H=np.array([p0.data.vertices[i].co for i in range(len(p0.data.vertices))])
print('pelle',len(P),P.min(0),P.max(0)); print('pelo',len(H),H.min(0),H.max(0))
hz=P[:,2].max(); m=P[:,2]>hz-.27
print('testa', P[m].min(0),P[m].max(0))
bm=bmesh.new(); bm.from_mesh(me); 
bmesh.ops.delete(bm,geom=[v for v in bm.verts if (o.matrix_world@v.co).z<hz-.36],context='VERTS'); n=len(bm.verts); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); print('vertici',n,len(bm.verts)); bm.to_mesh(me); bm.free()
for a in w.screen.areas:
    if a.type=='VIEW_3D':
        r=a.spaces.active.region_3d; r.view_location=V((0,P[m][:,1].mean(),hz-.13)); r.view_rotation=V((.5,-1,.12)).to_track_quat('Z','Y'); r.view_distance=.75
