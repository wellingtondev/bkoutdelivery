import { Component, OnDestroy, signal, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CrmService } from '../../core/crm.service';
import { inactiveCustomers, customerStats } from '../../core/crm';
import { saoPauloDay } from '../../core/shipment-calendar';
@Component({selector:'app-crm-alerts',standalone:true,imports:[RouterLink],template:`
<details class="alerts" (keydown.escape)="panel.open=false" #panel>
 <summary [attr.aria-label]="'Notificações de clientes: '+alerts().length"><span aria-hidden="true">🔔</span><b>{{alerts().length}}</b></summary>
 <section aria-label="Notificações de clientes"><h3>Clientes sem comprar</h3>
 @if(crm.loading()){<p>Carregando notificações…</p>}@else if(crm.error()){<p role="alert">Não foi possível carregar os avisos do CRM.</p>}
 @else{@for(customer of alerts();track customer.id){<p class="alert-item">{{customer.name}} não compra há {{days(customer.id)}} dias.</p>}@empty{<p>Nenhum cliente há 7 dias ou mais sem comprar.</p>}}
 <a routerLink="/loja/crm" (click)="panel.open=false">Abrir CRM →</a>
 </section>
</details>`,styles:[`:host{display:inline-block}.alerts{position:relative}summary{list-style:none;display:flex;align-items:center;gap:8px;cursor:pointer;border:1px solid #42424a;border-radius:12px;padding:9px 12px;background:#202026;color:white}summary::-webkit-details-marker{display:none}summary:focus-visible{outline:2px solid #ff8175}summary b{background:#ef3024;border-radius:20px;padding:2px 6px;font-size:12px}section{position:absolute;right:0;top:52px;width:min(350px,calc(100vw - 32px));max-height:65vh;overflow:auto;padding:20px;border:1px solid #42424a;border-radius:16px;background:#17171c;box-shadow:0 20px 50px #000a;z-index:20}h3{font-size:16px;margin:0 0 12px}p{font-size:14px;color:#d4d4dc;line-height:1.6;overflow-wrap:anywhere}.alert-item{border-bottom:1px solid #35353d;padding-bottom:12px}a{color:#ff8175;font-size:14px;font-weight:bold}`]})
export class CrmAlertsComponent implements OnDestroy {
 readonly today=signal(saoPauloDay());
 readonly alerts=computed(()=>inactiveCustomers(this.crm.customers(),this.crm.sales(),this.today()));
 private timer:ReturnType<typeof setInterval>;
 constructor(public readonly crm:CrmService){crm.start();this.timer=setInterval(()=>this.today.set(saoPauloDay()),60000);}
 days(id:string){return customerStats(id,this.crm.sales(),this.today().slice(0,7),this.today()).daysSincePurchase;}
 ngOnDestroy(){clearInterval(this.timer);this.crm.stop();}
}
