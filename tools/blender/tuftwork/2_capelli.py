# Attaccatura (ScalpCoverage) e preset ricci corti
import bpy, numpy as np, time, math
sc=bpy.context.scene; o=bpy.data.objects['testa_uomo_a']; me=o.data
P=np.array([v.co for v in me.vertices]); hz=P[:,2].max()
cr=P[P[:,2]>hz-.09]; C=(cr.min(0)+cr.max(0))/2; m=(P[:,2]>hz-.17)&(P[:,2]<hz-.10); q=P[m]; d=np.hypot(q[:,0]-C[0],q[:,1]-C[1]); fr=q[:,1]<C[1]; nose=q[fr][np.argmax(d[fr])]
yaw=math.atan2(nose[0]-C[0],-(nose[1]-C[1])); print('centro',C,'naso',nose,'giro',math.degrees(yaw))
az=np.abs((np.arctan2(P[:,0]-C[0],-(P[:,1]-C[1]))-yaw+math.pi)%(2*math.pi)-math.pi)*180/math.pi
sotto=np.interp(az,[0,25,42,55,70,80,95,110,130,180],[.052,.052,.060,.085,.105,.118,.092,.120,.150,.160])
on=(P[:,2]>hz-sotto)
g=o.vertex_groups['ScalpCoverage']; g.remove(range(len(P))); g.add([int(i) for i in np.flatnonzero(on)],1.,'REPLACE'); print('vertici cute',on.sum())
for x in bpy.context.selected_objects: x.select_set(False)
o.select_set(True); bpy.context.view_layer.objects.active=o
v=bpy.context.preferences.view; old=v.use_translate_new_dataname; v.use_translate_new_dataname=False
try:
    for n in ('22_short_curly','06_full_beard','19_natural_moustache'):
        t=time.time()
        try: print(n,bpy.ops.hair_studio.style_preset(action='BUILTIN',builtin=n),round(time.time()-t,1),'s')
        except Exception as e: print(n,'ERRORE',str(e)[:400])
finally: v.use_translate_new_dataname=old
ms=[x for x in sc.objects if x.type=='MESH']; print(len(ms),'triangoli',sum(sum(len(p.vertices)-2 for p in x.data.polygons) for x in ms if x!=o)); print([(x.name,len(x.data.polygons),[m.name for m in x.data.materials]) for x in ms][:14])
