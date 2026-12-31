# Foglio barba.png: 2-3 texture per riquadro, fili ingrossati
import bpy, numpy as np
D=r'X:\tempio_gerusalemme\asset\capelli'
def leggi(n):
    m=bpy.data.materials['HS '+n+' Preset']; r={}
    for q in m.node_tree.nodes:
        if q.type=='TEX_IMAGE' and q.image:
            k=q.image.name.split('Preset')[-1].strip().split('.')[0] or 'a'
            if k in ('a','depth'): a=np.empty(1024*1024*4,np.float32); q.image.pixels.foreach_get(a); r[k]=a.reshape(1024,1024,4)
    return r['depth'][...,0],r['a'][...,3]
B='Tidy Beard '; M='Moustache Facial '
C=[[M+'Base',B+'Base 02'],[M+'Body',B+'Body 03',M+'Base'],[B+'Base 02',B+'Base 03',B+'Body 08'],[B+'Base 03',B+'Base 04',B+'Body 01'],[B+'Base 04',B+'Base 01',B+'Body 05'],[B+'Body 07',B+'Base 01',B+'Body 03'],[B+'Body 05',B+'Body 08',B+'Base 02'],[B+'Body 01',B+'Body 06',B+'Curl 01'],[B+'Body 03',B+'Body 02',B+'Curl 05'],[B+'Curl 01',B+'Body 04'],[B+'Curl 05',B+'Curl 03'],[B+'Stray 04',B+'Stray 02',B+'Stray 03']]
L=np.zeros((768,1024)); A=np.zeros((768,1024))
for i,ns in enumerate(C):
    de=np.zeros((1024,1024)); al=np.zeros((1024,1024))
    for j,n in enumerate(ns):
        d,a=leggi(n)
        if j%2: d,a=d[:,::-1],a[:,::-1]
        a=np.maximum.reduce([a,np.roll(a,2,1),np.roll(a,-2,1)]); d=np.maximum.reduce([d*1.,np.roll(d,2,1)*.9,np.roll(d,-2,1)*.9])*(1-.12*j)
        w=a*(d>=de*(al>.3)); de=np.where(w>.3,d,de); al=np.maximum(al,a)
    m=al>.5; lo,hi=np.percentile(de[m],[3,97]); l=.3+.7*np.clip((de-lo)/(hi-lo),0,1); b=lambda q:q.reshape(256,4,256,4).mean((1,3)); a=b(al); l=b(l*al)/np.maximum(a,1e-4); a=np.clip(a*1.5,0,1); a[:3]=a[-3:]=0; a[:,:3]=a[:,-3:]=0; y=i//4*256; x=i%4*256; L[y:y+256,x:x+256]=l; A[y:y+256,x:x+256]=a; print(i,round(float(a.mean()),3),end='; ')
im=bpy.data.images.new('tuft',1024,768,alpha=True,is_data=True); im.alpha_mode='CHANNEL_PACKED'; im.pixels.foreach_set(np.dstack([L**(1/2.2)]*3+[A]).astype(np.float32).ravel()); im.filepath_raw=D+r'\barba.png'; im.file_format='PNG'; im.save(); bpy.data.images.remove(im)
