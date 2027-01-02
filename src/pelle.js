// Pelle: diffusione della luce sotto la superficie (SSS).
// Nucleo analitico a gaussiane sferiche (variante della pelle preintegrata di Penner, GPU Pro 2): la larghezza
// dipende dalla curvatura del volto ed è maggiore nel rosso. COLOR_0.a: 1 pelle, .5 parti sottili (orecchie), 0 occhi lucidi.
import * as THREE from 'three';
const C = THREE.ShaderChunk;
const PARS = /* glsl */`
uniform float sss, rilievo; uniform vec3 raggio; varying float vTipo; varying vec3 vOcchio, vAsse; varying float vLucido; vec3 nIride; float iride = 0.; vec3 solePieno, normaleLiscia; float curvaP;
vec3 pelleDiffusa( vec3 n, vec3 l ) { // irradianza di una gaussiana sferica, per canale (Hill)
  vec3 r; float mu = dot( n, l );
  for ( int i = 0; i < 3; i ++ ) {
    float la = 1. / clamp( curvaP * raggio[ i ], .012, .95 ), e1 = exp( - la ), e2 = e1 * e1, rl = 1. / la, sc = 1. + 2. * e2 - rl, bi = ( e1 - e2 ) * rl - e2, x = sqrt( max( 1. - sc, 1e-5 ) ), x0 = .36 * mu, x1 = x / 1.44, y = saturate( mu );
    if ( abs( x0 ) <= x1 ) y = ( x0 + x1 ) * ( x0 + x1 ) / x;
    r[ i ] = max( sc * y + bi, 0. );
  }
  return r;
}
void RE_Direct_Pelle( const in IncidentLight luce, const in vec3 gp, const in vec3 gn, const in vec3 gv, const in vec3 gc, const in PhysicalMaterial material, inout ReflectedLight o ) {
  vec3 prima = o.directDiffuse, lucido = o.directSpecular; RE_Direct_Physical( luce, gp, gn, gv, gc, material, o ); if ( vTipo > .4 ) o.directSpecular = mix( lucido, o.directSpecular, .6 );
  if ( vTipo < .1 ) o.directDiffuse = prima + luce.color * saturate( dot( nIride, luce.direction ) ) * BRDF_Lambert( material.diffuseContribution );
  float carne = smoothstep( .2, .45, vTipo ) * sss; if ( carne <= 0. ) return;
  float ombra = saturate( luce.color.g / max( solePieno.g, 1e-5 ) ), sottile = 1. - smoothstep( .5, .95, vTipo );
  vec3 bordo = pow( vec3( ombra ), vec3( .80, .97, 1.02 ) ), d = pelleDiffusa( normaleLiscia, luce.direction ) / max( pelleDiffusa( luce.direction, luce.direction ), vec3( .2 ) ); // in piena luce resta il colore della pelle
  vec3 dietro = vec3( 1., .22, .09 ) * sottile * .45 * pow( saturate( dot( - luce.direction, normalize( gv * .6 + normaleLiscia ) ) ), 1.5 );
  o.directDiffuse = mix( o.directDiffuse, prima + solePieno * ( d * bordo + dietro ) * BRDF_Lambert( material.diffuseContribution ), carne );
}
#undef RE_Direct
#define RE_Direct RE_Direct_Pelle
`;
export function pelle(extra = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: .48, name: 'pelle', ...extra });
  m.userData.sss = { value: 1 }; m.userData.rilievo = { value: .0011 }; m.userData.raggio = { value: new THREE.Vector3(.012, .0042, .0024) };
  m.onBeforeCompile = s => {
    s.uniforms.sss = m.userData.sss; s.uniforms.rilievo = m.userData.rilievo; s.uniforms.raggio = m.userData.raggio;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vTipo; attribute vec3 occhio, asse, mira; attribute float bulbo; varying vec3 vOcchio, vAsse; varying float vLucido;
vec3 volge( vec3 v ) { float g = mira.x - sign( bulbo ) * mira.z, a = cos( mira.y ), b = sin( mira.y ), c = cos( g ), d = sin( g ); v.yz = vec2( a * v.y + b * v.z, a * v.z - b * v.y ); v.xz = vec2( c * v.x + d * v.z, c * v.z - d * v.x ); return v; } // lo sguardo: il bulbo gira attorno al suo centro, e i due occhi convergono su ciò che guardano`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nif ( bulbo != 0. ) transformed += ( volge( occhio ) - occhio ) * abs( bulbo );').replace('#include <color_vertex>', `#include <color_vertex>
vTipo = color.a; vOcchio = occhio; vAsse = asse; vLucido = 0.; if ( bulbo != 0. ) { vOcchio = volge( occhio ); vAsse = volge( asse ); } else { vLucido = occhio.x; vOcchio = vAsse = vec3( 0. ); }
#ifdef USE_INSTANCING
vOcchio = mat3( instanceMatrix ) * vOcchio; vAsse = mat3( instanceMatrix ) * vAsse;
#endif
vOcchio = normalMatrix * vOcchio; vAsse = normalMatrix * vAsse;`);
    const luci = C.lights_fragment_begin.replaceAll('getDirectionalLightInfo( directionalLight, directLight );', 'getDirectionalLightInfo( directionalLight, directLight ); solePieno = directLight.color;');
    if (luci === C.lights_fragment_begin) throw new Error('pelle: chunk delle luci cambiato');
    if (!C.lights_physical_pars_fragment.includes('diffuseContribution')) throw new Error('pelle: materiale fisico cambiato');
    s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + PARS)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( .07, roughnessFactor - .15 * vLucido, smoothstep( .1, .4, vTipo ) );')
      .replace('#include <normal_fragment_maps>', `normaleLiscia = normalize( vNormal ) * ( gl_FrontFacing ? 1. : - 1. );
        curvaP = clamp( length( fwidth( normaleLiscia ) ) / max( length( fwidth( vViewPosition ) ), 1e-6 ), 9., 22. );\n#include <normal_fragment_maps>
        #ifdef USE_MAP
        float granaP = 1. - smoothstep( .0006, .0022, length( fwidth( vViewPosition ) ) ); // pori e rughe: il rilievo viene dalla fotografia, solo da vicino
        if ( granaP > 0. && vTipo > .4 ) { vec2 ux = dFdx( vMapUv ), uy = dFdy( vMapUv ); const vec3 LP = vec3( .25, .6, .15 ); vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition );
          float l0 = sqrt( dot( textureGrad( map, vMapUv, ux, uy ).rgb, LP ) ), lm = sqrt( dot( textureGrad( map, vMapUv, ux * 14., uy * 14. ).rgb, LP ) ); vec2 dH = vec2( sqrt( dot( textureGrad( map, vMapUv + ux, ux, uy ).rgb, LP ) ), sqrt( dot( textureGrad( map, vMapUv + uy, ux, uy ).rgb, LP ) ) ) - l0;
          dH = clamp( dH, - .10, .10 ) * rilievo * granaP; vec3 R1 = cross( sy, normal ), R2 = cross( normal, sx ); float det = dot( sx, R1 ) * faceDirection; normal = normalize( abs( det ) * normal - sign( det ) * ( dH.x * R1 + dH.y * R2 ) );
          roughnessFactor = clamp( roughnessFactor + clamp( lm - l0, - .06, .12 ) * 1.6 * granaP, .3, .9 ); }
        #endif
        // Occhio: la cornea (raggio 7,8 mm) è più curva del bulbo (12 mm), perciò raccoglie il cielo e il sole dentro l'iride. Il modello non ha
        // quel guscio: qui se ne ricostruisce la normale. L'iride sotto è una conca, quindi si accende dalla parte opposta alla luce
        nIride = normal;
        if ( vTipo < .1 && dot( vAsse, vAsse ) > 1e-6 ) { vec3 b = normalize( vOcchio ), g = normalize( vAsse ), f = b - g * dot( b, g ); float se = length( f ); iride = dot( b, g ) > 0. ? 1. - smoothstep( .46, .56, se ) : 0.;
          vec3 k = f * min( 1.54, .93 / max( se, 1e-4 ) ); normal = normalize( mix( b, k + g * sqrt( max( 1. - dot( k, k ), .02 ) ), iride ) ); nIride = normalize( mix( b, g - f * .9, iride ) ); // Il bianco dell'occhio non è bianco: rosato verso gli angoli, in ombra sotto la palpebra. Attorno all'iride un bordo scuro e morbido
          vec3 su = normalize( viewMatrix[ 1 ].xyz ); float alto = smoothstep( .10, .62, dot( f, su ) ), angolo = smoothstep( .45, .95, se ); diffuseColor.rgb *= mix( mix( vec3( .80, .75, .71 ), vec3( .66, .50, .45 ), angolo ), vec3( 1.45 ), iride ) * ( 1. - .42 * alto ) * ( 1. - .5 * smoothstep( .40, .49, se ) * ( 1. - smoothstep( .50, .60, se ) ) * step( 0., dot( b, g ) ) ); }`)
      .replace('#include <lights_fragment_begin>', luci)
      // Punto di luce: il chiarore del cielo dalla parte del sole. La mappa d'ombra (oltre 1 cm per punto) non distingue la palpebra e lo spegnerebbe;
      // segue la luce ambiente del posto, quindi in casa e di notte si smorza da sé
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        // Sta accanto alla pupilla, non dove cadrebbe per riflessione esatta: con le palpebre basse finirebbe nascosto
        if ( iride > 0. ) { vec3 g = normalize( vAsse ), su = normalize( viewMatrix[ 1 ].xyz ), b = normalize( vOcchio ), t = su * .05 + geometryViewDir * .15;
          #if NUM_DIR_LIGHTS > 0
            vec3 ls = cross( su, g ); t += ls * clamp( dot( directionalLights[ 0 ].direction, ls ) * 2., - 1., 1. ) * .13;
          #endif
          t -= g * dot( t, g ); reflectedLight.indirectSpecular += irradiance * RECIPROCAL_PI * 1.15 * ( 1. - smoothstep( .030, .080, length( b - g * dot( b, g ) - t ) ) ) * iride; }`);
  };
  m.customProgramCacheKey = () => 'pelle'; return m;
}
