// Luce nelle sale dei palazzi: dentro non arriva il cielo intero, ma quello che entra da porte e finestre, più le lucerne.
// Le stanze sono scatole note (reggia-pianta.js): i conti si fanno solo per i punti che vi stanno dentro. Va importato dopo sala.js.
import * as THREE from 'three';
import { SALE } from './reggia-pianta.js';
const SC = THREE.ShaderChunk, sost = (k, a, b) => { if (!SC[k].includes(a)) throw new Error(`shader ${k}: manca "${a.slice(0, 40)}"`); SC[k] = SC[k].replace(a, b); };
const f = v => Number(v).toFixed(3), v3 = p => `vec3( ${p.map(f).join(', ')} )`, tutto = [0, 1, 2, 3, 4, 5].map(i => Math[i < 3 ? 'min' : 'max'](...SALE.map(s => s.b[i])) + (i < 3 ? -.1 : .1));
const in_ = b => `all( greaterThan( Pr, ${v3(b.slice(0, 3))} ) ) && all( lessThan( Pr, ${v3(b.slice(3))} ) )`;
sost('lights_pars_begin', 'uniform bool receiveShadow;', `uniform bool receiveShadow;
float vanoR( vec3 P, vec3 N, vec3 c, vec3 n, float l, float A ) { // luce da un vano: il punto più vicino sulla sua larghezza, di fronte alla parete
  vec3 t = vec3( - n.z, 0., n.x ); c += t * clamp( dot( P - c, t ), - l, l ); vec3 L = c - P; float d2 = dot( L, L ); L /= sqrt( d2 ); return A * max( dot( N, L ) * .8 + .2, 0. ) * max( - dot( n, L ), 0. ) / ( 3.1416 * d2 + A ); }`);
sost('lights_fragment_begin', 'IncidentLight directLight;', `IncidentLight directLight;
#if defined( STANDARD ) && defined( RE_Direct ) && ! defined( SENZA_SALE )
  { vec3 Pr = ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz + cameraPosition; if ( ${in_(tutto)} ) { vec3 Lr = vec3( 0. );
${SALE.map(s => `    if ( ${in_(s.b)} ) { ${s.lumi.map(l => `Lr = ${v3(l)} - Pr; { float d = length( Lr ); directLight.direction = normalize( ( viewMatrix * vec4( Lr, 0. ) ).xyz ); directLight.color = vec3( 1., .60, .28 ) * 5. / ( d * d + .35 ); directLight.visible = true; RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight ); }`).join('\n      ')} }`).join('\n')}
  } }
#endif`);
sost('lights_fragment_maps', 'vec3 iblIrr = getIBLIrradiance( geometryNormal );', `vec3 iblIrr = getIBLIrradiance( geometryNormal ); float quantoR = 1.;
  #ifndef SENZA_SALE
  { vec3 Pr = ( vec4( - vViewPosition, 0. ) * viewMatrix ).xyz + cameraPosition; if ( ${in_(tutto)} ) { vec3 Nr = ( vec4( geometryNormal, 0. ) * viewMatrix ).xyz; float e = -1.;
${SALE.map(s => `    if ( ${in_(s.b)} ) e = ${f(s.cielo)} + ${s.vani.map(([x, y, z, nx, nz, l, A]) => `vanoR( Pr, Nr, ${v3([x, y, z])}, ${v3([nx, 0, nz])}, ${f(l)}, ${f(A)} )`).join(' + ')};`).join('\n')}
    if ( e >= 0. ) { float prima = dot( iblIrr, vec3( .33 ) ); iblIrr = getIBLIrradiance( normalize( ( viewMatrix * vec4( 0., 1., 0., 0. ) ).xyz ) ) * e * vec3( 1.08, .94, .76 ); quantoR = clamp( dot( iblIrr, vec3( .33 ) ) / max( prima, 1e-3 ) + .08, .1, 1. ); } } }
  #endif`);
sost('lights_fragment_maps', 'radiance += iblRadiance;', `#ifdef SALA
    iblRadiance *= mix( quantoR, 1., .55 );
  #else
    iblRadiance *= quantoR;
  #endif
  radiance += iblRadiance;`);
