import { WeeklyRouteCostComponent } from '../weekly-route-cost/weekly-route-cost.component';
import { Component, Input, OnChanges, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Delivery, Shipment } from '../../models/models';
import { CostRoute, shipmentTrips, fuelEstimate, openCostRoutes, validRoutePoint } from '../../core/route-cost';
import { RouteCostService } from '../../core/route-cost.service';
import { ROUTE_ORIGIN_ADDRESS } from '../../core/route-estimator';

@Component({selector:'app-route-cost-summary',standalone:true,imports:[CommonModule,FormsModule,WeeklyRouteCostComponent],templateUrl:'./route-cost-summary.component.html',styleUrl:'./route-cost-summary.component.css'})
export class RouteCostSummaryComponent implements OnChanges,OnDestroy {
  @Input() deliveries:Delivery[]=[];
  @Input() shipments:Shipment[]=[];
  @Input() driverNames:Record<string,string>={};
  @Input() day='';
  readonly originAddress=ROUTE_ORIGIN_ADDRESS;
  consumption=35;
  fuelPrice=6.10;
  includeReturn=true;
  routes:CostRoute[]=[];
  readonly results=signal<Record<string,number>>({});
  readonly pending=signal<Record<string,boolean>>({});
  readonly errors=signal<Record<string,string>>({});
  private requests=new Map<string,AbortController>();
  private signature='';
  constructor(private readonly costs:RouteCostService){}
  ngOnChanges():void {
    const routes=openCostRoutes(this.deliveries,this.shipments,this.day);
    const signature=JSON.stringify([this.day,this.shipments.map(s=>[s.id,s.time]),routes.map(route=>[route.driverId,route.deliveries.map(d=>[d.shipmentId,d.id,d.routeOrder,d.lat,d.lng,d.address,d.status,d.deliveryFee])])]);
    if(signature!==this.signature){this.invalidate();this.signature=signature;}
    this.routes=routes;
  }
  get validParameters():boolean{return Number.isFinite(this.consumption)&&this.consumption>0&&Number.isFinite(this.fuelPrice)&&this.fuelPrice>0;}
  name(id:string):string{return this.driverNames[id]?.trim()||`Entregador ${id}`;}
  pointMissing(route:CostRoute):boolean{return route.deliveries.some(delivery=>!validRoutePoint(delivery));}
  fees(route:CostRoute):number|null{return route.deliveries.every(d=>Number.isFinite(d.deliveryFee)&&d.deliveryFee>=0)?route.deliveries.reduce((sum,d)=>sum+d.deliveryFee,0):null;}
  estimate(driverId:string){const meters=this.results()[driverId];return meters===undefined||!this.validParameters?null:fuelEstimate(meters,this.consumption,this.fuelPrice);}
  invalidate():void{this.requests.forEach(request=>request.abort());this.requests.clear();this.results.set({});this.pending.set({});this.errors.set({});}
  async calculate(route:CostRoute):Promise<void>{
    if(!this.validParameters||!route.orderValid||this.pointMissing(route)||this.pending()[route.driverId])return;
    const request=new AbortController();this.requests.set(route.driverId,request);
    this.pending.update(values=>({...values,[route.driverId]:true}));this.errors.update(values=>({...values,[route.driverId]:''}));
    this.results.update(values=>{const next={...values};delete next[route.driverId];return next;});
    try{
      let meters=0;
      for(const trip of shipmentTrips(route.deliveries,this.shipments)){
        if(request.signal.aborted)return;
        meters+=await this.costs.calculate(trip,true,request.signal);
      }
      if(!request.signal.aborted&&this.requests.get(route.driverId)===request)this.results.update(values=>({...values,[route.driverId]:meters}));
    }catch(error){if(!request.signal.aborted&&this.requests.get(route.driverId)===request)this.errors.update(values=>({...values,[route.driverId]:error instanceof Error?error.message:'Não foi possível calcular a rota. Verifique o Google Maps e tente novamente.'}));}
    finally{if(this.requests.get(route.driverId)===request){this.requests.delete(route.driverId);this.pending.update(values=>({...values,[route.driverId]:false}));}}
  }
  ngOnDestroy():void{this.invalidate();}
}
