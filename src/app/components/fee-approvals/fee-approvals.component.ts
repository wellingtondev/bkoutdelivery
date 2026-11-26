import { AfterViewInit, Component, ElementRef, EventEmitter, Input, OnDestroy, Output, ViewChild, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Delivery, GeoPoint } from '../../models/models';
import { FeeChangeService } from '../../core/fee-change.service';
import { DeliveryZonesService } from '../../core/delivery-zones.service';
import { deliveryFeeForPoint } from '../../core/delivery-zones';
import { DeliveryMapComponent } from '../delivery-map/delivery-map.component';

@Component({selector:'app-fee-approvals',standalone:true,imports:[CommonModule,DeliveryMapComponent],templateUrl:'./fee-approvals.component.html',styleUrl:'./fee-approvals.component.css'})
export class FeeApprovalsComponent implements AfterViewInit,OnDestroy {
  @Input() deliveries:Delivery[]=[];
  @Input() driverNames:Record<string,string>={};
  @Output() closed=new EventEmitter<void>();
  @ViewChild('panel') panel?:ElementRef<HTMLElement>;
  readonly selectedKey=signal('');
  readonly saving=signal(false);
  readonly error=signal('');
  readonly message=signal('');
  private cachedPoint:GeoPoint|null=null;
  private previousFocus:HTMLElement|null=null;
  constructor(private readonly fees:FeeChangeService,public readonly zonesService:DeliveryZonesService){}
  get pending():Delivery[]{return this.deliveries.filter(d=>d.feeChangeRequest?.status==='PENDING');}
  get selected():Delivery|null{return this.pending.find(d=>this.key(d)===this.selectedKey())??this.pending[0]??null;}
  key(delivery:Delivery):string{return delivery.shipmentId+'/'+delivery.id;}
  select(delivery:Delivery):void{if(this.saving())return;this.selectedKey.set(this.key(delivery));this.error.set('');this.message.set('');}
  point(delivery:Delivery):GeoPoint|null{
    if(!Number.isFinite(delivery.lat)||!Number.isFinite(delivery.lng)||Math.abs(delivery.lat!)>90||Math.abs(delivery.lng!)>180){this.cachedPoint=null;return null;}
    if(!this.cachedPoint||this.cachedPoint.lat!==delivery.lat||this.cachedPoint.lng!==delivery.lng)this.cachedPoint={lat:delivery.lat!,lng:delivery.lng!};
    return this.cachedPoint;
  }
  zoneLabel(delivery:Delivery):string {
    const point=this.point(delivery),zones=this.zonesService.config();
    const quote=point&&zones?deliveryFeeForPoint(point,zones):null;
    if(!quote)return 'Não foi possível comparar este destino com as zonas.';
    return (quote.zone==='GREEN'?'Zona verde':quote.zone==='YELLOW'?'Zona amarela':'Fora da zona amarela')+' · '+quote.fee.toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
  }
  async decide(delivery:Delivery,approve:boolean):Promise<void>{
    const request=delivery.feeChangeRequest;
    if(this.saving()||!request||request.status!=='PENDING')return;
    this.saving.set(true);this.error.set('');this.message.set('');
    try{await this.fees.review(delivery,request.id,approve);this.message.set(approve?'Valor aprovado. A taxa será atualizada para o entregador.':'Solicitação recusada. A taxa atual foi mantida.');}
    catch(error){this.error.set(error instanceof Error?error.message:'Não foi possível analisar a solicitação.');}
    finally{this.saving.set(false);}
  }
  close():void{if(!this.saving())this.closed.emit();}
  ngAfterViewInit():void{this.previousFocus=document.activeElement instanceof HTMLElement?document.activeElement:null;this.panel?.nativeElement.querySelector<HTMLButtonElement>('.close')?.focus();}
  onKeydown(event:KeyboardEvent):void{
    if(event.key==='Escape'){event.preventDefault();this.close();return;}
    if(event.key!=='Tab'||!this.panel)return;
    const nodes=Array.from(this.panel.nativeElement.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],select:not([disabled]),input:not([disabled]),[tabindex="0"]')).filter(node=>node.getClientRects().length>0);
    if(!nodes.length){event.preventDefault();return;}
    const first=nodes[0],last=nodes[nodes.length-1];
    if(event.shiftKey&&document.activeElement===first){event.preventDefault();last.focus();}
    else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first.focus();}
  }
  ngOnDestroy():void{this.previousFocus?.focus();}
}