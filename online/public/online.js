let owner=false,role='',tag='',pushKey='',busy=false,revision=0,mode='login',assigned='Manager',channel=null
// Some privacy settings block cross-tab messaging.
try{if(window.BroadcastChannel)channel=new BroadcastChannel('retail')}catch{}
const app=$('app')
const api=async(op,body={})=>{
 const started=revision,controller=new AbortController()
 const timeout=setTimeout(()=>controller.abort(),30000)
 let r,v
 try{
  r=await fetch('/api/retail',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...body,op}),cache:'no-store',signal:controller.signal})
  v=await r.json()
 }
 catch{throw Error('Connection interrupted. Refresh to check your records before trying again.')}
 finally{clearTimeout(timeout)}
 if(!r.ok){
  if(r.status===401&&db&&started===revision)login()
  let error=Error(v.error||'Could not complete this request.');error.status=r.status;throw error
 }
 return v
}
function message(e){
 let el=$('error')
 if(el&&(modal.open?modal.contains(el):app.contains(el))){
  el.textContent=e.message
  if(e.status===409)el.insertAdjacentHTML('beforeend','<button class="secondary full tight" onclick="modal.close();sync(true)">Refresh records</button>')
  el.scrollIntoView({block:'nearest'})
 }else toast(e.message)
}
function guard(fn){if(busy)return;busy=true;document.body.classList.add('saving');return Promise.resolve().then(fn).catch(message).finally(()=>{busy=false;document.body.classList.remove('saving')})}
function setData(v){
 if(!v.db)return
 db=v.db;role=v.role;owner=v.owner;tag=v.etag;pushKey=v.pushKey;revision++;render()
}
async function sync(force=false){
 const now=revision
 try{
  let v=await api('sync',force?{}:{etag:tag})
  if(now!==revision||busy||modal.open)return
  if(!v.unchanged){
   const recent=db?.events?.[0]?.id
   const initial=!db
   setData(v)
   if(initial)window.checkCall?.()
   if(!initial&&role==='Manager'&&v.db.events.length&&v.db.events[0].id!==recent)toast(v.db.events[0].description||'Sales updated · '+money(v.db.events[0].amount))
  }
  if(force)toast('Records refreshed')
 }catch(e){
  if(now!==revision||busy)return
  if(!db&&e.status!==401)message(Error('Could not reconnect. Check your connection and try signing in.'))
  else if(force)message(e)
 }
}
async function commit(op,body,msg,after){
 return guard(async()=>{
 const v=await api(op,{...body,etag:tag})
 modal.close();setData(v);channel?.postMessage('change')
 if(msg)toast(msg)
 if(after)after(v)
 })
}
function authGraph(){
 const sample=[52,84,63,111,78,121,147]
 return `<div class="poster">${wave}<div class="posterinner">
 <div class="minihead">${I('chart-no-axes-column',17)} SALES OVERVIEW</div>
 <div class="sampleTitle">Your shop at a glance.</div>
 <div class="mock">
 <div class="between"><div class="row">${I('store',19)}<b>Sunrise Bakery</b></div><small>Sample figures</small></div>
 <div class="mocktotal"><small>Weekly sales</small><h1><span>UGX</span> 656,000</h1></div>
 <div class="bars">${sample.map((n,i)=>`<div><div style="height:${n*.78}px"></div><small>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'][i]}</small></div>`).join('')}</div>
 <div class="between mockbottom"><div><small>Product costs</small><h3>UGX 415,000</h3></div><div><small>Gross profit</small><h3>UGX 241,000</h3></div></div></div>
 </div></div>`
}
function login(which='login'){
 if(typeof cleanup==='function')cleanup();modal.close();revision++;db=null;page=0;tag='';owner=false;mode=which;role=''
 const setup=mode==='register',staff=mode==='staff'
 app.innerHTML=`<div class="auth"><section class="authleft">${brand('Smart Retail','Uganda')}<div class="formbox">
 <h1>${staff?'Join your shop':setup?'Create your business':'Welcome back'}</h1>
 <p>${staff?'Use the access code from your manager.':setup?'Set up an online account for your business.':'Use the same account on your phone and computer.'}</p>
 <form class="stack section" onsubmit="event.preventDefault();signIn()">
 ${setup?field('business','Business name','','text','placeholder="Sunrise Bakery" required maxlength="50"'):''}
 ${field('email',staff?'Business email':'Email address','','email','placeholder="you@example.com" required autocomplete="username" maxlength="180"')}
 <div class="pass">${field('pass',staff?'Staff access code':'Password','','password','required minlength="10" maxlength="128" placeholder="'+(setup?'At least 10 characters':staff?'Enter access code':'Enter your password')+'" autocomplete="'+(setup?'new-password':'current-password')+'"')}<button type="button" aria-label="Show or hide password" onclick="reveal(this)">${I('eye',18)}</button></div>
 ${setup?field('again','Confirm password','','password','required autocomplete="new-password"'):''}
 ${mode==='login'?`<div><label>Choose your role</label><div class="switch tight">${['Manager','On-Site'].map((name,i)=>`<button type="button" class="${assigned===name?'active':''}" onclick="assigned='${name}';this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('active',b===this))">${I(i?'store':'chart-no-axes-column',17)} ${name}</button>`).join('')}</div></div>`:''}
 ${setup?'<p>Keep your password safe. This pilot has no email recovery. Business records and photos are stored online.</p>':''}
 ${err}<button class="primary full">${setup?'Create business':staff?'Open On-Site':'Sign in'} ${I('arrow-right',18)}</button></form>
 <div class="authlinks">${mode==='login'?`<p>New to Smart Retail? <button onclick="login('register')">Create a business</button></p><button class="stafflink" onclick="login('staff')">${I('badge-check',17)} Use a staff access code</button>`:`<button onclick="login()">${I('arrow-left',16)} Back to sign in</button>`}</div>
 </div><small class="foot">${I('lock-keyhole',14)} Online workspace · UGX <a class="apkLink" href="/SmartRetail-Online.apk" download>Download Android app</a></small></section>${authGraph()}</div>`
}
function reveal(btn){let p=$('pass');p.type=p.type==='password'?'text':'password';btn.innerHTML=I(p.type==='password'?'eye':'eye-off',18)}
function signIn(){guard(async()=>{
 const password=$('pass').value
 if(mode==='register'&&password!==$('again').value)throw Error('Passwords do not match.')
 const v=await api(mode,{email:$('email').value.trim(),password,name:$('business')?.value.trim(),role:mode==='register'?'Manager':assigned})
 setData(v);window.checkCall?.();channel?.postMessage('account')
})}
function signOut(){guard(async()=>{
 if(typeof calling!=='undefined'&&calling)await endCall();await api('logout');login();channel?.postMessage('account')
 if('serviceWorker' in navigator){const reg=await navigator.serviceWorker.getRegistration();const sub=await reg?.pushManager?.getSubscription();await sub?.unsubscribe()}
})}
function toolbar(){return `<div class="between tools"><div class="row tightrow"><span class="tag">${esc(role)}</span>${owner?`<button class="sub" onclick="switchRole()">Switch view</button>`:''}</div><div class="row"><button aria-label="Refresh records" onclick="sync(true)">${I('refresh',17)}</button><button class="pill" onclick="voiceAction('startCall')">${I('phone',16)} Call ${role==='Manager'?'On-Site':'manager'}</button></div></div>`}
function switchRole(){page=0;commit('role',{role:role==='Manager'?'On-Site':'Manager'},'View changed')}
function settings(){
 sheet('Business settings',`<div class="stack"><div class="between">${brand(db.name,role)}<button class="pill" onclick="signOut()">Sign out</button></div>
 ${role==='Manager'?`<form class="stack shade" onsubmit="event.preventDefault();commit('settings',{name:$('business').value,hour:19,remind:$('remind').checked},'Settings saved')">
 ${field('business','Business name',db.name,'text','required maxlength="50"')}
 <label class="checkrow"><input type="checkbox" id="remind" ${db.remind?'checked':''}>Remind me if today’s sales are missing</label>
 <p>Daily push around 7 pm in Uganda. While open, the app also checks hourly through 10 pm.</p>
 <button class="primary">Save changes</button></form>`:''}
 <button class="secondary" onclick="voiceAction('enablePush')">${I('bell-ring')} Enable alerts on this device</button>
 <p>Notifications follow your selected role when enabled. On mobile, install this site on your home screen for the best experience.</p>
 ${role==='Manager'?`<button class="secondary" onclick="staffAccess()">${I('badge-check')} On-Site access</button><button class="secondary" onclick="changePassword()">${I('lock-keyhole')} Change password</button><button class="secondary" onclick="exportData()">Export records (CSV)</button>`:''}
 ${err}</div>`)
}
function changePassword(){sheet('Change password',`<form class="stack" onsubmit="event.preventDefault();commit('password',{current:$('oldpw').value,password:$('newpw').value},'Password updated')">${field('oldpw','Current password','','password','required autocomplete="current-password"')}${field('newpw','New password · at least 10 characters','','password','required minlength="10" maxlength="128" autocomplete="new-password"')}<p>Other sessions and staff codes will expire. Re-enable notifications after changing your password.</p>${err}<button class="primary">Change password</button></form>`)}
function staffAccess(){sheet('On-Site access',`<div class="stack"><p>For your own devices, sign in with your password and choose either view. For a staff device, share your business email and a separate code. The code only permits On-Site access.</p>
 <button class="primary" onclick="commit('access',{enabled:true},'',showCode)">${db.staff?'Replace existing code':'Generate staff code'}</button>${db.staff?'<button class="secondary" onclick="commit(\'access\',{enabled:false},\'Staff access revoked\')">Revoke staff access</button>':''}${err}</div>`)}
function showCode(v){sheet('Staff access code',`<div class="stack"><h2 class="shade">${esc(v.code)}</h2><p>Shown once. Give this code only to your staff. They can sign in with “Use a staff access code”. Replacing it signs out existing staff devices.</p></div>`)}
function exportData(){
 const fields=['date','revenue','cost','gross','fees','contribution','expenses','profit','credit','estimate']
 let rows=db.days.map(d=>{const r={...d,...totals([d])};return fields.map(f=>r[f]).join(',')})
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[fields.join(','),...rows].join('\n')],{type:'text/csv'}));a.download='smart-retail-'+day()+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function openAlerts(){sheet('Notifications',`<div class="stack">${alerts().map(t=>`<div class="info">${t}</div>`).join('')}<button class="secondary" onclick="voiceAction('enablePush')">${I('bell-ring')} Enable device notifications</button>${err}<h3>Recent activity</h3>${events()}</div>`)}
function events(){return db.events.map(e=>`<div class="tile"><div class="thumb">${I('receipt-text')}</div><div class="grow"><b>${esc(e.kind)}</b><small>${esc(e.role)} · ${new Date(e.at).toLocaleString('en-UG',{timeZone:'Africa/Kampala',dateStyle:'medium',timeStyle:'short'})}</small></div><b>${e.description?esc(e.description):money(e.amount)}</b></div>`).join('')||'<p>No sales recorded yet.</p>'}
async function readImage(el){
 if(!el.files.length)return
 const btn=el.form.querySelector('button.primary');btn.disabled=true
 try{
 let img=await createImageBitmap(el.files[0]),c=document.createElement('canvas'),s=Math.min(1,860/Math.max(img.width,img.height))
 c.width=img.width*s;c.height=img.height*s;c.getContext('2d').drawImage(img,0,0,c.width,c.height);img.close()
 captured(c.toDataURL('image/jpeg',.78))
 }catch{message(Error('Unable to read this photo. Try a JPEG or PNG.'))}finally{btn.disabled=false}
}
function onSite(){
 app.innerHTML=`<main><header>${brand(db.name,'Smart Retail · UG')}${circle('settings','Business settings','settings()')}</header>${toolbar()}
 <div class="banner section">${wave}<div>Sales today</div><div class="money">${money(db.days.find(x=>x.date===day())?.revenue||0)}</div><button class="white full" onclick="quickSale()">${I('plus')} Record a sale</button></div>
 <div class="between section"><h2>On the shelf</h2><button class="pill" onclick="stockCount()">Adjust stock</button></div>${db.products.map((p,i)=>`<button class="tile" onclick="quickSale(${i})">${thumb(p)}<div class="grow">${esc(p.name)}<small>${p.qty} available · ${esc(p.unit)}</small></div>${money(p.versions.at(-1).price)} ${I('plus',16)}</button>`).join('')||'<p class="gap">The manager needs to add products first.</p>'}
 <h2 class="section">On-Site activity</h2>${events()}</main>`
}
function stockCount(){
 if(!db.products.length){toast('Add a product first.');return}
 sheet('Adjust stock',`<form class="stack" onsubmit="event.preventDefault();attempt(()=>commit('count',{id:db.products[+$('which').value].id,qty:amount('count',true),reason:$('why').value},'Stock updated'))">
 <label>Product <select id="which" onchange="$('count').value=db.products[+this.value].qty">${db.products.map((p,i)=>`<option value="${i}">${esc(p.name)}</option>`).join('')}</select></label>
 ${num('count','New quantity on shelf',db.products[0].qty)}
 ${field('why','Reason','','text','required maxlength="100" placeholder="New delivery, breakage, recount…"')}
 <p>Only the stock count changes. Record related expenses separately. Your manager can see this adjustment.</p>
 ${err}<button class="primary">Confirm adjustment</button></form>`)
}
function quickSale(suggest=-1){
 if(!db.products.length){if(role==='Manager')product();else toast('Ask the manager to add products first.');return}
 sheet('Record a sale',`<form class="stack" onsubmit="event.preventDefault();attempt(authorize)">
 <p>${label(day())} · Authorising updates stock and the manager’s activity feed.</p>
 ${db.products.map((p,i)=>`<div class="row">${thumb(p)}<div class="grow"><b>${esc(p.name)}</b><p>${money(p.versions.at(-1).price)} each</p><small>${p.expiry&&p.expiry<day()?'Expired':p.qty+' available'}</small></div><div style="width:84px">${num('qty'+i,'Units',i===suggest?1:'','max="'+p.qty+'" '+(!p.qty||p.expiry&&p.expiry<day()?'disabled':''))}</div></div>`).join('')}
 ${num('due','Amount sold on credit (UGX)',0)}<div class="shade between"><b>Total</b><h2 id="saleTotal"></h2></div>${err}
 <button class="primary">${I('check')} Authorise sale</button></form>`)
 const update=()=>$('saleTotal').textContent=money(sum(db.products,p=>{let el=$('qty'+db.products.indexOf(p));return el.disabled?0:p.versions.at(-1).price*+el.value}))
 modal.querySelector('form').oninput=update;update()
}
function authorize(){
 const lines=db.products.map((p,i)=>({id:p.id,qty:$('qty'+i).disabled?0:amount('qty'+i)})).filter(l=>l.qty)
 commit('sale',{row:{lines,credit:amount('due')}},'Sale authorised')
}
function mixedDay(r){
 sheet('Correct sales · '+label(r.date),`<form class="stack" onsubmit="event.preventDefault();attempt(()=>correctMixed('${r.date}'))"><p>Each row retains its original price and costs. Enter zero to remove a row.</p>${r.lines.map((l,i)=>num('u'+i,esc(l.name)+' · '+money(l.price),l.qty)).join('')}${num('mixExp','Other expenses',r.expenses)}${num('mixDue','Credit',r.credit)}${err}<button class="primary">Save correction</button></form>`)
}
function correctMixed(date){
 const r=db.days.find(d=>d.date===date),lines=r.lines.map((l,i)=>({...l,qty:amount('u'+i)})).filter(l=>l.qty)
 commit('day',{row:{...r,lines,expenses:amount('mixExp'),credit:amount('mixDue'),cost:0,revenue:0,fees:0}},'Correction saved')
}

function voiceAction(name){
 if(typeof window[name]==='function')return window[name]()
 toast('Calls and alerts could not load. Refresh to try again.')
}

// Render before waiting for the network or optional calling features.
if(typeof totals!=='function'||typeof modal.showModal!=='function'){
 app.querySelector('h2').textContent='Smart Retail could not finish loading.'
 throw Error('Missing ledger or browser dialog support.')
}
login()
app.addEventListener('input',()=>{if(!db)revision++})
sync()

channel?.addEventListener('message',e=>{if(e.data==='account')location.reload();else if(db&&!modal.open)sync()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db){if(!modal.open)sync();window.checkCall?.()}})
let lastAlert=''
setInterval(()=>{
 if(!db||document.hidden)return
 if(!modal.open)sync()
 window.checkCall?.()
 const hour=+new Date().toLocaleString('en-GB',{timeZone:'Africa/Kampala',hour:'2-digit',hourCycle:'h23'})
 if(role==='Manager'&&db.remind&&hour>=19&&hour<=22&&!db.days.some(d=>d.date===day())&&lastAlert!==day()+hour){
 lastAlert=day()+hour;toast('You have missed today’s sale.')
 }
},45000)
