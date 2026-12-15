'use strict';
// This page reads the workbook locally. Never insert workbook strings as HTML.
const $ = id => document.getElementById(id);
const leaves = (xml, tag) => Array.from(xml.getElementsByTagNameNS('*', tag));
const string = v => String(v ?? '').trim();
const rootKey = 'papatyam.edat-atolyesi.v1.';
const tokens = () => /_{2,}|\[[^\[\]]+\]/g;
const normalize = v => string(v).normalize('NFC').toLocaleLowerCase('de-DE').replace(/\s+/g,' ');
const contractions = {'an dem':'am','an das':'ans','bei dem':'beim','in dem':'im','in das':'ins','von dem':'vom','zu dem':'zum','zu der':'zur','für das':'fürs','auf das':'aufs','über das':'übers','vor dem':'vorm','vor das':'vors'};
const equivalent = (input, correct) => {
  const canon = v => contractions[normalize(v)] ?? normalize(v);
  return canon(input) === canon(correct);
};
const packId = (row) => row.section + ' #' + row.n;

async function readWorkbook(file) {
  if (!file.name.toLowerCase().endsWith('.xlsx') || file.size > 2_000_000) throw Error('2 MB’tan küçük bir PAPATYAM .xlsx dosyası seç.');
  const raw = await file.arrayBuffer(), view = new DataView(raw), bytes = new Uint8Array(raw);
  const u16 = i => view.getUint16(i,true), u32 = i => view.getUint32(i,true);
  const dec = new TextDecoder();
  let end = raw.byteLength - 22;
  for (; end >= Math.max(0, raw.byteLength - 65557); end--) {
    if (u32(end)===0x06054b50 && end+22+u16(end+20)===raw.byteLength) break;
  }
  if(end<0 || end<raw.byteLength-65557 || u16(end+4) || u16(end+6)) throw Error('Bu dosya okunabilir bir .xlsx değil.');
  const count = u16(end+10), zip = new Map();
  if(count>256) throw Error('Bu Excel dosyası beklenen biçimde değil.');
  for(let i=0,p=u32(end+16);i<count;i++){
    if(p+46>end || u32(p)!==0x02014b50) throw Error('Excel dosyası eksik veya bozuk.');
    const n=u16(p+28), extra=u16(p+30), comment=u16(p+32);
    if(p+46+n+extra+comment>end) throw Error('Excel dosyası eksik veya bozuk.');
    zip.set(dec.decode(bytes.subarray(p+46,p+46+n)),{method:u16(p+10),size:u32(p+20),full:u32(p+24),header:u32(p+42)});
    p+=46+n+extra+comment;
  }
  async function xml(path, optional=false) {
    const e=zip.get(path);
    if(!e && optional) return null;
    if(!e || e.full>4_000_000 || e.header+30>end || u32(e.header)!==0x04034b50) throw Error('Excel sayfaları okunamadı.');
    const start=e.header+30+u16(e.header+26)+u16(e.header+28);
    if(start+e.size>end || ![0,8].includes(e.method)) throw Error('Bu Excel sıkıştırması desteklenmiyor.');
    let part=bytes.subarray(start,start+e.size);
    if(e.method===8) {
      if(!('DecompressionStream' in window)) throw Error('Dosyayı açmak için güncel bir tarayıcı kullan.');
      const reader=new Blob([part]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
      const pieces=[]; let total=0;
      for(;;) {const {done,value}=await reader.read(); if(done) break; total+=value.length;
        if(total>e.full || total>4_000_000){await reader.cancel();throw Error('Excel sayfası çok büyük.');}
        pieces.push(value);
      }
      if(total!==e.full) throw Error('Excel sayfası eksik veya bozuk.');
      part=new Uint8Array(total); let offset=0; for(const piece of pieces){part.set(piece,offset);offset+=piece.length;}
    }
    const source=dec.decode(part);
    if(/<!DOCTYPE|<!ENTITY/i.test(source)) throw Error('Bu Excel biçimi desteklenmiyor.');
    const parsed=new DOMParser().parseFromString(source,'application/xml');
    if(leaves(parsed,'parsererror').length) throw Error('Excel sayfası okunamadı.');
    return parsed;
  }
  const [book,rels,sst]=await Promise.all([xml('xl/workbook.xml'),xml('xl/_rels/workbook.xml.rels'),xml('xl/sharedStrings.xml',true)]);
  const names=new Map(leaves(book,'sheet').map(s=>[s.getAttribute('name'),Array.from(s.attributes).find(a=>a.localName==='id')?.value]));
  const targets=new Map(leaves(rels,'Relationship').filter(r=>r.getAttribute('Type')?.endsWith('/worksheet') && r.getAttribute('TargetMode')!=='External').map(r=>[r.getAttribute('Id'),r.getAttribute('Target')]));
  const strings=sst?leaves(sst,'si').map(x=>leaves(x,'t').map(t=>t.textContent).join('')):[];
  async function sheet(name, optional=false){
    const target=targets.get(names.get(name));
    if(!target && optional) return [];
    if (!target || !/^\/?(?:xl\/)?worksheets\/[a-zA-Z0-9._-]+\.xml$/.test(target)) throw Error(name+' sekmesi bulunamadı.');
    const data=await xml(target.replace(/^\//,'').replace(/^(?!xl\/)/,'xl/'));
    return leaves(data,'row').map(row=>{
      const result=[];
      for(const cell of leaves(row,'c')){
        const col=cell.getAttribute('r')?.match(/^([A-Z])\d+$/)?.[1];
        if(!col) continue;
        const type=cell.getAttribute('t'), v=leaves(cell,'v')[0]?.textContent;
        result[col.charCodeAt(0)-65]=type==='s'?strings[Number(v)]:type==='inlineStr'?leaves(cell,'t').map(t=>t.textContent).join(''):v;
      }
      return result.map(string);
    });
  }
  const [exercises,answers,patterns,notes]=await Promise.all([sheet('Alıştırmalar'),sheet('Cevap Anahtarı'),sheet('Fiil ve Edatlar'),sheet('PDF Kenar Notları',true)]);
  const numbered=rows=>rows.filter(r=>r[0] && /^\d+$/.test(r[1]??''));
  const keys=new Map(numbered(answers).map(r=>[packId({section:r[0],n:r[1]}),r]));
  const seen=new Set(), qs=numbered(exercises).map(([section,n,prompt,hint])=>{
    const row={section,n,prompt,hint}, id=packId(row), key=keys.get(id);
    if(seen.has(id) || !key || !prompt || !key[2] || !key[3]) throw Error('Soru ve cevap anahtarı eşleşmedi: '+id);
    seen.add(id);
    const solution=key[3].split(/\s+\/\s+/);
    const holes=Array.from(prompt.matchAll(tokens()));
    if(holes.length!==solution.length || holes.some((h,i)=>h[0].startsWith('[') && !h[0].slice(1,-1).split('/').some(v=>equivalent(v,solution[i])))) throw Error('Boşluk ve cevaplar eşleşmedi: '+id);
    return {...row,id,solution,completed:key[2],rule:key[4],tr:key[5],why:key[6]};
  });
  if(!qs.length || qs.length!==keys.size || qs.length>1000) throw Error('Soru tablosu ile cevap anahtarı eşleşmedi.');
  const patternRows=patterns.filter(r=>r[0] && r[2] && /Dativ|Akkusativ/.test(r[3]??'')).map(([section,n,form,gram,example,note])=>({section,n,form,gram,example,note}));
  const noteRows=notes.filter(r=>r[0] && r[0]!=='Bölüm' && r[1]);
  // Use exercise contents as identity so reselecting the same workbook preserves progress.
  const signature=JSON.stringify(qs.map(q=>[q.id,q.prompt,q.solution]));
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature));
  const id=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).slice(0,12).join('');
  return {id,name:file.name,qs,patterns:patternRows,notes:noteRows};
}

const intervals=[1,3,7,14,30,45];
function today() {
  const d=new Date(); return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())/86400000;
}
function ensureDaily(){
  const day=today();
  if(state.daily?.day===day) return;
  const due=pack.qs.filter(q=>state.schedule[q.id]?.due<=day);
  due.sort((a,b)=>Number(state.done[b.id]==='wrong')-Number(state.done[a.id]==='wrong') ||
    state.schedule[a.id].due-state.schedule[b.id].due);
  const fresh=pack.qs.filter(q=>!state.schedule[q.id]);
  const newCount=Math.min(6,fresh.length,Math.max(due.length>=10?1:0,10-due.length));
  state.daily={day,ids:[...due.slice(0,10-newCount),...fresh.slice(0,newCount)].map(q=>q.id),attempted:{}};
  saveState();
}
function recordReview(q,ok){
  ensureDaily();
  const day=today();
  state.days[day]=true;
  if(q.caseCard) return;
  const old=state.schedule[q.id];
  if(!ok){
    state.schedule[q.id]={level:0,due:day+1,last:day};
  } else if(!old || old.due<=day){
    const level=Math.min(intervals.length,(old?.level||0)+1);
    state.schedule[q.id]={level,due:day+intervals[level-1],last:day};
  } else if(!old.level){
    state.schedule[q.id]={level:1,due:day+1,last:day};
  }
  if(state.daily.ids.includes(q.id))state.daily.attempted[q.id]=true;
}
function drawDashboard(){
  ensureDaily();
  const day=today(), daily=state.daily, total=daily.ids.length, left=daily.ids.filter(id=>!daily.attempted[id]).length;
  $('dailyCount').textContent=(total-left)+' / '+total;
  const due=pack.qs.filter(q=>state.schedule[q.id]?.due<=day).length;
  if(left) $('dailyNote').textContent=left+' kart kaldı';
  else if(total) $('dailyNote').textContent=due?'Ders tamam · '+due+' ek tekrar':'Bugünün dersi tamam';
  else {
    const next=Math.min(...pack.qs.map(q=>state.schedule[q.id]?.due??Infinity));
    $('dailyNote').textContent=next===day+1?'Sonraki tekrar yarın':Number.isFinite(next)&&next>day?'Sonraki tekrar '+(next-day)+' gün sonra':'Bugün tekrar yok';
  }
  let end=state.days[day]?day:day-1,count=0;
  while(state.days[end]){count++;end--;}
  $('streak').textContent=count+' gün';
  $('solid').textContent=String(pack.qs.filter(q=>(state.schedule[q.id]?.level||0)>=3).length);
  $('startToday').hidden=false;
  $('startToday').firstChild.textContent=left?(total===left?'Bugünkü derse başla ':'Kaldığın yerden devam et '):'Bugünkü dersi gör ';
}
let pack=null, state=null, mode='daily', index=0, queue=[], caseCards=[], active=null, reveal=false, listInputs=[], saved=true;
function read(key) {try{return JSON.parse(localStorage.getItem(rootKey+key));}catch{return null;}}
function write(key,value) {try{localStorage.setItem(rootKey+key,JSON.stringify(value));return true;}catch{return false;}}
function saveState(){
  if(!write('progress.'+pack.id,state)) {
    saved=false; $('fileStatus').textContent='Tarayıcı depolaması kapalı veya dolu; ilerleme bu oturumla sınırlı.';
  }
}
function message(text){$('fileStatus').textContent=text;}
function element(tag, text, props={}) {
  const node=document.createElement(tag); if(text!==undefined) node.textContent=text;
  for(const [k,v] of Object.entries(props)) node.setAttribute(k,v);
  return node;
}
function makeCaseCards(rows){
  const cards=[];
  for(const r of rows){
    if(r.form.includes(' / ') && r.gram.includes(' / ')){
      const forms=r.form.split(' / '), cases=r.gram.split(' / ');
      const last=forms[0].lastIndexOf(' ');
      if(forms.length===cases.length) for(const [i,form] of forms.entries()) cards.push({...r,form:i===0?form:r.form.slice(0,last+1)+form,gram:cases[i]});
    } else if(/^(Dativ|Akkusativ)$/.test(r.gram)) cards.push(r);
  }
  return cards;
}
const workbookCache=read('pack');
let workbook=workbookCache?.id && Array.isArray(workbookCache.qs) && workbookCache.qs.length && Array.isArray(workbookCache.patterns) && Array.isArray(workbookCache.notes)?workbookCache:null;
function chapterPack(n){
  const [title,pages,rule,diagram,example,translation,exercises,,revision]=studyData[n-1];
  const section='Kapitel '+n+' · '+title;
  const taskBank=typeof extendedChapterExercises==='undefined'?[]:(extendedChapterExercises[n]??[]);
  const detailed=taskBank.map((x,i)=>({id:'kapitel.'+n+'.drill.'+(i+1)+(x.rev?'.'+x.rev:''),n:i+1,section,
    prompt:x.prompt,chapterCard:true,accepted:x.answers,rule,chapter:n,deep:true,kind:x.kind,
    why:x.why,tip:x.tip}));
  const starter=exercises.map(([prompt,answer],i)=>({id:'kapitel.'+n+'.'+(i+1)+(revision?'.'+revision:''),n:detailed.length+i+1,section,prompt,
    chapterCard:true,accepted:Array.isArray(answer)?answer:[answer],rule,chapter:n}));
  return {id:'kapitel.'+n,chapter:n,name:section,pages,rule,diagram,example,translation,patterns:[],notes:[],
    detailedCount:detailed.length,qs:[...detailed,...starter]};
}
function sourceOptions(){
  const select=$('studySource');
  select.replaceChildren(element('option','Edatlar · öğretmenin alıştırmaları',{value:'workbook'}));
  for(const [label,start,end] of studyGroups){
    const group=element('optgroup',undefined,{label});
    for(let n=start;n<=end;n++)group.append(element('option',n+'. '+studyData[n-1][0],{value:'kapitel-'+n}));
    select.append(group);
  }
}
function selectSource(value, save=true){
  const n=Number(/^kapitel-(\d+)$/.exec(value)?.[1]);
  if(value!=='workbook' && !(n>=1 && n<=studyData.length))value=workbook?'workbook':'kapitel-1';
  const chapter=Number(value.slice(8));
  $('studySource').value=value;
  if(typeof bookWorkspace!=='undefined')bookWorkspace.choose(chapter);
  $('heroSubject').textContent=chapter?'Kapitel':'Edat';
  $('heroKicker').textContent=chapter?'DEUTSCH LERNSTUDIO / 88 KAPITEL':'VERBEN MIT PRÄPOSITIONEN';
  $('lessonLink').href=chapter?'studio.html?v=21#kapitel-'+chapter:'praepositionen30.html';
  $('lessonLink').textContent=chapter?'Konu anlatımı →':'Edat dersleri →';
  if(save){
    write('source',value);
    const url=new URL(location.href);url.hash=value==='workbook'?'':value;history.replaceState(null,'',url);
  }
  $('caseMode').hidden=!!chapter;
  $('sheetSelect').hidden=!!chapter;
  if(chapter){
    const deck=chapterPack(chapter);
    $('studySelection').textContent=deck.detailedCount+' ayrıntılı alıştırma · '+deck.qs.length+' kart toplam · Kaynak s. '+deck.pages;
    $('importBox').open=false;
    setPack(deck);
  } else if(workbook){
    $('studySelection').textContent=workbook.qs.length+' orijinal alıştırma · '+new Set(workbook.qs.map(q=>q.section)).size+' PDF bölümü';
    $('importBox').open=false;
    setPack(workbook);
  }else{
    pack=null;active=null;$('study').hidden=true;$('startToday').hidden=true;
    $('studySelection').textContent='Öğretmen alıştırmalarını açmak için Excel dosyanı seç.';
    $('importBox').open=true;
  }
}
function normalizeChapter(v){
  return normalize(v).replace(/[.!?]+$/,'').replace(/\s+([,;:])/g,'$1').replace(/\s*\/\s*/g,' / ');
}
function setPack(data){
  pack=data;
  const previous=read('progress.'+pack.id);
  state={done:previous?.done??{},caseDone:previous?.caseDone??{},last:previous?.last??null,
    schedule:previous?.schedule??{},daily:previous?.daily??null,days:previous?.days??{},drillLast:previous?.drillLast??null};
  if(!previous?.schedule) for(const q of pack.qs) {
    if(state.done[q.id])state.schedule[q.id]={level:0,due:today(),last:today()-1};
  }
  ensureDaily();
  caseCards=makeCaseCards(pack.patterns).map((r,i)=>({...r,id:'case.'+i,caseCard:true}));
  $('section').replaceChildren(element('option','Tümü',{value:''}),...Array.from(new Set(pack.qs.map(q=>q.section)),v=>element('option',v,{value:v})));
  mode=data.detailedCount?'drill':'daily';
  $('study').hidden=false;
  buildQueue(mode==='drill'?state.drillLast:state.last);
  render();
}
function buildQueue(restore=null) {
  const section=$('section').value, current=q=>!section || q.section===section;
  $('section').disabled=false;
  if(mode==='daily'){
    ensureDaily();
    const byId=new Map(pack.qs.map(q=>[q.id,q]));
    queue=state.daily.ids.filter(id=>!state.daily.attempted[id]).map(id=>byId.get(id)).filter(Boolean);
    index=0;
    return;
  }
  queue=(mode==='case'?caseCards:mode==='mistakes'?[...pack.qs,...caseCards]:mode==='drill'?pack.qs.filter(q=>q.deep):pack.qs).filter(current);
  if(mode==='mistakes') queue=queue.filter(q=>(q.caseCard?state.caseDone:state.done)[q.id]==='wrong');
  index=Math.max(0,queue.findIndex(q=>q.id===restore));
}
function updateStats(){
  drawDashboard();
  const qs=pack.qs;
  const correct=qs.filter(q=>state.done[q.id]==='right').length, wrong=qs.filter(q=>state.done[q.id]==='wrong').length;
  const cases=caseCards.filter(q=>state.caseDone[q.id]==='right').length;
  const caseWrong=caseCards.filter(q=>state.caseDone[q.id]==='wrong').length;
  $('stats').textContent=correct+' / '+qs.length+' doğru · '+(wrong+caseWrong)+' tekrar'+(mode==='case'?' · Hâl: '+cases+' / '+caseCards.length:'');
  $('progress').max=mode==='case'?Math.max(1,caseCards.length):qs.length;
  $('progress').value=mode==='case'?cases:correct;
  if(mode==='drill'){
    const deck=pack.qs.filter(q=>q.deep), correctDrill=deck.filter(q=>state.done[q.id]==='right').length;
    $('progress').max=Math.max(1,deck.length);$('progress').value=correctDrill;
    $('progress').setAttribute('aria-label','Ayrıntılı alıştırmalardaki ilerleme');
  }else if(mode==='daily'){
    const ids=state.daily.ids, complete=ids.filter(id=>state.daily.attempted[id]).length;
    $('progress').max=Math.max(1,ids.length);
    $('progress').value=complete;
    $('progress').setAttribute('aria-label','Bugünkü dersin ilerlemesi');
  } else $('progress').setAttribute('aria-label','Doğru çözülen alıştırmalar');
}
function renderRef(){
  $('refTitle').textContent=pack.chapter?'Kural ve örnek':'Fiiller ve notlar';
  $('notesBox').hidden=!!pack.chapter;
  if(pack.chapter){
    const rule=element('li',pack.rule), sample=element('li');
    sample.append(element('div',pack.example,{lang:'de'}),element('small',pack.translation));
    $('patternList').replaceChildren(rule,sample);
    return;
  }
  const section=$('section').value, current=q=>!section || q===section;
  $('patternList').replaceChildren(...pack.patterns.filter(r=>current(r.section)).map(r=>{
    const li=element('li');
    li.append(element('strong',r.form,{lang:'de'}),document.createTextNode(' · '+r.gram));
    if(r.example) li.append(element('div',r.example,{lang:'de'}));
    if(r.note) li.append(element('small',r.note));
    return li;
  }));
  $('noteList').replaceChildren(...pack.notes.filter(r=>current(r[0])).map(r=>{
    const li=element('li');li.append(element('strong',r[1]),element('div',r[2]||''));return li;
  }));
}
function render(){
  $('drillMode').hidden=!pack.detailedCount;
  document.querySelectorAll('.mode').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
    if(b.dataset.mode==='ref')b.textContent=pack.chapter?'Kural ve örnek':'Fiiller ve notlar';
  });
  updateStats();
  $('refs').hidden=mode!=='ref'; $('work').hidden=mode==='ref';
  if(mode==='ref'){renderRef();return;}
  active=queue[index]??null;
  reveal=false; listInputs=[];
  $('answerForm').hidden=!active; $('empty').hidden=!!active; $('emptyNote').hidden=true;
  $('feedback').hidden=true; $('feedback').replaceChildren();
  $('hint').open=false; $('hint').hidden=true; $('listen').hidden=true; $('listen').textContent='🔊 Almanca dinle'; $('check').disabled=false;
  const currentDaily=state.daily.ids.filter(id=>state.daily.attempted[id]).length;
  $('position').textContent=mode==='daily'?(active?'KART '+(currentDaily+1)+' / '+state.daily.ids.length:'BUGÜNKÜ DERS'):active?(index+1)+' / '+queue.length:'0 soru';
  $('origin').textContent=active?(active.n?(active.chapterCard?'':'Orijinal ')+active.section+' · '+active.n:active.section):'';
  $('prev').hidden=mode==='daily'; $('prev').disabled=index===0; $('next').disabled=!active;
  $('next').textContent=mode==='daily'?(queue.length===1?'Dersi bitir →':'Sonraki kart →'):index===queue.length-1?'Turu bitir →':'Sonraki →';
  if(mode==='daily' && active)$('next').disabled=true;
  if(!active){
    if(mode==='daily'){
      $('empty').textContent=state.daily.ids.length?'Bugünkü ders tamam.':'Bugün planlı tekrar yok.';
      $('emptyNote').textContent='Yeni tekrarlar zamanı geldiğinde burada açılır. Şimdi “Yanlışlarım” ya da “Tüm sorular” ile devam edebilirsin.';
      $('emptyNote').hidden=false;
    }else $('empty').textContent=mode==='mistakes'?'Tekrar edilecek yanlış yok.':'Bu bölümde alıştırma yok.';
    return;
  }
  $('cardLabel').textContent=active.caseCard?'HÂLİ BUL':active.kind==='blank'?'BOŞLUĞU DOLDUR':active.deep?'CÜMLEYİ KUR / DÖNÜŞTÜR':active.chapterCard?'ALMANCA CEVAPLA':mode==='daily'?(state.schedule[active.id]?'TEKRAR · CÜMLEYİ TAMAMLA':'YENİ KART · CÜMLEYİ TAMAMLA'):'CÜMLEYİ TAMAMLA';
  const line=$('sentence'); line.replaceChildren();
  if(active.chapterCard){
    line.removeAttribute('lang');
    const clue=active.tip||pack.diagram;
    $('hint').hidden=!clue;$('hintText').textContent=clue||'';
    const prompt=element('p',undefined,{class:'chapter-prompt'});
    let response;
    if(active.kind==='blank'){
      const [before,after]=active.prompt.split('___');
      response=element('input',undefined,{type:'text',class:'answer',lang:'de','aria-label':'Boşluğa gelecek Almanca kelime veya ifade',placeholder:'…',spellcheck:'false',autocomplete:'off'});
      prompt.append(document.createTextNode(before),response,document.createTextNode(after));
      line.append(prompt);
    }else{
      prompt.textContent=active.prompt;
      response=element('textarea',undefined,{class:'answer',rows:'2',lang:'de','aria-label':'Almanca cevabın',placeholder:'Almanca cevabını yaz…',spellcheck:'false'});
      response.addEventListener('keydown',e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();$('answerForm').requestSubmit();}});
      line.append(prompt,response);
    }
    listInputs.push(response);
  }else if(active.caseCard){
    line.setAttribute('lang','de');
    $('origin').textContent=active.section;
    line.append(element('strong',active.form,{lang:'de'}),document.createTextNode(' '));
    const field=element('select',undefined,{'aria-label':'Hâli seç',lang:'tr'});
    field.append(element('option','Hâli seç',{value:''}),...['Dativ','Akkusativ'].map(v=>element('option',v,{value:v})));
    line.append(field);listInputs.push(field);
  }else{
    line.setAttribute('lang','de');
    $('hint').hidden=!active.hint; $('hintText').textContent=active.hint||'';
    let cursor=0;
    for(const [i,match] of Array.from(active.prompt.matchAll(tokens())).entries()){
      line.append(document.createTextNode(active.prompt.slice(cursor,match.index)));
      const label='Boşluk '+(i+1), token=match[0]; let field;
      if(token.startsWith('[')){
        field=element('select',undefined,{'aria-label':label});
        field.append(element('option','Seç…',{value:''}),...token.slice(1,-1).split('/').map(v=>element('option',v.trim(),{value:v.trim()})));
      } else {
        field=element('input',undefined,{class:'answer',type:'text','aria-label':label,placeholder:'…',autocomplete:'off',spellcheck:'false'});
        field.size=Math.min(23,Math.max(7,active.solution[i].length+1));
      }
      listInputs.push(field);line.append(field);cursor=match.index+token.length;
    }
    line.append(document.createTextNode(active.prompt.slice(cursor)));
  }
  if(mode==='all'){state.last=active.id;saveState();}
  if(mode==='drill'){state.drillLast=active.id;saveState();}
}
function explain(q){
  if(q.why) return q.why;
  const rule=q.rule??'';
  if(/Dat/i.test(rule) && /Akk/i.test(rule)) return 'Her edatı kendi fiiliyle eşleştir. İki kalıp aynı cümlede farklı hâller isteyebilir.';
  if(/Dat/i.test(rule)) return 'Bu kalıp Dativ alır. Artikel veya iyelik eki varsa ismin cinsine ve tekil/çoğul olmasına göre seçilir.';
  if(/Akk/i.test(rule)) return 'Bu kalıp Akkusativ alır. Belirli artikelde yalnızca eril tekil değişir: der → den.';
  return '';
}
// Navigation never focuses an editor. The keyboard only opens after the user
// chooses a blank, not when the next card is rendered.
function focusCard(){
  const target=active && !$('answerForm').hidden?$('cardLabel'):$('empty').hidden?$('feedback'):$('empty');
  target.focus({preventScroll:true});
  $('work').scrollIntoView({block:'start',behavior:'instant'});
}
const visual=window.visualViewport;
let fitFrame=0;
function fitAnswer(){
  if(!visual)return;
  cancelAnimationFrame(fitFrame);
  fitFrame=requestAnimationFrame(()=>{
    const input=document.activeElement;
    const editing=input?.matches('#sentence .answer');
    const inset=editing && visual.scale===1?Math.max(0,innerHeight-visual.height):0;
    document.documentElement.style.setProperty('--keyboard-inset',inset+'px');
    if(!editing || visual.scale!==1)return;
    const field=input.getBoundingClientRect();
    const label=$('cardLabel').getBoundingClientRect();
    const top=visual.offsetTop+14, bottom=visual.offsetTop+visual.height-14;
    const start=field.bottom-label.top<=bottom-top?label.top:field.top;
    if(start<top)window.scrollBy(0,Math.floor(start-top));
    else if(field.bottom>bottom)window.scrollBy(0,Math.ceil(field.bottom-bottom));
  });
}
$('sentence').addEventListener('focusin',fitAnswer);
$('sentence').addEventListener('focusout',fitAnswer);
visual?.addEventListener('resize',fitAnswer,{passive:true});
function grade(show=false){
  if(!active || reveal) return;
  const expected=active.chapterCard?active.accepted:active.caseCard?[active.gram]:active.solution, values=listInputs.map(n=>n.value);
  const feedback=$('feedback');
  if(!show && values.some(v=>!v.trim())){
    feedback.replaceChildren(element('p','Önce bütün boşlukları doldur.'));
    feedback.classList.add('bad');feedback.hidden=false;
    listInputs[values.findIndex(v=>!v.trim())]?.focus();return;
  }
  const hits=active.chapterCard?[expected.some(a=>normalizeChapter(values[0])===normalizeChapter(a))]:
    values.map((v,i)=>equivalent(v,expected[i]));
  const ok=!show && hits.every(Boolean);
  if(listInputs.includes(document.activeElement))document.activeElement.blur();
  reveal=true; $('check').disabled=true;
  const priorReview=state.schedule[active.id];
  const record=active.caseCard?state.caseDone:state.done;
  record[active.id]=ok?'right':'wrong';
  recordReview(active,ok);
  if(mode==='drill')state.drillLast=queue[index+1]?.id??null;
  if(mode==='daily')$('next').disabled=false;
  saveState();updateStats();
  listInputs.forEach((f,i)=>{if(!show && !hits[i])f.setAttribute('aria-invalid','true');});
  feedback.replaceChildren(element('strong',ok?'Doğru.':show?'Çözüm (tekrara eklendi)':
    active.chapterCard?'Örnek çözümden farklı. Başka doğru cevaplar da olabilir.':'Henüz değil. Tekrara eklendi.'));
  feedback.append(element('p','Cevap: '+expected.join(' / '),{lang:'de'}));
  const complete=active.chapterCard?expected[0]:active.caseCard?active.example:active.completed;
  if(active.kind==='blank')feedback.append(element('p',active.prompt.replace('___',()=>expected[0])));
  else if(complete && !active.chapterCard) feedback.append(element('p',complete,{lang:'de'}));
  if(active.tr) feedback.append(element('p',active.tr));
  if(active.why)feedback.append(element('p',active.why,{lang:'tr'}));
  else if(active.rule)feedback.append(element('p',active.rule,{lang:active.chapterCard?'tr':'de'}));
  const reason=active.chapterCard?'':active.caseCard?'Fiili, edatı ve hâli tek bir kalıp olarak hatırla.':explain(active);
  if(reason) feedback.append(element('p',reason));
  if(!active.caseCard){
    const days=state.schedule[active.id].due-today();
    feedback.append(element('p',days===1?'Bir sonraki planlı tekrar: yarın.':'Bir sonraki planlı tekrar: '+days+' gün sonra.'));
  }
  if(active.chapterCard && active.kind!=='blank' && !ok && !show){
    const card=active;
    const accept=element('button','Cevabım da doğru',{type:'button'});
    accept.onclick=()=>{
      if(active!==card)return;
      if(priorReview)state.schedule[card.id]=priorReview;else delete state.schedule[card.id];
      state.done[card.id]='right';recordReview(card,true);saveState();updateStats();
      accept.replaceWith(element('p','Cevabını doğru olarak kaydettim.'));
      feedback.classList.remove('bad');
    };
    feedback.append(accept);
  }
  feedback.classList.toggle('bad',!ok);feedback.hidden=false;
  $('listen').hidden=!complete || !('speechSynthesis' in window);
}
$('answerForm').addEventListener('submit',e=>{e.preventDefault();grade();});
$('show').addEventListener('click',()=>grade(true));
$('listen').addEventListener('click',()=>{
  const text=active?.chapterCard?active.accepted[0]:active?.caseCard?active?.example:active?.completed;
  if(!text)return;
  const voices=speechSynthesis.getVoices().filter(v=>v.localService && /^de([-_]|$)/i.test(v.lang));
  const voice=voices.find(v=>v.lang.toLowerCase()==='de-de')??voices[0];
  if(!voice){$('listen').textContent='Cihazda Almanca ses yok';return;}
  const speech=new SpeechSynthesisUtterance(text);speech.voice=voice;speech.lang=voice.lang;speech.rate=.9;
  speechSynthesis.cancel();speechSynthesis.speak(speech);
});
function move(delta){
  const n=index+delta;
  if(n<0)return;
  if(n>=queue.length){
    if(mode==='all'){state.last=null;saveState();}
    if(mode==='drill'){state.drillLast=null;saveState();}
    if(mode==='mistakes') buildQueue();
    else index=0;
    if(mode==='mistakes' && !queue.length){render();focusCard();return;}
    $('feedback').replaceChildren(element('strong','Tur tamamlandı.'),element('p',mode==='all'?'Yanlışların varsa “Yanlışlarım” sekmesinde yeniden çözebilirsin.':'Turun başına dönerek yeniden çalışabilirsin.'));
    $('feedback').classList.remove('bad');$('feedback').hidden=false;
    $('answerForm').hidden=true;$('hint').hidden=true;
    $('next').textContent='Yeniden başla →';
    focusCard();return;
  }
  index=n;render();focusCard();
}
$('prev').addEventListener('click',()=>move(-1));
$('next').addEventListener('click',()=>{
  if(mode==='daily'){
    if(!reveal)return;
    buildQueue();render();
    focusCard();
    return;
  }
  if($('answerForm').hidden && active){render();focusCard();return;}
  move(1);
});
$('startToday').addEventListener('click',()=>{
  mode='daily';$('section').value='';buildQueue();render();
  focusCard();
});
window.addEventListener('focus',()=>{
  if(!pack||state.daily.day===today())return;
  ensureDaily();
  if(mode==='daily'){buildQueue();render();}else updateStats();
});
$('section').addEventListener('change',()=>{if(mode==='daily')mode='all';buildQueue();render();});
document.querySelectorAll('.mode').forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.mode;if(mode==='daily')$('section').value='';buildQueue(mode==='drill'?state.drillLast:null);render();}));
$('reset').addEventListener('click',()=>{
  if(!window.confirm('Seçili bölümün atölye ilerlemesi silinsin mi?'))return;
  state={done:{},caseDone:{},last:null,schedule:{},daily:null,days:{}};saveState();buildQueue();render();
});
$('file').addEventListener('change',async e=>{
  const file=e.target.files[0]; e.target.value=''; if(!file)return;
  e.target.disabled=true;message('Excel açılıyor…');
  try {
    const data=await readWorkbook(file);
    workbook=data;saved=write('pack',data);
    selectSource('workbook');
    message(data.name+' · '+data.qs.length+' soru açıldı.'+(saved?'':' Dosya veya ilerleme tarayıcıya kaydedilemedi.'));
    $('importBox').open=false;
  }catch(error){message(error instanceof RangeError?'Excel dosyası okunamadı.':error.message||'Excel dosyası okunamadı.');}
  finally{e.target.disabled=false;}
});
sourceOptions();
$('studySource').addEventListener('change',e=>selectSource(e.target.value));
const hashSource=location.hash.slice(1);
if(workbook)message(workbook.name+' · '+workbook.qs.length+' soru açık.');
selectSource(/^kapitel-\d+$/.test(hashSource)?hashSource:read('source')||(workbook?'workbook':'kapitel-1'),false);
window.addEventListener('hashchange',()=>{const v=location.hash.slice(1);if(/^kapitel-\d+$/.test(v))selectSource(v,false);});
