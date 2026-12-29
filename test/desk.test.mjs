import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {page} from '../build.mjs'
import {createDesk,openStore,endpoint} from '../server.mjs'
import {normalize,moneyInput,totals,draftInput} from '../src/model.mjs'
const d={id:'fixture',company:'Test Studio',name:'Example Person',email:'case@example.invalid',phone:'',stage:'New',source:'Partner',next:'Review',due:'2026-09-10',cents:10000,stop:false,history:[{text:'Private note',at:'2026-09-01T10:00:00.000Z'}]}
test('Stable standalone demo with no network capability',()=>{
  assert.equal(page(),readFileSync(new URL('../docs/index.html',import.meta.url),'utf8'))
  assert.match(page(),/connect-src 'none'/)
  assert.match(page(),/const local=false/)
})
test('Inputs validate amount, date, stage, scope and holds',()=>{
  assert.equal(moneyInput('300.19'),30019)
  for(const amount of ['1.111','-10','∞','1e2'])assert.throws(()=>moneyInput(amount))
  for(const bad of [{stage:'Unknown'},{id:'bad id'},{due:'2026-02-29'},{next:''},{stop:true},{cents:3.3}]){
    assert.throws(()=>normalize([{...d,...bad}]))
  }
  assert.throws(()=>normalize([d,d]))
  assert.deepEqual(normalize([{...d,unrecognised:true}]),[d])
})
test('Won and lost values do not inflate pipeline or follow-up count',()=>{
  assert.deepEqual(totals([d,{...d,stage:'Lost'},{...d,stage:'Won'}],'2026-09-11'),{open:10000,won:10000,count:1,due:1})
})
test('SQLite persists across restart and rejects a stale tab',t=>{
  const dir=mkdtempSync(join(tmpdir(),'desk-test-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const path=join(dir,'test.sqlite')
  let store=openStore(path)
  assert.equal(store.save([d],0),true);store.close()
  store=openStore(path)
  assert.equal(store.save([],0),false)
  assert.deepEqual(store.get(),{revision:1,rows:[d]});store.close()
})
test('AI is restricted to approved open deals and compatible endpoints',()=>{
  for(const stage of ['Lost','Won'])assert.throws(()=>draftInput({...d,stage}))
  assert.throws(()=>draftInput({...d,stop:true}))
  assert.throws(()=>endpoint('http://remote.invalid/v1'))
  assert.throws(()=>endpoint('https://remote.invalid/v1?foo=bar'))
  assert.equal(endpoint('http://localhost:9000/v1').pathname,'/v1/chat/completions')
})
async function setup(t,env={},request=()=>{throw Error('Network disabled')}){
  const db=openStore(':memory:');db.save([d],0)
  const app=createDesk(db,env,request)
  await new Promise(resolve=>app.listen(0,'127.0.0.1',resolve))
  t.after(()=>new Promise(resolve=>app.close(resolve)))
  const url='http://127.0.0.1:'+app.address().port
  return (path,body,origin=url)=>fetch(url+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)})
}
test('Cross-origin writes rejected, AI off by default, revisions checked',async t=>{
  const post=await setup(t)
  assert.equal((await post('/api/workspace',{revision:1,rows:[]},'https://example.invalid')).status,403)
  assert.equal((await post('/api/draft',{})).status,503)
  assert.equal((await post('/api/workspace',{revision:0,rows:[]})).status,409)
  assert.equal((await post('/api/workspace',{revision:1,rows:[]})).status,200)
})
test('Mock adapter receives no free text or customer details',async t=>{
  const requests=[]
  const post=await setup(t,{LLM_BASE_URL:'https://example.invalid/v1',LLM_MODEL:'test'},async(url,opts)=>{
    requests.push(JSON.parse(opts.body));return Response.json({choices:[{message:{content:'Test draft'}}]})
  })
  const a={id:d.id,revision:1}
  assert.equal((await post('/api/draft',a)).status,409)
  assert.equal(requests.length,0)
  assert.equal((await (await post('/api/draft',{...a,approved:true})).json()).text,'Test draft')
  assert.deepEqual(JSON.parse(requests[0].messages[1].content),{stage:'New',objective:'check interest'})
  assert.doesNotMatch(JSON.stringify(requests),/Private note|Test Studio|example.invalid|Example Person/i)
})
