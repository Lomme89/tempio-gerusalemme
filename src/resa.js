// Resa: scena in HDR -> occlusione e rimbalzo nello spazio schermo -> prospettiva aerea -> accumulo a camera ferma -> fumo
import * as THREE from 'three';
const NOISE_CELLS = 32; // come in Sky.js di three
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
const vert = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const comune = `varying vec2 u; uniform sampler2D prof,col; uniform mat4 inv; uniform vec2 px; uniform float seme;
  vec3 P(vec2 c){ vec4 q=inv*vec4(vec3(c,texture2D(prof,c).r)*2.-1.,1.); return q.xyz/q.w; }`;
import { GLSL_LUCERNE, NOTTE } from './notte.js';
import { GLSL_RAGGI } from './raggi.js';
import { conNitore } from './luce.js';
import { GLSL_RIMBALZO } from './rimbalzo.js';
/** storia: fotogramma prima; spM: dallo spazio dell'occhio di adesso all'immagine di allora; spK: acceso; spS: seme, lucidità in movimento. */
export const SPECCHI = { storia: { value: null }, spM: { value: new THREE.Matrix4() }, spK: { value: 0 }, spS: { value: new THREE.Vector2() } };
const COLORI = `float Y(vec3 c){ return dot(c,vec3(.2126,.7152,.0722)); } vec3 T(vec3 c){ c=clamp(c,0.,1e4); return c/(1.+Y(c)); } vec3 iT(vec3 c){ return c/max(1.-Y(c),1e-4); }
      vec3 yc(vec3 c){ return vec3(.25*c.r+.5*c.g+.25*c.b,.5*c.r-.5*c.b,-.25*c.r+.5*c.g-.25*c.b); } vec3 cy(vec3 c){ return vec3(c.x+c.y-c.z,c.x+c.z,c.x-c.y-c.z); }`;
const STORIA = `vec3 storia(vec2 q){ vec2 s=q/px,c=floor(s-.5)+.5,f=s-c,a=f*(-.5+f*(1.-.5*f)),b=1.+f*f*(-2.5+1.5*f),d=f*(.5+f*(2.-1.5*f)),e=f*f*(-.5+.5*f),g=b+d; vec2 p0=(c-1.)*px,p3=(c+2.)*px,p1=(c+d/g)*px;
        vec4 r=vec4(texture2D(vecchio,vec2(p1.x,p0.y)).rgb,1.)*g.x*a.y+vec4(texture2D(vecchio,vec2(p0.x,p1.y)).rgb,1.)*a.x*g.y+vec4(texture2D(vecchio,p1).rgb,1.)*g.x*g.y+vec4(texture2D(vecchio,vec2(p3.x,p1.y)).rgb,1.)*e.x*g.y+vec4(texture2D(vecchio,vec2(p1.x,p3.y)).rgb,1.)*g.x*e.y; return max(r.rgb/r.a,0.); }`; // Catmull-Rom in cinque letture
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
export const FERMI = 72; // fotogrammi accumulati a camera ferma

export class Resa extends Pass {
  constructor(scena, camera, fumo, leggero) {
    super(); Object.assign(this, { scena, camera, fumo, leggero, n: 0, specchi: !leggero });
    const H = { type: THREE.HalfFloatType, depthBuffer: false };
    // Un gruppo di immagini per ogni risoluzione interna in uso (ritmo.js): si passa dall'una all'altra senza crearle ogni volta
    // rm: occlusione a mezza risoluzione, in movimento; rg: geometria a mezza risoluzione; rv: fasci di luce a mezza risoluzione
    this.nuove = () => ({ rs: new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: leggero ? 2 : 4, depthTexture: new THREE.DepthTexture(1, 1, THREE.FloatType) }), ra: new THREE.WebGLRenderTarget(1, 1, H), rm: new THREE.WebGLRenderTarget(1, 1, H), rc: new THREE.WebGLRenderTarget(1, 1, H), rv: new THREE.WebGLRenderTarget(1, 1, H), rg: new THREE.WebGLRenderTarget(1, 1, { type: THREE.FloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }) });
    this.h = [0, 1].map(() => new THREE.WebGLRenderTarget(1, 1, { ...H, type: THREE.FloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter })); // la storia è sempre a piena risoluzione
    this.livelli = { 1: this.nuove() }; Object.assign(this, this.livelli[1]); this.scala = 1; this.pxFuori = { value: new THREE.Vector2() }; this.w0 = this.h0 = 1;
    const un = { prof: { value: this.rs.depthTexture }, col: { value: this.rs.texture }, inv: { value: new THREE.Matrix4() }, px: { value: new THREE.Vector2() }, seme: { value: 0 } };
    const mat = (uniforms, fragmentShader, extra = {}) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { ...un, ...uniforms }, vertexShader: vert, fragmentShader: comune + fragmentShader, ...extra });
    // Geometria a mezza risoluzione per i campioni: normale (xyz) e profondità lineare (w); un campione = una sola lettura
    const NORMALE = `vec3 normale(vec2 c,vec3 p){ vec3 a=P(c+vec2(px.x,0.))-p,b=p-P(c-vec2(px.x,0.)),d=P(c+vec2(0.,px.y))-p,e=p-P(c-vec2(0.,px.y)); return normalize(cross(abs(a.z)<abs(b.z)?a:b, abs(d.z)<abs(e.z)?d:e)); }`;
    this.geo = mat({}, `${NORMALE} void main(){ vec2 c=(floor(gl_FragCoord.xy)*2.+.5)*px; if(texture2D(prof,c).r>=1.){ gl_FragColor=vec4(0.,0.,1.,-1e6); return; } vec3 p=P(c); gl_FragColor=vec4(normale(c,p),p.z); }`);
    // Occlusione e rimbalzo con maschera di visibilità a 32 settori (Therrien 2023, arXiv 2301.11376): ogni campione copre solo
    // l'arco fra il suo davanti e il suo dietro (spessore finito), e chi sta dietro a un arco già coperto non manda luce.
    this.ao = mat({ scala: { value: 1 }, fette: { value: 2 }, passi: { value: 4 }, geom: { value: this.rg.texture } }, `uniform float scala,fette,passi; uniform highp sampler2D geom; ${NORMALE}
      float conta(uint v){ v=v-((v>>1u)&0x55555555u); v=(v&0x33333333u)+((v>>2u)&0x33333333u); return float((((v+(v>>4u))&0x0F0F0F0Fu)*0x01010101u)>>24u); }
      void main(){ vec2 c0=(floor(u/px)+.5)*px; if(texture2D(prof,c0).r>=1.){ gl_FragColor=vec4(0.,0.,0.,1.); return; } vec3 p=P(c0),n=normale(c0,p),V=-normalize(p); float z=-p.z;
        // R: rimbalzo, ampio; r: occlusione, più stretta; t: spessore supposto degli oggetti
        float R=clamp(z*.12,2.,9.),r=clamp(z*.05,1.2,4.),s=clamp(R*scala/z,8.*px.y,.42),t=clamp(z*.03,.35,2.);
        float k0=fract(52.9829189*fract(dot(gl_FragCoord.xy+seme*5.588238,vec2(.06711056,.00583715)))),k1=fract(k0*7.31+seme*.618034+gl_FragCoord.x*.5+gl_FragCoord.y*.25);
        ivec2 lim=textureSize(geom,0)-1; p+=n*z*.0015; float vis=0.; vec3 g=vec3(0.);
        for(float j=0.;j<fette;j++){ float fi=(j+k0)*3.14159265/fette; vec2 w=vec2(cos(fi),sin(fi)); vec3 ax=normalize(cross(vec3(w,0.),V)),np=n-ax*dot(n,ax); float ln=length(np); if(ln<1e-3){ vis+=1.; continue; } np/=ln;
          vec3 T=cross(np,ax); if(dot(T,vec3(w,0.))<0.) T=-T; uint mO=0u,mL=0u;
          for(float lato=-1.;lato<2.;lato+=2.) for(float i=0.;i<passi;i++){ float f=(i+k1)/passi; f=f*f*sqrt(f); vec2 q=c0+lato*w*vec2(px.x/px.y,1.)*(s*f+1.5*px.y); if(q.x<0.||q.y<0.||q.x>1.||q.y>1.) break;
            ivec2 c=min(ivec2(q/px)/2,lim); vec4 G=texelFetch(geom,c,0); if(G.w<-1e5) continue; vec2 e=(vec2(c*2)+.5)*px*2.-1.;
            vec3 a=vec3((e*vec2(inv[0][0],inv[1][1])+inv[3].xy)*-G.w,G.w),v=a-p,d=v+normalize(a)*t; float l=length(v)+1e-4; if(l>R) continue;
            // Settori uguali nel seno dell'angolo: il peso del coseno è già compreso. Sotto l'orizzonte vale l'estremo
            vec2 A=vec2(dot(v,T),dot(v,np)),B=vec2(dot(d,T),dot(d,np)); float x=A.y>0.?A.x/length(A):lato,y=B.y>0.?B.x/length(B):lato;
            uint i0=uint(clamp(min(x,y)*16.+16.+k1,0.,32.)),i1=uint(clamp(max(x,y)*16.+16.+k1,0.,32.)); if(i1<=i0) continue;
            uint m=(i1-i0>31u?0xFFFFFFFFu:((1u<<(i1-i0))-1u))<<i0,nuovi=m&~mL; mL|=m; if(l<r*(.45+.55*k0)) mO|=m;
            if(nuovi!=0u) g+=min(texture2D(col,(vec2(c*2)+.5)*px).rgb,vec3(6.))*conta(nuovi)/32.*smoothstep(0.,.15,-dot(G.xyz,v)/l)*(1.-smoothstep(R*.6,R,l)); }
          vis+=1.-conta(mO)/32.; }
        gl_FragColor=vec4(g/fette,vis/fette); }`);
    this.luci = { value: 0 }; this.mix = mat({ notte: this.luci, soglia: NOTTE.soglia, lucerne: { value: null }, fuocoP: { value: new THREE.Vector3() }, fuocoI: { value: 420 }, Enotte: { value: .04 }, quantoRaggi: { value: 0 }, fasci: { value: null }, ao: { value: this.ra.texture }, mondo: { value: new THREE.Matrix4() }, sole: { value: new THREE.Vector3() }, cieloAria: { value: null }, foschia: { value: 1 }, valle: { value: 0 }, pxAo: { value: new THREE.Vector2() }, pxAo2: { value: new THREE.Vector2() }, usaAo: { value: leggero ? .6 : 1 }, occhioY: { value: 0 }, pro: { value: new THREE.Matrix4() }, contatto: { value: 1 }, nubi: { value: 1 }, noiseMap: { value: null }, cloudCoverage: { value: 0 }, cloudScale: { value: 0 }, cloudElevation: { value: .5 } },
      `uniform sampler2D ao; uniform vec2 pxAo,pxAo2; uniform mat4 mondo; uniform vec3 sole; uniform samplerCube cieloAria; uniform float foschia,valle,usaAo,occhioY,contatto,nubi,cloudCoverage,cloudScale,cloudElevation; uniform mat4 pro; uniform sampler2D noiseMap; uniform float Enotte; uniform float quantoRaggi; uniform sampler2D fasci; ${NORMALE} ${GLSL_LUCERNE}
      #ifdef RIMBALZO
${GLSL_RIMBALZO}
      #endif
      // Aria: densità che cala con la quota, sommata esattamente lungo lo sguardo (h: metri in cui si riduce a un terzo)
      float strato(float y,float sale,float d,float h){ float k=sale*d/h; return exp(-clamp((y+60.)/h,-1.5,30.))*d*(abs(k)<1e-3?1.-k*.5:(1.-exp(-clamp(k,-30.,30.)))/k); }
      // Gli stessi cumuli disegnati nel cielo, proiettati a terra lungo il sole; quota e posizione scelte (dalle 8 alle 17) perché passino sulle colline e non sul tempio né sulla città
      float H1(vec2 i){ vec3 p=fract(vec3(i.xyx)*.1031); p+=dot(p,p.yzx+33.33); return fract((p.x+p.y)*p.z); }
      float V1(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(H1(i),H1(i+vec2(1.,0.)),f.x),mix(H1(i+vec2(0.,1.)),H1(i+1.),f.x),f.y)*2.-1.; }
      vec2 ott(vec2 p){ return vec2(p.x*.8+p.y*.6,p.y*.8-p.x*.6)*2.08; }
      float ombraNubi(vec3 w){ const float Q=350.; w.xz-=vec2(-1650.,-500.); vec3 d=normalize(vec3(w.x,0.,w.z)+sole*((Q-w.y)/max(sole.y,.12))+vec3(0.,w.y,0.)); vec2 b=d.xz*(2./(sqrt(d.y*d.y+.015)+d.y)/mix(1.,.1,cloudElevation))*cloudScale,p=b*600.;
        #define NB(q,l) textureLod(noiseMap,(q)/${NOISE_CELLS}.,l).r
        float m=.55*NB(p,0.); p=ott(p); m=(m+.275*NB(p,0.))*.72+.5; p=ott(p); m+=.12*NB(p,1.)*.8; p=ott(p); m+=.06*NB(p,1.)*.8;
        float e=cloudCoverage*(1.-cloudCoverage),t=1.-clamp(cloudCoverage+V1(b*150.+vec2(2.1,1.3))*e*.65,0.,1.); return smoothstep(t-.03,t+.16,m); }
      // Ombre sottili che la mappa d'ombra non vede: erba, ciottoli, pieghe. Pochi passi nella profondità verso il sole
      float ombraContatto(vec3 p){ vec3 s=transpose(mat3(mondo))*sole; float lu=clamp(-p.z*.045,.10,1.1),sp=clamp(lu*.4,.04,.35),mi=.004-p.z*.0018,k=fract(52.9829189*fract(dot(gl_FragCoord.xy+seme*5.588238,vec2(.06711056,.00583715)))),o=0.;
        for(float i=0.;i<${leggero ? 8 : 14}.;i++){ float f=(i+k)/${leggero ? 8 : 14}.; f*=mix(f,1.,.4); vec3 q=p+s*lu*f; if(q.z>-.05) break; vec4 c=pro*vec4(q,1.); vec2 v=c.xy/c.w*.5+.5; if(v.x<0.||v.y<0.||v.x>1.||v.y>1.) break; float g=P(v).z-q.z; if(g>mi&&g<sp){ o=1.-f*f; break; } } return o; }
      void main(){ vec4 c=texture2D(col,u); vec3 p=P(u); float d=texture2D(prof,u).r;
        vec4 s=vec4(0.); float w=0.; for(int i=-2;i<2;i++)for(int j=-2;j<2;j++){ vec2 q=u+(vec2(i,j)+.5)*pxAo; float k=exp(-abs(P(q).z-p.z)/(.12-p.z*.004)); s+=texture2D(ao,q)*k; w+=k; } s=w>0.?s/w:vec4(0.,0.,0.,1.);
        // Scintille: un triangolo più piccolo di un pixel può estrapolare un colore enorme; se i vicini non lo confermano si riporta a loro
        if(d<1.){ const vec3 kL=vec3(.2126,.7152,.0722); float lc=dot(c.rgb,kL); if(!(lc<3.)){ float mv=3.; for(int i=0;i<4;i++){ vec2 o=(i<2?vec2(float(i)*2.-1.,0.):vec2(0.,float(i)*2.-5.))*px*2.; mv=max(mv,min(dot(texture2D(col,u+o).rgb,kL),60.)); } c.rgb=lc<1e6?c.rgb*min(1.,mv/lc):vec3(0.); } }
        #ifdef RIMBALZO
        if(d<1.&&rbK.w>0.){ vec3 f=rimbalzo((mondo*vec4(p,1.)).xyz,normalize(mat3(mondo)*normale(u,p))),a=c.rgb*c.a*f,t=c.rgb*(1.-c.a)+a; c=vec4(t,clamp(dot(a,vec3(.2126,.7152,.0722))/max(dot(t,vec3(.2126,.7152,.0722)),1e-5),0.,1.)); }
        #endif
        vec3 x=c.rgb; if(d<1.){ float l=dot(x,vec3(.2126,.7152,.0722)); float dp=length(p),tv=min((dp-6500.)/2400.,.985),vera=dp>6500.?15000.*tv/(1.-tv):dp; // le lontananze sono disegnate accostate, vedi lontananze.js
          vec3 tinta=clamp(x/max(max(x.r,max(x.g,x.b)),1e-3),.05,1.);
          float sl=1.-c.a; // parte di luce che viene dal sole: l'occlusione riguarda quasi solo il resto
          float via=0.; if(sl>.02){ if(contatto>0.&&-p.z<140.) via=ombraContatto(p)*.85*contatto*smoothstep(140.,90.,-p.z); if(nubi>0.) via=max(via,ombraNubi((mondo*vec4(p*vera/dp,1.)).xyz)*.78*nubi); }
          x*=(1.-sl*via)*mix(1.,s.a,usaAo*(1.-.72*sl)); x+=s.rgb*tinta*.42*usaAo*(1.-.6*smoothstep(.2,1.,l));
          // Lucerne e fuoco dell'altare: quanto rimanda la superficie si ricava dalla sua luce ambiente
          if(notte>0.&&-p.z<900.) x+=min(c.rgb*c.a/Enotte,vec3(.6))*mix(1.,s.a,.7)*luciNotte((mondo*vec4(p,1.)).xyz,normalize(mat3(mondo)*normale(u,p)));
          vec3 dir=normalize(mat3(mondo)*p); float dist=length(p); if(dist>6500.) dist=vera; if(dist>3000.) dist=3000.+2400.*log(1.+(dist-3000.)/2400.); // oltre i 3 km l'aria pesa meno: i monti di Moab restano una sagoma
          // Visibilità di circa 12 km, da giornata con un po' di polvere; il blu si perde prima, quindi i piani medi virano all'azzurro
          float piena=dist/(dist+500.); // i primi passi restano limpidi: il mondo è piccolo e l'aria va capita, non subita
          vec3 T=exp(-foschia*piena*(vec3(3.1,3.6,4.4)*1e-4*strato(occhioY,dir.y,dist,520.)+valle*3.5e-4*strato(occhioY+40.,dir.y,dist,45.)));
          // La luce diffusa è quella del cielo dietro, all'orizzonte: il lontano vi si fonde e non è mai più chiaro di esso
          vec3 v=textureCube(cieloAria,normalize(vec3(dir.x,max(dir.y,.008),dir.z))).rgb; v*=min(1.,3./max(v.r,max(v.g,v.b))); float lv=dot(v,vec3(.2126,.7152,.0722)); v=mix(v,lv*vec3(1.06,1.,.90),.45*(1.-smoothstep(1500.,6000.,dist)));
          x=x*T+v*(1.-T); }
        if(quantoRaggi>0.){ vec4 f=vec4(0.); float wf=0.; vec2 m=floor(gl_FragCoord.xy*.5-.5),t=gl_FragCoord.xy*.5-.5-m; for(int i=0;i<2;i++)for(int j=0;j<2;j++){ vec2 o=vec2(i,j),q=(m+o+.5)*pxAo2; float k=((i==0?1.-t.x:t.x)*(j==0?1.-t.y:t.y)+.02)*exp(-abs(P(q).z-p.z)/(.15-p.z*.03)); f+=texture2D(fasci,q)*k; wf+=k; } f=wf>1e-5?f/wf:texture2D(fasci,u); x=x*f.a+f.rgb; }
        gl_FragColor=vec4(max(x,0.),-p.z); }`);
    const um = this.mix.uniforms; this.fasci = mat({ mondo: um.mondo, sole: um.sole, quantoRaggi: um.quantoRaggi, rb0: { value: new THREE.Vector3() }, rb1: { value: new THREE.Vector3() }, incenso: { value: new THREE.Vector4() }, luceR: { value: new THREE.Color() }, mappaR: { value: null }, matR: { value: new THREE.Matrix4() } },
      `uniform mat4 mondo; uniform vec3 sole; ${GLSL_RAGGI}
      void main(){ vec2 c=(floor(gl_FragCoord.xy)*2.+.5)*px; vec3 p=P(c); gl_FragColor=raggi(mondo[3].xyz,(mondo*vec4(texture2D(prof,c).r<1.?p:p*.1,1.)).xyz,fract(52.9829189*fract(dot(gl_FragCoord.xy+seme*5.588238,vec2(.06711056,.00583715))))); }`);
    this.acc = mat({ vecchio: { value: null }, nuovo: { value: this.rc.texture }, peso: { value: 1 } }, `uniform sampler2D vecchio,nuovo; uniform float peso; void main(){ vec4 n=texture2D(nuovo,u); if(!(n.r<1e4&&n.g<1e4&&n.b<1e4)) n=vec4(0.,0.,0.,1.); gl_FragColor=peso>=1.?n:mix(texture2D(vecchio,u),n,peso); }`);
    // In movimento: il fotogramma prima, riportato al posto giusto dalla profondità (la scena è ferma, si muove solo l'occhio)
    this.moto = mat({ vecchio: { value: null }, nuovo: { value: this.rc.texture }, ora: { value: new THREE.Matrix4() }, allora: { value: new THREE.Matrix4() } }, `uniform sampler2D vecchio,nuovo; uniform mat4 ora,allora;
      ${COLORI} ${STORIA}
      void main(){ vec4 n=texture2D(nuovo,u); if(!(n.r<1e4&&n.g<1e4&&n.b<1e4)) n=vec4(0.,0.,0.,1.);
        float d=1.,mx=0.; vec2 v=u; vec3 m=vec3(0.),q=vec3(0.),x=yc(T(n.rgb)); for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ vec2 o=u+vec2(i,j)*px; float e=texture2D(prof,o).r; if(e<d){ d=e; v=o; } vec3 cn=texture2D(nuovo,o).rgb; mx=max(mx,Y(min(cn,vec3(1e4)))); vec3 c=yc(T(cn)); m+=c; q+=c*c; }
        vec3 p=P(v); vec4 a=ora*vec4(p,1.),b=allora*vec4(p,1.); vec2 w=u+(b.xy/b.w-a.xy/a.w)*.5; if(b.w<=0.||w.x<0.||w.y<0.||w.x>1.||w.y>1.){ gl_FragColor=n; return; }
        m/=9.; vec3 s=sqrt(max(q/9.-m*m,0.))*1.25+1e-4,h=yc(T(storia(w))),r=(h-m)/s; float k=max(abs(r.x),max(abs(r.y),abs(r.z))); if(k>1.) h=m+(h-m)/k;
        float dietro=texture2D(vecchio,w).a,peso=mix(.1,.35,smoothstep(.04,.15,abs(dietro-b.w)/max(b.w,.1))); vec3 f=max(iT(cy(mix(h,x,peso))),0.); f*=min(1.,mx/max(Y(f),1e-4)); gl_FragColor=vec4(f,n.a); } // mai più luminoso dei vicini: vicino al bianco l'inversa di T esplode`);
    // Ricostruzione: la scena è disegnata con meno punti, spostati ogni volta di una frazione; qui ogni punto pieno raccoglie i vicini, pesati per
    // distanza, e si fida di loro tanto più quanto gli cadono vicino. Il resto lo dà la storia, tenuta entro i colori visti adesso.
    // Principio di TAAU e SGSR 2 (github.com/SnapdragonGameStudios/snapdragon-gsr), scritto per questa scena ferma
    this.sale = mat({ vecchio: { value: null }, nuovo: { value: null }, ora: { value: new THREE.Matrix4() }, allora: { value: new THREE.Matrix4() }, scarto: { value: new THREE.Vector2() }, fattore: { value: 1 }, fidati: { value: 1 }, pxF: this.pxFuori }, `uniform sampler2D vecchio,nuovo; uniform mat4 ora,allora; uniform vec2 scarto,pxF; uniform float fattore,fidati; ${COLORI}
      ${STORIA.replaceAll('px', 'pxF')}
      void main(){ vec2 t=(u-scarto)/px-.5,c=floor(t+.5); ivec2 lim=textureSize(nuovo,0)-1; float d=1.,mx=0.,W=0.,Wl=0.,al=0.,da=9.; ivec2 v=ivec2(c); vec3 m=vec3(0.),q=vec3(0.),x=vec3(0.),xl=vec3(0.),mi=vec3(1e5),ma=vec3(-1e5);
        for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){ ivec2 o=clamp(ivec2(c)+ivec2(i,j),ivec2(0),lim); vec4 n=texelFetch(nuovo,o,0); if(!(n.r<1e4&&n.g<1e4&&n.b<1e4)) n=vec4(0.,0.,0.,1.); float e=texelFetch(prof,o,0).r; if(e<d){ d=e; v=o; }
          vec2 r=c+vec2(i,j)-t; float l=dot(r,r),k=exp(-(fidati>.5?2.3/(fattore*fattore):2.3)*l); if(l<da){ da=l; al=n.a; } vec3 y=yc(T(n.rgb)); x+=y*k; W+=k; float kl=exp(-2.3*l); xl+=y*kl; Wl+=kl; m+=y; q+=y*y; mi=min(mi,y); ma=max(ma,y); mx=max(mx,Y(n.rgb)); }
        xl/=Wl; x=clamp(x/max(W,1e-6),mi,ma); vec3 p=P((vec2(v)+.5)*px); vec4 a=ora*vec4(p,1.),b=allora*vec4(p,1.); vec2 w=u+(b.xy/b.w-a.xy/a.w)*.5; vec3 f;
        if(fidati<.5||b.w<=0.||w.x<0.||w.y<0.||w.x>1.||w.y>1.) f=max(iT(cy(xl)),0.);
        else { m/=9.; vec3 s=sqrt(max(q/9.-m*m,0.))*2.5+1e-4,h=yc(T(storia(w))),r=(h-m)/s; float k=max(abs(r.x),max(abs(r.y),abs(r.z))); if(k>1.) h=m+(h-m)/k;
          float vicino=exp(-3.5*da/(fattore*fattore)),dietro=texture2D(vecchio,w).a,nuovoQui=smoothstep(.04,.15,(b.w-dietro)/max(b.w,.1)); f=max(iT(cy(mix(mix(h,x,mix(.012,.3,vicino)),xl,nuovoQui*.6))),0.); }
        f*=min(1.,mx/max(Y(f),1e-4)); gl_FragColor=vec4(f,al); }`);
    this.VP = new THREE.Matrix4(); this.passi = 0; this.campioni = leggero ? { mosso: [1, 4], fermo: [1, 4] } : { mosso: [2, 4], fermo: [2, 4] }; // [fette, passi per lato]: uguali, se no fra le foglie l'ombra cambia appena ci si ferma this.tempo = true; this.visto = false;
    // In movimento la storia ammorbidisce un poco: nitidezza limitata ai colori vicini, senza aloni e fuori dall'accumulo
    this.fine = mat({ img: { value: null }, nitido: { value: 0 }, pxF: this.pxFuori }, `uniform sampler2D img; uniform float nitido; uniform vec2 pxF;
#define px pxF
      void main(){ vec2 v=u-.5; vec4 c4=texture2D(img,u); vec3 c=c4.rgb;
        // L'aria sparpaglia anche il dettaglio fine: meno di un pixel, e solo oltre qualche centinaio di metri
        float lo=c4.a<8950.?smoothstep(350.,2600.,c4.a):0.; if(lo>0.){ vec4 s=vec4(c,1.); for(int i=0;i<4;i++){ vec2 o=(i<2?vec2(float(i)*2.-1.,.4):vec2(-.4,float(i)*2.-5.))*px*.9; vec4 q=texture2D(img,u+o); s+=vec4(q.rgb,1.)*(q.a>c4.a*.7&&q.a<8950.?lo:0.); } c=s.rgb/s.a; }
         if(nitido>0.){ vec3 z=c4.rgb,a=texture2D(img,u+vec2(px.x,0.)).rgb,b=texture2D(img,u-vec2(px.x,0.)).rgb,d=texture2D(img,u+vec2(0.,px.y)).rgb,e=texture2D(img,u-vec2(0.,px.y)).rgb; c=clamp(c+(z*4.-a-b-d-e)*nitido*(1.-lo),min(c,min(min(a,b),min(d,e))),max(c,max(max(a,b),max(d,e)))); }
        gl_FragColor=vec4(c*(1.-.28*dot(v,v)),1.); }`);
    this.quad = new FullScreenQuad(this.ao); this.un = un; this.scenaFumo = new THREE.Scene(); this.scenaFumo.add(fumo); fumo.material.uniforms.prof = un.prof; fumo.material.uniforms.px = this.pxFuori; fumo.material.uniforms.inv = un.inv;
  }
  setSize(w, h) { w = Math.floor(w); h = Math.floor(h); this.w0 = w; this.h0 = h; this.pxFuori.value.set(1 / w, 1 / h); for (const k of Object.keys(this.livelli)) if (+k !== 1) { this.butta(this.livelli[k]); delete this.livelli[k]; } this.misura(this.livelli[1], w, h); for (const r of this.h) r.setSize(w, h); this.usa(1); this.n = 0; this.visto = false; }
  butta(l) { l.rs.depthTexture.dispose(); for (const r of Object.values(l).flat()) r.dispose(); }
  misura(l, w, h) { for (const r of [l.rs, l.ra, l.rc]) r.setSize(w, h); for (const r of [l.rm, l.rg, l.rv]) r.setSize(Math.ceil(w / 2), Math.ceil(h / 2)); }
  usa(s) { const l = this.livelli[s]; Object.assign(this, l); this.scala = s; this.w = l.rs.width; this.hh = l.rs.height; this.un.px.value.set(1 / this.w, 1 / this.hh); this.un.prof.value = l.rs.depthTexture; this.un.col.value = l.rs.texture; this.ao.uniforms.geom.value = l.rg.texture; this.acc.uniforms.nuovo.value = this.moto.uniforms.nuovo.value = l.rc.texture; this.mix.uniforms.fasci.value = l.rv.texture; this.mix.uniforms.pxAo2.value.set(2 / this.w, 2 / this.hh); }
  /** Cambia la risoluzione interna; la storia passa dall'una all'altra. Vero se è cambiata. */
  conScala(s) { if (s === this.scala) return false; if (!this.livelli[s]) { for (const k of Object.keys(this.livelli)) if (+k !== 1 && +k !== this.scala) { this.butta(this.livelli[k]); delete this.livelli[k]; } this.misura(this.livelli[s] = this.nuove(), Math.round(this.w0 * s), Math.round(this.h0 * s)); }
    this.usa(s); this.n = 0; return true; }
  /** Acqua: si disegna dopo l'accumulo, sull'immagine già pulita; ne legge colore e profondità per rifrazione e riflessi. */
  conAcqua(scena, mat, attiva) { this.scenaAcqua = scena; this.acquaAttiva = attiva; Object.assign(mat.uniforms, { prof: this.un.prof, col: this.un.col, inv: this.un.inv, px: this.pxFuori, cieloAria: this.mix.uniforms.cieloAria, pro: { value: new THREE.Matrix4() } }); this.matAcqua = mat; }
  /** Luce rimbalzata della città, da rimbalzo.js. */
  conRimbalzo(u) { Object.assign(this.mix.uniforms, u); (this.mix.defines ??= {}).RIMBALZO = ''; this.mix.needsUpdate = true; }
  conNubi(u) { for (const k of ['noiseMap', 'cloudCoverage', 'cloudScale', 'cloudElevation']) this.mix.uniforms[k] = u[k]; }
  conLuci(mappa, fuoco) { const u = this.mix.uniforms; u.lucerne.value = mappa; u.fuocoP.value.copy(fuoco); }
  /** Fasci di sole nella stanza in cui si trova l'occhio: r = { b: scatola, incenso, forza } oppure null. */
  raggi(r, sole) { const u = this.fasci.uniforms; u.quantoRaggi.value = r && sole.shadow.map ? r.forza : 0; if (!r) return; u.rb0.value.fromArray(r.b); u.rb1.value.fromArray(r.b, 3); u.incenso.value.set(...(r.incenso ?? [0, 0, 0, 0])); u.luceR.value.copy(sole.color).multiplyScalar(sole.intensity); u.mappaR.value = sole.shadow.map?.depthTexture ?? null; u.matR.value = sole.shadow.matrix; }
  dispose() { for (const r of this.h) r.dispose(); for (const l of Object.values(this.livelli)) this.butta(l); }
  /** Spostamento di meno di un pixel e del sole entro il suo disco, da chiamare prima del rendering. */
  tremolio() { const i = this.n; return i ? [halton(i, 2) - .5, halton(i, 3) - .5, Math.sqrt(halton(i, 5)) * .0062, halton(i, 7) * 6.2832] : [0, 0, 0, 0]; }
  passo(r, m, dove) { this.quad.material = m; r.setRenderTarget(dove); this.quad.render(r); }
  render(r, scrivi) {
    const cam = this.camera, autoC = r.autoClear;
    if (this.n < FERMI) {
      const ricostruisce = this.scala < 1 && this.tempo, segue = (!this.n || ricostruisce) && this.tempo, k = this.passi++ % Math.ceil(8 / this.scala ** 2) + 1, // meno punti, più posizioni diverse prima di ripetersi
         [jx, jy] = segue ? [halton(k, 2) - .5, halton(k, 3) - .5] : this.tremolio(); cam.clearViewOffset(); this.moto.uniforms.ora.value.copy(cam.projectionMatrix); if (this.n || segue) cam.setViewOffset(this.w, this.hh, jx, jy, this.w, this.hh); else cam.clearViewOffset();
      this.un.inv.value.copy(cam.projectionMatrixInverse); const sm = segue ? k : this.passi % 720; /* avanza anche quando n è trattenuto (sonde al lavoro), se no la grana si fissa */ this.un.seme.value = sm; this.mix.uniforms.pro.value.copy(cam.projectionMatrix); this.ao.uniforms.scala.value = cam.projectionMatrix.elements[5] / 2;
      // Riflessi: il fotogramma prima, visto con l'occhio di allora
      const prima = this.h[0].texture; SPECCHI.storia.value = prima; SPECCHI.spK.value = this.visto && this.specchi ? 1 : 0; SPECCHI.spM.value.multiplyMatrices(this.VP, cam.matrixWorld); SPECCHI.spS.value.set(sm, .4);
      conNitore(r, ricostruisce ? Math.log2(this.scala) - .25 : 0); r.setRenderTarget(this.rs); r.clear(); r.render(this.scena, cam); SPECCHI.spK.value = 0;
      const mosso = !this.n || segue, dove = mosso ? this.rm : this.ra; [this.ao.uniforms.fette.value, this.ao.uniforms.passi.value] = mosso ? this.campioni.mosso : this.campioni.fermo; this.passo(r, this.geo, this.rg); this.mix.uniforms.ao.value = dove.texture; this.mix.uniforms.pxAo.value.copy(this.un.px.value).multiplyScalar(mosso ? 2 : 1); this.passo(r, this.ao, dove);
      this.mix.uniforms.mondo.value.copy(cam.matrixWorld); this.mix.uniforms.occhioY.value = cam.position.y; if (this.mix.uniforms.quantoRaggi.value > 0) this.passo(r, this.fasci, this.rv); this.passo(r, this.mix, this.rc);
      if (segue && (this.visto || ricostruisce)) { const m = ricostruisce ? this.sale : this.moto, u = m.uniforms; u.allora.value.multiplyMatrices(this.VP, cam.matrixWorld); u.ora.value.copy(this.moto.uniforms.ora.value); u.vecchio.value = prima; if (ricostruisce) { u.nuovo.value = this.rc.texture; u.scarto.value.set(jx / this.w, -jy / this.hh); u.fattore.value = this.scala; u.fidati.value = this.visto ? 1 : 0; } this.passo(r, m, this.h[1]); } else {
      this.acc.uniforms.peso.value = 1 / (this.n + 1); this.acc.uniforms.vecchio.value = this.h[0].texture; this.passo(r, this.acc, this.h[1]); }
      this.h.reverse(); this.visto = true; this.VP.multiplyMatrices(this.moto.uniforms.ora.value, cam.matrixWorldInverse);
      cam.clearViewOffset(); this.un.inv.value.copy(cam.projectionMatrixInverse); this.n++;
    }
    this.fine.uniforms.nitido.value = this.tempo ? .22 * Math.max(0, 1 - (this.n - 1) / 8) : 0; this.fine.uniforms.img.value = this.h[0].texture; this.passo(r, this.fine, scrivi);
    r.autoClear = false; if (this.scenaAcqua && this.acquaAttiva()) { const u = this.matAcqua.uniforms; u.img.value = this.h[0].texture; u.pro.value.copy(cam.projectionMatrix); r.render(this.scenaAcqua, cam); } r.render(this.scenaFumo, cam); r.autoClear = autoC;
  }
}
