import { normalizePayment } from './payment';
import { saoPauloDay, validDeliveryDate } from './shipment-calendar';
import type { PaymentMethod } from '../models/models';
import { Injectable, signal } from '@angular/core';
import { onAuthStateChanged } from 'firebase/auth';
import { collection, doc, getDoc, onSnapshot, runTransaction, Transaction } from 'firebase/firestore';
import { auth, db } from './firebase';
import { CrmCustomer, CrmSale, CustomerInput, SaleInput, crmKey, normalizeCustomer, normalizeSale } from './crm';
@Injectable({providedIn:'root'})
export class CrmService {
 readonly customers=signal<CrmCustomer[]>([]);
 readonly sales=signal<CrmSale[]>([]);
 readonly productTypes=signal<string[]>([]);
 readonly flavors=signal<string[]>([]);
 readonly loading=signal(false);
 readonly error=signal('');
 private listeners:(()=>void)[]=[];
 private authListener:(()=>void)|null=null;
 private generation=0;
 private consumers=0;
 private clear():void{this.generation++;this.listeners.forEach(stop=>stop());this.listeners=[];this.customers.set([]);this.sales.set([]);this.flavors.set([]);this.productTypes.set([]);this.loading.set(false);}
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
    const remaining=new Set(['crmCustomers','crmSales','crmFlavors','crmProductTypes']);
    for(const name of remaining){
     const stop=onSnapshot(collection(db,name),snapshot=>{
      if(generation!==this.generation||auth.currentUser?.uid!==user.uid)return;
      if(name==='crmCustomers')this.customers.set(snapshot.docs.map(d=>({...d.data(),id:d.id} as CrmCustomer)).sort((a,b)=>a.name.localeCompare(b.name)));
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
 async saveCustomer(input:CustomerInput,id?:string):Promise<void>{
  const data=normalizeCustomer(input),uid=this.uid();
  if(id!==undefined&&(!id||id.includes('/')||id.length>128))throw new Error('Cliente inválido.');
  const ref=id?doc(db,'crmCustomers',id):doc(collection(db,'crmCustomers'));
  await runTransaction(db,async transaction=>{
   await this.requireStore(transaction,uid);let createdAt=new Date().toISOString();
   if(id){const current=await transaction.get(ref);if(!current.exists())throw new Error('Cliente não encontrado.');createdAt=current.data()['createdAt'];}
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
 async createSaleWithDelivery(input:SaleInput,selection:{shipmentId:string;deliveryDate:string;paid:boolean;paymentMethod?:PaymentMethod;installments?:1|2|3},requestId:string):Promise<{shipmentId:string;deliveryDate:string;deliveryId:string}>{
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
   if(!customerDoc.exists())throw new Error('Selecione um cliente cadastrado.');
   if(!shipment.exists())throw new Error('A remessa selecionada não existe mais.');
   const customer=normalizeCustomer(customerDoc.data() as CustomerInput);
   const hasPoint=customer.lat!==undefined&&customer.lng!==undefined;
   const product=data.items.map(item=>`${item.quantity} × ${item.name} — R$ ${item.unitPrice.toFixed(2).replace('.',',')} cada`).join('\n');
   this.checkSession(uid);const createdAt=new Date().toISOString();
   const link={shipmentId:selection.shipmentId,deliveryDate:selection.deliveryDate,deliveryId};
   transaction.set(saleRef,{...data,...link,createdAt});
   transaction.set(doc(db,'shipments',selection.shipmentId,'deliveries',deliveryId),{
    shipmentId:selection.shipmentId,deliveryDate:selection.deliveryDate,trackingCode,trackingToken:trackingCode,
    customerName:customer.name,phone:customer.phone,address:customer.address,
    ...(hasPoint?{lat:customer.lat,lng:customer.lng}:{}),manualEntry:true,
    product,orderValue:data.orderValue,deliveryFee:data.deliveryFee,paid:selection.paid,...payment,
    status:'WAITING',createdAt,crmSaleId:requestId,crmCustomerId:data.customerId
   });
   transaction.set(doc(db,'tracking',trackingCode),{
    trackingCode,shipmentId:selection.shipmentId,deliveryId,customerName:customer.name,product,
    orderValue:data.orderValue,paid:selection.paid,status:'WAITING',createdAt,trackingActive:false,
    ...(hasPoint?{destination:{lat:customer.lat,lng:customer.lng}}:{})
   });return link;
  });
 }
 async createSale(input:SaleInput):Promise<void>{
  const data=normalizeSale(input),uid=this.uid(),ref=doc(collection(db,'crmSales'));
  await runTransaction(db,async transaction=>{
   await this.requireStore(transaction,uid);const customer=await transaction.get(doc(db,'crmCustomers',data.customerId));if(!customer.exists())throw new Error('Selecione um cliente cadastrado.');
   this.checkSession(uid);transaction.set(ref,{...data,createdAt:new Date().toISOString()});
  });
 }
}
