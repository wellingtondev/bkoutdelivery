import { CrmComponent } from '../../src/app/pages/crm/crm.component';
import { CrmService } from '../../src/app/core/crm.service';
import { inactivityAlerts, saleOrderValue, CrmCustomer, CrmSale } from '../../src/app/core/crm';
import { RouteCostService } from '../../src/app/core/route-cost.service';
import { FeeChangeService } from '../../src/app/core/fee-change.service';
import { Component, LOCALE_ID, signal } from '@angular/core';
import { registerLocaleData } from '@angular/common';
import localePt from '@angular/common/locales/pt';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterLink, RouterOutlet } from '@angular/router';
import { of } from 'rxjs';
import { DeliveryZonesService } from '../../src/app/core/delivery-zones.service';
import { DeliveryZones, validateDeliveryZones, deliveryFeeForPoint } from '../../src/app/core/delivery-zones';
import { DeliveryService } from '../../src/app/core/delivery.service';
import { AuthService } from '../../src/app/core/auth.service';
import { StoreComponent } from '../../src/app/pages/store/store.component';
import { TrackingComponent } from '../../src/app/pages/tracking/tracking.component';
import { DriverComponent } from '../../src/app/pages/driver/driver.component';
import { LocationService } from '../../src/app/core/location.service';
import { Delivery, NewDelivery, PublicTracking, Shipment } from '../../src/app/models/models';

registerLocaleData(localePt, 'pt-BR');
const now = new Date();
const today = [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-');
const destination = { lat: -19.74999, lng: -47.93670 };
const base: Delivery = {
  id: 'fixture-1', trackingToken: 'demo', shipmentId: 'fixture-shipment',
  customerName: 'Cliente de demonstração', phone: '(11) 00000-0000',
  address: 'Praça Rui Barbosa, Uberaba — MG (destino público de teste)',
  product: 'Pedido de demonstração', orderValue: 120, deliveryFee: 8,
  paid: true, status: 'WAITING', deliveryDate:today, ...destination,
};
const deliveries = signal<Delivery[]>([
  { ...base, id: 'fixture-1', customerName: 'Ana · demonstração', driverId:'fixture-driver', deliveryDate:'2026-09-26',shipmentId:'old-same-time', status: 'DELIVERED', deliveredAt: new Date(now.getFullYear(), now.getMonth(), Math.max(1, now.getDate() - 1), 14).toISOString() },
  { ...base, id: 'fixture-2', customerName: 'Bruno · demonstração', driverId:'fixture-driver', orderValue: 85.5, deliveryFee: 12, status: 'DELIVERED', deliveredAt: now.toISOString() },
  { ...base, id: 'fixture-3', shipmentId:'fixture-afternoon', customerName: 'Diego · demonstração', driverId:'fixture-driver', routeOrder:1, paid: false, paymentMethod:'PIX' },
]);
const shipments = signal<Shipment[]>([{ id: 'fixture-shipment', date: today, time: '18:00', status: 'WAITING' },{id:'old-same-time',date:'2026-09-26',time:'18:00',status:'WAITING'},{id:'fixture-afternoon',date:today,time:'15:30',status:'WAITING'},{id:'fixture-earlier',date:today,time:'12:30',status:'WAITING'}]);
const previewZones = {
  config: signal<DeliveryZones|null>({schemaVersion:1,green:[{lat:-19.76,lng:-47.96},{lat:-19.73,lng:-47.96},{lat:-19.73,lng:-47.93},{lat:-19.76,lng:-47.93}],yellow:[{lat:-19.78,lng:-47.98},{lat:-19.71,lng:-47.98},{lat:-19.71,lng:-47.91},{lat:-19.78,lng:-47.91}]}), loading: signal(false), error: signal(''),
  async save(zones:DeliveryZones){const error=validateDeliveryZones(zones);if(error)throw new Error(error);this.config.set(structuredClone(zones));}
};
const service = {
  shipments, deliveries, error: signal(''), loading: signal(false), driverNames:signal<Record<string,string>>({'fixture-driver':'Motoboy de demonstração'}),
  async updateDelivery(shipmentId:string,id:string,input:NewDelivery):Promise<void> {
    deliveries.update(items=>items.map(item=>item.shipmentId===shipmentId&&item.id===id?{...item,...input}:item));
  },
  async createShipment(shipment: Pick<Shipment, 'date' | 'time'>): Promise<string> {
    const id = `fixture-${crypto.randomUUID()}`;
    shipments.update(items => [...items, { ...shipment, id, status: 'WAITING' }]);
    return id;
  },
  async manageDelivery(shipmentId:string,id:string,action:'paid'|'delete'){ deliveries.update(items=>action==='delete'?items.filter(d=>d.id!==id):items.map(d=>d.id===id?{...d,paid:true}:d)); },
  async add(delivery: NewDelivery): Promise<string> {
    const id = `fixture-${crypto.randomUUID()}`;
    const zones=previewZones.config();const quote=zones?deliveryFeeForPoint({lat:delivery.lat!,lng:delivery.lng!},zones):null;
    deliveries.update(items => [...items, { ...delivery, ...(quote?{deliveryFee:quote.fee,feeZone:quote.zone}:{}), id, trackingToken: 'demo', status: 'WAITING' }]);
    return id;
  },
  byToken(_token: string) {
    const tracking: PublicTracking = {
      trackingCode: 'demo', shipmentId: base.shipmentId, deliveryId: 'fixture-3',
      customerName: 'Diego', product: base.product, orderValue: base.orderValue, paid: true,
      estimatedArrival:new Date(Date.now()+3600000).toISOString(), routePosition:2, status: 'OUT_FOR_DELIVERY', destination, trackingActive: true,
      driverLocation: { lat: -23.5478, lng: -46.6371, accuracy: 12, updatedAt: new Date() },
    };
    return of(tracking);
  },
};

const driverDeliveries = signal<Delivery[]>([
  ...Array.from({length:10}, (_, index) => ({ ...base, id: 'driver-fixture-' + index, customerName: 'Cliente fictício ' + (index + 1), shipmentId: index < 6 ? 'fixture-shipment' : 'fixture-evening', driverId: 'fixture-driver', status: 'DELIVERED' as const, deliveredAt: now.toISOString() })),
  { ...base, id: 'other-driver', driverId: 'another-driver', status: 'DELIVERED', deliveredAt: now.toISOString() },
  { ...base, id: 'legacy-unassigned', status: 'DELIVERED', deliveredAt: now.toISOString() },
  { ...base, id: 'driver-open', customerName: 'Entrega em aberto · teste',driverId:'fixture-driver',routeOrder:1,paid:false,paymentMethod:'CREDIT',installments:3,notes:'Tocar o interfone. Cliente de teste.',phone:'34999991234' },
  { ...base, id: 'driver-open-two', customerName: 'Segunda parada · teste',driverId:'fixture-driver',routeOrder:2,paid:false,paymentMethod:'PIX',shipmentId:'fixture-evening' }
]);
const driverService = {
  ...service, deliveries: driverDeliveries,
  shipments: signal<Shipment[]>([...shipments(), {id:'fixture-evening',date:today,time:'20:00',status:'WAITING'}]),
  async saveRoute(ids:string[],estimates:Record<string,string|null>={}) { driverDeliveries.update(items=>items.map(item=>ids.includes(item.id)?{...item,driverId:'fixture-driver',routeOrder:ids.indexOf(item.id)+1,...(item.id in estimates?{estimatedArrival:estimates[item.id]}:{})}:item)); },
  async confirm(id:string) { driverDeliveries.update(items => items.map(item => item.id === id ? {...item, driverId:'fixture-driver', status:'DELIVERED', deliveredAt:new Date().toISOString()} : item)); }
};
const feePreview = {
 async request(delivery:Delivery, proposedFee:number){
  for(const list of [deliveries,driverDeliveries])list.update(items=>items.map(d=>d.id===delivery.id?{...d,feeChangeRequest:{id:'request-'+d.id,status:'PENDING',currentFee:d.deliveryFee,proposedFee,requestedBy:'fixture-driver',requestedAt:new Date().toISOString(),address:d.address,lat:d.lat??null,lng:d.lng??null}}:d));
 },
 async review(delivery:Delivery,id:string,approve:boolean){
  for(const list of [deliveries,driverDeliveries])list.update(items=>items.map(d=>d.id===delivery.id&&d.feeChangeRequest?.id===id?{...d,deliveryFee:approve?d.feeChangeRequest.proposedFee:d.deliveryFee,feeChangeRequest:{...d.feeChangeRequest,status:approve?'APPROVED':'REJECTED'}}:d));
 }
};
const pendingDemo=deliveries().find(d=>d.id==='fixture-3')!;
void feePreview.request(pendingDemo,12);const previewLocation = {activeDeliveryId:signal<string|null>(null),starting:signal(false),error:signal(''),lastUpdate:signal<Date|null>(null),async start(delivery:Delivery){this.activeDeliveryId.set(delivery.id);},async stop(){this.activeDeliveryId.set(null);}};


const crmCustomers=signal<CrmCustomer[]>([
 {id:'crm-demo-1',name:'Ana · demonstração',phone:'34999990001',address:'Praça Rui Barbosa, Uberaba — MG (teste)',productType:'Café',favoriteFlavors:['Baunilha'],createdAt:now.toISOString(),...destination},
 {id:'crm-demo-2',name:'Bruno · demonstração',phone:'34999990002',address:'Uberaba — MG (teste)',productType:'Bebidas',favoriteFlavors:['Chocolate'],createdAt:now.toISOString()}
]);
const crmOldDate=new Date(Date.now()-20*86400000).toISOString().slice(0,10);
const crmSales=signal<CrmSale[]>([
 {id:'crm-sale-demo',customerId:'crm-demo-1',date:crmOldDate,items:[{name:'Café especial',quantity:2,unitPrice:25}],orderValue:50,deliveryFee:10,notes:'Venda fictícia',createdAt:now.toISOString()}
]);
const previewDay=signal(new Date().toLocaleDateString('sv-SE',{timeZone:'America/Sao_Paulo'}));
const previewReads=signal(new Map<string,string>());
const previewAlerts=()=>inactivityAlerts(crmCustomers(),crmSales(),previewDay());
const crmPreview={deletedNames:signal(new Map<string,string>()),alertDay:previewDay,readError:signal(''),allAlerts:previewAlerts,unread:()=>previewAlerts().filter(a=>previewReads().get(a.id)!==a.lastPurchase),markRead(a:{id:string;lastPurchase:string}){previewReads.update(old=>new Map(old).set(a.id,a.lastPurchase));},stockCategories:signal<any[]>([]),stockProducts:signal<any[]>([]),async addStockCategory(name:string,parentId=''){this.stockCategories.update(rows=>[...rows,{id:crypto.randomUUID(),name,parentId}]);},async addStockProduct(name:string,categoryId:string,quantity:number){this.stockProducts.update(rows=>[...rows,{id:crypto.randomUUID(),name,categoryId,quantity}]);},async changeStock(id:string,value:number,mode:string){this.stockProducts.update(rows=>rows.map(p=>p.id===id?{...p,quantity:mode==='add'?p.quantity+value:value}:p));},customers:crmCustomers,sales:crmSales,productTypes:signal(['Café','Bebidas']),flavors:signal(['Baunilha','Chocolate']),loading:signal(false),error:signal(''),start(){},stop(){},
 async saveCustomer(input:any,id?:string){crmCustomers.update(items=>id?items.map(c=>c.id===id?{...c,...input}:c):[...items,{...input,id:'demo-'+Date.now(),createdAt:new Date().toISOString()}]);},
 async addProductType(name:string){this.productTypes.update(items=>[...new Set([...items,name.trim()])]);},
 async addFlavor(name:string){this.flavors.update(items=>[...new Set([...items,name.trim()])]);},
 async createSaleWithDelivery(input:any,selection:any,id:string){const c=crmCustomers().find(c=>c.id===input.customerId)!;const orderValue=saleOrderValue(input.items);crmSales.update(items=>[...items,{...input,id,createdAt:new Date().toISOString(),orderValue}]);deliveries.update(items=>[...items,{...base,...selection,id:"crm-"+id,customerName:c.name,phone:c.phone,address:c.address,lat:c.lat,lng:c.lng,manualEntry:true,product:input.items.map((i:any)=>`${i.quantity} × ${i.name}`).join("\n"),orderValue,deliveryFee:input.deliveryFee,notes:input.notes,status:"WAITING"}]);return {...selection,deliveryId:"crm-"+id};},
 async createSale(input:any){crmSales.update(items=>[...items,{...input,id:'sale-'+Date.now(),createdAt:new Date().toISOString(),orderValue:saleOrderValue(input.items)}]);}
};

@Component({
  selector: 'app-root', standalone: true, imports: [RouterOutlet, RouterLink],
  template: `<aside class="test-banner">Prévia de teste · dados, zonas e distâncias fictícios · sem gravações no Firebase <nav><a routerLink="/loja">Loja</a><a routerLink="/entregador">Entregador</a><a routerLink="/track/demo">Acompanhamento</a></nav></aside><router-outlet />`,
  styles: [`.test-banner{position:relative;z-index:10000;padding:10px 16px;background:#463b12;color:#fff1ab;font:13px/1.5 system-ui;text-align:center;border-bottom:1px solid #8c7528}.test-banner nav{display:inline-flex;gap:14px;margin-left:18px}.test-banner a{color:#fff;text-decoration:underline}`],
})
class VisualPreviewComponent {}

bootstrapApplication(VisualPreviewComponent, {
  providers: [
    { provide: CrmService, useValue: crmPreview },
    { provide: RouteCostService, useValue: { calculate: async (_deliveries:Delivery[], includeReturn:boolean) => includeReturn ? 14000 : 7000 } },
    { provide: FeeChangeService, useValue: feePreview },
    { provide: LOCALE_ID, useValue: 'pt-BR' },
    { provide: DeliveryService, useValue: service },
    { provide: DeliveryZonesService, useValue: previewZones },
    { provide: AuthService, useValue: { user:{uid:'fixture-driver'},ready:async()=>undefined, logout: async () => undefined } },
    { provide: LocationService, useValue: previewLocation },
    provideRouter([
      { path: 'loja/crm', component: CrmComponent },
      { path: 'loja', component: StoreComponent },
      { path: 'entregador', component: DriverComponent, providers:[{provide:DeliveryService,useValue:driverService}] },
      { path: 'track/:token', component: TrackingComponent },
      { path: '', pathMatch: 'full', redirectTo: 'loja' },
      { path: '**', redirectTo: 'loja' },
    ]),
  ],
}).catch(error => console.error(error));
