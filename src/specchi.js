// Riflessi di ciò che si vede (oro e rame): il raggio cammina nel fotogramma precedente, che porta colore e, in alpha, la distanza dall'occhio.
// Dove il raggio esce dall'immagine resta il riflesso della sala. Va importato dopo sala.js e interni.js.
import * as THREE from 'three';
import { SPECCHI } from './resa.js';
const SC = THREE.ShaderChunk, sost = (k, a, b) => { if (!SC[k].includes(a)) throw new Error(`shader ${k}: manca "${a.slice(0, 40)}"`); SC[k] = SC[k].replace(a, b); };
sost('lights_pars_begin', 'uniform bool receiveShadow;', `uniform bool receiveShadow;
#ifdef SPECCHI
  uniform highp sampler2D storia; uniform mat4 spM; uniform float spK; uniform vec2 spS;
  vec3 specchia( vec3 ibl, vec3 p, vec3 N, vec3 Nl, vec3 V, float ru ) {
    float forza = spK * ( 1. - smoothstep( .28, .56, ru ) ); if ( forza <= 0. ) return ibl;
    // Successione R2 sfasata pixel per pixel: a camera ferma i campioni si distribuiscono uniformi e la grana sparisce presto
    vec2 xi = fract( vec2( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( .06711056, .00583715 ) ) ), 43758.5453 * fract( sin( dot( gl_FragCoord.xy, vec2( .129898, .78233 ) ) ) ) ) + spS.x * vec2( .7548777, .5698403 ) ); float x1 = xi.x * .86, x2 = xi.y;
    // Direzione estratta secondo la rugosità (GGX); col lobo ristretto (spS.y): meno grana, e lo stesso aspetto da fermi e in movimento
    float a = ru * ru * spS.y, ct = sqrt( ( 1. - x1 ) / ( 1. + ( a * a - 1. ) * x1 ) ), st = sqrt( max( 1. - ct * ct, 0. ) ), fi = 6.2831853 * x2;
    vec3 t = normalize( cross( N, abs( N.y ) < .9 ? vec3( 0., 1., 0. ) : vec3( 1., 0., 0. ) ) ), R = reflect( - V, normalize( ( t * cos( fi ) + cross( N, t ) * sin( fi ) ) * st + N * ct ) );
    if ( dot( R, Nl ) <= .02 ) return ibl;
    float l = ( .03 - p.z * .008 ) * ( .7 + .6 * x2 ), pa = 0.; vec3 o = p + Nl * ( .006 - p.z * .0015 );
    for ( int i = 0; i < 22; i ++ ) {
      vec3 q = o + R * l; if ( q.z > - .05 ) break; vec4 c = spM * vec4( q, 1. ); if ( c.w <= 0. ) break; vec2 v = c.xy / c.w * .5 + .5; if ( v.x < 0. || v.y < 0. || v.x > 1. || v.y > 1. ) break;
      float dz = c.w - textureLod( storia, v, 0. ).a;
      if ( dz > 0. && dz < ( l - pa ) * 1.2 + .06 ) {
        float da = pa, aa = l; for ( int j = 0; j < 4; j ++ ) { float m = ( da + aa ) * .5; vec4 y = spM * vec4( o + R * m, 1. ); vec2 w = y.xy / y.w * .5 + .5; if ( y.w > textureLod( storia, w, 0. ).a ) { aa = m; v = w; } else da = m; }
        vec2 b = smoothstep( 0., .07, v ) * smoothstep( 1., .93, v ); return mix( ibl, min( textureLod( storia, v, 0. ).rgb, vec3( 1.9 ) ), b.x * b.y * forza * .85 ); // le fiamme arrivano già come luce diretta: qui si limitano, se no farebbero scintille
      }
      pa = l; l *= 1.27;
    }
    return ibl; }
#endif`);
sost('lights_fragment_maps', 'radiance += iblRadiance;', `#ifdef SPECCHI
    iblRadiance = specchia( iblRadiance, geometryPosition, geometryNormal, normalize( vNormal ) * ( gl_FrontFacing ? 1. : - 1. ), geometryViewDir, material.roughness );
  #endif
  radiance += iblRadiance;`);
/** Da chiamare quando tutti i materiali sono pronti. */
export function specchianti(materiali) {
  for (const m of materiali) { m.defines = { ...m.defines, SPECCHI: '' }; const prima = m.onBeforeCompile, k = m.customProgramCacheKey(); m.onBeforeCompile = (s, r) => { prima.call(m, s, r); Object.assign(s.uniforms, SPECCHI); }; m.customProgramCacheKey = () => k + '|specchi'; m.needsUpdate = true; }
}
