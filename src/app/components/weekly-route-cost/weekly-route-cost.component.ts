import { Component, Input, OnChanges, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import type { Delivery, Shipment } from '../../models/models';
import { costMonth, costWeek, weeklyCostRoutes, WorkedRouteGroup, WeeklyCostRoutes } from '../../core/weekly-route-cost';
import { shipmentTrips, fuelEstimate, validRoutePoint } from '../../core/route-cost';
import { saoPauloDay } from '../../core/shipment-calendar';
import { RouteCostService } from '../../core/route-cost.service';
@Component({selector:'app-weekly-route-cost',standalone:true,imports:[CommonModule,FormsModule],templateUrl:'./weekly-route-cost.component.html',styleUrl:'./weekly-route-cost.component.css'})
export class WeeklyRouteCostComponent implements OnChanges,OnDestroy {
 @Input() deliveries:Delivery[]=[];
 @Input() shipments:Shipment[]=[];
 @Input() driverNames:Record<string,string>={};
 @Input() consumption=35;
 @Input() fuelPrice=6.10;
 @Input() includeReturn=true;
 period:'week'|'month'='week';
 anchor=saoPauloDay();
 summary:WeeklyCostRoutes={groups:[],missingDates:0,unassigned:0,excluded:0};
 readonly distances=signal<Record<string,Record<string,number>>>({});
 readonly pending=signal<Record<string,boolean>>({});
 readonly errors=signal<Record<string,string>>({});
 private requests=new Map<string,AbortController>();
 private signature='';
 constructor(private readonly costs:RouteCostService){}
 get range(){return this.period==='month'?costMonth(this.anchor):costWeek(this.anchor);}
 setPeriod(period:'week'|'month'):void{this.period=period;this.refresh();}
 fees(group:WorkedRouteGroup):number{return group.days.reduce((sum,day)=>sum+day.deliveries.reduce((value,d)=>value+(Number.isFinite(d.deliveryFee)?d.deliveryFee:0),0),0);}
 paidPerKm(group:WorkedRouteGroup):number|null{const km=this.estimate(group.driverId)?.kilometers;return km&&km>0?this.fees(group)/km:null;}
 get validParameters(){return Number.isFinite(this.consumption)&&this.consumption>0&&Number.isFinite(this.fuelPrice)&&this.fuelPrice>0;}
 ngOnChanges():void{this.refresh();}
 selectWeek(anchor:string):void{this.anchor=anchor;this.refresh();}
 moveWeek(offset:number):void{const range=this.range;if(!range)return;const date=new Date(range.start+'T12:00:00Z');if(this.period==='month')date.setUTCMonth(date.getUTCMonth()+offset,1);else date.setUTCDate(date.getUTCDate()+offset*7);this.selectWeek(date.toISOString().slice(0,10));}
 today():void{this.selectWeek(saoPauloDay());}
 name(id:string):string{return this.driverNames[id]||`Entregador ${id}`;}
 missingPoint(group:WorkedRouteGroup):boolean{return group.days.some(day=>day.deliveries.some(d=>!validRoutePoint(d)));}
 private refresh():void{
  const range=this.range;const next=range?weeklyCostRoutes(this.deliveries,range.start,range.end):{groups:[],missingDates:0,unassigned:0,excluded:0};
  const signature=JSON.stringify([this.period,range,this.shipments.map(s=>[s.id,s.time]),this.consumption,this.fuelPrice,this.includeReturn,next.groups.map(g=>[g.driverId,g.days.map(day=>[day.day,day.deliveries.map(d=>[d.shipmentId,d.id,d.deliveredAt,d.lat,d.lng,d.address])])])]);
  if(signature!==this.signature){this.invalidate();this.signature=signature;}this.summary=next;
 }
 private invalidate():void{this.requests.forEach(c=>c.abort());this.requests.clear();this.distances.set({});this.pending.set({});this.errors.set({});}
 estimate(id:string){const result=this.distances()[id];return result&&this.validParameters?fuelEstimate(Object.values(result).reduce((a,b)=>a+b,0),this.consumption,this.fuelPrice):null;}
 dailyCost(id:string,day:string):number|null{const meters=this.distances()[id]?.[day];return meters===undefined||!this.validParameters?null:fuelEstimate(meters,this.consumption,this.fuelPrice).cost;}
 async calculate(group:WorkedRouteGroup):Promise<void>{
  if(!this.validParameters||this.missingPoint(group)||!group.days.length||this.pending()[group.driverId])return;
  const request=new AbortController();this.requests.set(group.driverId,request);
  this.pending.update(v=>({...v,[group.driverId]:true}));this.errors.update(v=>({...v,[group.driverId]:''}));
  this.distances.update(v=>{const next={...v};delete next[group.driverId];return next;});
  try{
   const daily:Record<string,number>={};
   for(const day of group.days){
    if(request.signal.aborted)return;
    let meters=0;
    for(const trip of shipmentTrips(day.deliveries,this.shipments)){
     if(request.signal.aborted)return;
     const part=await this.costs.calculate(trip,true,request.signal);
     if(!Number.isFinite(part)||part<0)throw new Error('Distância inválida na remessa.');
     meters+=part;
    }
    if(!Number.isFinite(meters)||meters<0)throw new Error('Distância inválida. Não foi possível calcular o período completo.');
    daily[day.day]=meters;
   }
   if(!request.signal.aborted&&this.requests.get(group.driverId)===request)this.distances.update(v=>({...v,[group.driverId]:daily}));
  }catch(error){if(!request.signal.aborted&&this.requests.get(group.driverId)===request)this.errors.update(v=>({...v,[group.driverId]:error instanceof Error?error.message:'Não foi possível calcular o período inteiro. Tente novamente.'}));}
  finally{if(this.requests.get(group.driverId)===request){this.requests.delete(group.driverId);this.pending.update(v=>({...v,[group.driverId]:false}));}}
 }
 ngOnDestroy():void{this.invalidate();}
}
