#!/usr/bin/env python3
"""Add original PAPATYAM teaching entries and gzip all dictionary shards."""
import gzip, json, re, sys, unicodedata
from pathlib import Path
root=Path(sys.argv[1])
def fold(s):
    return ''.join(c for c in unicodedata.normalize('NFD',s.lower().replace('ß','ss').replace('ı','i')) if not unicodedata.combining(c)).strip()
def shard(s):
    c=fold(s)[:1]
    return c if re.fullmatch('[a-z]',c) else '_'
def read(p): return json.loads(p.read_text(encoding='utf-8'))
def save(p, data): p.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
de={c:read(root/f'de-{c}.json') for c in 'abcdefghijklmnopqrstuvwxyz_'}
tr={c:{tuple(r) for r in read(root/f'tr-{c}.json')} for c in de}
inf={c:{tuple(r) for r in read(root/f'inf-{c}.json')} for c in de}
for line in Path(__file__).with_name('sozluk-ekler.tsv').read_text(encoding='utf8').splitlines():
    w,a,p,g,terms=line.split('\t')
    items=de[shard(w)]
    rec=next((x for x in items if x['w']==w),None)
    if not rec:
        rec={'w':w}; items.append(rec)
    rec.update({'a':a,'k':'noun','g':g,'o':terms.split('|')})
    if p: rec['p']=p
    for term in rec['o']:
        tr[shard(term)].add((fold(term),term,w))
    for f in (p,g):
        if f and fold(f)!=fold(w):
            inf[shard(f)].add((fold(f),w))
for key,tables in [('de',de),('tr',tr),('inf',inf)]:
    for c,rows in tables.items():
        p=root/f'{key}-{c}.json'
        save(p,sorted(rows,key=(lambda x:(fold(x['w']),x['w'])) if key=='de' else None))
        p.with_suffix('.json.gz').write_bytes(gzip.compress(p.read_bytes(),compresslevel=9,mtime=0))
m=read(root/'meta.json')
items=[a for r in de.values() for a in r]
for k, test in {'count':lambda x:True,'articles':lambda x:x.get('a'),'nouns':lambda x:x.get('k') in {'noun','Substantiv'},'plurals':lambda x:x.get('p'),'direct':lambda x:x.get('t') or x.get('o'),'indirect':lambda x:x.get('x'),'tr':lambda x:x.get('t') or x.get('x') or x.get('o'),'deOnly':lambda x:not(x.get('o') or x.get('t') or x.get('x')),'originalNotes':lambda x:x.get('o')}.items():
    m[k]=sum(bool(test(x)) for x in items)
m['reverse']=sum(map(len,tr.values()))
m['inflections']=sum(map(len,inf.values()))
save(root/'meta.json',m)
print(m)
