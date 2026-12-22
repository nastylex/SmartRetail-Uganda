// Exercise the production script order without a real account, browser or network.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

const read=name=>readFileSync(new URL('../public/'+name,import.meta.url),'utf8')
const files=Array.from(read('index.html').matchAll(/src="\/(.*?\.js)"/g),m=>m[1])
for(const test of ['missing voice','blocked storage','late response','session','signed out','network error']){
 const app={addEventListener(){},contains:()=>true}
 const elements={app,modal:{showModal(){},close(){}},ring:{},remote:{},error:{scrollIntoView(){}}}
 const pending=Promise.withResolvers()
 const ctx=createContext({
  document:{getElementById:id=>elements[id],addEventListener(){}},
  AbortController,setInterval(){},clearTimeout,setTimeout,navigator:{},
  fetch:(_,req)=>JSON.parse(req.body).op==='sync'?pending.promise:Promise.resolve({ok:true,json:async()=>({})})
 })
 ctx.window=ctx
 if(test==='blocked storage')ctx.BroadcastChannel=class {constructor(){throw Error('Storage blocked')}}
 for(const file of files){
  if(test==='missing voice'&&file==='voice.js')continue
  runInContext(read(file),ctx,{filename:file})
 }
 assert.match(app.innerHTML,/Welcome back/,test)
 if(test==='late response')runInContext("login('register')",ctx)
 if(test==='network error')pending.reject(Error('offline'))
 else if(test==='session')pending.resolve({ok:true,json:async()=>({role:'Manager',owner:true,db:{name:'Test Bakery',days:[],products:[],events:[]}})})
 else pending.resolve({status:401,json:async()=>({error:'Sign in'})})
 await new Promise(r=>setImmediate(r))
 assert.match(app.innerHTML,test==='late response'?/Create your business/:test==='session'?/Test Bakery/:/Welcome back/,test)
 if(test==='network error')assert.match(elements.error.textContent,/reconnect/)
 console.log('PASS',test)
}
