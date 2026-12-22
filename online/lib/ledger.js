import {fail} from './store.js'
import {randomUUID} from 'node:crypto'
export const today=()=>new Date(Date.now()+10800000).toISOString().slice(0,10)
export function str(v,n=80){if(typeof v!=='string'||v.length>n)fail('Check the text length.');return v.trim()}
const integer=(v,max=99999999999)=>{if(!Number.isSafeInteger(v)||v<0||v>max)fail('Enter valid whole amounts.');return v}
const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)fail('Invalid date.');return v}
const byDate=(a,b)=>b.date.localeCompare(a.date)
export function view(w,role){
 const d=w.db
 if(role==='Manager')return {...d,staff:!!w.staff}
 return {name:d.name,products:d.products.map(({name,id,unit,qty,expiry,photo,low,versions})=>({name,id,unit,qty,expiry,photo,low,versions:[{date:versions.at(-1).date,price:versions.at(-1).price}]})),days:d.days.slice(0,30).map(({date,revenue})=>({date,revenue})),events:d.events.filter(e=>e.role==='On-Site').slice(0,15)}
}
export function product(d,b){
 const old=d.products.find(p=>p.id===b.id)
 if(!old&&b.id)fail('Product no longer exists.')
 const name=str(b.name,50)
 if(!name)fail('Enter a product name.')
 let p=old||{id:randomUUID(),versions:[]}
 let v={date:today(),price:integer(b.price),fee:integer(b.fee),cost:integer(b.cost)}
 let last=p.versions.at(-1)
 if(!last||['price','fee','cost'].some(k=>last[k]!==v[k]))p.versions.push(v)
 if(b.photo&&!/^[a-f0-9-]{36}$/.test(b.photo))fail('Invalid photo.')
 Object.assign(p,{name,unit:str(b.unit,28),qty:integer(b.qty,99999999),low:integer(b.low),expiry:b.expiry?date(b.expiry):'',photo:b.photo||''})
 if(!old)d.products.push(p)
}
function total(items,key){return integer(items.reduce((s,l)=>s+l[key]*l.qty,0),99999999999999)}
export function record(d,b,role,quick){
 const when=quick?today():date(b.date)
 if(when>today())fail('Choose today or a past day.')
 const old=d.days.find(r=>r.date===when)
 let lines=[],revenue,cost,fees,expenses=integer(b.expenses||0),credit=integer(b.credit||0)
 let stock=quick||b.stock===true
 if(!Array.isArray(b.lines)||b.lines.length>1000)fail('Check the items.')
 for(const l of b.lines){
  const p=d.products.find(v=>v.id===l.id)
  if(!p||!l.qty)fail('Check product quantities.')
  if(quick&&p.expiry&&p.expiry<when)fail(p.name+' has expired.')
  const v=quick?p.versions.at(-1):l
  lines.push({id:p.id,name:p.name,qty:integer(l.qty,9999999),price:integer(v.price),fee:integer(v.fee),cost:integer(v.cost)})
 }
 let amount=total(lines,'price')
 if(quick&&!lines.length)fail('Choose at least one item.')
 if(credit>amount&&lines.length)fail('Credit exceeds sales.')
 if(quick&&old){
  if(!old.stock||!old.lines.length)fail('Today was closed with a summary. Use Records to correct the daily total.')
  lines=[...old.lines,...lines];credit+=old.credit;expenses+=old.expenses
 }
 if(lines.length){revenue=total(lines,'price');cost=total(lines,'cost');fees=total(lines,'fee')}
 else{stock=false;amount=revenue=integer(b.revenue);cost=integer(b.cost);fees=integer(b.fees)}
 if(credit>revenue)fail('Credit exceeds sales.')
 const sum=(a,id)=>a.reduce((n,x)=>x.id===id?n+x.qty:n,0)
 for(const p of d.products){
  const qty=p.qty+(old?.stock?sum(old.lines,p.id):0)-(stock?sum(lines,p.id):0)
  if(qty<0)fail('Insufficient stock for '+p.name+'.')
  p.qty=integer(qty,99999999)
 }
 const r={date:when,lines,revenue,cost,fees,expenses,credit,stock,notes:quick?old?.notes||'':str(b.notes||'',200),estimate:quick?!!old?.estimate:!!b.estimate}
 if(old&&!quick)d.history.push(old)
 d.days=d.days.filter(a=>a.date!==when).concat(r).sort(byDate)
 const event={id:randomUUID(),at:Date.now(),date:when,role,amount,kind:quick?'Sale authorised':old?'Daily record corrected':'Daily record saved'}
 d.events.unshift(event);d.events=d.events.slice(0,150)
 return event
}
