import http from 'node:http'
import {DatabaseSync} from 'node:sqlite'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {normalize,draftInput} from './src/model.mjs'
import {page} from './build.mjs'

const maxBytes=4*1024*1024
export function openStore(file){
  const db=new DatabaseSync(file)
  db.exec("PRAGMA busy_timeout=3000; CREATE TABLE IF NOT EXISTS workspace (id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL, records TEXT NOT NULL); INSERT OR IGNORE INTO workspace VALUES (1,0,'[]')")
  const read=db.prepare('SELECT * FROM workspace WHERE id=1')
  const write=db.prepare('UPDATE workspace SET version=version+1, records=? WHERE id=1 AND version=?')
  return {
    get(){const row=read.get();return {revision:row.version,rows:JSON.parse(row.records)}},
    save(rows,revision){
      if(!Number.isSafeInteger(revision)||revision<0)throw Error('Missing version.')
      const json=JSON.stringify(normalize(rows))
      if(Buffer.byteLength(json)>maxBytes-2048)throw Error('Workspace exceeds the 4 MiB limit.')
      return write.run(json,revision).changes===1
    },
    close(){db.close()}
  }
}

export function endpoint(base){
  const u=new URL(base)
  if(u.username||u.password||u.search||u.hash||!(u.protocol==='https:' ||
    (u.protocol==='http:' && ['localhost','127.0.0.1','[::1]'].includes(u.hostname))))throw Error('Use HTTPS or a loopback AI service.')
  if(!u.pathname.replace(/\/+$/,'').endsWith('/v1'))throw Error('Use a base URL ending in /v1.')
  u.pathname=u.pathname.replace(/\/+$/,'')+'/chat/completions'
  return u
}
export async function makeDraft(input,env,request){
  const headers={'content-type':'application/json'}
  if(env.LLM_API_KEY)headers.authorization='Bearer '+env.LLM_API_KEY
  const result=await request(endpoint(env.LLM_BASE_URL),{method:'POST',headers,redirect:'error',signal:AbortSignal.timeout(20000),
    body:JSON.stringify({model:env.LLM_MODEL,max_tokens:200,messages:[
      {role:'system',content:'Write one courteous sales follow-up email under 70 words. Use [Name] and [Company]. No invented facts or promises. Return draft text only.'},
      {role:'user',content:JSON.stringify(input)}
    ]})})
  if(!result.ok)throw Error('Request failed.')
  const text=(await result.json()).choices?.[0]?.message?.content
  if(typeof text!=='string'||!text.trim())throw Error('No usable draft.')
  return text.trim().slice(0,2500)
}
export function createDesk(store,env={},request=fetch){
  const enabled=Boolean(env.LLM_MODEL&&env.LLM_BASE_URL)
  if(enabled)endpoint(env.LLM_BASE_URL)
  let pending=false
  const content=page(true)
  const server=http.createServer(async(req,res)=>{
    const origin='http://127.0.0.1:'+server.address().port
    res.setHeader('Cache-Control','no-store')
    res.setHeader('X-Content-Type-Options','nosniff')
    res.setHeader('X-Frame-Options','DENY')
    res.setHeader('Referrer-Policy','no-referrer')
    const reply=(status,data)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
    if('http://'+req.headers.host!==origin|| (req.headers.origin&&req.headers.origin!==origin)||
       (req.headers['sec-fetch-site']&&!['none','same-origin'].includes(req.headers['sec-fetch-site'])))return reply(403,{error:'Local browser only.'})
    try{
      if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html;charset=utf-8'});res.end(content);return}
      if(req.method==='GET'&&req.url==='/api/workspace')return reply(200,{...store.get(),enabled})
      if(req.method!=='POST'||!['/api/workspace','/api/draft'].includes(req.url))return reply(404,{error:'Unknown route.'})
      if(req.headers.origin!==origin || req.headers['content-type']!=='application/json')return reply(403,{error:'Origin or content type refused.'})
      const parts=[];let size=0
      for await (const chunk of req){size+=chunk.length;if(size>maxBytes)return reply(413,{error:'File too large.'});parts.push(chunk)}
      const data=JSON.parse(Buffer.concat(parts).toString())
      if(req.url==='/api/workspace'){
        if(!store.save(data.rows,data.revision))return reply(409,{error:'Another tab changed this desk. Reload before editing.'})
        return reply(200,{revision:data.revision+1})
      }
      if(!enabled)return reply(503,{error:'AI is off.'})
      if(pending)return reply(429,{error:'A draft is already running.'})
      const {rows,revision}=store.get(),row=rows.find(x=>x.id===data.id)
      if(!row||data.revision!==revision||data.approved!==true)return reply(409,{error:'Reload and confirm a saved opportunity.'})
      const input=draftInput(row)
      pending=true
      try{
        const text=await makeDraft(input,env,request)
        if(store.get().revision!==revision)return reply(409,{error:'The opportunity changed. Draft discarded.'})
        return reply(200,{text})
      }catch{return reply(502,{error:'No draft returned. Check the local provider settings.'})}
      finally{pending=false}
    }catch{reply(400,{error:'Invalid request or unavailable database. Check your fields and reload.'})}
  })
  server.on('close',()=>store.close())
  return server
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  process.umask(0o077)
  const dir=resolve(process.env.STR_DATA_DIR||'data')
  mkdirSync(dir,{recursive:true,mode:0o700})
  const server=createDesk(openStore(resolve(dir,'desk.sqlite')),process.env)
  server.listen(3210,'127.0.0.1',()=>console.log('STR Ops CRM · http://127.0.0.1:3210'))
}
