// Pelo corto degli animali visti da vicino: gusci e pinne (Lengyel, Praun, Finkelstein, Hoppe, "Real-Time Fur over Arbitrary Surfaces", 2001).
// Gusci: copie della pelle spinte in fuori e pettinate, bucate dove non c'è un pelo. Pinne: le ciocche già nel modello, che rompono la sagoma.
// Riflesso lungo il pelo: Kajiya e Kay, 1989. La lunghezza sta nell'alfa dei vertici (1 = 8 cm), scritta da tools/blender/animali.py.
import * as THREE from 'three';
import { texture } from './materiali.js';
const LATO = 512, tele = {}, tocco = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches, N = tocco || new URLSearchParams(location.search).has('leggero') ? 6 : 14;
export const PELOSI = new Set(['capra', 'capra_nera', 'capra_bianca', 'becco', 'pecora', 'pecora_b', 'pecora_giace', 'montone', 'agnello', 'asino', 'asino_b', 'asinello', 'mulo', 'cavallo', 'dromedario', 'dromedario_giace', 'bue', 'cane', 'cane_giace']), FINO = tocco ? 7 : 11;
export const PELAME = [2.62, 2.46, 2.24]; // i colori nei vertici sono dimezzati; la materia di Patina è grigia, qui si scalda
/** Altezza di ogni pelo (rosso) e suo tono (verde): coni sparsi, più alti al centro delle ciocche; per la lana riccioli. */
function tela(lana) {
  return tele[lana] ??= (() => {
    const d = new Uint8Array(LATO * LATO * 4); let sm = lana ? 77 : 31; const r = () => (sm = sm * 16807 % 2147483647) / 2147483647, ciuffi = Array.from({ length: lana ? 420 : 260 }, () => [r() * LATO, r() * LATO, .45 + .55 * r()]), giro = a => a - Math.round(a / LATO) * LATO;
    for (let i = 0; i < (lana ? 15000 : 11000); i++) {
      let x = r() * LATO, y = r() * LATO, m = 1e9, alto = 1, cx = 0, cy = 0; for (const [a, b, h] of ciuffi) { const u = giro(x - a), v = giro(y - b), q = u * u + v * v; if (q < m) { m = q; alto = h; cx = u; cy = v; } }
      const l = Math.sqrt(m), R = lana ? 15 : 22; if (lana) { const a = l * .22, c = Math.cos(a), s = Math.sin(a), u = cx * c - cy * s - cx, v = cx * s + cy * c - cy; x += u * .5; y += v * .5; } else { x -= cx * .25; y -= cy * .25; }
      const h = Math.min(1, alto * (1.12 - .55 * Math.min(1, l / R)) * (.72 + .4 * r())), t = 90 + r() * 165, w = lana ? 2.6 : 2.1;
      for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const q = Math.hypot(k, j) / w; if (q > 1) continue; const o = (((y + j) & LATO - 1) * LATO + ((x + k) & LATO - 1)) * 4, z = 255 * h * (1 - q * .55); if (z > d[o]) { d[o] = z; d[o + 1] = t; } }
    }
    const x = new THREE.DataTexture(d, LATO, LATO); x.wrapS = x.wrapT = THREE.RepeatWrapping; x.magFilter = THREE.LinearFilter; x.minFilter = THREE.LinearMipmapLinearFilter; x.generateMipmaps = true; x.anisotropy = 4; x.needsUpdate = true; return x;
  })();
}
const fatti = {};
/** h = 0: la pelle sotto il pelo, scurita; altrimenti il guscio a quell'altezza. */
function guscio(n, h) {
  return fatti[n + h] ??= (() => {
    const { map, normalMap, arm } = texture(n), pelle = !h, m = new THREE.MeshStandardMaterial({ map, vertexColors: true, color: new THREE.Color(...PELAME), side: pelle ? THREE.DoubleSide : THREE.FrontSide, roughness: 1, name: n, ...(pelle ? { normalMap, aoMap: arm, roughnessMap: arm } : {}) }), u = { altoPelo: { value: h }, telaPelo: { value: tela(n === 'vello') } };
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, u); const f = (a, b, v = 'fragmentShader') => { if (!s[v].includes(a)) throw new Error('pelo: manca ' + a); s[v] = s[v].replace(a, b); };
      f('#include <common>', '#include <common>\nuniform float altoPelo; varying float vPelo; varying vec2 vTela; varying vec3 vVerso;', 'vertexShader');
      f('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 nP = normalize( objectNormal ), gP = vec3( 0., -.8, -.6 ); gP -= nP * dot( gP, nP ); // pettinato all'indietro e in giù
    float dP = distance( ( modelMatrix * instanceMatrix * vec4( 0., .5, 0., 1. ) ).xyz, cameraPosition ); vPelo = color.a * ( 1. - smoothstep( ${(FINO * .45).toFixed(1)}, ${(FINO * .72).toFixed(1)}, dP ) ); vTela = uv * 2.;
    vec3 tP = nP * ( 1. - .45 * altoPelo ) + gP * ( .35 + 1.5 * altoPelo ); transformed += ( nP * altoPelo * ( 1. - .25 * altoPelo ) + gP * altoPelo * ( .35 + .75 * altoPelo ) ) * vPelo * ${n === 'vello' ? '.064' : '.08'}; vVerso = ( viewMatrix * modelMatrix * instanceMatrix * vec4( tP, 0. ) ).xyz; }`, 'vertexShader');
      f('#include <common>', '#include <common>\nuniform float altoPelo; uniform sampler2D telaPelo; varying float vPelo; varying vec2 vTela; varying vec3 vVerso; float tonoP = .5;');
      f('#include <color_fragment>', `#include <color_fragment>
  { float ceP = smoothstep( .0, .03, vPelo ); ${pelle ? 'diffuseColor.rgb *= mix( 1., .80, ceP );' : 'vec2 qP = texture2D( telaPelo, vTela ).rg; if ( vPelo < .004 || qP.r < altoPelo ) discard; tonoP = qP.g; diffuseColor.rgb *= mix( 1., ( .84 + .48 * altoPelo ) * ( .72 + .56 * tonoP ), ceP );'} }`);
      f('#include <lights_physical_pars_fragment>', `#include <lights_physical_pars_fragment>
void riflessoPelo( const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight ) {
  RE_Direct_Physical( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  vec3 T = normalize( vVerso + geometryNormal * ( tonoP - .5 ) * .5 ); float tH = dot( T, normalize( directLight.direction + geometryViewDir ) ), sH = sqrt( max( 0., 1. - tH * tH ) ), k = saturate( dot( geometryNormal, directLight.direction ) * 2. + .3 ) * smoothstep( .0, .05, vPelo ) * altoPelo;
  reflectedLight.directSpecular += directLight.color * k * ( ${n === 'vello' ? '.006 * pow( sH, 12. )' : '.020 * pow( sH, 70. )'} + material.diffuseColor * ${n === 'vello' ? '.05' : '.10'} * pow( sH, 14. ) );
}
#undef RE_Direct
#define RE_Direct riflessoPelo`);
    };
    m.customProgramCacheKey = () => 'pelo' + n + pelle; return m;
  })();
}
/** Da [geometria, materiale, opzioni] della versione piena alle parti con il pelo, guscio esterno per primo così il resto si scarta. */
export function conPelo(parti) {
  const out = []; for (const [g, m, o] of parti) { const c = g.attributes.color; if (!/^(manto|vello)$/.test(m.name) || c?.itemSize !== 4) { out.push([g, m, o]); continue; }
    const I = g.index.array, t = []; for (let i = 0; i < I.length; i += 3) if (c.getW(I[i]) > .012 && c.getW(I[i + 1]) > .012 && c.getW(I[i + 2]) > .012) t.push(I[i], I[i + 1], I[i + 2]);
    const q = new THREE.BufferGeometry(); for (const k in g.attributes) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(I.constructor.from(t), 1)); q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox;
    for (let k = N; k > 0; k--) out.push([q, guscio(m.name, k / (N + .6)), { ...o, ombra: false }]); out.push([g, guscio(m.name, 0), o]); } return out;
}
