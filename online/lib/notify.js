import push from 'web-push'
import {fail} from './store.js'
export function subscription(v){
 let url=new URL(v.endpoint)
 if(url.protocol!=='https:'||url.port||url.username||url.password||!(/^(fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|web\.push\.apple\.com|[a-z0-9.-]+\.notify\.windows\.com)$/.test(url.hostname)))fail('Unsupported notification service.')
 if(!v.keys?.auth||!v.keys?.p256dh||JSON.stringify(v).length>1600)fail('Invalid device registration.')
 return {endpoint:url.href,keys:{auth:v.keys.auth,p256dh:v.keys.p256dh}}
}
export async function notify(w,role,message){
 const subscriptions=(w.devices||[]).filter(d=>d.role===role)
 return Promise.allSettled(subscriptions.map(d=>push.sendNotification(d.sub,JSON.stringify(message),{
 TTL:message.type==='call'?75:message.type==='call-end'?90:7200,urgency:message.type.startsWith('call')?'high':'normal',timeout:4000,
 vapidDetails:{subject:'https://smartretail-uganda.vercel.app',publicKey:process.env.PUSH_PUBLIC,privateKey:process.env.PUSH_PRIVATE}
 })))
}
