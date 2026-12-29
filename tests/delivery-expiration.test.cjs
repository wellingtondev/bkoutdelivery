const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const ts = require('typescript');
function load(file, dependencies = {}, globals = {}) {
  const source = fs.readFileSync(file, 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, experimentalDecorators: true } }).outputText;
  const exports = {};
  vm.runInNewContext(code, { exports, Date, Intl, AbortController, ...globals, require: name => {
    if (!(name in dependencies)) throw Error(`Unexpected dependency: ${name}`);
    return dependencies[name];
  } });
  return exports;
}
const calendar = load('src/app/core/shipment-calendar.ts');
function policy() { return load('src/app/core/delivery-expiration.ts', { './shipment-calendar': calendar }); }
const delivery = extra => ({ id:'d1', shipmentId:'s1', deliveryDate:'2026-11-03', status:'WAITING', ...extra });
const before = new Date('2026-11-04T00:59:59.999Z');
const after = new Date('2026-11-04T01:00:00.000Z');

test('TEST-04 exact 22h Brasilia expires paid waiting and in-route, preserving completed and future', () => {
  const { isDeliveryExpired } = policy();
  assert.equal(isDeliveryExpired(delivery(), [], before), false);
  assert.equal(isDeliveryExpired(delivery(), [], after), true);
  assert.equal(isDeliveryExpired(delivery({ paid:true }), [], after), true);
  assert.equal(isDeliveryExpired(delivery({ status:'OUT_FOR_DELIVERY' }), [], after), true);
  assert.equal(isDeliveryExpired(delivery({ status:'DELIVERED' }), [], after), false);
  assert.equal(isDeliveryExpired(delivery({ deliveryDate:'2026-11-04' }), [], after), false);
  assert.equal(isDeliveryExpired(delivery({ status:'UNKNOWN' }), [], after), false);
});
test('TEST-04 old jobs stay expired before 22h next day and dates use existing legacy priority', () => {
  const { isDeliveryExpired } = policy();
  const nextDay = new Date('2026-11-04T03:00:00Z');
  assert.equal(isDeliveryExpired(delivery(), [], nextDay), true);
  const legacy = delivery({ deliveryDate:undefined, createdAt:'2026-11-04T02:00:00Z' });
  assert.equal(isDeliveryExpired(legacy, [{id:'s1',date:'2026-11-04'}], nextDay), true);
  assert.equal(isDeliveryExpired(delivery({ deliveryDate:undefined }), [{id:'s1',date:'2026-11-03'}], nextDay), true);
  assert.equal(isDeliveryExpired(delivery({ deliveryDate:undefined }), [], nextDay), false);
});

function component(now = before) {
  let instant = now.getTime();
  class ClockDate extends Date { constructor(...args) { super(...(args.length ? args : [instant])); } static now() { return instant; } }
  const signal = value => Object.assign(() => value, {set:next=>value=next, update:fn=>value=fn(value)});
  const intervals = [], removed = [], listeners = new Map(), calls = [];
  const target = { addEventListener:(name,fn)=>listeners.set(name,fn), removeEventListener:(name,fn)=>{removed.push(name);if(listeners.get(name)===fn)listeners.delete(name);} };
  const { DriverComponent } = load('src/app/pages/driver/driver.component.ts', {
    '@angular/core':{Component:()=>target=>target, signal, computed:fn=>fn},
    '@angular/common':{}, '../../core/route-estimator':{}, '../../core/delivery.service':{}, '../../core/location.service':{}, '../../core/auth.service':{},
    '../../core/driver-actions':{}, '../../core/payment':{}, '../../models/models':{}, '../../components/driver-history/driver-history.component':{}, './driver-groups':load('src/app/pages/driver/driver-groups.ts',{'../../core/shipment-calendar':calendar}),
    '../../core/delivery-expiration':policy()
  }, { Date:ClockDate, window:target, document:target,
    setInterval:fn=>{intervals.push(fn);return intervals.length;}, clearInterval:id=>calls.push(['clear',id]) });
  const rows = signal([delivery(),delivery({id:'other',driverId:'other'}),delivery({id:'done',status:'DELIVERED'}),delivery({id:'future',deliveryDate:'2026-11-04'}),delivery({id:'unknown-date',deliveryDate:undefined})]);
  const svc = {deliveries:rows,shipments:signal([]),loading:signal(false)};
  const location = {activeDeliveryId:signal('d1'),stop:async()=>{calls.push(['stop']);location.activeDeliveryId.set(null);}};
  return {c:new DriverComponent(svc,location,{user:{uid:'me'}},{}), calls, intervals, listeners, removed, rows, svc, setTime:date=>instant=date.getTime()};
}
test('TEST-05 jobs expire without a new snapshot at 22h and GPS is stopped', async () => {
  const state = component();
  state.c.ngOnInit();
  assert.deepEqual(Array.from(state.c.jobs(),d=>d.id),['d1','future','unknown-date']);
  state.setTime(after);state.intervals[0]();
  assert.deepEqual(Array.from(state.c.jobs(),d=>d.id),['future','unknown-date']);
  assert.equal(state.calls.filter(call=>call[0]==='stop').length,1);
  state.c.ngOnDestroy();
});
test('TEST-06 resuming the tab refreshes expiry and destroy releases timer/listeners', () => {
  const state=component();state.c.ngOnInit();
  state.setTime(after);state.listeners.get('visibilitychange')();
  assert.equal(state.c.jobs().some(d=>d.id==='d1'),false);
  assert.equal(state.listeners.has('focus'),true);
  state.c.ngOnDestroy();
  assert.equal(state.calls.some(call=>call[0]==='clear'),true);
  assert.equal(state.listeners.size,0);
});
test('TEST-05 GPS stops after server removes active delivery, but not during loading', () => {
  const state=component();state.c.ngOnInit();
  state.rows.set([]);state.svc.loading.set(true);state.setTime(after);state.intervals[0]();
  assert.equal(state.calls.some(call=>call[0]==='stop'),false);
  state.svc.loading.set(false);state.intervals[0]();
  assert.equal(state.calls.filter(call=>call[0]==='stop').length,1);
  state.c.ngOnDestroy();
});

test('Only the current daily slot can be planned, even with a previous delivery in transit',()=>{
 const slots=[{id:'s1',time:'12:30'},{id:'s2',time:'15:30'},{id:'s3',time:'18:00'}];
 const at=t=>calendar.routeWindow(slots,new Date('2026-11-03T'+t+'-03:00'));
 const first=delivery({status:'OUT_FOR_DELIVERY'}), second=delivery({shipmentId:'s2'});
 assert.equal(at('12:29').includes(first),false);
 assert.equal(at('12:30').includes(first),true);
 assert.equal(at('15:29').upcoming(second),true);
 assert.equal(at('15:29').includes(second),false);
 assert.equal(at('15:30').includes(first),false);
 assert.equal(at('15:30').upcoming(first),false);
 assert.equal(at('15:30').includes(second),true);
 assert.equal(at('15:30').includes({...second,deliveryDate:'2026-11-04'}),false);
 assert.equal(at('18:00').includes(second),false);
 assert.equal(at('22:00').time,undefined);
});

test('Driver finishes one route and starts a later slot early without mixing stops',async()=>{
 const h=component(new Date('2026-11-03T13:00:00-03:00'));
 h.svc.shipments.set([{id:'s1',time:'12:30'},{id:'s2',time:'15:30'}]);
 const second=delivery({id:'d2',shipmentId:'s2',address:'Rua Dois'});
 h.rows.set([delivery(),second,delivery({...second,id:'tomorrow',deliveryDate:'2026-11-04'})]);
 h.c.ngOnInit();
 assert.equal(h.c.availableGroups().length,2);
 h.c.startRoute('2026-11-03/12:30');
 h.c.startRoute('2026-11-03/15:30');
 assert.equal(h.c.orderedJobs()[0].id,'d1');
 h.rows.set([second]);
 await h.c.finishRoute();
 assert.equal(h.c.slot().time,undefined);
 h.c.startRoute('2026-11-03/15:30');
 assert.equal(h.c.orderedJobs().length,1);
 assert.equal(h.c.orderedJobs()[0].address,'Rua Dois');
 h.setTime(new Date('2026-11-03T17:00:00-03:00'));h.intervals[0]();
 assert.equal(h.c.slot().time,'15:30');
 h.c.ngOnDestroy();
});
