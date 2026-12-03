const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');
const refPath='shipments/s1/deliveries/d1';
const original={id:'d1',shipmentId:'s1',trackingToken:'token',status:'WAITING',driverId:'driver',deliveryFee:10,address:'Rua teste, 1',lat:-19.7,lng:-47.9,paid:false,orderValue:100};
function setup(){
 const records=new Map([[refPath,{...original}],['users/driver',{role:'DRIVER'}],['users/store',{role:'STORE'}]]);
 const auth={currentUser:{uid:'driver'}};const writes=[];let hook;let failure;
 const modules={
  '@angular/core':{Injectable:()=>target=>target},'./firebase':{auth,db:{}},
  'firebase/firestore':{
   doc:(_db,...parts)=>({path:parts.join('/')}),serverTimestamp:()=> 'SERVER_TIMESTAMP',
   runTransaction:async(_db,callback)=>{
    const pending=[];
    await callback({get:async ref=>{assert.equal(pending.length,0);if(hook)hook(ref.path);return{exists:()=>records.has(ref.path),data:()=>records.get(ref.path)};},update:(ref,data)=>pending.push({ref,data})});
    if(failure)throw failure;
    pending.forEach(write=>{writes.push(write);records.set(write.ref.path,{...records.get(write.ref.path),...write.data});});
   }
  }
 };
 const source=fs.readFileSync(path.join(__dirname,'../src/app/core/fee-change.service.ts'),'utf8');
 const exports={};vm.runInNewContext(ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText,{exports,require:name=>{if(!modules[name])throw Error(name);return modules[name];},crypto:{randomUUID:()=> 'request-1'}});
 return {service:new exports.FeeChangeService(),records,writes,auth,onRead:fn=>hook=fn,fail:error=>failure=error,current:()=>records.get(refPath)};
}
async function pending(){const h=setup();await h.service.request(original,12);h.auth.currentUser={uid:'store'};h.writes.length=0;return h;}
test('REQ1: requesting 10/12/15 records only a pending proposal and preserves the payable fee',async()=>{
 for(const [current,next] of [[10,12],[10,15],[12,10]]){const h=setup();h.current().deliveryFee=current;await h.service.request(original,next);assert.equal(h.current().deliveryFee,current);assert.equal(h.current().feeChangeRequest.proposedFee,next);assert.equal(h.current().feeChangeRequest.currentFee,current);assert.equal(h.current().feeChangeRequest.status,'PENDING');assert.deepEqual(Object.keys(h.writes[0].data),['feeChangeRequest']);assert.equal(h.writes.length,1);}
});
test('REQ1: invalid amounts and an unchanged fee cannot create proposals',async()=>{
 for(const fee of [0,-1,11,12.5,NaN,Infinity,'12',10]){const h=setup();await assert.rejects(()=>h.service.request(original,fee));assert.equal(h.writes.length,0);}
});
test('REQ1: only an active assigned driver can request an open existing delivery',async()=>{
 for(const kind of ['signedOut','store','inactive','otherDriver','unassigned','delivered','missing']){const h=setup();if(kind==='signedOut')h.auth.currentUser=null;if(kind==='store')h.auth.currentUser={uid:'store'};if(kind==='inactive')h.records.get('users/driver').active=false;if(kind==='otherDriver')h.current().driverId='other';if(kind==='unassigned')delete h.current().driverId;if(kind==='delivered')h.current().status='DELIVERED';if(kind==='missing')h.records.delete(refPath);await assert.rejects(()=>h.service.request(original,12));assert.equal(h.writes.length,0);}
});
test('REQ1: second pending request is rejected instead of overwriting store review',async()=>{const h=await pending();h.auth.currentUser={uid:'driver'};await assert.rejects(()=>h.service.request(original,15),/pendente/);assert.equal(h.writes.length,0);assert.equal(h.current().feeChangeRequest.proposedFee,12);});
test('REQ2: approval changes fee and records store decision atomically',async()=>{const h=await pending();await h.service.review(original,'request-1',true);assert.equal(h.current().deliveryFee,12);assert.equal(h.current().feeChangeRequest.status,'APPROVED');assert.equal(h.current().feeChangeRequest.decidedBy,'store');assert.equal(h.writes.length,1);assert.equal(h.current().orderValue,100);});
test('REQ2: refusal preserves fee, including after destination or base fee changes',async()=>{const h=await pending();h.current().address='New address';h.current().deliveryFee=15;await h.service.review(original,'request-1',false);assert.equal(h.current().deliveryFee,15);assert.equal(h.current().feeChangeRequest.status,'REJECTED');assert.equal('deliveryFee' in h.writes[0].data,false);});
test('REQ2: stale approval of changed fee, destination, or request is rejected',async()=>{
 for(const field of ['deliveryFee','address','lat','lng','id','status']){const h=await pending();if(field==='id')h.current().feeChangeRequest.id='replacement';else if(field==='status')h.current().feeChangeRequest.status='APPROVED';else h.current()[field]=field==='address'?'Moved':99;await assert.rejects(()=>h.service.review(original,'request-1',true));assert.equal(h.writes.length,0);}
});
test('REQ2: store permission and current session are checked before writing',async()=>{
 for(const kind of ['driver','inactive','logout']){const h=await pending();if(kind==='driver')h.auth.currentUser={uid:'driver'};if(kind==='inactive')h.records.get('users/store').active=false;if(kind==='logout')h.onRead(ref=>{if(ref===refPath)h.auth.currentUser=null;});await assert.rejects(()=>h.service.review(original,'request-1',true));assert.equal(h.writes.length,0);}
});
test('REQ1: request refuses a changed session and malformed document paths',async()=>{const h=setup();h.onRead(ref=>{if(ref===refPath)h.auth.currentUser=null;});await assert.rejects(()=>h.service.request(original,12));assert.equal(h.writes.length,0);for(const id of ['', 'a/b'])await assert.rejects(()=>setup().service.request({...original,id},12));});
test('REQ2: denied commit leaves original fee and pending request untouched',async()=>{const h=await pending();h.fail(Error('permission-denied'));await assert.rejects(()=>h.service.review(original,'request-1',true),/permission-denied/);assert.equal(h.current().deliveryFee,10);assert.equal(h.current().feeChangeRequest.status,'PENDING');});
test('REQ1/2: a refused request can be replaced; absent map coordinates are stored as null',async()=>{const h=setup();delete h.current().lat;delete h.current().lng;await h.service.request(original,12);assert.equal(h.current().feeChangeRequest.lat,null);h.auth.currentUser={uid:'store'};await h.service.review(original,'request-1',false);h.auth.currentUser={uid:'driver'};await h.service.request(original,15);assert.equal(h.current().feeChangeRequest.status,'PENDING');assert.equal(h.current().feeChangeRequest.proposedFee,15);});

// Static contract checks supplement transaction tests. They do NOT execute Firebase Rules.
test('REQ1/2 rules contract: fee, proposal decision and ownership are protected from DRIVER writes',()=>{
 const rules=fs.readFileSync(path.join(__dirname,'../firestore.rules'),'utf8');
 const section=rules.slice(rules.indexOf('match /deliveries/{deliveryId}'),rules.indexOf('match /driverLocations/'));
 assert.match(section,/affectedKeys\(\)\.hasAny\(\['deliveryFee', 'feeZone'\]\)/);
 assert.match(section,/resource\.data\.get\('driverId', null\) in \[null, '', request\.auth\.uid\]/);
 assert.match(section,/proposal\.status == 'PENDING'/);
 assert.match(section,/proposal\.requestedAt == request\.time/);
 assert.match(section,/proposal\.proposedFee in \[10, 12, 15\]/);
 assert.match(section,/affectedKeys\(\)\.hasOnly\(\['feeChangeRequest'\]\)/);
 assert.match(section,/affectedKeys\(\)\.hasAny\(\['feeChangeRequest'\]\) \|\| validFeeProposal\(\)/);
});

test('REQ2 confirmed: approval after completion updates fee without rewriting payment or completion',async()=>{const h=await pending();Object.assign(h.current(),{status:'DELIVERED',paid:true,paidAt:'receipt',receivedBy:'driver',deliveredAt:'completion'});await h.service.review(original,'request-1',true);assert.equal(h.current().deliveryFee,12);assert.equal(h.current().status,'DELIVERED');assert.equal(h.current().paid,true);assert.equal(h.current().paidAt,'receipt');assert.equal(h.current().deliveredAt,'completion');assert.deepEqual(Object.keys(h.writes[0].data).sort(),['deliveryFee','feeChangeRequest']);});
