'use strict'
const $=id=>document.getElementById(id), modal=$('modal'), native=window.Retail
const esc=s=>String(s??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'","&#39;")
const I=(n,w=21)=>`<svg width="${w}" height="${w}" viewBox="0 0 24 24" aria-hidden="true" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" fill="none">${icons[n]}</svg>`
const fmt=n=>Math.round(n).toLocaleString('en-US'), money=n=>'UGX '+fmt(n)
function day(n=0,start=new Date()){let d=new Date(start);d.setDate(d.getDate()+n);return [d.getFullYear(),('0'+(d.getMonth()+1)).slice(-2),('0'+d.getDate()).slice(-2)].join('-')}
const label=(d,options={day:'numeric',month:'short',year:'numeric'})=>new Date(d+'T12:00:00').toLocaleDateString('en-GB',options)
const field=(id,title,v='',type='text',extra='')=>`<label>${title}<input id="${id}" type="${type}" value="${esc(v)}" ${extra}></label>`
const num=(id,title,v='',extra='')=>field(id,title,v,'number','inputmode="numeric" min="0" step="1" placeholder="0" '+extra)
function amount(id,required=false,max=99999999999){
 const a=$(id)
 if(a.validity.badInput||(!a.value&&required)||!Number.isSafeInteger(+a.value)||+a.value<0||+a.value>max)throw Error('Check '+a.parentNode.firstChild.textContent+'. Use whole numbers up to '+fmt(max)+'.')
 return +a.value
}
const err='<div id="error" class="error" role="alert"></div>'
function attempt(fn){try{fn()}catch(e){if($('error')){$('error').textContent=e.message;$('error').scrollIntoView({block:'nearest'})}else toast(e.message)}}
const circle=(icon,desc,action,b='')=>`<button class="circle" aria-label="${desc}" onclick="${action}">${I(icon)}${b}</button>`
const wave=`<svg class="wave" width="280" viewBox="0 0 280 200" preserveAspectRatio="none">${Array.from({length:26},(_,i)=>`<path d="M ${25+i*4} 215 C ${175+i*5} ${145-i*6} ${50+i*4} ${15+i*8} 300 ${-12+i*4}" fill="none" stroke="#fff" stroke-width="1.15" opacity=".17"/>`).join('')}</svg>`
const brand=(name='Smart Retail',sub='Uganda')=>`<div class="brand"><div class="logo">${I('store',25)}</div><div><small>${esc(sub)}</small><h2>${esc(name)}</h2></div></div>`
const pair=(title,value)=>`<div class="between"><span>${title}</span><b>${value}</b></div>`
const empty=(title,desc,action='')=>`<div class="empty shade">${I('package',32)}<h3>${title}</h3><p>${desc}</p>${action}</div>`
function sheet(title,html){document.activeElement?.blur();modal.innerHTML=`<header><h2>${esc(title)}</h2>${circle('x','Close','modal.close()')}</header>${html}`;if(!modal.open)modal.showModal();modal.scrollTop=0;modal.querySelector('button').blur()}
let timer
function toast(s){clearTimeout(timer);$('toast').textContent=s;$('toast').style.display='block';timer=setTimeout(()=>$('toast').style.display='none',3100)}
function blank(name){return {name,products:[],days:[],history:[],hour:19,remind:true}}
let db=null,page=0,span=7,metric='revenue',previewPin='',previewDB=null,lastDay=day()
function demo(){
 db=blank('Sunrise Bakery')
 ;[['White bread',18,2000,100,5500],['Mandazi',40,300,0,500],['Cupcakes',24,1200,100,2000]].forEach(([name,qty,cost,fee,price],id)=>{
 let p={id,name,qty,unit:['1 kg loaf','piece','piece'][id],low:5,expiry:day(3+id),versions:[]}
 revise(p,day(-34),cost,fee,id===0?5000:price)
 if(!id)revise(p,day(-4),cost,fee,price)
 db.products.push(p)})
 for(let i=1;i<=28;i++){
 let date=day(-i)
 let q=[[16,38,14],[30,60,25],[19,47,20],[22,60,22],[10,35,13],[15,46,16],[12,39,14]][(i-1)%7]
 db.days.push(detail(date,db.products.map((p,j)=>line(p,q[j]+Math.floor(i/8),pricing(p,date))),12000+i*100,0,false))
 }
 render()
}
function gate(setup){
 modal.close(); db=null;page=0
 $('app').innerHTML=`<main class="gate">${brand()}<div class="banner">${wave}<div>${I(setup?'store':'lock-keyhole',33)}<h1>${setup?'Set up your business':'Welcome back'}</h1><div>${setup?'Your records stay on this device.':'Enter your five-digit passcode to open your records.'}</div></div></div>
 <form class="stack section" onsubmit="event.preventDefault();attempt(()=>unlock(${setup}))">
 ${setup?field('business','Business name','','text','required maxlength="50" placeholder="Sunrise Bakery"'):''}
 ${field('pin',setup?'Create a five-digit passcode':'Passcode','','password','autocomplete="off" inputmode="numeric" required maxlength="5" pattern="[0-9]{5}"')}
 ${setup?field('again','Confirm passcode','','password','autocomplete="off" required inputmode="numeric" maxlength="5"'):''}
 ${setup?'<p>Keep your passcode safe. There is no online recovery. Uninstalling the app or clearing its storage erases local records.</p>':''}
 ${!native?'<p>Preview only. Use a fictional passcode. Closing this page clears the demo.</p>':''}${err}<button class="primary">${setup?'Create business':'Unlock'} ${I('arrow-right',18)}</button></form>
 ${!native?'<button class="secondary full gap" onclick="demo()">Explore sample bakery</button>':''}</main>`
}
function unlock(setup){
 const pin=$('pin').value
 if(setup){
 if(!/^[0-9]{5}$/.test(pin)||pin!==$('again').value)throw Error('Enter the same five digits twice.')
 let name=$('business').value.trim()
 if(!name)throw Error('Enter a business name.')
 const data=blank(name)
 if(native){if(!native.create(pin,JSON.stringify(data)))throw Error('Setup failed. Check device storage and restart.')}
 else{previewPin=pin;previewDB=data}
 db=data
 }else{
 if(native){const s=native.open(pin);if(!s.startsWith('{'))throw Error(s);db=JSON.parse(s)}
 else{if(pin!==previewPin)throw Error('Incorrect passcode.');db=previewDB}
 }
 render()
 if(native&&setup)native.requestAlerts()
}
function lock(){
 if(native)native.lock()
 if(!native&&!previewPin){gate(true);return}
 gate(false)
}
function save(next,msg){
 if(native&&!native.save(JSON.stringify(next)))throw Error('Unable to save. Check available storage and try again.')
 db=next;if(!native&&previewPin)previewDB=next
 modal.close();render();toast(msg)
}
const copy=()=>JSON.parse(JSON.stringify(db))
const dates=()=>Array.from({length:span},(_,i)=>day(i-span+1))
const range=()=>db.days.filter(r=>r.date>=day(1-span)&&r.date<=day())
const options=()=>`<select aria-label="Report period" onchange="span=+this.value;render()">${[1,7,30,90,365].map(n=>`<option value="${n}" ${n===span?'selected':''}>${n===1?'Today':'Last '+n+' days'}</option>`).join('')}</select>`
function chart(){
 let count=span>90?12:span>7?6:span,ds=dates(),rows=range()
 const values=Array.from({length:count},(_,i)=>{
 const slice=ds.slice(Math.floor(i*span/count),Math.floor((i+1)*span/count))
 let sub=rows.filter(r=>slice.includes(r.date))
 return {d:slice[0],end:slice[slice.length-1],v:totals(sub)[metric],has:sub.length}
 })
 const hi=Math.max(1,...values.map(d=>d.v)),lo=Math.min(0,...values.map(d=>d.v)),y=v=>137-(v-lo)/(hi-lo)*112
 const x=i=>45+(i+.5)*276/count
 const compact=n=>Math.abs(n)>=1e6?+(n/1e6).toFixed(1)+'m':Math.abs(n)>=1000?+(n/1000).toFixed(1)+'k':fmt(n)
 return `<div class="card chartbox"><div class="between"><h2>Performance</h2><small>UGX</small></div><div class="switch gap">${[['revenue','Sales'],['profit','Profit'],['expenses','Expenses']].map(([k,n])=>`<button class="${metric===k?'active':''}" onclick="metric='${k}';render()">${n}</button>`).join('')}</div>
 ${rows.length?`<svg class="chart gap" viewBox="0 0 326 169">
 ${[0,.5,1].map(f=>{let v=lo+f*(hi-lo);return `<path d="M43 ${y(v)}H322" stroke="#e6e6e9" stroke-dasharray="3 3"/><text x="0" y="${y(v)+4}">${compact(v)}</text>`}).join('')}
 <path d="M43 ${y(0)}H322" stroke="#d0d0dc"/>
 ${values.map(({d,end,v,has},i)=>`<g onclick="$('readout').textContent='${label(d)}${end!==d?' – '+label(end):''} · ${has?money(v):'No entry'}'"><rect x="${x(i)-120/count}" y="5" width="${240/count}" height="154" fill="transparent"/><rect x="${x(i)-Math.min(14,79/count)}" y="${Math.min(y(v),y(0))-(v?0:3)}" width="${Math.min(28,158/count)}" height="${v?Math.max(1,Math.abs(y(v)-y(0))):3}" fill="${has?'#101014':'#d3d3db'}" rx="4"/>${count<=7||i%2===0?`<text text-anchor="middle" x="${x(i)}" y="157">${label(d,span<=7?{weekday:'short'}:span===365?{month:'short'}:{day:'numeric',month:'short'})}</text>`:''}</g>`).join('')}</svg>
 <small id="readout">${rows.length} of ${span} days recorded · Tap a bar for details</small>`:'<p class="gap">Record a day to see your first graph.</p>'}</div>`
}
function ranking(){
 const m=new Map()
 range().flatMap(r=>r.lines).forEach(l=>{let a=m.get(l.id)||{name:l.name,value:0,qty:0};a.value+=l.qty*l.price;a.qty+=l.qty;m.set(l.id,a)})
 let arr=[...m.values()].sort((a,b)=>b.value-a.value)
 return `<div class="card ranking"><h2>Sales by product</h2>${arr.length?arr.map(a=>`<div class="gap">${pair(esc(a.name),money(a.value))}<div class="bar"><div style="width:${a.value/(arr[0].value||1)*100}%"></div></div><small>${fmt(a.qty)} sold</small></div>`).join(''):'<p class="gap">Itemised sales will appear here.</p>'}</div>`
}
function alerts(){
 let a=[]
 if(db.remind&&new Date().getHours()>=db.hour&&!db.days.find(d=>d.date===day()))a.push('You Have missed todays sale')
 db.products.forEach(p=>{if(p.qty<=p.low)a.push(esc(p.name)+(p.qty?' · Only '+p.qty+' left':' · Out of stock'))
 if(p.qty&&p.expiry&&p.expiry<=day(3))a.push(esc(p.name)+(p.expiry<day()?' · Expired ':' · Expires ')+label(p.expiry))})
 return a
}
function openAlerts(){sheet('Notifications',`<div class="stack">${alerts().map(t=>`<div class="row">${I('bell-ring')}${t}</div>`).join('')||'<p>No current alerts</p>'}<button class="primary" onclick="entry()">Record sales</button><button class="secondary" onclick="settings()">Reminder settings</button></div>`)}
function home(){
 const t=totals(range()),today=db.days.find(r=>r.date===day())
 return `<div class="between section"><h1>Overview</h1>${options()}</div><div class="wide gap dashboard"><div class="stack" style="align-content:start"><div class="banner">${wave}<div class="sub">Total sales</div><div class="money"><span>UGX</span> ${fmt(t.revenue)}</div><div class="cols"><div><small>Gross profit</small><strong>${money(t.gross)}</strong></div><div><small>Operating profit</small><strong>${money(t.profit)}</strong></div></div></div>
 <button class="primary full" onclick="entry()">${I(today?'pencil':'plus',20)} ${today?'Review today’s sales':'Record today’s sales'}</button>
 ${!db.products.length?empty('Start your shelf','Save a product and its costs once to speed up daily entries.','<button class="secondary" onclick="product()">Add product</button>'):''}
 <div class="cols stats"><div class="card">${I('wallet')}<p class="gap">Other expenses</p><h3 class="tight">${money(t.expenses)}</h3></div><div class="card">${I('boxes')}<p class="gap">Units on shelves</p><h3 class="tight">${fmt(sum(db.products,p=>p.qty))}</h3></div></div>
 </div><div class="stack" style="align-content:start">${chart()}${ranking()}</div></div>
 <div class="between section"><h2>Recent records</h2><button onclick="go(2)">See all ${I('arrow-right',16)}</button></div>${records(db.days.slice(0,3))}`
}
function records(a){return a.map(d=>`<button class="tile" onclick="readDay('${d.date}')"><div class="thumb">${I('book-open-text')}</div><div class="grow">${label(d.date)}<small>${d.lines.length?d.lines.length+' products':'Daily summary'} · ${d.stock?'Stock updated':'No stock change'}</small></div><div class="right">${money(d.revenue)}<small>Profit ${fmt(totals([d]).profit)}</small></div>${I('chevron-right',16)}</button>`).join('')||'<p class="gap">No records yet.</p>'}
function finance(){
 let t=totals(range()),c=t.expenses+t.fees+t.cost
 return `<div class="between section"><h1>Finance</h1>${options()}</div><div class="wide gap"><div class="stack" style="align-content:start"><div class="banner">${wave}<div>Operating profit</div><div class="money"><span>UGX</span> ${fmt(t.profit)}</div><small>${t.revenue?(100*t.profit/t.revenue).toFixed(1)+'% operating margin':'No sales in this period'}</small></div>
 <div class="card stack"><h2>Profit breakdown</h2>${breakdown(t)}<p>Credit sales count toward revenue. Figures use the costs saved with each entry.</p></div></div>
 <div class="stack" style="align-content:start">${chart()}<div class="card stack"><h2>Where costs went</h2><div class="row"><div class="ring" style="background:conic-gradient(#111 ${100*t.cost/(c||1)}%,#797982 0 ${100*(t.cost+t.fees)/(c||1)}%,#e2e2e6 0)"><div>${I('chart-pie',26)}</div></div><div class="grow stack">${['Product','Selling','Other'].map((s,i)=>pair(`<span style="color:${['#111','#797982','#ccc'][i]}">●</span> ${s}`,fmt([t.cost,t.fees,t.expenses][i]))).join('')}</div></div></div>${ranking()}</div></div>`
}
function breakdown(t){return [['Sales',t.revenue],['Product costs',t.cost],['Gross profit',t.gross],['Selling expenses',t.fees],['Contribution profit',t.contribution],['Other expenses',t.expenses],['Operating profit',t.profit],['Sold on credit',t.credit]].map(([n,v])=>pair(n,money(v))).join('')}

function thumb(p){const data=p.photo&&(native?native.photo(p.photo):p.photo);return `<div class="thumb">${data?`<img alt="" src="${esc(data)}">`:I('package',29)}</div>`}
function shelves(){
 return `<div class="between section"><h1>My Shelves</h1><button class="primary" onclick="product()">${I('plus',18)} Add product</button></div><p class="tight">Tap a product to restock or change its price.</p><div class="cols products gap">${db.products.map((p,i)=>`<button class="card product" onclick="product(${i})">${thumb(p)}<h3>${esc(p.name)}</h3><small>${fmt(p.qty)} in stock · ${esc(p.unit)}</small><strong>${money(pricing(p,day()).price)}</strong><small>${p.expiry?(p.expiry<day()?'Expired ':'Expires ')+label(p.expiry):p.qty<=p.low?'Low stock':'No expiry set'}</small></button>`).join('')}</div>${!db.products.length?empty('Your shelf is empty','Add a product to reuse its photo, costs and price each day.'):''}`
}
let draftPhoto=''
function captured(data){
 if(!db||!$('pic'))return
 if(!data){$('error').textContent='Could not take photo. Check camera permission and try again.';return}
 draftPhoto=data;$('pic').innerHTML=thumb({photo:data})
}
function product(i=-1){
 const p=db.products[i]||{name:'',qty:0,unit:'',low:5,versions:[]},v=pricing(p,day())||{}
 draftPhoto=p.photo||''
 sheet(i<0?'Add product':'Update product',`<form class="stack" onsubmit="event.preventDefault();attempt(()=>saveProduct(${i}))">
 <div class="row"><div id="pic">${thumb(p)}</div><button type="button" class="secondary" onclick="if(native)native.camera();else $('photo').click()">${I('camera')} ${p.photo?'Replace photo':'Take photo'}</button>
 <input hidden style="display:none" id="photo" type="file" accept="image/*" onchange="readImage(this)"></div>
 ${field('name','Product name',p.name,'text','required maxlength="50" placeholder="White bread"')}
 <div class="cols">${num('qty','Units on shelf',p.qty)}${field('unit','Unit or net weight',p.unit,'text','maxlength="28" placeholder="1 kg loaf"')}</div>
 ${i<0?'':num('more','Add new units to shelf',0)}
 <div class="cols">${field('expiry','Expiry date',p.expiry,'date')}${num('low','Low stock at',p.low)}</div>
 <p>Use the earliest expiry date for this shelf item. Update it when that batch sells out.</p>
 <h3>Per unit · UGX</h3>
 <div class="cols">${num('cost','Production / buying cost',v.cost)}${num('fee','Selling expenses',v.fee??0)}</div>
 ${num('price','Selling price',v.price)}
 <div class="shade stack" id="calc"></div>
 <p>Changes apply from today. Existing daily records keep their original prices and profits.</p>
 ${p.versions.length?`<details><summary>Price history</summary>${p.versions.slice().reverse().map(b=>`<div class="gap">${pair(label(b.date),money(b.price))}<small>Cost ${fmt(b.cost)} · Selling expenses ${fmt(b.fee)}</small></div>`).join('')}</details>`:''}
 ${err}<button class="primary">Save product</button></form>`)
 function calc(){let g=+$('price').value- +$('cost').value;$('calc').innerHTML=pair('Gross profit',money(g))+pair('Contribution profit',money(g- +$('fee').value))}
 ;['price','fee','cost'].forEach(id=>$(id).oninput=calc);calc()
}
function readImage(el){if(native||!el.files.length)return;let reader=new FileReader();reader.onload=()=>captured(reader.result);reader.readAsDataURL(el.files[0])}
function saveProduct(i){
 const next=copy(),name=$('name').value.trim()
 if(!name)throw Error('Enter a product name.')
 const p=next.products[i]||{id:Date.now(),versions:[]},old=pricing(p,day())
 const qty=amount('qty',true,99999999)+(i<0?0:amount('more',false,99999999))
 Object.assign(p,{qty,name,unit:$('unit').value.trim()||'unit',photo:draftPhoto,low:amount('low'),expiry:$('expiry').value})
 const cost=amount('cost',true),fee=amount('fee'),price=amount('price',true)
 if(!old||old.cost!==cost||old.fee!==fee||old.price!==price)revise(p,day(),cost,fee,price)
 if(i<0)next.products.push(p)
 save(next,'Product saved')
}
function entry(date=day(),summary){
 const prev=db.days.find(d=>d.date===date)
 if(summary===undefined)summary=prev?!prev.lines.length:!db.products.length
 const stock=prev?prev.stock:date===day()&&!summary
 sheet(prev?'Review daily record':'Record sales',`<form class="stack" onsubmit="event.preventDefault();attempt(()=>record(${summary},true))">
 ${field('date','Business date',date,'date',`required max="${day()}" min="1900-01-01"`)}
 ${prev?'<div class="info">An entry already exists. Saving a correction keeps the earlier version in history.</div>':''}
 ${!prev&&db.products.length?`<div class="switch"><button type="button" class="${!summary?'active':''}" onclick="entry('${date}',false)">By product</button><button type="button" class="${summary?'active':''}" onclick="entry('${date}',true)">Daily totals</button></div>`:''}
 ${summary?`<p>Totals leave current inventory unchanged. Use actual costs or mark estimated records below.</p>${num('sales','Total sales (UGX)',prev?.revenue)}<div class="cols">${num('scost','Product costs',prev?.cost)}${num('sfee','Selling expenses',prev?.fees??0)}</div>`:
 `<label class="checkrow"><input type="checkbox" id="stock" ${stock?'checked':''}>Deduct units sold from current stock</label>
 ${date!==day()?'<p>Leave unchecked for sales before your opening stock count. Check the original prices and costs below.</p>':''}
 ${db.products.map((p,i)=>{
 const original=prev?.lines.find(l=>l.id===p.id),v=original||pricing(p,date)
 return `<div class="item"><div class="row">${thumb(p)}<div class="grow"><b>${esc(original?.name||p.name)}</b><p>${v?money(v.price)+' each':'Enter historical costs below'}</p><small>${fmt(p.qty)} on shelf</small></div><div style="width:84px">${num('q'+i,'Units sold',original?.qty??'')}</div></div>
 <details class="tight" ${!v?'open':''}><summary class="muted">Price & costs per unit · UGX</summary>
 <div class="mini tight">${num('p'+i,'Price',v?.price)}${num('c'+i,'Cost',v?.cost)}${num('f'+i,'Selling fee',v?.fee??0)}</div></details></div>`}).join('')}`}
 <div class="cols">${num('expenses','Other expenses (UGX)',prev?.expenses??0)}${num('credit','Sold on credit (UGX)',prev?.credit??0)}</div>
 <label class="checkrow"><input type="checkbox" id="estimate" ${prev?.estimate?'checked':''}>Includes estimates</label>
 ${field('notes','Notes',prev?.notes,'text','maxlength="200" placeholder="Optional"')}
 <div class="shade stack" id="live"></div>${err}
 <button class="primary">${prev?'Save corrected record':'Save daily record'}</button></form>`)
 $('date').onchange=()=>{let d=$('date');if(d.value&&d.validity.valid)entry(d.value)}
 function refresh(){try{const r=record(summary,false);$('live').innerHTML=pair('Total sales',money(r.revenue))+pair('Operating profit',money(totals([r]).profit))}catch(e){$('live').textContent=e.message}}
 modal.querySelector('form').oninput=refresh;refresh()
}
function record(summary,commit){
 const date=$('date').value,expenses=amount('expenses'),credit=amount('credit')
 let r
 if(summary)r={date,revenue:amount('sales',commit),cost:amount('scost',commit),fees:amount('sfee'),expenses,credit,lines:[],stock:false}
 else{
 const lines=[]
 db.products.forEach((p,i)=>{
 const qty=amount('q'+i,false,99999999)
 if(qty)lines.push(line(p,qty,{price:amount('p'+i,true),cost:amount('c'+i,true),fee:amount('f'+i)}))})
 r=detail(date,lines,expenses,credit,$('stock').checked)
 }
 if(credit>r.revenue)throw Error('Credit exceeds sales.')
 if(!Object.values(totals([r])).every(Number.isSafeInteger))throw Error('These totals are too large. Check the entries.')
 if(!commit)return r
 if(!date||date>day())throw Error('Select today or a past date.')
 if(!r.revenue&&!$('zero')){$('error').innerHTML='<label class="checkrow"><input type="checkbox" id="zero">Confirm zero sales for this day before saving.</label>';return}
 if(!r.revenue&&!$('zero').checked){$('zero').focus();return}
 r.estimate=$('estimate').checked;r.notes=$('notes').value.trim()
 let next=copy();replaceDay(next,r);save(next,'Saved '+label(date))
}
function readDay(date){
 const d=db.days.find(r=>r.date===date)
 let html=r=>`<div class="stack">${r.estimate?'<div class="tag">Includes estimates</div>':''}${r.lines.map(l=>`<div>${pair(esc(l.name),fmt(l.qty)+' × '+money(l.price))}<small>Unit cost ${fmt(l.cost)} · Selling expenses ${fmt(l.fee)} per unit</small></div>`).join('')}<div class="shade stack">${breakdown(totals([r]))}</div><p>${esc(r.notes)}</p></div>`
 sheet(label(date),html(d)+db.history.filter(r=>r.date===date).map((r,i)=>`<details><summary>Earlier version ${i+1}</summary>${html(r)}</details>`).join('')+`<button class="secondary full gap" onclick="entry('${date}')">Correct this record</button>`)
}
function settings(){sheet('Business settings',`<form class="stack" onsubmit="event.preventDefault();attempt(storeSettings)">
 ${field('business','Business name',db.name,'text','required maxlength="50"')}
 <label class="checkrow"><input type="checkbox" id="alerts" ${db.remind?'checked':''}>Daily sales reminders</label>
 <label>First reminder hour <select id="hour">${[15,16,17,18,19,20,21].map(h=>`<option value="${h}" ${h===db.hour?'selected':''}>${h-12} pm</option>`).join('')}</select></label>
 <div class="info">You Have missed todays sale</div>
 <p>Up to four hourly reminders until you record the day. Quiet after 10 pm. Delivery depends on Android settings.</p>
 ${native?'<button type="button" class="secondary" onclick="native.requestAlerts()">Enable Android notifications</button>':'<p>The preview cannot send device notifications.</p>'}
 ${err}<button class="primary">Save settings</button>
 <button class="secondary" type="button" onclick="lock()">${I('lock-keyhole',16)} Lock now</button>
 <p>Local storage only. Keep a separate copy of important records. Uninstalling or clearing data erases the business.</p></form>`)}
function storeSettings(){
 const next=copy();next.name=$('business').value.trim()
 if(!next.name)throw Error('Enter a business name.')
 next.remind=$('alerts').checked;next.hour=+$('hour').value;save(next,'Settings saved')
}
function go(i){page=i;modal.close();render();scrollTo(0,0)}
function render(){
 if(!db)return
 let names=['Home','Shelves','Records','Finance']
 $('app').innerHTML=(!native?'<div class="demo">Practice mode · Temporary data &nbsp; <button onclick="previewPin=\x27\x27;gate(true)">Try setup</button></div>':'')+
 `<main><header>${brand(db.name,'Smart Retail · UG')}<div class="row tightrow">${circle('bell','Notifications','openAlerts()',alerts().length?'<span class="dot"></span>':'')}${circle('settings','Business settings','settings()')}</div></header>
 ${page===0?home():page===1?shelves():page===2?`<div class="between section"><h1>Records</h1><button class="primary" onclick="entry()">${I('plus',17)} Add day</button></div><p class="gap">Choose an earlier date to enter past sales. Tap a day to review its saved figures.</p><div class="gap">${records(db.days)}</div>`:finance()}
 ${(page===0||page===3)&&range().some(d=>d.estimate)?'<p class="info gap">This period includes estimated figures.</p>':''}</main>
 <nav>${names.map((name,i)=>`<button onclick="go(${i})" class="${page===i?'active':''}">${I(['house','layout-grid','book-open-text','chart-no-axes-column'][i],23)}${name}</button>`).join('')}</nav>`
}
function back(){if(modal.open)modal.close();else if(db&&page)go(0);else if(native)native.exit()}
setInterval(()=>{if(db&&!modal.open&&lastDay!==day()){lastDay=day();render()}},30000)
if(native)gate(!native.exists());else demo()

