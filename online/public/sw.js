self.addEventListener('install',()=>self.skipWaiting())
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>e.waitUntil((async()=>{
 const data=e.data.json()
 const tabs=await clients.matchAll({type:'window'})
 tabs.forEach(c=>c.postMessage(data))
 await self.registration.showNotification('Smart Retail Uganda',{body:data.body,icon:'/mark192.png',tag:data.id||data.type,data:data.type})
})()))
self.addEventListener('notificationclick',e=>e.waitUntil((async()=>{
 e.notification.close()
 const tabs=await clients.matchAll({type:'window'})
 if(tabs.length){await tabs[0].focus();tabs[0].postMessage({type:e.notification.data})}
 else await clients.openWindow('/')
})()))
