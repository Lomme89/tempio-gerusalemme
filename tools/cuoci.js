// Fotografa i modelli iscritti in src/impostori.js coi loro materiali veri. La usa scripts/impostori.mjs nella pagina aperta con ?cuoci.
import * as THREE from 'three'; import { daCuocere, direzione, base, LATO } from '/src/impostori.js';
const SS = 2, LATI = { piante: 128, persone: 128, arredi: 64, animali: 64 };
export const elenco = () => [...daCuocere].map(([n, v]) => [n, v.tipo]);
const fine = `
  { vec3 nO = transpose( mat3( viewMatrix ) ) * normal; float hO = ( 2. - ( .01 / raggioC + gl_FragCoord.z * ( 4. - .01 / raggioC ) ) );
    vec3 cO = clamp( diffuseColor.rgb, 0., 1. ); cO = mix( cO * 12.92, 1.055 * pow( max( cO, vec3( 1e-4 ) ), vec3( 1. / 2.4 ) ) - .055, step( .0031308, cO ) );
    float aO = 1.;
    #ifdef USE_AOMAP
      aO = ( texture2D( aoMap, vAoMapUv ).r - 1. ) * aoMapIntensity + 1.;
    #endif
    gl_FragColor = modoC < .5 ? vec4( cO, 1. ) : modoC < 1.5 ? vec4( nO * .5 + .5, clamp( hO * .5 + .5, 0., 1. ) ) : vec4( materiaC.x > 1.5 ? materiaC.yzw : vec3( roughnessFactor, aO, materiaC.y ), 1. ); }
}`;
const un = { modoC: { value: 0 }, raggioC: { value: 1 } };
function copia(m, id, persona) { const c = m.clone(), t = persona ? [2, +(id === 1), +(id === 2), +(id === 3)] : [1, +(id === 4), 0, 0]; c.defines = { ...m.defines }; delete c.defines.SFUMA; c.side = THREE.DoubleSide; c.envMap = null;
  c.onBeforeCompile = (s, r) => { m.onBeforeCompile.call(m, s, r); Object.assign(s.uniforms, un, { materiaC: { value: new THREE.Vector4(...t) } }); const f = 'uniform float modoC, raggioC; uniform vec4 materiaC;\n' + s.fragmentShader, k = f.lastIndexOf('}'); s.fragmentShader = f.slice(0, k) + fine; };
  c.customProgramCacheKey = () => m.customProgramCacheKey() + 'cuoci'; return c; }
export function cuoci(n) {
  const { tipo, parti } = daCuocere.get(n), r = window.app.renderer, T = LATI[tipo], L = T * LATO, W = L * SS, s = new THREE.Scene(), v = new THREE.Vector3(), box = new THREE.Box3(), l = parti.map(([g, m, id]) => { const h = g.clone(); for (const k of Object.keys(h.attributes)) if (h.attributes[k].isInstancedBufferAttribute) h.deleteAttribute(k);
    if (m.name === 'stoffa') for (const [k, w] of [['riga', 4], ['lembo', 3]]) h.setAttribute(k, new THREE.BufferAttribute(new Float32Array(h.attributes.position.count * w), w)); h.computeBoundingBox(); box.union(h.boundingBox); const o = new THREE.Mesh(h, copia(m, id, tipo === 'persone')); o.frustumCulled = false; s.add(o); return o; });
  if (tipo === 'piante') box.min.y = Math.max(box.min.y, -.15); const c = box.getCenter(new THREE.Vector3()); let R = 0;
  for (const o of l) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) R = Math.max(R, v.fromBufferAttribute(p, i).distanceTo(c)); } R *= 1.02; un.raggioC.value = R;
  const cam = new THREE.OrthographicCamera(-R, R, R, -R, .01, R * 4), rt = new THREE.WebGLRenderTarget(W, W, { colorSpace: THREE.NoColorSpace }), out = [], px = [], prima = [r.autoClear, r.shadowMap.autoUpdate]; r.autoClear = false; r.setClearColor(0, 0); cam.matrixAutoUpdate = false;
  for (const modo of [0, 1, 2]) { un.modoC.value = modo; r.setRenderTarget(rt); rt.scissorTest = false; rt.viewport.set(0, 0, W, W); r.setRenderTarget(rt); r.clear(); rt.scissorTest = true;
    for (let j = 0; j < LATO; j++) for (let i = 0; i < LATO; i++) { const d = direzione(i, j), [x, y] = base(d), t = T * SS; cam.matrix.makeBasis(x, y, d).setPosition(v.copy(c).addScaledVector(d, R * 2)); cam.matrixWorldNeedsUpdate = true; rt.viewport.set(i * t, j * t, t, t); rt.scissor.set(i * t, j * t, t, t); r.setRenderTarget(rt); r.render(s, cam); }
    const b = new Uint8Array(W * W * 4); r.readRenderTargetPixels(rt, 0, 0, W, W, b); px.push(b); }
  // Media 2x2 dei soli pixel pieni; quanti sono diventa la sagoma. Poi i vuoti prendono i valori dei vicini, dentro la loro veduta
  const sag = new Uint8Array(L * L), pieni = px.map(() => new Uint8Array(L * L * 4)); for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const q = y * L + x; let k = 0; const a = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]; for (let u = 0; u < SS; u++) for (let w = 0; w < SS; w++) { const i = ((y * SS + u) * W + x * SS + w) * 4; if (!px[0][i + 3]) continue; k++; for (let m = 0; m < 3; m++) for (let e = 0; e < 4; e++) a[m * 4 + e] += px[m][i + e]; } sag[q] = k * 255 / (SS * SS); if (k) for (let m = 0; m < 3; m++) for (let e = 0; e < 4; e++) pieni[m][q * 4 + e] = a[m * 4 + e] / k; }
  let vivi = Uint8Array.from(sag, a => +(a > 0)); for (let giro = 0; giro < T / 4; giro++) { const nuovi = vivi.slice(); let cambia = false; for (let y = 0; y < L; y++) for (let x = 0; x < L; x++) { const q = y * L + x; if (vivi[q]) continue; let k = 0; const vic = []; if (x % T) vic.push(q - 1); if (x % T < T - 1) vic.push(q + 1); if (y % T) vic.push(q - L); if (y % T < T - 1) vic.push(q + L); const a = new Float32Array(12); for (const w of vic) if (vivi[w]) { k++; for (let m = 0; m < 3; m++) for (let e = 0; e < 4; e++) a[m * 4 + e] += pieni[m][w * 4 + e]; } if (k) { for (let m = 0; m < 3; m++) for (let e = 0; e < 4; e++) pieni[m][q * 4 + e] = a[m * 4 + e] / k; nuovi[q] = 1; cambia = true; } } vivi = nuovi; if (!cambia) break; }
  for (let q = 0; q < L * L; q++) { pieni[0][q * 4 + 3] = sag[q]; if (!vivi[q]) pieni[1][q * 4 + 3] = 128; }
  // Le materie bastano a metà risoluzione, tranne nelle persone: lì separano le tinte delle stoffe
  for (let q = 3; q < pieni[2].length; q += 4) pieni[2][q] = 255;
  const H = L / 2, mat = new Uint8Array(H * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < H; x++) for (let e = 0; e < 4; e++) { let a = 0; for (const [u, w] of [[0, 0], [0, 1], [1, 0], [1, 1]]) a += pieni[2][((y * 2 + u) * L + x * 2 + w) * 4 + e]; mat[(y * H + x) * 4 + e] = e === 3 ? 255 : a / 4; }
  rt.dispose(); for (const o of l) { o.geometry.dispose(); o.material.dispose(); } r.setRenderTarget(null); [r.autoClear, r.shadowMap.autoUpdate] = prima;
  const b64 = a => { let t = ''; for (let i = 0; i < a.length; i += 32768) t += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(t); };
  return { sfera: [c.x, c.y, c.z, R].map(v => +v.toFixed(4)), lato: L, img: [pieni[0], pieni[1], tipo === 'persone' ? pieni[2] : mat].map(b64) };
}
