#!/usr/bin/env python3
"""Convert CC BY-SA 4.0 Kobo v2.0 data to PAPATYAM browser shards."""
import gzip, html, io, json, re, sys, unicodedata, zipfile
from collections import defaultdict, Counter
from pathlib import Path
src,out=sys.argv[1:3]
z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()) if src=='-' else src)
def fold(s):
    return ''.join(c for c in unicodedata.normalize("NFD",s.lower().replace("ß","ss").replace("ı","i")) if not unicodedata.combining(c))
def bucket(s):
    x=fold(s)[:1]
    return x if re.fullmatch('[a-z]',x) else '_'
def clean(s):
    return ' '.join(html.unescape(re.sub('<[^>]*>',' ',s)).split())
def unique(xs):
    return list(dict.fromkeys(xs))
def translation(x):
    return x and 1<len(x)<250 and not any(c in x for c in '<>\uFFFD')
byword={}
inf=defaultdict(set)
rev=defaultdict(set)
stats=Counter()
de=defaultdict(list)
aliases=defaultdict(set)
for f in z.namelist():
    if not f.endswith('.html'): continue
    raw=z.read(f)
    if raw[:2]==b'\x1f\x8b': raw=gzip.decompress(raw)
    for entry in re.findall(r'<w>(.*?)</w>',raw.decode(),re.S):
        head=re.search(r'<a name="([^"]+)"\s*/?>',entry)
        if not head: continue
        w=html.unescape(head[1])
        for v in re.findall(r'<variant name="([^"]+)"\s*/?>',entry):
            aliases[w].add(html.unescape(v))
        if w in byword: continue
        body=entry.split('</var>',1)[-1] if '</var>' in entry else entry.split('</p>',1)[-1]
        turkey,split,gram=body.partition('<hr/><p><b>English</b></p>')
        if not split: gram=body; turkey=''
        t=[]; x=[]; senses=[]
        for term,context in re.findall(r'<li><b>(.*?)</b>(?:<br/><i>(.*?)</i>)?</li>',turkey):
            term,context=clean(term),clean(context)
            if translation(term):
                senses.append([term,context])
                t.extend(re.split(r',\s+',term))
        for ls in re.findall(r'<ul>(.*?)</ul>',turkey):
            for value in re.findall(r'<li>(.*?)</li>',ls):
                value=clean(value)
                if translation(value): t.append(value)
        for ls in re.findall(r'<p>≈ (.*?)</p>',turkey):
            x.extend(clean(v) for v in re.findall(r'<b>(.*?)</b>',ls))
        heads=[]
        for k,r in re.findall(r'<p><i>(.*?)</i>(.*?)</p>',gram):
            a=re.search(r'·\s*<b>(der|die|das)</b>',r)
            plain=re.sub(r'\([^()]*\)(?=\s+[^)]*\))','',clean(r))
            p=re.search(r'\bplural (.+?)(?=, (?:diminutive|feminine|masculine|genitive)|\)|$)',plain)
            g=re.search(r'\bgenitive (.+?)(?=, (?:diminutive|feminine|masculine|plural)|\)|$)',plain)
            heads.append(tuple([clean(k),a[1] if a else '',g[1] if g else '',p[1] if p else '']))
        rec={'w':w}
        heads=unique(heads)
        if heads:
            k,a,g,p=next((v for v in heads if v[1]),heads[0])
            rec.update({q:v for q,v in [('k',k),('a',a),('g',g),('p',p)] if v})
            if len(heads)>1: rec['h']=heads
        t=unique(v.strip() for v in t if translation(v.strip()))
        x=unique(v for v in x if translation(v) and v not in t)
        if t: rec['t']=t
        if x: rec['x']=x
        if senses: rec['s']=senses
        if not (t or x):
            if not heads or not any('Deutsch' in v for v in [gram]): continue
            gl=[]
            for li in re.findall(r'<li>(.*?)</li>',gram):
                v=clean(li.split('<br/>')[0])
                if v: gl.append(v)
            if gl: rec['d']=unique(gl)[:5]
            else: continue
        byword[w]=rec
for w,r in byword.items():
    de[bucket(w)].append(r)
    for v in sorted(aliases.get(w,())):
        fv=fold(v)
        if fv!=fold(w) and re.fullmatch(r"[\w'’ -]+",v):
            inf[bucket(fv)].add((fv,w))
    for v in r.get('t',[]):
        f=fold(v)
        if 1<len(v)<100 and not re.search(r'[.;,()\[\]]',v):
            rev[bucket(f)].add((f,v,w))
    stats.update(['count'])
    if r.get('a'): stats.update(['articles'])
    if r.get('k') in {'noun','Substantiv'}: stats.update(['nouns'])
    if r.get('p'): stats.update(['plurals'])
    if r.get('t'): stats.update(['direct'])
    if r.get('x'): stats.update(['indirect'])
    if r.get('t') or r.get('x'): stats.update(['tr'])
    if r.get('d'): stats.update(['deOnly'])
stats.update({'reverse':sum(map(len,rev.values())),'inflections':sum(map(len,inf.values()))})
stats=dict(stats,license='CC BY-SA 4.0',version='Kobo v2.0',source='https://github.com/muratbilge/kobo-german-dictionaries/releases/tag/v2.0')
if out != '-':
    folder=Path(out); folder.mkdir(parents=True,exist_ok=True)
    for typ, d in [('de',de),('tr',rev),('inf',inf)]:
        for c in 'abcdefghijklmnopqrstuvwxyz_':
            rows=sorted(d[c],key=(lambda r:(fold(r['w']),r['w'])) if typ=='de' else None)
            (folder/f'{typ}-{c}.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    (folder/'meta.json').write_text(json.dumps(stats,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(stats,ensure_ascii=False))
for w in ('Haus','Gleis','Vorschlag','Band','gehen','Zweifel','Abnahme','Dehnungsfuge'):
    print(w,json.dumps({k:v for k,v in byword.get(w,{}).items() if k!='s'},ensure_ascii=False))
print('häusern→Haus',('hausern','Haus') in inf['h'],'ev→Haus',('ev','ev','Haus') in rev['e'])
