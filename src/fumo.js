import * as THREE from 'three';
// Fumo dell'altare: particelle morbide portate dal vento verso est
export function creaFumo(o, n = 90) {
  const g = new THREE.BufferGeometry(), s = new Float32Array(n * 3); for (let i = 0; i < n; i++) s.set([i / n, Math.random(), Math.random()], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(s, 3)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(12, 18, 0), 60);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, h: { value: 900 }, luce: { value: new THREE.Color(.6, .58, .55) }, fuoco: { value: 0 } },
    vertexShader: `uniform float t,h; varying float a; varying float r; varying float zv; varying float su; void main(){ float k=fract(position.x+t*.045); r=position.y*6.28+t*.12*(position.z-.5);
      vec3 p=vec3((position.y-.5)*5.+k*k*26.+sin(t*.5+position.z*9.)*k*2., k*34., (position.z-.5)*5.+sin(t*.37+position.y*8.)*k*3.);
      su=k; a=smoothstep(0.,.08,k)*pow(1.-k,1.6)*.30; vec4 q=modelViewMatrix*vec4(p,1.); zv=q.z; gl_Position=projectionMatrix*q; gl_PointSize=min(700.,(2.6+k*13.)*h/-q.z); }`,
    fragmentShader: `varying float a,r,zv,su; uniform float fuoco; uniform sampler2D prof; uniform mat4 inv; uniform vec2 px; uniform vec3 luce; float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
      void main(){ vec2 p=gl_PointCoord-.5; p=mat2(cos(r),-sin(r),sin(r),cos(r))*p; float n=N(p*5.+r*9.)*.6+N(p*11.+r*4.)*.4; float d=smoothstep(.5,.05,length(p)+(n-.5)*.35); vec2 c=gl_FragCoord.xy*px; vec4 q=inv*vec4(vec3(c,texture2D(prof,c).r)*2.-1.,1.); d*=smoothstep(0.,1.8,zv-q.z/q.w); gl_FragColor=vec4((luce+vec3(1.,.40,.12)*fuoco*exp(-su*7.))*(.7+.5*n),a*d*.8); }` });
  const p = new THREE.Points(g, m); p.position.copy(o); p.renderOrder = 5;
  // Lingue di fuoco sulla legna: stesse uniformi del fumo, così seguono profondità e tempo
  const gf = new THREE.BufferGeometry(), nf = 130, sf = new Float32Array(nf * 3); for (let i = 0; i < nf; i++) { const r = Math.sqrt(Math.random()) * 2.9, a = Math.random() * 6.283; sf.set([r * Math.cos(a), Math.random(), r * Math.sin(a)], i * 3); }
  gf.setAttribute('position', new THREE.BufferAttribute(sf, 3)); gf.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 8);
  const mf = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float t,h; varying float s; varying float zv; varying float vita; void main(){ s=position.y*91.; float k=fract(position.y*7.+t*(.35+.25*position.y)); vita=smoothstep(0.,.2,k)*smoothstep(1.,.45,k); float H=mix(.55,1.35,fract(position.y*37.)); vec4 q=modelViewMatrix*vec4(position.x,H*.42-.12,position.z,1.); zv=q.z; gl_Position=projectionMatrix*q; gl_PointSize=min(900.,H*h/-q.z); }`,
    fragmentShader: `varying float s,zv,vita; uniform float t; uniform sampler2D prof; uniform mat4 inv; uniform vec2 px; float H(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float N(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(i),H(i+vec2(1,0)),f.x),mix(H(i+vec2(0,1)),H(i+1.),f.x),f.y);}
      void main(){ vec2 p=vec2(gl_PointCoord.x-.5,1.-gl_PointCoord.y); float w=(N(vec2(p.x*4.+s,p.y*3.-t*2.6))-.5)*.42*p.y+(N(vec2(p.x*9.+s,p.y*7.-t*4.4))-.5)*.16*p.y; float x=abs(p.x+w), l=.23*pow(1.-p.y,.75)*smoothstep(0.,.16,p.y+.06); float d=smoothstep(l,l*.25,x)*smoothstep(1.,.55,p.y+.35*N(vec2(p.x*7.+s,p.y*5.-t*3.5))); vec2 c=gl_FragCoord.xy*px; vec4 q=inv*vec4(vec3(c,texture2D(prof,c).r)*2.-1.,1.); d*=smoothstep(-.1,.35,zv-q.z/q.w)*vita;
      gl_FragColor=vec4(mix(vec3(3.2,.62,.05),vec3(5.5,2.5,.55),smoothstep(.35,1.,d)*(1.-p.y*.6)),d*.75); }` }); mf.uniforms = m.uniforms;
  const fu = new THREE.Points(gf, mf); fu.renderOrder = 6; fu.frustumCulled = false; p.add(fu);
  return { punti: p, luce: m.uniforms.luce.value, fuoco: m.uniforms.fuoco, aggiorna(t) { m.uniforms.t.value = t; m.uniforms.h.value = document.querySelector('#scena').clientHeight * 1.2; } };
}
