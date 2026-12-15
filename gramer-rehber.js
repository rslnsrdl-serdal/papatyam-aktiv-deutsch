'use strict';
(()=>{
 const d=document.getElementById('grammarGuide');if(!d)return;
 const q=document.getElementById('guideSearch'),root=document.getElementById('guideContent'),count=document.getElementById('guideCount');
 const sc=document.getElementById('guideScroll');
 const tabs=[...d.querySelectorAll('[data-guide-view]')];
 let mode='tables';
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
 function drawChapters(terms){
  const active=Number(document.getElementById('studySource')?.value?.replace('kapitel-',''));
  const all=studyData.map((r,i)=>({r,n:i+1})).filter(({r,n})=>matching(['kapitel',n,...r.slice(0,6)].join(' '),terms));
  for(const {n,r} of all){
   const [title,pages,rule,diagram,example,tr]=r;
   const body=E('div',undefined,{class:'guide-body'});
   body.append(E('p',rule),E('p',diagram,{lang:'de'}));
   const ex=E('div',undefined,{class:'guide-example'});
   ex.append(E('p',example,{lang:'de'}),E('p',tr));body.append(ex);
   body.append(E('a','Konu anlatımı · Kitap s. '+pages+' →',{href:'studio.html?v=22#kapitel-'+n}));
   const entry=disclosure(n+'. '+title,body,n===active||all.length===1);
   if(n===active)entry.dataset.guideActive='true';
   root.append(entry);
  }
  return all.length;
 }
 function drawBook(terms){
  if(typeof bookWorkspace==='undefined' || !bookWorkspace.references)return 0;
  let n=0;
  for(const ref of bookWorkspace.references()){
   if(!matching([ref.title,ref.note,ref.pages.map(x=>x[0])].flat().join(' '),terms))continue;
   const body=E('div',undefined,{class:'guide-body'});body.append(E('p',ref.note));
   const buttons=E('div',undefined,{class:'guide-inline'});
   const message=E('p','',{role:'status',class:'book-small'});
   for(const [label,page,type] of ref.pages){
    const button=E('button',label,{type:'button'});
    button.onclick=()=>{const result=bookWorkspace.openReference(page,type);message.textContent=result||'';};
    buttons.append(button);
   }
   body.append(buttons,message);
   const link=E('a','Kaynak PDF’lerini bağla →',{href:'studio.html?v=22#sourceCenter'});
   body.append(link);root.append(disclosure(ref.title,body,n++===0));
  }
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
})();
