"""Reproduce the recorded Autobrane comparison with Python 3 and NumPy.

python measure.py /path/to/xenobrane/index.html
Optionally refresh the focal row with --cache /path/to/analysis/platos_key
"""
from pathlib import Path
import argparse, base64, hashlib, json
import numpy as np

ROOT = Path(__file__).resolve().parent
def rows(x):
    return x / np.maximum(1e-8, np.linalg.norm(x, axis=-1, keepdims=True))

def centered(x):
    x = rows(x.astype('float64'))
    return rows(x - x.mean(axis=0))

def focal(cache):
    ids = [304, 285, 434, 283, 310, 388, 455, 545, 218]
    labels = ['Newtonian gravitation', 'Orbital mechanics', 'Universal gravitation',
              'Gravity pulls things down', 'General relativity', 'First and second laws',
              'Orbital vocabulary', 'Finding exoplanets', 'Magnetism']
    with np.load(cache / 'xenobrane_7fam_1000_atlas_81.npz') as a:
        state = a['h_braid_core'][a['steps'].tolist().index(80000)]
        model = centered(state)[ids]
        ref = centered(a['Z_xenobrane'])[ids]
    return [dict(id=i, name=n, model=float(m), reference=float(r), delta=float(m-r))
            for i,n,m,r in zip(ids, labels, model @ model[0], ref @ ref[0])]

def load(viewer):
    with open(viewer, encoding='utf8') as f:
        payload = next(line for line in f if line.startswith('const D = '))[10:].strip().rstrip(';')
    return json.loads(payload), hashlib.sha256(payload.encode()).hexdigest()

def unpack(value):
    return np.frombuffer(base64.b64decode(value), dtype='i1').astype(float) / 127

def scores(d, track, n, mode, beta, atlas):
    raw = unpack(track['z' + mode + '_b64']).reshape(-1, n, d['kDim']).astype('f').astype(float)
    z = np.empty_like(raw)
    # WebGL export keeps arrays at float32 boundaries. Arithmetic uses JS doubles.
    for i in range(n):
        v = (1-beta)*raw[:,i] + beta*z[:,i-1] if i else raw[:,i]
        z[:,i] = (v.astype('f').astype(float) / np.linalg.norm(v,axis=-1,keepdims=True)).astype('f')
    # sampleZ64 normalizes again, even at an integer layer and word position.
    z = rows(z).astype('f').astype(float)
    return (z @ atlas.T).astype('f')

def compare(a, b):
    winner = (a.argmax(-1) == b.argmax(-1))
    ka, kb = (np.argsort(-x, axis=-1, kind="stable")[..., :10] for x in (a,b))
    shared = (ka[..., :, None] == kb[..., None, :]).any(-1).sum(-1)
    return dict(matches=int(winner.sum()), n=int(winner.size), shared10=int(shared.sum()),
                by_layer=winner.sum(1).tolist(), by_layer_shared10=shared.sum(1).tolist())

def analyze(viewer, cache=None):
    d, sha = load(viewer)
    sp = next(s for s in d['species'] if s['id']=='nemochonk')
    atlas = unpack(d['uXenoPack']).reshape(-1, d['kDim']) * d['uScale']
    atlas = atlas.astype("f").astype(float)
    names = d['c_names']
    event = names.index('Event horizon')
    out = dict(sha256=sha, blocks=sp['layers'], prompts=[], event_id=event)
    for prompt,track in zip(d['prompts'], sp['prompts']):
        assert track['id']==prompt['id']
        n = len(prompt['words'])
        entry = dict(prompt=prompt['id'], words=n)
        for beta in (0.0, 0.45):
            a,b = [scores(d, track, n, m, beta, atlas) for m in ('Cum','Inst')]
            entry[str(beta)] = compare(a,b)
        out['prompts'].append(entry)
        if prompt['id']=='hawking':
            assert prompt['words'][13]=='horizon'
            out['words']=prompt['words']
            for name,values in [('cumulative',a),('instant',b)]:
                out[name] = dict(event=values[:,:,event].astype(float).round(7).tolist(),
                    peaks=[dict(id=int(s.argmax()), title=names[s.argmax()], score=float(s.max()),
                                event_rank=int((s>s[event]).sum()+1)) for s in values[:,13]])
    for beta in ('0.0','0.45'):
        out[beta] = {k:np.sum([p[beta][k] for p in out['prompts']],axis=0).tolist()
                     for k in out['prompts'][0][beta]}
    if cache:
        (ROOT/'focal.json').write_text(json.dumps(focal(cache),ensure_ascii=False,indent=2)+'\n')
    (ROOT/'replay.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
    print(out['0.0'],out['0.45'])

if __name__=='__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('viewer', type=Path)
    parser.add_argument('--cache', type=Path)
    args = parser.parse_args()
    analyze(args.viewer, args.cache)
