import {read,list} from '../lib/store.js'
import {notify} from '../lib/notify.js'
import {today} from '../lib/ledger.js'
export default async function(req,res){
 if(!process.env.CRON_SECRET||req.headers.authorization!=='Bearer '+process.env.CRON_SECRET)return res.status(401).end()
 const data=await list({prefix:'business/',limit:100})
 for(const b of data.blobs){
  const w=(await read(b.pathname))?.data
  if(!w?.devices.length)continue
  if(w.db.remind&&!w.db.days.some(d=>d.date===today()))await notify(w,'Manager',{type:'reminder',body:"You have missed today’s sale."})
  const soon=new Date(Date.now()+3*86400000+10800000).toISOString().slice(0,10)
  if(w.db.products.some(p=>p.qty<=p.low||p.qty&&p.expiry&&p.expiry<=soon))await notify(w,'Manager',{type:'stock',body:'Check your shelf for low stock or approaching expiry dates.'})
 }
 res.json({ok:true})
}
