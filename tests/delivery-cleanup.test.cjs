const { test } = require('node:test');
const assert = require('node:assert/strict');
const { deliveryDay, isExpired, cleanupDelivery, cleanupExpiredDeliveries } = require('../functions/cleanup.cjs');
const before = new Date('2026-11-04T00:59:59Z');
const cutoff = new Date('2026-11-04T01:00:00Z');
const order = (extra = {}) => ({ status:'WAITING', deliveryDate:'2026-11-03', trackingToken:'t1', ...extra });

function database(initial) {
  const records = new Map(Object.entries(initial).map(([key,value])=>[key,structuredClone(value)]));
  let failPath;
  const writes=[];
  const db = { records, writes, fail(path){ failPath=path; },
    doc(path) { return {path,id:path.split('/').at(-1),collection:name=>query(`${path}/${name}`),get:async()=>snapshot(path),set:async data=>records.set(path,structuredClone(data)),delete:async()=>records.delete(path)}; },
    collection(path) {return query(path);},
    async runTransaction(callback) {
      const pending=[];
      const result=await callback({
        get:async ref=>{assert.equal(pending.length,0,'all reads before writes');return snapshot(ref.path);},
        delete:ref=>pending.push({ref,kind:'delete'}),
        update:(ref,data)=>pending.push({ref,kind:'update',data})
      });
      if(pending.some(write=>write.ref.path===failPath))throw new Error('simulated failure');
      for(const write of pending){writes.push(write);if(write.kind==='delete')records.delete(write.ref.path);else records.set(write.ref.path,{...records.get(write.ref.path),...write.data});}
      return result;
    }
  };
  function snapshot(path){return {id:path.split('/').at(-1),ref:db.doc(path),exists:records.has(path),data:()=>records.get(path)};}
  function query(path,filter=null,after='',limit=Infinity){
    return {where:(field,op,values)=>{assert.equal(op,'in');return query(path,{field,values},after,limit);},orderBy:()=>query(path,filter,after,limit),limit:n=>query(path,filter,after,n),startAfter:doc=>query(path,filter,doc.id,limit),async get(){
      const docs=[...records.keys()].filter(key=>key.startsWith(path+'/')&&key.split('/').length===path.split('/').length+1).sort().map(snapshot).filter(doc=>doc.id>after&&(!filter||filter.values.includes(doc.data()[filter.field]))).slice(0,limit);
      return {docs,empty:!docs.length,size:docs.length};
    }};
  }
  return db;
}

test('TEST-01 expiry begins exactly at22 Sao Paulo; old days recover and future/completed survive',()=>{
  assert.equal(isExpired(order(),{},before),false);
  assert.equal(isExpired(order(),{},cutoff),true);
  assert.equal(isExpired(order({deliveryDate:'2026-11-02'}),{},before),true);
  assert.equal(isExpired(order({deliveryDate:'2026-11-04'}),{},cutoff),false);
  assert.equal(isExpired(order({status:'DELIVERED'}),{},cutoff),false);
  assert.equal(isExpired(order({status:'OUT_FOR_DELIVERY',paid:true}),{},cutoff),true);
  assert.equal(isExpired(order(),{},new Date('2026-11-04T04:00:00Z')),true);
});
test('TEST-01 legacy day prioritizes valid explicit, then Sao Paulo creation, then source shipment date',()=>{
  assert.equal(deliveryDay(order({createdAt:'2026-11-01T15:00:00Z'}),{date:'2026-10-01'}),'2026-11-03');
  assert.equal(deliveryDay({createdAt:'2026-11-04T01:00:00Z'},{date:'2026-10-01'}),'2026-11-03');
  assert.equal(deliveryDay({createdAt:{seconds:Date.parse('2026-11-04T01:00:00Z')/1000}},{}),'2026-11-03');
  assert.equal(deliveryDay({deliveryDate:'2026-02-30',createdAt:'invalid'},{date:'2026-10-31'}),'2026-10-31');
  assert.equal(deliveryDay({deliveryDate:'invalid'},{}),null);
  assert.equal(isExpired({status:'WAITING'}, {}, cutoff),false);
});
test('TEST-02 delete atomically removes own tracking and route stop, compacts live peers, preserves completed history',async()=>{
  const db=database({
    'shipments/s1':{date:'2026-11-03'},
    'shipments/s1/deliveries/d1':order({driverId:'driver'}),
    'tracking/t1':{deliveryId:'d1',shipmentId:'s1'},
    'shipments/s1/deliveries/d2':order({deliveryDate:'2026-11-04',driverId:'driver',trackingToken:'t2',routeOrder:2,estimatedArrival:'old'}),
    'tracking/t2':{deliveryId:'d2',shipmentId:'s1',routePosition:2,estimatedArrival:'old'},
    'shipments/s1/deliveries/d3':order({status:'DELIVERED',driverId:'driver',trackingToken:'t3',routeOrder:3}),
    'tracking/t3':{status:'DELIVERED'},
    'driverLocations/driver':{lat:1,routeEntries:[{id:'d1',shipmentId:'s1',trackingToken:'t1'},{id:'d2',shipmentId:'s1',trackingToken:'t2'},{id:'d3',shipmentId:'s1',trackingToken:'t3'}]}
  });
  assert.equal(await cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),true);
  assert.equal(db.records.has('shipments/s1/deliveries/d1'),false);
  assert.equal(db.records.has('tracking/t1'),false);
  assert.equal(db.records.get('shipments/s1/deliveries/d2').routeOrder,1);
  assert.equal(db.records.get('tracking/t2').routePosition,1);
  assert.equal(db.records.get('tracking/t2').estimatedArrival,null);
  assert.equal(db.records.get('shipments/s1/deliveries/d3').routeOrder,3);
  assert.equal(db.records.get('tracking/t3').status,'DELIVERED');
  assert.equal(db.records.get('driverLocations/driver').lat,1);
  assert.equal(db.records.get('driverLocations/driver').routeEntries.length,1);
  assert.equal(await cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),false);
});
test('TEST-02 fresh transaction state protects concurrent completion/reschedule; foreign token never deleted',async()=>{
  for(const change of [{status:'DELIVERED'},{deliveryDate:'2026-11-04'}]){
    const db=database({'shipments/s1':{},'shipments/s1/deliveries/d1':order(change),'tracking/t1':{deliveryId:'d1',shipmentId:'s1'}});
    assert.equal(await cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),false);
    assert.equal(db.writes.length,0);
  }
  const db=database({'shipments/s1':{},'shipments/s1/deliveries/d1':order(),'tracking/t1':{deliveryId:'different',shipmentId:'s2'}});
  await assert.rejects(()=>cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),/tracking/i);
  assert.equal(db.records.has('tracking/t1'),true);
  assert.equal(db.records.has('shipments/s1/deliveries/d1'),true);
  assert.equal(db.writes.length,0);
  db.records.set('tracking/t1',{});
  await assert.rejects(()=>cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),/tracking/i);
  assert.equal(db.writes.length,0);
});
test('TEST-03 denied transaction leaves delivery/tracking/manifest unchanged',async()=>{
  const db=database({'shipments/s1':{},'shipments/s1/deliveries/d1':order(),'tracking/t1':{deliveryId:'d1',shipmentId:'s1'}});
  db.fail('shipments/s1/deliveries/d1');
  await assert.rejects(()=>cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),/simulated/);
  assert.equal(db.records.has('shipments/s1/deliveries/d1'),true);assert.equal(db.records.has('tracking/t1'),true);
});
test('TEST-03 pagination visits multiple shipments/pages and keeps future/concluded/unknown-date',async()=>{
  const rows={'shipments/s1':{},'shipments/s2':{}};
  for(let i=0;i<5;i++)rows[`shipments/s1/deliveries/d${i}`]=order({trackingToken:null});
  rows['shipments/s2/deliveries/d1']=order({status:'OUT_FOR_DELIVERY',paid:true,trackingToken:null});
  rows['shipments/s2/deliveries/d2']=order({status:'DELIVERED'});
  rows['shipments/s2/deliveries/d3']=order({deliveryDate:'2026-11-04'});
  rows['shipments/s2/deliveries/d4']={status:'WAITING'};
  const db=database(rows);
  const stats=await cleanupExpiredDeliveries(db,{now:cutoff,pageSize:2});
  assert.equal(stats.deleted,6);
  assert.equal(db.records.has('shipments/s2/deliveries/d2'),true);
  assert.equal(db.records.has('shipments/s2/deliveries/d3'),true);
  assert.equal(db.records.has('shipments/s2/deliveries/d4'),true);
});
test('TEST-03 per-delivery failure continues other work then rejects for scheduler retry',async()=>{
  const db=database({'shipments/s1':{},'shipments/s1/deliveries/a':order({trackingToken:null}),'shipments/s1/deliveries/b':order({trackingToken:null})});
  db.fail('shipments/s1/deliveries/a');
  await assert.rejects(()=>cleanupExpiredDeliveries(db,{now:cutoff,pageSize:1}),/failed|failure/i);
  assert.equal(db.records.has('shipments/s1/deliveries/a'),true);
  assert.equal(db.records.has('shipments/s1/deliveries/b'),false);
});
test('TEST-03 durable cursor resumes after a future-only prefix when runtime budget is reached',async()=>{
  const db=database({'shipments/s1':{},'shipments/s1/deliveries/a':order({deliveryDate:'2026-12-01',trackingToken:null}),'shipments/s1/deliveries/b':order({deliveryDate:'2026-12-01',trackingToken:null}),'shipments/s1/deliveries/c':order({trackingToken:null})});
  let calls=0;
  const wallClock=()=>calls++;
  await assert.rejects(()=>cleanupExpiredDeliveries(db,{now:cutoff,pageSize:1,maxDurationMs:6,wallClock}),/budget/i);
  assert.equal(db.records.get('cleanupState/expiredDeliveries').deliveryAfter,'a');
  const stats=await cleanupExpiredDeliveries(db,{now:cutoff,pageSize:1});
  assert.equal(stats.deleted,1);
  assert.equal(db.records.has('shipments/s1/deliveries/c'),false);
  assert.equal(db.records.has('cleanupState/expiredDeliveries'),false);
});
test('TEST-03 budgets also checkpoint empty shipments and resume beyond them',async()=>{
  const db=database(Object.fromEntries(Array.from({length:5},(_,index)=>[`shipments/s${index}`,{}])));
  let clock=0;
  await assert.rejects(()=>cleanupExpiredDeliveries(db,{now:cutoff,maxDurationMs:6,wallClock:()=>clock++}),/budget/i);
  assert.equal(db.records.get('cleanupState/expiredDeliveries').shipmentAfter,'s1');
  await cleanupExpiredDeliveries(db,{now:cutoff});
  assert.equal(db.records.has('cleanupState/expiredDeliveries'),false);
});
test('TEST-02 oversized route fails safely without any partial cleanup writes',async()=>{
  const db=database({'shipments/s1':{},'shipments/s1/deliveries/d1':order({driverId:'driver'}),'tracking/t1':{deliveryId:'d1',shipmentId:'s1'},'driverLocations/driver':{routeEntries:Array.from({length:101},()=>({id:'d1',shipmentId:'s1',trackingToken:'t1'}))}});
  await assert.rejects(()=>cleanupDelivery(db,db.doc('shipments/s1/deliveries/d1'),cutoff),/limits/i);
  assert.equal(db.writes.length,0);
  assert.equal(db.records.has('shipments/s1/deliveries/d1'),true);
  assert.equal(db.records.has('tracking/t1'),true);
});
