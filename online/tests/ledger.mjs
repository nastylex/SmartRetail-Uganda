import assert from 'node:assert/strict'
import {record,product,view,today} from '../lib/ledger.js'
const db={products:[],days:[],events:[],history:[]}
const idate=today()
const fields={name:'White bread',qty:18,unit:'1 kg',cost:2000,fee:100,price:5000,low:2,expiry:'',photo:''}
product(db,fields)
const id=db.products[0].id
record(db,{lines:[{id,qty:3,price:1}]},'On-Site',true)
assert.equal(db.days[0].revenue,15000)
assert.equal(db.products[0].qty,15)
assert.equal(db.events[0].role,'On-Site')
product(db,{...fields,id,qty:15,price:5500,cost:2200})
record(db,{lines:[{id,qty:2}]},'On-Site',true)
assert.equal(db.days[0].lines[0].price,5000)
assert.equal(db.days[0].revenue,26000)
assert.equal(db.days[0].cost,10400)
assert.equal(db.days[0].fees,500)
assert.equal(db.products[0].qty,13)
assert.equal(view({db},'On-Site').products[0].versions[0].cost,undefined)
assert.throws(()=>record(db,{lines:[{id,qty:14}]},'On-Site',true))
record(db,{date:'2020-01-01',lines:[],cost:4000,fees:0,revenue:7000},'Manager',false)
assert.equal(db.products[0].qty,13)
record(db,{...db.days[0],date:idate,lines:db.days[0].lines.slice(0,1)},'Manager',false)
assert.equal(db.history[0].revenue,26000)
assert.equal(db.products[0].qty,15)
console.log('PASS original unit prices, stock, correction history, server-computed totals and staff filtering')
