'use strict';
(() => {
const STORE='papatyam-artikel-v1', IMPORT='papatyam-artikel-import-v1', DICT='papatyam-sozluk-saved-v1';
const screen=document.querySelector('#screen'), notice=document.querySelector('#notice');
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fold=x=>String(x??'').toLowerCase().replace(/ß/g,'ss').replace(/ı/g,'i').normalize('NFD').replace(/\p{M}/gu,'').trim();
const normalize=x=>String(x??'').normalize('NFC').trim().replace(/^die\s+/i,'').replace(/\s+/g,' ').toLocaleLowerCase('de');
const get=(key, fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback}catch{return fallback}};
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const today=()=>new Date().toLocaleDateString('sv-SE');
const MS=86400000, fmt=new Intl.NumberFormat('tr-TR');
const core=window.ARTIKEL_DECK||[], validArts=['der','die','das'];
const CASES={Nominativ:['der','die','das','die'],Akkusativ:['den','die','das','die'],Dativ:['dem','der','dem','den'],Genitiv:['des','der','des','der']};
const caseTR={Nominativ:'yalın hâl',Akkusativ:'-i hâli',Dativ:'-e hâli',Genitiv:'aitlik / -in hâli'};
const modes={article:['Artikel','der / die / das'],plural:['Çoğul','Çoğulu yazarak hatırla'],case:['Kasus','Dört hâlde doğru artikel'],cloze:['Cümle','Bağlamda artikel seç'],card:['Hafıza kartı','Türkçeden Almancaya'],mixed:['Karışık','Artikel, çoğul, kasus, cümle']};
const bands=['Hepsi','A1–A2','B1–B2','B2–C1','Sözlük'];
const categories=[...new Set(core.map(w=>w.category)),'Sözlükten eklenenler'];
const state0={reviews:{},favorites:{},days:{},mode:'mixed',scope:'due',category:'Hepsi',level:'Hepsi',size:12,target:12};
const loaded=object(get(STORE,{}));let state={...state0,...loaded,reviews:object(loaded.reviews),favorites:object(loaded.favorites),days:object(loaded.days)};
if(!modes[state.mode])state.mode='mixed';
if(!['due','new','all','mistakes','favorites'].includes(state.scope))state.scope='due';
if(!['Hepsi',...categories].includes(state.category))state.category='Hepsi';
if(!bands.includes(state.level))state.level='Hepsi';
if(![10,12,20,30].includes(Number(state.size)))state.size=12;
if(![10,12,20,30].includes(Number(state.target)))state.target=12;
let imports=object(get(IMPORT,{})), pool=[], byId=new Map(), tab='today', session=null, wordFilter='all', wordCategory='Hepsi', wordSearch='', wordLimit=24;
function announce(text){notice.hidden=!text;notice.textContent=text}
function save(){try{localStorage.setItem(STORE,JSON.stringify(state));return true}catch{announce('Tarayıcıya kaydedilemedi. Bu oturumdaki ilerleme kalıcı olmayabilir.');return false}}
function refreshPool(){
 const seen=new Set(core.map(w=>w.a+'|'+w.w));
 const extra=[];
 for(const raw of Object.values(imports)){
  if(!raw||typeof raw.w!=='string'||!validArts.includes(raw.a)||!raw.w.trim()||raw.w.includes('|'))continue;
  const w=raw.w.trim().slice(0,120), k=raw.a+'|'+w;if(seen.has(k))continue;seen.add(k);
  extra.push({id:'dict:'+raw.a+':'+w,w,a:raw.a,p:String(raw.p||'').slice(0,180),g:String(raw.g||'').slice(0,180),tr:String(raw.tr||'').slice(0,300),de:'',t:'',category:'Sözlükten eklenenler',level:'Sözlük',source:'dict'});
 }
 pool=[...core,...extra];byId=new Map(pool.map(w=>[w.id,w]));
}
refreshPool();
const importedFromFavorite=e=>{
 if(!e||typeof e.w!=='string')return null;
 const heads=Array.isArray(e.h)?e.h.map(v=>Array.isArray(v)?v[1]:''):[];
 const arts=[...new Set([e.a,...heads].filter(Boolean))];
 if(arts.length!==1||!validArts.includes(arts[0]))return null;
 const list=v=>Array.isArray(v)?v.filter(x=>typeof x==='string'):typeof v==='string'?[v]:[];
 const direct=[...list(e.o),...list(e.t)].join(' · ');
 return {w:e.w,a:arts[0],p:list(e.p).join(' / '),g:list(e.g).join(' / '),tr:direct||list(e.x).map(x=>'≈ '+x).join(' · ')};
};
function importFavorites(){
 let n=0,ambiguous=0;
 for(const e of Object.values(object(get(DICT,{})))){
  const w=importedFromFavorite(e);if(!w){ambiguous++;continue}
  const k=w.a+'|'+w.w;
  if(!imports[k]&&!core.some(x=>x.a===w.a&&x.w===w.w)){imports[k]=w;n++}
 }
 try{localStorage.setItem(IMPORT,JSON.stringify(imports))}catch{announce('Kelime listesi tarayıcıda saklanamadı.');refreshPool();renderWords();return}
 refreshPool();renderWords();announce(n+' yeni kelime eklendi.'+(ambiguous?' '+ambiguous+' madde tek ve kesin artikel taşımadığı için atlandı.':''));
}
const activeReviews=()=>Object.entries(state.reviews).filter(([k,r])=>r&&byId.has(k.split('|')[0]));
const key=(id,skill)=>id+'|'+skill;
const record=(w,skill)=>state.reviews[key(w.id,skill)];
const skillList=w=>['article',...(w.source==='core'&&w.p?['plural']:[]),'case',...(w.de&&new RegExp('^'+w.a+' ','i').test(w.de)?['cloze']:[]),...(w.tr?['card']:[])];
function countDue(){return activeReviews().filter(([,r])=>Number(r.due)<=Date.now()).length}
function learnedCount(){return new Set(activeReviews().filter(([,r])=>r.correct>0).map(([k])=>k.split('|')[0])).size}
function errorCount(){return activeReviews().filter(([,r])=>r.lastCorrect===false).length}
function daily(){return Number(state.days[today()]?.attempts)||0}
function statTotal(){return activeReviews().reduce((s,[,r])=>({attempts:s.attempts+(Number(r.attempts)||0),correct:s.correct+(Number(r.correct)||0)}),{attempts:0,correct:0})}
function accuracy(){const m=statTotal();return m.attempts?Math.round(m.correct*100/m.attempts):0}
function metric(n,name){return '<div class="metric"><strong>'+esc(n)+'</strong><span>'+esc(name)+'</span></div>'}
function bar(n,max){return '<div class="progress-track" role="progressbar" aria-valuemin="0" aria-valuemax="'+max+'" aria-valuenow="'+Math.min(n,max)+'"><span style="width:'+Math.min(100,Math.max(0,n/max*100))+'%"></span></div>'}
function options(vals,now){return vals.map(v=>'<option value="'+esc(Array.isArray(v)?v[0]:v)+'" '+(String(Array.isArray(v)?v[0]:v)===String(now)?'selected':'')+'>'+esc(Array.isArray(v)?v[1]:v)+'</option>').join('')}
function gender(w){return '<span class="gender '+w.a+'">'+w.a+'</span>'}
function filterPool(){return pool.filter(w=>(state.category==='Hepsi'||w.category===state.category)&&(state.level==='Hepsi'||w.level===state.level))}
function chooseTab(name){if(!['today','words','rules','progress'].includes(name))return;tab=name;session=null;announce('');render();window.scrollTo({top:0,behavior:'auto'})}
function updateTabs(){document.querySelectorAll('[data-tab]').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)))}
function render(){updateTabs();if(session){renderSession();return}if(tab==='today')renderToday();if(tab==='words')renderWords();if(tab==='rules')renderRules();if(tab==='progress')renderProgress()}
function renderToday(){
 const scopeNames=[['due','Bugünkü tekrar + yeni'],['new','Henüz çalışılmamış'],['all','Tüm uygun kelimeler'],['mistakes','Hata defterim'],['favorites','Favorilerim']];
 screen.innerHTML='<div class="metrics">'+metric(countDue(),'Tekrarı gelen beceri')+metric(learnedCount()+' / '+pool.length,'Doğru çalışılan kelime')+metric(accuracy()+'%','Genel doğruluk')+'</div><div class="grid"><section class="panel"><h2>Bugünkü hedef</h2><p class="muted">'+daily()+' / '+state.target+' cevap</p>'+bar(daily(),state.target)+'<p class="small">'+(daily()>=state.target?'Bugünkü hedef tamamlandı. Harika!':'Önce zamanı gelenleri, sonra yeni kelimeleri çalış.')+'</p><label class="label" for="target">Günlük hedef</label><select id="target">'+options([10,12,20,30],state.target)+'</select><button class="primary wide" data-action="quick">Günlük çalışmayı başlat</button></section><section class="panel"><h2>Kelime bankası</h2><p class="muted">180 özgün ders kelimesi ve sözlükten eklediğin maddeler.</p><div class="article-pills">'+validArts.map(a=>'<span class="gender '+a+'">'+a+' '+pool.filter(w=>w.a===a).length+'</span>').join('')+'</div><button class="secondary wide" data-nav="words">Kelime kartlarını incele</button><a class="small" href="sozluk.html" style="display:inline-block;margin-top:12px">Tam sözlüğü aç</a></section></div><h2 class="section-title">Kendi antrenmanını seç</h2><section class="panel"><div class="mode-grid">'+Object.entries(modes).map(([m,[title,desc]])=>'<button class="secondary '+(state.mode===m?'active':'')+'" data-mode="'+m+'" aria-pressed="'+(state.mode===m)+'">'+esc(title)+'<span>'+esc(desc)+'</span></button>').join('')+'</div><div class="split"><div><label class="label" for="category">Konu</label><select id="category">'+options(['Hepsi',...categories],state.category)+'</select></div><div><label class="label" for="level">Önerilen düzey</label><select id="level">'+options(bands,state.level)+'</select></div><div><label class="label" for="scope">Kelime seçimi</label><select id="scope">'+options(scopeNames,state.scope)+'</select></div><div><label class="label" for="size">Soru sayısı</label><select id="size">'+options([10,12,20,30],state.size)+'</select></div></div><button class="primary wide" data-action="start">Antrenmanı başlat</button><p class="small muted" style="margin-top:12px">Tekrar aralıkları: yanlışsa 10 dakika; doğruysa 1, 3, 7, 14, 30 ve 60 gün. Her beceri ayrı takip edilir.</p></section>';
}
const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
function start(quick=false){
 const mode=quick?'mixed':state.mode,scope=quick?'due':state.scope,limit=quick?Number(state.target):Number(state.size);
 const candidates=[];
 for(const w of (quick?pool:filterPool())){
  if(scope==='favorites'&&!state.favorites[w.id])continue;
  let skills=skillList(w);
  if(mode==='mixed')skills=skills.filter(x=>x!=='card'||scope==='mistakes');else skills=skills.filter(x=>x===mode);
  for(const skill of skills){
   const r=record(w,skill), due=r&&Number(r.due)<=Date.now();
   if(scope==='due'&&r&&!due)continue;
   if(scope==='new'&&r)continue;
   if(scope==='mistakes'&&r?.lastCorrect!==false)continue;
   candidates.push({w,skill,r,priority:scope==='due'?(r?(r.lastCorrect===false?0:1):2):0});
  }
 }
 if(!candidates.length){announce('Bu seçimde çalışılacak soru yok. Konuyu veya kelime seçimini değiştir; zamanı gelmeyenler için “Tüm uygun kelimeler” kullan.');return}
 // Prefer one skill per word; within the same priority, mix topics and skills.
 const ordered=shuffle(candidates).sort((a,b)=>a.priority-b.priority);
 let selected=[],used=new Set();
 for(const x of ordered){if(used.has(x.w.id))continue;selected.push(x);used.add(x.w.id);if(selected.length===limit)break}
 if(selected.length<limit){const seen=new Set(selected.map(x=>key(x.w.id,x.skill)));for(const x of ordered){if(!seen.has(key(x.w.id,x.skill))){selected.push(x);if(selected.length===limit)break}}}
 session={questions:selected.map(makeQuestion),i:0,correct:0,results:[],answered:false,flipped:false,choice:''};tab='today';announce('');render();window.scrollTo({top:0,behavior:'auto'});
}
function makeQuestion({w,skill}){
 const q={w,skill,answer:w.a,choices:validArts,prompt:'Bu kelimenin artikeli nedir?',label:w.w};
 if(skill==='plural'){q.answer=w.p;q.choices=[];q.prompt='Bu ismin çoğulunu yaz.';q.label=w.a+' '+w.w}
 if(skill==='case'){
  const c=shuffle(Object.keys(CASES))[0],plural=w.source==='core'&&w.p&&Math.random()<.25;
  q.caseName=c;q.isPlural=!!plural;q.label=plural?w.p:w.w;
  q.answer=CASES[c][plural?3:validArts.indexOf(w.a)];
  q.prompt=c+' · '+caseTR[c]+' · '+(plural?'çoğul':'tekil')+' belirli artikel';
  q.choices=shuffle([...new Set(Object.values(CASES).flat())].filter(a=>a!==q.answer)).slice(0,3).concat(q.answer).sort((a,b)=>['der','die','das','den','dem','des'].indexOf(a)-['der','die','das','den','dem','des'].indexOf(b));
 }
 if(skill==='cloze'){q.prompt='Cümlede boş bırakılan artikeli seç.';q.label=w.de.replace(new RegExp('^'+w.a+' ','i'),'___ ')}
 if(skill==='card'){q.prompt='Almanca kelimeyi, artikeli ve çoğuluyla hatırla.';q.label=w.tr;q.choices=[]}
 return q;
}
function ruleHint(w){
 const u=w.w;
 if(u.endsWith('ung')&&w.a==='die')return 'İsim yapan -ung eki genellikle die alır: die Entscheidung.';
 if(/(heit|keit|schaft|ion|tät|ik)$/.test(u)&&w.a==='die')return 'Bu tür soyut isim sonları çoğunlukla die ile kullanılır.';
 if(/(chen|lein)$/.test(u)&&w.a==='das')return 'Küçültme eki -chen / -lein: das.';
 if(/(ment|um)$/.test(u)&&w.a==='das')return 'Yabancı kökenli bu sonlar sıkça das alır; istisnalar vardır.';
 if(/(ismus|ling)$/.test(u)&&w.a==='der')return 'Bu sonlar çoğunlukla der ile kullanılır.';
 if(/(leiter|arbeiter|fahrer|meister)$/.test(u)&&w.a==='der')return 'Erkek kişi/meslek adı ve son bileşen burada der alır.';
 if(u==='Band')return 'Band birden çok artikelle kullanılabilir. Burada bağ/şerit anlamındaki das Band çalışılıyor.';
 return 'Kelimeyi artikel ve çoğuluyla bir bütün olarak tekrar et.';
}
function wordDetails(w){
 return '<p lang="de"><b>'+gender(w)+' '+esc(w.w)+'</b>'+(w.p?' · Plural: <b>die '+esc(w.p)+'</b>':w.noPlural?' · Genellikle çoğulsuz':'')+'</p>'+(w.tr?'<p>'+esc(w.tr)+'</p>':'')+(w.de?'<p lang="de">'+esc(w.de)+'</p><p class="small muted">'+esc(w.t)+'</p>':'')+'<p class="small">'+esc(ruleHint(w))+'</p>';
}
function showPronunciation(text){
 if(!('speechSynthesis' in window)||!window.SpeechSynthesisUtterance){announce('Bu tarayıcı Almanca seslendirmeyi desteklemiyor.');return}
 const voices=speechSynthesis.getVoices(),de=voices.filter(v=>v.lang.toLowerCase().startsWith('de'));
 if(voices.length&&!de.length){announce('Cihazında Almanca ses yok. Sistem ses ayarlarından Almanca ses yükleyebilirsin.');return}
 const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=.86;
 const v=de.find(v=>v.localService&&v.lang.toLowerCase()==='de-de')||de.find(v=>v.localService)||de[0];if(v)u.voice=v;
 u.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))announce('Almanca ses oynatılamadı. Cihazın ses ayarlarını kontrol et.')};
 speechSynthesis.cancel();speechSynthesis.speak(u);
}
function pronounce(w,sentence=false){showPronunciation(sentence&&w.de?w.de:w.a+' '+w.w)}
function pluralCorrect(q,answer){
 const alts={'Visum':['Visa','Visen'],'Planum':['Plana','Planums'],'Aufwand':['Aufwände','Aufwendungen'],'Potenzial':['Potenziale','Potentiale'],'Risiko':['Risiken','Risikos']};
 return [q.answer,...(alts[q.w.w]||[])].some(a=>normalize(a)===normalize(answer));
}
function answer(value){
 if(!session||session.answered||session.i>=session.questions.length)return;
 const q=session.questions[session.i];
 if(q.skill==='card'&&!session.flipped)return;
 if(q.skill==='plural'&&!String(value).trim()){announce('Önce çoğul biçimini yaz veya “Bilmiyorum” seç.');return}
 announce('');
 const correct=q.skill==='card'?value==='known':q.skill==='plural'?value!=='__unknown__'&&pluralCorrect(q,value):value===q.answer;
 const k=key(q.w.id,q.skill),old=object(state.reviews[k]),streak=correct?(Number(old.streak)||0)+1:0;
 const schedule=[1,3,7,14,30,60], gap=correct?schedule[Math.min(streak-1,schedule.length-1)]*MS:10*60000;
 state.reviews[k]={attempts:(Number(old.attempts)||0)+1,correct:(Number(old.correct)||0)+Number(correct),streak,due:Date.now()+gap,lastCorrect:correct,last:Date.now()};
 const d=object(state.days[today()]);state.days[today()]={attempts:(Number(d.attempts)||0)+1,correct:(Number(d.correct)||0)+Number(correct)};save();
 session.answered=true;session.choice=value;session.lastCorrect=correct;session.correct+=Number(correct);session.results.push({q,correct,value});renderSession();
}
function renderSession(){
 const s=session;
 if(s.i>=s.questions.length){
  const n=s.questions.length,miss=s.results.filter(x=>!x.correct);
  screen.innerHTML='<section class="panel quiz"><h2>Antrenman tamamlandı!</h2><div class="metrics">'+metric(s.correct+' / '+n,'Doğru')+metric(Math.round(100*s.correct/n)+'%','Başarı')+metric(daily(),'Bugünkü cevap')+'</div>'+bar(s.correct,n)+'<p>İlerleme kaydedildi. Yanlış cevapların tekrar zamanı 10 dakika sonra gelir.</p>'+(miss.length?'<h3 style="margin-top:20px">Tekrar etmen gerekenler</h3>'+miss.map(x=>'<div class="notice"><b>'+gender(x.q.w)+' '+esc(x.q.w.w)+'</b> · '+esc(modes[x.q.skill][0])+'<p class="small">'+esc(x.q.w.tr||'')+' · Doğru: '+esc(x.q.skill==='card'?x.q.w.a+' '+x.q.w.w:x.q.answer)+'</p></div>').join(''):'<p>Tüm soruları doğru yanıtladın!</p>')+'<div class="row"><button class="primary" data-action="home">Yeni çalışma</button><button class="secondary" data-nav="progress">İlerlemeyi aç</button></div></section>';return;
 }
 const q=s.questions[s.i],w=q.w;
 let input='';
 if(q.skill==='card'){
  input=s.flipped?'<div class="response">'+wordDetails(w)+'</div><div class="choice-grid"><button class="secondary plural-choice" data-answer="again" '+(s.answered?'disabled':'')+'>Tekrar et</button><button class="primary plural-choice" data-answer="known" '+(s.answered?'disabled':'')+'>Bildim</button></div>':'<button class="primary wide" data-action="flip">Cevabı göster</button>';
 }else if(q.skill==='plural'){
  input='<form id="pluralForm"><label for="pluralAnswer" class="label">Çoğul biçimi (die yazman gerekmiyor)</label><div class="searchline"><input id="pluralAnswer" name="answer" autocapitalize="words" autocomplete="off" spellcheck="false" placeholder="Çoğul biçimi…" value="'+esc(s.answered&&s.choice!=='__unknown__'?s.choice:'')+'" '+(s.answered?'disabled':'')+'><button type="submit" class="primary" '+(s.answered?'disabled':'')+'>Kontrol</button></div></form>'+(s.answered?'':'<button class="secondary" data-answer="__unknown__">Bilmiyorum</button>');
 }else {
  input='<div class="choice-grid">'+q.choices.map(a=>'<button class="'+(validArts.includes(a)?a:'secondary')+' '+(s.answered?(a===q.answer?'correct':a===s.choice?'wrong':''):'')+'" data-answer="'+a+'" '+(s.answered?'disabled':'')+'>'+a+'</button>').join('')+'</div>';
 }
 const explain=q.skill==='case'?' · '+q.caseName+' '+(q.isPlural?'çoğul':w.a+' '+w.w):'';
 screen.innerHTML='<section class="panel quiz"><div class="quiz-head"><span class="pill">'+esc(modes[q.skill][0])+' · '+esc(w.category)+'</span><button class="secondary compact" data-action="quit">Bitir</button></div>'+bar(s.i+Number(s.answered),s.questions.length)+'<div class="row small muted" style="justify-content:space-between"><span>Soru '+(s.i+1)+' / '+s.questions.length+'</span><span>'+s.correct+' doğru</span></div><div class="question-center"><div class="prompt">'+esc(q.prompt)+'</div><div class="word" lang="de">'+esc(q.label)+'</div>'+(q.skill!=='card'&&w.tr?'<p class="muted">'+esc(w.tr)+'</p>':'')+'</div>'+input+(s.answered?'<div class="response '+(s.lastCorrect?'':'bad')+'" role="status"><h3>'+(s.lastCorrect?'Doğru!':'Birlikte düzeltelim.')+'</h3>'+(q.skill!=='card'?'<p>Doğru cevap: <b>'+esc(q.answer)+'</b>'+esc(explain)+'</p>'+wordDetails(w):'<p>'+(s.lastCorrect?'Tekrar aralığı uzatıldı.':'Bu kart kısa süre sonra yeniden karşına çıkacak.')+'</p>')+'<div class="row"><button class="secondary" data-action="speak" data-id="'+esc(w.id)+'">Kelimeyi dinle</button>'+(w.de?'<button class="secondary" data-action="sentence" data-id="'+esc(w.id)+'">Cümleyi dinle</button>':'')+'<button class="secondary" data-action="favorite" data-id="'+esc(w.id)+'">'+(state.favorites[w.id]?'★ Favoride':'☆ Favoriye ekle')+'</button></div></div><button class="primary wide" data-action="next" id="next">'+(s.i+1===s.questions.length?'Sonucu gör':'Sonraki soru')+'</button>':'')+'</section>';
}
function cardTable(w){
 const i=validArts.indexOf(w.a);
 return '<div class="tablewrap"><table><thead><tr><th>Kasus</th><th>Tekil artikel</th><th>Çoğul artikel</th></tr></thead><tbody>'+Object.entries(CASES).map(([c,a])=>'<tr><td>'+c+'</td><td><b>'+a[i]+'</b></td><td>'+a[3]+'</td></tr>').join('')+'</tbody></table></div><p class="small muted">Bu tablo belirli artikelleri gösterir. İsmin sonu da çekimde değişebilir (örn. dem Patienten, des Kindes, den Kindern).</p>'+(w.g?'<p class="small">Sözlükteki Genitiv: '+esc(w.g)+'</p>':'');
}
function wordCard(w){
 return '<article class="wordcard"><div class="word-top"><div><h3 lang="de">'+gender(w)+' '+esc(w.w)+'</h3><span class="meta">'+esc(w.level)+' · '+esc(w.category)+'</span></div><button class="iconbtn secondary" data-action="favorite" data-id="'+esc(w.id)+'" aria-label="'+esc(w.w)+' favori" aria-pressed="'+!!state.favorites[w.id]+'">'+(state.favorites[w.id]?'★':'☆')+'</button></div><p><strong>'+esc(w.tr||'Türkçe karşılık belirtilmemiş')+'</strong></p><p class="small">'+(w.p?'Plural: <b lang="de">die '+esc(w.p)+'</b>':w.noPlural?'Genellikle çoğul kullanılmaz.':'Çoğul belirtilmemiş.')+'</p>'+(w.de?'<div class="example"><div lang="de">'+esc(w.de)+'</div><div class="muted">'+esc(w.t)+'</div></div>':'<p class="small muted">Mevcut sözlükten aktarılan madde; öğretim örneği bulunmayabilir.</p>')+'<div class="row" style="margin-top:10px"><button class="secondary compact" data-action="speak" data-id="'+esc(w.id)+'">Dinle</button>'+(w.de?'<button class="secondary compact" data-action="sentence" data-id="'+esc(w.id)+'">Cümle</button>':'')+'<a class="small" href="sozluk.html?q='+encodeURIComponent(w.w)+'">Sözlük</a></div><details><summary>Artikel çekimi</summary>'+cardTable(w)+'</details></article>';
}
function filteredWords(){const q=fold(wordSearch).replace(/^(der|die|das) /,'');return pool.filter(w=>(wordCategory==='Hepsi'||w.category===wordCategory)&&(wordFilter==='all'||(wordFilter==='favorites'?state.favorites[w.id]:wordFilter==='mistakes'?skillList(w).some(s=>record(w,s)?.lastCorrect===false):w.a===wordFilter))&&(!q||fold(w.w+' '+w.p+' '+w.tr).includes(q)))}
function renderWordResults(){
 const all=filteredWords(),dest=document.querySelector('#wordResults');if(!dest)return;
 document.querySelector('#wordCount').textContent=fmt.format(all.length)+' kelime';
 dest.innerHTML=all.length?all.slice(0,wordLimit).map(wordCard).join(''):'<div class="panel empty">Bu filtreye uyan kelime yok.</div>';
 document.querySelector('#moreWords').hidden=wordLimit>=all.length;
}
function renderWords(){
 screen.innerHTML='<section class="panel"><h2>Kelime kartları</h2><p class="muted">Almanca veya Türkçe ara. Sözlükteki kayıtlı kelimelerini de antrenmana al.</p><div class="row"><button class="secondary" data-action="import">Sözlük favorilerimi içe aktar</button><a href="sozluk.html" class="small">Tam sözlüğe git</a></div><label class="label" for="wordSearch">Kelime, çoğul veya anlam</label><input id="wordSearch" type="search" placeholder="Örn. Baugrube, şantiye, kitap" value="'+esc(wordSearch)+'"><div class="split"><div><label class="label" for="wordCategory">Kategori</label><select id="wordCategory">'+options(['Hepsi',...categories],wordCategory)+'</select></div><div><label class="label" for="wordFilter">Filtre</label><select id="wordFilter">'+options([['all','Tüm kelimeler'],['der','der'],['die','die'],['das','das'],['favorites','Favoriler'],['mistakes','Son cevabı yanlış olanlar']],wordFilter)+'</select></div></div></section><p id="wordCount" class="word-count" role="status"></p><div id="wordResults" class="word-grid"></div><button class="secondary wide" id="moreWords" data-action="more">Daha fazla göster</button>';
 renderWordResults();
}
function renderRules(){
 screen.innerHTML='<section class="panel"><h2>Artikel nasıl öğrenilir?</h2><p>Almancada gramer cinsiyeti her zaman biyolojik cinsiyet değildir. En güvenli yöntem ismi artikel, çoğul ve doğal cümlesiyle birlikte öğrenmektir.</p><p class="small muted">Aşağıdaki ipuçları eğilimlerdir; kesin kural olmayan örneklerde istisnalar bulunur.</p></section><div class="rule-list"><section class="panel"><h2><span class="gender der">der</span></h2><ul><li>Erkek kişi adları: der Vater, der Arzt</li><li>Günler, aylar, mevsimler: der Montag, der Januar, der Winter</li><li>-ling, -ismus: der Lehrling, der Tourismus</li><li>Sıklıkla -ig: der Honig (istisna: das Reisig)</li></ul></section><section class="panel"><h2><span class="gender die">die</span></h2><ul><li>Kadın kişi adları: die Mutter, die Ärztin (ama das Mädchen)</li><li>-ung, -heit, -keit: die Lösung, die Freiheit, die Möglichkeit</li><li>-schaft, -tät: die Freundschaft, die Universität</li><li>Birçok -ion ismi: die Nation</li></ul></section><section class="panel"><h2><span class="gender das">das</span></h2><ul><li>Küçültme ekleri -chen ve -lein: das Mädchen, das Büchlein</li><li>İsimleşmiş mastar: das Essen, das Lesen</li><li>Sıklıkla -ment, -um: das Dokument, das Museum (istisna: der Moment)</li><li>Çoğu isimleşmiş sıfat nötr bağlamda: das Gute</li></ul></section></div><h2 class="section-title">Birleşik isimler</h2><section class="panel"><p>Birleşik isimlerin artikeli son ana isimden gelir.</p><table><tbody><tr><td>die Stelle</td><td>die Baustelle</td></tr><tr><td>der Schein</td><td>der Lieferschein</td></tr><tr><td>das Verzeichnis</td><td>das Leistungsverzeichnis</td></tr><tr><td>die Fuge</td><td>die Dehnungsfuge</td></tr></tbody></table></section><h2 class="section-title">Dört hâlde belirli artikel</h2><section class="panel tablewrap"><table><thead><tr><th>Kasus</th><th class="der">Maskulin</th><th class="die">Feminin</th><th class="das">Neutrum</th><th>Plural</th></tr></thead><tbody>'+Object.entries(CASES).map(([c,as])=>'<tr><th>'+c+'</th>'+as.map(a=>'<td>'+a+'</td>').join('')+'</tr>').join('')+'</tbody></table><p class="small muted" style="margin-top:12px">Dativ ve Genitiv yalnızca artikeli değil, bazı isim biçimlerini de değiştirir: dem Kollegen, des Hauses, den Kindern.</p></section><h2 class="section-title">Çoğul kalıpları</h2><section class="panel tablewrap"><table><thead><tr><th>Kalıp</th><th>Tekil</th><th>Çoğul</th></tr></thead><tbody><tr><td>-e</td><td>der Tag</td><td>die Tage</td></tr><tr><td>-e + Umlaut</td><td>der Zug</td><td>die Züge</td></tr><tr><td>-(e)n</td><td>die Aufgabe</td><td>die Aufgaben</td></tr><tr><td>-er + Umlaut</td><td>das Buch</td><td>die Bücher</td></tr><tr><td>-s</td><td>das Auto</td><td>die Autos</td></tr><tr><td>Aynı biçim</td><td>das Fenster</td><td>die Fenster</td></tr></tbody></table></section><section class="panel"><h2>Aynı isim, farklı artikel</h2><p><b>der Band</b> (cilt) · <b>die Band</b> (müzik grubu) · <b>das Band</b> (şerit/bağ).</p><p>Atölye sözlükten gelen çok artikelli maddeleri otomatik teste almaz; özgün derslerde anlam açıkça belirtilir.</p><button class="primary" data-nav="today">Kuralları antrenmanda uygula</button></section>';
}
function renderProgress(){
 const all=activeReviews(),tot=statTotal(),err=all.filter(([,r])=>r.lastCorrect===false),days=state.days;
 const dateList=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d.toLocaleDateString('sv-SE')});
 const max=Math.max(1,...dateList.map(d=>Number(days[d]?.attempts)||0));
 screen.innerHTML='<div class="metrics">'+metric(tot.attempts,'Toplam cevap')+metric(accuracy()+'%','Doğru oranı')+metric(errorCount(),'Açık hata')+'</div><section class="panel"><h2>Son 7 gün</h2>'+dateList.map(d=>'<div class="stats-row"><span>'+d.slice(5).replace('-','.')+'</span>'+bar(Number(days[d]?.attempts)||0,max)+'<strong>'+esc(Number(days[d]?.attempts)||0)+'</strong></div>').join('')+'</section><section class="panel"><h2>Beceri analizi</h2>'+Object.entries(modes).filter(([k])=>k!=='mixed').map(([skill,[title]])=>{const rows=all.filter(([k])=>k.endsWith('|'+skill));const c=rows.reduce((n,[,r])=>n+(Number(r.correct)||0),0),a=rows.reduce((n,[,r])=>n+(Number(r.attempts)||0),0);return '<div class="stats-row"><span>'+esc(title)+'</span>'+bar(c,a||1)+'<strong>'+ (a?Math.round(c/a*100)+'%':'—')+'</strong></div>'}).join('')+'</section><section class="panel"><h2>Hata defterim</h2><p class="muted">'+err.length+' beceride son cevap yanlış.</p>'+(err.length?err.slice(0,40).map(([k,r])=>{const [id,skill]=k.split('|'),w=byId.get(id);return '<div class="notice">'+gender(w)+' <b>'+esc(w.w)+'</b><p class="small">'+esc(w.tr)+' · '+esc(modes[skill]?.[0]||skill)+' · '+(Number(r.due)<=Date.now()?'Tekrar zamanı geldi':'Tekrar: '+new Date(r.due).toLocaleString('tr-TR',{dateStyle:'short',timeStyle:'short'}))+'</p></div>'}).join(''):'<p>Henüz açık hata yok.</p>')+'<button class="primary" data-action="mistakePractice" '+(err.length?'':'disabled')+'>Hataları çalış</button></section><section class="panel"><h2>Verilerim</h2><p class="small muted">İlerleme ve favoriler bu cihazın tarayıcısında saklanır. iPhone ve iPad arasında otomatik eşitleme yok. Düzeyler öneri niteliğindedir.</p><div class="row"><button class="secondary" data-action="backup">Yedek indir</button><button class="secondary" data-action="restore">Yedek yükle</button><input id="backupFile" type="file" accept=".json,application/json" hidden></div></section>';
}
function backup(){
 const data={format:'papatyam-artikel-v1',state,imports};const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='papatyam-artikel-'+today()+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
}
async function restore(file){
 if(!file)return;
 try{
  if(file.size>3000000)throw Error('size');
  const data=JSON.parse(await file.text());if(data.format!=='papatyam-artikel-v1'||!data.state||typeof data.state.reviews!=='object')throw Error('format');
  if(!confirm('Artikel Atölyesi verilerin bu yedekle birleştirilecek. Devam edilsin mi?'))return;
  for(const [k,r] of Object.entries(object(data.state.reviews))){
   if(!r||!Number.isFinite(r.last)||!Number.isFinite(r.due)||!Number.isFinite(r.correct)||!Number.isFinite(r.attempts)||r.attempts<r.correct||r.correct<0||!Number.isFinite(r.streak)||typeof r.lastCorrect!=='boolean')continue;
   if(!state.reviews[k]||r.last>state.reviews[k].last)state.reviews[k]=r;
  }
  for(const [d,v] of Object.entries(object(data.state.days)))if(/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(v?.attempts)&&Number.isFinite(v?.correct)&&v.attempts>=v.correct&&v.correct>=0){const prev=state.days[d];if(!prev||v.attempts>prev.attempts)state.days[d]=v}
  for(const [k,v] of Object.entries(object(data.state.favorites)))if(v===true)state.favorites[k]=true;
  for(const [k,v] of Object.entries(object(data.imports)))if(v&&validArts.includes(v.a)&&typeof v.w==='string')imports[k]=v;
  localStorage.setItem(IMPORT,JSON.stringify(imports));refreshPool();save();renderProgress();announce('Yedek birleştirildi. Aynı beceri için en son çalışma kaydı esas alındı.');
 }catch{announce('Bu dosya geçerli bir Artikel Atölyesi yedeği değil veya tarayıcıya kaydedilemiyor.')}
}
function toggleFavorite(id){if(!byId.has(id))return;if(state.favorites[id])delete state.favorites[id];else state.favorites[id]=true;save();if(session)renderSession();else if(tab==='words')renderWordResults();else render()}
function applyTheme(){
 const base=object(get('papatyam-v1',{}));if(typeof base.dark==='boolean')document.body.classList.toggle('dark',base.dark);else document.body.classList.toggle('dark',!!state.dark);
}
applyTheme();
document.querySelector('#theme').addEventListener('click',()=>{const dark=!document.body.classList.contains('dark');document.body.classList.toggle('dark',dark);state.dark=dark;save();try{const base=object(get('papatyam-v1',{}));base.dark=dark;localStorage.setItem('papatyam-v1',JSON.stringify(base))}catch{}});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>chooseTab(b.dataset.tab)));
screen.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||b.disabled)return;
 if(b.dataset.nav){chooseTab(b.dataset.nav);return}
 if(b.dataset.mode){state.mode=b.dataset.mode;save();renderToday();return}
 if(b.hasAttribute('data-answer')){answer(b.dataset.answer);return}
 const w=byId.get(b.dataset.id);
 switch(b.dataset.action){
  case 'start':start();break;case 'quick':start(true);break;case 'home':session=null;render();break;
  case 'quit':session=null;render();announce('Çalışma kapatıldı. Cevapladığın sorular kaydedildi.');break;
  case 'flip':if(session){session.flipped=true;renderSession()}break;
  case 'next':if(session?.answered){session.i++;session.answered=false;session.flipped=false;session.choice='';renderSession()}break;
  case 'speak':if(w)pronounce(w);break;case 'sentence':if(w)pronounce(w,true);break;
  case 'favorite':toggleFavorite(b.dataset.id);break;case 'import':importFavorites();break;
  case 'more':wordLimit+=24;renderWordResults();break;
  case 'mistakePractice':state.scope='mistakes';state.mode='mixed';state.category='Hepsi';state.level='Hepsi';save();tab='today';start();if(!session)render();break;
  case 'backup':backup();break;case 'restore':document.querySelector('#backupFile').click();break;
 }
});
screen.addEventListener('change',e=>{
 const id=e.target.id;
 if(['category','level','scope','size','target'].includes(id)){state[id]=['size','target'].includes(id)?Number(e.target.value):e.target.value;save();if(id==='target')renderToday()}
 else if(id==='wordFilter'){wordFilter=e.target.value;wordLimit=24;renderWordResults()}
 else if(id==='wordCategory'){wordCategory=e.target.value;wordLimit=24;renderWordResults()}
 else if(id==='backupFile')restore(e.target.files[0]);
});
screen.addEventListener('input',e=>{if(e.target.id==='wordSearch'){wordSearch=e.target.value;wordLimit=24;renderWordResults()}});
screen.addEventListener('submit',e=>{if(e.target.id==='pluralForm'){e.preventDefault();answer(document.querySelector('#pluralAnswer').value)}});
document.addEventListener('keydown',e=>{
 if(!session||e.ctrlKey||e.altKey||e.metaKey||['INPUT','SELECT','TEXTAREA','BUTTON','A'].includes(document.activeElement?.tagName))return;
 if(session.answered&&e.key==='Enter'){document.querySelector('#next')?.click();e.preventDefault()}
 else if(!session.answered&&/^[1-4]$/.test(e.key)){const b=screen.querySelectorAll('.choice-grid [data-answer]')[Number(e.key)-1];if(b){b.click();e.preventDefault()}}
});
const params=new URLSearchParams(location.search);
if(params.get('tab')==='words'){tab='words';wordSearch=params.get('q')?.slice(0,100)||'';wordCategory='Hepsi'}
render();
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
})();
