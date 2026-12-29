import { paymentLabel } from '../../core/payment';
import { DeliveryMapComponent } from '../../components/delivery-map/delivery-map.component';
import { DeliveryZonesService } from '../../core/delivery-zones.service';
import { deliveryFeeForPoint } from '../../core/delivery-zones';
import { CrmStockComponent } from '../../components/crm-stock/crm-stock.component';
import { DeliveryService } from '../../core/delivery.service';
import type { PaymentMethod } from '../../models/models';
import { CrmAlertsComponent } from '../../components/crm-alerts/crm-alerts.component';
import { CrmConversationsComponent } from '../../components/crm-conversations/crm-conversations.component';
import { Component, OnDestroy, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { CrmService } from '../../core/crm.service';
import { CrmSale, CrmCustomer, CustomerInput, SaleInput, purchaseIndex, crmKey, customerStats, topProducts, topCustomers, saleOrderValue } from '../../core/crm';
import { recurringShipments, saoPauloDay } from '../../core/shipment-calendar';
import { AddressAutocomplete, AddressSuggestion, addressSearchError } from '../../core/address-autocomplete';

import { FiadoComponent } from './fiado.component';
type Tab='fiado'|'ranking'|'stock'|'customers'|'sales'|'reports'|'notifications'|'whatsapp';
@Component({standalone:true,imports:[FiadoComponent,DeliveryMapComponent,CrmStockComponent,CrmAlertsComponent,CommonModule,FormsModule,RouterLink,CrmConversationsComponent],templateUrl:'./crm.component.html',styleUrl:'./crm.component.css'})
export class CrmComponent implements OnDestroy {
 readonly tabs:{id:Tab;label:string;icon:string}[]=[{id:'stock',label:'Estoque',icon:'▦'},{id:'customers',label:'Clientes',icon:'◉'},{id:'sales',label:'Vendas',icon:'＋'},{id:'fiado',label:'Fiado',icon:'▤'},{id:'ranking',label:'Ranking de clientes',icon:'🏆'},{id:'reports',label:'Relatórios',icon:'▥'},{id:'notifications',label:'Notificações',icon:'🔔'},{id:'whatsapp',label:'WhatsApp',icon:'↗'}];
 tab:Tab='customers';
 today=saoPauloDay();month=this.today.slice(0,7);search='';saleSearch='';
 readonly feedback=signal('');readonly saving=signal(false);
 readonly addressStatus=signal('');readonly suggestions=signal<AddressSuggestion[]>([]);
 showCustomerZones=false;
 get customerPoint(){return this.customer.lat!==undefined&&this.customer.lng!==undefined?{lat:this.customer.lat,lng:this.customer.lng}:null;}
 customerOpen=false;editingId:string|undefined;manualAddress=false;flavorText='';
 customer:CustomerInput=this.emptyCustomer();
 sale:SaleInput=this.emptySale();
 editingSaleId='';
 editSale(s:CrmSale):void{if(this.saving())return;this.changeDestination(false);this.paymentMethod=s.paymentMethod??'PIX';this.installments=s.installments??1;this.editingSaleId=s.id;this.sale={customerId:s.customerId,date:s.date,items:s.items.map(i=>({...i})),deliveryFee:s.deliveryFee,notes:s.notes};this.saleSearch='';this.feedback.set('Editando venda. A entrega vinculada também será atualizada.');}
 cancelSaleEdit():void{this.editingSaleId='';this.sale=this.emptySale();this.feedback.set('');}
 async deleteSale(s:CrmSale):Promise<void>{if(this.saving()||!window.confirm('Excluir a venda de '+this.customerName(s.customerId)+'? A entrega vinculada e o link de acompanhamento também serão excluídos. Os totais serão recalculados.'))return;this.saving.set(true);try{await this.crm.changeSale(s.id,null);if(this.editingSaleId===s.id)this.cancelSaleEdit();this.feedback.set('Venda excluída.');}catch(error){this.feedback.set(this.message(error));}finally{this.saving.set(false);}}

 createDelivery:boolean|null=null;
 destination?:Pick<CustomerInput,'address'|'lat'|'lng'|'deliveryNotes'>;
 manualDestination=false;
 needsFee=false;
 private originalFee=0;
 changeDestination(enabled:boolean){
  if(this.destination){this.cancelAddress();this.sale.deliveryFee=this.originalFee;}
  this.originalFee=this.sale.deliveryFee;
  this.manualDestination=false;
  this.destination=enabled?{address:''}:undefined;
  this.needsFee=enabled;
  if(enabled){this.cancelAddress();this.addressStatus.set('');this.sale.deliveryFee=0;}
 }
 typeDestination(address:string){
  this.destination={address,deliveryNotes:this.destination?.deliveryNotes};
  this.sale.deliveryFee=0;
  this.needsFee=true;
  this.cancelAddress();
  this.addressStatus.set('');
  if(!this.manualDestination&&address.trim().length>=3)
   this.addressTimer=setTimeout(()=>void this.searchAddress(address),450);
 }
 get destinationInvalid(){
  return !!this.destination&&(!this.destination.address.trim()||(!this.manualDestination&&this.destination.lat===undefined)||this.needsFee);
 }
 shipmentId='';deliveryDate=saoPauloDay();paid=false;paymentMethod:PaymentMethod='PIX';installments:1|2|3=1;private saleRequestId='';
 get shipmentOptions(){return recurringShipments(this.deliveryService.shipments());}
 shareText='🐺 Blackout Delivery — Olá! Como podemos ajudar?';
 private addressApi=new AddressAutocomplete();private addressRequest?:AbortController;private addressTimer?:ReturnType<typeof setTimeout>;private destroyed=false;
 constructor(public readonly crm:CrmService,public readonly auth:AuthService,public readonly deliveryService:DeliveryService,private readonly router:Router,public zones?:DeliveryZonesService){this.crm.start();}
 feeFor(c:CustomerInput):number|null{if(c.deliveryFee!==undefined)return c.deliveryFee;const zones=this.zones?.config();return zones&&c.lat!==undefined&&c.lng!==undefined?deliveryFeeForPoint({lat:c.lat,lng:c.lng},zones)?.fee??null:null;}
 selectSaleCustomer(id:string):void{this.changeDestination(false);this.resetLookup();this.saleSearch='';this.sale.customerId=id;const c=this.crm.customers().find(c=>c.id===id);this.sale.deliveryFee=c?this.feeFor(c)??0:0;}
 typesFor(c:CustomerInput):string[]{return c.productTypes??(c.productType?[c.productType]:[]);}
 toggleProductType(name:string):void{const selected=this.typesFor(this.customer);this.customer.productTypes=selected.includes(name)?selected.filter(v=>v!==name):[...selected,name];this.customer.productType=this.customer.productTypes[0]??'';}
 private emptyCustomer():CustomerInput{return {name:'',phone:'',address:'',deliveryNotes:'',productType:'',productTypes:[],favoriteFlavors:[]};}
 private emptySale():SaleInput{return {customerId:'',date:saoPauloDay(),items:[{name:'',quantity:1,unitPrice:0}],deliveryFee:0,notes:''};}
 selectTab(tab:Tab):void{if(tab!==this.tab){this.cancelAddress();this.addressStatus.set('');}this.tab=tab;this.feedback.set('');this.today=saoPauloDay();}
 get customers(){const q=this.search.trim().toLocaleLowerCase('pt-BR');return this.crm.customers().filter(c=>!q||[c.name,c.phone,...this.typesFor(c),c.address].some(v=>v.toLocaleLowerCase('pt-BR').includes(q)));}
 lookupOpen=false;
 activeResult=-1;
 resetLookup(open=false){this.lookupOpen=open;this.activeResult=-1;}
 lookupKey(event:KeyboardEvent){
  if(event.isComposing)return;
  if(event.key==='Escape'){this.resetLookup();return;}
  if(!['ArrowDown','ArrowUp','Enter'].includes(event.key))return;
  event.preventDefault();
  const rows=this.saleCustomers.slice(0,10);
  if(!rows.length)return;
  if(event.key==='Enter'){
   if(this.lookupOpen&&rows[this.activeResult])this.selectSaleCustomer(rows[this.activeResult].id);
   return;
  }
  this.lookupOpen=true;
  this.activeResult=event.key==='ArrowDown'?(this.activeResult+1)%rows.length:
   (this.activeResult<=0?rows.length-1:this.activeResult-1);
  const index=this.activeResult;
  requestAnimationFrame(()=>document.getElementById('buyer-'+index)?.scrollIntoView({block:'nearest'}));
 }
 get selectedSaleCustomer(){return this.crm.customers().find(c=>c.id===this.sale.customerId);}
 get saleCustomers(){
  const query=crmKey(this.saleSearch);
  if(!query)return [];
  const digits=/^[+()0-9 .-]+$/.test(query)?query.replace(/\D/g,''):'';
  const matches:CrmCustomer[]=[];
  for(const customer of this.crm.customers()){
   if(crmKey(customer.name).includes(query)||(digits&&customer.phone.replace(/\D/g,'').includes(digits))){
    matches.push(customer);
    if(matches.length===11)break;
   }
  }
  return matches;
 }
 salesView:'day'|'month'='day';saleDay=saoPauloDay();
 get activeSaleDay(){return this.saleDay.slice(0,7)===this.month?this.saleDay:this.month+'-01';}
 selectSaleDay(day:string){this.saleDay=day;this.month=day.slice(0,7);this.salesView='day';}
 moveSalesMonth(delta:number){const [y,m]=this.month.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+delta,1));this.month=d.toISOString().slice(0,7);this.saleDay=this.month+'-01';}
 salesToday(){this.selectSaleDay(saoPauloDay());}
 get salesCalendar(){if(!/^\d{4}-\d{2}$/.test(this.month))return [];const [y,m]=this.month.split('-').map(Number);const counts=new Map<string,number>();for(const sale of this.monthSales)counts.set(sale.date,(counts.get(sale.date)??0)+1);const first=new Date(Date.UTC(y,m-1,1)).getUTCDay();const length=new Date(Date.UTC(y,m,0)).getUTCDate();return [...Array(first).fill(null),...Array.from({length},(_,i)=>{const date=this.month+'-'+String(i+1).padStart(2,'0');return {date,day:i+1,count:counts.get(date)??0};})];}
 get filteredSales(){return this.salesView==='month'?this.monthSales:this.monthSales.filter(s=>s.date===this.activeSaleDay);}
 get filteredOrders(){return this.filteredSales.reduce((sum,s)=>sum+Math.round(s.orderValue*100),0)/100;}
 get filteredFees(){return this.filteredSales.reduce((sum,s)=>sum+Math.round(s.deliveryFee*100),0)/100;}
 whatsappSaleText='';copyStatus='';
 openSaleMessage(s:CrmSale,dialog:HTMLDialogElement):void{
  const c=this.crm.customers().find(c=>c.id===s.customerId);
  const month=s.date.slice(0,7),ranking=topCustomers(this.crm.customers(),this.crm.sales(),month);
  const position=ranking.findIndex(row=>row.customer.id===s.customerId);
  const purchases=this.crm.sales().filter(row=>row.customerId===s.customerId&&row.date.slice(0,7)===month).length;
  const day=this.crm.sales().filter(row=>row.date===s.date).sort((a,b)=>a.createdAt.localeCompare(b.createdAt)||a.id.localeCompare(b.id));
  const linked=s as CrmSale&{shipmentId?:string;deliveryId?:string};
  const delivery=this.deliveryService.deliveries().find(d=>d.id===linked.deliveryId&&d.shipmentId===linked.shipmentId);
  const shipment=this.deliveryService.shipments().find(d=>d.id===linked.shipmentId);
  const currency=(n:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(n);
  this.whatsappSaleText=[`Nome: ${c?.name??'Cliente não disponível'}`,`Telefone: ${c?.phone??'Não informado'}`,`Tipo do Produto: ${c?this.typesFor(c).join(', ')||'Não informado':'Não informado'}`,`Quantidade de pedidos do cliente no mês: ${purchases}`,`Ranking: ${position>=0?String(position+1)+'º':'Não disponível'}`,'','Produtos','',...s.items.map(item=>`${item.quantity} × ${item.name}`),'',`Data: ${s.date.split('-').reverse().join('/')}`,'','Remessa:',shipment?.time??'Sem remessa vinculada','',`Pagamento: ${currency(s.orderValue)}`,`Entrega: ${currency(s.deliveryFee)}`,`Total Recebido: ${currency((Math.round(s.orderValue*100)+Math.round(s.deliveryFee*100))/100)}`,'',`Forma: ${s.paymentMethod?paymentLabel({paid:false,paymentMethod:s.paymentMethod,installments:s.installments}):delivery?paymentLabel({...delivery,paid:false}):'Não informada'}`,'',`Numero do Pedido: ${day.findIndex(row=>row.id===s.id)+1}`,'',`obs: ${s.notes||''}`].join('\n');
  this.copyStatus='';dialog.showModal();
 }
 async copySaleMessage(textarea:HTMLTextAreaElement):Promise<void>{try{await navigator.clipboard.writeText(this.whatsappSaleText);this.copyStatus='Mensagem copiada! Cole no grupo de vendas.';}catch{textarea.focus();textarea.select();this.copyStatus='Selecionei o texto. Use Ctrl+C ou a opção Copiar do celular.';}}
 stockMatches(query:string){
  const key=crmKey(query.trim());
  return this.crm.stockProducts().filter(p=>crmKey(p.name+' '+(p.variation??'')).includes(key)).slice(0,10);
 }
 setSaleItem(item:CrmSale['items'][number],name:string,id?:string){
  item.name=name;
  if(id)item.stockProductId=id;
  else delete item.stockProductId;
 }
 stockCategory(id:string):string{const c=this.crm.stockCategories().find(c=>c.id===id);const parent=this.crm.stockCategories().find(p=>p.id===c?.parentId);return c?(parent?parent.name+' / ':'')+c.name:'';}
 private cachedSales?:CrmSale[];
 private cachedMonth='';
 private monthly:CrmSale[]=[];
 get monthSales(){
  const sales=this.crm.sales();
  if(this.cachedSales!==sales||this.cachedMonth!==this.month){
   this.cachedSales=sales;this.cachedMonth=this.month;
   this.monthly=sales.filter(s=>s.date.slice(0,7)===this.month).sort((a,b)=>b.date.localeCompare(a.date));
  }
  return this.monthly;
 }
 get monthlyOrders(){return this.monthSales.reduce((sum,s)=>sum+Math.round(s.orderValue*100),0)/100;}
 get monthlyFees(){return this.monthSales.reduce((sum,s)=>sum+Math.round(s.deliveryFee*100),0)/100;}
 get customerRanking(){return topCustomers(this.crm.customers(),this.crm.sales(),this.month);}
 get ranking(){return topProducts(this.crm.sales(),this.month);}
 private statsSource?:CrmSale[];
 private statsPeriod='';
 private indexed=new Map<string,CrmSale[]>();
 private statsCache=new Map<string,ReturnType<typeof customerStats>>();
 stats(id:string){
  const sales=this.crm.sales(),day=this.crm.alertDay(),period=this.month+day;
  if(this.statsSource!==sales||this.statsPeriod!==period){
   this.statsSource=sales;this.statsPeriod=period;this.indexed=purchaseIndex(sales,day);this.statsCache.clear();
  }
  if(!this.statsCache.has(id))this.statsCache.set(id,customerStats(id,this.indexed.get(id)??[],this.month,day));
  return this.statsCache.get(id)!;
 }
 get inactive(){return this.crm.unread();}
 get neverPurchased(){return this.crm.customers().filter(c=>!this.stats(c.id).lastPurchase);}
 get orderTotal(){try{return saleOrderValue(this.sale.items);}catch{return null;}}
 get saleTotal(){const value=this.orderTotal;return value===null||!Number.isFinite(this.sale.deliveryFee)||this.sale.deliveryFee<0?null:(Math.round(value*100)+Math.round(this.sale.deliveryFee*100))/100;}
 get shareUrl(){return 'https://wa.me/?text='+encodeURIComponent(this.shareText);}
 customerName(id:string){return this.crm.customers().find(c=>c.id===id)?.name??this.crm.deletedNames().get(id)??'Cliente não disponível';}
 newCustomer():void{this.showCustomerZones=false;this.cancelAddress();this.editingId=undefined;this.customer=this.emptyCustomer();this.manualAddress=false;this.flavorText='';this.customerOpen=true;this.feedback.set('');this.addressStatus.set('');}
 editCustomer(c:CrmCustomer):void{this.showCustomerZones=false;this.cancelAddress();this.editingId=c.id;this.customer={name:c.name,phone:c.phone,address:c.address,deliveryNotes:c.deliveryNotes??'',productType:c.productType,productTypes:[...this.typesFor(c)],favoriteFlavors:[...c.favoriteFlavors],...(c.deliveryFee!==undefined?{deliveryFee:c.deliveryFee}:{}),...(c.lat!==undefined&&c.lng!==undefined?{lat:c.lat,lng:c.lng}:{})};this.manualAddress=c.lat===undefined;this.customerOpen=true;this.flavorText='';this.feedback.set('');this.addressStatus.set('');}
 closeCustomer():void{if(this.saving())return;this.cancelAddress();this.customerOpen=false;}
 toggleFlavor(name:string):void{this.customer.favoriteFlavors=this.customer.favoriteFlavors.includes(name)?this.customer.favoriteFlavors.filter(v=>v!==name):[...this.customer.favoriteFlavors,name];}
 catalogKind:'type'|'flavor'='type';catalogName='';readonly catalogError=signal('');
 get productTypes(){return [...new Set([...this.crm.productTypes(),...this.crm.customers().flatMap(c=>this.typesFor(c)),...this.typesFor(this.customer)].filter(Boolean))].sort((a,b)=>a.localeCompare(b));}
 get flavorOptions(){return [...new Set([...this.crm.flavors(),...this.customer.favoriteFlavors])].sort((a,b)=>a.localeCompare(b));}
 openCatalog(kind:'type'|'flavor',dialog:HTMLDialogElement):void{if(this.saving())return;this.catalogKind=kind;this.catalogName='';this.catalogError.set('');dialog.showModal();}
 closeCatalog(dialog:HTMLDialogElement):void{if(!this.saving())dialog.close();}
 async saveCatalog(dialog:HTMLDialogElement):Promise<void>{
  const name=this.catalogName.trim().replace(/\s+/g,' ');if(!name||this.saving())return;
  const kind=this.catalogKind,options=kind==='type'?this.productTypes:this.flavorOptions;
  const existing=options.find(value=>crmKey(value)===crmKey(name));const selected=existing||name;
  this.saving.set(true);this.catalogError.set('');
  try{
   if(kind==='type'){await this.crm.addProductType(selected);if(!this.typesFor(this.customer).includes(selected))this.toggleProductType(selected);}
   else{await this.crm.addFlavor(selected);if(!this.customer.favoriteFlavors.some(v=>crmKey(v)===crmKey(selected)))this.customer.favoriteFlavors=[...this.customer.favoriteFlavors,selected];}
   dialog.close();this.catalogName='';
  }catch(error){this.catalogError.set(this.message(error));}finally{this.saving.set(false);}
 }
 async deleteCustomer(c:CrmCustomer){
  if(this.saving()||!window.confirm(['Excluir este cliente do CRM?',c.name,c.phone,c.address,'','As vendas e entregas anteriores serão preservadas.'].join('\n')))return;
  this.saving.set(true);
  try{
   await this.crm.deleteCustomer(c.id);
   if(this.editingId===c.id){this.cancelAddress();this.customerOpen=false;this.editingId=undefined;}
   if(!this.editingSaleId&&this.sale.customerId===c.id)this.selectSaleCustomer('');
   this.feedback.set('Cliente excluído do CRM.');
  }catch(error){this.feedback.set(this.message(error));}finally{this.saving.set(false);}
 }
 async saveCustomer():Promise<void>{if(this.saving())return;this.saving.set(true);this.feedback.set('');try{await this.crm.saveCustomer(this.customer,this.editingId);this.cancelAddress();this.customerOpen=false;this.feedback.set('Cliente salvo com sucesso.');}catch(error){this.feedback.set(this.message(error));}finally{this.saving.set(false);}}
 startSale(customer:CrmCustomer):void{this.createDelivery=null;this.editingSaleId='';this.saleRequestId='';this.sale=this.emptySale();this.selectSaleCustomer(customer.id);this.saleSearch='';this.selectTab('sales');}
 addItem():void{this.sale.items=[...this.sale.items,{name:'',quantity:1,unitPrice:0}];}
 removeItem(index:number):void{if(this.sale.items.length>1)this.sale.items=this.sale.items.filter((_,i)=>i!==index);}
 async saveSale():Promise<void>{
  if(this.saving())return;this.saving.set(true);this.feedback.set('');
  try{
   this.sale.paymentMethod=this.paymentMethod;this.sale.installments=this.installments;
   if(this.editingSaleId){await this.crm.changeSale(this.editingSaleId,this.sale);this.cancelSaleEdit();this.feedback.set('Venda e entrega vinculada atualizadas.');return;}
   if(this.createDelivery===null)throw new Error('Informe se deseja criar uma entrega.');
   this.saleRequestId ||= crypto.randomUUID();
   if(!this.createDelivery){await this.crm.createSale(this.sale,this.saleRequestId);this.sale=this.emptySale();this.saleSearch='';this.saleRequestId='';this.createDelivery=null;this.feedback.set('Venda registrada no CRM, sem criar entrega.');return;}
   if(this.destinationInvalid)throw new Error('Confira o endereço e a taxa desta entrega.');
   const result=await this.crm.createSaleWithDelivery(this.sale,{destination:this.destination,shipmentId:this.shipmentId,deliveryDate:this.deliveryDate,paid:this.paid,paymentMethod:this.paymentMethod,installments:this.installments},this.saleRequestId);
   this.changeDestination(false);this.sale=this.emptySale();this.saleSearch='';this.saleRequestId='';this.createDelivery=null;
   this.feedback.set('Venda e entrega registradas na remessa selecionada.');
   try{await this.router.navigate(['/loja'],{queryParams:{date:result.deliveryDate,shipment:result.shipmentId}});}catch{this.feedback.set('Venda e entrega salvas. Abra o painel da loja para consultar a remessa.');}
  }catch(error){this.feedback.set(this.message(error));}finally{this.saving.set(false);}
 }

 setManualAddress(value:boolean):void{this.manualAddress=value;this.cancelAddress();this.addressStatus.set(value?'Informe rua, número, bairro e cidade.':'Digite o endereço e selecione uma sugestão do Google.');}
 addressChanged(value:string):void{this.customer.address=value;delete this.customer.deliveryFee;delete this.customer.lat;delete this.customer.lng;this.cancelAddress();this.addressStatus.set('');if(this.manualAddress||value.trim().length<3)return;this.addressTimer=setTimeout(()=>{void this.searchAddress(value);},450);}
 private cancelAddress():void{if(this.addressTimer)clearTimeout(this.addressTimer);this.addressTimer=undefined;this.addressRequest?.abort();this.addressRequest=undefined;this.suggestions.set([]);this.addressApi.reset();}
 private async searchAddress(value:string):Promise<void>{const request=new AbortController();this.addressRequest=request;this.addressStatus.set('Buscando no Google Maps…');try{const suggestions=await this.addressApi.suggest(value,request.signal);if(this.destroyed||request.signal.aborted||this.addressRequest!==request)return;this.suggestions.set(suggestions);this.addressStatus.set(suggestions.length?'Selecione o endereço abaixo.':'Nenhum endereço encontrado. Você pode usar o cadastro manual.');}catch(error){if(!request.signal.aborted&&!this.destroyed)this.addressStatus.set(addressSearchError(error));}}
 async chooseAddress(suggestion:AddressSuggestion,temporary=false):Promise<void>{this.addressRequest?.abort();const request=new AbortController();this.addressRequest=request;this.suggestions.set([]);this.addressStatus.set('Confirmando endereço…');try{const point=await this.addressApi.select(suggestion,request.signal);if(this.destroyed||request.signal.aborted||this.addressRequest!==request)return;if(temporary&&this.destination){
   this.destination={...this.destination,address:point.label,lat:point.lat,lng:point.lng};
   const zones=this.zones?.config();
   const fee=zones?deliveryFeeForPoint({lat:point.lat,lng:point.lng},zones)?.fee:null;
   this.needsFee=fee==null;
   this.sale.deliveryFee=fee??0;
  }else if(!temporary){this.customer.address=point.label;this.customer.lat=point.lat;this.customer.lng=point.lng;}this.addressStatus.set('Endereço localizado pelo Google Maps.');}catch(error){if(!request.signal.aborted&&!this.destroyed)this.addressStatus.set(addressSearchError(error));}}
 whatsapp(phone:string,message='Olá! Aqui é a Blackout Delivery 🐺. Como podemos ajudar?'):string|null{let number=phone.replace(/\D/g,'');if(number.length===10||number.length===11)number='55'+number;if(!/^55[1-9]\d\d{8,9}$/.test(number))return null;return 'https://wa.me/'+number+'?text='+encodeURIComponent(message);}
 private message(error:unknown):string{return error instanceof Error?error.message:'Não foi possível salvar. Tente novamente.';}
 ngOnDestroy():void{this.destroyed=true;this.cancelAddress();this.crm.stop();}
}
