import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { RouteEstimator, ROUTE_ORIGIN_ADDRESS } from '../../core/route-estimator';
import { CommonModule } from '@angular/common';
import { DeliveryService } from '../../core/delivery.service';
import { LocationService } from '../../core/location.service';
import { AuthService } from '../../core/auth.service';
import { arrivalWhatsApp } from '../../core/driver-actions';
import { amountToCollect, paymentLabel } from '../../core/payment';
import { Delivery } from '../../models/models';
import { FeeChangeService } from '../../core/fee-change.service';
import { DriverHistoryComponent } from '../../components/driver-history/driver-history.component';
import { routeWindow, driverDayGroups } from './driver-groups';
import { isDeliveryExpired } from '../../core/delivery-expiration';

@Component({
  standalone: true,
  imports: [CommonModule, DriverHistoryComponent],
  template: `
    <header><b>🐺 BLACKOUT <span>DRIVER</span></b><button class="link" (click)="logout()">Sair</button></header>
    <main class="wrap narrow">
      <p class="eyebrow">ENTREGADOR</p><h1>Suas entregas</h1>
      <p class="muted">Inicie uma entrega para compartilhar seu GPS com o cliente. Mantenha esta página aberta durante o trajeto.</p>
      @if(error() || svc.error() || location.error()){<p role="alert" class="feedback">{{error() || location.error() || svc.error()}}</p>}
      @if(svc.loading()){<p class="muted" role="status">Carregando suas entregas...</p>}
        <app-driver-history [deliveries]="svc.deliveries()" [shipments]="svc.shipments()" [driverId]="auth.user?.uid ?? ''" [unavailable]="svc.loading() || !!svc.error()"></app-driver-history>
      <h2 class="open-title">Entregas em aberto</h2>
      <div class="actions"><button class="mini" (click)="expandGroup(jobs(),true)">Expandir todas as entregas</button><button class="mini" (click)="expandGroup(jobs(),false)">Recolher todas as entregas</button></div>
      <div class="statusbar">
        <div><b>{{location.activeDeliveryId() ? 'Compartilhando localização' : 'Localização pausada'}}</b>
        <small>{{location.lastUpdate() ? 'Último envio: ' + (location.lastUpdate() | date:'HH:mm:ss') : 'O GPS só é enviado ao iniciar uma entrega.'}}</small></div>
        @if(location.activeDeliveryId()){<button class="mini" (click)="stopGps()">Parar GPS</button>}
      </div>


      <section class="card route-planner">
        <h2>Ordem da sua rota</h2>
        @if(slot().time){
          <div class="route-choice">
            <strong class="current-slot">Em andamento · {{slot().time}} · {{orderedJobs().length}} parada(s)</strong>
            <button type="button" class="btn secondary" [disabled]="routeSaving() || pending().length>0 || location.starting()" (click)="finishRoute()">Finalizar rota</button>
          </div>
        }@else{
          <p class="muted">Escolha a remessa de hoje. Você pode sair antes do horário previsto.</p>
        }
        @if(orderedJobs().length){
        <p class="muted">Use as setas para organizar as paradas desta remessa. Salvar vincula essas entregas a você e atualiza a posição no link do cliente.</p>
        <p class="muted"><b>Saída:</b> {{originAddress}}</p><p class="muted">Ao salvar: saída agora, trajeto pelas ruas e 3 minutos entre paradas. O Google considera o trânsito na consulta. Salve novamente para recalcular.</p>
        @for(d of orderedJobs();track d.id;let index=$index){
          <div class="route-stop"><span><b class="slot-tag">{{slot().time}}</b>{{index+1}}. {{d.customerName}}</span><div><button class="mini" [disabled]="index===0 || routeSaving()" (click)="move(d.id,-1)" [attr.aria-label]="'Subir entrega de '+d.customerName">↑</button><button class="mini" [disabled]="index===orderedJobs().length-1 || routeSaving()" (click)="move(d.id,1)" [attr.aria-label]="'Descer entrega de '+d.customerName">↓</button></div></div>
          <p class="muted">{{d.address}}</p>
          @if(d.estimatedArrival){<p class="muted">Última previsão salva: {{d.estimatedArrival | date:'dd/MM HH:mm':'-0300'}} (Brasília)</p>}
        }
        <button class="btn" [disabled]="routeSaving() || !orderedJobs().length" (click)="saveRoute()">{{routeSaving() ? 'Calculando e salvando…' : 'Salvar ordem e calcular horários'}}</button>
        <p role="status">{{routeMessage()}}</p><small>Rotas e estimativas: Google Maps · Sujeitas ao trânsito e às paradas.</small>
        }@else if(slot().time){<p class="muted">Sem paradas pendentes. Finalize a rota para escolher outra remessa.</p>}
        @for(g of availableGroups();track g.id){
          <section class="route-option">
            <div class="route-choice">
              <strong>Remessa das {{g.id.slice(11)}} · {{g.deliveries.length}} entrega(s)</strong>
              @if(!slot().time){
                <button type="button" class="btn" [disabled]="routeSaving()" (click)="startRoute(g.id)">Iniciar rota das {{g.id.slice(11)}}</button>
              }
            </div>
            <details [open]="!slot().time">
              <summary>Endereços da remessa</summary>
              @for(d of g.deliveries;track feeKey(d)){
                <p><span class="slot-tag later">{{g.id.slice(11)}}</span><strong>{{d.customerName}}</strong><br>{{d.address}}</p>
              }
            </details>
          </section>
        }@empty{
          @if(!slot().time){<p class="muted">Nenhuma remessa disponível para hoje.</p>}
        }
        @if(slot().time && availableGroups().length){<small>Finalize a rota atual para iniciar outra remessa.</small>}
      </section>
      @for(group of groups(); track group.id){
        <section class="shipment-group">
          <div class="row"><h2>{{group.label}}</h2><span>{{group.deliveries.length}} entregas</span></div>
          <div class="actions"><button class="mini" (click)="expandGroup(group.deliveries,true)">Expandir todas</button><button class="mini" (click)="expandGroup(group.deliveries,false)">Recolher todas</button></div>
          @for(d of group.deliveries;track d.id){
            <article class="card job">
              <div class="job-heading">
                <button type="button" class="delivery-toggle" [attr.aria-expanded]="!collapsed().includes(d.id)" (click)="toggle(d.id)"><strong><span class="slot-tag" [class.later]="!slot().includes(d)">{{slot().times.get(d.shipmentId)||'—'}}{{slot().includes(d)?'':' · Fora da rota'}}</span>{{d.customerName}}</strong><span>{{collapsed().includes(d.id) ? '＋' : '−'}}</span></button>
                <div class="delivery-fee"><small>Taxa de entrega</small><strong>{{d.deliveryFee | currency:'BRL':'symbol':'1.2-2':'pt-BR'}}</strong></div>
              </div>
              <p>{{d.address}}</p>
              <div class="collection" [class.paid]="d.paid"><span>{{d.paid ? 'Pedido pago' : 'A RECEBER DO CLIENTE'}}</span><strong>{{amount(d) | currency:'BRL':'symbol':'1.2-2':'pt-BR'}}</strong><b>{{payment(d)}}</b></div>
              <section class="fee-request" aria-label="Alteração do valor da entrega">
                @if(d.feeChangeRequest; as request){
                  <p class="fee-status" role="status">
                    @if(request.status==='PENDING'){Solicitado {{request.proposedFee | currency:'BRL':'symbol':'1.2-2':'pt-BR'}} · Aguardando aprovação da loja. Vale a taxa atual até a aprovação.}
                    @else if(request.status==='REJECTED'){Solicitação de {{request.proposedFee | currency:'BRL':'symbol':'1.2-2':'pt-BR'}} recusada pela loja.}
                    @else{Solicitação de {{request.proposedFee | currency:'BRL':'symbol':'1.2-2':'pt-BR'}} aprovada pela loja.}
                  </p>
                }
                <button type="button" class="mini fee-open" [disabled]="feeSaving() || !canRequestFee(d)" (click)="openFee(d)" [attr.aria-expanded]="feeEditor()===feeKey(d)">Valor de entrega</button>
                @if(!d.driverId){<small>Salve sua rota ou inicie a entrega para solicitar outro valor.</small>}
                @if(feeEditor()===feeKey(d)){
                  <div class="fee-editor">
                    <label>Taxa solicitada
                      <select [value]="proposedFee()" (change)="setFee($event)" [disabled]="feeSaving()">
                        <option value="10">R$ 10,00</option><option value="12">R$ 12,00</option><option value="15">R$ 15,00</option>
                      </select>
                    </label>
                    <small>Atual: {{d.deliveryFee | currency:'BRL':'symbol':'1.2-2':'pt-BR'}}. Salvar envia uma solicitação para a loja.</small>
                    <div class="actions"><button type="button" class="btn" [disabled]="feeSaving() || proposedFee()===d.deliveryFee || !canRequestFee(d)" (click)="saveFee(d)">{{feeSaving() ? 'Enviando…' : 'Salvar solicitação'}}</button><button type="button" class="btn secondary" [disabled]="feeSaving()" (click)="feeEditor.set(null)">Cancelar</button></div>
                    @if(feeError()){<p role="alert" class="feedback">{{feeError()}}</p>}
                  </div>
                }
              </section>
              @if(!collapsed().includes(d.id)){
                <p><b class="product-lines">{{d.product}}</b> · {{d.status === 'OUT_FOR_DELIVERY' ? 'Em rota' : 'Aguardando'}}</p>
                @if(d.notes){<div class="delivery-note"><b>📝 Observação da loja</b><p>{{d.notes}}</p></div>}
                <div class="actions">
                  <a class="btn secondary" target="_blank" rel="noopener" [href]="mapUrl(d)">Abrir destino</a>
                  <button class="btn secondary" [disabled]="location.starting() || location.activeDeliveryId() === d.id" (click)="location.start(d)">{{location.activeDeliveryId() === d.id ? 'GPS ativo' : 'Iniciar entrega e GPS'}}</button>
                  @if(whatsapp(d); as url){<a class="btn whatsapp" [href]="url" target="_blank" rel="noopener noreferrer">🛵 Cheguei · WhatsApp</a>}
                  @else{<small>WhatsApp indisponível: peça à loja um telefone com DDD válido.</small>}
                  <button class="btn" [disabled]="pending().includes(d.id)" (click)="confirm(d.id)">{{pending().includes(d.id) ? 'Confirmando…' : 'Confirmar entrega'}}</button>
                </div>
                <small class="muted">“Cheguei” abre a mensagem pronta. Confirme o envio no WhatsApp.</small>
              }
            </article>
          }
        </section>
      } @empty {<p class="muted">Nenhuma entrega na rota atual.</p>}
    </main>
  `,
  styles: [`
  .slot-tag,.current-slot{display:inline-block;background:#153928;color:#9befbb;border-radius:8px;padding:5px 9px;font-size:14px;margin-right:9px;white-space:nowrap}
  .slot-tag.later{background:#34343f;color:#dddde7}
  .route-choice{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
  .route-option{border:1px solid #373741;padding:16px;border-radius:14px;margin:14px 0;background:#111114;overflow-wrap:anywhere}
  .route-option summary{cursor:pointer;color:#ff948b;padding:14px 0 4px}
  .route-option p{line-height:1.6;border-top:1px solid #333;padding-top:10px}
  .fee-request{margin:16px 0;padding:12px 0;border-top:1px solid #34343d}.fee-open{min-height:44px;padding:8px 0}.fee-open:disabled{opacity:.5;cursor:not-allowed}.fee-request>small{display:block}.fee-status{font-size:13px;line-height:1.6}.fee-editor{display:grid;gap:12px;padding:16px;background:#202025;border-radius:12px}.fee-editor label{display:grid;gap:8px}.fee-editor select{width:100%;padding:12px;border:1px solid #555560;background:#09090b;color:white;border-radius:8px}.job-heading{display:flex;align-items:flex-start;gap:12px}.job-heading .delivery-toggle{flex:1;min-width:0;gap:8px;padding:8px 0}.delivery-toggle strong{min-width:0;overflow-wrap:anywhere}.delivery-fee{flex-shrink:0;text-align:right;background:#142b20;border:1px solid #285d40;border-radius:12px;padding:8px 12px}.delivery-fee small{display:block;color:#a6cbb2;font-size:11px}.delivery-fee strong{display:block;color:#9ee0b8;font-size:20px;white-space:nowrap;margin-top:4px}.route-planner{margin-top:20px}.route-stop{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #333}.route-stop>div{display:flex;gap:8px}.route-stop span{overflow-wrap:anywhere}.shipment-group{margin-top:28px}.delivery-toggle{display:flex;justify-content:space-between;width:100%;background:none;border:0;color:inherit;font-size:20px;text-align:left;cursor:pointer}.collection{display:grid;gap:6px;border:1px solid #f3b34c;background:#352513;padding:16px;border-radius:12px;color:#ffe0a3}.collection strong{font-size:28px}.collection.paid{border-color:#285d40;background:#142b20;color:#9ee0b8}.delivery-note{padding:14px;background:#242429;border-left:3px solid #ed3024;margin:16px 0;white-space:pre-wrap;overflow-wrap:anywhere}.whatsapp{background:#176d42}.statusbar small{display:block;margin-top:6px}.feedback{color:#ff8b83}.job .actions{flex-wrap:wrap}.job .actions .btn{flex:1;min-width:150px}.job h3{margin-bottom:4px}.open-title{margin-top:36px;padding-top:26px;border-top:1px solid #29292e}`]
})
export class DriverComponent implements OnInit, OnDestroy {
  readonly feeEditor=signal<string|null>(null);
  readonly proposedFee=signal(10);
  readonly feeSaving=signal(false);
  readonly feeError=signal('');
  feeKey(delivery:Delivery):string{return delivery.shipmentId+'/'+delivery.id;}
  canRequestFee(delivery:Delivery):boolean{return !!this.auth.user?.uid && delivery.driverId===this.auth.user.uid && delivery.status!=='DELIVERED' && delivery.feeChangeRequest?.status!=='PENDING';}
  openFee(delivery:Delivery):void {
    if(this.feeSaving()||!this.canRequestFee(delivery))return;
    this.feeError.set('');this.proposedFee.set([10,12,15].includes(delivery.deliveryFee)?delivery.deliveryFee:10);
    this.feeEditor.set(this.feeKey(delivery));
  }
  setFee(event:Event):void{this.proposedFee.set(Number((event.target as HTMLSelectElement).value));}
  async saveFee(delivery:Delivery):Promise<void>{
    if(this.feeSaving()||!this.canRequestFee(delivery)||![10,12,15].includes(this.proposedFee())||this.proposedFee()===delivery.deliveryFee)return;
    this.feeSaving.set(true);this.feeError.set('');
    try{await this.fees.request(delivery,this.proposedFee());this.feeEditor.set(null);}
    catch(error){this.feeError.set(error instanceof Error?error.message:'Não foi possível enviar a solicitação.');}
    finally{this.feeSaving.set(false);}
  }
  readonly originAddress = ROUTE_ORIGIN_ADDRESS;
  private routeRequest?: AbortController;
  readonly routeIds = signal<string[]>([]);
  readonly routeSaving = signal(false);
  readonly routeMessage = signal('');
  readonly selectedRoute=signal('');
  readonly slot=computed(()=>routeWindow(this.svc.shipments(),this.expirationClock(),this.selectedRoute()));
  readonly availableGroups=computed(()=>driverDayGroups(
    this.jobs().filter(d=>this.slot().available(d)&&!this.slot().includes(d)),this.svc.shipments()
  ).sort((a,b)=>a.id.localeCompare(b.id)));
  private get routeStorage(){return 'driver.route.'+this.auth.user?.uid;}
  private chooseRoute(key:string){
    this.selectedRoute.set(key);
    this.routeIds.set([]);
    this.routeMessage.set('');
    this.collapsed.set([]);
    try{if(key)localStorage.setItem(this.routeStorage,key);else localStorage.removeItem(this.routeStorage);}catch{}
  }
  startRoute(key:string){
    this.refreshExpirationClock();
    if(this.routeSaving()||this.slot().time||!this.availableGroups().some(g=>g.id===key))return;
    this.chooseRoute(key);
  }
  async finishRoute(){
    if(this.routeSaving()||this.pending().length||!this.slot().time)return;
    if(this.orderedJobs().length&&!window.confirm('Ainda há entregas pendentes. Finalizar a rota e parar o GPS? As entregas continuarão abertas para retomar depois.'))return;
    if(this.location.activeDeliveryId())await this.stopGps();
    this.chooseRoute('');
  }
  readonly orderedJobs = computed(()=>{
    const jobs=this.jobs().filter(this.slot().includes).sort((a,b)=>(a.routeOrder ?? Number.MAX_SAFE_INTEGER)-(b.routeOrder ?? Number.MAX_SAFE_INTEGER)||a.id.localeCompare(b.id));
    const ids=this.routeIds();
    return [...ids.map(id=>jobs.find(d=>d.id===id)).filter((d):d is Delivery=>!!d),...jobs.filter(d=>!ids.includes(d.id))];
  });
  move(id:string,delta:number):void {
    const ids=this.orderedJobs().map(d=>d.id), index=ids.indexOf(id), target=index+delta;
    if(index<0 || target<0 || target>=ids.length)return;
    [ids[index],ids[target]]=[ids[target],ids[index]];
    this.routeIds.set(ids); this.routeMessage.set('Ordem alterada. Salve para atualizar os clientes.');
  }
  async saveRoute():Promise<void>{
    this.expirationClock.set(new Date());
    if(this.routeSaving()||!this.orderedJobs().length)return;
    const key=this.slot().day+'/'+this.slot().time;
    this.routeSaving.set(true); this.error.set('');
    const jobs=this.orderedJobs().map(d=>({...d}));
    const uid=this.auth.user?.uid;
    const request=new AbortController();
    this.routeRequest=request;
    const timeout=setTimeout(()=>request.abort(),20000);
    try {
      let estimates:Record<string,string|null>;
      let warning='';
      try { estimates=await this.estimator.calculate(jobs,request.signal); }
      catch(error){
        if(request.signal.aborted)throw new Error('Cálculo interrompido ou demorou demais. Tente novamente.');
        warning=error instanceof Error?error.message:'Não foi possível calcular os horários.';
        estimates=Object.fromEntries(jobs.map(d=>[d.id,null]));
      }
      if(request.signal.aborted || uid!==this.auth.user?.uid)throw new Error('Sessão alterada. Entre novamente.');
      this.expirationClock.set(new Date());
      if(key!==this.slot().day+'/'+this.slot().time)throw new Error('A remessa mudou. Confira a rota atual.');
      const current=this.orderedJobs();
      if(JSON.stringify(jobs.map(d=>[d.id,d.lat,d.lng]))!==JSON.stringify(current.map(d=>[d.id,d.lat,d.lng])))throw new Error('As entregas mudaram durante o cálculo. Confira e salve novamente.');
      await this.svc.saveRoute(jobs.map(d=>d.id),estimates,Object.fromEntries(jobs.map(d=>[d.id,{lat:d.lat,lng:d.lng}])),key);
      this.routeIds.set([]);
      this.routeMessage.set(warning ? 'Ordem salva, sem previsão de horário. '+warning : 'Ordem e horários calculados salvos nos links dos clientes.');
    }
    catch(error){this.error.set(error instanceof Error?error.message:'Não foi possível salvar a rota.');}
    finally{clearTimeout(timeout);this.routeSaving.set(false);}
  }
  readonly collapsed = signal<string[]>([]);
  readonly amount = amountToCollect;
  readonly payment = paymentLabel;
  readonly whatsapp = arrivalWhatsApp;
  readonly groups = computed(() => driverDayGroups(this.orderedJobs(),this.svc.shipments()));
  toggle(id:string):void { this.collapsed.update(ids=>ids.includes(id)?ids.filter(v=>v!==id):[...ids,id]); }
  expandGroup(deliveries:Delivery[],expand:boolean):void {
    const ids=new Set(deliveries.map(d=>d.id));
    this.collapsed.update(current=>expand?current.filter(id=>!ids.has(id)):[...new Set([...current,...ids])]);
  }
  readonly error = signal('');
  readonly pending = signal<string[]>([]);
  private readonly expirationClock = signal(new Date());
  private expirationTimer?: ReturnType<typeof setInterval>;
  private readonly refreshExpirationClock = (): void => {
    const now = new Date();
    const previous=this.slot();
    this.expirationClock.set(now);
    if(previous.time!==this.slot().time||previous.day!==this.slot().day){
      if(previous.day!==this.slot().day||previous.time)this.chooseRoute('');
    }
    const active = this.location.activeDeliveryId();
    const delivery = active ? this.svc.deliveries().find(item => item.id === active) : undefined;
    if (active && !this.svc.loading() && (!delivery || isDeliveryExpired(delivery, this.svc.shipments(), now))) void this.stopGps();
  };
  readonly jobs = computed(() => this.svc.deliveries().filter(delivery => delivery.status !== 'DELIVERED'
    && (!delivery.driverId || delivery.driverId === this.auth.user?.uid)
    && !isDeliveryExpired(delivery, this.svc.shipments(), this.expirationClock())));
  constructor(public svc: DeliveryService, public location: LocationService, public auth: AuthService, private estimator: RouteEstimator, private fees: FeeChangeService) {}
  ngOnInit(): void {
    try{this.selectedRoute.set(localStorage.getItem(this.routeStorage)??'');}catch{}
    this.refreshExpirationClock();
    this.expirationTimer = setInterval(this.refreshExpirationClock, 30000);
    document.addEventListener('visibilitychange', this.refreshExpirationClock);
    window.addEventListener('focus', this.refreshExpirationClock);
  }
  mapUrl(delivery: Delivery): string {
    const destination = Number.isFinite(delivery.lat) && Number.isFinite(delivery.lng)
      ? delivery.lat + ',' + delivery.lng : delivery.address;
    return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(destination);
  }
  async confirm(id: string): Promise<void> {
    if (this.pending().includes(id)) return; 
    const delivery=this.jobs().find(item=>item.id===id);
    if(!delivery)return;
    if(!delivery.paid){
      const total=this.amount(delivery).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
      if(!window.confirm(`Confirmar recebimento\n\nCliente: ${delivery.customerName}\nValor a receber: ${total}\nPagamento: ${this.payment(delivery)}\n\nVocê recebeu o valor do cliente?\nConfirme somente após receber para concluir a entrega.`))return;
    }
    this.pending.update(ids => [...ids, id]); this.error.set('');
    try {
      if (this.location.activeDeliveryId() === id) await this.location.stop();
      await this.svc.confirm(id, delivery.paid ? undefined : this.amount(delivery));
    } catch (error) { this.error.set(error instanceof Error ? error.message : 'Não foi possível confirmar a entrega.'); }
    finally { this.pending.update(ids => ids.filter(item => item !== id)); }
  }
  async stopGps(): Promise<void> {
    try { await this.location.stop(); }
    catch { this.error.set('O GPS parou, mas não foi possível atualizar o cliente. Verifique sua conexão.'); }
  }
  async logout(): Promise<void> { await this.stopGps(); await this.auth.logout(); }
  ngOnDestroy(): void {
    if (this.expirationTimer !== undefined) clearInterval(this.expirationTimer);
    document.removeEventListener('visibilitychange', this.refreshExpirationClock);
    window.removeEventListener('focus', this.refreshExpirationClock);
    this.routeRequest?.abort(); void this.location.stop().catch(() => {});
  }
}

