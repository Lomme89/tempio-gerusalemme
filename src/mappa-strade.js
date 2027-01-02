// Le strade non sono nastri posati sul terreno: sono terreno. Qui si disegna una mappa a 1 m (distanza dal bordo, selciato,
// distanza dal centro) che il materiale del terreno legge per consumare l'erba, battere la terra e far affiorare le pietre.
import * as THREE from 'three';
import { texture } from './materiali.js';
import { inPoligono, mura } from './pianta.js';
const X0 = -430, Z0 = -430, NX = 1390, NZ = 1740, K = .7;
export const MAPPA = { X0, Z0, NX, NZ };
export const DM = 4; // la distanza dal bordo si legge fra -DM e +DM metri
const vuota = new THREE.DataTexture(new Uint8Array([255, 0, 255, 255]), 1, 1); vuota.needsUpdate = true;
export const uStrade = { strade: { value: vuota }, stradeR: { value: new THREE.Vector4(X0, Z0, 1 / NX, 1 / NZ) }, sasC: { value: null }, sasA: { value: null } };
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Quanto selciato: vie maggiori tutte, vie minori a tratti, fuori le mura solo davanti alle porte. */
const PIETRA = { principale: 1, gradini: .85, via: .5, sentiero: 0 };
export function disegnaStrade(vie, nodi) {
  const N = NX * NZ, E = new Float32Array(N), G = new Float32Array(N), C = new Float32Array(N).fill(9), dm = new Float32Array(N).fill(1e9), gm = new Float32Array(N), innesto = p => nodi.some(n => Math.hypot(n.x - p[0], n.z - p[1]) < 2.5);
  for (const v of vie) { const n = v.p.length, tocchi = [], capo = [v.p[0], v.p[n - 1]].map(q => v.tipo !== 'via' || innesto(q)); let s = 0; const S = v.p.map((q, i) => s += i ? Math.hypot(q[0] - v.p[i - 1][0], q[1] - v.p[i - 1][1]) : 0), L = s;
    // Una via cieca si perde stringendosi fra le case; un sentiero parte selciato dalla porta e dopo pochi passi è terra
    const largo = u => v.w / 2 * (1 - .55 * (capo[0] ? 0 : sm(9, 0, u)) - .55 * (capo[1] ? 0 : sm(9, 0, L - u))), pietra = u => v.tipo === 'sentiero' ? .95 * sm(26, 6, u) * (inPoligono(v.p[0], mura) ? 1 : 0) : PIETRA[v.tipo], R = v.w / 2 + DM + 1;
    for (let i = 1; i < n; i++) { const [ax, az] = v.p[i - 1], dx = v.p[i][0] - ax, dz = v.p[i][1] - az, l2 = dx * dx + dz * dz || 1e-6;
      for (let b = Math.max(0, Math.floor(Math.min(az, az + dz) - R - Z0)); b <= Math.min(NZ - 1, Math.max(az, az + dz) + R - Z0); b++) for (let a = Math.max(0, Math.floor(Math.min(ax, ax + dx) - R - X0)); a <= Math.min(NX - 1, Math.max(ax, ax + dx) + R - X0); a++) {
        const x = X0 + a + .5 - ax, z = Z0 + b + .5 - az, t = Math.min(1, Math.max(0, (x * dx + z * dz) / l2)), c = Math.hypot(x - dx * t, z - dz * t); if (c > R) continue; const k = b * NX + a, u = S[i - 1] + (S[i] - S[i - 1]) * t, d = c - largo(u); if (dm[k] > 1e8) tocchi.push(k); if (d < dm[k]) { dm[k] = d; gm[k] = pietra(u); } if (c < C[k]) C[k] = c; } }
    for (const k of tocchi) { const w = Math.exp(-dm[k] / K); E[k] += w; G[k] += w * gm[k]; dm[k] = 1e9; } }
  // Unione morbida: agli incroci gli angoli si raccordano come li consumano i passi
  const o = new Uint8Array(N * 4); for (let k = 0; k < N; k++) { const d = E[k] ? -K * Math.log(E[k]) : 9; o[k * 4] = Math.max(0, Math.min(255, Math.round((d / DM * .5 + .5) * 255))); o[k * 4 + 1] = E[k] ? Math.round(G[k] / E[k] * 255) : 0; o[k * 4 + 2] = Math.min(255, Math.round(C[k] / 4 * 255)); o[k * 4 + 3] = 255; }
  const t = new THREE.DataTexture(o, NX, NZ); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; uStrade.strade.value = t;
}
/** Innesta le strade nel materiale del terreno. */
export function conStrade(mat) {
  const s0 = texture('acciottolato'); uStrade.sasC.value = s0.map; uStrade.sasA.value = s0.arm; mat.userData.altre = [...(mat.userData.altre ?? []), s0.map, s0.arm]; const prima = mat.onBeforeCompile;
  mat.onBeforeCompile = s => { prima(s); Object.assign(s.uniforms, uStrade); const f = (a, b) => { if (!s.fragmentShader.includes(a)) throw new Error('strade: manca ' + a); s.fragmentShader = s.fragmentShader.replace(a, b); };
    f('varying float vErba;', 'varying float vErba; uniform sampler2D strade, sasC, sasA; uniform vec4 stradeR; float piedeS = 9., dSt = 9., kSt = 0., kSas = 0., hSt = 0.;');
    f('#include <color_fragment>', `{ vec2 uS = ( vPm.xz - stradeR.xy ) * stradeR.zw, uP = vPm.xz / 3.; vec2 gx = dFdx( uP ), gy = dFdy( uP ); vec4 mS = texture2D( strade, uS ); dSt = ( mS.r - .5 ) * ${(DM * 2).toFixed(1)};
      if ( dSt < 2.6 && uS.x > 0. && uS.y > 0. && uS.x < 1. && uS.y < 1. ) { float nA = N3( vPm * .43 + 7. ), nB = N3( vPm * 1.7 ), nC = N3( vPm * 6.5 + 2. ), cS = mS.b * 4., lonS = smoothstep( 25., 160., length( vViewPosition ) );
        dSt += ( nA - .5 ) * 1.3 + ( nB - .5 ) * .7 + ( nC - .5 ) * .35;
        // Due letture ruotate del selciato, scelte a chiazze: le pietre non si ripetono
        vec2 rP = mat2( .559, .829, -.829, .559 ) * uP + .41; mat2 mR = mat2( .559, .829, -.829, .559 ); bool alt = N3( vPm * .21 + 31. ) > .5; vec2 uu = alt ? rP : uP, g1 = alt ? mR * gx : gx, g2 = alt ? mR * gy : gy;
        vec3 pS = textureGrad( sasC, uu, g1, g2 ).rgb; float hP = textureGrad( sasA, uu, g1, g2 ).b;
        kSt = smoothstep( .75, -.55, dSt );
        // Terra battuta: la stessa del posto, più chiara e liscia dove passano i piedi, scura nei due solchi
        float passo = smoothstep( .15, -1., dSt ), solco = smoothstep( .30, .08, abs( cS - .62 + ( nA - .5 ) * .25 ) ) * passo * ( 1. - mS.g );
        vec3 tS = mix( vicinoT.rgb, vec3( .335, .245, .148 ), .45 + .25 * passo ) * ( .86 + .30 * nA ) * ( .93 + .14 * nC ) * mix( 1., 1.16, passo ) * ( 1. - .13 * solco );
        // Selciato: la pietra affiora dove è più alta della polvere, e si perde verso i bordi e nei tratti consumati
        float quanto = mS.g * 1.25 - .30 * smoothstep( .35, .75, N3( vPm * .13 + 50. ) ) - .75 * smoothstep( -.95, .25, dSt ) - .22 * nB, soglia = mix( .85, .12, clamp( quanto, 0., 1. ) );
        kSas = smoothstep( soglia - .05, soglia + .10, hP + .08 ) * step( .02, quanto ) * kSt; kSas = mix( kSas, clamp( quanto, 0., 1. ) * .62 * kSt, lonS );
        vec3 cS2 = mix( tS, pS * vec3( 1.02, .98, .90 ) * ( .85 + .3 * nA ), kSas );
        hSt = ( hP * kSas * .030 - .035 * solco ) * kSt + .010 * nC * kSt;
        diffuseColor.rgb = mix( diffuseColor.rgb, cS2 / mix( vec3( 1. ), max( vColor.rgb, .35 ), .75 ), kSt ); }
      // Ai piedi delle costruzioni: striscia di terra e calcinacci dal bordo irregolare, più scura proprio contro il muro
      piedeS = ( mS.a - .25 ) * ${(DM / .75).toFixed(3)}; if ( piedeS < 2.4 && uS.x > 0. && uS.y > 0. && uS.x < 1. && uS.y < 1. ) { float a = N3( vPm * .5 + 17. ), b = N3( vPm * 2.1 + 5. ), c = N3( vPm * 9. ), d = piedeS + ( a - .5 ) * 1.7 + ( b - .5 ) * .9 + ( c - .5 ) * .4, k = smoothstep( 1.25, .15, d ) * ( 1. - kSt );
        vec3 t = mix( vicinoT.rgb, vec3( .36, .275, .175 ), .5 ) * ( .74 + .34 * b + .22 * c ); t = mix( t, vec3( .52, .45, .34 ), smoothstep( .64, .78, c * .6 + b * .4 ) * .7 );
        diffuseColor.rgb = mix( diffuseColor.rgb, t / mix( vec3( 1. ), max( vColor.rgb, .35 ), .75 ), k * .85 ); diffuseColor.rgb *= 1. - .34 * smoothstep( .75, -.1, piedeS + ( b - .5 ) * .5 ); hSt += .016 * ( b * .5 + c * .5 ) * k; } }\n#include <color_fragment>`);
    f('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, mix( .96, .74, kSas ), kSt );');
    f('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      if ( length( vViewPosition ) < 90. ) { vec3 sx = dFdx( - vViewPosition ), sy = dFdy( - vViewPosition ), r1 = cross( sy, normal ), r2 = cross( normal, sx ); float dt = dot( sx, r1 ); vec3 gd = sign( dt ) * ( dFdx( hSt ) * r1 + dFdy( hSt ) * r2 ) * smoothstep( 90., 30., length( vViewPosition ) ); normal = normalize( abs( dt ) * normal - gd ); }`); };
  return mat;
}
