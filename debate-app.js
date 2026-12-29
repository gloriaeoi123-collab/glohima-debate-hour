(async()=>{
'use strict';
const C=window.GD,app=document.getElementById('app'),page=document.body.dataset.page;
const E=(tag,text,cls)=>{const a=document.createElement(tag);if(text!==undefined&&text!==null)a.textContent=text;if(cls)a.className=cls;return a};
const B=(text,fn,cls)=>{const a=E('button',text,cls);a.type='button';a.onclick=fn;return a};
const L=(text,href,cls)=>{const a=E('a',text,cls);a.href=href;return a};
const N=(text,cls)=>E('p',text,cls);
const sectionName=k=>C.sections.find(([key])=>key===k)?.[1]||k;
const fmt=date=>date?new Date(date+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'}):'No date';
const statusLabel=s=>s.status==='published'?'Current session':s.status==='archived'?'Previous session':'Draft';
const statusPill=s=>E('span',statusLabel(s),'pill '+(s.status==='published'?'current':''));
const field=(parent,label,value,onChange,kind='text',placeholder='')=>{const l=E('label',label),v=E(kind==='textarea'?'textarea':'input');if(kind!=='textarea')v.type=kind;v.value=value||'';v.placeholder=placeholder;v.oninput=()=>onChange(v.value);l.append(v);parent.append(l);return v};
const select=(options,value)=>{const s=E('select');for(const [v,t] of options){const o=E('option',t);o.value=v;s.append(o)}s.value=value;return s};
const label=(label,control)=>{const l=E('label',label);l.append(control);return l};
let year,notice=null,pending=0,dirty=false,busy=false;
function status(text,error=false){if(notice){notice.textContent=text;notice.classList.toggle('error',error)}}
function changed(){dirty=true;status('Unsaved changes.')}
function checkPending(){if(pending){status('Wait for attachments to finish loading.',true);return false}return true}
window.addEventListener('beforeunload',e=>{if(dirty||pending){e.preventDefault();e.returnValue=''}});
function yearSelect(target){const s=select(Object.keys(C.work.years).sort().reverse().map(y=>[y,C.yearLabel(y)]),year);s.className='year-select';s.setAttribute('aria-label','Academic year');s.onchange=()=>{location.href=C.url(target,s.value)};return s}
function header(title,extra){
 app.replaceChildren();document.getElementById('subtitle').textContent=C.yearLabel(year)+' · Advanced English';
 const row=E('div',null,'page-head');row.append(E('h2',title));if(extra)row.append(extra);app.append(row);notice=E('p','','status');notice.setAttribute('role','status');app.append(notice);
}
function teacherNav(){const nav=E('nav',null,'toolbar no-print');nav.setAttribute('aria-label','Teacher Workspace');nav.append(L('Teacher Workspace',C.url('workspace.html',year),'button minor'),L('Materials Bank',C.url('materials.html',year),'button minor'),L('Coverage Register',C.url('coverage.html',year),'button minor'),L('Student website',C.url('index.html',year),'button minor'));app.prepend(nav)}
function sectionLink(id){return B('Jump to '+sectionName(id),()=>document.getElementById('section-'+id)?.scrollIntoView({block:'start'}),'minor')}
function dialog(title){
 const d=E('dialog',null,'dialog');const h=E('h2',title);h.id='dialog-'+C.uid();d.setAttribute('aria-labelledby',h.id);d.append(h);document.body.append(d);d.addEventListener('close',()=>d.remove());return d;
}
function downloadAttached(a){if(!C.fileOK(a.data))return;const b=atob(a.data.split(',')[1]),bytes=new Uint8Array(b.length);for(let i=0;i<b.length;i++)bytes[i]=b.charCodeAt(i);C.download(a.name,bytes,'application/octet-stream')}
function showActivity(parent,e){
 const a=E('article',null,'student-activity');a.append(E('h3',C.titleOf(e)));if(e.text)a.append(E('div',e.text,'content-text'));
 for(const src of e.images||[]){if(C.imageOK(src)){const img=E('img');img.src=src;img.alt=e.title||'Activity image';a.append(img);}}
 if(e.url){const u=C.safeURL(e.url);if(u){const link=L(e.label||'Open resource',u,'button');link.target='_blank';link.rel='noopener noreferrer';a.append(link);}else a.append(N(e.url,'content-text'));}
 for(const f of e.attachments||[])if(C.fileOK(f.data))a.append(B('Download '+f.name,()=>downloadAttached(f),'minor'));
 parent.append(a);
}
function sessionCard(s,student=false){
 const r=E('article',null,'row-card'),info=E('div',null,'row-info');
 const href=C.url('session.html',year,s.id,student?'view':'id');
 info.append(L(C.sessionTitle(s),href,'row-title'),N(fmt(s.date)+(student?'':' · '+C.sessionContent(s).length+' activities'),'small'));
 if(!student)info.append(statusPill(s));
 const a=E('div',null,'actions');a.append(L(student?'Open session':'Edit',href,'button '+(s.status==='published'?'primary':'minor')));
 if(!student){a.append(L('Coverage',C.url('coverage.html',year,s.id),'button minor'),L('Duplicate',C.url('session.html',year,s.id,'copy'),'button minor'));}
 r.append(info,a);return r;
}
function sectionBox(key,root){const box=E('section',null,'session-section '+key);box.id='section-'+key;box.append(E('h2',sectionName(key),'section-title'));const inner=E('div',null,'section-inner');box.append(inner);root.append(box);return inner;}
function renderStudent(){
 header('Academic year',yearSelect('index.html'));const list=C.sorted(C.work.years[year].sessions.filter(s=>s.status!=='draft'));const current=list.find(s=>s.status==='published');
 const box=E('div',null,'hero');box.append(E('p','Current session','small'));
 if(current){box.append(E('h2',C.sessionTitle(current)),N(fmt(current.date)),L('Open Debate Hour',C.url('session.html',year,current.id,'view'),'button primary'));}
 else{box.append(E('h2','No current session yet'),N('Your teacher will publish the session here when it is ready.'))}app.append(box);
 const old=list.filter(s=>s.status==='archived');const arch=E('section',null,'panel-section');arch.append(E('h3','Previous sessions'));if(old.length){for(const s of old)arch.append(sessionCard(s,true));}else arch.append(N('No previous sessions in the new website yet.','empty'));
 app.append(arch);
 if(year==='2026-2027'){const legacy=L('First-term materials — Google Sites','https://sites.google.com/view/formatiu-lesson-plan-2026-2027/home','button minor');legacy.target='_blank';legacy.rel='noopener noreferrer';app.append(legacy);}
}
async function exportNow(){try{await C.refresh();C.exportCourse();status('Downloaded course-data.js. Upload it to the root of your GitHub repository.');}catch(e){status(e.message,true)}}
async function addYear(){
 const next=prompt('Enter the starting year (for example 2027 for 2027–2028).');if(next===null)return;
 if(!/^20\d{2}$/.test(next.trim())){status('Enter a four-digit year, for example 2027.',true);return;}
 const y=Number(next.trim()),key=y+'-'+(y+1);
 try{const saved=await C.mutate(c=>{if(c.years[key])throw Error('This academic year already exists.');c.years[key]={label:y+'–'+(y+1),sessions:[]}});C.exportCourse(saved);location.href=C.url('workspace.html',key);}catch(e){status(e.message,true)}
}
async function setCurrentYear(){if(!confirm('Make '+C.yearLabel(year)+' the default academic year on the student website?'))return;
 try{const saved=await C.mutate(c=>{c.activeYear=year});C.exportCourse(saved);renderWorkspace();status('Current academic year changed. Upload course-data.js to GitHub.');}catch(e){status(e.message,true)}
}
function renderWorkspace(){
 header('Teacher Workspace',yearSelect('workspace.html'));const actions=E('div',null,'toolbar');actions.append(L('New individual session',C.url('session.html',year),'button primary'),B('Export course-data.js',exportNow),B('Add academic year',addYear,'minor'),L('Student website',C.url('index.html',year),'button minor'));if(year!==C.work.activeYear)actions.append(B('Make current academic year',setCurrentYear,'minor'));app.append(actions);
 const tools=E('div',null,'feature-grid');for(const [title,desc,href] of [['Materials Bank',C.work.materials.length+' reusable materials · shared across academic years',C.url('materials.html',year)],['Coverage Register','What was actually used, and when',C.url('coverage.html',year)]]){const link=L('',href,'feature');link.append(E('strong',title),E('span',desc));tools.append(link)}app.append(tools);
 const list=C.sorted(C.work.years[year].sessions),sessions=E('section',null,'panel-section');sessions.append(E('h3','Individual sessions'));
 for(const [name,st] of [['Current session','published'],['Saved for editing','draft'],['Previous sessions','archived']]){
  const matching=list.filter(s=>s.status===st);if(!matching.length)continue;
  sessions.append(E('h4',name));matching.forEach(s=>sessions.append(sessionCard(s)));
 }
 if(!list.length)sessions.append(N('No sessions created yet.','empty'));app.append(sessions);
 if(year==='2026-2027'){const legacy=L('First-term Google Sites archive','https://sites.google.com/view/formatiu-lesson-plan-2026-2027/home','button minor');legacy.target='_blank';legacy.rel='noopener noreferrer';app.append(legacy);}
}
function resourceFields(root,entry,onChange){
 const container=E('div',null,'resource-list');
 const redraw=()=>{container.replaceChildren();for(const [i,src] of (entry.images||[]).entries()){if(!C.imageOK(src))continue;const img=E('img');img.src=src;img.alt='Attached image';container.append(img,B('Remove image',()=>{entry.images.splice(i,1);onChange();redraw()},'minor danger'));}for(const [i,a] of (entry.attachments||[]).entries()){container.append(B(a.name,()=>downloadAttached(a),'minor'),B('Remove file',()=>{entry.attachments.splice(i,1);onChange();redraw()},'minor danger'));}};
 const choose=(kind)=>{const inp=E('input');inp.type='file';inp.hidden=true;inp.multiple=true;if(kind==='image')inp.accept='image/png,image/jpeg,image/gif,image/webp';root.append(inp);inp.onchange=async()=>{pending++;try{for(const f of Array.from(inp.files||[])){if(f.size>20*1024*1024)throw Error('Use a link for attachments larger than 20 MB.');if(kind==='image'){if(!['image/png','image/jpeg','image/gif','image/webp'].includes(f.type))throw Error('Choose a PNG, JPEG, GIF or WebP image.');entry.images.push(await C.readFile(f,f.type));}else entry.attachments.push({name:f.name,data:await C.readFile(f,'application/octet-stream')});onChange();}}catch(e){alert(e.message)}finally{pending--;inp.remove();redraw()}};inp.click()};
 const actions=E('div',null,'actions');actions.append(B('+ Image',()=>choose('image'),'minor'),B('+ File',()=>choose('file'),'minor'));root.append(actions,container);redraw();
}
function activityFields(root,entry,onChange){
 field(root,'Activity title',entry.title,v=>{entry.title=v;onChange()},'text','Name of the activity');
 field(root,'Classroom content / instructions',entry.text,v=>{entry.text=v;onChange()},'textarea','Instructions, prompts or text');
 field(root,'Resource link',entry.url,v=>{entry.url=v;onChange()},'url','https://…');
 field(root,'Link text (optional)',entry.label,v=>{entry.label=v;onChange()},'text','Open resource');
 field(root,'Topic / vocabulary keywords (optional)',entry.topics,v=>{entry.topics=v;onChange()},'text','Useful for checking repeated or related materials');
 const additional=E('details');additional.append(E('summary','Additional resources'));resourceFields(additional,entry,onChange);root.append(additional);
}
function validateActivity(e){return !e.url?.trim()||!!C.safeURL(e.url)}
function renderPresentation(s,preview=false,onEdit){
 header(C.sessionTitle(s));const top=E('div',null,'toolbar no-print');if(preview)top.append(B('← Back to editing',onEdit,'primary'));else top.append(L('← Debate Hour',C.url('index.html',year),'button minor'));top.append(B('Print session',()=>window.print(),'minor'));app.prepend(top);
 app.append(N(fmt(s.date),'date-label'));const nav=E('nav',null,'section-nav no-print');for(const [key] of C.sections)if((s.sections[key]||[]).some(C.hasContent))nav.append(sectionLink(key));if(nav.children.length)app.append(nav);
 for(const [key] of C.sections){const entries=(s.sections[key]||[]).filter(C.hasContent);if(!entries.length)continue;const inner=sectionBox(key,app);entries.forEach(e=>showActivity(inner,e));}
 if(!C.sessionContent(s).length)app.append(N('No activities have been added to this session.','empty'));
}
function materialRow(m,onEdit,onRemove){
 const r=E('article',null,'row-card'),info=E('div',null,'row-info'),e=m.activity;
 info.append(E('div',C.titleOf(e),'row-title'),N(sectionName(m.section)+(e.topics?' · '+e.topics:''),'small'));
 const uses=C.coverageRows(C.work).filter(x=>x.ref===e.ref&&['used','partial'].includes(x.status)).sort((a,b)=>b.date.localeCompare(a.date));if(uses.length)info.append(N('Last recorded use: '+fmt(uses[0].date)+' · '+uses[0].year,'small'));
 if(e.url&&C.safeURL(e.url)){const link=L(e.label||'Open resource',C.safeURL(e.url),'small');link.target='_blank';link.rel='noopener noreferrer';info.append(link);}
 const act=E('div',null,'actions');act.append(B('Edit',onEdit,'minor'),B('Remove',onRemove,'minor danger'));r.append(info,act);return r;
}
function renderMaterials(){
 header('Materials Bank');teacherNav();app.append(N('A reusable collection shared across academic years. Copy materials into sessions without removing them from this bank.','small'));
 const controls=E('div',null,'toolbar'),search=E('input');search.placeholder='Search titles or keywords…';search.setAttribute('aria-label','Search materials');search.className='filter';controls.append(B('+ Add material',()=>editMaterial(null),'primary'),B('Export course-data.js',exportNow,'minor'),search);app.append(controls);const listing=E('div');app.append(listing);
 const draw=()=>{listing.replaceChildren();const term=search.value.toLowerCase();for(const [key,name] of C.sections){const group=E('section',null,'panel-section');group.append(E('h3',name));const matches=C.work.materials.filter(m=>m.section===key&&[m.activity.title,m.activity.text,m.activity.topics,m.activity.url].join(' ').toLowerCase().includes(term));for(const m of matches)group.append(materialRow(m,()=>editMaterial(m),()=>removeMaterial(m)));if(!matches.length)group.append(N('No matching materials.','empty'));listing.append(group)}};
 search.oninput=draw;draw();
 async function removeMaterial(m){if(!confirm('Remove this material from the bank? Session copies are retained.'))return;try{const saved=await C.mutate(c=>{c.materials=c.materials.filter(x=>x.id!==m.id)});C.exportCourse(saved);renderMaterials();status('Removed. Upload course-data.js to GitHub.')}catch(e){status(e.message,true)}}
 function editMaterial(m){
  const d=dialog(m?'Edit material':'Add material'),entry=m?C.clone(m.activity):C.blankActivity(),category=select(C.sections,m?.section||'words'),notice=E('p','','status');d.append(label('Section',category));activityFields(d,entry,()=>{});
  const actions=E('div',null,'actions'),save=B('Save material',async()=>{
   if(!checkPending())return;if(!C.hasContent(entry)){notice.textContent='Add a title, instructions or resource.';return}if(!validateActivity(entry)){notice.textContent='Enter a complete HTTP or HTTPS resource link.';return}
   save.disabled=true;
   try{const saved=await C.mutate(c=>{if(m){const i=c.materials.findIndex(x=>x.id===m.id);if(i<0||JSON.stringify(c.materials[i])!==JSON.stringify(m))throw Error('This material has changed. Close and reopen it before editing.');c.materials[i]={id:m.id,section:category.value,activity:entry};}else C.copyToBank(c,entry,category.value);});C.exportCourse(saved);d.close();renderMaterials();status('Saved to the bank. Upload course-data.js to GitHub.');}
   catch(e){notice.textContent=e.message;save.disabled=false}
  },'primary');actions.append(B('Cancel',()=>{if(!pending)d.close()}),save);d.append(notice,actions);d.addEventListener('cancel',e=>{if(pending)e.preventDefault()});d.showModal();
 }
}
let lesson=null,recordBaseline=null,openItems=new Set(),sessionId=null,previewing=false;
function loadEditor(){
 const id=C.q.get('id'),copy=C.q.get('copy'),sourceYear=C.q.get('sourceYear')||year;
 const source=C.work.years[sourceYear]?.sessions.find(s=>s.id===(id||copy));
 if(id&&!source){header('Session unavailable');teacherNav();app.append(N('The saved session was not found. Return to the Teacher Workspace.','empty'));return;}
 if(copy&&!source){header('Session unavailable');teacherNav();app.append(N('The session to duplicate was not found.','empty'));return;}
 lesson=source?C.clone(source):C.blankSession();sessionId=id||null;recordBaseline=id?JSON.stringify(source):null;
 if(copy){lesson.id=C.uid();lesson.date='';lesson.number='';lesson.status='draft';lesson.coverage=null;delete lesson.replacedBy;for(const e of C.sessionContent(lesson)){const actual=lesson.sections[e.section].find(x=>x.id===e.id);actual.id=C.uid()}}
 renderEditor();
}
function captureOpen(){for(const d of app.querySelectorAll('details.entry')){if(d.open)openItems.add(d.dataset.id);else openItems.delete(d.dataset.id)}}
function renderEditor(){
 captureOpen();previewing=false;header('Individual Session');teacherNav();const actions=E('div',null,'toolbar'),save=B(lesson.status==='draft'?'Save for editing':'Save changes',()=>saveSession('save'),'primary'),publish=B(lesson.status==='archived'?'Make current session':'Publish for students',()=>saveSession('publish')),unpublish=B('Unpublish',()=>saveSession('unpublish'),'danger');publish.hidden=lesson.status==='published';unpublish.hidden=!sessionId||lesson.status==='draft';
 actions.append(save,publish,unpublish,B('Classroom view',()=>{captureOpen();previewing=true;renderPresentation(lesson,true,renderEditor)},'minor'));
 if(sessionId)actions.append(B('Duplicate for another year',()=>duplicateYear(),'minor'));
 app.append(actions,N(sessionId?statusLabel(lesson):'New session — not saved','small'));const meta=E('div',null,'session-meta');field(meta,'Session number',lesson.number,v=>{lesson.number=v;changed()},'text','e.g. 13');field(meta,'Session date',lesson.date,v=>{lesson.date=v;changed()},'date');field(meta,'Session title (optional)',lesson.title,v=>{lesson.title=v;changed()},'text','e.g. January discussion');app.append(meta);
 const nav=E('nav',null,'section-nav');for(const [k] of C.sections)nav.append(sectionLink(k));app.append(nav);
 for(const [key] of C.sections){
  const inner=sectionBox(key,app);inner.append(B('Add from Materials Bank',()=>chooseMaterials(key),'minor'));const list=lesson.sections[key]||(lesson.sections[key]=[]);
  list.forEach((entry,index)=>{
   const d=E('details',null,'entry');d.dataset.id=entry.id;d.id='activity-'+entry.id;d.open=openItems.has(entry.id);
   const summary=E('summary'),title=E('span',C.titleOf(entry));summary.append(E('span','Item '+(index+1),'entry-num'),title);d.append(summary);const fields=E('div',null,'entry-fields');d.append(fields);
   const order=E('div',null,'actions'),up=B('↑ Move up',()=>move(index-1),'minor'),down=B('↓ Move down',()=>move(index+1),'minor');up.disabled=index===0;down.disabled=index===list.length-1;order.append(up,down,B('+ Insert before',()=>insert(index),'minor'));fields.append(order);
   let bank;activityFields(fields,entry,()=>{title.textContent=C.titleOf(entry);if(bank)bank.disabled=!C.hasContent(entry);changed()});
   const bottom=E('div',null,'actions');bank=B('Add to Materials Bank',()=>copyMaterial(entry,key),'minor');bank.disabled=!C.hasContent(entry);fields.addEventListener('input',()=>{bank.disabled=!C.hasContent(entry)});bottom.append(B('+ Insert after',()=>insert(index+1),'minor'),bank,B('Remove item',()=>{if(C.hasContent(entry)&&!confirm('Remove this activity from the session?'))return;list.splice(index,1);changed();renderEditor()},'minor danger'));fields.append(bottom);
   inner.append(d);
   function move(to){if(to<0||to>=list.length)return;captureOpen();list.splice(index,1);list.splice(to,0,entry);changed();renderEditor();document.getElementById('activity-'+entry.id)?.scrollIntoView({block:'start'})}
   function insert(at){addEntry(key,at)}
  });
  inner.append(B('+ Add activity',()=>addEntry(key,list.length),'primary'));
 }
 if(dirty)status('Unsaved changes.');
 if(C.localOnly)app.append(N('Browser storage is not available. Save and upload your course-data.js before leaving.','callout'));
}
function addEntry(key,at){captureOpen();const e=C.blankActivity();lesson.sections[key].splice(at,0,e);openItems.add(e.id);changed();renderEditor();const card=document.getElementById('activity-'+e.id);card?.scrollIntoView({block:'start'});card?.querySelector('input')?.focus({preventScroll:true})}
async function chooseMaterials(key){
 try{await C.refresh()}catch(e){status(e.message,true);return}
 const d=dialog('Add to '+sectionName(key)),search=E('input'),filter=select([['all','All materials'],...C.sections],key),list=E('div',null,'dialog-list'),selected=new Set();
 search.placeholder='Search materials…';search.setAttribute('aria-label','Search materials');d.append(label('Section',filter),search,list);
 const actions=E('div',null,'actions'),add=B('Add selected materials',()=>{if(!selected.size)return;captureOpen();for(const m of C.work.materials.filter(m=>selected.has(m.id))){const e=C.clone(m.activity);e.id=C.uid();lesson.sections[key].push(e);}d.close();changed();renderEditor();status('Materials added to '+sectionName(key)+'. Save the session when ready.');},'primary');actions.append(B('Cancel',()=>d.close()),add);d.append(actions);
 const draw=()=>{list.replaceChildren();const query=search.value.toLowerCase();for(const m of C.work.materials){if(filter.value!=='all'&&m.section!==filter.value)continue;const e=m.activity;if(![e.title,e.text,e.topics,e.url].join(' ').toLowerCase().includes(query))continue;const row=E('label',null,'check-row'),check=E('input');check.type='checkbox';check.checked=selected.has(m.id);check.onchange=()=>{if(check.checked)selected.add(m.id);else selected.delete(m.id);add.disabled=!selected.size};row.append(check,E('span',C.titleOf(e)+' · '+sectionName(m.section)));list.append(row)}if(!list.children.length)list.append(N('No materials match this selection.','muted'));add.disabled=!selected.size};filter.onchange=search.oninput=draw;draw();d.showModal();
}
async function copyMaterial(entry,key){
 if(!checkPending()||!C.hasContent(entry))return;if(!validateActivity(entry)){status('Enter a complete resource link before copying.',true);return}
 try{let result;await C.mutate(c=>{result=C.copyToBank(c,entry,key)});if(entry.ref!==result.ref){entry.ref=result.ref;changed()}status((result.added?'Copied to the Materials Bank.':'Already in the Materials Bank. No duplicate added.')+' Save or publish the session to download both changes.');}
 catch(e){status(e.message,true)}
}
function duplicateYear(){
 const d=dialog('Duplicate this saved session'),dest=select(Object.keys(C.work.years).sort().reverse().map(y=>[y,C.yearLabel(y)]),year);d.append(label('Academic year',dest),N('The saved version will be copied as a new draft. The original remains unchanged.','small'),B('Cancel',()=>d.close(),'minor'),B('Create copy',()=>{if(dirty&&!confirm('Your unsaved edits are not included. Continue?'))return;dirty=false;location.href=C.url('session.html',dest.value,sessionId,'copy')+'&sourceYear='+encodeURIComponent(year)},'primary'));d.showModal();
}
async function saveSession(action){
 if(busy||!checkPending())return;
 if(action!=='unpublish'){
  if(!lesson.number.trim()||!lesson.date){status('Enter the session number and date.',true);return}
  if(!C.sessionContent(lesson).length){status('Add at least one activity.',true);return}
  if(C.sessionContent(lesson).some(e=>!validateActivity(e))){status('Check the resource links. Use a complete HTTP or HTTPS address.',true);return}
 }else if(!confirm('Unpublish this session? The previous current session will be restored, if there is one.'))return;
 busy=true;app.inert=true;status('Saving and preparing your download…');
 try{
  const snapshot=C.clone(lesson);for(const [k] of C.sections)snapshot.sections[k]=(snapshot.sections[k]||[]).filter(C.hasContent);
  const saved=await C.mutate(c=>{
   const sessions=c.years[year].sessions,idx=sessions.findIndex(s=>s.id===lesson.id),old=idx<0?null:sessions[idx];
   if(sessionId&&(!old||JSON.stringify(old)!==recordBaseline))throw Error('The saved session changed in another tab. Reopen it before replacing it.');
   if(action==='unpublish'){C.setStatus(sessions,lesson.id,'draft');return}
   if(old){snapshot.status=old.status;snapshot.coverage=old.coverage||null;if(old.coverage&&JSON.stringify(old.sections)!==JSON.stringify(snapshot.sections))snapshot.coverage.needsReview=true;if(old.replacedBy)snapshot.replacedBy=old.replacedBy;}
   if(idx<0)sessions.push(snapshot);else sessions[idx]=snapshot;
   if(action==='publish')C.setStatus(sessions,snapshot.id,'published');
  });
  const result=saved.years[year].sessions.find(s=>s.id===lesson.id);sessionId=result.id;lesson.status=result.status;lesson.coverage=result.coverage||null;recordBaseline=JSON.stringify(result);
  if(action!=='unpublish'){dirty=false;lesson=C.clone(result)}history.replaceState(null,'',C.url('session.html',year,sessionId));C.exportCourse(saved);renderEditor();status((result.status==='draft'?'Saved for editing.':result.status==='published'?'Current session ready for students.':'Previous session updated.')+' Upload course-data.js to GitHub.');
 }catch(e){status(e.message||'Could not save your session.',true)}finally{busy=false;app.inert=false}
}
function coveragePill(status){return E('span',({used:'Used',partial:'Partly used',notused:'Not used',unknown:'Unconfirmed'})[status]||'Unconfirmed','pill '+(status||''))}
function renderCoverage(){
 header('Coverage Register',yearSelect('coverage.html'));teacherNav();const id=C.q.get('id');const s=C.work.years[year].sessions.find(x=>x.id===id);
 if(s){
  const basis=JSON.stringify(s),items=C.sessionContent(s),old=new Map((s.coverage?.items||[]).map(x=>[x.id,x]));
  app.append(E('h3',C.sessionTitle(s)+' · '+fmt(s.date)));if(s.coverage?.needsReview)app.append(N('The session changed after coverage was confirmed. Review the previous marks before saving.','callout'));
  const box=E('section',null,'session-section'),entries=items.map(e=>({id:e.id,ref:e.ref,section:e.section,title:C.titleOf(e),topics:e.topics||'',url:e.url||'',status:old.get(e.id)?.status||'unknown',notes:old.get(e.id)?.notes||''}));
  for(const item of entries){const row=E('div',null,'coverage-item');row.append(E('strong',item.title),N(sectionName(item.section)+(item.topics?' · '+item.topics:''),'small'));const sel=select([['unknown','Unconfirmed'],['used','Used'],['partial','Partly used'],['notused','Not used']],item.status);sel.onchange=()=>{item.status=sel.value;changed()};row.append(label('Coverage',sel));field(row,'Optional record of what was used',item.notes,v=>{item.notes=v;changed()},'text','e.g. prompts 1–8 only');box.append(row);}
  app.append(box,B('Save coverage',async()=>{if(busy)return;busy=true;try{const saved=await C.mutate(c=>{const actual=c.years[year].sessions.find(x=>x.id===id);if(!actual||JSON.stringify(actual)!==basis)throw Error('Session changed in another tab. Reopen before saving coverage.');actual.coverage={confirmedAt:new Date().toISOString(),needsReview:false,items:entries}});dirty=false;C.exportCourse(saved);renderCoverage();status('Coverage saved. Upload course-data.js to GitHub.');}catch(e){status(e.message,true)}finally{busy=false}},'primary'),L('Back to register',C.url('coverage.html',year),'button minor'));return;
 }
 const list=E('section',null,'panel-section');list.append(E('h3','Confirm coverage by session'));for(const s of C.sorted(C.work.years[year].sessions)){
  const r=E('article',null,'row-card'),info=E('div',null,'row-info');info.append(E('strong',C.sessionTitle(s)),N(fmt(s.date)+' · '+(s.coverage?(s.coverage.needsReview?'Review needed':'Coverage recorded'):'Not confirmed'),'small'));r.append(info,L('Record / review',C.url('coverage.html',year,s.id),'button minor'));list.append(r);
 }
 if(!C.work.years[year].sessions.length)list.append(N('No sessions recorded yet.','empty'));app.append(list);
 const history=E('section',null,'panel-section');history.append(E('h3','Material history — all academic years'));const search=E('input');search.placeholder='Search material, topic or notes…';search.setAttribute('aria-label','Search coverage');search.className='filter';const box=E('div');history.append(search,box);app.append(history);
 const draw=()=>{box.replaceChildren();const term=search.value.toLowerCase();const data=C.coverageRows(C.work).filter(x=>[x.title,x.topics,x.notes,x.url].join(' ').toLowerCase().includes(term)).sort((a,b)=>b.date.localeCompare(a.date));for(const r of data){const card=E('article',null,'row-card'),info=E('div',null,'row-info');info.append(E('strong',r.title),N(fmt(r.date)+' · '+r.year+' · '+r.sessionTitle,'small'));if(r.topics||r.notes)info.append(N([r.topics,r.notes].filter(Boolean).join(' · '),'small'));card.append(info,coveragePill(r.status));box.append(card);}if(!data.length)box.append(N('No matching confirmed coverage.','empty'));};search.oninput=draw;draw();
}
try{
 await C.ready;year=C.selectedYear();
 if(page==='student')renderStudent();
 else if(page==='workspace')renderWorkspace();
 else if(page==='materials')renderMaterials();
 else if(page==='coverage')renderCoverage();
 else if(page==='session'&&C.q.has('view')){const s=C.original.years[year]?.sessions.find(x=>x.id===C.q.get('view')&&x.status!=='draft');if(s)renderPresentation(s);else{header('Session unavailable');app.append(N('This session has not been published or is no longer available.','empty'),L('Return to Debate Hour',C.url('index.html',year),'button'));}}
 else if(page==='session')loadEditor();
}catch(e){console.error(e);app.replaceChildren(E('h2','Unable to open the course'),N(e.message,'error'))}
})();
