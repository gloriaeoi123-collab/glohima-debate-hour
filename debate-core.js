/* Gateway Debate Hour — shared course records; local working copy for teachers. */
(() => {
 'use strict';
 const original=window.GATEWAY_DEBATE;
 if(!original)throw Error('Missing course-data.js');
 const clone=x=>JSON.parse(JSON.stringify(x));
 const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
 const sections=[['words','Words in Circulation'],['forum','The Forum']];
 const valid=x=>x?.schema===1&&x.key===original.key&&x.years&&Object.keys(x.years).length&&Array.isArray(x.materials);
 const q=new URLSearchParams(location.search);
 const teacher=document.body.dataset.page!=='student'&&!(document.body.dataset.page==='session'&&q.has('view'));
 let working=clone(original),db=null,base=original.revision,localOnly=false;
 const readDB=()=>new Promise((resolve,reject)=>{const r=db.transaction('courses').objectStore('courses').get(original.key);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
 const writeDB=v=>new Promise((resolve,reject)=>{const t=db.transaction('courses','readwrite');t.objectStore('courses').put(v,original.key);t.oncomplete=resolve;t.onerror=()=>reject(t.error)});
 async function init(){
  if(!teacher)return working;
  try{
   db=await new Promise((resolve,reject)=>{const r=indexedDB.open('GatewayDebateHour-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('courses');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});
   const saved=await readDB();
   if(saved&&valid(saved.course)){
    if(saved.base===base||saved.course.revision===base){working=saved.course;await writeDB({base,course:working});}
    else if(confirm('GitHub has a newer/different course file. Keep the work saved in this browser? Cancel loads the published file.')){working=saved.course;await writeDB({base,course:working});}
    else await writeDB({base,course:working});
   }
  }catch(e){localOnly=true;}
  return working;
 }
 const ready=init();
 async function refresh(){
  if(db&&!localOnly){const stored=await readDB();if(stored&&valid(stored.course)){if(stored.base!==base&&stored.course.revision!==base)throw Error('The course file changed in another tab. Reload this page after saving your work.');working=stored.course;}}
  return working;
 }
 async function mutate(fn){
  await ready;
  if(!db||localOnly){const next=clone(working);fn(next);next.revision=uid();working=next;return working;}
  return new Promise((resolve,reject)=>{
   let next,problem;const t=db.transaction('courses','readwrite'),store=t.objectStore('courses'),r=store.get(original.key);
   r.onsuccess=()=>{
    try{
     const stored=r.result;if(stored&&valid(stored.course)&&stored.base!==base&&stored.course.revision!==base)throw Error('The course file changed in another tab. Reload before saving.');
     next=clone(stored&&valid(stored.course)?stored.course:working);fn(next);next.revision=uid();store.put({base,course:next},original.key);
    }catch(e){problem=e;t.abort();}
   };
   t.oncomplete=()=>{working=next;resolve(working)};t.onabort=()=>reject(problem||t.error||Error('The browser could not save the course.'));t.onerror=()=>{};
  });
 }
 function download(name,content,type='text/plain'){
  const url=URL.createObjectURL(new Blob([content],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }
 function exportCourse(snapshot=working){download('course-data.js','window.GATEWAY_DEBATE = '+JSON.stringify(snapshot,null,2).replace(/</g,'\\u003c')+';\n','text/javascript');}
 function sorted(sessions){return [...sessions].sort((a,b)=>(b.date||'').localeCompare(a.date||'')||String(b.number||'').localeCompare(String(a.number||''),undefined,{numeric:true}));}
 function setStatus(sessions,id,status){
  const s=sessions.find(x=>x.id===id);if(!s)throw Error('Session no longer exists.');
  const wasCurrent=s.status==='published';
  if(status==='published'){
   for(const other of sessions)if(other.id!==id&&other.status==='published'){other.status='archived';other.replacedBy=id;}
   delete s.replacedBy;
  }
  s.status=status;
  if(wasCurrent&&status==='draft'){
   const prev=sorted(sessions.filter(x=>x.status==='archived'&&x.replacedBy===id))[0];if(prev){prev.status='published';delete prev.replacedBy;}
  }
 }
 const blankActivity=()=>({id:uid(),ref:uid(),title:'',text:'',url:'',label:'',topics:'',images:[],attachments:[]});
 const blankSession=()=>({id:uid(),date:'',number:'',title:'',status:'draft',sections:{words:[],forum:[]},coverage:null});
 const hasContent=e=>!!(e.title?.trim()||e.text?.trim()||e.url?.trim()||e.images?.length||e.attachments?.length);
 const signature=e=>JSON.stringify([e.title||'',e.text||'',e.url||'',e.label||'',e.topics||'',e.images||[],e.attachments||[]]);
 const sessionContent=s=>sections.flatMap(([key])=>(s.sections[key]||[]).filter(hasContent).map(e=>({section:key,...e})));
 const yearLabel=y=>working.years[y]?.label||y.replace('-','–');
 const selectedYear=()=>working.years[q.get('year')]?q.get('year'):working.activeYear;
 const titleOf=e=>e.title?.trim()||e.text?.trim().split('\n')[0].slice(0,100)||e.url||e.attachments?.[0]?.name||'New activity';
 const sessionTitle=s=>s.title?.trim()||'Session '+(s.number||'');
 const coverageRows=c=>Object.entries(c.years).flatMap(([year,y])=>y.sessions.flatMap(s=>(s.coverage?.items||[]).map(i=>({...i,year,date:s.date,session:s.id,sessionTitle:sessionTitle(s)}))));
 function copyToBank(c,entry,section){
  const existing=c.materials.find(m=>m.section===section&&signature(m.activity)===signature(entry));
  if(existing)return {added:false,ref:existing.activity.ref};
  c.materials.push({id:uid(),section,activity:clone({...entry,id:uid()})});return {added:true,ref:entry.ref};
 }
 const safeURL=v=>{try{const u=new URL(String(v||'').trim());return ['http:','https:'].includes(u.protocol)?u.href:null}catch{return null}};
 const imageOK=v=>typeof v==='string'&&/^data:image\/(png|jpeg|gif|webp);base64,[A-Za-z0-9+/=]+$/.test(v);
 const fileOK=v=>typeof v==='string'&&/^data:application\/octet-stream;base64,[A-Za-z0-9+/=]*$/.test(v);
 const readFile=(f,type)=>new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result);r.onerror=()=>reject(Error('Could not read '+f.name));r.readAsDataURL(new Blob([f],{type}));});
 const url=(page,y,id,mode)=>page+'?'+new URLSearchParams({year:y,...(id?{[mode||'id']:id}:{})}).toString();
 window.GD={original,teacher,ready,clone,uid,sections,refresh,mutate,download,exportCourse,sorted,setStatus,blankActivity,blankSession,hasContent,signature,sessionContent,yearLabel,selectedYear,titleOf,sessionTitle,coverageRows,copyToBank,safeURL,imageOK,fileOK,readFile,url,q,get work(){return working},get localOnly(){return localOnly}};
})();
