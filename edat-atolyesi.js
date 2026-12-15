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

let pack=null, state=null, mode='all', index=0, queue=[], caseCards=[], active=null, reveal=false, listInputs=[], saved=true;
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
function setPack(data){
  pack=data;
  const previous=read('progress.'+pack.id);
  state={done:previous?.done??{},caseDone:previous?.caseDone??{},last:previous?.last??null};
  caseCards=makeCaseCards(pack.patterns).map((r,i)=>({...r,id:'case.'+i,caseCard:true}));
  $('section').replaceChildren(element('option','Tümü',{value:''}),...Array.from(new Set(pack.qs.map(q=>q.section)),v=>element('option',v,{value:v})));
  mode='all';
  $('study').hidden=false;
  buildQueue(state.last);
  render();
}
function buildQueue(restore=null) {
  const section=$('section').value, current=q=>!section || q.section===section;
  queue=(mode==='case'?caseCards:mode==='mistakes'?[...pack.qs,...caseCards]:pack.qs).filter(current);
  if(mode==='mistakes') queue=queue.filter(q=>(q.caseCard?state.caseDone:state.done)[q.id]==='wrong');
  index=Math.max(0,queue.findIndex(q=>q.id===restore));
}
function updateStats(){
  const qs=pack.qs;
  const correct=qs.filter(q=>state.done[q.id]==='right').length, wrong=qs.filter(q=>state.done[q.id]==='wrong').length;
  const cases=caseCards.filter(q=>state.caseDone[q.id]==='right').length;
  const caseWrong=caseCards.filter(q=>state.caseDone[q.id]==='wrong').length;
  $('stats').textContent=correct+' / '+qs.length+' doğru · '+(wrong+caseWrong)+' tekrar'+(mode==='case'?' · Hâl: '+cases+' / '+caseCards.length:'');
  $('progress').max=mode==='case'?Math.max(1,caseCards.length):qs.length;
  $('progress').value=mode==='case'?cases:correct;
}
function renderRef(){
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
  document.querySelectorAll('.mode').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
  updateStats();
  $('refs').hidden=mode!=='ref'; $('work').hidden=mode==='ref';
  if(mode==='ref'){renderRef();return;}
  active=queue[index]??null;
  reveal=false; listInputs=[];
  $('answerForm').hidden=!active; $('empty').hidden=!!active;
  $('feedback').hidden=true; $('feedback').replaceChildren();
  $('hint').open=false; $('hint').hidden=true; $('listen').hidden=true; $('listen').textContent='🔊 Almanca dinle'; $('check').disabled=false;
  $('position').textContent=active?(index+1)+' / '+queue.length:'0 soru';
  $('origin').textContent=active?(active.n?'Orijinal '+active.section+' · '+active.n:active.section):'';
  $('prev').disabled=index===0; $('next').disabled=!active;
  $('next').textContent=index===queue.length-1?'Turu bitir →':'Sonraki →';
  if(!active){$('empty').textContent=mode==='mistakes'?'Tekrar edilecek yanlış yok.':'Bu bölümde alıştırma yok.';return;}
  const line=$('sentence'); line.replaceChildren();
  if(active.caseCard){
    $('origin').textContent=active.section;
    line.append(element('strong',active.form,{lang:'de'}),document.createTextNode(' '));
    const field=element('select',undefined,{'aria-label':'Hâli seç',lang:'tr'});
    field.append(element('option','Hâli seç',{value:''}),...['Dativ','Akkusativ'].map(v=>element('option',v,{value:v})));
    line.append(field);listInputs.push(field);
  }else{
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
}
function explain(q){
  if(q.why) return q.why;
  const rule=q.rule??'';
  if(/Dat/i.test(rule) && /Akk/i.test(rule)) return 'Her edatı kendi fiiliyle eşleştir. İki kalıp aynı cümlede farklı hâller isteyebilir.';
  if(/Dat/i.test(rule)) return 'Bu kalıp Dativ alır. Artikel veya iyelik eki varsa ismin cinsine ve tekil/çoğul olmasına göre seçilir.';
  if(/Akk/i.test(rule)) return 'Bu kalıp Akkusativ alır. Belirli artikelde yalnızca eril tekil değişir: der → den.';
  return '';
}
function grade(show=false){
  if(!active || reveal) return;
  const expected=active.caseCard?[active.gram]:active.solution, values=listInputs.map(n=>n.value);
  const feedback=$('feedback');
  if(!show && values.some(v=>!v.trim())){
    feedback.replaceChildren(element('p','Önce bütün boşlukları doldur.'));
    feedback.classList.add('bad');feedback.hidden=false;
    listInputs[values.findIndex(v=>!v.trim())]?.focus();return;
  }
  const hits=values.map((v,i)=>equivalent(v,expected[i])), ok=!show && hits.every(Boolean);
  reveal=true; $('check').disabled=true;
  const record=active.caseCard?state.caseDone:state.done;
  record[active.id]=ok?'right':'wrong';
  saveState();updateStats();
  listInputs.forEach((f,i)=>{if(!show && !hits[i])f.setAttribute('aria-invalid','true');});
  feedback.replaceChildren(element('strong',ok?'Doğru.':show?'Çözüm (tekrara eklendi)':'Henüz değil. Tekrara eklendi.'));
  feedback.append(element('p','Cevap: '+expected.join(' / '),{lang:'de'}));
  const complete=active.caseCard?active.example:active.completed;
  if(complete) feedback.append(element('p',complete,{lang:'de'}));
  if(active.tr) feedback.append(element('p',active.tr));
  if(active.rule) feedback.append(element('p',active.rule,{lang:'de'}));
  const reason=active.caseCard?'Fiili, edatı ve hâli tek bir kalıp olarak hatırla.':explain(active);
  if(reason) feedback.append(element('p',reason));
  feedback.classList.toggle('bad',!ok);feedback.hidden=false;
  $('listen').hidden=!complete || !('speechSynthesis' in window);
}
$('answerForm').addEventListener('submit',e=>{e.preventDefault();grade();});
$('show').addEventListener('click',()=>grade(true));
$('listen').addEventListener('click',()=>{
  const text=active?.caseCard?active?.example:active?.completed;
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
    if(mode==='mistakes') buildQueue();
    else index=0;
    if(mode==='mistakes' && !queue.length){render();return;}
    $('feedback').replaceChildren(element('strong','Tur tamamlandı.'),element('p',mode==='all'?'Yanlışların varsa “Yanlışlarım” sekmesinde yeniden çözebilirsin.':'Turun başına dönerek yeniden çalışabilirsin.'));
    $('feedback').classList.remove('bad');$('feedback').hidden=false;
    $('answerForm').hidden=true;$('hint').hidden=true;
    $('next').textContent='Yeniden başla →';
    return;
  }
  index=n;render();listInputs[0]?.focus();
}
$('prev').addEventListener('click',()=>move(-1));
$('next').addEventListener('click',()=>{
  if($('answerForm').hidden && active){render();listInputs[0]?.focus();return;}
  move(1);
});
$('section').addEventListener('change',()=>{buildQueue();render();});
document.querySelectorAll('.mode').forEach(button=>button.addEventListener('click',()=>{mode=button.dataset.mode;buildQueue();render();}));
$('reset').addEventListener('click',()=>{
  if(!window.confirm('Bu dosyanın Edat Atölyesi ilerlemesi silinsin mi?'))return;
  state={done:{},caseDone:{},last:null};saveState();buildQueue();render();
});
$('file').addEventListener('change',async e=>{
  const file=e.target.files[0]; e.target.value=''; if(!file)return;
  e.target.disabled=true;message('Excel açılıyor…');
  try {
    const data=await readWorkbook(file);
    saved=write('pack',data);
    setPack(data);
    message(data.name+' · '+data.qs.length+' soru açıldı.'+(saved?'':' Dosya veya ilerleme tarayıcıya kaydedilemedi.'));
    $('importBox').open=false;
  }catch(error){message(error instanceof RangeError?'Excel dosyası okunamadı.':error.message||'Excel dosyası okunamadı.');}
  finally{e.target.disabled=false;}
});
const cached=read('pack');
if(cached?.id && Array.isArray(cached.qs) && cached.qs.length && Array.isArray(cached.patterns) && Array.isArray(cached.notes)){
  setPack(cached);message(cached.name+' · '+cached.qs.length+' soru açık.');$('importBox').open=false;
}
