import type { Delivery, GeoPoint, Shipment } from '../models/models';
import { deliveryDay, validDeliveryDate } from './shipment-calendar';

export interface CostRoute { driverId:string; deliveries:Delivery[]; orderValid:boolean; excluded:number; }
export function openCostRoutes(deliveries:Delivery[], shipments:Shipment[], day:string):CostRoute[] {
  if(!validDeliveryDate(day))return [];
  const groups=new Map<string,Delivery[]>();
  for(const delivery of deliveries){
    if(!delivery.driverId||delivery.status==='DELIVERED'||deliveryDay(delivery,shipments)!==day)continue;
    const items=groups.get(delivery.driverId)??[];items.push(delivery);groups.set(delivery.driverId,items);
  }
  return [...groups].sort(([a],[b])=>a.localeCompare(b)).map(([driverId,items])=>({
    driverId,
    excluded:items.filter(d=>!validRoutePoint(d)).length,
    deliveries:items.filter(validRoutePoint).sort((a,b)=>(a.routeOrder??Number.MAX_SAFE_INTEGER)-(b.routeOrder??Number.MAX_SAFE_INTEGER)||a.shipmentId.localeCompare(b.shipmentId)||a.id.localeCompare(b.id)),
    orderValid:items.filter(validRoutePoint).every(item=>Number.isInteger(item.routeOrder)&&item.routeOrder!>0)&&new Set(items.filter(validRoutePoint).map(item=>item.routeOrder)).size===items.filter(validRoutePoint).length
  }));
}
export function validRoutePoint(point:{lat?:number;lng?:number}):point is GeoPoint {
  return Number.isFinite(point.lat)&&Number.isFinite(point.lng)&&Math.abs(point.lat!)<=90&&Math.abs(point.lng!)<=180;
}
export function fuelEstimate(distanceMeters:number, consumption:number, price:number){
  if(!Number.isFinite(distanceMeters)||distanceMeters<0||!Number.isFinite(consumption)||consumption<=0||!Number.isFinite(price)||price<=0)throw new Error('Informe consumo e preço do combustível maiores que zero.');
  const kilometers=distanceMeters/1000;
  const liters=kilometers/consumption;
  return {kilometers,liters,cost:liters*price,costPerKm:price/consumption};
}

/** Each recurring shipment is a separate round trip; preserve order within it. */
export function shipmentTrips(deliveries:Delivery[], shipments:Shipment[]=[]):Delivery[][] {
 const groups=new Map<string,Delivery[]>();
 for(const delivery of deliveries){
  const time=shipments.find(s=>s.id===delivery.shipmentId)?.time;
  const key=time||delivery.shipmentId;
  const group=groups.get(key)??[];group.push(delivery);groups.set(key,group);
 }
 return [...groups.values()];
}
