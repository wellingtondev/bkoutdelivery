const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),ts=require('typescript');
function load(file,deps){const exports={};vm.runInNewContext(ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,experimentalDecorators:true}}).outputText,{exports,crypto:require("node:crypto").webcrypto,Date,Intl,encodeURIComponent,require:id=>{if(id in deps)return deps[id];throw Error(id);}});return exports;}
const calendar=load('src/app/core/shipment-calendar.ts',{}),domain=load('src/app/core/crm.ts',{'./shipment-calendar':calendar});
function setup(){const records=new Map([['users/store',{role:'STORE',active:true}],['crmCustomers/c',{name:'Ana',createdAt:'2026-01-01T00:00:00Z'}]]),auth={currentUser:{uid:'store'}},writes=[],listeners=[];let changed,id=0;const snap=ref=>({exists:()=>records.has(ref.path),data:()=>records.get(ref.path)});const signal=v=>Object.assign(()=>v,{set:n=>v=n});const fsMock={collection:(_,...parts)=>({path:parts.join('/')}),doc:(base,...parts)=>({path:parts.length?parts.join('/'):base.path+'/id'+(++id)}),getDoc:async ref=>snap(ref),onSnapshot:(ref,ok,error)=>{const l={ref,ok,error,stopped:false};listeners.push(l);return()=>l.stopped=true;},runTransaction:async(_,fn)=>{const pending=[];const result=await fn({get:async ref=>snap(ref),set:(ref,data)=>pending.push([ref.path,data]),delete:ref=>pending.push([ref.path,null])});for(const [path,data]of pending){if(data===null)records.delete(path);else records.set(path,data);writes.push([path,data]);}return result;}};const Service=load('src/app/core/crm.service.ts',{'@angular/core':{Injectable:()=>v=>v,computed:fn=>fn,signal},'firebase/auth':{onAuthStateChanged:(_,callback)=>{changed=callback;return()=>changed=null;}},'firebase/firestore':fsMock,'./firebase':{auth,db:{}},'./crm':domain,'./payment':load('src/app/core/payment.ts',{}),'./shipment-calendar':calendar}).CrmService;return{service:new Service(),records,auth,writes,listeners,change:async user=>{auth.currentUser=user;await changed?.(user);}};}
const customer={name:'Ana',phone:'34999999999',address:'Rua 1',productType:'Tipo',favoriteFlavors:['Morango']};const sale={customerId:'c',date:'2026-01-01',items:[{name:'A',quantity:3,unitPrice:0.1}],deliveryFee:10,notes:''};
test('CRM REQ2 sale persists calculated total and rejects nonexistent customer',async()=>{const h=setup();await h.service.createSale(sale);assert.equal(h.writes[0][1].orderValue,.3);assert.equal(h.writes[0][1].deliveryFee,10);await assert.rejects(()=>h.service.createSale({...sale,customerId:'missing'}));assert.equal(h.writes.length,1);});
test('CRM REQ4 writes require active STORE even if caller bypasses route guard',async()=>{for(const profile of [{role:'DRIVER'},{role:'STORE',active:false}]){const h=setup();h.records.set('users/store',profile);await assert.rejects(()=>h.service.saveCustomer(customer));await assert.rejects(()=>h.service.createSale(sale));await assert.rejects(()=>h.service.addFlavor('A'));assert.equal(h.writes.length,0);}});
test('CRM REQ1 editing preserves original creation date and flavor ids are canonical',async()=>{const h=setup();await h.service.saveCustomer(customer,'c');assert.equal(h.records.get('crmCustomers/c').createdAt,'2026-01-01T00:00:00Z');await h.service.addFlavor('Café');await h.service.addFlavor(' cafe ');assert.equal(new Set(h.writes.filter(([path])=>path.startsWith('crmFlavors/')).map(([path])=>path)).size,1);});
test('CRM REQ4 sign out clears snapshots and stale callbacks cannot restore data',async()=>{const h=setup();h.service.start();await h.change({uid:'store'});const l=h.listeners.find(l=>l.ref.path==='crmCustomers');l.ok({docs:[{id:'c',data:()=>customer}]});assert.equal(h.service.customers().length,1);await h.change(null);assert.equal(h.service.customers().length,0);l.ok({docs:[{id:'c',data:()=>customer}]});assert.equal(h.service.customers().length,0);assert.ok(h.listeners.every(l=>l.stopped));h.service.stop();});

test('CRM product types persist canonically and deny inactive/driver writes',async()=>{const h=setup();await h.service.addProductType(' Café ');assert.equal(h.records.get('crmProductTypes/cafe').name,'Café');h.records.set('users/store',{role:'DRIVER'});await assert.rejects(()=>h.service.addProductType('Bebida'));assert.equal(h.writes.length,1);});

test('CRM shared bell and page retain subscription until last consumer leaves',async()=>{const h=setup();h.service.start();h.service.start();await h.change({uid:'store'});h.service.stop();assert.equal(h.listeners.some(l=>l.stopped),false);h.service.stop();assert.equal(h.listeners.every(l=>l.stopped),true);});

const selection={shipmentId:'slot-1230',deliveryDate:calendar.saoPauloDay(),paid:false,paymentMethod:'PIX'};
function linkedSetup(){const h=setup();h.records.set('crmCustomers/c',{...customer,lat:-19.7,lng:-47.9});h.records.set('shipments/slot-1230',{time:'12:30'});return h;}
test('CRM linked sale atomically copies customer, items, fee and payment; retry is idempotent',async()=>{const h=linkedSetup(),id='request-1234567890';const result=await h.service.createSaleWithDelivery(sale,selection,id);assert.equal(result.shipmentId,selection.shipmentId);assert.equal(h.writes.length,3);const d=h.records.get('shipments/slot-1230/deliveries/crm-'+id);assert.equal(d.customerName,'Ana');assert.equal(d.address,customer.address);assert.equal(d.lat,-19.7);assert.equal(d.orderValue,.3);assert.equal(d.deliveryFee,10);assert.equal(d.paymentMethod,'PIX');assert.match(d.product,/3 × A/);assert.equal(d.status,'WAITING');assert.ok(h.records.has('tracking/'+d.trackingCode));await h.service.createSaleWithDelivery(sale,selection,id);assert.equal(h.writes.length,3);});
test('CRM linked sale rejects missing shipment without partial writes',async()=>{const h=linkedSetup();h.records.delete('shipments/slot-1230');await assert.rejects(()=>h.service.createSaleWithDelivery(sale,selection,'request-1234567890'));assert.equal(h.writes.length,0);});
test('CRM manual customer can create delivery without coordinates and paid metadata',async()=>{const h=linkedSetup();h.records.set('crmCustomers/c',customer);await h.service.createSaleWithDelivery(sale,{...selection,paid:true},'request-1234567890');const d=h.writes.find(([p])=>p.includes('/deliveries/'))[1];assert.equal(d.manualEntry,true);assert.equal(d.lat,undefined);assert.equal(d.paid,true);assert.equal(d.paymentMethod,undefined);});

test('CRM editing sale synchronizes delivery and tracking while preserving completion and payment',async()=>{const h=linkedSetup(),id='request-1234567890';await h.service.createSaleWithDelivery(sale,selection,id);const path='shipments/slot-1230/deliveries/crm-'+id,d=h.records.get(path);d.status='DELIVERED';d.paid=true;await h.service.changeSale(id,{...sale,items:[{name:'B',quantity:2,unitPrice:20}],deliveryFee:12,notes:'Corrigido'});const updated=h.records.get(path);assert.equal(updated.orderValue,40);assert.equal(updated.deliveryFee,12);assert.equal(updated.status,'DELIVERED');assert.equal(updated.paid,true);assert.equal(h.records.get('tracking/'+d.trackingCode).orderValue,40);assert.equal(h.records.get('crmSales/'+id).orderValue,40);});
test('CRM deleting linked sale removes all three documents',async()=>{const h=linkedSetup(),id='request-1234567890';await h.service.createSaleWithDelivery(sale,selection,id);await h.service.changeSale(id,null);assert.equal([...h.records.keys()].filter(p=>p.startsWith('crmSales/')||p.includes('/deliveries/')||p.startsWith('tracking/')).length,0);});
test('CRM legacy sale can be edited/deleted and drivers cannot change sales',async()=>{const h=linkedSetup();h.records.set('crmSales/old',{...sale,orderValue:.3,createdAt:'original'});await h.service.changeSale('old',{...sale,notes:'Editada'});assert.equal(h.records.get('crmSales/old').createdAt,'original');h.records.set('users/store',{role:'DRIVER'});await assert.rejects(()=>h.service.changeSale('old',null));assert.ok(h.records.has('crmSales/old'));});

test('Stock category hierarchy rejects missing parents and third level',async()=>{const h=setup();await h.service.addStockCategory('Bebidas');const root=h.writes[0][0].split('/')[1];await h.service.addStockCategory('Sucos',root);const child=h.writes[1][0].split('/')[1];await assert.rejects(()=>h.service.addStockCategory('Outro',child));await assert.rejects(()=>h.service.addStockCategory('Outro','missing'));assert.equal(h.writes.length,2);});
test('Stock product additions accumulate and absolute correction accepts zero',async()=>{const h=setup();h.records.set('stockCategories/c',{name:'Categoria',parentId:''});await h.service.addStockProduct('Produto','c',5);const path=h.writes[0][0],id=path.split('/')[1];await h.service.changeStock(id,3,'add');await h.service.changeStock(id,2,'add');assert.equal(h.records.get(path).quantity,10);await h.service.changeStock(id,0,'set');assert.equal(h.records.get(path).quantity,0);await assert.rejects(()=>h.service.changeStock(id,-1,'set'));await assert.rejects(()=>h.service.changeStock(id,1.5,'add'));});
test('Stock denies driver writes and missing categories',async()=>{const h=setup();await assert.rejects(()=>h.service.addStockProduct('Produto','missing',1));h.records.set('users/store',{role:'DRIVER'});await assert.rejects(()=>h.service.addStockCategory('Categoria'));await assert.rejects(()=>h.service.changeStock('p',1,'add'));assert.equal(h.writes.length,0);});

test('CRM standalone sale retry does not duplicate or create delivery',async()=>{const h=setup();await h.service.createSale(sale,'standalone-12345678');await h.service.createSale(sale,'standalone-12345678');assert.equal(h.writes.length,1);assert.ok(h.writes[0][0].startsWith('crmSales/'));});

test('CRM delivery copies customer instructions and preserves them when sale is edited',async()=>{const h=linkedSetup();h.records.set('crmCustomers/c',{...customer,deliveryNotes:'Apartamento 302, bloco B'});const id='request-notes-123456';await h.service.createSaleWithDelivery({...sale,notes:'Ligar ao chegar'},selection,id);const path='shipments/slot-1230/deliveries/crm-'+id;assert.equal(h.records.get(path).notes,'Apartamento 302, bloco B\nLigar ao chegar');await h.service.changeSale(id,{...sale,notes:'Novo pedido'});assert.equal(h.records.get(path).notes,'Apartamento 302, bloco B\nNovo pedido');});

test('Stock variation persists during balance changes and deletion requires store',async()=>{const h=setup();h.records.set('stockCategories/c',{name:'Tipo',parentId:''});await h.service.addStockProduct('Produto','c',3,'Sabor: Uva');const path=h.writes[0][0],id=path.split('/')[1];await h.service.changeStock(id,2,'add');assert.equal(h.records.get(path).variation,'Sabor: Uva');h.records.set('users/store',{role:'DRIVER'});await assert.rejects(()=>h.service.deleteStockProduct(id));assert.ok(h.records.has(path));h.records.set('users/store',{role:'STORE',active:true});await h.service.deleteStockProduct(id);assert.equal(h.records.has(path),false);});

test('Stock variants save together with independent balances and reject duplicate options',async()=>{const h=setup();h.records.set('stockCategories/c',{name:'Suco',parentId:''});await h.service.addStockVariants('Suco','c','Sabor',[{name:'Laranja',quantity:4},{name:'Uva',quantity:3}]);assert.equal(h.writes.length,2);assert.equal(h.writes[0][1].variation,'Sabor: Laranja');assert.equal(h.writes[1][1].quantity,3);await assert.rejects(()=>h.service.addStockVariants('Suco','c','Sabor',[{name:'Uva',quantity:1},{name:' uva ',quantity:2}]));assert.equal(h.writes.length,2);});

test('CRM reads are account specific, persist across sessions and expire after another purchase',async()=>{
 const h=setup(),c=h.service;c.start();await h.change({uid:'store'});
 const populate=()=>{c.alertDay.set('2026-12-15');c.customers.set([{...customer,id:'c'}]);c.sales.set([{...sale,date:'2026-12-01'}]);};
 populate();assert.equal(c.unread().length,1);await c.markRead(c.unread()[0]);
 assert.equal(c.unread().length,0);assert.equal(c.allAlerts().length,1);
 const saved=h.records.get('users/store/crmAlertReads/c');assert.equal(saved.lastPurchase,'2026-12-01');
 await h.change(null);h.records.set('users/other',{role:'STORE'});await h.change({uid:'other'});populate();assert.equal(c.unread().length,1);
 await h.change({uid:'store'});populate();h.listeners.filter(l=>l.ref.path==='users/store/crmAlertReads').at(-1).ok({docs:[{id:'c',data:()=>saved}]});
 assert.equal(c.unread().length,0);c.sales.set([{...sale,date:'2026-12-09'}]);assert.equal(c.unread().length,0);c.alertDay.set('2026-12-16');assert.equal(c.unread().length,1);c.stop();
});

test('Stock linked items aggregate, retry once, change variation and refund on deletion',async()=>{
 const h=setup(),a='stockProducts/a',b='stockProducts/b',id='stock-sale-123456789';
 h.records.set(a,{name:'A',quantity:5,variation:'Uva'});
 h.records.set(b,{name:'A',quantity:4,variation:'Laranja'});
 const row={...sale.items[0],stockProductId:'a',quantity:2};
 const input={...sale,items:[row,row,sale.items[0]]};
 await h.service.createSale(input,id);
 await h.service.createSale(input,id);
 assert.equal(h.records.get(a).quantity,1);
 await h.service.changeSale(id,{...sale,items:[row,{...row,stockProductId:'b'}]});
 assert.equal(h.records.get(a).quantity,3);
 assert.equal(h.records.get(b).quantity,2);
 await h.service.changeSale(id,null);
 assert.equal(h.records.get(a).quantity,5);
 assert.equal(h.records.get(b).quantity,4);
});
test('Stock checks before delivery and refunds linked sale',async()=>{
 const h=linkedSetup(),path='stockProducts/a',id='stock-linked-123456';
 h.records.set(path,{name:'A',quantity:3});
 const row={...sale.items[0],stockProductId:'a'};
 await assert.rejects(()=>h.service.createSaleWithDelivery({...sale,items:[row,row]},selection,id),/insuficiente/);
 assert.equal(h.writes.length,0);
 await h.service.createSaleWithDelivery({...sale,items:[row]},selection,id);
 assert.equal(h.records.get(path).quantity,0);
 await assert.rejects(()=>h.service.changeSale(id,{...sale,items:[row,row]}),/insuficiente/);
 await h.service.changeSale(id,null);
 assert.equal(h.records.get(path).quantity,3);
});

test('CRM alerts include all registered flavors and handle older profiles',()=>{
 const c=setup().service;
 c.alertDay.set('2026-01-10');
 c.sales.set([sale]);
 for(const [favoriteFlavors,label] of [[['Uva','Morango'],'Uva, Morango'],[[],''],[undefined,'']]){
  c.customers.set([{...customer,id:'c',favoriteFlavors}]);
  assert.equal(c.unread()[0].flavorLabel,label);
 }
});

test('Deleted customer leaves active list, retains sales and blocks new orders',async()=>{
 const h=linkedSetup(),c=h.service;
 c.start();await h.change({uid:'store'});
 await c.createSale(sale,'original-sale-123456');
 await c.deleteCustomer('c');
 const data=h.records.get('crmCustomers/c');
 assert.equal(data.deleted,true);
 h.listeners.find(l=>l.ref.path==='crmCustomers').ok({docs:[{id:'c',data:()=>data},{id:'other',data:()=>customer}]});
 assert.deepEqual([...c.customers().map(x=>x.id)],['other']);
 assert.equal(c.deletedNames().get('c'),data.name);
 assert.ok(h.records.has('crmSales/original-sale-123456'));
 await assert.rejects(()=>c.createSale(sale));
 await assert.rejects(()=>c.createSaleWithDelivery(sale,selection,'deleted-customer-12345'));
 c.stop();
});
test('Driver cannot delete CRM customers',async()=>{
 const h=setup();h.records.set('users/store',{role:'DRIVER'});
 await assert.rejects(()=>h.service.deleteCustomer('c'));
 assert.equal(h.writes.length,0);
});

test('Temporary destination replaces coordinates and notes only on this delivery',async()=>{
 for(const coords of [{lat:-19.7,lng:-47.9},{}]){
  const h=linkedSetup(),profile={...customer,lat:-19,lng:-47,deliveryNotes:'Old'};
  h.records.set('crmCustomers/c',profile);
  const id='temporary-address-123';
  await h.service.createSaleWithDelivery({...sale,deliveryFee:15},{...selection,destination:{address:'Rua Nova 123',deliveryNotes:'Bloco B',...coords}},id);
  const d=h.records.get('shipments/slot-1230/deliveries/crm-'+id);
  assert.equal(d.address,'Rua Nova 123');
  assert.equal(d.customerDeliveryNotes,'Bloco B');
  assert.equal(d.deliveryFee,15);
  assert.equal(d.lat,coords.lat);
  assert.equal(h.records.get('tracking/'+d.trackingCode).destination?.lng,coords.lng);
  assert.deepEqual(h.records.get('crmCustomers/c'),profile);
 }
});
