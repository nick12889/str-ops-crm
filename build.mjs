import {readFileSync,writeFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
const read=name=>readFileSync(new URL(name,import.meta.url),'utf8')
export function page(local=false){
  const js='const local='+local+';\n'+read('src/model.mjs').replaceAll('export function ','function ').replaceAll('export const ','const ')+read('src/app.js')
  const hash=createHash('sha256').update(js).digest('base64')
  return read('src/shell.html').replace('SCRIPT_HASH',hash).replace('NETWORK',local?"'self'":"'none'").replace('BRAND_MARK',()=>read('mark.svg')).replace('STYLE_BLOCK',()=>read('src/style.css')).replace('APP_BLOCK',()=>js)
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
  writeFileSync(new URL('docs/index.html',import.meta.url),page())
}
