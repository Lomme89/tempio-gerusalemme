"""Toglie dai GLB delle persone la maglia del pelo: capelli e barbe stanno nei file .pelo (capelli.py). togli_pelo.py <file.glb...>"""
import sys, json, struct
for f in sys.argv[1:]:
    b = open(f, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; j = json.loads(b[20:20 + n]); bn = b[28 + n:]; via = {i for i, m in enumerate(j['meshes']) if m['name'].split('.')[0] == 'pelo'}
    if not via: print(f, 'già fatto'); continue
    nv = {i for i, q in enumerate(j['nodes']) if q.get('mesh') in via}; assert not any('children' in j['nodes'][i] for i in nv)
    mn = {o: k for k, o in enumerate(i for i in range(len(j['nodes'])) if i not in nv)}; mm = {o: k for k, o in enumerate(i for i in range(len(j['meshes'])) if i not in via)}; j['nodes'] = [q for i, q in enumerate(j['nodes']) if i not in nv]; j['meshes'] = [q for i, q in enumerate(j['meshes']) if i not in via]
    for q in j['nodes']:
        if 'mesh' in q: q['mesh'] = mm[q['mesh']]
        if 'children' in q: q['children'] = [mn[c] for c in q['children'] if c in mn]
    for s in j['scenes']: s['nodes'] = [mn[c] for c in s['nodes'] if c in mn]
    rif = [(d, k) for m in j['meshes'] for p in m['primitives'] for d in [p['attributes'], *p.get('targets', [])] for k in d] + [(p, 'indices') for m in j['meshes'] for p in m['primitives'] if 'indices' in p]
    us = sorted({d[k] for d, k in rif}); ma = {o: k for k, o in enumerate(us)}
    for d, k in rif: d[k] = ma[d[k]]
    j['accessors'] = [j['accessors'][i] for i in us]; assert not any('sparse' in a for a in j['accessors']); vs = sorted({a['bufferView'] for a in j['accessors']}); mv = {o: k for k, o in enumerate(vs)}
    for a in j['accessors']: a['bufferView'] = mv[a['bufferView']]
    out = b''; j['bufferViews'] = [j['bufferViews'][i] for i in vs]
    for v in j['bufferViews']:
        e = v.get('extensions', {}).get('EXT_meshopt_compression', v); assert e['buffer'] == 0; o = e.get('byteOffset', 0); out += b'\0' * (-len(out) % 4); e['byteOffset'] = len(out); out += bn[o:o + e['byteLength']]
    out += b'\0' * (-len(out) % 4); j['buffers'][0]['byteLength'] = len(out); t = json.dumps(j, separators=(',', ':')).encode(); t += b' ' * (-len(t) % 4)
    open(f, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(t) + len(out)) + struct.pack('<I', len(t)) + b'JSON' + t + struct.pack('<I', len(out)) + b'BIN\0' + out); print(f.split('/')[-1], len(b) // 1024, '->', (28 + len(t) + len(out)) // 1024, 'KB')
