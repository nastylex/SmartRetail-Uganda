import {randomBytes,createHmac,timingSafeEqual,scrypt} from 'node:crypto'
import {promisify} from 'node:util'
import {fail} from './store.js'
const derive=promisify(scrypt)
export const key=()=>randomBytes(24).toString('base64url')
export const mac=s=>createHmac('sha256',process.env.APP_KEY).update(s).digest('hex')
export function equal(a,b){
 return typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b))
}
export function emailId(email){
 if(typeof email!=='string'||email.length>180||!/^\S+@[^@\s]+\.[^@\s]+$/.test(email.trim()))fail('Enter a valid email address.')
 return mac('user|'+email.trim().toLowerCase())
}
export async function hash(password,salt){
 if(typeof password!=='string'||password.length<10||password.length>128)fail('Use a password of 10–128 characters.')
 return (await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024})).toString('base64url')
}
export const business=id=>'business/'+id+'.json'
export function cookie(res,data){
 const value=data?Buffer.from(JSON.stringify({...data,expires:Date.now()+86400000*7})).toString('base64url'):''
 res.setHeader('Set-Cookie','__Host-retail='+(value?value+'.'+mac('session|'+value):'')+'; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age='+(value?604800:0))
}
export function session(req){
 const [v,sig]=((req.headers.cookie||'').match(/(?:^|; *)__Host-retail=([^;]+)/)?.[1]||'').split('.')
 if(!v||!equal(sig,mac('session|'+v)))fail('Sign in to continue.',401)
 const data=JSON.parse(Buffer.from(v,'base64url').toString())
 if(data.expires<Date.now())fail('Session expired. Please sign in again.',401)
 return data
}
const attempts=new Map()
export function throttle(req){
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||'local')
 const now=Date.now()
 if(attempts.size>2000)for(const [k,v] of attempts)if(v.end<now)attempts.delete(k)
 let t=attempts.get(ip)
 if(!t||t.end<now){t={n:0,end:now+60000};attempts.set(ip,t)}
 if(++t.n>15)fail('Too many attempts. Try again in a minute.',429)
}
