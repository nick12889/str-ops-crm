const $=s=>document.querySelector(s)
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const euro=n=>new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',minimumFractionDigits:n%100?2:0}).format(n/100)
const paths={board:'M3 4h18v16H3z M9 4v16 M15 4v16',people:'M3 20v-1a6 6 0 0 1 12 0v1 M9 4a4 4 0 1 0 .1 0 M16 5q6 3 0 6 M18 14q4 1 4 6',clock:'M12 3a9 9 0 1 0 .01 0 M12 7v5l3 2',ai:'M10 3Q10 11 2 12Q10 13 10 21Q11 13 19 12Q11 11 10 3 M19 2v6 M16 5h6',settings:'M3 7h6m4 0h8M3 17h10m4 0h4M9 5h4v4H9zM13 15h4v4h-4z',plus:'M12 5v14M5 12h14',arrow:'M6 18 18 6 M7 6h11v11',search:'M10 3a7 7 0 1 0 .01 0M15 15l6 6',close:'M6 6l12 12M18 6L6 18',list:'M4 5h16M4 12h16M4 19h16',tick:'M5 13l4 4L19 6',db:'M3 6C3 1 21 1 21 6S3 11 3 6v12C3 23 21 23 21 18V6M3 12c0 5 18 5 18 0'}
const icon=k=>'<svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+paths[k]+'"/></svg>'
const pages=[['Pipeline','board'],['Contacts','people'],['Follow-ups','clock'],['AI drafts','ai'],['Data & backup','settings']]
const options=(a,v)=>a.map(x=>'<option '+(x===v?'selected':'')+'>'+esc(x)+'</option>').join('')
const sample=()=>[
['Juniper Works','Eli Miller',0,3200,'Website','Check project scope',0],
['Fern & Field','Alex Lane',0,1700,'Referral','Send a short introduction',2],
['Kite Studio','Jules Reed',0,2400,'Event','Arrange discovery call',4],
['Harbour Goods','Lena Park',1,4650,'Referral','Confirm decision maker',-1],
['Kindred Build','Noor Miles',1,2800,'Website','Check site locations',5],
['Oakline Bikes','Morgan Lee',2,5300,'Partner','Show the service portal',0],
['Westrow Labs','Sam Drew',2,1600,'Referral','Agree trial date',3],
['Studio Cedar','Robin Cole',3,7400,'Partner','Review launch scope',1],
['Northloom','Casey Bell',3,2700,'Event','Review pricing',5],
['Atlas Orchard','Fin Ward',4,3650,'Referral','',null],
['Forma Print','Jay Lake',4,1400,'Website','',null],
['Claywell','Sky Morgan',5,950,'Website','',null]
].map(([company,name,s,amount,source,next,offset],j)=>({company,name,stage:stages[s],cents:amount*100,source,next,due:offset===null?'':day(offset),stop:false,email:'sample'+j+'@example.invalid',phone:'',id:'example-'+j,history:[{text:'Fictional example · '+stages[s],at:new Date().toISOString()}]}))
let rows=[],revision=0,enabled=false,view=0,scope='Open',query='',asList=false,busy=false
const dialog=$('#detail')
const active=r=>!['Won','Lost'].includes(r.stage)
const scheduled=r=>active(r)&&!r.stop&&r.due
const overdue=r=>scheduled(r)&&r.due<day(0)
const dateText=r=>r.stop?'On hold':!r.due?'No date':r.due===day(0)?'Today':r.due===day(1)?'Tomorrow':(overdue(r)?'Overdue · ':'')+new Date(r.due+'T12:00:00').toLocaleDateString('en-IE',{month:'short',day:'numeric'})
function mark(r){
 const s=(r.company.trim().split(/\s+/).slice(0,2).map(x=>[...x][0]).join('')).toUpperCase()
 return '<span class="avatar tone'+(r.company.codePointAt(0)%5)+'">'+esc(s)+'</span>'
}
async function request(url,body){
 const res=await fetch(url,body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})
 const data=await res.json()
 if(!res.ok)throw Error(data.error||'Could not save. Reload the page.')
 return data
}
async function save(records,notice){
 const ready=normalize(records)
 if(local)revision=(await request('/api/workspace',{rows:ready,revision})).revision
 rows=ready;query='';scope='Open';dialog.close();paint();$('#message').textContent=notice
}
function bar(label,v,detail,cls=''){
 return '<section class="metric '+cls+'"><small>'+label+'</small><b>'+v+'</b><span>'+detail+'</span></section>'
}
function paint(){
 const t=totals(rows,day(0))
 $('nav').innerHTML=pages.map(([p,k],n)=>'<button data-page="'+n+'" '+(n===view?'aria-current="page"':'')+'>'+icon(k)+p+(n===2&&t.due?'<em>'+t.due+'</em>':'')+'</button>').join('')
 $('#state').innerHTML=icon('db')+'<b>'+(local?'Local SQLite':'Practice workspace')+'</b><p>'+(local?'Single user · this machine':'Fictional data only. Changes reset on reload.')+'</p>'
 $('#crumb').innerHTML='Workspace <span>/</span> <b>'+pages[view][0]+'</b>'
 $('#mode').textContent=local?'Local edition':'Interactive demo · resets on reload'
 $('#heading').innerHTML='<div><h1>'+pages[view][0]+'</h1><p>'+['See what’s moving and who needs a follow-up.','Every relationship, including won and lost deals.','Open deals with a scheduled next step, earliest first.','Review every word before using it. Nothing is sent.','Keep a portable copy of your workspace.'][view]+'</p></div>'+(view<3?'<button class="primary" data-act="add">'+icon('plus')+' New opportunity</button>':'')
 $('#summary').innerHTML=view===0?bar('Open pipeline',euro(t.open),t.count+' active opportunities','hero')+bar('Won value',euro(t.won),rows.filter(x=>x.stage==='Won').length+' won deals')+bar('Follow-ups due',t.due,'Today or overdue')+bar('Contacts',rows.length,'One per opportunity'):''
 $('#controls').innerHTML=view<3?'<label class="search">'+icon('search')+'<input id="q" type="search" aria-label="Search" placeholder="Search opportunities" value="'+esc(query)+'"></label>'+(view===0?'<select id="scope" aria-label="Deal stage">'+options(['Open','All',...stages],scope)+'</select><button data-act="layout">'+icon(asList?'board':'list')+(asList?'Board':'List')+'</button>':''):''
 $('#message').textContent=''
 show()
}
function visible(){
 return rows.filter(r=>[r.company,r.phone,r.email,r.source,r.name,r.next].join(' ').toLowerCase().includes(query.trim().toLowerCase())&&
   (view===2?scheduled(r):view!==0||scope==='All'||(scope==='Open'?active(r):scope===r.stage)))
   .sort((a,b)=>(a.due||'z').localeCompare(b.due||'z'))
}
function row(r,card=false){
 const name='<div class="person">'+mark(r)+'<span><b>'+esc(r.company)+'</b><small>'+esc(r.name||'No contact')+'</small></span></div>'
 const next='<span class="next">'+esc(r.stop?'Do not contact':r.next||r.source||'No next step')+'</span>'
 const date='<small class="date '+(overdue(r)?'late':'')+'">'+icon('clock')+dateText(r)+'</small>'
 const value='<b class="value">'+euro(r.cents)+'</b>'
 return '<button class="'+(card?'deal':'entry')+'" data-id="'+r.id+'">'+name+(card?value+next+date:'<span class="phase">'+r.stage+'</span>'+next+value+date)+'</button>'
}
function show(){
 const a=visible(),out=$('#canvas')
 if(view===3){
 out.innerHTML='<section class="paper"><h2>'+(enabled?'AI provider configured':'Bring your own AI')+'</h2><p>'+(local?'Use a compatible local or hosted model. Configure LLM_BASE_URL, LLM_MODEL and optionally LLM_API_KEY in the server environment. Restart the local server after changes.':'This public demo never calls a model. Try a local template here or run the SQLite edition to connect your own provider.')+'</p><p>Only the selected stage and a fixed goal can leave the desk after confirmation. Contact details and notes are excluded.</p></section><h2>Choose an open opportunity</h2>'+ (rows.some(r=>active(r)&&!r.stop)?rows.filter(r=>active(r)&&!r.stop).map(r=>row(r)).join(''):'<p>No open opportunities available.</p>');return}
 if(view===4){
 out.innerHTML='<section class="paper"><h2>Workspace backup</h2><p>'+rows.length+' records · EUR · '+(local?'Saved to this machine in SQLite. Protect the local account and disk.':'Fictional demo. Do not enter real information.')+'</p><p>Exported files include notes and contact details in plain text. Keep them private.</p><div class="actions"><button data-act="export">Export JSON</button>'+(local?'<button data-act="restore">Restore backup</button><input id="file" type="file" accept=".json" hidden>':'')+'</div></section><section class="paper"><h2>Practice workspace</h2><p>Try twelve fictional opportunities. Available only when the desk is empty or in the temporary demo.</p><button data-act="examples" '+(local&&rows.length?'disabled':'')+'>Load examples</button></section>';return}
 if(!a.length){out.innerHTML='<section class="paper"><h2>'+(rows.length?'Nothing matches this view':'Start your pipeline')+'</h2><p>'+(rows.length?'Try another stage or search.':'Add an opportunity, or try fictional data first.')+'</p>'+(rows.length?'':'<button data-act="examples">Load examples</button>')+'</section>';return}
 if(view===0&&!asList){
 const cols=stages.filter(s=>scope==='Open'?stages.indexOf(s)<4:scope==='All'||scope===s)
 out.innerHTML='<div class="board '+(cols.length===1?'single':'')+'">'+cols.map(s=>{
   const part=a.filter(r=>r.stage===s)
   return '<section class="lane"><div class="lanehead"><b><i class="s'+stages.indexOf(s)+'"></i>'+s+'</b><em>'+part.length+'</em><button aria-label="Add to '+s+'" data-stage="'+s+'">'+icon('plus')+'</button></div><small>'+euro(part.reduce((n,r)=>n+r.cents,0))+'</small>'+part.map(r=>row(r,true)).join('')+'</section>'
 }).join('')+'</div>'
 }else out.innerHTML=a.map(r=>row(r)).join('')
}
function head(title){return '<div class="dialogtitle"><h2 id="modalName">'+title+'</h2><button aria-label="Close" data-act="close">'+icon('close')+'</button></div>'}
function display(html){dialog.innerHTML=html+'<p class="err" role="alert"></p>';if(!dialog.open)dialog.showModal();dialog.scrollTop=0}
function editor(r,stage='New'){
 if(view===3&&r){draft(r);return}
 const d=r||{stage,cents:0}
 const field=(k,title,type='text')=>'<label>'+title+'<input type="'+type+'" name="'+k+'" maxlength="'+limits[k]+'" value="'+esc(d[k]||'')+'" '+(k==='company'?'required':'')+'></label>'
 display(head(r?'Opportunity':'New opportunity')+'<form id="edit" data-record="'+(d.id||'')+'"><div class="fields">'+field('company','Company *')+field('name','Contact')+field('email','Email','email')+field('phone','Phone','tel')+field('source','Source or referral partner')+'<label>Value in EUR<input name="price" inputmode="decimal" value="'+(d.cents/100).toFixed(2)+'" required></label><label>Stage<select name="stage">'+options(stages,d.stage)+'</select></label>'+field('due','Follow-up date','date')+'</div>'+field('next','Next action')+'<label class="check"><input name="stop" type="checkbox" '+(d.stop?'checked':'')+'> Do not contact · clears follow-ups on save</label><label>Add activity<textarea name="note" rows="2" maxlength="2000" placeholder="What changed?"></textarea></label><div class="actions">'+(r?'<button type="button" class="danger" data-delete="'+r.id+'">Delete</button>':'')+'<button class="primary" type="submit">Save opportunity</button></div></form>'+(r?'<h3>Activity history</h3>'+r.history.map(h=>'<div class="event"><small>'+esc(new Date(h.at).toLocaleString('en-IE'))+'</small><p>'+esc(h.text)+'</p></div>').join(''):''))
 syncHold()
}
function syncHold(){
 const f=$('#edit')
 if(!f)return
 f.elements.next.disabled=f.elements.due.disabled=f.elements.stop.checked
}
function draft(r){
 const input=draftInput(r)
 display(head('Draft for '+esc(r.company))+'<p>Local template · edit before use</p><textarea id="draft" rows="6"></textarea><p>Provider request preview</p><pre></pre>'+(local&&enabled?'<button data-generate="'+r.id+'">Review AI request</button>':'<p>AI off · this template is generated locally.</p>')+'<p>No email or delivery service is connected.</p>')
 $('#draft').value='Hi [Name],\n\nCould we find a time to '+input.objective+' for [Company]? Happy to work around your schedule.\n\nBest,\n[Your name]'
 $('pre').textContent=JSON.stringify(input,null,2)
}
async function run(fn){
 if(busy)return
 busy=true
 try{await fn()}catch(err){const node=dialog.open?$('.err'):$('#message');node.textContent=err.message;node.scrollIntoView({block:'nearest'})}finally{busy=false}
}
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target,r=rows.find(x=>x.id===f.dataset.record)
 run(async()=>{
  const data=Object.fromEntries(new FormData(f)),note=data.note.trim()
  const d={...data,id:r?.id||crypto.randomUUID(),cents:moneyInput(data.price),stop:!!data.stop,next:data.next||'',due:data.due||''}
  let text=r?(r.stage===d.stage?'Details updated':r.stage+' → '+d.stage):'Created · '+d.stage
  if(!!r?.stop!==d.stop)text+=d.stop?' · Contact held':' · Contact hold removed'
  if(r?.stop&&!d.stop&&!confirm('Only remove a hold if you have verified permission. Continue?'))return
  d.history=[{at:new Date().toISOString(),text:text+(note?'\n'+note:'')},...(r?.history||[])]
  await save([d,...rows.filter(x=>x.id!==d.id)],'Opportunity saved.')
 })
})
document.addEventListener('input',e=>{if(e.target.id==='q'){query=e.target.value;show()}})
document.addEventListener('change',e=>{
 if(e.target.name==='stop')syncHold()
 if(e.target.id==='scope'){scope=e.target.value;show()}
 if(e.target.id==='file'&&local)run(async()=>{
   const f=e.target.files[0];e.target.value=''
   if(!f)return
   if(f.size>4*1024*1024)throw Error('Choose a smaller backup.')
   const data=JSON.parse(await f.text())
   if(data.format!=='str-ops-v1')throw Error('Unknown backup format.')
   const list=normalize(data.rows)
   if(confirm('Replace all '+rows.length+' records, including holds, with '+list.length+' backup records? Export a backup first.'))await save(list,'Backup restored.')
 })
})
document.addEventListener('click',e=>{
 const button=e.target.closest('button')
 if(!button||busy)return
 const b=button.dataset
 run(async()=>{
 if(b.page!==undefined){view=Number(b.page);scope='Open';query='';paint();return}
 if(b.id){editor(rows.find(x=>x.id===b.id));return}
 if(b.stage||b.act==='add'){editor(null,b.stage);return}
 if(b.act==='close')dialog.close()
 if(b.act==='layout'){asList=!asList;paint()}
 if(b.act==='examples'&&(!local||!rows.length)&&(!rows.length||confirm('Replace temporary edits with the original fictional data?')))await save(sample(),'Practice data loaded.')
 if(b.delete&&confirm('Delete this opportunity and its history?'))await save(rows.filter(r=>r.id!==b.delete),'Opportunity deleted.')
 if(b.act==='export'){
 const url=URL.createObjectURL(new Blob([JSON.stringify({format:'str-ops-v1',rows})],{type:'application/json'}))
 const a=document.createElement('a');a.href=url;a.download='STR-Ops-backup-'+day(0)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)
 }
 if(b.act==='restore'&&local)$('#file').click()
 if(local&&enabled&&b.generate&&confirm('Send the displayed stage and goal to the configured model? Your provider may charge for this request.')){
 button.textContent='Drafting…'
 try{const data=await request('/api/draft',{id:b.generate,revision,approved:true});$('#draft').value=data.text;button.textContent='Draft ready · review before use';button.disabled=true}
 finally{if(!button.disabled)button.textContent='Review AI request'}
 }
 })
})
dialog.addEventListener('cancel',e=>{if(busy)e.preventDefault()})
try{
 if(local){const d=await request('/api/workspace');rows=normalize(d.rows);revision=d.revision;enabled=d.enabled}else rows=normalize(sample())
 paint()
}catch{$('#message').textContent='Desk unavailable. Verify your local server and database before trying again.'}
