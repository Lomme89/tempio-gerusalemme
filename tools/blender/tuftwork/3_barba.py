# Barba piena: solo le carte, agganciate a mento e naso
import bpy, time, json
from mathutils import Vector
from bl_ext.user_default.hair_studio.library import preset_fit as F, style_presets as SP
A=F.Fit.affine; I=F.Fit.__init__
def aff(self,p): return Vector((p[0]*.89, -.155+(p[1]+.1)*.9, 1.598+(p[2]-.159)*1.04))
def ini(self,*a): I(self,*a); self.scale=.92
p=SP.builtin_payload('06_full_beard'); p=json.loads(json.dumps(p)); p['regions']=[]
kinds={}
for c in p['cards']: c['region']=''; c['facial_kind']=c.get('facial_kind') or 'BEARD'; kinds[c['facial_kind']]=kinds.get(c['facial_kind'],0)+1
print(kinds,[k for k in p if isinstance(p[k],list) and p[k]])
v=bpy.context.preferences.view; old=v.use_translate_new_dataname; v.use_translate_new_dataname=False; F.Fit.affine=aff; F.Fit.__init__=ini
prima=set(bpy.context.scene.objects); t=time.time()
try: print(SP.load_hairstyle(bpy.context,p))
except Exception as e: print('ERRORE',repr(e)[:600])
finally: F.Fit.affine=A; F.Fit.__init__=I; v.use_translate_new_dataname=old
n=[x for x in bpy.context.scene.objects if x not in prima and x.type=='MESH']; print(round(time.time()-t,1),'s nuovi',len(n),'triangoli',sum(sum(len(q.vertices)-2 for q in x.data.polygons) for x in n))
