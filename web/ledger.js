// All monetary amounts are whole Ugandan shillings. Dates are local business days.
const sum=(a,f)=>a.reduce((s,r)=>s+f(r),0)
function pricing(p,date){
  return p.versions.filter(v=>v.date<=date).slice(-1)[0]
}
function revise(p,date,cost,fee,price){
  p.versions.push({date,cost,fee,price})
  p.versions.sort((a,b)=>a.date.localeCompare(b.date))
}
function line(p,qty,v){
  if(!v)throw Error('Enter the price and costs for that date.')
  return {id:p.id,name:p.name,qty,cost:v.cost,fee:v.fee,price:v.price}
}
function detail(date,lines,expenses,credit,stock){
  const revenue=sum(lines,l=>l.qty*l.price)
  if(credit>revenue)throw Error('Credit cannot exceed sales.')
  return {date,lines,expenses,credit,stock,revenue,cost:sum(lines,l=>l.cost*l.qty),fees:sum(lines,l=>l.fee*l.qty)}
}
function totals(records){
  const out={}
  for(const k of ['expenses','revenue','cost','fees','credit'])out[k]=sum(records,r=>r[k])
  out.gross=out.revenue-out.cost
  out.contribution=out.gross-out.fees
  out.profit=out.contribution-out.expenses
  return out
}
function replaceDay(db,r){
  const prev=db.days.find(d=>d.date===r.date)
  const delta=(day,id)=>day?.stock?sum(day.lines.filter(l=>l.id===id),l=>l.qty):0
  const counts=db.products.map(p=>p.qty+delta(prev,p.id)-delta(r,p.id))
  const short=counts.findIndex(n=>n<0)
  if(short>=0)throw Error('Check the quantity of '+db.products[short].name+'. Restock first or enter a historical record.')
  db.products.forEach((p,i)=>p.qty=counts[i])
  if(prev)db.history.push(prev)
  db.days=db.days.filter(d=>d.date!==r.date).concat(r).sort((a,b)=>b.date.localeCompare(a.date))
}
if(typeof module!=='undefined')module.exports={pricing,revise,line,detail,totals,replaceDay}
