import { normalizePayment } from './payment';
import { saoPauloDay, validDeliveryDate } from './shipment-calendar';
import type { PaymentMethod } from '../models/models';
import { Injectable, signal, computed } from '@angular/core';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, runTransaction, Transaction } from 'firebase/firestore';
import { auth, db } from './firebase';
import { CrmCustomer, CrmSale, CustomerInput, SaleInput, crmKey, inactivityAlerts, normalizeCustomer, normalizeSale } from './crm';
@Injectable({providedIn:'root'})
export class CrmService {
 readonly stockCategories=signal<{id:string;name:string;parentId:string}[]>([]);
 readonly stockProducts=signal<{id:string;name:string;categoryId:string;quantity:number;variation?:string}[]>([]);
 readonly deletedNames=signal(new Map<string,string>());
 readonly customers=signal<CrmCustomer[]>([]);
 readonly sales=signal<CrmSale[]>([]);
 readonly productTypes=signal<string[]>([]);
 readonly flavors=signal<string[]>([]);
 readonly loading=signal(false);
 readonly error=signal('');
 readonly alertDay=signal(saoPauloDay());
 readonly readError=signal('');
 private readonly receipts=signal(new Map<string,string>());
 readonly allAlerts=computed(()=>inactivityAlerts(this.customers(),this.sales(),this.alertDay()));
 readonly unread=computed(()=>this.allAlerts().filter(a=>this.receipts().get(a.id)!==a.lastPurchase));
 async markRead(alert:{id:string;lastPurchase:string}){
  const uid=this.uid(),generation=this.generation;
  this.readError.set('');
  try{
   await runTransaction(db,async tx=>{
    await this.requireStore(tx,uid);
    this.checkSession(uid);
    tx.set(doc(db,'users',uid,'crmAlertReads',alert.id),{lastPurchase:alert.lastPurchase});
   });
   if(generation===this.generation&&auth.currentUser?.uid===uid)this.receipts.set(new Map(this.receipts()).set(alert.id,alert.lastPurchase));
  }catch{if(generation===this.generation)this.readError.set('Não foi possível marcar como lida. Confira a conexão e as permissões.');}
 }
 private listeners:(()=>void)[]=[];
 private authListener:(()=>void)|null=null;
 private generation=0;
 private consumers=0;
 private clear():void{this.receipts.set(new Map());this.readError.set('');this.alertDay.set(saoPauloDay());this.stockCategories.set([]);this.stockProducts.set([]);this.generation++;this.listeners.forEach(stop=>stop());this.listeners=[];this.deletedNames.set(new Map());this.customers.set([]);this.sales.set([]);this.flavors.set([]);this.productTypes.set([]);this.loading.set(false);}
 start():void{
  this.consumers++;
  if(this.authListener)return;
  this.error.set('');this.loading.set(true);
  this.authListener=onAuthStateChanged(auth,async user=>{
   this.clear();this.error.set('');if(!user)return;
   const generation=this.generation;this.loading.set(true);
   try{
    const profile=await getDoc(doc(db,'users',user.uid));
    if(generation!==this.generation||auth.currentUser?.uid!==user.uid)return;
    if(profile.data()?.['role']!=='STORE'||profile.data()?.['active']===false)throw new Error('Acesso ao CRM permitido somente à loja ativa.');
    this.listeners.push(onSnapshot(collection(db,'users',user.uid,'crmAlertReads'),snapshot=>{
     if(generation!==this.generation||auth.currentUser?.uid!==user.uid)return;
     this.receipts.set(new Map(snapshot.docs.map(d=>[d.id,String(d.data()['lastPurchase'])])));
    },()=>{if(generation===this.generation)this.readError.set('Não foi possível carregar as notificações lidas.');}));
    const remaining=new Set(['crmCustomers','crmSales','crmFlavors','crmProductTypes','stockCategories','stockProducts']);
    for(const name of remaining){
     const stop=onSnapshot(collection(db,name),snapshot=>{
      if(generation!==this.generation||auth.currentUser?.uid!==user.uid)return;
      if(name==='stockCategories')this.stockCategories.set(snapshot.docs.map(d=>({...d.data(),id:d.id} as {id:string;name:string;parentId:string})));
      if(name==='stockProducts')this.stockProducts.set(snapshot.docs.map(d=>({...d.data(),id:d.id} as {id:string;name:string;categoryId:string;quantity:number;variation?:string})));
      if(name==='crmCustomers'){
       const active:CrmCustomer[]=[], deleted=new Map<string,string>();
       for(const d of snapshot.docs){
        const data=d.data();
        if(data['deleted'])deleted.set(d.id,data['name']);
        else active.push({...data,id:d.id} as CrmCustomer);
       }
       this.deletedNames.set(deleted);
       this.customers.set(active.sort((a,b)=>a.name.localeCompare(b.name)));
      }
      if(name==='crmSales')this.sales.set(snapshot.docs.map(d=>({...d.data(),id:d.id} as CrmSale)).sort((a,b)=>b.date.localeCompare(a.date)||b.createdAt.localeCompare(a.createdAt)));
      if(name==='crmProductTypes')this.productTypes.set(snapshot.docs.map(d=>String(d.data()['name'])).sort((a,b)=>a.localeCompare(b)));
      if(name==='crmFlavors')this.flavors.set(snapshot.docs.map(d=>String(d.data()['name'])).sort((a,b)=>a.localeCompare(b)));
      remaining.delete(name);this.loading.set(remaining.size>0);
     },()=>{if(generation===this.generation){this.clear();this.error.set('Não foi possível carregar o CRM. Confira sua conexão e as regras do Firestore.');}});
     this.listeners.push(stop);
    }
   }catch(error){if(generation===this.generation){this.clear();this.error.set(error instanceof Error?error.message:'Não foi possível carregar o CRM.');}}
  });
 }
 stop():void{this.consumers=Math.max(0,this.consumers-1);if(this.consumers)return;this.authListener?.();this.authListener=null;this.clear();this.error.set('');}
 private uid():string{const uid=auth.currentUser?.uid;if(!uid)throw new Error('Entre novamente para acessar o CRM.');return uid;}
 private async requireStore(transaction:Transaction,uid:string):Promise<void>{const profile=await transaction.get(doc(db,'users',uid));if(profile.data()?.['role']!=='STORE'||profile.data()?.['active']===false)throw new Error('Somente a loja ativa pode alterar o CRM.');}
 private checkSession(uid:string):void{if(auth.currentUser?.uid!==uid)throw new Error('Sua sessão mudou. Entre novamente.');}
 async deleteCustomer(id:string):Promise<void>{
  if(!id||id.includes('/'))throw new Error('Cliente inválido.');
  const uid=this.uid(),ref=doc(db,'crmCustomers',id);
  await runTransaction(db,async tx=>{
   await this.requireStore(tx,uid);
   const current=(await tx.get(ref)).data();
   if(!current||current['deleted'])throw new Error('Cliente já excluído ou indisponível.');
   this.checkSession(uid);
   tx.set(ref,{...current,deleted:true});
  });
 }
 async saveCustomer(input:CustomerInput,id?:string):Promise<void>{
  const data=normalizeCustomer(input),uid=this.uid();
  if(id!==undefined&&(!id||id.includes('/')||id.length>128))throw new Error('Cliente inválido.');
  const ref=id?doc(db,'crmCustomers',id):doc(collection(db,'crmCustomers'));
  await runTransaction(db,async transaction=>{
   await this.requireStore(transaction,uid);let createdAt=new Date().toISOString();
   if(id){const current=await transaction.get(ref);if(!current.exists()||current.data()['deleted'])throw new Error('Cliente não encontrado.');createdAt=current.data()['createdAt'];}
   this.checkSession(uid);transaction.set(ref,{...data,createdAt});
  });
 }
 async addFlavor(name:string):Promise<void>{
  if(typeof name!=='string'||!name.trim()||name.trim().length>80)throw new Error('Informe um sabor de até 80 caracteres.');
  const uid=this.uid(),clean=name.trim().replace(/\s+/g,' '),ref=doc(db,'crmFlavors',encodeURIComponent(crmKey(clean)));
  await runTransaction(db,async transaction=>{await this.requireStore(transaction,uid);this.checkSession(uid);transaction.set(ref,{name:clean});});
 }
 async addProductType(name:string):Promise<void>{
  if(typeof name!=='string'||!name.trim()||name.trim().length>160)throw new Error('Informe um tipo de produto de até 160 caracteres.');
  const uid=this.uid(),clean=name.trim().replace(/\s+/g,' '),ref=doc(db,'crmProductTypes',encodeURIComponent(crmKey(clean)));
  await runTransaction(db,async transaction=>{await this.requireStore(transaction,uid);this.checkSession(uid);transaction.set(ref,{name:clean});});
 }
 async createSaleWithDelivery(input:SaleInput,selection:{destination?:Pick<CustomerInput,'address'|'lat'|'lng'|'deliveryNotes'>;shipmentId:string;deliveryDate:string;paid:boolean;paymentMethod?:PaymentMethod;installments?:1|2|3},requestId:string):Promise<{shipmentId:string;deliveryDate:string;deliveryId:string}>{
  const data=normalizeSale(input),uid=this.uid();
  if(!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))throw new Error('Identificador da venda inválido.');
  if(!selection.shipmentId||selection.shipmentId.includes('/'))throw new Error('Selecione uma remessa.');
  if(!validDeliveryDate(selection.deliveryDate)||selection.deliveryDate<saoPauloDay())throw new Error('Selecione hoje ou uma data futura para a entrega.');
  const payment=normalizePayment({...data,...selection});
  const saleRef=doc(db,'crmSales',requestId),deliveryId='crm-'+requestId;
  const trackingCode=crypto.randomUUID();
  return runTransaction(db,async transaction=>{
   await this.requireStore(transaction,uid);
   const existing=await transaction.get(saleRef);
   if(existing.exists()){
    const saved=existing.data();if(!saved['deliveryId']||!saved['shipmentId'])throw new Error('Esta venda já foi registrada sem entrega.');
    this.checkSession(uid);return {shipmentId:saved['shipmentId'],deliveryDate:saved['deliveryDate'],deliveryId:saved['deliveryId']};
   }
   const customerDoc=await transaction.get(doc(db,'crmCustomers',data.customerId));
   const shipment=await transaction.get(doc(db,'shipments',selection.shipmentId));
   if(!customerDoc.exists()||customerDoc.data()['deleted'])throw new Error('Selecione um cliente cadastrado.');
   if(!shipment.exists())throw new Error('A remessa selecionada não existe mais.');
   const profile=customerDoc.data() as CustomerInput;
   const dest=selection.destination;
   const customer=normalizeCustomer(dest?{
    ...profile,address:dest.address,lat:dest.lat,lng:dest.lng,deliveryNotes:dest.deliveryNotes??''
   }:profile);
   const hasPoint=customer.lat!==undefined&&customer.lng!==undefined;
   const product=data.items.map(item=>`${item.quantity} × ${item.name} — R$ ${item.unitPrice.toFixed(2).replace('.',',')} cada`).join('\n');
   this.checkSession(uid);const createdAt=new Date().toISOString();
   const link={shipmentId:selection.shipmentId,deliveryDate:selection.deliveryDate,deliveryId};
   await this.adjustSaleStock(transaction,[],data.items);
   this.checkSession(uid);
   transaction.set(saleRef,{...data,...link,createdAt});
   transaction.set(doc(db,'shipments',selection.shipmentId,'deliveries',deliveryId),{
    shipmentId:selection.shipmentId,deliveryDate:selection.deliveryDate,trackingCode,trackingToken:trackingCode,
    customerName:customer.name,phone:customer.phone,address:customer.address,
    ...(hasPoint?{lat:customer.lat,lng:customer.lng}:{}),manualEntry:true,
    product,orderValue:data.orderValue,deliveryFee:data.deliveryFee,paid:selection.paid,...payment,customerDeliveryNotes:customer.deliveryNotes??'',notes:[customer.deliveryNotes,payment.notes].filter(Boolean).join('\n'),
    status:'WAITING',createdAt,crmSaleId:requestId,crmCustomerId:data.customerId
   });
   transaction.set(doc(db,'tracking',trackingCode),{
    trackingCode,shipmentId:selection.shipmentId,deliveryId,customerName:customer.name,product,
    orderValue:data.orderValue,paid:selection.paid,status:'WAITING',createdAt,trackingActive:false,
    ...(hasPoint?{destination:{lat:customer.lat,lng:customer.lng}}:{})
   });return link;
  });
 }
 async addStockCategory(name:string,parentId=''):Promise<void>{
  name=name.trim();if(!name||name.length>100)throw new Error('Informe um nome de até 100 caracteres.');
  const uid=this.uid(),ref=doc(db,'stockCategories',encodeURIComponent(parentId+'|'+crmKey(name)));
  await runTransaction(db,async tx=>{await this.requireStore(tx,uid);if(parentId){const parent=await tx.get(doc(db,'stockCategories',parentId));if(!parent.exists()||parent.data()['parentId'])throw new Error('Selecione uma categoria principal.');}this.checkSession(uid);tx.set(ref,{name,parentId});});
 }
 async addStockProduct(name:string,categoryId:string,quantity:number,variation=''):Promise<void>{
  variation=variation.trim();if(variation.length>100)throw new Error('Variação deve ter até 100 caracteres.');
  name=name.trim();if(!name||name.length>160||!categoryId||!Number.isSafeInteger(quantity)||quantity<0||quantity>1000000)throw new Error('Informe nome, categoria e quantidade inteira entre 0 e 1.000.000.');
  const uid=this.uid(),ref=doc(collection(db,'stockProducts'));
  await runTransaction(db,async tx=>{await this.requireStore(tx,uid);const category=await tx.get(doc(db,'stockCategories',categoryId));if(!category.exists())throw new Error('Categoria não encontrada.');this.checkSession(uid);tx.set(ref,{name,categoryId,quantity,...(variation?{variation}:{})});});
 }
 async addStockVariants(name:string,categoryId:string,variationType:string,options:{name:string;quantity:number}[]):Promise<void>{
  name=name.trim();variationType=variationType.trim();
  if(!name||name.length>160||!categoryId||!variationType||variationType.length>40||!options.length||options.length>30)throw new Error('Informe produto, categoria, tipo e até 30 variações.');
  const seen=new Set<string>();const rows=options.map(option=>{const value=option.name.trim(),key=crmKey(value);if(!value||value.length>55||seen.has(key)||!Number.isSafeInteger(option.quantity)||option.quantity<0||option.quantity>1000000)throw new Error('Cada variação deve ter nome único e saldo inteiro entre 0 e 1.000.000.');seen.add(key);return {name,categoryId,variation:variationType+': '+value,quantity:option.quantity};});
  const uid=this.uid(),refs=rows.map(()=>doc(collection(db,'stockProducts')));
  await runTransaction(db,async tx=>{await this.requireStore(tx,uid);const category=await tx.get(doc(db,'stockCategories',categoryId));if(!category.exists())throw new Error('Categoria não encontrada.');this.checkSession(uid);rows.forEach((row,i)=>tx.set(refs[i],row));});
 }
 async deleteStockProduct(id:string):Promise<void>{
  if(!id||id.includes('/'))throw new Error('Produto inválido.');
  const uid=this.uid(),ref=doc(db,'stockProducts',id);
  await runTransaction(db,async tx=>{await this.requireStore(tx,uid);this.checkSession(uid);tx.delete(ref);});
 }
 async changeStock(id:string,value:number,mode:'add'|'set'):Promise<void>{
  if(!id||id.includes('/')||!Number.isSafeInteger(value)||value<0||value>1000000||!['add','set'].includes(mode))throw new Error('Informe uma quantidade inteira válida.');
  const uid=this.uid(),ref=doc(db,'stockProducts',id);
  await runTransaction(db,async tx=>{await this.requireStore(tx,uid);const product=await tx.get(ref);if(!product.exists())throw new Error('Produto não encontrado.');const current=product.data();const quantity=mode==='add'?current['quantity']+value:value;if(!Number.isSafeInteger(quantity)||quantity<0||quantity>1000000)throw new Error('Saldo fora do limite permitido.');this.checkSession(uid);tx.set(ref,{...current,quantity});});
 }
 private async adjustSaleStock(tx:Transaction, before:CrmSale['items'], after:CrmSale['items']){
  const changes=new Map<string,number>();
  const collect=(items:CrmSale['items'],sign:number)=>{
   for(const {stockProductId:id,quantity} of items){
    if(id)changes.set(id,(changes.get(id)??0)+sign*quantity);
   }
  };
  collect(before,1);
  collect(after,-1);
  // Read every balance before issuing any Firestore writes.
  const rows=await Promise.all([...changes].filter(([,delta])=>delta!==0).map(async ([id,delta])=>{
   const ref=doc(db,'stockProducts',id);
   const product=(await tx.get(ref)).data();
   if(!product)throw new Error('Produto ou variação excluído do estoque. Confira a venda antes de continuar.');
   const balance=product['quantity'];
   const name=[product['name'],product['variation']].filter(Boolean).join(' · ');
   if(!Number.isSafeInteger(balance)||balance+delta>1000000)throw new Error('Saldo inválido para '+name+'.');
   if(balance+delta<0)throw new Error('Estoque insuficiente para '+name+'. Saldo atual: '+balance+' un.');
   return {ref,data:{...product,quantity:balance+delta}};
  }));
  for(const row of rows)tx.set(row.ref,row.data);
 }
 async changeSale(id:string,input:SaleInput|null):Promise<void>{
  const uid=this.uid(),data=input?normalizeSale(input):null;
  if(!id||id.includes('/'))throw new Error('Venda inválida.');
  if(data&&data.notes.length>500)throw new Error('A observação deve ter até 500 caracteres.');
  await runTransaction(db,async tx=>{
   await this.requireStore(tx,uid);
   const ref=doc(db,'crmSales',id),snapshot=await tx.get(ref);
   if(!snapshot.exists())throw new Error('Esta venda não existe mais.');
   const original=snapshot.data();
   if(data&&data.customerId!==original['customerId'])throw new Error('O cliente da venda não pode ser substituído.');
   const deliveryRef=original['shipmentId']&&original['deliveryId']?doc(db,'shipments',original['shipmentId'],'deliveries',original['deliveryId']):null;
   const delivery=deliveryRef?await tx.get(deliveryRef):null;
   const current=delivery?.exists()?delivery.data():null;
   const token=current?.['trackingCode']||current?.['trackingToken'];
   const trackingRef=token?doc(db,'tracking',token):null;
   const tracking=trackingRef?await tx.get(trackingRef):null;
   this.checkSession(uid);
   await this.adjustSaleStock(tx,original['items']??[],data?.items??[]);
   this.checkSession(uid);
   if(!data){tx.delete(ref);if(deliveryRef)tx.delete(deliveryRef);if(trackingRef)tx.delete(trackingRef);return;}
   const updated={...original,...data};if(data.paymentMethod&&data.paymentMethod!=='CREDIT')delete updated['installments'];tx.set(ref,updated);
   if(current&&deliveryRef){
    const product=data.items.map(item=>`${item.quantity} × ${item.name} — R$ ${item.unitPrice.toFixed(2).replace('.',',')} cada`).join('\n');
    const updatedDelivery:Record<string,unknown>={...current,product,orderValue:data.orderValue,deliveryFee:data.deliveryFee,notes:[current['customerDeliveryNotes'],data.notes].filter(Boolean).join('\n')};if(data.paymentMethod){updatedDelivery['paymentMethod']=data.paymentMethod;delete updatedDelivery['installments'];if(data.installments)updatedDelivery['installments']=data.installments;}tx.set(deliveryRef,updatedDelivery);
    if(tracking?.exists()&&trackingRef)tx.set(trackingRef,{...tracking.data(),product,orderValue:data.orderValue});
   }
  });
 }
 async createSale(input:SaleInput,requestId?:string):Promise<void>{
  if(requestId&&!/^[a-zA-Z0-9-]{16,80}$/.test(requestId))throw new Error("Identificador inválido.");
  const data=normalizeSale(input),uid=this.uid(),ref=requestId?doc(db,'crmSales',requestId):doc(collection(db,'crmSales'));
  await runTransaction(db,async transaction=>{
   await this.requireStore(transaction,uid);const existing=await transaction.get(ref);if(existing.exists()){this.checkSession(uid);return;}const customer=await transaction.get(doc(db,'crmCustomers',data.customerId));if(!customer.exists()||customer.data()['deleted'])throw new Error('Selecione um cliente cadastrado.');
   await this.adjustSaleStock(transaction,[],data.items);
   this.checkSession(uid);transaction.set(ref,{...data,createdAt:new Date().toISOString()});
  });
 }
}
