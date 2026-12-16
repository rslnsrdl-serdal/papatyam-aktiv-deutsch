'use strict';
(()=>{
 const d=document.getElementById('grammarGuide');if(!d)return;
 const q=document.getElementById('guideSearch'),root=document.getElementById('guideContent'),count=document.getElementById('guideCount');
 const sc=document.getElementById('guideScroll');
 const tabs=[...d.querySelectorAll('[data-guide-view]')];
 let mode='tables';
 const extraProgressKey='papatyam.book-extras-progress.v1';
 let extraProgress=new Set(), practiceInputs=new Map(), practiceTotals=new Map(), progressInfo, progressStatus;
 function loadExtraProgress(){
  try{
   const stored=JSON.parse(localStorage.getItem(extraProgressKey)||'[]');
   if(!Array.isArray(stored))return new Set();
   return new Set(stored.filter(id=>typeof id==='string'&&/^(partner|speaking)-[0-9]{2,3}$/.test(id)));
  }catch{return new Set();}
 }
 function showExtraProgress(){
  for(const [id,inputs] of practiceInputs)for(const input of inputs)input.checked=extraProgress.has(id);
  if(!progressInfo)return;
  const fraction=kind=>{
   const ids=practiceTotals.get(kind)||new Set();
   return [...ids].filter(id=>extraProgress.has(id)).length+'/'+ids.size;
  };
  const msg='Bu tarayıcıdaki ilerlemen: Partnerseiten '+fraction('partner')+' · Sprechtraining '+fraction('speaking')+' sayfa.';
  if(progressInfo.textContent!==msg)progressInfo.textContent=msg;
 }
 function saveExtraMark(id,on,label){
  const next=loadExtraProgress();
  if(on)next.add(id);else next.delete(id);
  try{
   localStorage.setItem(extraProgressKey,JSON.stringify([...next].sort()));
   extraProgress=next;
   progressStatus.textContent=on?label+' çalışıldı olarak işaretlendi.':label+' için işaret kaldırıldı.';
  }catch{progressStatus.textContent='Tarayıcı ilerlemeyi kaydedemedi. İşaret değiştirilmedi.';}
  showExtraProgress();
 }
 const E=(tag,name,attrs={})=>{
  const e=document.createElement(tag);if(name!==undefined)e.textContent=name;
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);return e;
 };
 const normal=s=>String(s).toLowerCase().replaceAll('ı','i').replaceAll('ß','ss')
   .normalize('NFD').replace(/\p{M}/gu,'').replaceAll('genetiv','genitiv');
 const matching=(v,term)=>term.every(w=>normal(v).includes(w));
 function disclosure(title,body,open=false){
  const outer=E('details',undefined,{class:'guide-entry'});outer.open=open;
  outer.append(E('summary',title),body);return outer;
 }
 function table(title,heads,rows){
  const w=E('div',undefined,{class:'guide-table-wrap',tabindex:'0','aria-label':title});
  const t=E('table',undefined,{class:'guide-table'});
  t.append(E('caption',title));
  const h=E('thead'),r=E('tr');for(const col of heads)r.append(E('th',col,{scope:'col'}));
  h.append(r);t.append(h);
  const b=E('tbody');for(const row of rows){
   const rr=E('tr');row.forEach((v,i)=>rr.append(i?E('td',v):E('th',v,{scope:'row'})));b.append(rr);
  }
  t.append(b);w.append(t);return w;
 }
 function drawTables(terms){
  const results=guideTables.filter(x=>matching([x.title,x.tags,x.intro,x.tables,x.notes].flat(Infinity).join(' '),terms));
  for(const item of results){
   const body=E('div',undefined,{class:'guide-body'});
   if(item.intro)body.append(E('p',item.intro));
   for(const [title,heads,rows] of item.tables)body.append(table(title,heads,rows));
   if(item.notes?.length){const l=E('ul',undefined,{class:'guide-notes'});for(const n of item.notes)l.append(E('li',n));body.append(l);}
   root.append(disclosure(item.title,body,terms.length?results.length<=5:root.children.length===0));
  }
  return results.length;
 }
 function chapterCoverage(n){
  const item=typeof kapitelKapsam==='undefined'?null:kapitelKapsam[n];if(!item)return null;
  const panel=E('details',undefined,{class:'guide-coverage'});
  panel.append(E('summary','Kapsam ve kitap alıştırmaları'));
  const info=typeof kitapIndeks==='undefined'?null:kitapIndeks[n];
  if(info)panel.append(E('p','Kitap s. '+info[0]+'–'+info[1]+' · '+info[4]+' numaralı alıştırma grubu.',{class:'book-small'}));
  if(item.newCards)panel.append(E('p',item.newCards+' yeni hedefli kart eklendi. Kitaptaki açık uçlu çalışmalar, PDF’den yapılır.',{class:'book-small'}));
  const types=E('dl',undefined,{class:'guide-coverage-list'});
  for(const [label,key] of [['Kartlarda çalışılanlar','covered'],['Kitaptaki alıştırma türleri','types'],['Kitaptan ayrıca çalış','gaps']]){
   const values=item[key];if(!values?.length)continue;
   const cell=E('dd'),list=E('ul');for(const v of values)list.append(E('li',v));cell.append(list);
   types.append(E('dt',label),cell);
  }
  panel.append(types);
  const links=E('div',undefined,{class:'guide-inline'});
  for(const [label,book] of [['Bu Kapitel’e geç',false],['Kitaptan çalış',true]]){
   const b=E('button',label,{type:'button'});
   b.onclick=()=>{
    if(typeof selectSource!=='function')return;
    if(document.getElementById('studySource')?.value!=='kapitel-'+n)selectSource('kapitel-'+n);
    d.close();
    if(book){const toggle=document.getElementById('bookToggle');if(toggle&&toggle.getAttribute('aria-expanded')!=='true')toggle.click();toggle?.focus({preventScroll:true});}
    else document.getElementById('studySource')?.focus({preventScroll:true});
   };
   links.append(b);
  }
  panel.append(links);return panel;
 }
 function drawChapters(terms){
  const active=Number(document.getElementById('studySource')?.value?.replace('kapitel-',''));
  const all=studyData.map((r,i)=>({r,n:i+1})).filter(({r,n})=>matching(['kapitel',n,...r.slice(0,6),typeof kapitelKapsam==='undefined'?'':Object.values(kapitelKapsam[n]||{}).flat().join(' ')].join(' '),terms));
  for(const {n,r} of all){
   const [title,pages,rule,diagram,example,tr]=r;
   const body=E('div',undefined,{class:'guide-body'});
   body.append(E('p',rule),E('p',diagram,{lang:'de'}));
   const ex=E('div',undefined,{class:'guide-example'});
   ex.append(E('p',example,{lang:'de'}),E('p',tr));body.append(ex);
   body.append(E('a','Konu anlatımı · Kitap s. '+pages+' →',{href:'studio.html?v=22#kapitel-'+n}));
   const scope=chapterCoverage(n);if(scope)body.append(scope);
   const entry=disclosure(n+'. '+title,body,n===active||all.length===1);
   if(n===active)entry.dataset.guideActive='true';
   root.append(entry);
  }
  return all.length;
 }
 function drawBook(terms){
  if(typeof bookWorkspace==='undefined' || !bookWorkspace.references)return 0;
  let n=0;
  const refs=bookWorkspace.references();
  extraProgress=loadExtraProgress();practiceInputs=new Map();practiceTotals=new Map();
  for(const ref of refs){
   if(!ref.progressKind)continue;
   if(!practiceTotals.has(ref.progressKind))practiceTotals.set(ref.progressKind,new Set());
   for(const [,page] of ref.pages)practiceTotals.get(ref.progressKind).add(ref.progressKind+'-'+page);
  }
  progressInfo=E('p','',{class:'book-small'});
  progressStatus=E('p','',{class:'book-small',role:'status'});
  root.append(progressInfo,progressStatus);
  for(const ref of refs){
   if(!matching([ref.title,ref.note,ref.pages.map(x=>x[0])].flat().join(' '),terms))continue;
   const body=E('div',undefined,{class:'guide-body'});body.append(E('p',ref.note));
   const buttons=E('div',undefined,ref.progressKind?{}:{class:'guide-inline'});
   const message=E('p','',{role:'status',class:'book-small'});
   for(const [label,page,type] of ref.pages){
    const button=E('button',label,{type:'button'});
    button.onclick=()=>{const result=bookWorkspace.openReference(page,type);message.textContent=result||'';};
    if(ref.progressKind){
     const id=ref.progressKind+'-'+page;
     const row=E('div',undefined,{class:'guide-inline'});
     const select=E('label','',{class:'guide-inline book-small'});
     const check=E('input',undefined,{type:'checkbox','aria-label':label+' · Çalıştım'});
     check.addEventListener('change',()=>saveExtraMark(id,check.checked,label));
     if(!practiceInputs.has(id))practiceInputs.set(id,[]);
     practiceInputs.get(id).push(check);
     select.append(check,E('span','Çalıştım'));row.append(button,select);buttons.append(row);
    }else buttons.append(button);
   }
   body.append(buttons,message);
   const link=E('a','Kaynak PDF’lerini bağla →',{href:'studio.html?v=22#sourceCenter'});
   body.append(link);root.append(disclosure(ref.title,body,n++===0));
  }
  showExtraProgress();
  return n;
 }
 function draw(){
  root.replaceChildren();
  const terms=normal(q.value).trim().split(/\s+/).filter(Boolean);
  for(const b of tabs)b.setAttribute('aria-pressed',String(b.dataset.guideView===mode));
  const n=mode==='chapters'?drawChapters(terms):mode==='book'?drawBook(terms):drawTables(terms);
  count.textContent=n?n+(mode==='chapters'?' Kapitel':mode==='book'?' kaynak bölümü':' konu'):'Sonuç yok. Bir kelimeyi kısaltmayı veya diğer sekmeyi dene.';
  sc.scrollTop=0;
  if(mode==='chapters'&&!terms.length){
   root.querySelector('[data-guide-active=true]')?.scrollIntoView({block:'nearest'});
  }
 }
 for(const b of document.querySelectorAll('[data-guide-open]')){
  b.addEventListener('click',()=>{
   if(!d.open)d.showModal();
   draw();document.getElementById('guideTitle').focus({preventScroll:true});
  });
 }
 for(const b of tabs)b.addEventListener('click',()=>{mode=b.dataset.guideView;q.value='';draw();});
 q.addEventListener('input',draw);
 window.addEventListener('storage',e=>{
  if(mode==='book'&&(e.key===extraProgressKey||e.key===null)){
   extraProgress=loadExtraProgress();showExtraProgress();
  }
 });
})();
