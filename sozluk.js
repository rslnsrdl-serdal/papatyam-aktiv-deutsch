'use strict';
const $=s=>document.querySelector(s), query=$('#query'), status=$('#status'), results=$('#results'), more=$('#more'), form=$('form');
const fold=x=>String(x??'').toLowerCase().replace(/ß/g,'ss').replace(/ı/g,'i').normalize('NFD').replace(/\p{M}/gu,'').replace(/\s+/g,' ').trim();
const shard=x=>/^[a-z]/.test(fold(x))?fold(x)[0]:'_';
const deKey=x=>fold(x).replace(/^(der|die|das|dem|den|des|ein|eine|einen|einem|einer|eines) +(?=\S)/,'');
const nf=new Intl.NumberFormat('tr-TR');
const N=16, base='./sozluk-data/', ver='?v=1', memory=new Map(), samplePhrases={de:['Vorschlag','Häuser','ging','Abnahme','Dehnungsfuge'],tr:['öneri','ev','teşekkür etmek','şantiye']};
const example={
 'Vorschlag':['Wir besprechen den Vorschlag morgen.','Öneriyi yarın görüşüyoruz.'],
 'Abnahme':['Die Abnahme findet am Freitag statt.','İşin resmî kabulü cuma günü yapılacak.'],
 'Dehnungsfuge':['Die Dehnungsfuge muss frei bleiben.','Genleşme derzi boş kalmalı.'],
 'Haus':['Vor dem Haus steht ein Baum.','Evin önünde bir ağaç var.'],
 'gehen':['Ich gehe jetzt nach Hause.','Şimdi eve gidiyorum.']
};
let saved={}; try{saved=JSON.parse(localStorage.getItem('papatyam-sozluk-saved-v1')||'{}')||{};if(Array.isArray(saved)||typeof saved!=='object')saved={}}catch{}
let mode='de', current=[], shown=0, generation=0, timer=0;
const el=(tag,txt,cls)=>{const a=document.createElement(tag);if(txt)a.textContent=txt;if(cls)a.className=cls;return a};
const list=x=>Array.isArray(x)?x.filter(Boolean):x?[x]:[];
const unique=x=>[...new Set(x)];
const text=x=>unique(list(x)).join(' · ');
function link(label,href,external){const a=el('a',label);a.href=href;if(external){a.target='_blank';a.rel='noopener noreferrer'}return a;}
function button(label,fn,cls){const b=el('button',label,cls);b.type='button';b.addEventListener('click',fn);return b;}
function file(name,optional=false){
 if(!memory.has(name)){
  const request=(async()=>{
   const compressed=name!=='meta';
   const response=await fetch(base+name+(compressed?'.json.gz':'.json')+ver);
   if(response.status===404&&optional)return [];
   if(!response.ok)throw Error('HTTP '+response.status);
   if(!compressed||response.headers.get('content-encoding')?.includes('gzip'))return response.json();
   if(!globalThis.DecompressionStream)throw Error('Sıkıştırılmış veri desteği yok');
   return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  })().catch(error=>{memory.delete(name);throw error});
  memory.set(name,request);
 }
 return memory.get(name);
}
const direct=e=>unique([...list(e.o),...list(e.t)]), indirect=e=>list(e.x);
const article=e=>unique([e.a,...list(e.h).map(row=>row[1])].flatMap(list).filter(Boolean)).join(' / ');
function addArtikel(e, art, btn){
 const key='papatyam-artikel-import-v1', wordKey=art+'|'+e.w;
 let items={};try{items=JSON.parse(localStorage.getItem(key))||{};if(Array.isArray(items)||typeof items!=='object')items={}}catch{}
 const meaning=direct(e).join(' · ')||indirect(e).map(x=>'≈ '+x).join(' · ');
 items[wordKey]={a:art,w:e.w,p:text(e.p),g:text(e.g),tr:meaning};
 try{localStorage.setItem(key,JSON.stringify(items));btn.textContent='Atölyede aç';btn.onclick=null;status.textContent=art+' '+e.w+' Artikel Atölyesi’ne eklendi.';btn.addEventListener('click',()=>{location.href='artikel.html?tab=words&q='+encodeURIComponent(e.w)},{once:true});return true}
 catch{status.textContent='Atölyeye eklenemedi. Tarayıcıda depolama izni gerekebilir.';return false}
}
const posLabel={noun:'isim',verb:'fiil',adj:'sıfat',adjective:'sıfat',adv:'zarf',adverb:'zarf',prep:'edat',preposition:'edat',pron:'zamir',pronoun:'zamir',conj:'bağlaç',conjunction:'bağlaç',phrase:'ifade'};
function weight(e,q,raw){
 const k=fold(e.w);
 if(k===q)return (e.w.toLowerCase()===raw.toLowerCase()?0:2)+(direct(e).length?0:1);
 if(e.alias||list(e.f).some(x=>fold(x)===q))return 5+(direct(e).length?0:1);
 if(k.startsWith(q))return 10+(direct(e).length?0:2);
 if(e.reverse)return 3;
 return 40;
}
function dedup(items){
 const keys=new Set();
 return items.filter(e=>{const key=e.w+'\0'+text(e.a)+'\0'+text(e.p)+'\0'+text(e.t);if(keys.has(key))return false;keys.add(key);return true});
}
function aliases(items,q){
 return items.filter(x=>Array.isArray(x)&&x[0]===q&&x[1]).slice(0,30).map(x=>x[1]);
}
async function resolveWords(words){
 const pools=await Promise.all(unique(words.map(shard)).map(x=>file('de-'+x,true)));
 const set=new Set(words);return pools.flat().filter(x=>set.has(x.w));
}
async function search(raw){
 const q=mode==='de'?deKey(raw):fold(raw);
 if(mode==='saved')return Object.values(saved).filter(e=>!q||fold(e.w).includes(q)||fold(text(e.t)).includes(q)).sort((a,b)=>a.w.localeCompare(b.w,'de'));
 if(!q)return [];
 if(mode==='tr'){
  const pairs=await file('tr-'+shard(q),true);
  const hits=pairs.filter(r=>r[0]===q||r[0].startsWith(q)).sort((a,b)=>Number(b[0]===q)-Number(a[0]===q)||a[0].localeCompare(b[0],'tr')||a[2].localeCompare(b[2],'de')).slice(0,100);
  const words=unique(hits.map(r=>r[2])), entries=await resolveWords(words), mappings=new Map();
  for(const [,label,w] of hits){if(!mappings.has(w))mappings.set(w,[]);mappings.get(w).push(label)}
  return dedup(words.flatMap(w=>entries.filter(e=>e.w===w).map(e=>({...e,reverse:unique(mappings.get(w))}))));
 }
 const s=shard(q);
 const [entries, idx]=await Promise.all([file('de-'+s,true),file('inf-'+s,true)]);
 const wordPart=raw.trim().replace(/^(der|die|das|dem|den|des|ein|eine|einen|einem|einer|eines) +/i,'');
 const native=entries.filter(e=>fold(e.w).startsWith(q)||list(e.f).some(x=>fold(x)===q));
 const fromIndex=(await resolveWords(unique(aliases(idx,q)))).map(e=>({...e,alias:fold(e.w)!==q}));
 return dedup([...native,...fromIndex]).sort((a,b)=>weight(a,q,wordPart)-weight(b,q,wordPart)||a.w.length-b.w.length||a.w.localeCompare(b.w,'de')).slice(0,200);
}
function speak(e){
 if(!globalThis.speechSynthesis||!globalThis.SpeechSynthesisUtterance){status.textContent='Bu tarayıcı sesli okumayı desteklemiyor.';return}
 const a=article(e).split(/[·/, ]+/)[0], u=new SpeechSynthesisUtterance((/^(der|die|das)$/.test(a)?a+' ':'')+e.w);
 u.lang='de-DE';u.rate=.88;const voices=speechSynthesis.getVoices();const v=voices.find(x=>x.lang.toLowerCase().replace('_','-')==='de-de'&&x.localService);
 if(v)u.voice=v;else if(!voices.some(x=>x.lang.toLowerCase().startsWith('de'))&&voices.length){status.textContent='Cihazda Almanca ses bulunamadı.';return}
 u.onerror=evt=>{if(!['interrupted','canceled'].includes(evt.error))status.textContent='Telaffuz oynatılamadı. Cihazın Almanca ses ayarını kontrol et.'};
 speechSynthesis.cancel();speechSynthesis.speak(u);
}
function card(e){
 const box=el('article'), top=el('div',null,'cardtop'), h=el('h3'), art=article(e);
 h.lang='de';if(art)h.append(el('span',art+' ','article'));h.append(document.createTextNode(e.w));top.append(h);
 const actions=el('div',null,'actions'), key=e.w+'|'+art+'|'+text(e.k);
 actions.append(button('Dinle',()=>speak(e)));
 const star=button(saved[key]?'★':'☆',()=>{
  const was=Boolean(saved[key]);
  if(was)delete saved[key];else saved[key]={...e,reverse:undefined,alias:undefined};
  try{localStorage.setItem('papatyam-sozluk-saved-v1',JSON.stringify(saved))}catch{status.textContent='Tarayıcı yer açmadı; bu değişiklik yalnızca oturum boyunca saklanacak.'}
  star.textContent=was?'☆':'★';star.setAttribute('aria-pressed',String(!was));
  if(mode==='saved'&&was)run();
 });
 star.setAttribute('aria-pressed',String(Boolean(saved[key])));star.setAttribute('aria-label',e.w+' kelimeyi kaydet');actions.append(star);top.append(actions);box.append(top);
 const meta=el('div',null,'meta');
 const pos=unique([...list(e.k),...list(e.h).map(x=>x[0])]).map(x=>posLabel[x]||x).filter(Boolean);
 if(pos.length)meta.append(el('span',pos.join(' · ')));
 for(const [label,x] of [['Çoğul',text(e.p)||text(list(e.h).map(r=>r[3]))],['Genitiv',text(e.g)||text(list(e.h).map(r=>r[2]))],['IPA',text(e.i)]]){
  if(x)meta.append(el('span',label+': '+x));
 }
 if(e.alias)meta.append(el('span','İlgili sözlük maddesi'));
 if(meta.childElementCount)box.append(meta);
 const heads=list(e.h).filter(x=>x[1]);
 if(unique(heads.map(x=>x[1])).length>1){
  const d=el('details',null,'secondary');d.append(el('summary','Artikellere göre çekim'));
  const options=el('ul');
  for(const [,a,g,p] of heads){
   const label=e.w==='Band'?({der:'cilt',die:'müzik grubu',das:'şerit, kurdele; bağ'})[a]:'';
   const fmt=v=>String(v||'').replace(/\s+or\s+/g,' / ');
   options.append(el('li',[a+' '+e.w,label,g?'Genitiv: '+fmt(g):'',p?'Çoğul: '+fmt(p):''].filter(Boolean).join(' · ')));
  }
  d.append(options);box.append(d);
 }
 if(list(e.o).length)box.append(el('p','PAPATYAM notu: '+e.o.join(' · '),'sample'));
 const s=list(e.s).filter(row=>Array.isArray(row)&&row[0]);
 if(e.reverse?.length)box.append(el('p','Eşleşen Türkçe: '+e.reverse.slice(0,6).join(' · '),'secondary'));
 if(s.length||direct(e).length){
  const meanings=el('ul'), used=new Set();
  for(const [tr,de] of s.slice(0,20)){const li=el('li',tr);if(de){const sep=el('span',' ('+de+')','secondary');sep.lang='de';li.append(sep)}meanings.append(li);for(const t of tr.split(/[;,]/g))used.add(fold(t));}
  const rest=direct(e).filter(x=>!used.has(fold(x)));
  if(rest.length){for(const x of (s.length?[rest.slice(0,25).join(' · ')]:rest.slice(0,20)))meanings.append(el('li',x))}
  box.append(meanings);
 }
 if(indirect(e).length){const d=el('details',null,'secondary');d.append(el('summary','≈ Dolaylı Türkçe eşleşmeler'),el('p',indirect(e).slice(0,25).join(' · ')));if(!s.length&&!direct(e).length)d.open=true;box.append(d)}
 if(!s.length&&!direct(e).length&&!indirect(e).length){
  box.append(el('p','Türkçe karşılık veri kaynağında yok.','secondary'));
  if(list(e.d).length){const defs=el('ul',null,'secondary');defs.lang='de';for(const d of e.d)defs.append(el('li',d));box.append(defs)}
 }
 if(example[e.w]){const snippet=el('p',null,'sample'), de=el('span',example[e.w][0]);de.lang='de';snippet.append(de,el('br'),el('span',example[e.w][1],'secondary'));box.append(snippet)}
 if(/^(der|die|das)$/.test(art)&&!e.w.includes('|')){
  const entryButton=el('button','Artikel Atölyesi’ne ekle');entryButton.type='button';
  entryButton.addEventListener('click',function add(){if(addArtikel(e,art,entryButton))entryButton.removeEventListener('click',add)});
  box.append(entryButton);
 }
 const links=el('div',null,'cardlinks'), keyUrl=encodeURIComponent(e.w.replace(/ /g,'_'));
 links.append(link('DE Wiktionary ↗','https://de.wiktionary.org/wiki/'+keyUrl,true),link('TR Wiktionary ↗','https://tr.wiktionary.org/wiki/'+keyUrl,true),link('EN Wiktionary ↗','https://en.wiktionary.org/wiki/'+keyUrl+'#German',true));box.append(links);return box;
}
function renderMore(){
 const chunk=current.slice(shown,shown+N);results.append(...chunk.map(card));shown+=chunk.length;
 more.hidden=shown>=current.length;
}
async function run(){
 const id=++generation,raw=query.value.trim(), thisMode=mode;
 if(!raw&&thisMode!=='saved'){results.replaceChildren();more.hidden=true;status.textContent='Başlamak için bir kelime yaz veya yukarıdaki örneklerden birine dokun.';return}
 if(thisMode!=='saved'){status.textContent='Aranıyor…';results.replaceChildren();more.hidden=true}
 try{
  const entries=await search(raw);if(id!==generation)return;
  current=entries;shown=0;results.replaceChildren();
  if(!entries.length){
   status.textContent=thisMode==='saved'?'Bu aramada kayıtlı kelime yok.':'Sonuç bulunamadı. Kelimenin yalın hâlini veya diğer arama yönünü dene.';
  }else{
   status.textContent=(entries.length>=200?'İlk ':'')+nf.format(entries.length)+' madde'+(thisMode==='saved'?' · Bu tarayıcıda kayıtlı':'');
  }
  renderMore();
 }catch(e){if(id===generation){status.textContent='Sözlük verileri yüklenemedi. Bağlantını kontrol edip Ara’ya tekrar dokun.';console.error(e)}}
}
function select(k){
 mode=k;
 for(const b of document.querySelectorAll('.mode')){const on=b.dataset.mode===k;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on))}
 query.placeholder=({de:'Örn. der Vorschlag, Häuser, gehen',tr:'Örn. öneri, ev, şantiye',saved:'Kaydettiklerinde ara'})[k];
 $('#samples').replaceChildren(...(samplePhrases[k]||[]).map(w=>button(w,()=>{query.value=w;run()})));
 run();
}
query.addEventListener('input',()=>{clearTimeout(timer);generation++;timer=setTimeout(run,170)});
form.addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);query.blur();run()});
more.addEventListener('click',renderMore);
document.querySelectorAll('.mode').forEach(b=>b.addEventListener('click',()=>{clearTimeout(timer);if(b.dataset.mode==='saved')query.value='';select(b.dataset.mode)}));
const params=new URLSearchParams(location.search);
if(params.has('q'))query.value=params.get('q').slice(0,100);
select(params.get('lang')==='tr'?'tr':'de');
file('meta').then(m=>{
 if(m.count)$('#coverage').textContent=nf.format(m.count)+' Almanca madde'+(m.articles?' · '+nf.format(m.articles)+' artikelli madde':'')+(m.tr?' · '+nf.format(m.tr)+' Türkçe karşılığı olan madde':'')+'. Kapsam kaynakta bulunan biçimlerle sınırlıdır.';
}).catch(()=>{});

