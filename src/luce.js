// Nel canale alpha della scena finisce la parte di luce che NON viene dal sole: resa.js può così togliere solo il sole
// (ombre di contatto, ombre delle nuvole) e applicare l'occlusione solo alla luce del cielo. Va importato prima dei materiali.
import * as THREE from 'three';
export const SFUMA = .72; // il passaggio comincia al 72% della distanza
const SC = THREE.ShaderChunk, sost = (k, a, b) => { if (!SC[k].includes(a)) throw new Error(`shader ${k}: manca "${a.slice(0, 40)}"`); SC[k] = SC[k].replace(a, b); };
sost('lights_pars_begin', 'uniform bool receiveShadow;', 'uniform bool receiveShadow;\nvec3 primaSole = vec3( 0. );');
sost('lights_fragment_begin', '	DirectionalLight directionalLight;', '	primaSole = reflectedLight.directDiffuse + reflectedLight.directSpecular;\n	DirectionalLight directionalLight;');
sost('opaque_fragment', 'gl_FragColor = vec4( outgoingLight, diffuseColor.a );', `gl_FragColor = vec4( outgoingLight, diffuseColor.a );
#if defined( STANDARD ) && defined( OPAQUE ) && NUM_DIR_LIGHTS > 0
  gl_FragColor.a = 1. - clamp( dot( reflectedLight.directDiffuse + reflectedLight.directSpecular - primaSole, vec3( .2126, .7152, .0722 ) ) / max( dot( outgoingLight, vec3( .2126, .7152, .0722 ) ), 1e-4 ), 0., 1. );
#endif`);

// Due mappe d'ombra per un solo sole: la seconda luce è nera, porta solo la mappa lontana e non si calcola (vedi ombraDi in invecchia.js)
sost('lights_fragment_begin', '		directionalLight = directionalLights[ i ];', '		#if UNROLLED_LOOP_INDEX == 0\n		directionalLight = directionalLights[ i ];');
{ const c = SC.lights_fragment_begin, a = c.indexOf('directionalLightShadow = directionalLightShadows[ i ];'), b = c.indexOf('#endif', a), r = 'RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );', d = c.indexOf(r, b); if (a < 0 || d < 0) throw new Error('shader delle luci cambiato');
  SC.lights_fragment_begin = c.slice(0, a) + 'directLight.color *= directLight.visible ? ombraDi( 0. ) : 1.;\n		' + c.slice(b, d) + r + '\n		#endif' + c.slice(d + r.length); }
// Dissolvenza fra i gradi di dettaglio (schiera.js): sfuma = [±distanza a cui finisce il passaggio, quota del centro]. Positivo: compare; negativo: scompare; 0: intero.
// I due gradi usano lo stesso rumore al contrario, quindi insieme coprono sempre tutto; il rumore cambia col tremolio della camera e la storia lo rende una sfumatura.
SC.clipping_planes_pars_vertex += `
#ifdef SFUMA
  varying vec2 vSfuma;
  #ifdef USE_INSTANCING
    attribute vec2 sfuma;
  #endif
#endif`;
SC.clipping_planes_vertex += `
#ifdef SFUMA
vSfuma = vec2( 2., 0. );
#ifdef USE_INSTANCING
  if ( sfuma.x != 0. && ! ( abs( abs( projectionMatrix[ 0 ][ 0 ] ) - 1. ) < 1e-3 && abs( abs( projectionMatrix[ 1 ][ 1 ] ) - 1. ) < 1e-3 ) ) { // non nelle vedute a cubo
    vec3 cS = ( modelMatrix * instanceMatrix * vec4( 0., 0., 0., 1. ) ).xyz; cS.y += sfuma.y; float fS = abs( sfuma.x ), wS = smoothstep( fS * ${SFUMA}, fS, distance( cS, cameraPosition ) );
    vSfuma = vec2( sfuma.x > 0. ? wS : 2. + wS, floor( fract( sin( dot( projectionMatrix[ 2 ].xy, vec2( 12711., 31173. ) ) ) * 43758.5 ) * 64. ) );
  }
#endif
#endif`;
SC.clipping_planes_pars_fragment += '\n#ifdef SFUMA\n  varying vec2 vSfuma;\n#endif';
SC.clipping_planes_fragment += `
#if defined( SFUMA ) && ! defined( DEPTH_PACKING )
  if ( abs( vSfuma.x - 2. ) > 1e-4 ) { float nS = fract( 52.9829189 * fract( dot( gl_FragCoord.xy + floor( vSfuma.y + .5 ) * 5.588238, vec2( .06711056, .00583715 ) ) ) ); if ( vSfuma.x < 1.5 ? nS >= vSfuma.x : nS < vSfuma.x - 2. ) discard; }
#endif`;
