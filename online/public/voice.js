let pc=null,stream=null,callId='',timerCall,calling=false
const other=()=>role==='Manager'?'On-Site':'Manager'
async function enablePush(){
 try{
 if(!('serviceWorker' in navigator)||!('PushManager' in window)||!('Notification' in window))throw Error('Device notifications are unavailable in this browser. Try an installed copy in Chrome on Android.')
 if(await Notification.requestPermission()!=='granted')throw Error('Notifications are blocked. Allow them in the browser’s site settings.')
 const reg=await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('Push setup timed out. Check your connection and browser settings.')),9000))])
 const key=Uint8Array.from(atob(pushKey.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-pushKey.length%4)%4)),x=>x.charCodeAt(0))
 const sub=await reg.pushManager.getSubscription()||await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 await commit('subscribe',{enabled:true,sub:sub.toJSON()},'Device alerts enabled for '+role)
 }catch(e){message(e)}
}
function banner(text,incoming=false){
 $('ring').innerHTML=`<div class="callbar"><div class="row">${I('phone',18)}<b>${esc(text)}</b></div><div class="row">${incoming?'<button class="white" onclick="answerCall()">Answer</button>':''}<button class="white" onclick="endCall()">${incoming?'Decline':'End'}</button></div></div>`
}
function cleanup(){
 clearTimeout(timerCall);timerCall=null
 if(pc){pc.onconnectionstatechange=null;pc.close();pc=null}
 stream?.getTracks().forEach(t=>t.stop());stream=null;callId='';calling=false
 $('remote').srcObject=null;$('ring').innerHTML=''
}
async function endCall(){
 const id=callId;cleanup()
 if(id)try{await api('signal',{action:'end',id})}catch{}
}
async function mic(){
 if(!navigator.mediaDevices?.getUserMedia||!window.RTCPeerConnection)throw Error('Voice calls require a microphone and WebRTC support.')
 const tracks=await navigator.mediaDevices.getUserMedia({audio:true,video:false})
 if(!calling){tracks.getTracks().forEach(t=>t.stop());throw Error('Call cancelled.')}
 stream=tracks
 let link=pc=new RTCPeerConnection({iceServers:[{urls:'stun:stun.l.google.com:19302'}]})
 timerCall=setTimeout(()=>{if(pc===link&&link.connectionState!=='connected'){endCall();toast('Cannot connect audio. Try a different network.')}},115000)
 tracks.getTracks().forEach(t=>link.addTrack(t,tracks))
 link.ontrack=e=>{$('remote').srcObject=e.streams[0];$('remote').play().catch(()=>toast('Tap the call bar to enable audio.'))}
 link.onconnectionstatechange=()=>{
 if(link.connectionState==='connected'){clearTimeout(timerCall);banner('Connected · '+other());$('ring').onclick=()=>$('remote').play().catch(()=>{})}
 if(['failed','closed','disconnected'].includes(link.connectionState)){endCall();toast('Voice connection ended.')}
 }
 return link
}
async function gather(link,description){
 await link.setLocalDescription(description)
 if(link.iceGatheringState!=='complete')await new Promise(done=>{
 link.onicegatheringstatechange=()=>{if(link.iceGatheringState==='complete')done()}
 setTimeout(done,4500)
 })
 return link.localDescription.sdp
}
async function startCall(){
 if(calling||pc)return
 calling=true;banner('Connecting to '+other()+'…')
 try{
 let link=await mic(),sdp=await gather(link,await link.createOffer())
 if(!calling)return
 const {call}=await api('signal',{action:'offer',sdp})
 if(!calling){await api('signal',{action:'end',id:call.id});return}
 callId=call.id;banner('Calling '+other()+'…');waitAnswer()
 }catch(e){cleanup();toast(e.message)}
}
async function waitAnswer(){
 if(!pc||!callId)return
 try{
 const {call}=await api('signal',{action:'check'})
 if(!pc)return
 if(call?.id!==callId){cleanup();toast('Call ended or unanswered.');return}
 if(call.answer){
  banner('Connecting audio…')
  await pc.setRemoteDescription({type:'answer',sdp:call.answer});return
 }
 timerCall=setTimeout(waitAnswer,2200)
 }catch(e){cleanup();toast(e.message)}
}
let incoming=null
async function checkCall(){
 if(!db||calling||pc||document.hidden)return
 try{
 let {call}=await api('signal',{action:'check'})
 if(!db||calling||pc)return
 if(call?.status==='ringing'&&call.from!==role){
  incoming=call;callId=call.id;calling=true;banner('Incoming call · '+other(),true)
  timerCall=setTimeout(cleanup,Math.max(1000,Math.min(90000,call.expires-Date.now())))
 }
 }catch{}
}
async function answerCall(){
 if(pc||!incoming)return
 clearTimeout(timerCall);banner('Connecting audio…')
 try{
 const link=await mic()
 await link.setRemoteDescription({type:'offer',sdp:incoming.offer})
 const sdp=await gather(link,await link.createAnswer())
 if(calling)await api('signal',{id:callId,action:'answer',sdp})
 }catch(e){endCall();toast(e.message)}
}
if('serviceWorker' in navigator){
 navigator.serviceWorker.register('/sw.js').catch(()=>{})
 navigator.serviceWorker.addEventListener('message',e=>{
 if(e.data?.type==='call')checkCall()
 else if(db&&!modal.open)sync()
 })
}
channel?.addEventListener('message',e=>{if(e.data==='account')location.reload();else if(!modal.open)sync()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db){if(!modal.open)sync();checkCall()}})
let lastAlert=''
setInterval(()=>{
 if(!db||document.hidden)return
 if(!modal.open)sync()
 if(!calling)checkCall()
 const hour=+new Date().toLocaleString('en-GB',{timeZone:'Africa/Kampala',hour:'2-digit',hourCycle:'h23'})
 if(role==='Manager'&&db.remind&&hour>=19&&hour<=22&&!db.days.some(d=>d.date===day())&&lastAlert!==day()+hour){
 lastAlert=day()+hour;toast('You have missed today’s sale.')
 }
},45000)
sync()
