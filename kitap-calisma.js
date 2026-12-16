'use strict';
// Only reference metadata and browser-local file operations. No fetch or upload.
const bookWorkspace=(()=>{
 const ranges=['1-40','41-80','81-120','121-160','161-195','196-235'];
 const bindKey='papatyam.book-work.v1.';
 let db, chapter, files=new Map(), renderId=0;
 const el=(tag,txt,attrs={})=>{
  const n=document.createElement(tag);if(txt!==undefined)n.textContent=txt;
  for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);return n;
 };
 const get=k=>document.getElementById(k);
 const req=x=>new Promise((res,rej)=>{x.onsuccess=()=>res(x.result);x.onerror=()=>rej(x.error);});
 function load(n){
  try{return JSON.parse(localStorage.getItem(bindKey+n))??{group:1,items:{}};}catch{return {group:1,items:{}};}
 }
 function store(n,d){try{localStorage.setItem(bindKey+n,JSON.stringify(d));return true;}catch{return false;}}
 function sourceHydrate(){
  if(!db)return Promise.resolve();
  const ro=db.transaction('files').objectStore('files');
  return req(ro.getAllKeys()).then(async keys=>{
   const full=new Map();
   for(const k of keys){
    const value=await req(db.transaction('files').objectStore('files').get(k));
    if(value instanceof Blob)full.set(k,value);
   }
   for(const [k,v] of full)files.set(k,v);
  });
 }
 let ready;
 function ensureDb(){
  if(!ready)ready=(async()=>{
   try{
    const open=indexedDB.open('papatyam-source-pdfs',1);
    open.onupgradeneeded=()=>{if(!open.result.objectStoreNames.contains('files'))open.result.createObjectStore('files');};
    db=await req(open);await sourceHydrate();
   }catch{}
  })();
  return ready;
 }
 async function bind(f,key){
  if(await f.slice(0,5).text()!=='%PDF-')throw Error('Geçerli bir PDF seç.');
  files.set(key,f);
  if(!db)return false;
  try{
   const tx=db.transaction('files','readwrite');tx.objectStore('files').put(f,key);
   await new Promise((ok,no)=>{tx.oncomplete=ok;tx.onerror=()=>no(tx.error);tx.onabort=()=>no(tx.error);});return true;
  }catch{return false;}
 }
 function normalizedRange(name){
  return name.normalize('NFKC').match(/^\s*(\d+)\s*[-–—]\s*(\d+)\s*\.pdf$/i)?.slice(1).map(Number).join('-');
 }
 const partnerPages=[
  [1,8,28,29,'Cümle dizilişi'],[9,13,40,41,'Gerçek dışı koşullar'],[14,19,60,61,'Passiv'],
  [20,30,84,85,'Edatlar'],[36,40,108,109,'Zamanlar'],[47,54,144,145,'İsim ve zamir çekimi'],
  [55,58,156,157,'Sıfat çekimi'],[70,72,186,187,'İlgi cümleleri'],[82,86,226,227,'Cümle dönüştürme']
 ];
 const speakingTrackChapters=[[],[1],[2],[3],[4],[6],[7],[11],[12],[13],[13],[14],[15],[16],[18],[20],[33],[33],[33],[34,35],[39],[52],[55],[55],[55],[55],[57],[61],[70],[72],[73],[74],[76],[76],[77],[78],[80]];
 const speakingPages=[[232,2,4],[233,5,7],[234,8,10],[235,11,13],[236,14,16],[237,17,20],
  [238,20,20],[239,21,24],[240,24,26],[241,27,29],[242,29,31],[243,32,34],[244,35,37]];
 const appendix=[[245,'Cümlede sözcük sırası'],[246,'Hâle göre edatlar'],[247,'Edata göre kalıplar'],
  [252,'Alfabetik kalıplar'],[255,'Dativ, Genitiv ve iki Akkusativ isteyen fiiller'],[258,'Düzensiz fiiller · ünlü değişimi'],
  [261,'Düzensiz fiiller · alfabetik'],[310,'Konu dizini · ilk sayfa'],[311,'Konu dizini · ikinci sayfa']];
 function standardized(name){
  return String(name??'').normalize('NFD').replace(/\p{M}/gu,'').toLowerCase()
   .replace(/\s*\(\d+\)(?=\.pdf$)/,'').replace(/\s+/g,' ').trim();
 }
 function combinedSource(){
  const f=files.get('combined'); return f&&standardized(f.name)==='sprechtraining text und losungen.pdf'?f:null;
 }
 function speakingSource(){
  const f=files.get('speaking');return f&&standardized(f.name)==='sprechtraining text.pdf'?f:null;
 }
 function references(){
  const refs=[];
  const selected=partnerPages.find(([a,b])=>chapter>=a&&chapter<=b);
  if(selected)refs.push({progressKind:'partner',title:'Bu Kapitel için Partnerarbeit',note:'İki eşin farklı sayfayı açıp ötekinin görevini görmeden çalışması için.',pages:[['Sayfa A · '+selected[2],selected[2],'book'],['Sayfa B · '+selected[3],selected[3],'book']]});
  refs.push({progressKind:'partner',title:'Partnerseiten · 9 eşli çalışma',note:'Kitaptaki A ve B sayfaları. Sayfalar, yerel kitap PDF’lerin içinden açılır.',
   pages:partnerPages.flatMap(([a,b,x,y,t],i)=>[[String(i+1)+'A · '+t,x,'book'],[String(i+1)+'B · '+t,y,'book']])});
  const tracksForChapter=speakingTrackChapters.map((ids,i)=>ids.includes(chapter)?i+1:null).filter(Boolean);
  if(tracksForChapter.length)refs.push({progressKind:'speaking',title:'Bu Kapitel için Sprechtraining',note:'Ses dosyasını Lernstudio’da, çalışma metnini burada açabilirsin.',
   pages:speakingPages.filter(([,a,b])=>tracksForChapter.some(id=>id>=a&&id<=b)).map(([page,a,b])=>['Metin s. '+page+' · Audio '+a+(a===b?'':'–'+b),page,'book'])});
  refs.push({progressKind:'speaking',title:'Sprechtraining · 13 sayfa',note:'Orijinal konuşma metinleri. Sprechtraining text.pdf veya birleşik dosya yerel olarak bağlı olmalı.',
   pages:speakingPages.map(([page,a,b])=>['s. '+page+' · Audio '+a+(a===b?'':'–'+b),page,'book'])});
  refs.push({title:'Ek tablolar ve konu dizini',note:'Kitabın Anhang sayfaları. Açmak için Sprechtraining text und Lösungen.pdf birleşik dosyasını bağla.',
   pages:appendix.map(([page,label])=>['s. '+page+' · '+label,page,'book'])});
  return refs;
 }
 function openReference(page){
  const found=originalTarget(page);
  if(found){showPdf(found);return '';}
  return page>=245?'Önce Birleşik kaynak PDF’yi Lernstudio’da bağla: Sprechtraining text und Lösungen.pdf.':
        page>=232?'Önce Sprechtraining text.pdf veya birleşik PDF’yi Lernstudio’da bağla.':
        'Önce bu sayfanın kitap PDF’ini bağla.';
 }
 function originalTarget(printed){
  if(printed>=232&&printed<=312){
   const f=combinedSource()||(printed<=244?speakingSource():null);
   if(f)return {file:f,page:printed-231};
  }
  for(const span of ranges){
   const [start,end]=span.split('-').map(Number),scan=printed-1;
   if(scan>=start&&scan<=end){
    const f=files.get('original:'+span);
    if(f && (f.name===undefined || normalizedRange(f.name)===span))return {file:f,page:scan-start+1};
   }
  }
  for(const [key,f] of files){
   if(!key.startsWith('original:'))continue;
   const span=key.slice(9);
   if(ranges.includes(span) && f.name && normalizedRange(f.name)===span)continue;
   const [start,end]=span.split('-').map(Number);
   if(printed>=start&&printed<=end)return {file:f,page:printed-start+1};
  }
  const whole=files.get('original');
  if(whole){
   let offset=0;try{offset=Number(localStorage.getItem('papatyam-source-offset'))||0;}catch{}
   return {file:whole,page:Math.max(1,printed+offset)};
  }
  return null;
 }
 function showPdf(target){
  if(!target)return false;
  const url=URL.createObjectURL(new Blob([target.file],{type:'application/pdf'}));
  const a=el('a',undefined,{href:url+'#page='+target.page,target:'_blank',rel:'noopener'});
  document.body.append(a);a.click();a.remove();
  setTimeout(()=>URL.revokeObjectURL(url),120000);
  return true;
 }
 function render(){
  const tick=++renderId;
  const section=get('bookStudy');
  if(!chapter || section.hidden)return;
  const [first,last,keyStart,keyEnd,count]=kitapIndeks[chapter];
  const d=load(chapter);d.items??={};d.group=Math.min(count,Math.max(1,d.group||1));
  const title=el('h2','Kapitel '+chapter+' · Kitaptan çalış');
  const help=el('p','Orijinal soruyu PDF’de aç, cevabını burada yaz ve çözüm anahtarıyla karşılaştır. Bu bölümde değerlendirmeyi sen işaretlersin.');
  const buttons=el('div',undefined,{class:'book-row'});
  const srcPage=el('select',undefined,{'aria-label':'Kitap sayfası'});
  for(let n=first;n<=last;n++)srcPage.append(el('option','Kitap s. '+n,{value:String(n)}));
  const all=el('option','Kitabın başka bir sayfası…',{value:'other'});srcPage.append(all);
  const optional=el('input',undefined,{type:'number',min:'2',max:'312','aria-label':'Başka bir basılı kitap sayfası',value:String(first)});
  optional.hidden=true;
  srcPage.onchange=()=>{optional.hidden=srcPage.value!=='other';};
  const keyPage=el('select',undefined,{'aria-label':'Çözüm anahtarı PDF sayfası'});
  for(let n=keyStart;n<=keyEnd;n++)keyPage.append(el('option','Çözüm PDF · '+n,{value:String(n)}));
  const open1=el('button','Orijinal sayfayı aç',{type:'button',class:'primary'});
  const open2=el('button','Orijinal çözümü aç',{type:'button'});
  const status=el('p','',{class:'book-status',role:'status'});
  const setup=el('details',undefined);
  setup.append(el('summary','Kitap PDF’lerini bağla'));
  setup.append(el('p','Daha önce Lernstudio’da bağladığın dosyalar burada da görünür. Yeni cihazda kitap parçalarını kendi dosya adlarıyla bir kez seç. Dosyalar bu tarayıcıda kalır.',{class:'book-small'}));
  const src=el('input',undefined,{class:'book-file',type:'file',multiple:'',accept:'.pdf,application/pdf','aria-label':'Kitap parçaları'});
  const key=el('input',undefined,{class:'book-file',type:'file',accept:'.pdf,application/pdf','aria-label':'Lösungen PDF'});
  const srcl=el('label','Altı kitap parçası (1–40, …, 196–235)');srcl.append(src);
  const keyl=el('label','Lösungen.pdf');keyl.append(key);
  setup.append(srcl,keyl,el('a','Farklı adlandırılmış kaynağı Lernstudio’da yönet →',{href:'studio.html?v=22#sourceCenter'}));
  function statusFiles(){
   const available=ranges.filter(s=>files.has('original:'+s)).length;
   status.textContent=available+' / '+ranges.length+' kitap parçası bağlı · Çözüm anahtarı '+(files.has('answers')||combinedSource()?'bağlı':'bağlı değil');
  }
  open1.onclick=()=>{
   const page=Number(srcPage.value==='other'?optional.value:srcPage.value);
   if(!Number.isInteger(page)||page<2||page>312){status.textContent='2 ile 312 arasında bir basılı sayfa gir.';return;}
   if(!showPdf(originalTarget(page))){
    setup.open=true;status.textContent='Basılı '+page+'. sayfanın PDF’i bu tarayıcıda bağlı değil.';
   }
  };
  open2.onclick=()=>{
   const f=files.get('answers')||combinedSource();
   if(!f){setup.open=true;status.textContent='Önce Lösungen.pdf dosyasını seç.';return;}
   showPdf({file:f,page:Number(keyPage.value)+(files.has('answers')?0:33)});
  };
  src.onchange=async()=>{
   await ensureDb();
   const selected=[...src.files];const no=[];let ephemeral=false;
   for(const f of selected){
    const span=normalizedRange(f.name);
    if(!ranges.includes(span)){no.push(f.name);continue;}
    try{if(!await bind(f,'original:'+span))ephemeral=true;}catch{no.push(f.name);}
   }
   src.value='';
   if(no.length)status.textContent='Şu dosya adları tanınmadı veya PDF okunamadı: '+no.join(', ')+'. Farklı adlar için Lernstudio’yu kullan.';
   else if(ephemeral)status.textContent='Dosyalar açık ancak kalıcı kaydedilemedi. Bu tarayıcı oturumu için kullanılabilir.';
   else statusFiles();
  };
  key.onchange=async()=>{
   const f=key.files[0];if(!f)return;
   await ensureDb();
   try{if(await bind(f,'answers'))statusFiles();else status.textContent='Çözümler bu oturumda açık; kalıcı kaydedilemedi.';}
   catch(e){status.textContent=e.message;}finally{key.value='';}
  };
  const pageRow=el('div',undefined,{class:'book-row'});
  pageRow.append(srcPage,optional,open1);
  const solutionRow=el('div',undefined,{class:'book-row'});
  solutionRow.append(keyPage,open2);
  buttons.append(pageRow,solutionRow);
  const progress=el('p','',{role:'status',class:'book-small'});
  const groups=el('select',undefined,{'aria-label':'Kitaptaki alıştırma numarası'});
  const controls=el('div',undefined,{class:'book-row'});
  const prev=el('button','← Önceki',{type:'button'}),next=el('button','Sonraki →',{type:'button'});
  controls.append(prev,groups,next);
  const entry=el('textarea',undefined,{class:'book-answer','aria-label':'Orijinal alıştırmaya cevabım',placeholder:'Cevabını buraya yaz…'});
  const mark=el('div',undefined,{class:'book-row'});
  const ok=el('button','Doğru yaptım',{type:'button',class:'primary'});
  const retry=el('button','Tekrar edeceğim',{type:'button'});
  mark.append(ok,retry);
  const reviewNote=el('p','',{role:'status',class:'book-small'});
  function refresh(){
   const selected=d.group; const j=d.items[selected]??{};
   entry.value=j.text??'';
   groups.replaceChildren(...Array.from({length:count},(_,i)=>{
    const n=i+1,m=d.items[n]?.mark;return el('option','Übung '+n+(m==='right'?' ✓':m==='retry'?' ↻':''),{value:String(n)});
   }));
   groups.value=String(selected);prev.disabled=selected===1;next.disabled=selected===count;
   const right=Object.values(d.items).filter(i=>i.mark==='right').length;
   const repeat=Object.values(d.items).filter(i=>i.mark==='retry').length;
   progress.textContent=count+' numaralı alıştırma grubu · '+right+' tamam · '+repeat+' tekrar';
   reviewNote.textContent=j.mark==='right'?'Bu grup tamamlandı.':j.mark==='retry'?'Bu grup tekrar için işaretli.':'';
  }
  function save(){if(!store(chapter,d))reviewNote.textContent='Tarayıcı cevaplarını kalıcı kaydedemedi.';}
  function change(n){d.group=n;save();refresh();groups.focus({preventScroll:true});}
  entry.oninput=()=>{d.items[d.group]??={};d.items[d.group].text=entry.value;save();};
  groups.onchange=()=>change(Number(groups.value));prev.onclick=()=>change(d.group-1);next.onclick=()=>change(d.group+1);
  function markIt(mark){d.items[d.group]??={};d.items[d.group].mark=mark;refresh();save();}
  ok.onclick=()=>markIt('right');retry.onclick=()=>markIt('retry');
  section.replaceChildren(title,help,buttons,status,setup,progress,controls,entry,mark,reviewNote);refresh();
  ensureDb().then(async()=>{try{await sourceHydrate();}catch{}if(tick===renderId)statusFiles();});
 }
 function init(){
  const picker=get('studySource'); if(!picker||get('bookStudy'))return;
  const section=el('section',undefined,{id:'bookStudy',class:'box book-source',hidden:'','aria-label':'Orijinal kitap alıştırmaları'});
  get('study').before(section);
  get('bookToggle').addEventListener('click',()=>{
   section.hidden=!section.hidden;get('bookToggle').setAttribute('aria-expanded',String(!section.hidden));
   if(!section.hidden){render();section.scrollIntoView({block:'start'});}
  });
 }
 function choose(n){
  init();chapter=n||null;
  const section=get('bookStudy'),toggle=get('bookToggle');
  if(!section||!toggle)return;
  toggle.hidden=!n;
  ensureDb();
  if(!n){section.hidden=true;toggle.setAttribute('aria-expanded','false');}
  else if(!section.hidden)render();
 }
 return {choose,references,openReference};
})();
