export const stages = ['New', 'Qualified', 'Demo', 'Proposal', 'Won', 'Lost']
const limits = {company:100, name:100, email:180, phone:50, source:100, next:240, due:10, stage:24}
function requireValue(condition, message){
  if (!condition) throw new Error(message)
}
function clean(v,max){
  requireValue(typeof v==='string' && v.length<=max && !v.includes('\0'),'Check field type or length.')
  return v.trim()
}
export function normalize(input){
  requireValue(Array.isArray(input) && input.length<=2000,'Expected at most 2,000 opportunities.')
  const ids=new Set()
  return input.map(r=>{
    requireValue(r && typeof r==='object' && !Array.isArray(r),'Invalid opportunity.')
    const o={id:clean(r.id,64)}
    requireValue(/^[A-Za-z0-9_-]{1,64}$/.test(o.id)&&!ids.has(o.id),'Duplicate or invalid ID.')
    ids.add(o.id)
    for (const [k,n] of Object.entries(limits)) o[k]=clean(r[k],n)
    requireValue(o.company && stages.includes(o.stage),'Company and valid stage required.')
    requireValue(!o.email || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(o.email),'Check the email.')
    requireValue(Number.isSafeInteger(r.cents)&&r.cents>=0&&r.cents<=1e11,'Invalid amount.')
    o.cents=r.cents
    requireValue(typeof r.stop==='boolean','Choose a contact preference.')
    o.stop=r.stop
    if(o.due)requireValue(/^\d{4}-\d{2}-\d{2}$/.test(o.due)&&Number.isFinite(Date.parse(o.due))&&new Date(o.due).toISOString().slice(0,10)===o.due && o.next,'Add a valid date and next action.')
    requireValue(!o.stop || !(o.due||o.next),'Clear follow-ups on held records.')
    requireValue(Array.isArray(r.history)&&r.history.length<=500,'Invalid activity history.')
    o.history=r.history.map(h=>{
      requireValue(typeof h.at==='string' && h.at.length===24 && Number.isFinite(Date.parse(h.at)) && new Date(h.at).toISOString()===h.at,'Invalid activity date.')
      return {at:h.at,text:clean(h.text,2200)}
    })
    return o
  })
}
export function moneyInput(v){
  const n=String(v).trim()
  requireValue(/^\d{1,10}(\.\d{1,2})?$/.test(n),'Use a positive amount with up to two decimals, or zero.')
  return Math.round(Number(n)*100)
}
export function totals(rows,today){
  let open=0,won=0,due=0,count=0
  for(const d of rows){
    if(d.stage==='Won')won+=d.cents
    if(['Won','Lost'].includes(d.stage))continue
    count++;open+=d.cents
    if(!d.stop&&d.due&&d.due<=today)due++
  }
  return {open,won,due,count}
}
export function draftInput(r){
  requireValue(!r.stop && !['Won','Lost'].includes(r.stage),'Draft unavailable for closed or held records.')
  const step={New:'check interest',Qualified:'agree needs',Demo:'confirm the demo',Proposal:'offer a proposal review'}
  return {stage:r.stage,objective:step[r.stage]}
}
