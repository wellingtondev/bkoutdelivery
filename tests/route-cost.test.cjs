const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const ts=require('typescript');
function moduleAt(file,deps={}){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText,{exports,Date,Intl,Number,DOMException,AbortController,require:name=>{if(name in deps)return deps[name];throw Error(name);}});return exports;}
function core(){return moduleAt('src/app/core/route-cost.ts',{'./shipment-calendar':moduleAt('src/app/core/shipment-calendar.ts')});}
function service(compute){const withAbort=(op,signal)=>new Promise((resolve,reject)=>{const abort=()=>reject(new DOMException('Cancelado','AbortError'));if(signal.aborted){op.catch(()=>{});abort();return;}signal.addEventListener('abort',abort,{once:true});op.then(v=>{signal.removeEventListener('abort',abort);if(!signal.aborted)resolve(v);},reject);});return moduleAt('src/app/core/route-cost.service.ts',{'@angular/core':{Injectable:()=>c=>c},'./route-cost':core(),'./route-estimator':{ROUTE_ORIGIN:{lat:-19.7424531,lng:-47.9483885}},'./google-maps':{withAbort,loadGoogleMaps:async()=>({importLibrary:async()=>({Route:{computeRoutes:compute}})})}}).RouteCostService;}
const stop=(id,routeOrder,extra={})=>({id,shipmentId:'s',driverId:'driver',deliveryDate:'2026-11-26',status:'WAITING',routeOrder,deliveryFee:10,lat:-19.7,lng:-47.9,...extra});
test('REQ4 groups only assigned open routes in selected day preserving saved order and gaps',()=>{
 const {openCostRoutes}=core();const groups=openCostRoutes([stop('b',5),stop('a',2),stop('done',1,{status:'DELIVERED'}),stop('other',1,{deliveryDate:'2026-11-25'}),stop('free',1,{driverId:undefined})],[],'2026-11-26');
 assert.equal(groups.length,1);assert.deepEqual(Array.from(groups[0].deliveries,d=>d.id),['a','b']);assert.equal(groups[0].orderValid,true);
 assert.equal(openCostRoutes([stop('a',undefined)],[],'2026-11-26')[0].orderValid,false);
 assert.equal(openCostRoutes([stop('a',1),stop('b',1)],[],'2026-11-26')[0].orderValid,false);
});
test('REQ4 fuel cost uses35km/l and6.10 per liter without rounding until display',()=>{
 const result=core().fuelEstimate(70000,35,6.10);assert.equal(result.kilometers,70);assert.equal(result.liters,2);assert.equal(result.cost,12.2);assert.equal(result.costPerKm,6.1/35);
 for(const args of [[1000,0,6.1],[1000,35,-1],[NaN,35,6.1],[-1,35,6.1],[1000,Infinity,6.1]])assert.throws(()=>core().fuelEstimate(...args));
});
test('REQ4 Google distance follows supplied stop order from pickup with optional return',async()=>{
 const calls=[];const Service=service(async r=>{calls.push(r);return{routes:[{distanceMeters:(r.intermediates.length+1)*3500}]};});
 const deliveries=[stop('b',2,{lat:-19.71}),stop('a',1,{lat:-19.72})];
 const result=await new Service().calculate(deliveries,true,new AbortController().signal);
 assert.equal(result,10500);assert.equal(calls[0].origin.lat,-19.7424531);assert.equal(calls[0].intermediates[0].location.lat,-19.71);assert.equal(calls[0].intermediates[1].location.lat,-19.72);assert.equal(calls[0].destination.lat,-19.7424531);assert.equal(calls[0].optimizeWaypointOrder,false);assert.equal(calls[0].fields[0],'distanceMeters');
});
test('REQ4 batching preserves origin continuity and maximum25 intermediate points',async()=>{
 const calls=[];const Service=service(async r=>{calls.push(r);return{routes:[{distanceMeters:(r.intermediates.length+1)*1000}]};});
 const deliveries=Array.from({length:27},(_,i)=>stop(String(i),i+1,{lat:-19.7-i/1000}));
 assert.equal(await new Service().calculate(deliveries,false,new AbortController().signal),27000);assert.equal(calls.length,2);assert.equal(calls[0].intermediates.length,25);assert.equal(calls[1].origin.lat,deliveries[25].lat);assert.equal(calls[1].destination.lat,deliveries[26].lat);
});
test('REQ4 incomplete distances or missing coordinates never invent a cost',async()=>{
 let calls=0;const Service=service(async()=>{calls++;return {routes:[{legs:[]}]};});
 await assert.rejects(new Service().calculate([stop('a',1,{lat:undefined})],false,new AbortController().signal));assert.equal(calls,0);
 await assert.rejects(new Service().calculate([stop('a',1)],false,new AbortController().signal),/incompleta/);
 const Bad=service(async()=>({routes:[{distanceMeters:NaN}]}));await assert.rejects(new Bad().calculate([stop('a',1)],false,new AbortController().signal),/inválida/);
});
test('REQ4 abort prevents late route results from being applied',async()=>{
 let finish;const Service=service(()=>new Promise(resolve=>finish=resolve));const c=new AbortController();const result=new Service().calculate([stop('a',1)],false,c.signal);for(let i=0;i<10&&!finish;i++)await Promise.resolve();c.abort();await assert.rejects(result,{name:'AbortError'});finish?.({routes:[{distanceMeters:1}]});
});

function component(){
 const signal=initial=>{let value=initial;const read=()=>value;read.set=next=>value=next;read.update=fn=>value=fn(value);return read;};
 return moduleAt('src/app/components/route-cost-summary/route-cost-summary.component.ts',{'@angular/core':{Component:()=>c=>c,Input:()=>()=>{},signal},'@angular/common':{CommonModule:{}},'@angular/forms':{FormsModule:{}},'../../core/route-cost':core(),'../weekly-route-cost/weekly-route-cost.component':{},'../../core/route-cost.service':{},'../../core/route-estimator':{ROUTE_ORIGIN_ADDRESS:'Retirada'}}).RouteCostSummaryComponent;
}
test('REQ4 changing day suppresses late result even if provider ignores cancellation',async()=>{
 let finish,signal;const Component=component();const ui=new Component({calculate:(_d,_return,s)=>{signal=s;return new Promise(resolve=>finish=resolve);}});ui.day='2026-11-26';ui.deliveries=[stop('a',1)];ui.ngOnChanges();
 const pending=ui.calculate(ui.routes[0]);assert.equal(ui.pending().driver,true);ui.day='2026-11-27';ui.ngOnChanges();assert.equal(signal.aborted,true);finish(1000);await pending;assert.equal(ui.results().driver,undefined);assert.equal(ui.pending().driver,undefined);ui.ngOnDestroy();
});
test('REQ4 no request until explicit calculate and parameter change clears previous metrics',async()=>{
 let calls=0;const Component=component();const ui=new Component({calculate:async()=>{calls++;return 35000;}});ui.day='2026-11-26';ui.deliveries=[stop('a',1)];ui.ngOnChanges();assert.equal(calls,0);await ui.calculate(ui.routes[0]);assert.equal(calls,1);assert.equal(ui.estimate('driver').cost,6.1);ui.consumption=40;ui.invalidate();assert.equal(ui.estimate('driver'),null);
 ui.deliveries=[stop('a',undefined)];ui.ngOnChanges();await ui.calculate(ui.routes[0]);assert.equal(calls,1);ui.ngOnDestroy();
});
