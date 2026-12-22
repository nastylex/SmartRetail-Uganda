import {read,write,photo,fail,del} from '../lib/store.js'
import {business,hash,mac,key,emailId,cookie,session,equal,throttle} from '../lib/accounts.js'
import {view,product,record,str,today} from '../lib/ledger.js'
import {notify,subscription} from '../lib/notify.js'
import {randomUUID} from 'node:crypto'
const snap=(w,s,etag,extra={})=>({db:view(w,s.role),role:s.role,owner:s.owner,etag,pushKey:process.env.PUSH_PUBLIC,...extra})
const picture=(id,k)=>'photos/'+id+'/'+k+'.jpg'
export default async function api(req,res){
 res.setHeader('Cache-Control','private, no-store')
 try{
 const b=req.body||{},op=req.method==='GET'?'photo':b.op
 if(req.method!=='GET'&&(req.method!=='POST'||!(req.headers['content-type']||'').startsWith('application/json')||
 (req.headers.origin&&new URL(req.headers.origin).host!==req.headers.host)))fail('Invalid request.',403)
 if(op==='logout'){cookie(res,null);return res.json({ok:true})}
 if(['register','login','staff'].includes(op)){
  throttle(req)
  const id=emailId(b.email),path=business(id)
  let previous=await read(path),w=previous?.data,etag=previous?.etag
  if(op==='register'){
   if(w)fail('Unable to create this account. Try signing in.')
   const name=str(b.name,50),salt=key()
   if(!name)fail('Enter your business name.')
   w={salt,hash:await hash(b.password,salt),version:key(),db:{name,products:[],days:[],history:[],events:[],hour:19,remind:true},devices:[]}
   etag=await write(path,w)
  }else if(op==='login'){
   const digest=await hash(b.password,w?.salt||key())
   if(!w||!equal(w.hash,digest))fail('Check your email or password.',403)
  }else if(!w?.staff||!equal(w.staff,mac('staff|'+b.password)))fail('Check the business email and access code.',403)
  const s={id,owner:op!=='staff',version:op==='staff'?w.staff:w.version,role:op==='staff'||b.role==='On-Site'?'On-Site':'Manager'}
  cookie(res,s);return res.json(snap(w,s,etag))
 }
 const s=session(req),path=business(s.id)
 const entry=await read(path,op==='sync'&&typeof b.etag==='string'&&b.etag.length<120?b.etag:undefined)
 if(entry?.unchanged)return res.json({unchanged:true})
 if(!entry)fail('Please sign in again.',401)
 const {data:w,etag}=entry,d=w.db
 if(!equal(s.owner?w.version:w.staff,s.version))fail('Access has changed. Sign in again.',401)
 const manager=s.role==='Manager'&&s.owner
 if(op==='sync')return res.json(snap(w,s,etag))
 if(op==='role'&&s.owner){
  s.role=b.role==='On-Site'?'On-Site':'Manager';cookie(res,s);return res.json(snap(w,s,etag))
 }
 if(op==='photo'){
  const k=req.query.id
  if(!d.products.some(p=>p.photo&&p.photo===k))fail('Image unavailable.',404)
  const file=await photo(picture(s.id,k))
  if(!file)fail('Image unavailable.',404)
  res.setHeader('Content-Type','image/jpeg')
  return res.end(Buffer.from(await new Response(file.stream).arrayBuffer()))
 }
 if(op==='signal'){
  const cp='calls/'+s.id+'.json',c=await read(cp),prev=c?.data,now=Date.now()
  if(b.action==='check')return res.json({call:prev?.expires>now?prev:null})
  if(!['offer','answer','end'].includes(b.action))fail('Unknown call action.')
  const offer=b.action==='offer'
  if(offer&&prev?.expires>now&&prev.status!=='ended')fail('An incoming call is already waiting.')
  if(!offer&&(!prev||prev.id!==b.id))fail('Call ended.')
  let call=offer?{id:randomUUID(),from:s.role,expires:now+90000,status:'ringing'}:prev
  if(b.action==='end'){call.status='ended';call.expires=0}
  else{
   if(!offer&&(call.from===s.role||call.status!=='ringing'||call.expires<now))fail('Call is no longer available.')
   if(typeof b.sdp!=='string'||!b.sdp.startsWith('v=0')||b.sdp.length>30000)fail('Invalid voice offer.')
   call[b.action]=b.sdp
   if(!offer){call.status='answered';call.expires=now+3600000}
  }
  await write(cp,call,c?.etag)
  if(offer)await notify(w,s.role==='Manager'?'On-Site':'Manager',{type:'call',id:call.id,expires:call.expires,body:'Incoming voice call from '+s.role})
  if(b.action==='end')await notify(w,s.role==='Manager'?'On-Site':'Manager',{type:'call-end',id:call.id,body:'Call ended'})
  return res.json({call})
 }
 if(b.etag!==etag)fail('Another device saved changes. Refresh before trying again.',409)
 let extra={},event
 if(op==='subscribe'){
  const sub=subscription(b.sub)
  w.devices=w.devices.filter(d=>d.sub.endpoint!==sub.endpoint).slice(-5)
  if(b.enabled)w.devices.push({role:s.role,sub})
 }else if(op==='sale')event=record(d,b.row,s.role,true)
 else if(op==='count'){
  const p=d.products.find(x=>x.id===b.id),reason=str(b.reason,100)
  if(!p||!reason||!Number.isSafeInteger(b.qty)||b.qty<0||b.qty>99999999||p.qty===b.qty)fail('Enter a changed quantity and a reason.')
  const change={id:randomUUID(),at:Date.now(),date:today(),role:s.role,kind:'Stock adjusted',description:p.name+' · '+p.qty+' → '+b.qty+' · '+reason}
  p.qty=b.qty
  d.events.unshift(change);d.events=d.events.slice(0,150)
  d.adjustments??=[];d.adjustments.push(change)
 }else if(!manager)fail('Manager access required.',403)
 else if(op==='day')event=record(d,b.row,s.role,false)
 else if(op==='product'){
  const p=b.product
  if(p.photo?.startsWith('data:image/jpeg;base64,')){
   const buf=Buffer.from(p.photo.split(',')[1],'base64')
   if(buf.length>800000||buf[0]!==255||buf[1]!==216||buf[2]!==255)fail('Choose a smaller photo.')
   p.photo=randomUUID();await photo(picture(s.id,p.photo),buf)
  }
  product(d,p)
 }else if(op==='settings'){
  const name=str(b.name,50)
  if(!name||!Number.isInteger(b.hour)||b.hour<15||b.hour>21)fail('Check the business settings.')
  Object.assign(d,{name,hour:b.hour,remind:!!b.remind})
 }else if(op==='access'){
  const code=key().slice(0,16)
  w.staff=b.enabled?mac('staff|'+code):null
  w.devices=w.devices.filter(d=>d.role!=='On-Site')
  if(b.enabled)extra.code=code
 }else if(op==='password'){
  throttle(req)
  if(!equal(await hash(b.current,w.salt),w.hash))fail('Current password is incorrect.')
  w.salt=key();w.hash=await hash(b.password,w.salt);w.version=key();w.staff=null;w.devices=[]
 }else fail('Unknown request.',404)
 const saved=await write(path,w,etag)
 if(op==='password'){s.version=w.version;cookie(res,s)}
 if(event)await notify(w,'Manager',{type:'sale',body:event.role+' · '+event.kind+' · UGX '+event.amount.toLocaleString('en-US'),id:event.id})
 return res.json(snap(w,s,saved,extra))
 }catch(e){
  const known=Number.isInteger(e.status)&&e.status>=400&&e.status<500
  if(!known)console.error('Retail request failed',e.name,e.code||'')
  return res.status(known?e.status:500).json({error:known?e.message:'Unable to reach your records. Refresh to check before retrying.'})
 }
}
