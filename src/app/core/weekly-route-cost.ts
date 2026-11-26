import type { Delivery } from '../models/models';
import { validRoutePoint } from './route-cost';
import { validDeliveryDate } from './shipment-calendar';
import { completionDate, saoPauloDate } from '../components/monthly-summary/monthly-summary';
export interface WorkedRouteDay {day:string;deliveries:Delivery[];tiedTimes:boolean;}
export interface WorkedRouteGroup {driverId:string;days:WorkedRouteDay[];count:number;}
export interface WeeklyCostRoutes {groups:WorkedRouteGroup[];missingDates:number;unassigned:number;excluded:number;}
export function costWeek(anchor:string):{start:string;end:string}|null{
 if(!validDeliveryDate(anchor))return null;
 const date=new Date(anchor+'T12:00:00Z');date.setUTCDate(date.getUTCDate()-((date.getUTCDay()+6)%7));
 const start=date.toISOString().slice(0,10);date.setUTCDate(date.getUTCDate()+6);return {start,end:date.toISOString().slice(0,10)};
}
export function weeklyCostRoutes(deliveries:Delivery[],start:string,end:string):WeeklyCostRoutes{
 const result:WeeklyCostRoutes={groups:[],missingDates:0,unassigned:0,excluded:0};
 if(!validDeliveryDate(start)||!validDeliveryDate(end)||start>end)return result;
 const groups=new Map<string,WorkedRouteGroup>();
 for(const delivery of deliveries){
  if(delivery.status!=='DELIVERED')continue;
  const completed=completionDate(delivery.deliveredAt);if(!completed){result.missingDates++;continue;}
  const day=saoPauloDate(completed);if(day<start||day>end)continue;
  if(!validRoutePoint(delivery)){result.excluded++;continue;}
  if(!delivery.driverId?.trim()){result.unassigned++;continue;}
  let group=groups.get(delivery.driverId);if(!group){group={driverId:delivery.driverId,days:[],count:0};groups.set(delivery.driverId,group);}
  let route=group.days.find(route=>route.day===day);if(!route){route={day,deliveries:[],tiedTimes:false};group.days.push(route);}
  route.deliveries.push(delivery);group.count++;
 }
 result.groups=[...groups.values()].sort((a,b)=>a.driverId.localeCompare(b.driverId));
 for(const group of result.groups){group.days.sort((a,b)=>a.day.localeCompare(b.day));for(const route of group.days){
  route.deliveries.sort((a,b)=>completionDate(a.deliveredAt)!.getTime()-completionDate(b.deliveredAt)!.getTime()||a.shipmentId.localeCompare(b.shipmentId)||a.id.localeCompare(b.id));
  route.tiedTimes=new Set(route.deliveries.map(d=>completionDate(d.deliveredAt)!.getTime())).size!==route.deliveries.length;
 }}
 return result;
}

export function costMonth(anchor:string):{start:string;end:string}|null{
 if(!validDeliveryDate(anchor))return null;
 const date=new Date(anchor+'T12:00:00Z');
 const start=anchor.slice(0,7)+'-01';
 date.setUTCMonth(date.getUTCMonth()+1,0);
 return {start,end:date.toISOString().slice(0,10)};
}
