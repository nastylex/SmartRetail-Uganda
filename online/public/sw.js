self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const data=e.data?.json();if(!data)return
 const tabs=await clients.matchAll({type:'window',includeUncontrolled:true})
 tabs.forEach(c=>c.postMessage(data))
 if(data.type==='call-end'){
  for(const n of await self.registration.getNotifications({tag:'call-'+data.id}))n.close()
  return
 }
 if(data.type==='call'&&data.expires&&Date.now()>data.expires)return
 const call=data.type==='call'
 await self.registration.showNotification(call?'Incoming Smart Retail call':'Smart Retail Uganda',{
 body:data.body,icon:'/mark192.png',tag:call?'call-'+data.id:data.id||data.type,
 data:{type:data.type,id:data.id},...(call?{requireInteraction:true,renotify:true,vibrate:[300,150,300,150,600],actions:[{action:'open',title:'Open call'}]}:{})
 })
})()))
self.addEventListener('notificationclick',e=>e.waitUntil((async()=>{
 const data=e.notification.data;e.notification.close()
 const tabs=await clients.matchAll({type:'window',includeUncontrolled:true})
 if(tabs.length){await tabs[0].focus();tabs[0].postMessage(typeof data==='string'?{type:data}:data)}
 else await clients.openWindow('/')
})()))
