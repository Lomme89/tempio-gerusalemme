// Variazione a tre scale per i materiali: macchie larghe, colature e polvere, grana visibile da vicino.
import { LEGGERO, senza } from './mezzo.js';
import * as THREE from 'three';
import { CUBITO as C } from './geo.js';

// ---- Modifiche comuni agli shader di three
const SC = THREE.ShaderChunk, sost = (k, a, b) => { if (!SC[k].includes(a)) throw new Error(`shader ${k}: manca "${a.slice(0, 40)}"`); SC[k] = SC[k].replace(a, b); };
// AgX è neutro e un po' spento di natura: aggiunge un "look" (contrasto e saturazione), come fa Blender
sost('tonemapping_pars_fragment', 'color = AgXOutsetMatrix * color;', `color = pow( max( color, vec3( 0. ) ), vec3( 1.30 ) ) * 1.05; { float l = dot( color, vec3( .2126, .7152, .0722 ) ); color = l + ( color - l ) * 1.14; }\n\tcolor = AgXOutsetMatrix * color;`);
// Dove arrivano le sonde, la loro luce sostituisce quella generica del cielo; l'intensità della griglia fa da dissolvenza
sost('lights_fragment_begin', 'if ( probeGrid == UNROLLED_LOOP_INDEX ) irradiance += getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ) * probesIntensity[ i ];',
  `if ( probeGrid == UNROLLED_LOOP_INDEX ) { vec3 cella = ( probesMax[ i ] - probesMin[ i ] ) / probesResolution[ i ], bordo = min( probeWorldPos - probesMin[ i ], probesMax[ i ] - probeWorldPos ) / cella;
    probeFade = probesIntensity[ i ] * ( probesMax[ i ].z < 6. ? 1. : smoothstep( 0., 1.5, min( bordo.x, bordo.z ) ) );
    probeIrr = getLightProbeGridIrradiance( probesSH[ i ], probesMin[ i ], probesMax[ i ], probesResolution[ i ], probeWorldPos, probeWorldNormal ); }`);
sost('lights_fragment_begin', 'int probeGrid = - 1;', 'int probeGrid = - 1; float probeFade = 0.; vec3 probeIrr = vec3( 0. );');
sost('lights_fragment_maps', 'irradiance += getIBLIrradiance( geometryNormal );', `
  vec3 iblIrr = getIBLIrradiance( geometryNormal );
  #if NUM_LIGHT_PROBE_GRIDS > 0
    irradiance += mix( iblIrr, probeIrr, probeFade );
  #else
    irradiance += iblIrr;
  #endif`);
// I riflessi del cielo si spengono dove il cielo non arriva
sost('lights_fragment_maps', 'radiance += iblRadiance;', `
  #if NUM_LIGHT_PROBE_GRIDS > 0
    iblRadiance *= mix( 1., clamp( dot( probeIrr, vec3( .33 ) ) / max( dot( iblIrr, vec3( .33 ) ), 1e-3 ), .04, 1.2 ), probeFade );
  #endif
  radiance += iblRadiance;`);

// Sole visto dal rovescio di una foglia o di un telo: si ignora ciò che sta a meno di m metri, cioè la foglia stessa
SC.shadowmap_pars_fragment += `
#if NUM_DIR_LIGHTS > 0
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
  #ifdef IMPOSTORE // il punto toccato non sta sul quadro (impostori.js)
    uniform mat4 directionalShadowMatrix[ NUM_DIR_LIGHT_SHADOWS ]; vec4 spostaO[ NUM_DIR_LIGHT_SHADOWS ];
    #define OMBRAC( i ) ( vDirectionalShadowCoord[ i ] + spostaO[ i ] )
  #else
    #define OMBRAC( i ) vDirectionalShadowCoord[ i ]
  #endif
#endif
float ombraDi( float m ) { // ombra del sole: mappa vicina e, sfumando verso il suo bordo, quella fissa che copre tutta la città
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    if ( ! receiveShadow ) return 1.;
    #ifdef IMPOSTORE
      m += SCOSTA;
    #endif
    #if NUM_DIR_LIGHT_SHADOWS > 1
      vec2 cO = abs( OMBRAC( 0 ).xy / OMBRAC( 0 ).w - .5 ) * 2.; float kO = smoothstep( .80, .97, max( cO.x, cO.y ) ), o = 1.;
      if ( kO < 1. ) o = getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias - m / 2599., directionalLightShadows[ 0 ].shadowRadius, OMBRAC( 0 ) );
      if ( kO > 0. ) o = mix( o, getShadow( directionalShadowMap[ 1 ], directionalLightShadows[ 1 ].shadowMapSize, directionalLightShadows[ 1 ].shadowIntensity, directionalLightShadows[ 1 ].shadowBias - m / 5999., directionalLightShadows[ 1 ].shadowRadius, OMBRAC( 1 ) ), kO );
      return o;
    #else
      return getShadow( directionalShadowMap[ 0 ], directionalLightShadows[ 0 ].shadowMapSize, directionalLightShadows[ 0 ].shadowIntensity, directionalLightShadows[ 0 ].shadowBias - m / 2599., directionalLightShadows[ 0 ].shadowRadius, OMBRAC( 0 ) );
    #endif
  #else
    return 1.;
  #endif
}
float ombraDietro( float m ) { return ombraDi( m ); }
#endif
`;
export const TRASPARENZE = !(new URLSearchParams(globalThis.location?.search ?? '').get('senza') ?? '').split(',').includes('trasparenze');
/** Luce che attraversa una superficie sottile; tinta: come la colora attraversandola. */
export const attraversa = (forza, margine, tinta, avvolge = .25) => `
  #if NUM_DIR_LIGHTS > 0
    vec3 passa = ${TRASPARENZE ? `directionalLights[ 0 ].color * ombraDietro( ${margine.toFixed(3)} )` : 'directLight.color'} * saturate( dot( - geometryNormal, directionalLights[ 0 ].direction ) * ${(1 - avvolge).toFixed(3)} + ${avvolge.toFixed(3)} ) * diffuseColor.rgb * vec3( ${tinta.map(v => v.toFixed(3)).join(', ')} ) * ${forza.toFixed(3)} * RECIPROCAL_PI;
    // La luce che attraversa non va tolta dalle ombre di contatto; quella diretta sulle foglie solo a metà
    if ( ${TRASPARENZE} ) primaSole += passa + .5 * max( reflectedLight.directDiffuse - primaSole, 0. );
    reflectedLight.directDiffuse += passa;
  #endif`;
/** Materiali che non stanno mai dentro i palazzi: niente conti sulla luce delle sale (interni.js). */
export const fuoriSale = mat => { (mat.defines ??= {}).SENZA_SALE = ''; return mat; };
/** Teli e tende: controluce si accendono. */
export function telo(mat, forza = .45, margine = .35) {
  if (!TRASPARENZE) return mat; const prima = mat.onBeforeCompile, chiave = mat.customProgramCacheKey();
  mat.onBeforeCompile = (s, r) => { prima.call(mat, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>' + attraversa(forza, margine, [1.1, .98, .8], .1)); };
  mat.customProgramCacheKey = () => chiave + 'telo' + forza; return mat;
}

// Rumore: i valori ai nodi stanno in una texture 3D che si ripete ogni 64; la scheda li interpola in una lettura sola invece di otto calcoli.
export const RUMORE3 = { value: (() => { const n = 64, d = new Uint16Array(n ** 3); let s = 20260101; for (let i = 0; i < d.length; i++) { s = Math.imul(s ^ s >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; d[i] = THREE.DataUtils.toHalfFloat(((s ^ s >>> 13) >>> 0) / 4294967296); }
  const t = new THREE.Data3DTexture(d, n, n, n); Object.assign(t, { format: THREE.RedFormat, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, unpackAlignment: 1, needsUpdate: true }); return t; })() };
export const RUMORE = `
  uniform sampler3D rumore3;
  float N3( vec3 p ){ vec3 i = floor( p ), f = p - i; return texture( rumore3, ( i + f * f * ( 3. - 2. * f ) + .5 ) / 64. ).r; }`;
/** Lo stesso rumore senza texture, per i materiali che ne usano già 16 (il massimo su molte schede). */
export const RUMORE_CALCOLATO = `
  float H3( vec3 p ){ p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
  float N3( vec3 p ){ vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
    return mix( mix( mix( H3( i ), H3( i + vec3( 1, 0, 0 ) ), f.x ), mix( H3( i + vec3( 0, 1, 0 ) ), H3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ), mix( mix( H3( i + vec3( 0, 0, 1 ) ), H3( i + vec3( 1, 0, 1 ) ), f.x ), mix( H3( i + vec3( 0, 1, 1 ) ), H3( i + 1. ), f.x ), f.y ), f.z ); }`;

// Finiture spente da ?leggero o da ?senza=: ruvido, bagnato, scintille
const finitura = n => !LEGGERO && !senza.has(n);
const RUVIDO = finitura('ruvido'), SCINTILLE = finitura('scintille'); export const BAGNATO = finitura('bagnato');
/** Luce diffusa delle superfici ruvide (EON, Portsmouth, Kutz e Hill 2025; la funzione è già in three): verso il sole restano piene fino ai bordi. */
export const ruvido = (mat, s, quanto) => { if (RUVIDO && s.uniforms.diffuseRoughness) s.uniforms.diffuseRoughness.value = quanto; };
export const conRuvido = mat => { if (RUVIDO) (mat.defines ??= {}).USE_DIFFUSE_ROUGHNESS = ''; return mat; };
// Lastricato bagnato: attorno al Mare, dove i sacerdoti si lavano, e ai dieci carrelli, dove si sciacquano le offerte (2 Cronache 4:6). Estensione delle chiazze: ipotesi.
const c_ = v => (v * C).toFixed(3), BAGNO = `
  float bagnoM( vec3 p ) {
    if ( abs( p.y ) > .3 || abs( p.z ) > 32. || abs( p.x - 8. ) > 34. ) return 0.;
    float i = clamp( floor( ( p.x - ${c_(-35.5)} ) / ${c_(14.1)} + .5 ), 0., 4. ), a = 1. - length( p.xz - vec2( ${c_(67.7)}, ${c_(51.4)} ) ) / 5.6, b = 1. - length( vec2( p.x - ${c_(-35.5)} - i * ${c_(14.1)}, abs( p.z ) - ${c_(46)} ) ) / 2.7;
    float k = max( a, b ); if ( k < -.5 ) return 0.; float q = k * .95 + ( N3( p * .8 ) * .5 + N3( p * 2.3 + 5. ) * .25 + N3( p * 6.7 ) * .15 + N3( p * 23. ) * .1 - .70 ) * 1.3; return smoothstep( -.12, .22, q ) * .5 + smoothstep( .10, .17, q ) * .5; }`;
// Metallo lavorato a mano: minuscole facce inclinate a caso, grandi almeno un punto dello schermo. Più facce cadono in un punto, meno si vedono (idea di Deliot e Belcour 2023, qui molto semplificata).
const FACCETTE = `
  vec3 caso3( vec3 p ) { uvec3 q = uvec3( ivec3( floor( p ) ) ) * uvec3( 1597334673u, 3812015801u, 2798796415u ); uint n = q.x ^ q.y ^ q.z; n = ( n ^ ( n >> 15 ) ) * 2246822519u; uvec3 r = n * uvec3( 1597334673u, 3812015801u, 2798796415u ); return vec3( r >> 8 ) / 16777215. - .5; }
  vec3 faccetta( vec3 p, float l ) { vec3 r = caso3( p / ( .0009 * exp2( l ) ) + l * 17. ); return r * ( .35 + 5. * dot( r, r ) ) * exp2( - .55 * l ); }`;
// macchie, colature, polvere, grana, scint (faccette), onda (ondulazione della lamina), verde (ossido)
/** Quota del terreno attorno alla città, letta dai muri (riempita da piede.js). */
const pianoBasso = new THREE.DataTexture(new Uint16Array([THREE.DataUtils.toHalfFloat(-999)]), 1, 1, THREE.RedFormat, THREE.HalfFloatType); pianoBasso.needsUpdate = true;
export const uTerra = { terraH: { value: pianoBasso }, terraR: { value: new THREE.Vector4(0, 0, 1, 1) } };
const A_TERRA = new Set(['mura', 'massi', 'muro_casa', 'casa', 'pietra_tempio']);
const TIPI = {
  pietra_tempio: { macchie: .20, colature: .30, polvere: .42, grana: .16 }, lastricato: { macchie: .52, colature: 0, polvere: .25, grana: .16 },
  mura: { macchie: .30, colature: .16, polvere: 0, grana: .30 }, massi: { macchie: .34, colature: .10, polvere: 0, grana: .30 }, muro_casa: { macchie: .26, colature: .22, polvere: .45, grana: .22 }, intonaco: { macchie: .30, colature: .36, polvere: .40, grana: .22 },
  casa: { macchie: .30, colature: .32, polvere: .55, grana: .30 }, cedro: { macchie: .25, colature: .15, polvere: .15, grana: .12 },
  rame: { macchie: .16, colature: .02, polvere: .16, grana: .05, scint: .34, onda: .02, verde: .05 }, oro: { macchie: .08, colature: 0, polvere: 0, grana: .02, scint: .26, onda: .045 }, oro_intagliato: { macchie: .08, colature: 0, polvere: 0, grana: .02, scint: .22, onda: .03 },
};
// Rilievo in unità UV: altezza della ricetta (m) / lato della texture (m)
const RILIEVO = { pietra_tempio: .020 / 5, lastricato: .022 / 6, rame: .012 / 1.2, cedro: .012 / 2, casa: .028 / 4, mura: .07 / 8, massi: .10 / 8, muro_casa: .022 / 6, intonaco: .035 / 4, oro_intagliato: 0, oro: 0 };
// Trame che non si ripetono: la stessa immagine viene letta con scorrimenti diversi da una zona all'altra (Quilez, "Texture Repetition"). Dove due zone si toccano non si sfuma:
// vince la copia più alta, così il confine corre lungo i giunti e nessuna pietra resta tagliata a metà o sdoppiata. passo: scorrimenti ammessi (giunti e corsi restano in fila).
const VARIA = { mura: [1, 1], massi: [1, 1], muro_casa: [1, 1], casa: [1, 1], intonaco: [1, 1], pietra_tempio: [3, 0], lastricato: [1, 1] };
const varia = ([a, b]) => `
  vec2 dxV, dyV;
  vec2 scorri( float i ) { vec2 h = fract( sin( vec2( i * 127.1 + 3.7, i * 269.5 + 8.3 ) ) * 43758.5453 ); return vec2( ${a > 1 ? `floor( h.x * ${a}. ) / ${a}.` : 'h.x'}, ${b ? 'h.y' : '0.'} ); }
  vec2 uvBase() {
    dxV = dFdx( vMapUv ); dyV = dFdy( vMapUv ); float l = ( N3( vPm * .17 + 50. ) * .75 + N3( vPm * .55 + 9. ) * .25 ) * 9., i = floor( l ), f = l - i; vec2 A = vMapUv + scorri( i ), B = vMapUv + scorri( i + 1. );
    if ( f < .2 ) return A; if ( f > .8 ) return B; return ( f - .5 ) * 1.6 + textureGrad( roughnessMap, B, dxV, dyV ).b - textureGrad( roughnessMap, A, dxV, dyV ).b > 0. ? B : A;
  }`;
/** Parallasse: segue lo sguardo dentro il rilievo, poi guarda se da lì si vede il sole. */
const parallasse = (r, v) => `${v ? varia(v) : '\n  vec2 uvBase() { return vMapUv; }'}
  vec2 uvP; float soleP = 1.;
  float altP( vec2 u, vec2 a, vec2 b ) { return textureGrad( roughnessMap, u, a, b ).b; }
  void rilievo() {
    uvP = uvBase(); float d = length( vViewPosition ), k = smoothstep( 45., 25., d ); if ( k <= 0. ) return;
    vec3 n = normalize( vNormal ) * ( gl_FrontFacing ? 1. : -1. ); mat3 T = getTangentFrame( - vViewPosition, n, uvP ); vec2 a = ${v ? 'dxV' : 'dFdx( uvP )'}, b = ${v ? 'dyV' : 'dFdy( uvP )'};
    vec3 v = normalize( vViewPosition ) * T; if ( v.z <= .02 ) return; float R = ${r.toFixed(6)} * k; int N = int( mix( 22., 8., v.z ) );
    vec2 dv = - v.xy / max( v.z, .16 ) * R / float( N ); float passo = 1. / float( N ), h = 1., t = altP( uvP, a, b ), h0 = h, t0 = t;
    for ( int i = 0; i < N; i ++ ) { if ( t >= h ) break; h0 = h; t0 = t; uvP += dv; h -= passo; t = altP( uvP, a, b ); }
    if ( h < 1. ) { float q = ( h0 - t0 ) / max( ( h0 - t0 ) + ( t - h ), 1e-5 ); uvP += dv * ( q - 1. ); h = mix( h0, h, q ); }
    #if NUM_DIR_LIGHTS > 0
      vec3 l = directionalLights[ 0 ].direction * T; float ks = smoothstep( 28., 14., d );
      if ( ks > 0. && l.z > .02 ) { vec2 dl = l.xy / max( l.z, .12 ) * R; float o = 0.; for ( int i = 1; i <= 7; i ++ ) { float s = float( i ) / 7. * ( 1. - h ); o = max( o, ( altP( uvP + dl * s, a, b ) - h - s ) * ( 1. - .5 * float( i ) / 7. ) ); } soleP = 1. - ks * smoothstep( .02, .16, o ) * .85; }
    #endif
  }
  #define vMapUv uvP
  #define vRoughnessMapUv uvP
  #define vAoMapUv uvP\n${v ? 'vec4 leggiV( sampler2D s, vec2 u ) { return textureGrad( s, u, dxV, dyV ); }\nvec4 leggiV( sampler2D s, vec2 u, float n ) { float k = exp2( n ); return textureGrad( s, u, dxV * k, dyV * k ); }\n#undef texture2D\n#define texture2D leggiV\n' : ''}`;
export function invecchia(mat) {
  const t = TIPI[mat.name]; if (!t) return mat;
  const f = v => Number(v ?? 0).toFixed(4), opaco = !(mat.metalness > .5) && mat.name !== 'cedro', bagna = BAGNATO && mat.name === 'lastricato', scint = SCINTILLE && t.scint; if (opaco) conRuvido(mat);
  mat.onBeforeCompile = s => { s.uniforms.rumore3 = RUMORE3; if (opaco) ruvido(mat, s, .8); const aTerra = A_TERRA.has(mat.name); if (aTerra) Object.assign(s.uniforms, uTerra);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vPm; varying float vYl;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 q = vec4( transformed, 1. );
      #ifdef USE_INSTANCING
        q = instanceMatrix * q;
      #endif
      vPm = ( modelMatrix * q ).xyz; vYl = position.y; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vPm; varying float vYl;\n${RUMORE}\n${aTerra ? 'uniform sampler2D terraH; uniform vec4 terraR;' : ''}float sporcoM, macchiaM, acquaM = 0., pozzaM = 0.;${bagna ? BAGNO : ''}${scint ? FACCETTE : ''}`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        vec3 nM = normalize( ( vec4( normalize( vNormal ), 0. ) * viewMatrix ).xyz ); float muroM = 1. - smoothstep( .3, .8, abs( nM.y ) );
        macchiaM = N3( vPm * .11 ) * .5 + N3( vPm * .43 + 7. ) * .3 + N3( vPm * 1.9 + 3. ) * .2;
        diffuseColor.rgb *= 1. + ${f(t.macchie)} * 1.9 * ( macchiaM - .5 );
        diffuseColor.rgb *= mix( vec3( 1.03, 1., .95 ), vec3( .97, 1., 1.05 ), N3( vPm * .27 + 19. ) );
        float lungoM = dot( vPm.xz, vec2( nM.z, -nM.x ) );
        float colaM = smoothstep( .50, .86, N3( vec3( lungoM * 2.3, vPm.y * .22, 2. ) ) * .65 + N3( vec3( lungoM * 11., vPm.y * .4, 8. ) ) * .35 ) * muroM * smoothstep( 90., 20., length( vViewPosition ) ) * smoothstep( .42, .62, N3( vPm * vec3( .21, .35, .21 ) + 31. ) ) * smoothstep( .25, .65, macchiaM + .15 );
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( .60, .55, .49 ), colaM * ${f(t.colature)} * 1.7 );
        float polvM = ( muroM * step( -4., vYl ) * exp( -max( vYl, 0. ) * 1.15 ) + ( 1. - muroM ) * .45 * smoothstep( .4, .7, macchiaM ) ) * ${f(t.polvere)} * ( .55 + .9 * N3( vPm * 2.3 ) );
        diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .50, .39, .26 ) * ( .8 + .4 * macchiaM ), clamp( polvM, 0., .75 ) );
        ${aTerra ? `{ vec2 uT = ( vPm.xz + nM.xz * .6 - terraR.xy ) * terraR.zw; if ( uT.x > 0. && uT.y > 0. && uT.x < 1. && uT.y < 1. ) { float hT = vPm.y - texture2D( terraH, uT ).r; // fango schizzato dalla pioggia e polvere, a partire dal terreno vero davanti al muro
          if ( hT < 1.6 ) { float a = N3( vPm * .8 + 40. ), b = N3( vPm * 3.3 ), c = N3( vPm * 13. ), h = hT - ( a - .4 ) * .75 - ( b - .5 ) * .35 - ( c - .5 ) * .16, k = smoothstep( .62, -.08, h ) * muroM; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .335, .25, .155 ) * ( .72 + .5 * b ), k * .78 ); diffuseColor.rgb *= 1. - .30 * smoothstep( .35, -.05, hT ) * muroM; polvM = max( polvM, k * .6 ); } } }` : ''}
        ${t.verde ? `float verdeM = smoothstep( .58, .80, N3( vPm * 5. + 11. ) * .6 + macchiaM * .4 ) * ${f(t.verde)} * 2.; diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .13, .25, .19 ), verdeM );` : 'const float verdeM = 0.;'}
        sporcoM = clamp( polvM + colaM * ${f(Math.min(.4, (t.colature ?? 0) * 1.6))} + verdeM, 0., 1. );
        ${bagna ? `acquaM = bagnoM( vPm ) * step( .7, nM.y ); if ( acquaM > 0. ) { pozzaM = smoothstep( .58, .66, .5 + ( .5 - texture2D( roughnessMap, vMapUv ).b ) * .55 + ( N3( vPm * 1.1 + 30. ) * .7 + N3( vPm * 3.7 ) * .3 - .55 ) * .9 ) * smoothstep( .6, .9, acquaM ); diffuseColor.rgb *= mix( vec3( 1. ), vec3( .56, .53, .50 ), acquaM ); }` : ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = clamp( roughnessFactor * ( 1. + .55 * ( macchiaM - .5 ) ) + sporcoM * .25, .06, 1. );${bagna ? ' roughnessFactor = mix( mix( roughnessFactor, .34, acquaM * .8 ), .05, pozzaM );' : ''}`)
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>\nmetalnessFactor *= 1. - sporcoM * .8;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { float dM = length( vViewPosition ), kM = smoothstep( 16., 2., dM ) * ${f(t.grana)}; const vec2 eM = vec2( .35, 0. );
          if ( kM > .001 ) { vec3 p = vPm * 85.; float a = N3( p ); vec3 g = vec3( N3( p + eM.xyy ), N3( p + eM.yxy ), N3( p + eM.yyx ) ) - a; normal = normalize( normal - kM * 1.6 * ( mat3( viewMatrix ) * g ) ); diffuseColor.rgb *= 1. + ( a - .5 ) * kM * .9; }
          ${t.onda ? `vec3 p = vPm * 3.7; float a = N3( p ); vec3 g = vec3( N3( p + eM.xyy ), N3( p + eM.yxy ), N3( p + eM.yyx ) ) - a; normal = normalize( normal - ${f(t.onda)} * 4. * ( mat3( viewMatrix ) * g ) );` : ''}
          ${scint ? `{ float l = max( 0., log2( length( fwidth( vPm ) ) * 1.1 / .0009 ) ), i = floor( l ), a = ${f(scint)} * smoothstep( 7.5, 4., l ); if ( a > 0. ) { vec3 q = mix( faccetta( vPm, i ), faccetta( vPm, i + 1. ), l - i ) * a; normal = normalize( normal + mat3( viewMatrix ) * q ); roughnessFactor = sqrt( max( roughnessFactor * roughnessFactor - a * a * .25 * exp2( - 1.1 * l ), .0036 ) ); } }` : ''}
          ${bagna ? 'normal = normalize( mix( normal, normalize( vNormal ) * ( gl_FrontFacing ? 1. : - 1. ), pozzaM * .94 ) );' : ''} }`);
  };
  { const prima = mat.onBeforeCompile; mat.onBeforeCompile = s => { prima(s); // copie dello stesso modello (case, merli, cantonali): ognuna prende un altro pezzo della trama
    s.vertexShader = s.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
      #ifdef USE_INSTANCING
        { vec2 oU = fract( sin( vec2( dot( instanceMatrix[ 3 ].xyz, vec3( 12.9898, 4.1414, 78.233 ) ), dot( instanceMatrix[ 3 ].xyz, vec3( 39.346, 11.135, 83.155 ) ) ) ) * 437.5453 );
        vMapUv += oU;
        #ifdef USE_NORMALMAP
          vNormalMapUv += oU;
        #endif
        #ifdef USE_ROUGHNESSMAP
          vRoughnessMapUv += oU;
        #endif
        #ifdef USE_AOMAP
          vAoMapUv += oU;
        #endif
        }
      #endif`); }; }
  const rl = RILIEVO[mat.name], prima = mat.onBeforeCompile;
  if (rl) mat.onBeforeCompile = s => { prima(s); s.fragmentShader = s.fragmentShader.replace('void main() {', parallasse(rl, VARIA[mat.name]) + 'void main() {\n\trilievo();')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n#define vNormalMapUv uvP')
    .replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>\n\treflectedLight.directDiffuse *= soleP; reflectedLight.directSpecular *= soleP;'); };
  mat.customProgramCacheKey = () => 'inv_' + mat.name;
  return mat;
}
/** Fogliame: la luce attraversa le foglie e il cielo non vi si specchia. */
export function fogliame(mat, forza = .55) { fuoriSale(mat);
  mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', '#include <lights_fragment_begin>' + attraversa(forza, .25, [1.15, 1.1, .55], .2)); };
  mat.customProgramCacheKey = () => 'foglie' + forza; mat.envMapIntensity = .6; return mat;
}
